import { BoardId, PinMode } from '../types/due';
import {
  encodeAnalogMappingQuery,
  encodeAnalogWrite,
  encodeQueryFirmware,
  encodeReportAnalog,
  encodeReportDigital,
  encodeReportVersion,
  encodeSamplingInterval,
  encodeSetDigitalPinValue,
  encodeSetPinMode,
  encodeSystemReset,
  FirmataParser,
  formatHex,
  ParsedFirmataEvent,
} from './protocol';

export interface SerialClientCallbacks {
  onStatusChange: (status: 'offline' | 'handshaking' | 'connected' | 'disconnected_unexpected', label?: string) => void;
  onFirmwareInfo: (info: { name: string; major: number; minor: number }) => void;
  onEvent: (event: ParsedFirmataEvent) => void;
  onLog: (direction: 'TX' | 'RX' | 'SYS' | 'ERR', message: string, hex?: string) => void;
  onTxActivity: () => void;
  onRxActivity: () => void;
}

export type HandshakeOutcome =
  | { outcome: 'CONNECTED'; portLabel: string; detectedBoardId?: BoardId | null }
  | { outcome: 'NO_FIRMATA'; portLabel: string; detectedBoardId?: BoardId | null }
  | { outcome: 'DISCONNECTED'; reason?: string };

export function detectBoardIdFromPort(port: SerialPort): BoardId | null {
  const info = port.getInfo();
  const vid = info.usbVendorId;
  const pid = info.usbProductId;
  if (vid !== 0x2341 && vid !== 0x2a03) return null;
  if (pid === 0x003d || pid === 0x003e) return 'due';
  if (pid === 0x0010 || pid === 0x0042) return 'mega';
  if (pid === 0x0043 || pid === 0x0001 || pid === 0x0243) return 'uno';
  return null;
}

export function describeUsbPort(port: SerialPort): string {
  const info = port.getInfo();
  const vid = info.usbVendorId;
  const pid = info.usbProductId;
  if ((vid === 0x2341 || vid === 0x2a03) && pid === 0x003d) {
    return 'Programming Port';
  }
  if ((vid === 0x2341 || vid === 0x2a03) && pid === 0x003e) {
    return 'Native USB';
  }
  if ((vid === 0x2341 || vid === 0x2a03) && (pid === 0x0010 || pid === 0x0042)) {
    return 'Mega 2560 USB';
  }
  if ((vid === 0x2341 || vid === 0x2a03) && (pid === 0x0043 || pid === 0x0001 || pid === 0x0243)) {
    return 'Uno R3 USB';
  }
  if (vid !== undefined && pid !== undefined) {
    return `USB ${vid.toString(16).padStart(4, '0')}:${pid.toString(16).padStart(4, '0')}`;
  }
  return 'USB Serial';
}

export function isArduinoDueProgrammingPort(port: SerialPort): boolean {
  const info = port.getInfo();
  return (info.usbVendorId === 0x2341 || info.usbVendorId === 0x2a03) && info.usbProductId === 0x003d;
}

export class FirmataSerialClient {
  private port: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private parser = new FirmataParser();
  private keepReading = false;
  private handshakeTimer: number | null = null;
  private handshakeCompleted = false;
  private handshakeWaiter: ((ok: boolean) => void) | null = null;
  private callbacks: SerialClientCallbacks;
  private disconnectHandler: ((ev: Event) => void) | null = null;

  constructor(callbacks: SerialClientCallbacks) {
    this.callbacks = callbacks;
  }

  get isOpen(): boolean {
    return this.port !== null;
  }

  async connect(baudRate: number, reuseGrantedOnly = false): Promise<HandshakeOutcome> {
    if (!('serial' in navigator) || !navigator.serial || !window.isSecureContext) {
      this.callbacks.onLog('ERR', 'Web Serial API is unavailable in this browser/context.');
      return { outcome: 'DISCONNECTED', reason: 'Web Serial unsupported' };
    }

    let selectedPort: SerialPort | null = null;

    if (reuseGrantedOnly) {
      const granted = await navigator.serial.getPorts();
      selectedPort =
        granted.find(isArduinoDueProgrammingPort) ||
        granted[0] ||
        null;
      if (!selectedPort) {
        return { outcome: 'DISCONNECTED', reason: 'No previously granted USB port' };
      }
    } else {
      try {
        selectedPort = await navigator.serial.requestPort();
      } catch (err) {
        const error = err as Error;
        if (error.name === 'NotFoundError') {
          this.callbacks.onLog('SYS', 'USB port picker closed without selecting a device.');
          return { outcome: 'DISCONNECTED', reason: 'Port picker dismissed' };
        }
        this.callbacks.onLog('ERR', `Port selection failed (${error.name}): ${error.message}`);
        return { outcome: 'DISCONNECTED', reason: `${error.name}: ${error.message}` };
      }
    }

    return this.openPortAndHandshake(selectedPort, baudRate);
  }

