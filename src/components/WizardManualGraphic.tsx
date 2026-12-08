import React from 'react';
import { BoardId } from '../types/due';

interface WizardManualGraphicProps {
  boardId: BoardId;
  step: 1 | 2 | 3;
}

/**
 * Renders the user-manual diagram for each board and setup step.
 * Uses generated PNG illustrations where available and crisp matching 2D isometric
 * line-art SVGs (`#2D3134` strokes, `#D95D39` accents) for Mega 2560 and Uno Step 1.
 */
export const WizardManualGraphic: React.FC<WizardManualGraphicProps> = ({ boardId, step }) => {
  const base = import.meta.env.BASE_URL;

  if (boardId === 'due') {
    const file =
      step === 1
        ? 'assets/wizard/step-1-usb.png'
        : step === 2
          ? 'assets/wizard/step-2-flash.png'
          : 'assets/wizard/step-3-ready.png';
    return (
      <img
        src={`${base}${file}`}
        alt={`Arduino Due step ${step} diagram`}
        className="w-full max-h-[265px] object-contain select-none pointer-events-none"
      />
    );
  }

  if (boardId === 'uno' && step > 1) {
    const file =
      step === 2 ? 'assets/wizard/uno-step-2-flash.png' : 'assets/wizard/uno-step-3-ready.png';
    return (
      <img
        src={`${base}${file}`}
        alt={`Arduino Uno R3 step ${step} diagram`}
        className="w-full max-h-[265px] object-contain select-none pointer-events-none"
      />
    );
  }

  // Crisp flat 2D isometric manual line-art SVGs for Mega (Steps 1–3) & Uno (Step 1)
  const isMega = boardId === 'mega';

  if (step === 1) {
    return (
      <svg
        viewBox="0 0 480 340"
        className="w-full max-h-[265px] select-none pointer-events-none"
        role="img"
        aria-label={`${isMega ? 'Arduino Mega 2560' : 'Arduino Uno R3'} USB Type-B diagram`}
      >
        {/* Isometric PCB Base */}
        <g stroke="#2D3134" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="#FFFFFF">
          {isMega ? (
            <polygon points="150,150 370,58 446,108 226,220" />
          ) : (
            <polygon points="175,152 350,76 426,126 250,218" />
          )}
          {/* PCB Thickness Edge */}
          {isMega ? (
            <polygon points="150,150 226,220 226,229 150,159" fill="#E2E8F0" />
          ) : (
            <polygon points="175,152 250,218 250,227 175,161" fill="#E2E8F0" />
          )}
          {isMega ? (
            <polygon points="226,220 446,108 446,117 226,229" fill="#CBD5E1" />
          ) : (
            <polygon points="250,218 426,126 426,135 250,227" fill="#CBD5E1" />
          )}

          {/* USB Type-B Square Port (Highlighted with terracotta collar) */}
          <g transform={isMega ? 'translate(154,122)' : 'translate(178,124)'}>
            <polygon points="0,12 24,0 44,12 20,24" fill="#FFFFFF" />
            <polygon points="0,12 20,24 20,44 0,32" fill="#F1F5F9" stroke="#D95D39" />
            <polygon points="20,24 44,12 44,32 20,44" fill="#E2E8F0" />
            <polygon points="5,18 15,24 15,35 5,29" fill="#2D3134" />
          </g>

          {/* DC Barrel Jack */}
          <g transform={isMega ? 'translate(198,172)' : 'translate(222,172)'}>
            <polygon points="0,10 20,0 40,12 20,22" fill="#FFFFFF" />
            <polygon points="0,10 20,22 20,40 0,28" fill="#E2E8F0" />
            <polygon points="20,22 40,12 40,30 20,40" fill="#CBD5E1" />
            <ellipse cx="10" cy="24" rx="4.5" ry="6" fill="#2D3134" />
          </g>

          {/* Main MCU Package */}
          {isMega ? (
            <g transform="translate(274,116)">
              <polygon points="0,18 32,2 64,20 32,36" fill="#FFFFFF" />
              <polygon points="0,18 32,36 32,42 0,24" fill="#CBD5E1" />
              <polygon points="32,36 64,20 64,26 32,42" fill="#E2E8F0" />
            </g>
          ) : (
            <g transform="translate(284,128)">
              <polygon points="0,24 62,-4 78,6 16,34" fill="#FFFFFF" />
              <polygon points="0,24 16,34 16,42 0,32" fill="#CBD5E1" />
              <polygon points="16,34 78,6 78,14 16,42" fill="#E2E8F0" />
            </g>
          )}

          {/* Header Silhouettes */}
          <polygon points={isMega ? '210,118 345,58 355,64 220,124' : '232,118 338,72 348,78 242,124'} fill="#F8FAFC" />
          <polygon points={isMega ? '248,196 385,126 395,132 258,202' : '270,194 378,138 388,144 280,200'} fill="#F8FAFC" />
          {isMega && <polygon points="364,66 428,104 414,112 350,74" fill="#F8FAFC" />}

          {/* 16U2 USB Bridge */}
          <polygon points={isMega ? '214,138 230,130 242,138 226,146' : '234,138 250,130 262,138 246,146'} fill="#FFFFFF" />

          {/* USB Type-B Cable Plug Inserting */}
          <g transform="translate(52,190)">
            <path d="M -10,104 C 12,72 28,54 52,40" fill="none" stroke="#2D3134" strokeWidth="3.5" />
            <polygon points="48,26 78,10 96,20 66,36" fill="#FFFFFF" />
            <polygon points="48,26 66,36 66,54 48,44" fill="#E2E8F0" />
            <polygon points="66,36 96,20 96,38 66,54" fill="#CBD5E1" />
            <polygon points="84,14 106,3 116,9 94,20" fill="#FFFFFF" stroke="#D95D39" />
          </g>
        </g>
      </svg>
    );
  }

  if (step === 2) {
    return (
      <svg
        viewBox="0 0 480 340"
        className="w-full max-h-[265px] select-none pointer-events-none"
        role="img"
        aria-label="Arduino Mega 2560 StandardFirmata flashing diagram"
      >
        <g stroke="#2D3134" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="#FFFFFF">
          {/* Isometric Server/Browser Window */}
          <polygon points="42,56 178,12 178,142 42,188" fill="#FFFFFF" />
          <line x1="42" y1="80" x2="178" y2="36" />
          <circle cx="56" cy="64" r="2.5" fill="#2D3134" />
          <circle cx="67" cy="60" r="2.5" fill="#2D3134" />
          <circle cx="78" cy="56" r="2.5" fill="#2D3134" />
          {/* Firmware Chip inside Window */}
          <g transform="translate(88,82)">
            <polygon points="0,16 32,4 48,24 16,36" fill="#FFFFFF" stroke="#D95D39" />
            <line x1="8" y1="8" x2="4" y2="2" stroke="#D95D39" />
            <line x1="20" y1="4" x2="16" y2="-2" stroke="#D95D39" />
            <line x1="24" y1="36" x2="28" y2="42" stroke="#D95D39" />
            <line x1="36" y1="32" x2="40" y2="38" stroke="#D95D39" />
          </g>

          {/* Curved USB Cable to Mega */}
          <path d="M 110,166 C 90,260 140,295 204,254" fill="none" stroke="#2D3134" strokeWidth="3.2" />

          {/* Isometric Mega 2560 */}
          <polygon points="204,210 388,124 456,170 272,270" fill="#FFFFFF" />
          <polygon points="204,210 272,270 272,278 204,218" fill="#E2E8F0" />
          <polygon points="272,270 456,170 456,178 272,278" fill="#CBD5E1" />

          {/* USB-B & Barrel */}
          <polygon points="206,192 226,182 244,194 224,204" fill="#FFFFFF" />
          <polygon points="206,192 224,204 224,220 206,208" fill="#E2E8F0" />
          <polygon points="244,232 264,222 280,232 260,242" fill="#FFFFFF" />

          {/* ATmega2560 + Double Row Header */}
          <polygon points="310,180 340,166 368,182 338,196" fill="#FFFFFF" />
          <polygon points="384,132 438,166 426,173 372,139" fill="#F8FAFC" />

          {/* Highlighted TX/RX LEDs */}
          <rect x="262" y="196" width="10" height="6" rx="1" fill="#D95D39" stroke="#D95D39" />
          <rect x="276" y="204" width="10" height="6" rx="1" fill="#D95D39" stroke="#D95D39" />
          <line x1="264" y1="188" x2="258" y2="178" stroke="#D95D39" />
          <line x1="274" y1="186" x2="274" y2="174" stroke="#D95D39" />
          <line x1="286" y1="194" x2="294" y2="186" stroke="#D95D39" />
        </g>
      </svg>
    );
  }

  // Mega Step 3 Ready Illustration
  return (
    <svg
      viewBox="0 0 480 340"
      className="w-full max-h-[265px] select-none pointer-events-none"
      role="img"
      aria-label="Arduino Mega 2560 connected and ready"
    >
      <g stroke="#2D3134" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="#FFFFFF">
        <polygon points="82,164 316,58 408,116 174,236" />
        <polygon points="82,164 174,236 174,246 82,174" fill="#E2E8F0" />
        <polygon points="174,236 408,116 408,126 174,246" fill="#CBD5E1" />
        {/* USB-B */}
        <polygon points="88,136 116,122 138,136 110,150" />
        <polygon points="88,136 110,150 110,170 88,156" fill="#E2E8F0" />
        {/* Barrel Jack */}
        <polygon points="138,186 164,174 184,186 158,198" />
        <polygon points="138,186 158,198 158,218 138,206" fill="#E2E8F0" />
        {/* ATmega2560 */}
        <polygon points="214,126 252,108 290,130 252,148" />
        {/* Headers */}
        <polygon points="154,122 296,60 306,66 164,128" fill="#F8FAFC" />
        <polygon points="196,214 338,142 348,148 206,220" fill="#F8FAFC" />
        <polygon points="316,66 388,110 374,118 302,74" fill="#F8FAFC" />
      </g>
      {/* Prominent Emerald Green Checkmark Circle at Bottom-Right */}
      <g transform="translate(352,226)">
        <circle cx="0" cy="0" r="46" fill="#10B981" stroke="#FFFFFF" strokeWidth="6" />
        <path d="M -18,2 L -5,15 L 20,-14" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
};
