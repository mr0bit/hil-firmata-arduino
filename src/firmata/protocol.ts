import { PinMode } from '../types/due';

export const FIRMATA = {
  DIGITAL_MESSAGE: 0x90,
  ANALOG_MESSAGE: 0xe0,
  REPORT_ANALOG: 0xc0,
  REPORT_DIGITAL: 0xd0,
  SET_PIN_MODE: 0xf4,
  SET_DIGITAL_PIN_VALUE: 0xf5,
  REPORT_VERSION: 0xf9,
  SYSTEM_RESET: 0xff,
  START_SYSEX: 0xf0,
  END_SYSEX: 0xf7,
  EXTENDED_ANALOG: 0x6f,
  ANALOG_MAPPING_QUERY: 0x69,
  ANALOG_MAPPING_RESPONSE: 0x6a,
  CAPABILITY_QUERY: 0x6b,
  CAPABILITY_RESPONSE: 0x6c,
  STRING_DATA: 0x71,
  QUERY_FIRMWARE: 0x79,
  SAMPLING_INTERVAL: 0x7a,

  PIN_MODE: {
    INPUT: 0x00,
    OUTPUT: 0x01,
    ANALOG: 0x02,
    PWM: 0x03,
    SERVO: 0x04,
    INPUT_PULLUP: 0x0b,
  },
} as const;

export function toFirmataModeByte(mode: PinMode): number {
  switch (mode) {
    case 'INPUT':
      return FIRMATA.PIN_MODE.INPUT;
    case 'OUTPUT':
      return FIRMATA.PIN_MODE.OUTPUT;
    case 'ANALOG':
      return FIRMATA.PIN_MODE.ANALOG;
    case 'PWM':
    case 'DAC':
      // StandardFirmata treats DAC/PWM outputs through PIN_MODE_PWM or analogWrite/EXTENDED_ANALOG
      return FIRMATA.PIN_MODE.PWM;
    case 'INPUT_PULLUP':
      return FIRMATA.PIN_MODE.INPUT_PULLUP;
    case 'UNCONFIGURED':
    default:
      return FIRMATA.PIN_MODE.INPUT;
  }
}

export function encodeQueryFirmware(): Uint8Array {
  return new Uint8Array([FIRMATA.START_SYSEX, FIRMATA.QUERY_FIRMWARE, FIRMATA.END_SYSEX]);
}

export function encodeReportVersion(): Uint8Array {
  return new Uint8Array([FIRMATA.REPORT_VERSION]);
}

export function encodeAnalogMappingQuery(): Uint8Array {
  return new Uint8Array([FIRMATA.START_SYSEX, FIRMATA.ANALOG_MAPPING_QUERY, FIRMATA.END_SYSEX]);
}

export function encodeSamplingInterval(ms: number): Uint8Array {
  const clamped = Math.max(10, Math.min(16383, Math.round(ms)));
  return new Uint8Array([
    FIRMATA.START_SYSEX,
    FIRMATA.SAMPLING_INTERVAL,
    clamped & 0x7f,
    (clamped >> 7) & 0x7f,
    FIRMATA.END_SYSEX,
  ]);
}

export function encodeSystemReset(): Uint8Array {
  return new Uint8Array([FIRMATA.SYSTEM_RESET]);
}

export function encodeSetPinMode(pin: number, mode: PinMode): Uint8Array {
  return new Uint8Array([FIRMATA.SET_PIN_MODE, pin & 0x7f, toFirmataModeByte(mode)]);
}

export function encodeSetDigitalPinValue(pin: number, value: 0 | 1): Uint8Array {
  return new Uint8Array([FIRMATA.SET_DIGITAL_PIN_VALUE, pin & 0x7f, value ? 1 : 0]);
}

export function encodeDigitalPortMessage(port: number, portMask: number): Uint8Array {
  return new Uint8Array([
    FIRMATA.DIGITAL_MESSAGE | (port & 0x0f),
    portMask & 0x7f,
    (portMask >> 7) & 0x01,
  ]);
}

export function encodeReportDigital(port: number, enable: boolean): Uint8Array {
  return new Uint8Array([FIRMATA.REPORT_DIGITAL | (port & 0x0f), enable ? 1 : 0]);
}

export function encodeReportAnalog(channel: number, enable: boolean): Uint8Array {
  return new Uint8Array([FIRMATA.REPORT_ANALOG | (channel & 0x0f), enable ? 1 : 0]);
}

