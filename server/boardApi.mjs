import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PROGRAMMING_FQBN = 'arduino:sam:arduino_due_x_dbg';
const NATIVE_FQBN = 'arduino:sam:arduino_due_x';

function resolveArduinoCli() {
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const candidate = path.join(localAppData, 'Programs', 'ArduinoCLI', 'arduino-cli.exe');
  if (fs.existsSync(candidate)) {
    return candidate;
  }
  return 'arduino-cli';
}

function getUserArduinoDir() {
  const docsArduino = path.join(os.homedir(), 'Documents', 'Arduino');
  if (fs.existsSync(path.join(docsArduino, 'libraries', 'Firmata'))) {
    return docsArduino;
  }
  const oneDriveArduino = path.join(os.homedir(), 'OneDrive', 'Documents', 'Arduino');
  if (fs.existsSync(path.join(oneDriveArduino, 'libraries', 'Firmata'))) {
    return oneDriveArduino;
  }
  return docsArduino;
}

function getStandardFirmataSketchPath() {
  const userDir = getUserArduinoDir();
  const primary = path.join(userDir, 'libraries', 'Firmata', 'examples', 'StandardFirmata');
  if (fs.existsSync(primary)) return primary;
  const fallback = path.join(os.homedir(), 'OneDrive', 'Documents', 'Arduino', 'libraries', 'Firmata', 'examples', 'StandardFirmata');
  return fallback;
}

function buildCliEnv() {
  return {
    ...process.env,
    ARDUINO_DIRECTORIES_USER: getUserArduinoDir(),
  };
}

function runCli(args, onOutput) {
  return new Promise((resolve) => {
    const cli = resolveArduinoCli();
    const child = spawn(cli, args, {
      env: buildCliEnv(),
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      stdout += text;
      if (onOutput) onOutput(text);
    });

    child.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      stderr += text;
      if (onOutput) onOutput(text);
    });

    child.on('error', (err) => {
      resolve({ code: 1, stdout, stderr: `${stderr}\n${err.message}` });
    });

    child.on('close', (code) => {
      resolve({ code: code ?? 1, stdout, stderr });
    });
  });
}

