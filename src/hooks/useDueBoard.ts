import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOARD_SPECS, BoardSpec } from '../data/boards';
import { ParsedFirmataEvent } from '../firmata/protocol';
import { FirmataSerialClient } from '../firmata/serialClient';
import {
  BoardId,
  ConnectionStatus,
  ConsoleDirection,
  ConsoleEntry,
  PinMode,
  PinRuntimeState,
  ServerBoardCheckResult,
  ServerPortInfo,
  WizardState,
} from '../types/due';

const MAX_HISTORY = 60;
const MAX_LOGS = 250;

function createInitialPinStatesForBoard(spec: BoardSpec, withDemoSeeds = false): Record<string, PinRuntimeState> {
  const states: Record<string, PinRuntimeState> = {};
  for (const pin of spec.pins) {
    if (pin.firmataPin !== null) {
      states[pin.id] = {
        mode: 'UNCONFIGURED',
        value: 0,
        history: [],
        edgeCount: 0,
        dacSineEnabled: false,
      };
    }
  }
  if (withDemoSeeds) {
    for (const id of ['A0', 'A1', 'A2', 'A3']) {
      if (states[id]) {
        states[id] = { ...states[id], mode: 'ANALOG', history: [], minRaw: undefined, maxRaw: undefined };
      }
    }
    if (spec.id === 'uno') {
      if (states.D11) states.D11 = { ...states.D11, mode: 'PWM', value: 128 };
      if (states.D13) states.D13 = { ...states.D13, mode: 'OUTPUT', value: 1 };
    } else if (states.D13) {
      states.D13 = { ...states.D13, mode: 'PWM', value: 128 };
    }
  }
  return states;
}

function nowTimeStr(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

export function isWebSerialSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'serial' in navigator &&
    Boolean(navigator.serial) &&
    (typeof window === 'undefined' || window.isSecureContext)
  );
}

export function isStaticPublicDemo(): boolean {
  const envDemo = import.meta.env.VITE_PUBLIC_DEMO === 'true';
  const queryDemo =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('demo') === '1';
  return envDemo || queryDemo;
}

