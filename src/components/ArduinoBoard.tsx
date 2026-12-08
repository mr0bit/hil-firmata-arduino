import React from 'react';
import { BoardSpec, estimatePinVoltageForBoard } from '../data/boards';
import { DuePinDef, OverlayOptions, PinRuntimeState } from '../types/due';

interface ArduinoBoardProps {
  spec: BoardSpec;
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

export const ArduinoBoard: React.FC<ArduinoBoardProps> = ({
  spec,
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

  const isUno = spec.id === 'uno';
  const isMega = spec.id === 'mega';
  const isDue = spec.id === 'due';

  // Shared QFP pin geometry for Due (48/side) & Mega (25/side)
  const qfpPinsPerSide = isDue ? 48 : 25;
  const icCx = 490;
  const icCy = 268;
  const icSize = isDue ? 154 : 132;
  const icLeft = icCx - icSize / 2;
  const icTop = icCy - icSize / 2;
  const icRight = icCx + icSize / 2;
  const icBottom = icCy + icSize / 2;
  const pinSpan = icSize - 14;
  const pinStart = -pinSpan / 2;
  const pinStep = pinSpan / (qfpPinsPerSide - 1);

  return (
    <svg
      viewBox={`0 0 ${spec.viewBoxWidth} ${spec.viewBoxHeight}`}
      style={{ width: `${spec.viewBoxWidth}px`, height: `${spec.viewBoxHeight}px` }}
      className="select-none overflow-visible drop-shadow-[0_18px_36px_rgba(15,23,42,0.16)]"
      role="img"
      aria-label={`${spec.name} 2D Orthographic Digital Twin`}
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

      {isUno ? (
        /* ==================== ARDUINO UNO R3 CHASSIS ==================== */
        <>
          <path
            d="M 76,34 L 664,34 L 688,58 L 688,186 L 712,210 L 712,478 L 680,506 L 76,506 Z"
            fill="#005C7A"
            stroke="#003E54"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Subtle PCB traces */}
          <g stroke="#007396" strokeWidth="1.2" fill="none" opacity="0.65">
            <path d="M 320,76 L 320,165 L 405,310" />
            <path d="M 368,76 L 368,158 L 435,310" />
            <path d="M 482,462 L 482,415 L 482,374" />
            <path d="M 506,462 L 506,415 L 506,374" />
            <path d="M 530,462 L 530,415 L 530,374" />
            <path d="M 190,155 L 330,155 L 360,295" />
          </g>

          {/* 4 Silver Mounting Holes */}
          {[
            { x: 196, y: 60 },
            { x: 662, y: 462 },
            { x: 204, y: 478 },
            { x: 662, y: 170 },
          ].map((hole, idx) => (
            <g key={idx}>
              <circle cx={hole.x} cy={hole.y} r="10.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
              <circle cx={hole.x} cy={hole.y} r="6" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
            </g>
          ))}

          {/* Branding */}
          <g fill="#FFFFFF" fontFamily="JetBrains Mono, monospace">
            <text x="275" y="185" fontSize="18" fontWeight="700" letterSpacing="1.5" opacity="0.92">
              ARDUINO
            </text>
            <text x="275" y="212" fontSize="26" fontWeight="700" letterSpacing="2">
              UNO R3
            </text>
            <text x="275" y="230" fontSize="9" fill="#BAE6FD" letterSpacing="0.8">
              ATMEGA328P · 8-BIT AVR · 16MHz
            </text>
            <rect x="275" y="240" width="96" height="16" rx="3" fill="#00445B" stroke="#38BDF8" strokeWidth="0.7" opacity="0.9" />
            <text x="323" y="251" fontSize="8.5" textAnchor="middle" fill="#BAE6FD" fontWeight="700">
              5V LOGIC · 10-BIT
            </text>
          </g>

          {/* Square USB Type-B Metallic Port */}
          <g>
            <rect x="44" y="106" width="84" height="72" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.6" />
            <rect x="48" y="116" width="22" height="52" rx="2" fill="#334155" />
            <line x1="108" y1="112" x2="108" y2="172" stroke="#94A3B8" strokeWidth="1.5" />
            <text x="134" y="140" fontSize="8.5" fontWeight="700" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace">
              USB
            </text>
            <text x="134" y="152" fontSize="8" fill="#94A3B8" fontFamily="JetBrains Mono, monospace">
              TYPE-B
            </text>
          </g>

          {/* ATMEGA16U2 USB Bridge */}
          <g>
            <rect x="156" y="214" width="38" height="38" rx="3" fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" />
            <circle cx="162" cy="220" r="1.8" fill="#64748B" />
            <text x="175" y="235" fontSize="6.5" fill="#E2E8F0" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="600">
              16U2
            </text>
          </g>

          {/* 16MHz Resonator */}
          <rect x="218" y="280" width="34" height="14" rx="5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
          <text x="235" y="290" fontSize="6.5" fill="#334155" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="700">
            16.000
          </text>

          {/* DC Barrel Jack */}
          <g>
            <rect x="46" y="392" width="88" height="72" rx="4" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
            <rect x="46" y="404" width="16" height="48" rx="2" fill="#334155" />
            <circle cx="54" cy="428" r="10" fill="#0F172A" stroke="#64748B" strokeWidth="1" />
            <circle cx="54" cy="428" r="3.5" fill="#94A3B8" />
            <text x="96" y="431" fontSize="8.5" fill="#94A3B8" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
              7–12V DC
            </text>
          </g>

          {/* Power Caps */}
          <circle cx="164" cy="364" r="14" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
          <path d="M 152,356 A 14,14 0 0 1 176,356 Z" fill="#1E293B" />
          <circle cx="204" cy="364" r="14" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
          <path d="M 192,356 A 14,14 0 0 1 216,356 Z" fill="#1E293B" />

          {/* Tactile Reset Button (Top-Left) */}
          <g onClick={onResetClick} className="cursor-pointer group" role="button" aria-label="Reset Arduino Uno">
            <title>Click to send Firmata System Reset (0xFF)</title>
            <rect x="136" y="54" width="34" height="34" rx="4" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="141" cy="59" r="2" fill="#94A3B8" />
            <circle cx="165" cy="59" r="2" fill="#94A3B8" />
            <circle cx="141" cy="83" r="2" fill="#94A3B8" />
            <circle cx="165" cy="83" r="2" fill="#94A3B8" />
            <circle
              cx="153"
              cy="71"
              r={resetPressed ? 9 : 10.5}
              fill={resetPressed ? '#DC2626' : '#EF4444'}
              stroke="#B91C1C"
              strokeWidth="1.2"
              className="transition-all duration-100 group-hover:fill-[#DC2626]"
            />
            <text x="153" y="100" fontSize="8" fontWeight="700" fill="#E2E8F0" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
              RESET
            </text>
          </g>

          {/* 28-pin DIP ATMEGA328P-PU Microcontroller */}
          <g>
            {Array.from({ length: 14 }, (_, i) => {
              const px = 342 + i * 16;
              return (
                <React.Fragment key={i}>
                  <rect x={px} y="302" width="6" height="8" rx="1" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.6" />
                  <rect x={px} y="374" width="6" height="8" rx="1" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.6" />
                </React.Fragment>
              );
            })}
            <rect x="330" y="310" width="236" height="64" rx="4" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
            <path d="M 330,332 A 10,10 0 0 1 330,352" fill="#0F172A" stroke="#475569" strokeWidth="1" />
            <circle cx="344" cy="358" r="3" fill="#475569" />
            <text x="448" y="340" fontSize="12" fontWeight="700" fill="#FFFFFF" textAnchor="middle" fontFamily="JetBrains Mono, monospace" letterSpacing="1.2">
              ATMEGA328P-PU
            </text>
            <text x="448" y="356" fontSize="8" fill="#94A3B8" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
              28-PIN DIP · AVR RISC
            </text>
          </g>

          {/* Live SMD LEDs */}
          <g fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="700" fill="#E2E8F0">
            <g transform="translate(310, 124)">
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
            <g transform="translate(216, 174)">
              <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
              <rect x="3" y="1" width="10" height="6" rx="1" fill={txActive ? '#FACC15' : '#422006'} filter={txActive ? 'url(#glow-yellow)' : undefined} />
              <text x="22" y="7">TX</text>
            </g>
            <g transform="translate(216, 192)">
              <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
              <rect x="3" y="1" width="10" height="6" rx="1" fill={rxActive ? '#FACC15' : '#422006'} filter={rxActive ? 'url(#glow-yellow)' : undefined} />
              <text x="22" y="7">RX</text>
            </g>
            <g transform="translate(566, 186)">
              <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
              <rect x="3" y="1" width="10" height="6" rx="1" fill={isBoardPowered ? '#10B981' : '#064E3B'} filter={isBoardPowered ? 'url(#glow-green)' : undefined} />
              <text x="22" y="7">ON</text>
            </g>
          </g>

          {/* Header Housings for Uno */}
          <g fill="#1E293B" stroke="#0F172A" strokeWidth="1.2">
            <rect x="212" y="46" width="240" height="24" rx="2" />
            <rect x="466" y="46" width="192" height="24" rx="2" />
            <rect x="254" y="468" width="168" height="24" rx="2" />
            <rect x="470" y="468" width="144" height="24" rx="2" />
            <rect x="628" y="232" width="48" height="72" rx="3" />
          </g>

          <text x="652" y="225" fontSize="8.5" fontWeight="700" fill="#E2E8F0" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
            ICSP
          </text>
          <g fill="#BAE6FD" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            <text x="338" y="502">POWER</text>
            <text x="542" y="502">ANALOG IN (10-BIT)</text>
          </g>
        </>
      ) : (
        /* ==================== ARDUINO DUE & MEGA 2560 CHASSIS ==================== */
        <>
          <path
            d="M 76,26 L 906,26 L 934,54 L 934,116 L 958,140 L 958,484 L 928,514 L 76,514 Z"
            fill="#005C7A"
            stroke="#003E54"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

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

          {/* Branding */}
          <g fill="#FFFFFF" fontFamily="JetBrains Mono, monospace">
            <text x={isDue ? 275 : 246} y="218" fontSize="18" fontWeight="700" letterSpacing="1.5" opacity="0.92">
              ARDUINO
            </text>
            <text x={isDue ? 275 : 246} y="244" fontSize={isDue ? 24 : 21} fontWeight="700" letterSpacing="1.4">
              {isDue ? 'DUE' : 'MEGA 2560'}
            </text>
            <text x={isDue ? 275 : 246} y="262" fontSize="8.5" fill="#BAE6FD" letterSpacing="0.5">
              {spec.mcuLabel}
            </text>
            <rect
              x={isDue ? 275 : 246}
              y="272"
              width={isDue ? 102 : 112}
              height="16"
              rx="3"
              fill="#00445B"
              stroke="#38BDF8"
              strokeWidth="0.7"
              opacity="0.9"
            />
            <text
              x={isDue ? 326 : 302}
              y="283"
              fontSize="8.5"
              textAnchor="middle"
              fill={isDue ? '#FDE68A' : '#BAE6FD'}
              fontWeight="700"
            >
              {isDue ? '3.3V I/O ONLY' : '5V LOGIC · 10-BIT'}
            </text>
          </g>

          {/* USB Port(s) */}
          {isDue ? (
            <>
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
            </>
          ) : (
            <g>
              <rect x="44" y="116" width="84" height="72" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.6" />
              <rect x="48" y="126" width="22" height="52" rx="2" fill="#334155" />
              <line x1="108" y1="122" x2="108" y2="182" stroke="#94A3B8" strokeWidth="1.5" />
              <text x="134" y="146" fontSize="8.5" fontWeight="700" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace">
                USB
              </text>
              <text x="134" y="158" fontSize="8" fill="#94A3B8" fontFamily="JetBrains Mono, monospace">
                TYPE-B
              </text>
            </g>
          )}

          {/* ATMEGA16U2 */}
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

          <rect x="150" y="246" width="28" height="12" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
          <text x="164" y="254.5" fontSize="6" fill="#334155" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="700">
            16.000
          </text>

          {/* DC Barrel Jack */}
          <g>
            <rect x="46" y="394" width="88" height="72" rx="4" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
            <rect x="46" y="406" width="16" height="48" rx="2" fill="#334155" />
            <circle cx="54" cy="430" r="10" fill="#0F172A" stroke="#64748B" strokeWidth="1" />
            <circle cx="54" cy="430" r="3.5" fill="#94A3B8" />
            <text x="96" y="433" fontSize="8.5" fill="#94A3B8" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
              7–12V DC
            </text>
          </g>

          {/* Regulator & Caps */}
          <g>
            <rect x="166" y="388" width="38" height="42" rx="3" fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" />
            <rect x="172" y="376" width="26" height="12" rx="1" fill="#CBD5E1" />
            <circle cx="152" cy="364" r="14" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
            <path d="M 140,356 A 14,14 0 0 1 164,356 Z" fill="#1E293B" />
            <circle cx="192" cy="356" r="13" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
            <path d="M 181,349 A 13,13 0 0 1 203,349 Z" fill="#1E293B" />
          </g>

          {/* Tactile Reset Button */}
          <g onClick={onResetClick} className="cursor-pointer group" role="button" aria-label={`Reset ${spec.name}`}>
            <title>Click to send Firmata System Reset (0xFF)</title>
            <rect x="130" y="72" width="36" height="36" rx="4" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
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

          {/* Main QFP IC: ATSAM3X8E (Due) or ATMEGA2560 (Mega) */}
          <g>
            {Array.from({ length: qfpPinsPerSide }, (_, i) => {
              const offset = pinStart + i * pinStep;
              return (
                <React.Fragment key={i}>
                  <rect x={icCx + offset - 0.8} y={icTop - 8} width="1.6" height="8" fill="#CBD5E1" />
                  <rect x={icCx + offset - 0.8} y={icBottom} width="1.6" height="8" fill="#CBD5E1" />
                  <rect x={icLeft - 8} y={icCy + offset - 0.8} width="8" height="1.6" fill="#CBD5E1" />
                  <rect x={icRight} y={icCy + offset - 0.8} width="8" height="1.6" fill="#CBD5E1" />
                </React.Fragment>
              );
            })}
            <rect x={icLeft} y={icTop} width={icSize} height={icSize} rx="4" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
            <rect x={icLeft + 6} y={icTop + 6} width={icSize - 12} height={icSize - 12} rx="2" fill="none" stroke="#334155" strokeWidth="0.8" />
            <circle cx={icLeft + 16} cy={icTop + 16} r="3.5" fill="#475569" />
            <text x={icCx} y={icCy - 14} fontSize="13" fontWeight="700" fill="#F8FAFC" textAnchor="middle" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5">
              {isDue ? 'ARM' : 'ATMEL'}
            </text>
            <text x={icCx} y={icCy + 6} fontSize="13" fontWeight="700" fill="#FFFFFF" textAnchor="middle" fontFamily="JetBrains Mono, monospace" letterSpacing="0.8">
              {isDue ? 'ATSAM3X8E' : 'ATMEGA2560'}
            </text>
            <text x={icCx} y={icCy + 24} fontSize="8.5" fill="#94A3B8" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
              {isDue ? 'CORTEX-M3 · QFP-144' : 'AVR 16AU · QFP-100'}
            </text>
          </g>

          {/* Main Crystal */}
          <g>
            <rect x="466" y="366" width="48" height="16" rx="6" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
            <text x="490" y="377" fontSize="7.5" fontWeight="700" fill="#334155" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
              {isDue ? '12.000' : '16.000'}
            </text>
          </g>

          {/* Live SMD LEDs */}
          <g fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="700" fill="#E2E8F0">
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
            <g transform="translate(212, 168)">
              <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
              <rect x="3" y="1" width="10" height="6" rx="1" fill={txActive ? '#FACC15' : '#422006'} filter={txActive ? 'url(#glow-yellow)' : undefined} />
              <text x="22" y="7">TX</text>
            </g>
            <g transform="translate(212, 186)">
              <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
              <rect x="3" y="1" width="10" height="6" rx="1" fill={rxActive ? '#FACC15' : '#422006'} filter={rxActive ? 'url(#glow-yellow)' : undefined} />
              <text x="22" y="7">RX</text>
            </g>
            <g transform="translate(718, 264)">
              <rect x="0" y="0" width="16" height="8" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
              <rect x="3" y="1" width="10" height="6" rx="1" fill={isBoardPowered ? '#10B981' : '#064E3B'} filter={isBoardPowered ? 'url(#glow-green)' : undefined} />
              <text x="22" y="7">ON</text>
            </g>
          </g>

          {/* Header Housings for Due / Mega */}
          <g fill="#1E293B" stroke="#0F172A" strokeWidth="1.2">
            <rect x="208" y="40" width="240" height="24" rx="2" />
            <rect x="462" y="40" width="192" height="24" rx="2" />
            <rect x="668" y="40" width="192" height="24" rx="2" />
            <rect x="866" y="64" width="48" height="415" rx="2" />
            <rect x="256" y="474" width="168" height="24" rx="2" />
            <rect x="444" y="474" width="192" height="24" rx="2" />
            <rect x="646" y="474" width="192" height="24" rx="2" />
            <rect x="630" y="232" width="48" height="72" rx="3" />
          </g>

          <text x="654" y="225" fontSize="8.5" fontWeight="700" fill="#E2E8F0" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
            SPI / ICSP
          </text>
          <g fill="#BAE6FD" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            <text x="340" y="509">POWER</text>
            <text x="540" y="509">{isDue ? 'ANALOG IN (12-BIT)' : 'ANALOG IN A0–A7'}</text>
            <text x="742" y="509">{isMega ? 'ANALOG IN A8–A15' : 'A8–A11 · DAC · CAN'}</text>
          </g>
        </>
      )}

      {/* Interactive Pin Sockets & State Rings (Shared for all 3 boards) */}
      {spec.pins.map((pin) => {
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
          ringStroke = val > 0 ? '#10B981' : '#334155';
          ringFill = val > 0 ? '#065F46' : '#0F172A';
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
            ? estimatePinVoltageForBoard(mode, val, spec)
            : null;

        const labelText = overlays.showAltFunctions && isPwm ? `~${pin.label}` : pin.label;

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
            <circle cx={pin.x} cy={pin.y} r="11" fill="transparent" />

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
                <animate attributeName="r" values="10;12.5;10" dur="1.5s" repeatCount="indefinite" />
              </circle>
            )}

            {(showRing || isSelected || isHovered) && (
              <circle
                cx={pin.x}
                cy={pin.y}
                r="8.5"
                fill={ringFill}
                stroke={isSelected ? '#FFFFFF' : ringStroke}
                strokeWidth={2}
                opacity={ringOpacity}
              />
            )}

            {pin.group === 'ICSP' ? (
              <circle cx={pin.x} cy={pin.y} r="4.2" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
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

            {isWatched && (
              <circle cx={pin.x + 6.5} cy={pin.y - 6.5} r="2.4" fill="#38BDF8" stroke="#0F172A" strokeWidth="0.7" />
            )}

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

            {overlays.showAltFunctions &&
              !pin.isPower &&
              pin.altRole &&
              (pin.group === 'TOP_COMM_PWM' ||
                pin.group === 'TOP_PWM_DIG' ||
                pin.group === 'TOP_COMM_14_21' ||
                pin.group === 'BOTTOM_DAC_CAN') && (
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

            {voltageBadge && (
              <g
                pointerEvents="none"
                transform={`translate(${pin.x}, ${pin.group.startsWith('TOP') ? pin.y - 19 : pin.y + 19})`}
              >
                <rect x="-11.5" y="-6.5" width="23" height="13" rx="3" fill="#0F172A" stroke="#F59E0B" strokeWidth="0.8" />
                <text
                  x="0"
                  y="2.5"
                  fontSize="5.8"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#FDE68A"
                  textAnchor="middle"
                >
                  {voltageBadge.replace(/(\.\d)\dV$/, '$1V')}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
};
