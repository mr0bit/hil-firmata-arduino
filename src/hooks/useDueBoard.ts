import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ARDUINO_DUE_PINS,
  PIN_BY_ANALOG_CHANNEL,
  PIN_BY_FIRMATA,
  PIN_BY_ID,
} from '../data/duePins';
import { ParsedFirmataEvent } from '../firmata/protocol';
import { FirmataSerialClient } from '../firmata/serialClient';
import {
  ConnectionStatus,
  ConsoleDirection,
  ConsoleEntry,
  PinMode,
  PinRuntimeState,
} from '../types/due';

const MAX_HISTORY = 60;
const MAX_LOGS = 250;

function createInitialPinStates(): Record<string, PinRuntimeState> {
  const states: Record<string, PinRuntimeState> = {};
  for (const pin of ARDUINO_DUE_PINS) {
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

export function useDueBoard() {
  const [pinStates, setPinStates] = useState<Record<string, PinRuntimeState>>(createInitialPinStates);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [baudRate, setBaudRate] = useState<number>(57600);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('offline');
  const [portLabel, setPortLabel] = useState<string>('');
  const [firmwareLabel, setFirmwareLabel] = useState<string>('StandardFirmata');
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [logs, setLogs] = useState<ConsoleEntry[]>([
    {
      id: 'init-1',
      timestamp: nowTimeStr(),
      direction: 'SYS',
      message: 'DUE//TWIN ready. Connect an Arduino Due running StandardFirmata v2.5+ or enable Demo Mode.',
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

  const handleFirmataEvent = useCallback((ev: ParsedFirmataEvent) => {
    if (ev.type === 'analog') {
      const pin = PIN_BY_ANALOG_CHANNEL.get(ev.channel);
      if (!pin) return;
      // Scale 10-bit Firmata reading up only if standard 0..1023? Keep raw 12-bit if >1023, else map cleanly
      const raw12 = ev.value > 1023 ? Math.min(4095, ev.value) : Math.round((ev.value / 1023) * 4095);
      setPinStates((prev) => {
        const curr = prev[pin.id];
        if (!curr || curr.mode !== 'ANALOG') return prev;
        const history = [...curr.history, raw12].slice(-MAX_HISTORY);
        const minRaw = curr.minRaw === undefined ? raw12 : Math.min(curr.minRaw, raw12);
        const maxRaw = curr.maxRaw === undefined ? raw12 : Math.max(curr.maxRaw, raw12);
        return {
          ...prev,
          [pin.id]: { ...curr, value: raw12, history, minRaw, maxRaw },
        };
      });
    } else if (ev.type === 'digital') {
      setPinStates((prev) => {
        let changed = false;
        const next = { ...prev };
        for (let bit = 0; bit < 8; bit++) {
          const firmataPin = ev.port * 8 + bit;
          const pin = PIN_BY_FIRMATA.get(firmataPin);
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
  }, []);

  const client = useMemo(
    () =>
      new FirmataSerialClient({
        onStatusChange: (status, label) => {
          setConnectionStatus(status);
          if (label !== undefined) setPortLabel(label);
          if (status === 'offline') {
            setPortLabel('');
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

  const connectSerial = useCallback(async () => {
    const ok = await client.connect(baudRate);
    if (ok) {
      setDemoMode(false);
    }
  }, [baudRate, client]);

  const disconnectSerial = useCallback(async () => {
    await client.disconnect();
  }, [client]);

  const reconnectSerial = useCallback(async () => {
    await client.reconnectLast(baudRate);
  }, [baudRate, client]);

  const dismissDisconnect = useCallback(() => {
    setConnectionStatus('offline');
  }, []);

  const toggleDemoMode = useCallback(
    (enabled: boolean) => {
      setDemoMode(enabled);
      if (enabled) {
        appendLog('SYS', 'Demo Mode enabled: simulating 12-bit analog waves on A0–A3 and interactive I/O.');
        setPinStates((prev) => {
          const next = { ...prev };
          for (const id of ['A0', 'A1', 'A2', 'A3']) {
            if (next[id] && next[id].mode === 'UNCONFIGURED') {
              next[id] = { ...next[id], mode: 'ANALOG', history: [], minRaw: undefined, maxRaw: undefined };
            }
          }
          if (next.D13 && next.D13.mode === 'UNCONFIGURED') {
            next.D13 = { ...next.D13, mode: 'PWM', value: 128 };
          }
          return next;
        });
        setWatchlist((prev) => (prev.length === 0 ? ['D13', 'A0', 'A1'] : prev));
        setSelectedPinId((prev) => prev ?? 'A0');
      } else {
        appendLog('SYS', 'Demo Mode disabled.');
      }
    },
    [appendLog]
  );

  // Demo Mode simulation loop (20 Hz)
  useEffect(() => {
    if (!demoMode) return;
    let tick = 0;
    const interval = window.setInterval(() => {
      tick += 1;
      const t = tick * 0.12;
      flashRx();
      setPinStates((prev) => {
        const next = { ...prev };
        let anyUpdated = false;

        // Simulate A0..A11 if configured as ANALOG
        for (let ch = 0; ch < 12; ch++) {
          const id = `A${ch}`;
          const st = next[id];
          if (!st || st.mode !== 'ANALOG') continue;
          anyUpdated = true;
          const freq = 0.6 + ch * 0.35;
          const phase = ch * 1.1;
          const noise = (Math.random() - 0.5) * 90;
          const wave =
            ch === 0
              ? 2048 + 1500 * Math.sin(t * 0.9) + noise
              : ch === 1
                ? 2048 + 1350 * Math.cos(t * 1.5 + phase) + noise
                : ch === 2
                  ? 1850 + 1100 * Math.sin(t * freq) * Math.cos(t * 0.35) + noise
                  : 1650 + 950 * Math.sin(t * freq + phase) + noise;
          const raw = Math.max(0, Math.min(4095, Math.round(wave)));
          const history = [...st.history, raw].slice(-MAX_HISTORY);
          const minRaw = st.minRaw === undefined ? raw : Math.min(st.minRaw, raw);
          const maxRaw = st.maxRaw === undefined ? raw : Math.max(st.maxRaw, raw);
          next[id] = { ...st, value: raw, history, minRaw, maxRaw };
        }

        // Simulate DAC Sine Test if enabled
        for (const dacId of ['DAC0', 'DAC1']) {
          const st = next[dacId];
          if (st && st.mode === 'DAC' && st.dacSineEnabled) {
            anyUpdated = true;
            const raw = Math.round(2047.5 + 1900 * Math.sin(t * 1.4));
            next[dacId] = { ...st, value: raw };
          }
        }

        // Periodic simulated digital input toggle every ~2s on INPUT pins in Demo Mode
        if (tick % 40 === 0) {
          for (const pin of ARDUINO_DUE_PINS) {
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
      for (const dacId of ['DAC0', 'DAC1']) {
        const st = pinStatesRef.current[dacId];
        const pin = PIN_BY_ID.get(dacId);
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
      const pin = PIN_BY_ID.get(pinId);
      if (!pin || pin.firmataPin === null) return;

      const prevState = pinStatesRef.current[pinId];
      const defaultVal =
        mode === 'INPUT_PULLUP' ? 1 : mode === 'DAC' ? 2048 : 0;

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
      const pin = PIN_BY_ID.get(pinId);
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
      const pin = PIN_BY_ID.get(pinId);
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

    setPinStates(createInitialPinStates());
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

  const isBoardPowered = connectionStatus === 'connected' || connectionStatus === 'handshaking' || demoMode;

  return {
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