  async reconnectLast(baudRate: number): Promise<HandshakeOutcome> {
    if (!('serial' in navigator) || !navigator.serial) {
      return { outcome: 'DISCONNECTED' };
    }
    const ports = await navigator.serial.getPorts();
    const target = ports.find(isArduinoDueProgrammingPort) || ports[0];
    if (target) {
      return this.openPortAndHandshake(target, baudRate);
    }
    return this.connect(baudRate, false);
  }

  private async openPortAndHandshake(targetPort: SerialPort, baudRate: number): Promise<HandshakeOutcome> {
    await this.closeInternal(false);

    this.port = targetPort;
    this.parser = new FirmataParser();
    this.handshakeCompleted = false;
    const portLabel = describeUsbPort(targetPort);

    try {
      this.callbacks.onStatusChange('handshaking', portLabel);
      await targetPort.open({ baudRate });
      await targetPort.setSignals({ dataTerminalReady: true, requestToSend: true }).catch(() => {});
      this.callbacks.onLog('SYS', `Opened ${portLabel} @ ${baudRate} baud. Querying Firmata (0xF9 / 0x79)...`);

      this.attachDisconnectListener();
      this.keepReading = true;
      void this.readLoop();

      const handshakePromise = new Promise<boolean>((resolve) => {
        this.handshakeWaiter = resolve;
        this.handshakeTimer = window.setTimeout(() => {
          if (this.handshakeWaiter) {
            const w = this.handshakeWaiter;
            this.handshakeWaiter = null;
            w(false);
          }
        }, 3800);
      });

      await this.sendRaw(encodeReportVersion(), 'REPORT_VERSION (0xF9)');
      await this.sendRaw(encodeQueryFirmware(), 'QUERY_FIRMWARE (0x79)');

      window.setTimeout(() => {
        if (this.port === targetPort && !this.handshakeCompleted) {
          void this.sendRaw(encodeReportVersion(), 'REPORT_VERSION retry (0xF9)');
          void this.sendRaw(encodeQueryFirmware(), 'QUERY_FIRMWARE retry (0x79)');
        }
      }, 1500);

      const ok = await handshakePromise;
      const detectedBoardId = detectBoardIdFromPort(targetPort);
      if (ok) {
        return { outcome: 'CONNECTED', portLabel, detectedBoardId };
      }

      this.callbacks.onLog(
        'ERR',
        'Firmata REPORT_VERSION (0xF9) handshake timed out. Board requires StandardFirmata v2.5+.'
      );
      // Release port so server-side flasher can upload immediately
      await this.closeInternal(true);
      this.callbacks.onStatusChange('offline');
      return { outcome: 'NO_FIRMATA', portLabel, detectedBoardId };
    } catch (err) {
      const error = err as Error;
      this.callbacks.onLog('ERR', `Failed to open serial port: ${error.message}`);
      await this.closeInternal(false);
      this.callbacks.onStatusChange('offline');
      return { outcome: 'DISCONNECTED', reason: error.message };
    }
  }

  private attachDisconnectListener(): void {
    if (!('serial' in navigator) || !navigator.serial) return;
    if (this.disconnectHandler) {
      navigator.serial.removeEventListener('disconnect', this.disconnectHandler);
    }
    this.disconnectHandler = (ev: Event) => {
      const target = (ev as Event & { target: SerialPort }).target;
      if (this.port && target === this.port) {
        this.callbacks.onLog('ERR', 'USB serial device disconnected unexpectedly.');
        void this.closeInternal(false);
        this.callbacks.onStatusChange('disconnected_unexpected');
      }
    };
    navigator.serial.addEventListener('disconnect', this.disconnectHandler);
  }

  async disconnect(): Promise<void> {
    await this.closeInternal(true);
    this.callbacks.onStatusChange('offline');
    this.callbacks.onLog('SYS', 'Disconnected USB Serial port.');
  }

  private async closeInternal(closePort: boolean): Promise<void> {
    this.keepReading = false;
    if (this.handshakeTimer !== null) {
      window.clearTimeout(this.handshakeTimer);
      this.handshakeTimer = null;
    }
    if (this.handshakeWaiter) {
      const w = this.handshakeWaiter;
      this.handshakeWaiter = null;
      w(false);
    }
    if (this.disconnectHandler && 'serial' in navigator && navigator.serial) {
      navigator.serial.removeEventListener('disconnect', this.disconnectHandler);
      this.disconnectHandler = null;
    }
    if (this.reader) {
      await this.reader.cancel().catch(() => {});
      this.reader = null;
    }
    if (this.port && closePort) {
      await this.port.close().catch(() => {});
    }
    this.port = null;
    this.handshakeCompleted = false;
  }