export async function detectArduinoDuePorts() {
  const res = await runCli(['board', 'list', '--format', 'json']);
  if (res.code !== 0) {
    return {
      ok: false,
      error: res.stderr.trim() || 'arduino-cli board list failed',
      hasProgrammingPort: false,
      hasNativePort: false,
      recommendedPort: null,
      ports: [],
    };
  }

  let parsed = { detected_ports: [] };
  try {
    parsed = JSON.parse(res.stdout || '{}');
  } catch {
    return {
      ok: false,
      error: 'Failed to parse arduino-cli board list output',
      hasProgrammingPort: false,
      hasNativePort: false,
      recommendedPort: null,
      ports: [],
    };
  }

  const rawPorts = Array.isArray(parsed.detected_ports) ? parsed.detected_ports : [];
  const mapped = rawPorts.map((entry) => {
    const portInfo = entry.port || {};
    const props = portInfo.properties || {};
    const boards = Array.isArray(entry.matching_boards) ? entry.matching_boards : [];
    const vid = String(props.vid || '').toLowerCase();
    const pid = String(props.pid || '').toLowerCase();

    const isProg =
      boards.some((b) => b.fqbn === PROGRAMMING_FQBN) ||
      ((vid === '0x2341' || vid === '0x2a03') && pid === '0x003d');

    const isNative =
      boards.some((b) => b.fqbn === NATIVE_FQBN) ||
      ((vid === '0x2341' || vid === '0x2a03') && pid === '0x003e');

    return {
      address: portInfo.address || portInfo.label || '',
      label: portInfo.label || portInfo.address || '',
      boardName: boards[0]?.name || (isProg ? 'Arduino Due (Programming Port)' : isNative ? 'Arduino Due (Native USB Port)' : 'Unknown Serial Device'),
      fqbn: boards[0]?.fqbn || (isProg ? PROGRAMMING_FQBN : isNative ? NATIVE_FQBN : ''),
      vid,
      pid,
      isProgrammingPort: isProg,
      isNativePort: isNative,
    };
  });

  const progPort = mapped.find((p) => p.isProgrammingPort) || null;
  const nativePort = mapped.find((p) => p.isNativePort) || null;

  return {
    ok: true,
    hasProgrammingPort: Boolean(progPort),
    hasNativePort: Boolean(nativePort),
    recommendedPort: progPort || nativePort || null,
    ports: mapped,
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export function createBoardApiMiddleware() {
  return async (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];
    if (!urlPath.startsWith('/api/board/')) {
      return next();
    }

    if (req.method === 'GET' && urlPath === '/api/board/check') {
      const detection = await detectArduinoDuePorts();
      return sendJson(res, 200, detection);
    }

    if (req.method === 'POST' && urlPath === '/api/board/flash-firmata') {
      const body = await readJsonBody(req);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('X-Accel-Buffering', 'no');

      const emit = (obj) => {
        res.write(`${JSON.stringify(obj)}\n`);
      };

      try {
        emit({ progress: 10, stage: 'Scanning USB ports for Arduino Due...' });
        const detection = await detectArduinoDuePorts();
        const target =
          (body.port && detection.ports.find((p) => p.address === body.port)) ||
          detection.ports.find((p) => p.isProgrammingPort) ||
          (body.allowNative ? detection.ports.find((p) => p.isNativePort) : null);

        if (!target) {
          const msg = detection.hasNativePort
            ? 'Only Native USB Port detected. Move USB cable to Programming Port (next to barrel jack) to flash StandardFirmata.'
            : 'No Arduino Due detected on Programming USB port.';
          emit({ progress: 10, ok: false, error: msg });
          return res.end();
        }

        const sketchPath = getStandardFirmataSketchPath();
        if (!fs.existsSync(sketchPath)) {
          emit({
            progress: 15,
            ok: false,
            error: `StandardFirmata sketch not found at ${sketchPath}`,
          });
          return res.end();
        }

        const fqbn = target.fqbn || PROGRAMMING_FQBN;
        emit({ progress: 28, stage: `Compiling StandardFirmata for ${fqbn}...` });

        const compileRes = await runCli(['compile', '--fqbn', fqbn, sketchPath]);
        if (compileRes.code !== 0) {
          emit({
            progress: 35,
            ok: false,
            error: `Compile failed: ${compileRes.stderr.trim() || compileRes.stdout.trim()}`,
          });
          return res.end();
        }

        emit({ progress: 68, stage: `Flashing StandardFirmata to ${target.address}...` });
        const uploadRes = await runCli([
          'upload',
          '-p',
          target.address,
          '--fqbn',
          fqbn,
          sketchPath,
        ]);

        if (uploadRes.code !== 0) {
          const rawErr = (uploadRes.stderr || uploadRes.stdout || '').trim();
          const hint = rawErr.includes('No device found')
            ? ' (Hold ERASE 1s, tap RESET on the Due, ensure Web Serial is disconnected, and retry.)'
            : '';
          emit({
            progress: 68,
            ok: false,
            error: `Upload failed: ${rawErr}${hint}`,
          });
          return res.end();
        }

        emit({ progress: 92, stage: 'Resetting board and preparing Firmata handshake...' });
        await new Promise((r) => setTimeout(r, 900));

        emit({
          progress: 100,
          ok: true,
          port: target.address,
          fqbn,
          stage: 'StandardFirmata v2.5+ flashed successfully.',
        });
        return res.end();
      } catch (err) {
        emit({ progress: 0, ok: false, error: err instanceof Error ? err.message : String(err) });
        return res.end();
      }
    }

    return sendJson(res, 404, { error: 'Unknown board endpoint' });
  };
}
