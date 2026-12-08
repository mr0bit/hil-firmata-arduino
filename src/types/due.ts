export type BoardId = 'due' | 'mega' | 'uno';

export type PinCapability =
  | 'DIGITAL'
  | 'PWM'
  | '12-BIT ADC'
  | '10-BIT ADC'
  | '12-BIT DAC'
  | 'UART'
  | 'I2C'
  | 'SPI'
  | 'CAN'
  | 'POWER';

export type PinMode =
  | 'UNCONFIGURED'
  | 'OUTPUT'
  | 'PWM'
  | 'DAC'
  | 'INPUT'
  | 'INPUT_PULLUP'
  | 'ANALOG';

export type HeaderGroup =
  | 'TOP_COMM_PWM'
  | 'TOP_PWM_DIG'
  | 'TOP_COMM_14_21'
  | 'RIGHT_DOUBLE'
  | 'BOTTOM_POWER'
  | 'BOTTOM_ANALOG'
  | 'BOTTOM_DAC_CAN'
  | 'ICSP';

export interface DuePinDef {
  /** Unique identifier, e.g. 'D13', 'A0', 'DAC0', 'GND_TOP' */
  id: string;
  /** Short silkscreen label printed on PCB */
  label: string;
  /** Full display label for tooltips/inspector */
  displayName: string;
  /** Alternate hardware role, e.g. 'PWM / LED_BUILTIN' or 'ADC CH7' */
  altRole?: string;
  /** Firmata digital pin index (0..71), or null for non-controllable power/reset pins */
  firmataPin: number | null;
  /** Firmata analog channel (0..15) for A0..A15 */
  analogChannel?: number;
  /** Hardware capabilities */
  capabilities: PinCapability[];
  /** True if non-controllable power/reset/ref pin */
  isPower?: boolean;
  /** Power voltage description if power pin */
  powerNote?: string;
  /** SVG coordinates in board viewBox */
  x: number;
  y: number;
  /** Header grouping */
  group: HeaderGroup;
  /** Silkscreen label orientation / offset */
  labelSide?: 'top' | 'bottom' | 'left' | 'right';
}

export interface PinRuntimeState {
  mode: PinMode;
  /** Digital: 0 or 1; PWM: 0..255; DAC: 0..4095; Analog: 0..maxAdc */
  value: number;
  /** Rolling history (last 60 samples) for analog/digital plotting */
  history: number[];
  /** Edge transition counter for Digital Input / Input Pull-Up */
  edgeCount: number;
  /** Sine test waveform enabled for DAC output */
  dacSineEnabled?: boolean;
  /** Tracked statistics for analog inputs */
  minRaw?: number;
  maxRaw?: number;
}

export type ConnectionStatus = 'offline' | 'handshaking' | 'connected' | 'disconnected_unexpected';

export type WizardState = 'UNSUPPORTED_BROWSER' | 'DISCONNECTED' | 'NO_FIRMATA' | 'CONNECTED';

export interface ServerPortInfo {
  address: string;
  label: string;
  boardId: BoardId | null;
  boardName: string;
  fqbn: string;
  vid: string;
  pid: string;
  isProgrammingPort: boolean;
  isNativePort: boolean;
}

export interface ServerBoardCheckResult {
  ok: boolean;
  error?: string;
  detectedBoardId: BoardId | null;
  hasProgrammingPort: boolean;
  hasNativePort: boolean;
  recommendedPort: ServerPortInfo | null;
  ports: ServerPortInfo[];
}

export type ConsoleDirection = 'TX' | 'RX' | 'SYS' | 'ERR';

export interface ConsoleEntry {
  id: string;
  timestamp: string;
  direction: ConsoleDirection;
  message: string;
  hex?: string;
}

export interface OverlayOptions {
  showPinNumbers: boolean;
  showAltFunctions: boolean;
  showVoltageBadges: boolean;
}