export function useDueBoard() {
  const serialSupported = isWebSerialSupported();
  const publicDemo = isStaticPublicDemo();
  const [boardId, setBoardId] = useState<BoardId>('due');
  const [autoDetectedBoardId, setAutoDetectedBoardId] = useState<BoardId | null>(null);
  const boardSpec = BOARD_SPECS[boardId];

  const [pinStates, setPinStates] = useState<Record<string, PinRuntimeState>>(() =>
    createInitialPinStatesForBoard(BOARD_SPECS.due, publicDemo)
  );
  const [selectedPinId, setSelectedPinId] = useState<string | null>(() =>
    publicDemo ? 'A0' : null
  );
  const [watchlist, setWatchlist] = useState<string[]>(() =>
    publicDemo ? ['D13', 'A0', 'A1'] : []
  );
  const [baudRate, setBaudRate] = useState<number>(57600);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('offline');
  const [portLabel, setPortLabel] = useState<string>('');
  const [firmwareLabel, setFirmwareLabel] = useState<string>('StandardFirmata');
  const [demoMode, setDemoMode] = useState<boolean>(publicDemo);

  const [wizardState, setWizardState] = useState<WizardState>(
    serialSupported ? 'DISCONNECTED' : 'UNSUPPORTED_BROWSER'
  );
  const [wizardOpen, setWizardOpen] = useState<boolean>(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [step1Verified, setStep1Verified] = useState<boolean>(false);
  const [step2Flashed, setStep2Flashed] = useState<boolean>(false);
  const [smartJumpedToStep2, setSmartJumpedToStep2] = useState<boolean>(false);
  const [detectedServerPort, setDetectedServerPort] = useState<ServerPortInfo | null>(null);

  const [logs, setLogs] = useState<ConsoleEntry[]>(() => [
    {
      id: 'init-1',
      timestamp: nowTimeStr(),
      direction: 'SYS',
      message: publicDemo
        ? 'DUE//TWIN Live Demo active (simulated hardware). Switch boards in the header or connect a StandardFirmata board in Chrome/Edge.'
        : 'DUE//TWIN ready. Connect an Arduino Due, Mega 2560, or Uno R3 running StandardFirmata v2.5+ or enable Demo Mode.',
    },
  ]);

  const [txActive, setTxActive] = useState(false);
  const [rxActive, setRxActive] = useState(false);
  const [resetPressed, setResetPressed] = useState(false);

  const txTimerRef = useRef<number | null>(null);
  const rxTimerRef = useRef<number | null>(null);
  const pulseTimersRef = useRef<Record<string, number>>({});
  const pinStatesRef = useRef(pinStates);
  pinStatesRef.current = pinStates;
  const boardSpecRef = useRef(boardSpec);
  boardSpecRef.current = boardSpec;
  const demoModeRef = useRef(demoMode);
  demoModeRef.current = demoMode;
  const initRanRef = useRef(false);

  const appendLog = useCallback((direction: ConsoleDirection, message: string, hex?: string) => {
    setLogs((prev) => {
      const next: ConsoleEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: nowTimeStr(),
        direction,
        message,
        hex,
      };
      const merged = [...prev, next];
      return merged.length > MAX_LOGS ? merged.slice(merged.length - MAX_LOGS) : merged;
    });
  }, []);

  const switchBoardInternal = useCallback(
    (nextBoardId: BoardId, reason?: string) => {
      const nextSpec = BOARD_SPECS[nextBoardId];
      if (boardSpecRef.current.id === nextBoardId) return;
      boardSpecRef.current = nextSpec;
      setBoardId(nextBoardId);
      setPinStates(createInitialPinStatesForBoard(nextSpec, demoModeRef.current));
      setSelectedPinId((prev) => (prev && nextSpec.pinById.has(prev) ? prev : demoModeRef.current ? 'A0' : null));
      setWatchlist((prev) => prev.filter((id) => nextSpec.pinById.has(id)));
      if (reason) {
        appendLog('SYS', reason);
      }
    },
    [appendLog]
  );

  const selectBoard = useCallback(
    (nextBoardId: BoardId) => {
      switchBoardInternal(nextBoardId, `Switched board view to ${BOARD_SPECS[nextBoardId].name}.`);
    },
    [switchBoardInternal]
  );

  const flashTx = useCallback(() => {
    setTxActive(true);
    if (txTimerRef.current !== null) window.clearTimeout(txTimerRef.current);
    txTimerRef.current = window.setTimeout(() => setTxActive(false), 110);
  }, []);

  const flashRx = useCallback(() => {
    setRxActive(true);
    if (rxTimerRef.current !== null) window.clearTimeout(rxTimerRef.current);
    rxTimerRef.current = window.setTimeout(() => setRxActive(false), 110);
  }, []);

  const handleFirmataEvent = useCallback(
    (ev: ParsedFirmataEvent) => {
      if (ev.type === 'analogMapping') {
        const count = ev.mapping.size;
        const inferred: BoardId | null =
          count >= 14 ? 'mega' : count === 12 ? 'due' : count === 6 ? 'uno' : null;
        if (inferred) {
          setAutoDetectedBoardId(inferred);
          switchBoardInternal(
            inferred,
            `Auto-detected ${BOARD_SPECS[inferred].name} from Firmata analog mapping (${count} channels).`
          );
        }
        return;
      }

      const spec = boardSpecRef.current;

      if (ev.type === 'analog') {
        const pin = spec.pinByAnalogChannel.get(ev.channel);
        if (!pin) return;
        const raw =
          spec.maxAdc === 4095
            ? ev.value > 1023
              ? Math.min(4095, ev.value)
              : Math.round((ev.value / 1023) * 4095)
            : Math.min(1023, ev.value);

        setPinStates((prev) => {
          const curr = prev[pin.id];
          if (!curr || curr.mode !== 'ANALOG') return prev;
          const history = [...curr.history, raw].slice(-MAX_HISTORY);
          const minRaw = curr.minRaw === undefined ? raw : Math.min(curr.minRaw, raw);
          const maxRaw = curr.maxRaw === undefined ? raw : Math.max(curr.maxRaw, raw);
          return {
            ...prev,
            [pin.id]: { ...curr, value: raw, history, minRaw, maxRaw },
          };
        });
      } else if (ev.type === 'digital') {
        setPinStates((prev) => {
          let changed = false;
          const next = { ...prev };
          for (let bit = 0; bit < 8; bit++) {
            const firmataPin = ev.port * 8 + bit;
            const pin = spec.pinByFirmata.get(firmataPin);
            if (!pin) continue;
            const curr = next[pin.id];
            if (!curr || (curr.mode !== 'INPUT' && curr.mode !== 'INPUT_PULLUP')) continue;
            const bitVal = (ev.mask >> bit) & 1;
            if (curr.value !== bitVal) {
              changed = true;
              next[pin.id] = {
                ...curr,
                value: bitVal,
                edgeCount: curr.edgeCount + 1,
                history: [...curr.history, bitVal].slice(-MAX_HISTORY),
              };
            }
          }
          return changed ? next : prev;
        });
      }
    },
    [switchBoardInternal]
  );

  const client = useMemo(
    () =>
      new FirmataSerialClient({
        onStatusChange: (status, label) => {
          setConnectionStatus(status);
          if (label !== undefined) setPortLabel(label);
          if (status === 'connected') {
            setWizardState('CONNECTED');
          } else if (status === 'offline' || status === 'disconnected_unexpected') {
            setPortLabel('');
            if (!isWebSerialSupported()) {
              setWizardState('UNSUPPORTED_BROWSER');
            } else {
              setWizardState('DISCONNECTED');
            }
          }
        },
        onFirmwareInfo: ({ name, major, minor }) => {
          setFirmwareLabel(`${name} v${major}.${minor}`);
        },
        onEvent: handleFirmataEvent,
        onLog: appendLog,
        onTxActivity: flashTx,
        onRxActivity: flashRx,
      }),
    [appendLog, flashRx, flashTx, handleFirmataEvent]
  );

  const checkServerBoardPorts = useCallback(async (): Promise<ServerBoardCheckResult> => {
    if (publicDemo) {
      return {
        ok: false,
        error:
          'This hosted Live Demo runs without the local flashing server. Enjoy Demo Mode here, or run hil-server locally for USB auto-detection and Firmata flashing.',
        detectedBoardId: null,
        hasProgrammingPort: false,
        hasNativePort: false,
        recommendedPort: null,
        ports: [],
      };
    }
    try {
      const res = await fetch('/api/board/check', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        return {
          ok: false,
          error:
            'Local flashing backend (/api/board/check) is unavailable in static demo hosting. Run hil-server locally for server-side flashing.',
          detectedBoardId: null,
          hasProgrammingPort: false,
          hasNativePort: false,
          recommendedPort: null,
          ports: [],
        };
      }
      const data = (await res.json()) as ServerBoardCheckResult;
      setDetectedServerPort(data.recommendedPort ?? null);
      if (data.detectedBoardId) {
        setAutoDetectedBoardId(data.detectedBoardId);
        switchBoardInternal(
          data.detectedBoardId,
          `Auto-detected ${BOARD_SPECS[data.detectedBoardId].name} on ${data.recommendedPort?.address || 'USB'}.`
        );
      } else {
        setAutoDetectedBoardId(null);
      }
      return data;
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to reach server board detection API',
        detectedBoardId: null,
        hasProgrammingPort: false,
        hasNativePort: false,
        recommendedPort: null,
        ports: [],
      };
    }
  }, [publicDemo, switchBoardInternal]);

  // Initial load probe
  useEffect(() => {
    if (initRanRef.current) return;
    initRanRef.current = true;

    if (publicDemo) {
      return;
    }

    void (async () => {
      if (!serialSupported) {
        setWizardState('UNSUPPORTED_BROWSER');
        setStep1Verified(false);
        setSmartJumpedToStep2(false);
        setWizardStep(1);
        setWizardOpen(true);
        return;
      }

      const check = await checkServerBoardPorts();
      if (!check.hasProgrammingPort) {
        setWizardState('DISCONNECTED');
        setStep1Verified(false);
        setSmartJumpedToStep2(false);
        setWizardStep(1);
        setWizardOpen(true);
        return;
      }

      const granted = await navigator.serial?.getPorts().catch(() => []);
      if (granted && granted.length > 0) {
        const res = await client.connect(baudRate, true);
        if (res.outcome === 'CONNECTED') {
          if (res.detectedBoardId) {
            setAutoDetectedBoardId(res.detectedBoardId);
            switchBoardInternal(res.detectedBoardId);
          }
          setWizardState('CONNECTED');
          setStep1Verified(true);
          setStep2Flashed(true);
          setSmartJumpedToStep2(false);
          setWizardOpen(false);
          return;
        }
        if (res.outcome === 'NO_FIRMATA') {
          if (res.detectedBoardId) {
            setAutoDetectedBoardId(res.detectedBoardId);
            switchBoardInternal(res.detectedBoardId);
          }
          setWizardState('NO_FIRMATA');
          setStep1Verified(true);
          setStep2Flashed(false);
          setSmartJumpedToStep2(true);
          setWizardStep(2);
          setWizardOpen(true);
          return;
        }
      }

      setWizardState('DISCONNECTED');
    })();
  }, [baudRate, checkServerBoardPorts, client, publicDemo, serialSupported, switchBoardInternal]);

  const connectSerial = useCallback(async () => {
    if (!serialSupported) {
      setWizardState('UNSUPPORTED_BROWSER');
      setStep1Verified(false);
      setSmartJumpedToStep2(false);
      setWizardStep(1);
      setWizardOpen(true);
      return;
    }

    const res = await client.connect(baudRate, false);
    if (res.outcome === 'CONNECTED') {
      if (res.detectedBoardId) {
        setAutoDetectedBoardId(res.detectedBoardId);
        switchBoardInternal(res.detectedBoardId);
      }
      setDemoMode(false);
      setWizardState('CONNECTED');
      setStep1Verified(true);
      setStep2Flashed(true);
      setSmartJumpedToStep2(false);
      setWizardOpen(false);
      return;
    }

    if (res.outcome === 'NO_FIRMATA') {
      if (res.detectedBoardId) {
        setAutoDetectedBoardId(res.detectedBoardId);
        switchBoardInternal(res.detectedBoardId);
      }
      setWizardState('NO_FIRMATA');
      setStep1Verified(true);
      setStep2Flashed(false);
      setSmartJumpedToStep2(true);
      setWizardStep(2);
      setWizardOpen(true);
      return;
    }

    const check = await checkServerBoardPorts();
    if (check.hasProgrammingPort) {
      setWizardState('DISCONNECTED');
      setStep1Verified(true);
      setSmartJumpedToStep2(false);
      setWizardStep(1);
      setWizardOpen(true);
    } else {
      setWizardState('DISCONNECTED');
      setStep1Verified(false);
      setSmartJumpedToStep2(false);
      setWizardStep(1);
      setWizardOpen(true);
    }
    return () => {
      // no-op cleanup
    };
  }, [baudRate, checkServerBoardPorts, client, publicDemo, serialSupported, switchBoardInternal]);

  const disconnectSerial = useCallback(async () => {
    await client.disconnect();
    setWizardState(serialSupported ? 'DISCONNECTED' : 'UNSUPPORTED_BROWSER');
  }, [client, serialSupported]);

  const reconnectSerial = useCallback(async () => {
    const res = await client.reconnectLast(baudRate);
    if (res.outcome === 'NO_FIRMATA') {
      setWizardState('NO_FIRMATA');
      setStep1Verified(true);
      setSmartJumpedToStep2(true);
      setWizardStep(2);
      setWizardOpen(true);
    }
  }, [baudRate, client]);

  const dismissDisconnect = useCallback(() => {
    setConnectionStatus('offline');
    setWizardState(serialSupported ? 'DISCONNECTED' : 'UNSUPPORTED_BROWSER');
  }, [serialSupported]);

  const openSetupWizard = useCallback(() => {
    if (wizardState === 'NO_FIRMATA') {
      setStep1Verified(true);
      setSmartJumpedToStep2(true);
      setWizardStep(2);
    } else if (wizardState === 'CONNECTED') {
      setStep1Verified(true);
      setStep2Flashed(true);
      setWizardStep(3);
    } else {
      setWizardStep(1);
    }
    setWizardOpen(true);
  }, [wizardState]);

  const verifyHardwareStep1 = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
    port?: ServerPortInfo | null;
  }> => {
    if (!serialSupported) {
      setWizardState('UNSUPPORTED_BROWSER');
      setStep1Verified(false);
      return {
        ok: false,
        error:
          'Compatible browser required: open DUE//TWIN in Chrome, Edge, or Opera over localhost/HTTPS.',
      };
    }

    const check = await checkServerBoardPorts();
    if (!check.ok) {
      return { ok: false, error: check.error || 'Server USB port scan failed.' };
    }

    if (check.hasProgrammingPort) {
      setStep1Verified(true);
      setSmartJumpedToStep2(false);
      appendLog(
        'SYS',
        `Hardware verified: ${check.recommendedPort?.boardName} (${check.recommendedPort?.address})`
      );
      return { ok: true, port: check.recommendedPort };
    }

    setStep1Verified(false);
    if (check.hasNativePort) {
      return {
        ok: false,
        error: `Due Native USB (${check.recommendedPort?.address}) detected — move the cable to the Programming USB port (A) next to the barrel jack.`,
        port: check.recommendedPort,
      };
    }

    if (check.ports.length > 0 && boardSpecRef.current.id !== 'due') {
      // Compatible clone bridge (e.g., CH340/FTDI) for Mega/Uno
      setStep1Verified(true);
      setSmartJumpedToStep2(false);
      appendLog('SYS', `Serial port detected (${check.ports[0].address}) for ${boardSpecRef.current.name}.`);
      return { ok: true, port: check.ports[0] };
    }

    return {
      ok: false,
      error: `No ${boardSpecRef.current.name} detected on USB. Check your data-capable USB cable and retry.`,
    };
  }, [appendLog, checkServerBoardPorts, serialSupported]);

  const verifyFirmataHandshakeStep2 = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
    needsPortGrant?: boolean;
    dismissed?: boolean;
  }> => {
    setBaudRate(57600);
    appendLog('SYS', 'Requesting USB serial port permission for 0xF9 handshake @ 57600 baud...');
    const handshake = await client.connect(57600, false);
    if (handshake.outcome === 'CONNECTED') {
      if (handshake.detectedBoardId) {
        setAutoDetectedBoardId(handshake.detectedBoardId);
        switchBoardInternal(handshake.detectedBoardId);
      }
      setDemoMode(false);
      setWizardState('CONNECTED');
      setStep2Flashed(true);
      setSmartJumpedToStep2(false);
      return { ok: true };
    }
    if (handshake.outcome === 'NO_FIRMATA') {
      return {
        ok: false,
        error: '0xF9 handshake timed out. Wait 1s or tap Reset on the board and retry.',
      };
    }
    if (handshake.reason === 'Port picker dismissed') {
      return {
        ok: false,
        needsPortGrant: true,
        dismissed: true,
        error: 'No port was selected in the browser prompt. Click again and select your Arduino COM port.',
      };
    }
    return {
      ok: false,
      needsPortGrant: true,
      error: handshake.reason || 'Failed to open Web Serial port.',
    };
  }, [appendLog, client, switchBoardInternal]);

  const flashFirmataStep2 = useCallback(
    async (
      onProgress: (pct: number, stage: string) => void
    ): Promise<{ ok: boolean; error?: string; needsPortGrant?: boolean; notice?: string }> => {
      if (client.isOpen) {
        await client.disconnect();
      }

      const activeSpec = boardSpecRef.current;
      onProgress(8, `Starting server-side StandardFirmata flash (${activeSpec.name})...`);
      appendLog('TX', `POST /api/board/flash-firmata (${activeSpec.name} · ${activeSpec.fqbn})`);

      let flashOk = false;
      let flashError: string | undefined;

      try {
        if (publicDemo) {
          throw new Error(
            'Server-side Firmata flashing requires running hil-server locally with arduino-cli.'
          );
        }
        const res = await fetch('/api/board/flash-firmata', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            boardId: activeSpec.id,
            port: detectedServerPort?.address,
          }),
        });

        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || contentType.includes('text/html') || !res.body) {
          throw new Error(
            'Flashing endpoint unavailable in static demo hosting. Run hil-server locally to flash StandardFirmata.'
          );
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
              const evt = JSON.parse(trimmed) as {
                progress?: number;
                stage?: string;
                ok?: boolean;
                error?: string;
              };
              if (typeof evt.progress === 'number' && evt.stage) {
                onProgress(evt.progress, evt.stage);
              }
              if (evt.ok === true) {
                flashOk = true;
              } else if (evt.ok === false) {
                flashError = evt.error || 'Flashing failed on server.';
              }
            } catch {
              // ignore partial JSON line
            }
          }
        }
      } catch (err) {
        flashError = err instanceof Error ? err.message : 'Network error calling flash endpoint';
      }

      if (!flashOk) {
        appendLog('ERR', flashError || 'Firmata flash failed.');
        return { ok: false, error: flashError || 'Firmata flash failed.' };
      }

      appendLog('SYS', 'Flash complete. Running Web Serial 0xF9 Firmata handshake at 57600 baud...');
      onProgress(95, 'Verifying 0xF9 Firmata handshake at 57600 baud...');
      setBaudRate(57600);

      const handshake = await client.connect(57600, true);

      if (handshake.outcome === 'CONNECTED') {
        setDemoMode(false);
        setWizardState('CONNECTED');
        setStep2Flashed(true);
        setSmartJumpedToStep2(false);
        onProgress(100, 'StandardFirmata v2.5+ verified at 57600 baud');
        return { ok: true };
      }

      if (handshake.outcome === 'NO_FIRMATA') {
        const msg = 'Flash finished, but 0xF9 handshake timed out. Wait 1s or tap Reset and retry.';
        appendLog('ERR', msg);
        return { ok: false, error: msg };
      }

      const notice =
        'StandardFirmata flashed successfully! Click below to select the USB port and verify the 0xF9 handshake.';
      appendLog('SYS', notice);
      return { ok: false, needsPortGrant: true, notice };
    },
    [appendLog, client, detectedServerPort, publicDemo]
  );

  const toggleDemoMode = useCallback(
    (enabled: boolean) => {
      setDemoMode(enabled);
      const spec = boardSpecRef.current;
      if (enabled) {
        appendLog(
          'SYS',
          `Demo Mode enabled (${spec.name}): simulating ${spec.adcBits}-bit analog waves on A0–A3 and interactive I/O.`
        );
        setPinStates((prev) => {
          const next = { ...prev };
          for (const id of ['A0', 'A1', 'A2', 'A3']) {
            if (next[id] && next[id].mode === 'UNCONFIGURED') {
              next[id] = { ...next[id], mode: 'ANALOG', history: [], minRaw: undefined, maxRaw: undefined };
            }
          }
          if (spec.id === 'uno') {
            if (next.D11 && next.D11.mode === 'UNCONFIGURED') {
              next.D11 = { ...next.D11, mode: 'PWM', value: 128 };
            }
            if (next.D13 && next.D13.mode === 'UNCONFIGURED') {
              next.D13 = { ...next.D13, mode: 'OUTPUT', value: 1 };
            }
          } else if (next.D13 && next.D13.mode === 'UNCONFIGURED') {
            next.D13 = { ...next.D13, mode: 'PWM', value: 128 };
          }
          return next;
        });
        setWatchlist((prev) => (prev.length === 0 ? ['D13', 'A0', 'A1'] : prev));
        setSelectedPinId((prev) => (prev && spec.pinById.has(prev) ? prev : 'A0'));
      } else {
        appendLog('SYS', 'Demo Mode disabled.');
      }
    },
    [appendLog]
  );

  // Demo Mode simulation loop (20 Hz), scaled to active board's maxAdc
  useEffect(() => {
    if (!demoMode) return;
    let tick = 0;
    const interval = window.setInterval(() => {
      tick += 1;
      const t = tick * 0.12;
      const spec = boardSpecRef.current;
      const maxAdc = spec.maxAdc;
      const half = maxAdc / 2;
      flashRx();

      setPinStates((prev) => {
        const next = { ...prev };
        let anyUpdated = false;

        for (let ch = 0; ch < 16; ch++) {
          const id = `A${ch}`;
          const st = next[id];
          if (!st || st.mode !== 'ANALOG') continue;
          anyUpdated = true;
          const freq = 0.6 + ch * 0.35;
          const phase = ch * 1.1;
          const noise = (Math.random() - 0.5) * (maxAdc * 0.022);
          const wave =
            ch === 0
              ? half + half * 0.72 * Math.sin(t * 0.9) + noise
              : ch === 1
                ? half + half * 0.65 * Math.cos(t * 1.5 + phase) + noise
                : ch === 2
                  ? half * 0.9 + half * 0.54 * Math.sin(t * freq) * Math.cos(t * 0.35) + noise
                  : half * 0.8 + half * 0.46 * Math.sin(t * freq + phase) + noise;
          const raw = Math.max(0, Math.min(maxAdc, Math.round(wave)));
          const history = [...st.history, raw].slice(-MAX_HISTORY);
          const minRaw = currMin(st.minRaw, raw);
          const maxRaw = currMax(st.maxRaw, raw);
          next[id] = { ...st, value: raw, history, minRaw, maxRaw };
        }

        for (const dacId of ['DAC0', 'DAC1']) {
          const st = next[dacId];
          if (st && st.mode === 'DAC' && st.dacSineEnabled) {
            anyUpdated = true;
            const raw = Math.round(2047.5 + 1900 * Math.sin(t * 1.4));
            next[dacId] = { ...st, value: raw };
          }
        }

        if (tick % 40 === 0) {
          for (const pin of spec.pins) {
            if (pin.firmataPin === null) continue;
            const st = next[pin.id];
            if (!st || (st.mode !== 'INPUT' && st.mode !== 'INPUT_PULLUP')) continue;
            anyUpdated = true;
            const toggled = st.value ? 0 : 1;
            next[pin.id] = {
              ...st,
              value: toggled,
              edgeCount: st.edgeCount + 1,
              history: [...st.history, toggled].slice(-MAX_HISTORY),
            };
          }
        }

        return anyUpdated ? next : prev;
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [demoMode, flashRx]);

  // DAC Sine Test over live Serial when connected
  useEffect(() => {
    if (demoMode || connectionStatus !== 'connected') return;
    let tick = 0;
    const timer = window.setInterval(() => {
      tick += 1;
      const spec = boardSpecRef.current;
      for (const dacId of ['DAC0', 'DAC1']) {
        const st = pinStatesRef.current[dacId];
        const pin = spec.pinById.get(dacId);
        if (st && pin && pin.firmataPin !== null && st.mode === 'DAC' && st.dacSineEnabled) {
          const raw = Math.round(2047.5 + 1900 * Math.sin(tick * 0.25));
          setPinStates((prev) => ({
            ...prev,
            [dacId]: { ...prev[dacId], value: raw },
          }));
          void client.analogWrite(pin.firmataPin, raw, pin.displayName);
        }
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [client, connectionStatus, demoMode]);

  const setPinMode = useCallback(
    async (pinId: string, mode: PinMode) => {
      const spec = boardSpecRef.current;
      const pin = spec.pinById.get(pinId);
      if (!pin || pin.firmataPin === null) return;

      const prevState = pinStatesRef.current[pinId];
      const defaultVal = mode === 'INPUT_PULLUP' ? 1 : mode === 'DAC' ? 2048 : 0;

      setPinStates((prev) => ({
        ...prev,
        [pinId]: {
          mode,
          value: defaultVal,
          history: [],
          edgeCount: 0,
          dacSineEnabled: false,
          minRaw: undefined,
          maxRaw: undefined,
        },
      }));

      if (connectionStatus === 'connected') {
        if (prevState?.mode === 'ANALOG' && mode !== 'ANALOG' && pin.analogChannel !== undefined) {
          await client.setAnalogReporting(pin.analogChannel, false, pin.displayName);
        }
        await client.setPinMode(pin.firmataPin, mode, pin.displayName);
        if (mode === 'ANALOG' && pin.analogChannel !== undefined) {
          await client.setAnalogReporting(pin.analogChannel, true, pin.displayName);
        }
        if (mode === 'OUTPUT') {
          await client.digitalWrite(pin.firmataPin, 0, pin.displayName);
        } else if (mode === 'DAC') {
          await client.analogWrite(pin.firmataPin, defaultVal, pin.displayName);
        }
      } else if (demoMode) {
        appendLog('TX', `[DEMO] SET_PIN_MODE ${pin.displayName} -> ${mode}`);
      }
    },
    [appendLog, client, connectionStatus, demoMode]
  );

  const setPinValue = useCallback(
    async (pinId: string, value: number) => {
      const spec = boardSpecRef.current;
      const pin = spec.pinById.get(pinId);
      if (!pin || pin.firmataPin === null) return;
      const st = pinStatesRef.current[pinId];
      if (!st) return;

      const clamped =
        st.mode === 'OUTPUT'
          ? value ? 1 : 0
          : st.mode === 'PWM'
            ? Math.max(0, Math.min(255, Math.round(value)))
            : st.mode === 'DAC'
              ? Math.max(0, Math.min(4095, Math.round(value)))
              : value;

      setPinStates((prev) => ({
        ...prev,
        [pinId]: { ...prev[pinId], value: clamped },
      }));

      if (connectionStatus === 'connected') {
        if (st.mode === 'OUTPUT') {
          await client.digitalWrite(pin.firmataPin, clamped as 0 | 1, pin.displayName);
        } else if (st.mode === 'PWM' || st.mode === 'DAC') {
          await client.analogWrite(pin.firmataPin, clamped, pin.displayName);
        }
      } else if (demoMode) {
        appendLog(
          'TX',
          `[DEMO] ${st.mode === 'OUTPUT' ? 'DIGITAL_WRITE' : 'ANALOG_WRITE'} ${pin.displayName} = ${clamped}`
        );
      }
    },
    [appendLog, client, connectionStatus, demoMode]
  );

  const pulsePin500ms = useCallback(
    async (pinId: string) => {
      const pin = boardSpecRef.current.pinById.get(pinId);
      if (!pin || pin.firmataPin === null) return;
      if (pulseTimersRef.current[pinId]) {
        window.clearTimeout(pulseTimersRef.current[pinId]);
      }
      await setPinValue(pinId, 1);
      pulseTimersRef.current[pinId] = window.setTimeout(() => {
        void setPinValue(pinId, 0);
        delete pulseTimersRef.current[pinId];
      }, 500);
    },
    [setPinValue]
  );

  const toggleDacSine = useCallback(
    (pinId: string, enabled: boolean) => {
      setPinStates((prev) => {
        const st = prev[pinId];
        if (!st) return prev;
        return { ...prev, [pinId]: { ...st, dacSineEnabled: enabled } };
      });
      appendLog('SYS', `${pinId} waveform set to ${enabled ? 'Sine Test' : 'DC Level'}.`);
    },
    [appendLog]
  );

  const resetEdgeCounter = useCallback((pinId: string) => {
    setPinStates((prev) => {
      const st = prev[pinId];
      if (!st) return prev;
      return { ...prev, [pinId]: { ...st, edgeCount: 0 } };
    });
  }, []);

  const toggleSimulatedInput = useCallback(
    (pinId: string) => {
      if (!demoMode) return;
      setPinStates((prev) => {
        const st = prev[pinId];
        if (!st || (st.mode !== 'INPUT' && st.mode !== 'INPUT_PULLUP')) return prev;
        const nextVal = st.value ? 0 : 1;
        return {
          ...prev,
          [pinId]: {
            ...st,
            value: nextVal,
            edgeCount: st.edgeCount + 1,
            history: [...st.history, nextVal].slice(-MAX_HISTORY),
          },
        };
      });
    },
    [demoMode]
  );

  const triggerBoardReset = useCallback(async () => {
    setResetPressed(true);
    window.setTimeout(() => setResetPressed(false), 240);

    if (connectionStatus === 'connected') {
      await client.systemReset();
    } else if (demoMode) {
      appendLog('TX', '[DEMO] SYSTEM_RESET (0xFF)');
    } else {
      appendLog('SYS', 'Reset clicked (connect hardware or enable Demo Mode to send 0xFF).');
      return;
    }

    setPinStates(createInitialPinStatesForBoard(boardSpecRef.current, false));
  }, [appendLog, client, connectionStatus, demoMode]);

  const toggleWatchlistPin = useCallback((pinId: string) => {
    setWatchlist((prev) =>
      prev.includes(pinId) ? prev.filter((id) => id !== pinId) : [...prev, pinId]
    );
  }, []);

  const clearWatchlist = useCallback(() => {
    setWatchlist([]);
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const isBoardPowered =
    connectionStatus === 'connected' || connectionStatus === 'handshaking' || demoMode;

  return {
    serialSupported,
    boardId,
    boardSpec,
    autoDetectedBoardId,
    selectBoard,
    pinStates,
    selectedPinId,
    setSelectedPinId,
    watchlist,
    toggleWatchlistPin,
    clearWatchlist,
    baudRate,
    setBaudRate,
    connectionStatus,
    portLabel,
    firmwareLabel,
    demoMode,
    toggleDemoMode,
    connectSerial,
    disconnectSerial,
    reconnectSerial,
    dismissDisconnect,
    wizardState,
    wizardOpen,
    setWizardOpen,
    wizardStep,
    setWizardStep,
    step1Verified,
    step2Flashed,
    smartJumpedToStep2,
    detectedServerPort,
    openSetupWizard,
    verifyHardwareStep1,
    flashFirmataStep2,
    verifyFirmataHandshakeStep2,
    setPinMode,
    setPinValue,
    pulsePin500ms,
    toggleDacSine,
    resetEdgeCounter,
    toggleSimulatedInput,
    triggerBoardReset,
    logs,
    clearLogs,
    txActive,
    rxActive,
    resetPressed,
    isBoardPowered,
  };
}

function currMin(curr: number | undefined, next: number): number {
  return curr === undefined ? next : Math.min(curr, next);
}

function currMax(curr: number | undefined, next: number): number {
  return curr === undefined ? next : Math.max(curr, next);
}