  private async readLoop(): Promise<void> {
    while (this.port && this.port.readable && this.keepReading) {
      const reader = this.port.readable.getReader();
      this.reader = reader;
      try {
        while (this.keepReading) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value && value.length > 0) {
            this.callbacks.onRxActivity();
            const events = this.parser.feed(value);
            for (const ev of events) {
              this.handleParsedEvent(ev);
            }
          }
        }
      } catch (err) {
        if (this.keepReading) {
          this.callbacks.onLog('ERR', `Serial read error: ${(err as Error).message}`);
        }
      } finally {
        reader.releaseLock();
        if (this.reader === reader) {
          this.reader = null;
        }
      }
    }
  }

  private handleParsedEvent(ev: ParsedFirmataEvent): void {
    if (ev.type === 'firmware') {
      this.callbacks.onLog('RX', `Firmware: ${ev.name || 'StandardFirmata'} v${ev.major}.${ev.minor}`);
      this.callbacks.onFirmwareInfo({ name: ev.name || 'StandardFirmata', major: ev.major, minor: ev.minor });
      this.completeHandshake();
    } else if (ev.type === 'version') {
      this.callbacks.onLog('RX', `Firmata Protocol v${ev.major}.${ev.minor}`);
      this.completeHandshake();
    } else if (ev.type === 'string') {
      this.callbacks.onLog('RX', `Firmata String: ${ev.text}`);
    } else if (ev.type === 'analogMapping') {
      this.callbacks.onLog('RX', `Analog mapping received (${ev.mapping.size} channels)`);
    }
    this.callbacks.onEvent(ev);
  }

  private completeHandshake(): void {
    if (!this.handshakeCompleted && this.port) {
      this.handshakeCompleted = true;
      if (this.handshakeTimer !== null) {
        window.clearTimeout(this.handshakeTimer);
        this.handshakeTimer = null;
      }
      if (this.handshakeWaiter) {
        const w = this.handshakeWaiter;
        this.handshakeWaiter = null;
        w(true);
      }
      const label = describeUsbPort(this.port);
      this.callbacks.onStatusChange('connected', label);
      void this.sendRaw(encodeSamplingInterval(33), 'SAMPLING_INTERVAL 33ms');
      void this.sendRaw(encodeAnalogMappingQuery(), 'ANALOG_MAPPING_QUERY');
    }
  }

  async sendRaw(bytes: Uint8Array, label?: string): Promise<void> {
    if (!this.port || !this.port.writable) return;
    const writer = this.port.writable.getWriter();
    try {
      await writer.write(bytes);
      this.callbacks.onTxActivity();
      if (label) {
        this.callbacks.onLog('TX', label, formatHex(bytes));
      }
    } catch (err) {
      this.callbacks.onLog('ERR', `Serial write failed: ${(err as Error).message}`);
    } finally {
      writer.releaseLock();
    }
  }

  async setPinMode(pin: number, mode: PinMode, pinLabel: string): Promise<void> {
    await this.sendRaw(encodeSetPinMode(pin, mode), `SET_PIN_MODE ${pinLabel} -> ${mode}`);
    const portIndex = Math.floor(pin / 8);
    if (mode === 'INPUT' || mode === 'INPUT_PULLUP') {
      await this.sendRaw(encodeReportDigital(portIndex, true), `REPORT_DIGITAL port ${portIndex} ON`);
    }
  }

  async setAnalogReporting(channel: number, enable: boolean, pinLabel: string): Promise<void> {
    await this.sendRaw(
      encodeReportAnalog(channel, enable),
      `REPORT_ANALOG ${pinLabel} (CH${channel}) ${enable ? 'ON' : 'OFF'}`
    );
  }

  async digitalWrite(pin: number, value: 0 | 1, pinLabel: string): Promise<void> {
    await this.sendRaw(
      encodeSetDigitalPinValue(pin, value),
      `DIGITAL_WRITE ${pinLabel} = ${value ? 'HIGH (3.3V)' : 'LOW (0.0V)'}`
    );
  }

  async analogWrite(pin: number, value: number, pinLabel: string): Promise<void> {
    await this.sendRaw(encodeAnalogWrite(pin, value), `ANALOG_WRITE ${pinLabel} = ${value}`);
  }

  async systemReset(): Promise<void> {
    await this.sendRaw(encodeSystemReset(), 'SYSTEM_RESET (0xFF)');
  }
}