export function encodeAnalogWrite(pin: number, value: number): Uint8Array {
  const v = Math.max(0, Math.round(value));
  if (pin <= 15 && v <= 16383) {
    return new Uint8Array([FIRMATA.ANALOG_MESSAGE | (pin & 0x0f), v & 0x7f, (v >> 7) & 0x7f]);
  }
  const bytes: number[] = [FIRMATA.START_SYSEX, FIRMATA.EXTENDED_ANALOG, pin & 0x7f];
  bytes.push(v & 0x7f);
  if (v > 0x7f) {
    bytes.push((v >> 7) & 0x7f);
  }
  if (v > 0x3fff) {
    bytes.push((v >> 14) & 0x7f);
  }
  bytes.push(FIRMATA.END_SYSEX);
  return new Uint8Array(bytes);
}

export function formatHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

function decode7BitString(bytes: number[]): string {
  let out = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = (bytes[i] & 0x7f) | ((bytes[i + 1] & 0x7f) << 7);
    if (code > 0) out += String.fromCharCode(code);
  }
  return out;
}

export type ParsedFirmataEvent =
  | { type: 'version'; major: number; minor: number }
  | { type: 'firmware'; major: number; minor: number; name: string }
  | { type: 'digital'; port: number; mask: number }
  | { type: 'analog'; channel: number; value: number }
  | { type: 'analogMapping'; mapping: Map<number, number> }
  | { type: 'string'; text: string };

/**
 * Stateful streaming Firmata byte parser.
 */
export class FirmataParser {
  private sysexBuffer: number[] = [];
  private inSysex = false;
  private multiByteCmd = 0;
  private multiByteExpected = 0;
  private multiByteData: number[] = [];

  feed(chunk: Uint8Array): ParsedFirmataEvent[] {
    const events: ParsedFirmataEvent[] = [];

    for (let i = 0; i < chunk.length; i++) {
      const byte = chunk[i];

      if (this.inSysex) {
        if (byte === FIRMATA.END_SYSEX) {
          this.inSysex = false;
          const ev = this.parseSysex(this.sysexBuffer);
          if (ev) events.push(ev);
          this.sysexBuffer = [];
        } else if (byte < 0x80) {
          this.sysexBuffer.push(byte);
        } else {
          // Unexpected command byte resets sysex
          this.inSysex = false;
          this.sysexBuffer = [];
          i--;
        }
        continue;
      }

      if (byte === FIRMATA.START_SYSEX) {
        this.inSysex = true;
        this.sysexBuffer = [];
        this.multiByteExpected = 0;
        continue;
      }

      if (byte >= 0x80) {
        const cmd = byte & 0xf0;
        if (
          cmd === FIRMATA.DIGITAL_MESSAGE ||
          cmd === FIRMATA.ANALOG_MESSAGE ||
          byte === FIRMATA.REPORT_VERSION
        ) {
          this.multiByteCmd = byte;
          this.multiByteExpected = 2;
          this.multiByteData = [];
        } else {
          this.multiByteExpected = 0;
        }
        continue;
      }

      if (this.multiByteExpected > 0) {
        this.multiByteData.push(byte);
        if (this.multiByteData.length >= this.multiByteExpected) {
          const [lsb, msb] = this.multiByteData;
          const cmd = this.multiByteCmd & 0xf0;
          if (this.multiByteCmd === FIRMATA.REPORT_VERSION) {
            events.push({ type: 'version', major: lsb, minor: msb });
          } else if (cmd === FIRMATA.DIGITAL_MESSAGE) {
            events.push({
              type: 'digital',
              port: this.multiByteCmd & 0x0f,
              mask: (lsb & 0x7f) | ((msb & 0x01) << 7),
            });
          } else if (cmd === FIRMATA.ANALOG_MESSAGE) {
            events.push({
              type: 'analog',
              channel: this.multiByteCmd & 0x0f,
              value: (lsb & 0x7f) | ((msb & 0x7f) << 7),
            });
          }
          this.multiByteExpected = 0;
          this.multiByteData = [];
        }
      }
    }

    return events;
  }

  private parseSysex(buf: number[]): ParsedFirmataEvent | null {
    if (buf.length === 0) return null;
    const subcmd = buf[0];
    if (subcmd === FIRMATA.QUERY_FIRMWARE && buf.length >= 3) {
      return {
        type: 'firmware',
        major: buf[1],
        minor: buf[2],
        name: decode7BitString(buf.slice(3)),
      };
    }
    if (subcmd === FIRMATA.STRING_DATA) {
      return {
        type: 'string',
        text: decode7BitString(buf.slice(1)),
      };
    }
    if (subcmd === FIRMATA.ANALOG_MAPPING_RESPONSE) {
      const mapping = new Map<number, number>();
      for (let pin = 0; pin < buf.length - 1; pin++) {
        const ch = buf[pin + 1];
        if (ch !== 127) {
          mapping.set(ch, pin);
        }
      }
      return { type: 'analogMapping', mapping };
    }
    return null;
  }
}
