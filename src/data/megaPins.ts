import { DuePinDef, PinCapability } from '../types/due';

const digitalCaps: PinCapability[] = ['DIGITAL'];
const pwmCaps: PinCapability[] = ['DIGITAL', 'PWM'];
const adcCaps: PinCapability[] = ['DIGITAL', '10-BIT ADC'];

// Top Header Row (Mega 2560 R3): D2..D13 are ALL PWM-capable
const topCommPwm: DuePinDef[] = [
  { id: 'SCL1', label: 'SCL', displayName: 'SCL (21)', altRole: 'I2C Clock · D21', firmataPin: 21, capabilities: ['DIGITAL', 'I2C'], x: 220, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'SDA1', label: 'SDA', displayName: 'SDA (20)', altRole: 'I2C Data · D20', firmataPin: 20, capabilities: ['DIGITAL', 'I2C'], x: 244, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'AREF', label: 'AREF', displayName: 'AREF', altRole: 'Analog Reference (5V)', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: 'External ADC Reference (Max 5.0V)', x: 268, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'GND_TOP', label: 'GND', displayName: 'GND (Top)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 292, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D13', label: '13', displayName: 'D13', altRole: 'PWM / LED_BUILTIN', firmataPin: 13, capabilities: pwmCaps, x: 316, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D12', label: '12', displayName: 'D12', altRole: 'PWM', firmataPin: 12, capabilities: pwmCaps, x: 340, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D11', label: '11', displayName: 'D11', altRole: 'PWM', firmataPin: 11, capabilities: pwmCaps, x: 364, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D10', label: '10', displayName: 'D10', altRole: 'PWM', firmataPin: 10, capabilities: pwmCaps, x: 388, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D9', label: '9', displayName: 'D9', altRole: 'PWM', firmataPin: 9, capabilities: pwmCaps, x: 412, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
  { id: 'D8', label: '8', displayName: 'D8', altRole: 'PWM', firmataPin: 8, capabilities: pwmCaps, x: 436, y: 52, group: 'TOP_COMM_PWM', labelSide: 'bottom' },
];

const topPwmDig: DuePinDef[] = [
  { id: 'D7', label: '7', displayName: 'D7', altRole: 'PWM', firmataPin: 7, capabilities: pwmCaps, x: 474, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D6', label: '6', displayName: 'D6', altRole: 'PWM', firmataPin: 6, capabilities: pwmCaps, x: 498, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D5', label: '5', displayName: 'D5', altRole: 'PWM', firmataPin: 5, capabilities: pwmCaps, x: 522, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D4', label: '4', displayName: 'D4', altRole: 'PWM', firmataPin: 4, capabilities: pwmCaps, x: 546, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D3', label: '3', displayName: 'D3', altRole: 'PWM / INT5', firmataPin: 3, capabilities: pwmCaps, x: 570, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D2', label: '2', displayName: 'D2', altRole: 'PWM / INT4', firmataPin: 2, capabilities: pwmCaps, x: 594, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D1', label: 'TX0', displayName: 'TX0 (D1)', altRole: 'UART0 TX · USB', firmataPin: 1, capabilities: ['DIGITAL', 'UART'], x: 618, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
  { id: 'D0', label: 'RX0', displayName: 'RX0 (D0)', altRole: 'UART0 RX · USB', firmataPin: 0, capabilities: ['DIGITAL', 'UART'], x: 642, y: 52, group: 'TOP_PWM_DIG', labelSide: 'bottom' },
];

const topComm14_21: DuePinDef[] = [
  { id: 'D14', label: 'TX3', displayName: 'TX3 (14)', altRole: 'UART3 TX · D14', firmataPin: 14, capabilities: ['DIGITAL', 'UART'], x: 680, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D15', label: 'RX3', displayName: 'RX3 (15)', altRole: 'UART3 RX · D15', firmataPin: 15, capabilities: ['DIGITAL', 'UART'], x: 704, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D16', label: 'TX2', displayName: 'TX2 (16)', altRole: 'UART2 TX · D16', firmataPin: 16, capabilities: ['DIGITAL', 'UART'], x: 728, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D17', label: 'RX2', displayName: 'RX2 (17)', altRole: 'UART2 RX · D17', firmataPin: 17, capabilities: ['DIGITAL', 'UART'], x: 752, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D18', label: 'TX1', displayName: 'TX1 (18)', altRole: 'UART1 TX · D18', firmataPin: 18, capabilities: ['DIGITAL', 'UART'], x: 776, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D19', label: 'RX1', displayName: 'RX1 (19)', altRole: 'UART1 RX · D19', firmataPin: 19, capabilities: ['DIGITAL', 'UART'], x: 800, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D20', label: 'SDA', displayName: 'SDA (20)', altRole: 'I2C Data · D20', firmataPin: 20, capabilities: ['DIGITAL', 'I2C'], x: 824, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
  { id: 'D21', label: 'SCL', displayName: 'SCL (21)', altRole: 'I2C Clock · D21', firmataPin: 21, capabilities: ['DIGITAL', 'I2C'], x: 848, y: 52, group: 'TOP_COMM_14_21', labelSide: 'bottom' },
];

// Right-Edge Double-Row Header (2x18): 5V pair, D22..D53 (D44-D46 PWM on Mega), GND pair
const rightDouble: DuePinDef[] = [];
const rightStartY = 76;
const rightPitchY = 23;
const megaPwmSet = new Set([44, 45, 46]);

rightDouble.push(
  { id: 'R_5V_1', label: '5V', displayName: '5V (Header)', altRole: '5.0V Regulated Rail', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Output', x: 888, y: rightStartY, group: 'RIGHT_DOUBLE', labelSide: 'left' },
  { id: 'R_5V_2', label: '5V', displayName: '5V (Header)', altRole: '5.0V Regulated Rail', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Output', x: 912, y: rightStartY, group: 'RIGHT_DOUBLE', labelSide: 'right' }
);

for (let i = 0; i < 16; i++) {
  const evenPin = 22 + i * 2;
  const oddPin = 23 + i * 2;
  const y = rightStartY + (i + 1) * rightPitchY;
  rightDouble.push(
    {
      id: `D${evenPin}`,
      label: `${evenPin}`,
      displayName: `D${evenPin}`,
      altRole: megaPwmSet.has(evenPin) ? 'PWM · Timer5' : evenPin === 50 ? 'SPI MISO' : evenPin === 52 ? 'SPI SCK' : 'Digital I/O',
      firmataPin: evenPin,
      capabilities: megaPwmSet.has(evenPin) ? pwmCaps : evenPin >= 50 ? ['DIGITAL', 'SPI'] : digitalCaps,
      x: 888,
      y,
      group: 'RIGHT_DOUBLE',
      labelSide: 'left',
    },
    {
      id: `D${oddPin}`,
      label: `${oddPin}`,
      displayName: `D${oddPin}`,
      altRole: megaPwmSet.has(oddPin) ? 'PWM · Timer5' : oddPin === 51 ? 'SPI MOSI' : oddPin === 53 ? 'SPI SS' : 'Digital I/O',
      firmataPin: oddPin,
      capabilities: megaPwmSet.has(oddPin) ? pwmCaps : oddPin >= 50 ? ['DIGITAL', 'SPI'] : digitalCaps,
      x: 912,
      y,
      group: 'RIGHT_DOUBLE',
      labelSide: 'right',
    }
  );
}

const lastRowY = rightStartY + 17 * rightPitchY;
rightDouble.push(
  { id: 'R_GND_1', label: 'GND', displayName: 'GND (Header)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 888, y: lastRowY, group: 'RIGHT_DOUBLE', labelSide: 'left' },
  { id: 'R_GND_2', label: 'GND', displayName: 'GND (Header)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 912, y: lastRowY, group: 'RIGHT_DOUBLE', labelSide: 'right' }
);

const bottomPower: DuePinDef[] = [
  { id: 'IOREF', label: 'IOREF', displayName: 'IOREF', altRole: '5.0V Shield Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V I/O Reference', x: 268, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'RESET_PIN', label: 'RESET', displayName: 'RESET', altRole: 'Active-Low MCU Reset', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: 'Pull LOW to reset ATmega2560', x: 292, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'PWR_3V3', label: '3.3V', displayName: '3.3V', altRole: '3.3V Regulated Rail (50mA)', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+3.3V Regulated Output', x: 316, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'PWR_5V', label: '5V', displayName: '5V', altRole: '5.0V Regulated Rail', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Output', x: 340, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'GND_B1', label: 'GND', displayName: 'GND (1)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 364, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'GND_B2', label: 'GND', displayName: 'GND (2)', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 388, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
  { id: 'VIN', label: 'VIN', displayName: 'VIN', altRole: 'Unregulated Input (7–12V)', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '7V–12V External Power Input', x: 412, y: 486, group: 'BOTTOM_POWER', labelSide: 'top' },
];

// Mega 2560 has 16 analog inputs: A0..A7 and A8..A15 (Firmata pins 54..69)
const bottomAnalog: DuePinDef[] = Array.from({ length: 16 }, (_, idx) => {
  const x = idx < 8 ? 456 + idx * 24 : 658 + (idx - 8) * 24;
  return {
    id: `A${idx}`,
    label: `A${idx}`,
    displayName: `A${idx}`,
    altRole: `ADC CH${idx} · D${54 + idx}`,
    firmataPin: 54 + idx,
    analogChannel: idx,
    capabilities: adcCaps,
    x,
    y: 486,
    group: 'BOTTOM_ANALOG',
    labelSide: 'top' as const,
  };
});

const icspPins: DuePinDef[] = [
  { id: 'SPI_MISO', label: 'MISO', displayName: 'ICSP MISO', altRole: 'SPI MISO · D50', firmataPin: null, capabilities: ['SPI', 'POWER'], isPower: true, powerNote: 'ICSP MISO (5V)', x: 642, y: 244, group: 'ICSP', labelSide: 'left' },
  { id: 'SPI_5V', label: '5V', displayName: 'ICSP 5V', altRole: '5.0V Supply', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '+5.0V Regulated Rail', x: 666, y: 244, group: 'ICSP', labelSide: 'right' },
  { id: 'SPI_SCK', label: 'SCK', displayName: 'ICSP SCK', altRole: 'SPI SCK · D52', firmataPin: null, capabilities: ['SPI', 'POWER'], isPower: true, powerNote: 'ICSP Clock (5V)', x: 642, y: 268, group: 'ICSP', labelSide: 'left' },
  { id: 'SPI_MOSI', label: 'MOSI', displayName: 'ICSP MOSI', altRole: 'SPI MOSI · D51', firmataPin: null, capabilities: ['SPI', 'POWER'], isPower: true, powerNote: 'ICSP MOSI (5V)', x: 666, y: 268, group: 'ICSP', labelSide: 'right' },
  { id: 'SPI_RESET', label: 'RST', displayName: 'ICSP RESET', altRole: 'Target Reset', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: 'Active-Low Reset', x: 642, y: 292, group: 'ICSP', labelSide: 'left' },
  { id: 'SPI_GND', label: 'GND', displayName: 'ICSP GND', altRole: 'Ground Reference', firmataPin: null, capabilities: ['POWER'], isPower: true, powerNote: '0.0V Ground', x: 666, y: 292, group: 'ICSP', labelSide: 'right' },
];

export const ARDUINO_MEGA_PINS: DuePinDef[] = [
  ...topCommPwm,
  ...topPwmDig,
  ...topComm14_21,
  ...rightDouble,
  ...bottomPower,
  ...bottomAnalog,
  ...icspPins,
];
