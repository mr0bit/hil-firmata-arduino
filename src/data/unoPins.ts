import { DuePinDef, PinCapability } from '../types/due';

const digitalCaps: PinCapability[] = ['DIGITAL'];
const pwmCaps: PinCapability[] = ['DIGITAL', 'PWM'];
const adcCaps: PinCapability[] = ['DIGITAL', '10-BIT ADC'];

// Uno R3 Top Row (18 pins: 10-pin + 8-pin, viewBox="0 0 760 540")
const topBlock1: DuePinDef[] = [
  { id: 'SCL1', label: 'SCL', displayName: 'SCL (A5)', altRole: 'I2C Clock · A5', firmataPin: 19, capabilities: ['DIGITAL', 'I2C'], x: 224, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'SDA1', label: 'SDA', displayName: 'SDA (A4)', altRole: 'I2C Data · A4', firmataPin: 18, capabilities: ['DIGITAL', 'I2C'], x: 248, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'AREF', label: 'AREF', displayName: 'AREF', altRole: 'Analog Reference (5V)', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: 'External ADC Reference (Max 5.0V)', x: 272, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'GND_TOP', label: 'GND', displayName: 'GND (Top)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 296, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D13', label: '13', displayName: 'D13', altRole: 'SCK / LED_BUILTIN', firmataPin: 13, capabilities: ['DIGITAL', 'SPI'], x: 320, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D12', label: '12', displayName: 'D12', altRole: 'SPI MISO', firmataPin: 12, capabilities: ['DIGITAL', 'SPI'], x: 344, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D11', label: '11', displayName: 'D11', altRole: 'PWM / MOSI', firmataPin: 11, capabilities: ['DIGITAL', 'PWM', 'SPI'], x: 368, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D10', label: '10', displayName: 'D10', altRole: 'PWM / SS', firmataPin: 10, capabilities: ['DIGITAL', 'PWM', 'SPI'], x: 392, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D9', label: '9', displayName: 'D9', altRole: 'PWM', firmataPin: 9, capabilities: pwmCaps, x: 416, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D8', label: '8', displayName: 'D8', altRole: 'Digital I/O', firmataPin: 8, capabilities: digitalCaps, x: 440, y: 58, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
];

const topBlock2: DuePinDef[] = [
  { id: 'D7', label: '7', displayName: 'D7', altRole: 'Digital I/O', firmataPin: 7, capabilities: digitalCaps, x: 478, y: 58, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D6', label: '6', displayName: 'D6', altRole: 'PWM', firmataPin: 6, capabilities: pwmCaps, x: 502, y: 58, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D5', label: '5', displayName: 'D5', altRole: 'PWM', firmataPin: 5, capabilities: pwmCaps, x: 526, y: 58, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D4', label: '4', displayName: 'D4', altRole: 'Digital I/O', firmataPin: 4, capabilities: digitalCaps, x: 550, y: 58, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D3', label: '3', displayName: 'D3', altRole: 'PWM / INT1', firmataPin: 3, capabilities: pwmCaps, x: 574, y: 58, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D2', label: '2', displayName: 'D2', altRole: 'Digital / INT0', firmataPin: 2, capabilities: digitalCaps, x: 598, y: 58, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D1', label: 'TX', displayName: 'TX (D1)', altRole: 'UART TX · USB', firmataPin: 1, capabilities: ['DIGITAL', 'UART'], x: 622, y: 58, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D0', label: 'RX', displayName: 'RX (D0)', altRole: 'UART RX · USB', firmataPin: 0, capabilities: ['DIGITAL', 'UART'], x: 646, y: 58, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
];

const bottomPower: DuePinDef[] = [
  { id: 'IOREF', label: 'IOREF', displayName: 'IOREF', altRole: '5.0V Shield Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V I/O Reference', x: 266, y: 480, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'RESET_PIN', label: 'RESET', displayName: 'RESET', altRole: 'Active-Low MCU Reset', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: 'Pull LOW to reset ATmega328P', x: 290, y: 480, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'PWR_3V3', label: '3.3V', displayName: '3.3V', altRole: '3.3V Regulated Rail (50mA)', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+3.3V Regulated Output', x: 314, y: 480, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'PWR_5V', label: '5V', displayName: '5V', altRole: '5.0V Regulated Rail', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Output', x: 338, y: 480, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'GND_B1', label: 'GND', displayName: 'GND (1)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 362, y: 480, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'GND_B2', label: 'GND', displayName: 'GND (2)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 386, y: 480, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'VIN', label: 'VIN', displayName: 'VIN', altRole: 'Unregulated Input (7–12V)', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '7V–12V External Power Input', x: 410, y: 480, group: 'BOTTOM_POWER', labelSide: 'top' },
];

// Uno R3 Analog A0..A5 (Firmata digital pins 14..19)
const bottomAnalog: DuePinDef[] = Array.from({ length: 6 }, (_, idx) => ({
  id: `A${idx}`,
  label: `A${idx}`,
  displayName: `A${idx}`,
  altRole: idx === 4 ? 'ADC CH4 · I2C SDA' : idx === 5 ? 'ADC CH5 · I2C SCL' : `ADC CH${idx} · D${14 + idx}`,
  firmataPin: 14 + idx,
  analogChannel: idx,
  capabilities: idx >= 4 ? ['DIGITAL', '10-BIT ADC', 'I2C'] : adcCaps,
  x: 482 + idx * 24,
  y: 480,
  group: 'BOTTOM_ANALOG',
  labelSide: 'top' as const,
}));

const icspPins: DuePinDef[] = [
  { id: 'SPI_MISO', label: 'MISO', displayName: 'ICSP MISO', altRole: 'SPI MISO · D12', firmataPin: null, capabilities: ['SPI', 'POWER'], isPower: true, powerNote: 'ICSP MISO (5V)', x: 640, y: 244, group: 'ICSP', labelSide: 'left' },
  { id: 'SPI_5V', label: '5V', displayName: 'ICSP 5V', altRole: '5.0V Supply', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Rail', x: 664, y: 244, group: 'ICSP', labelSide: 'right' },
  { id: 'SPI_SCK', label: 'SCK', displayName: 'ICSP SCK', altRole: 'SPI SCK · D13', firmataPin: null, capabilities: ['SPI', 'POWER'], isPower: true, powerNote: 'ICSP Clock (5V)', x: 640, y: 268, group: 'ICSP', labelSide: 'left' },
  { id: 'SPI_MOSI', label: 'MOSI', displayName: 'ICSP MOSI', altRole: 'SPI MOSI · D11', firmataPin: null, capabilities: ['SPI', 'POWER'], isPower: true, powerNote: 'ICSP MOSI (5V)', x: 664, y: 268, group: 'ICSP', labelSide: 'right' },
  { id: 'SPI_RESET', label: 'RST', displayName: 'ICSP RESET', altRole: 'Target Reset', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: 'Active-Low Reset', x: 640, y: 292, group: 'ICSP', labelSide: 'left' },
  { id: 'SPI_GND', label: 'GND', displayName: 'ICSP GND', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 664, y: 292, group: 'ICSP', labelSide: 'right' },
];

export const ARDUINO_UNO_PINS: DuePinDef[] = [
  ...topBlock1,
  ...topBlock2,
  ...bottomPower,
  ...bottomAnalog,
  ...icspPins,
];
