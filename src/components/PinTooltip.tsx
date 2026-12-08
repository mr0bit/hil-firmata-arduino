import React from 'react';
import { BoardSpec, estimatePinVoltageForBoard } from '../data/boards';
import { DuePinDef, PinRuntimeState } from '../types/due';

interface PinTooltipProps {
  pin: DuePinDef;
  spec: BoardSpec;
  state?: PinRuntimeState;
  screenX: number;
  screenY: number;
}

export const PinTooltip: React.FC<PinTooltipProps> = ({
  pin,
  spec,
  state,
  screenX,
  screenY,
}) => {
  const statusLine = (() => {
    if (pin.isPower) {
      return pin.powerNote || 'Power / Reference Rail';
    }
    if (!state || state.mode === 'UNCONFIGURED') {
      return 'MODE: Hi-Z (Unconfigured)';
    }
    const volts = estimatePinVoltageForBoard(state.mode, state.value, spec);
    if (state.mode === 'OUTPUT' || state.mode === 'INPUT' || state.mode === 'INPUT_PULLUP') {
      return `MODE: ${state.mode} | VAL: ${state.value ? 'HIGH' : 'LOW'} (${volts})`;
    }
    return `MODE: ${state.mode} | VAL: ${state.value} (${volts})`;
  })();

  return (
    <div
      className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg bg-[#0F172A] text-white px-2.5 py-2 shadow-xl border border-slate-700 font-mono text-[12px] leading-snug whitespace-nowrap"
      style={{ left: screenX, top: screenY - 8 }}
    >
      <div className="font-semibold text-white">
        {pin.displayName}
        {pin.altRole ? (
          <span className="text-sky-300 font-normal"> · {pin.altRole}</span>
        ) : null}
      </div>
      <div className="text-slate-200 mt-0.5">{statusLine}</div>
      <div className="text-[#94A3B8] text-[11px] mt-0.5">
        {pin.isPower ? 'Click to inspect rail details' : 'Click to configure'}
      </div>
    </div>
  );
};
