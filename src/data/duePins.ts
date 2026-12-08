import { DuePinDef, PinCapability, PinMode } from '../types/due';

const digitalCaps: PinCapability[] = ['DIGITAL'];
const pwmCaps: PinCapability[] = ['DIGITAL', 'PWM'];

// Top Header Row — Right to Left in logical numbering, positioned left-to-right across the top edge of the Due PCB
const topCommPwm: DuePinDef[] = [
  { id: 'SCL1', label: 'SCL1', displayName: 'SCL1 (Wire1)', altRole: 'I2C1 Clock · D71', firmataPin: 71, capabilities: ['DIGITAL', 'I2C'], x: 220, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'SDA1', label: 'SDA1', displayName: 'SDA1 (Wire1)', altRole: 'I2C1 Data · D70', firmataPin: 70, capabilities: ['DIGITAL', 'I2C'], x: 244, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'AREF', label: 'AREF', displayName: 'AREF', altRole: 'Analog Reference (3.3V)', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: 'External ADC Reference (Max 3.3V)', x: 268, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'GND_TOP', label: 'GND', displayName: 'GND (Top)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 292, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D13', label: '13', displayName: 'D13', altRole: 'PWM / LED_BUILTIN', firmataPin: 13, capabilities: pwmCaps, x: 316, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D12', label: '12', displayName: 'D12', altRole: 'PWM', firmataPin: 12, capabilities: pwmCaps, x: 340, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D11', label: '11', displayName: 'D11', altRole: 'PWM', firmataPin: 11, capabilities: pwmCaps, x: 364, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D10', label: '10', displayName: 'D10', altRole: 'PWM / SS0', firmataPin: 10, capabilities: pwmCaps, x: 388, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D9', label: '9', displayName: 'D9', altRole: 'PWM', firmataPin: 9, capabilities: pwmCaps, x: 412, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D8', label: '8', displayName: 'D8', altRole: 'PWM', firmataPin: 8, capabilities: pwmCaps, x: 436, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
];

const topPwmDig: DuePinDef[] = [
  { id: 'D7', label: '7', displayName: 'D7', altRole: 'PWM', firmataPin: 7, capabilities: pwmCaps, x: 474, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D6', label: '6', displayName: 'D6', altRole: 'PWM', firmataPin: 6, capabilities: pwmCaps, x: 498, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D5', label: '5', displayName: 'D5', altRole: 'PWM', firmataPin: 5, capabilities: pwmCaps, x: 522, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D4', label: '4', displayName: 'D4', altRole: 'PWM / SS1', firmataPin: 4, capabilities: pwmCaps, x: 546, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D3', label: '3', displayName: 'D3', altRole: 'PWM', firmataPin: 3, capabilities: pwmCaps, x: 570, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D2', label: '2', displayName: 'D2', altRole: 'PWM', firmataPin: 2, capabilities: pwmCaps, x: 594, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D1', label: 'TX0', displayName: 'TX0 (D1)', altRole: 'UART0 TX · Prog Port', firmataPin: 1, capabilities: ['DIGITAL', 'UART'], x: 618, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D0', label: 'RX0', displayName: 'RX0 (D0)', altRole: 'UART0 RX · Prog Port', firmataPin: 0, capabilities: ['DIGITAL', 'UART'], x: 642, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
];

const topComm14_21: DuePinDef[] = [
  { id: 'D14', label: 'TX3', displayName: 'TX3 (14)', altRole: 'USART3 TX · D14', firmataPin: 14, capabilities: ['DIGITAL', 'UART'], x: 680, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D15', label: 'RX3', displayName: 'RX3 (15)', altRole: 'USART3 RX · D15', firmataPin: 15, capabilities: ['DIGITAL', 'UART'], x: 704, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D16', label: 'TX2', displayName: 'TX2 (16)', altRole: 'USART1 TX · D16', firmataPin: 16, capabilities: ['DIGITAL', 'UART'], x: 728, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D17', label: 'RX2', displayName: 'RX2 (17)', altRole: 'USART1 RX · D17', firmataPin: 17, capabilities: ['DIGITAL', 'UART'], x: 752, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D18', label: 'TX1', displayName: 'TX1 (18)', altRole: 'USART0 TX · D18', firmataPin: 18, capabilities: ['DIGITAL', 'UART'], x: 776, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D19', label: 'RX1', displayName: 'RX1 (19)', altRole: 'USART0 RX · D19', firmataPin: 19, capabilities: ['DIGITAL', 'UART'], x: 800, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D20', label: 'SDA', displayName: 'SDA (20)', altRole: 'I2C0 Data · D20', firmataPin: 20, capabilities: ['DIGITAL', 'I2C'], x: 824, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D21', label: 'SCL', displayName: 'SCL (21)', altRole: 'I2C0 Clock · D21', firmataPin: 21, capabilities: ['DIGITAL', 'I2C'], x: 848, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
];

// Right-Edge Double-Row Header (2x18): 5V pair, D22..D53, GND pair
const rightDouble: DuePinDef[] = [];
const rightStartY = 76;
const rightPitchY = 23;

rightDouble.push(
  { id: 'R_5V_1', label: '5V', displayName: '5V (Header)', altRole: '5.0V Regulated Rail', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Output', x: 878, y: rightStartY, group: 'RIGHT_DOUBLE', labelSide: 'left' },
  { id: 'R_5V_2', label: '5V', displayName: '5V (Header)', altRole: '5.0V Regulated Rail', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Output', x: 902, y: rightStartY, group: 'RIGHT_DOUBLE', labelSide: 'right' }
);

for (let i = 0; i < 16; i++) {
  const evenPin = 22 + i * 2;
  const oddPin = 23 + i * 2;
  const y = rightStartY + (i + 1) * rightPitchY;
  rightDouble.push(
    { id: `D${evenPin}`, label: `${evenPin}`, displayName: `D${evenPin}`, altRole: `Digital I/O · PIO`, firmataPin: evenPin, capabilities: digitalCaps, x: 878, y, group: 'RIGHT_DOUBLE', labelSide: 'left' },
    { id: `D${oddPin}`, label: `${oddPin}`, displayName: `D${oddPin}`, altRole: `Digital I/O · PIO`, firmataPin: oddPin, capabilities: digitalCaps, x: 902, y, group: 'RIGHT_DOUBLE', labelSide: 'right' }
  );
}

const lastRowY = rightStartY + 17 * rightPitchY;
rightDouble.push(
  { id: 'R_GND_1', label: 'GND', displayName: 'GND (Header)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 878, y: lastRowY, group: 'RIGHT_DOUBLE', labelSide: 'left' },
  { id: 'R_GND_2', label: 'GND', displayName: 'GND (Header)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 902, y: lastRowY, group: 'RIGHT_DOUBLE', labelSide: 'right' }
);

// Bottom Header Row (Left to Right)
const bottomPower: DuePinDef[] = [
  { id: 'IOREF', label: 'IOREF', displayName: 'IOREF', altRole: '3.3V Shield Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+3.3V I/O Reference', x: 268, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'RESET_PIN', label: 'RESET', displayName: 'RESET', altRole: 'Active-Low MCU Reset', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: 'Pull LOW to reset SAM3X8E', x: 292, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'PWR_3V3', label: '3.3V', displayName: '3.3V', altRole: '3.3V Regulated Rail (800mA)', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+3.3V Regulated Output', x: 316, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'PWR_5V', label: '5V', displayName: '5V', altRole: '5.0V Regulated Rail', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Output', x: 340, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'GND_B1', label: 'GND', displayName: 'GND (1)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 364, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'GND_B2', label: 'GND', displayName: 'GND (2)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 388, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'VIN', label: 'VIN', displayName: 'VIN', altRole: 'Unregulated Input (7–12V)', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '7V–12V External Power Input', x: 412, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
];

const samAdcChannelLabels = ['CH7', 'CH6', 'CH5', 'CH4', 'CH3', 'CH2', 'CH1', 'CH0', 'CH10', 'CH11', 'CH12', 'CH13'];

const bottomAnalog: DuePinDef[] = Array.from({ length: 12 }, (_, idx) => {
  const x = idx < 8 ? 456 + idx * 24 : 658 + (idx - 8) * 24;
  return {
    id: `A${idx}`,
    label: `A${idx}`,
    displayName: `A${idx}`,
    altRole: `ADC ${samAdcChannelLabels[idx]} · D${54 + idx}`,
    firmataPin: 54 + idx,
    analogChannel: idx,
    capabilities: ['DIGITAL', '12-BIT ADC'] as PinCapability[],
    x,
    y: 486,
    group: 'BOTTOM_ANALOG',
    labelSide: 'top' as const,
  };
});

const bottomDacCan: DuePinDef[] = [
  { id: 'DAC0', label: 'DAC0', displayName: 'DAC0', altRole: '12-bit DAC · 0.55V–2.75V', firmataPin: 66, capabilities: ['DIGITAL', '12-BIT DAC'], x: 754, y: 486, group: 'BOTTOM_DAC_CAN', labelSide: 'top' },
  { id: 'DAC1', label: 'DAC1', displayName: 'DAC1', altRole: '12-bit DAC · 0.55V–2.75V', firmataPin: 67, capabilities: ['DIGITAL', '12-BIT DAC'], x: 778, y: 486, group: 'BOTTOM_DAC_CAN', labelSide: 'top' },
  { id: 'CANRX', label: 'CANRX', displayName: 'CANRX', altRole: 'CAN0 Receive · D68', firmataPin: 68, capabilities: ['DIGITAL', 'CAN'], x: 802, y: 486, group: 'BOTTOM_DAC_CAN', labelSide: 'top' },
  { id: 'CANTX', label: 'CANTX', displayName: 'CANTX', altRole: 'CAN0 Transmit · D69', firmataPin: 69, capabilities: ['DIGITAL', 'CAN'], x: 826, y: 486, group: 'BOTTOM_DAC_CAN', labelSide: 'top' },
];

// Center SPI / ICSP 6-pin header (2x3)
const icspPins: DuePinDef[] = [
  { id: 'SPI_MISO', label: 'MISO', displayName: 'SPI MISO', altRole: 'SPI Master In Slave Out', firmataPin: null, capabilities: ['SPI', 'POWER'], isPower: true, powerNote: 'Dedicated SPI Bus MISO (3.3V)', x: 642, y: 244, group: 'ICSP', labelSide: 'left' },
  { id: 'SPI_5V', label: '5V', displayName: 'SPI 5V', altRole: '5.0V Supply', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Rail', x: 666, y: 244, group: 'ICSP', labelSide: 'right' },
  { id: 'SPI_SCK', label: 'SCK', displayName: 'SPI SCK', altRole: 'SPI Serial Clock', firmataPin: null, capabilities: ['SPI', 'POWER'], isPower: true, powerNote: 'Dedicated SPI Clock (3.3V)', x: 642, y: 268, group: 'ICSP', labelSide: 'left' },
  { id: 'SPI_MOSI', label: 'MOSI', displayName: 'SPI MOSI', altRole: 'SPI Master Out Slave In', firmataPin: null, capabilities: ['SPI', 'POWER'], isPower: true, powerNote: 'Dedicated SPI Bus MOSI (3.3V)', x: 666, y: 268, group: 'ICSP', labelSide: 'right' },
  { id: 'SPI_RESET', label: 'RST', displayName: 'SPI RESET', altRole: 'Target Reset', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: 'Active-Low Reset', x: 642, y: 292, group: 'ICSP', labelSide: 'left' },
  { id: 'SPI_GND', label: 'GND', displayName: 'SPI GND', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 666, y: 292, group: 'ICSP', labelSide: 'right' },
];

export const ARDUINO_DUE_PINS: DuePinDef[] = [
  ...topCommPwm,
  ...topPwmDig,
  ...topComm14_21,
  ...rightDouble,
  ...bottomPower,
  ...bottomAnalog,
  ...bottomDacCan,
  ...icspPins,
];

export const PIN_BY_ID = new Map<string, DuePinDef>(ARDUINO_DUE_PINS.map((p) => [p.id, p]));

export const PIN_BY_FIRMATA = new Map<number, DuePinDef>(
  ARDUINO_DUE_PINS.filter((p) => p.firmataPin !== null).map((p) => [p.firmataPin as number, p])
);

export const PIN_BY_ANALOG_CHANNEL = new Map<number, DuePinDef>(
  ARDUINO_DUE_PINS.filter((p) => p.analogChannel !== undefined).map((p) => [p.analogChannel as number, p])
);

export function getAvailableModes(pin: DuePinDef): PinMode[] {
  if (pin.isPower || pin.firmataPin === null) return [];
  const modes: PinMode[] = ['UNCONFIGURED', 'OUTPUT'];
  if (pin.capabilities.includes('PWM')) modes.push('PWM');
  if (pin.capabilities.includes('12-BIT DAC')) modes.push('DAC');
  modes.push('INPUT', 'INPUT_PULLUP');
  if (pin.capabilities.includes('12-BIT ADC')) modes.push('ANALOG');
  return modes;
}

export function rawAdcToVolts(raw: number, maxRaw = 4095): number {
  return Math.max(0, Math.min(3.3, (raw / maxRaw) * 3.3));
}

export function rawDacToVolts(raw: number): number {
  // True Arduino Due DAC range: 1/6 * 3.3V (0.55V) to 5/6 * 3.3V (2.75V)
  const clamped = Math.max(0, Math.min(4095, raw));
  return 0.55 + (clamped / 4095) * (2.75 - 0.55);
}

export function voltsToRawDac(volts: number): number {
  const clamped = Math.max(0.55, Math.min(2.75, volts));
  return Math.round(((clamped - 0.55) / (2.75 - 0.55)) * 4095);
}

export function formatModeShort(mode: PinMode): string {
  switch (mode) {
    case 'OUTPUT':
      return 'OUT';
    case 'PWM':
      return 'PWM';
    case 'DAC':
      return 'DAC';
    case 'INPUT':
      return 'IN';
    case 'INPUT_PULLUP':
      return 'IN_PU';
    case 'ANALOG':
      return 'AIN';
    case 'UNCONFIGURED':
    default:
      return 'Hi-Z';
  }
}

export function estimatePinVoltage(mode: PinMode, value: number): string | null {
  switch (mode) {
    case 'OUTPUT':
    case 'INPUT':
    case 'INPUT_PULLUP':
      return value ? '3.30V' : '0.00V';
    case 'PWM':
      return `${((value / 255) * 3.3).toFixed(2)}V`;
    case 'DAC':
      return `${rawDacToVolts(value).toFixed(2)}V`;
    case 'ANALOG':
      return `${rawAdcToVolts(value).toFixed(2)}V`;
    default:
      return null;
  }
}
