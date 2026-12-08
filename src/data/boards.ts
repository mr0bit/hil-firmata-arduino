import { BoardId, DuePinDef, PinMode } from '../types/due';
import { ARDUINO_DUE_PINS, rawDacToVolts } from './duePins';
import { ARDUINO_MEGA_PINS } from './megaPins';
import { ARDUINO_UNO_PINS } from './unoPins';

export interface BoardSpec {
  id: BoardId;
  name: string;
  shortName: string;
  mcuLabel: string;
  fqbn: string;
  logicVoltage: 3.3 | 5.0;
  logicBadge: string;
  maxAdc: 4095 | 1023;
  adcBits: 12 | 10;
  viewBoxWidth: number;
  viewBoxHeight: number;
  pins: DuePinDef[];
  pinById: Map<string, DuePinDef>;
  pinByFirmata: Map<number, DuePinDef>;
  pinByAnalogChannel: Map<number, DuePinDef>;
}

function buildSpec(
  base: Omit<BoardSpec, 'pinById' | 'pinByFirmata' | 'pinByAnalogChannel'>
): BoardSpec {
  return {
    ...base,
    pinById: new Map(base.pins.map((p) => [p.id, p])),
    pinByFirmata: new Map(
      base.pins
        .filter((p) => p.firmataPin !== null)
        .map((p) => [p.firmataPin as number, p])
    ),
    pinByAnalogChannel: new Map(
      base.pins
        .filter((p) => p.analogChannel !== undefined)
        .map((p) => [p.analogChannel as number, p])
    ),
  };
}

export const BOARD_SPECS: Record<BoardId, BoardSpec> = {
  due: buildSpec({
    id: 'due',
    name: 'Arduino Due',
    shortName: 'Due',
    mcuLabel: 'SAM3X8E · 32-BIT ARM · 84MHz',
    fqbn: 'arduino:sam:arduino_due_x_dbg',
    logicVoltage: 3.3,
    logicBadge: '3.3V LOGIC ONLY',
    maxAdc: 4095,
    adcBits: 12,
    viewBoxWidth: 1020,
    viewBoxHeight: 540,
    pins: ARDUINO_DUE_PINS,
  }),
  mega: buildSpec({
    id: 'mega',
    name: 'Arduino Mega 2560',
    shortName: 'Mega 2560',
    mcuLabel: 'ATMEGA2560 · 8-BIT AVR · 16MHz',
    fqbn: 'arduino:avr:mega',
    logicVoltage: 5.0,
    logicBadge: '5V LOGIC',
    maxAdc: 1023,
    adcBits: 10,
    viewBoxWidth: 1020,
    viewBoxHeight: 540,
    pins: ARDUINO_MEGA_PINS,
  }),
  uno: buildSpec({
    id: 'uno',
    name: 'Arduino Uno R3',
    shortName: 'Uno R3',
    mcuLabel: 'ATMEGA328P · 8-BIT AVR · 16MHz',
    fqbn: 'arduino:avr:uno',
    logicVoltage: 5.0,
    logicBadge: '5V LOGIC',
    maxAdc: 1023,
    adcBits: 10,
    viewBoxWidth: 760,
    viewBoxHeight: 540,
    pins: ARDUINO_UNO_PINS,
  }),
};

export const BOARD_LIST: BoardSpec[] = [
  BOARD_SPECS.due,
  BOARD_SPECS.mega,
  BOARD_SPECS.uno,
];

export function rawAdcToVoltsForBoard(raw: number, spec: BoardSpec): number {
  return Math.max(0, Math.min(spec.logicVoltage, (raw / spec.maxAdc) * spec.logicVoltage));
}

export function estimatePinVoltageForBoard(
  mode: PinMode,
  value: number,
  spec: BoardSpec
): string | null {
  switch (mode) {
    case 'OUTPUT':
    case 'INPUT':
    case 'INPUT_PULLUP':
      return value ? `${spec.logicVoltage.toFixed(1)}V` : '0.0V';
    case 'PWM':
      return `${((value / 255) * spec.logicVoltage).toFixed(2)}V`;
    case 'DAC':
      return `${rawDacToVolts(value).toFixed(2)}V`;
    case 'ANALOG':
      return `${rawAdcToVoltsForBoard(value, spec).toFixed(2)}V`;
    default:
      return null;
  }
}

export function getAvailableModesForBoard(pin: DuePinDef): PinMode[] {
  if (pin.isPower || pin.firmataPin === null) return [];
  const modes: PinMode[] = ['UNCONFIGURED', 'OUTPUT'];
  if (pin.capabilities.includes('PWM')) modes.push('PWM');
  if (pin.capabilities.includes('12-BIT DAC')) modes.push('DAC');
  modes.push('INPUT', 'INPUT_PULLUP');
  if (pin.capabilities.includes('12-BIT ADC') || pin.capabilities.includes('10-BIT ADC')) {
    modes.push('ANALOG');
  }
  return modes;
}
