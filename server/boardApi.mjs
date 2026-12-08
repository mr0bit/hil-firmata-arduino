import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const BOARD_TARGETS = {
  due: {
    id: 'due',
    name: 'Arduino Due',
    fqbn: 'arduino:sam:arduino_due_x_dbg',
    nativeFqbn: 'arduino:sam:arduino_due_x',
  },
  mega: {
    id: 'mega',
    name: 'Arduino Mega 2560',
    fqbn: 'arduino:avr:mega',
  },
  uno: {
    id: 'uno',
    name: 'Arduino Uno R3',
    fqbn: 'arduino:avr:uno',
  },
};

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
  return path.join(
    os.homedir(),
    'OneDrive',
    'Documents',
    'Arduino',
    'libraries',
    'Firmata',
    'examples',
    'StandardFirmata'
  );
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

function classifyPort(entry) {
  const portInfo = entry.port || {};
  const props = portInfo.properties || {};
  const boards = Array.isArray(entry.matching_boards) ? entry.matching_boards : [];
  const vid = String(props.vid || '').toLowerCase();
  const pid = String(props.pid || '').toLowerCase();
  const fqbnHint = String(boards[0]?.fqbn || '');
  const nameHint = String(boards[0]?.name || '');
  const isArduinoVid = vid === '0x2341' || vid === '0x2a03';

  const isDueProg =
    fqbnHint === BOARD_TARGETS.due.fqbn || (isArduinoVid && pid === '0x003d');
  const isDueNative =
    fqbnHint === BOARD_TARGETS.due.nativeFqbn || (isArduinoVid && pid === '0x003e');
  const isMega =
    fqbnHint.startsWith('arduino:avr:mega') ||
    (isArduinoVid && (pid === '0x0010' || pid === '0x0042')) ||
    /mega/i.test(nameHint);
  const isUno =
    fqbnHint.startsWith('arduino:avr:uno') ||
    (isArduinoVid && (pid === '0x0043' || pid === '0x0001' || pid === '0x0243')) ||
    /uno/i.test(nameHint);

  let boardId = null;
  let fqbn = fqbnHint;
  let boardName = nameHint || 'Unknown Serial Device';

  if (isDueProg) {
    boardId = 'due';
    fqbn = BOARD_TARGETS.due.fqbn;
    boardName = boards[0]?.name || 'Arduino Due (Programming Port)';
  } else if (isDueNative) {
    boardId = 'due';
    fqbn = BOARD_TARGETS.due.nativeFqbn;
    boardName = boards[0]?.name || 'Arduino Due (Native USB Port)';
  } else if (isMega) {
    boardId = 'mega';
    fqbn = BOARD_TARGETS.mega.fqbn;
    boardName = boards[0]?.name || 'Arduino Mega 2560';
  } else if (isUno) {
    boardId = 'uno';
    fqbn = BOARD_TARGETS.uno.fqbn;
    boardName = boards[0]?.name || 'Arduino Uno';
  }

  return {
    address: portInfo.address || portInfo.label || '',
    label: portInfo.label || portInfo.address || '',
    boardId,
    boardName,
    fqbn,
    vid,
    pid,
    isProgrammingPort: isDueProg || isMega || isUno,
    isNativePort: isDueNative,
  };
}

export async function detectArduinoBoards() {
  const res = await runCli(['board', 'list', '--format', 'json']);
  if (res.code !== 0) {
    return {
      ok: false,
      error: res.stderr.trim() || 'arduino-cli board list failed',
      detectedBoardId: null,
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
      detectedBoardId: null,
      hasProgrammingPort: false,
      hasNativePort: false,
      recommendedPort: null,
      ports: [],
    };
  }

  const rawPorts = Array.isArray(parsed.detected_ports) ? parsed.detected_ports : [];
  const mapped = rawPorts.map(classifyPort);

  const progPort = mapped.find((p) => p.isProgrammingPort) || null;
  const nativePort = mapped.find((p) => p.isNativePort) || null;
  const fallbackSerial = mapped.find((p) => p.address) || null;
  const recommendedPort = progPort || nativePort || fallbackSerial || null;

  return {
    ok: true,
    detectedBoardId: progPort?.boardId || nativePort?.boardId || null,
    hasProgrammingPort: Boolean(progPort),
    hasNativePort: Boolean(nativePort),
    recommendedPort,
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
      const detection = await detectArduinoBoards();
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
        emit({ progress: 10, stage: 'Scanning USB ports for Arduino board...' });
        const detection = await detectArduinoBoards();
        const requestedBoardId = body.boardId && BOARD_TARGETS[body.boardId] ? body.boardId : null;

        let target =
          (body.port && detection.ports.find((p) => p.address === body.port)) ||
          detection.ports.find((p) => p.isProgrammingPort) ||
          (body.allowNative ? detection.ports.find((p) => p.isNativePort) : null) ||
          (requestedBoardId && requestedBoardId !== 'due' ? detection.ports[0] : null);

        if (!target) {
          const msg =
            detection.hasNativePort && (!requestedBoardId || requestedBoardId === 'due')
              ? 'Only Due Native USB Port detected. Move USB cable to Programming Port (next to barrel jack) to flash StandardFirmata.'
              : 'No supported Arduino board detected on USB port.';
          emit({ progress: 10, ok: false, error: msg });
          return res.end();
        }

        if (target.isNativePort && (!requestedBoardId || requestedBoardId === 'due')) {
          emit({
            progress: 12,
            ok: false,
            error:
              'Due Native USB Port detected. Move USB cable to the Programming Port (next to the barrel jack) to flash StandardFirmata.',
          });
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

        const resolvedBoardId = target.boardId || requestedBoardId || 'due';
        const fqbn = target.fqbn || BOARD_TARGETS[resolvedBoardId]?.fqbn || BOARD_TARGETS.due.fqbn;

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

        emit({ progress: 68, stage: `Flashing StandardFirmata to ${target.address} (${fqbn})...` });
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
            ? ' (Hold ERASE 1s, tap RESET on the board, ensure Web Serial is disconnected, and retry.)'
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
          boardId: resolvedBoardId,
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
