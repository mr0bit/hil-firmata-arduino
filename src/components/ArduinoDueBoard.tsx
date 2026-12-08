import React from 'react';
import {
  ARDUINO_DUE_PINS,
  estimatePinVoltage,
} from '../data/duePins';
import { DuePinDef, OverlayOptions, PinRuntimeState } from '../types/due';

interface ArduinoDueBoardProps {
  pinStates: Record<string, PinRuntimeState>;
  selectedPinId: string | null;
  hoveredPinId: string | null;
  watchlist: string[];
  overlays: OverlayOptions;
  isBoardPowered: boolean;
  txActive: boolean;
  rxActive: boolean;
  resetPressed: boolean;
  onSelectPin: (pin: DuePinDef) => void;
  onHoverPin: (pin: DuePinDef | null) => void;
  onResetClick: () => void;
}

const GULL_PINS_PER_SIDE = 48;

export const ArduinoDueBoard: React.FC<ArduinoDueBoardProps> = ({
  pinStates,
  selectedPinId,
  hoveredPinId,
  watchlist,
  overlays,
  isBoardPowered,
  txActive,
  rxActive,
  resetPressed,
  onSelectPin,
  onHoverPin,
  onResetClick,
}) => {
  // Mirror L LED brightness from D13
  const d13 = pinStates.D13;
  const ledLIntensity = (() => {
    if (!d13) return 0;
    if (d13.mode === 'OUTPUT' || d13.mode === 'INPUT' || d13.mode === 'INPUT_PULLUP') {
      return d13.value ? 1 : 0;
    }
    if (d13.mode === 'PWM') {
      return Math.max(0, Math.min(1, d13.value / 255));
    }
    return 0;
  })();

  // QFP-144 geometry
  const icCx = 490;
  const icCy = 268;
  const icSize = 154;
  const icLeft = icCx - icSize / 2;
  const icTop = icCy - icSize / 2;
  const icRight = icCx + icSize / 2;
  const icBottom = icCy + icSize / 2;
  const pinSpan = icSize - 14;
  const pinStart = -pinSpan / 2;
  const pinStep = pinSpan / (GULL_PINS_PER_SIDE - 1);

  return (
    <svg
      viewBox="0 0 1020 540"
      className="w-[1020px] h-[540px] select-none overflow-visible drop-shadow-[0_18px_36px_rgba(15,23,42,0.16)]"
      role="img"
      aria-label="Arduino Due 2D Orthographic Digital Twin"
    >
      <defs>
        <filter id="glow-green" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="glow-amber" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="4.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="glow-yellow" x="-90%" y="-90%" width="280%" height="280%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="pin-focus-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Authentic Arduino Due PCB Silhouette with angled right-edge notch */}
      <path
        d="M 76,26 L 906,26 L 934,54 L 934,116 L 958,140 L 958,484 L 928,514 L 76,514 Z"
        fill="#005C7A"
        stroke="#003E54"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Subtle Silkscreen Inner Border & Decorative PCB Traces */}
      <g stroke="#007396" strokeWidth="1.2" fill="none" opacity="0.65">
        <path d="M 316,70 L 316,130 L 413,225" />
        <path d="M 340,70 L 340,122 L 413,195" />
        <path d="M 456,466 L 456,392 L 478,345" />
        <path d="M 480,466 L 480,398 L 496,345" />
        <path d="M 504,466 L 504,404 L 516,345" />
        <path d="M 754,466 L 754,390 L 567,315" />
        <path d="M 778,466 L 778,378 L 567,298" />
        <path d="M 567,255 L 790,255 L 874,172" />
        <path d="M 567,270 L 810,270 L 874,238" />
        <path d="M 567,285 L 810,285 L 874,306" />
        <path d="M 196,170 L 340,170 L 413,240" />
      </g>

      {/* 4 Silver Mounting Holes */}
      {[
        { x: 200, y: 54 },
        { x: 866, y: 46 },
        { x: 214, y: 486 },
        { x: 856, y: 494 },
      ].map((hole, idx) => (
        <g key={idx}>
          <circle cx={hole.x} cy={hole.y} r="11" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          <circle cx={hole.x} cy={hole.y} r="6.5" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
        </g>
      ))}

      {/* Board Silkscreen Branding */}
      <g fill="#FFFFFF" fontFamily="JetBrains Mono, monospace">
        <text x="275" y="218" fontSize="18" fontWeight="700" letterSpacing="1.5" opacity="0.92">
          ARDUINO
        </text>
        <text x="275" y="244" fontSize="26" fontWeight="700" letterSpacing="2">
          DUE
        </text>
        <text x="275" y="262" fontSize="9.5" fill="#BAE6FD" letterSpacing="0.8">
          SAM3X8E · 32-BIT ARM · 84MHz
        </text>
        <rect x="275" y="272" width="102" height="16" rx="3" fill="#00445B" stroke="#38BDF8" strokeWidth="0.7" opacity="0.9" />
        <text x="326" y="283" fontSize="8.5" textAnchor="middle" fill="#FDE68A" fontWeight="700">
          3.3V I/O ONLY
        </text>
      </g>

      {/* Left-Edge Connector 1: Programming USB Micro-B Port */}
      <g>
        <rect x="52" y="132" width="58" height="46" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
        <rect x="56" y="140" width="22" height="30" rx="2" fill="#334155" />
        <line x1="92" y1="138" x2="92" y2="172" stroke="#94A3B8" strokeWidth="1.5" />
        <text x="118" y="152" fontSize="9" fontWeight="700" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace">
          PROGRAMMING
        </text>
        <text x="118" y="164" fontSize="8" fill="#94A3B8" fontFamily="JetBrains Mono, monospace">
          USB · 16U2
        </text>
      </g>

      {/* ATMEGA16U2 USB-Serial Bridge Chip */}
      <g>
        {Array.from({ length: 8 }, (_, i) => {
          const offset = -14 + i * 4;
          return (
            <React.Fragment key={i}>
              <rect x={165 + offset} y="191" width="2" height="4" fill="#CBD5E1" />
              <rect x={165 + offset} y="233" width="2" height="4" fill="#CBD5E1" />
              <rect x="142" y={214 + offset} width="4" height="2" fill="#CBD5E1" />
              <rect x="184" y={214 + offset} width="4" height="2" fill="#CBD5E1" />
            </React.Fragment>
          );
        })}
        <rect x="146" y="195" width="38" height="38" rx="3" fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" />
        <circle cx="152" cy="201" r="1.8" fill="#64748B" />
        <text x="165" y="216" fontSize="6.5" fill="#E2E8F0" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="600">
          16U2
        </text>
      </g>

      {/* 16MHz Crystal near 16U2 */}
      <rect x="150" y="246" width="28" height="12" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
      <text x="164" y="254.5" fontSize="6" fill="#334155" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="700">
        16.000
      </text>

      {/* Left-Edge Connector 2: Native USB Micro-B Port */}
      <g>
        <rect x="52" y="274" width="58" height="46" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
        <rect x="56" y="282" width="22" height="30" rx="2" fill="#334155" />
        <line x1="92" y1="280" x2="92" y2="314" stroke="#94A3B8" strokeWidth="1.5" />
        <text x="118" y="294" fontSize="9" fontWeight="700" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace">
          NATIVE
        </text>
        <text x="118" y="306" fontSize="8" fill="#94A3B8" fontFamily="JetBrains Mono, monospace">
          USB · SAM3X
        </text>
      </g>

      {/* Left-Edge Connector 3: DC Barrel Jack */}
      <g>
        <rect x="46" y="394" width="88" height="72" rx="4" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
        <rect x="46" y="406" width="16" height="48" rx="2" fill="#334155" />
        <circle cx="54" cy="430" r="10" fill="#0F172A" stroke="#64748B" strokeWidth="1" />
        <circle cx="54" cy="430" r="3.5" fill="#94A3B8" />
        <text x="96" y="433" fontSize="8.5" fill="#94A3B8" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
          7–12V DC
        </text>
      </g>

      {/* Voltage Regulator & Power Cap Silhouettes */}
      <g>
        <rect x="166" y="388" width="38" height="42" rx="3" fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" />
        <rect x="172" y="376" width="26" height="12" rx="1" fill="#CBD5E1" />
        <circle cx="152" cy="364" r="14" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
        <path d="M 140,356 A 14,14 0 0 1 164,356 Z" fill="#1E293B" />
        <circle cx="192" cy="356" r="13" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
        <path d="M 181,349 A 13,13 0 0 1 203,349 Z" fill="#1E293B" />
      </g>

      {/* Tactile Coral-Red Reset Button (Clickable for 0xFF Reset) */}
      <g
        onClick={onResetClick}
        className="cursor-pointer group"
        role="button"
        aria-label="Reset Arduino Due"
      >
        <title>Click to send Firmata System Reset (0xFF)</title>
        <rect
          x="130"
          y="72"
          width="36"
          height="36"
          rx="4"
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />
        {/* Corner SMD mounting pads */}
        <circle cx="135" cy="77" r="2.2" fill="#94A3B8" />
        <circle cx="161" cy="77" r="2.2" fill="#94A3B8" />
        <circle cx="135" cy="103" r="2.2" fill="#94A3B8" />
        <circle cx="161" cy="103" r="2.2" fill="#94A3B8" />
        <circle
          cx="148"
          cy="90"
          r={resetPressed ? 9.5 : 11}
          fill={resetPressed ? '#DC2626' : '#EF4444'}
          stroke="#B91C1C"
          strokeWidth="1.2"
          className="transition-all duration-100 group-hover:fill-[#DC2626]"
        />
        <text x="148" y="121" fontSize="8.5" fontWeight="700" fill="#E2E8F0" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
          RESET
        </text>
      </g>

      {/* Main IC: ATSAM3X8E QFP-144 (48 tiny silver gull-wing pins per side) */}
      <g>
        {Array.from({ length: GULL_PINS_PER_SIDE }, (_, i) => {
          const offset = pinStart + i * pinStep;
          return (
            <React.Fragment key={i}>
              {/* Top pins */}
              <rect x={icCx + offset - 0.8} y={icTop - 8} width="1.6" height="8" fill="#CBD5E1" />
              {/* Bottom pins */}
              <rect x={icCx + offset - 0.8} y={icBottom} width="1.6" height="8" fill="#CBD5E1" />
              {/* Left pins */}
              <rect x={icLeft - 8} y={icCy + offset - 0.8} width="8" height="1.6" fill="#CBD5E1" />
              {/* Right pins */}
              <rect x={icRight} y={icCy + offset - 0.8} width="8" height="1.6" fill="#CBD5E1" />
            </React.Fragment>
          );
        })}

        <rect
          x={icLeft}
          y={icTop}
          width={icSize}
          height={icSize}
          rx="4"
          fill="#1E293B"
          stroke="#0F172A"
          strokeWidth="1.8"
        />
        <rect
          x={icLeft + 6}
          y={icTop + 6}
          width={icSize - 12}
          height={icSize - 12}
          rx="2"
          fill="none"
          stroke="#334155"
          strokeWidth="0.8"
        />
        {/* Pin 1 Marker */}
        <circle cx={icLeft + 16} cy={icTop + 16} r="3.5" fill="#475569" />

        <text
          x={icCx}
          y={icCy - 14}
          fontSize="13"
          fontWeight="700"
          fill="#F8FAFC"
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="1.5"
        >
          ARM
        </text>
        <text
          x={icCx}
          y={icCy + 6}
          fontSize="13"
          fontWeight="700"
          fill="#FFFFFF"
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="0.8"
        >
          ATSAM3X8E
        </text>
        <text
          x={icCx}
          y={icCy + 24}
          fontSize="8.5"
          fill="#94A3B8"
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
        >
          CORTEX-M3 · QFP-144
        </text>
      </g>

      {/* 12.000 MHz Main Crystal */}
      <g>
        <rect x="466" y="366" width="48" height="16" rx="6" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
        <text x="490" y="377" fontSize="7.5" fontWeight="700" fill="#334155" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
          12.000
        </text>
      </g>

      {/* Live On-Board SMD LEDs: ON, L, TX, RX */}
      <g fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="700" fill="#E2E8F0">
        {/* L LED (mirrors D13) */}
        <g transform="translate(308, 126)">
          <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
          <rect
            x="3"
            y="1"
            width="10"
            height="6"
            rx="1"
            fill={ledLIntensity > 0 ? '#F59E0B' : '#451A03'}
            opacity={ledLIntensity > 0 ? 0.3 + 0.7 * ledLIntensity : 1}
            filter={ledLIntensity > 0 ? 'url(#glow-amber)' : undefined}
          />
          <text x="22" y="7">L</text>
        </g>

        {/* TX & RX LEDs near 16U2 */}
        <g transform="translate(212, 168)">
          <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
          <rect
            x="3"
            y="1"
            width="10"
            height="6"
            rx="1"
            fill={txActive ? '#FACC15' : '#422006'}
            filter={txActive ? 'url(#glow-yellow)' : undefined}
          />
          <text x="22" y="7">TX</text>
        </g>
        <g transform="translate(212, 186)">
          <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
          <rect
            x="3"
            y="1"
            width="10"
            height="6"
            rx="1"
            fill={rxActive ? '#FACC15' : '#422006'}
            filter={rxActive ? 'url(#glow-yellow)' : undefined}
          />
          <text x="22" y="7">RX</text>
        </g>

        {/* ON LED (green when Serial or Demo Mode active) */}
        <g transform="translate(718, 264)">
          <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
          <rect
            x="3"
            y="1"
            width="10"
            height="6"
            rx="1"
            fill={isBoardPowered ? '#10B981' : '#064E3B'}
            filter={isBoardPowered ? 'url(#glow-green)' : undefined}
          />
          <text x="22" y="7">ON</text>
        </g>
      </g>

      {/* Black Female Pin Header Housings */}
      <g fill="#1E293B" stroke="#0F172A" strokeWidth="1.2">
        {/* Top Row Housings */}
        <rect x="208" y="40" width="240" height="24" rx="2" />
        <rect x="462" y="40" width="192" height="24" rx="2" />
        <rect x="668" y="40" width="192" height="24" rx="2" />

        {/* Right Double-Row Header Housing (2x18) */}
        <rect x="876" y="64" width="48" height="415" rx="2" />

        {/* Bottom Row Housings */}
        <rect x="256" y="474" width="168" height="24" rx="2" />
        <rect x="444" y="474" width="192" height="24" rx="2" />
        <rect x="646" y="474" width="192" height="24" rx="2" />

        {/* Center ICSP / SPI 2x3 Header Base */}
        <rect x="630" y="232" width="48" height="72" rx="3" fill="#1E293B" />
      </g>

      {/* ICSP Header Silkscreen Title */}
      <text
        x="654"
        y="225"
        fontSize="8.5"
        fontWeight="700"
        fill="#E2E8F0"
        textAnchor="middle"
        fontFamily="JetBrains Mono, monospace"
      >
        SPI / ICSP
      </text>

      {/* Bottom Header Group Labels */}
      <g fill="#BAE6FD" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
        <text x="340" y="509">POWER</text>
        <text x="540" y="509">ANALOG IN (12-BIT)</text>
        <text x="742" y="509">A8–A11 · DAC · CAN</text>
      </g>

      {/* Interactive Pin Sockets & State Rings */}
      {ARDUINO_DUE_PINS.map((pin) => {
        const st = pinStates[pin.id];
        const isSelected = selectedPinId === pin.id;
        const isHovered = hoveredPinId === pin.id;
        const isWatched = watchlist.includes(pin.id);
        const isPwm = pin.capabilities.includes('PWM');
        const mode = st?.mode ?? 'UNCONFIGURED';
        const val = st?.value ?? 0;

        let ringStroke = '#64748B';
        let ringFill = '#0F172A';
        let ringOpacity = 1;
        let showRing = false;

        if (pin.isPower) {
          ringStroke = '#94A3B8';
          ringFill = '#1E293B';
        } else if (mode === 'OUTPUT') {
          showRing = true;
          if (val > 0) {
            ringStroke = '#10B981';
            ringFill = '#065F46';
          } else {
            ringStroke = '#334155';
            ringFill = '#0F172A';
          }
        } else if (mode === 'PWM') {
          showRing = true;
          ringStroke = '#10B981';
          ringFill = val > 0 ? '#065F46' : '#0F172A';
          ringOpacity = val > 0 ? 0.35 + 0.65 * (val / 255) : 0.4;
        } else if (mode === 'INPUT' || mode === 'INPUT_PULLUP') {
          showRing = true;
          ringStroke = '#3B82F6';
          ringFill = val > 0 ? '#3B82F6' : '#0F172A';
        } else if (mode === 'ANALOG' || mode === 'DAC') {
          showRing = true;
          ringStroke = '#F59E0B';
          ringFill = '#78350F';
        }

        const voltageBadge =
          overlays.showVoltageBadges && !pin.isPower && mode !== 'UNCONFIGURED'
            ? estimatePinVoltage(mode, val)
            : null;

        // Label positioning relative to pin socket
        const labelText = (() => {
          if (overlays.showAltFunctions && isPwm) return `~${pin.label}`;
          return pin.label;
        })();

        const labelPos = (() => {
          switch (pin.labelSide) {
            case 'bottom':
              return { x: pin.x, y: pin.y + 23, anchor: 'middle' as const };
            case 'top':
              return { x: pin.x, y: pin.y - 16, anchor: 'middle' as const };
            case 'left':
              return { x: pin.x - 16, y: pin.y + 3, anchor: 'end' as const };
            case 'right':
              return { x: pin.x + 16, y: pin.y + 3, anchor: 'start' as const };
            default:
              return { x: pin.x, y: pin.y + 23, anchor: 'middle' as const };
          }
        })();

        return (
          <g
            key={pin.id}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onSelectPin(pin);
            }}
            onMouseEnter={() => onHoverPin(pin)}
            onMouseLeave={() => onHoverPin(null)}
          >
            {/* Generous hit target */}
            <circle cx={pin.x} cy={pin.y} r="11" fill="transparent" />

            {/* Selected focus halo */}
            {isSelected && (
              <circle
                cx={pin.x}
                cy={pin.y}
                r="10.5"
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="2.5"
                filter="url(#pin-focus-glow)"
              >
                <animate
                  attributeName="r"
                  values="10;12.5;10"
                  dur="1.5s"
                  repeatCount="indefinite"
                />
              </circle>
            )}

            {/* Pin mode state ring */}
            {(showRing || isSelected || isHovered) && (
              <circle
                cx={pin.x}
                cy={pin.y}
                r="8.5"
                fill={ringFill}
                stroke={isSelected ? '#FFFFFF' : ringStroke}
                strokeWidth={isSelected ? 2 : 2}
                opacity={ringOpacity}
              />
            )}

            {/* Physical socket / male pin */}
            {pin.group === 'ICSP' ? (
              <circle
                cx={pin.x}
                cy={pin.y}
                r="4.2"
                fill="#FBBF24"
                stroke="#B45309"
                strokeWidth="1"
              />
            ) : (
              <>
                <rect
                  x={pin.x - 5.5}
                  y={pin.y - 5.5}
                  width="11"
                  height="11"
                  rx="1.5"
                  fill={ringFill}
                  stroke={isHovered ? '#BAE6FD' : '#475569'}
                  strokeWidth="0.9"
                />
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r="2.8"
                  fill={pin.isPower ? '#94A3B8' : mode !== 'UNCONFIGURED' ? ringStroke : '#020617'}
                />
              </>
            )}

            {/* Watchlist bookmark tiny corner dot */}
            {isWatched && (
              <circle cx={pin.x + 6.5} cy={pin.y - 6.5} r="2.4" fill="#38BDF8" stroke="#0F172A" strokeWidth="0.7" />
            )}

            {/* Silkscreen Pin Number / Label */}
            {overlays.showPinNumbers && (
              <text
                x={labelPos.x}
                y={labelPos.y}
                textAnchor={labelPos.anchor}
                fontSize={pin.label.length > 3 ? '7.2' : '8.2'}
                fontWeight={isSelected ? '700' : '600'}
                fontFamily="JetBrains Mono, monospace"
                fill={isSelected ? '#38BDF8' : pin.isPower ? '#CBD5E1' : '#FFFFFF'}
                pointerEvents="none"
              >
                {labelText}
              </text>
            )}

            {/* Alternate Hardware Function tag */}
            {overlays.showAltFunctions && !pin.isPower && pin.altRole && (pin.group === 'TOP_COMM_PWM' || pin.group === 'TOP_PWM_DIG' || pin.group === 'TOP_COMM_14_21' || pin.group === 'BOTTOM_DAC_CAN') && (
              <text
                x={pin.x}
                y={pin.group.startsWith('TOP') ? pin.y + 34 : pin.y - 26}
                textAnchor="middle"
                fontSize="6.5"
                fontFamily="JetBrains Mono, monospace"
                fill="#7DD3FC"
                pointerEvents="none"
              >
                {pin.altRole.split(' ')[0]}
              </text>
            )}

            {/* Live Voltage Floating Badge */}
            {voltageBadge && (
              <g pointerEvents="none" transform={`translate(${pin.x}, ${pin.group.startsWith('TOP') ? pin.y - 19 : pin.y + 19})`}>
                <rect x="-17" y="-7" width="34" height="14" rx="4" fill="#0F172A" stroke="#F59E0B" strokeWidth="0.9" />
                <text
                  x="0"
                  y="3"
                  fontSize="7.2"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#FDE68A"
                  textAnchor="middle"
                >
                  {voltageBadge}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
};
