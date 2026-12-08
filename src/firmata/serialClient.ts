import { PinMode } from '../types/due';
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
  if (vid !== undefined && pid !== undefined) {
    return `USB ${vid.toString(16).padStart(4, '0')}:${pid.toString(16).padStart(4, '0')}`;
  }
  return 'USB Serial';
}

export class FirmataSerialClient {
  private port: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private parser = new FirmataParser();
  private keepReading = false;
  private handshakeTimer: number | null = null;
  private handshakeCompleted = false;
  private callbacks: SerialClientCallbacks;
  private disconnectHandler: ((ev: Event) => void) | null = null;

  constructor(callbacks: SerialClientCallbacks) {
    this.callbacks = callbacks;
  }

  get isOpen(): boolean {
    return this.port !== null;
  }

  async connect(baudRate: number, reuseExistingPort = false): Promise<boolean> {
    if (!('serial' in navigator) || !navigator.serial) {
      this.callbacks.onLog('ERR', 'Web Serial API is not supported in this browser.');
      return false;
    }

    let selectedPort = reuseExistingPort ? this.port : null;
    if (!selectedPort) {
      try {
        selectedPort = await navigator.serial.requestPort({
          filters: [
            { usbVendorId: 0x2341 },
            { usbVendorId: 0x2a03 },
          ],
        });
      } catch (err) {
        const error = err as Error;
        if (error.name === 'NotFoundError') {
          return false; // user dismissed picker
        }
        // Fallback without filter if user's board uses a custom bridge chip
        try {
          selectedPort = await navigator.serial.requestPort();
        } catch (err2) {
          const error2 = err2 as Error;
          if (error2.name !== 'NotFoundError') {
            this.callbacks.onLog('ERR', `Port selection failed: ${error2.message}`);
          }
          return false;
        }
      }
    }

    return this.openPort(selectedPort, baudRate);
  }

  async reconnectLast(baudRate: number): Promise<boolean> {
    if (!('serial' in navigator) || !navigator.serial) return false;
    const ports = await navigator.serial.getPorts();
    if (ports.length > 0) {
      return this.openPort(ports[0], baudRate);
    }
    return this.connect(baudRate, false);
  }

  private async openPort(targetPort: SerialPort, baudRate: number): Promise<boolean> {
    await this.closeInternal(false);

    this.port = targetPort;
    this.parser = new FirmataParser();
    this.handshakeCompleted = false;
    const portLabel = describeUsbPort(targetPort);

    try {
      this.callbacks.onStatusChange('handshaking', portLabel);
      await targetPort.open({ baudRate });
      await targetPort.setSignals({ dataTerminalReady: true, requestToSend: true }).catch(() => {});
      this.callbacks.onLog('SYS', `Opened ${portLabel} @ ${baudRate} baud. Querying StandardFirmata...`);

      this.attachDisconnectListener();
      this.keepReading = true;
      void this.readLoop();

      // Send initial firmware query + retry after Due reset settles
      await this.sendRaw(encodeQueryFirmware(), 'QUERY_FIRMWARE (0x79)');
      await this.sendRaw(encodeReportVersion(), 'REPORT_VERSION (0xF9)');

      window.setTimeout(() => {
        if (this.port === targetPort && !this.handshakeCompleted) {
          void this.sendRaw(encodeQueryFirmware(), 'QUERY_FIRMWARE retry (0x79)');
        }
      }, 1400);

      this.handshakeTimer = window.setTimeout(() => {
        if (this.port === targetPort && !this.handshakeCompleted) {
          this.callbacks.onLog(
            'ERR',
            'No StandardFirmata response yet. Ensure StandardFirmata (v2.5+) is flashed on the Arduino Due at this baud rate.'
          );
        }
      }, 4500);

      return true;
    } catch (err) {
      const error = err as Error;
      this.callbacks.onLog('ERR', `Failed to open serial port: ${error.message}`);
      await this.closeInternal(false);
      this.callbacks.onStatusChange('offline');
      return false;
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
