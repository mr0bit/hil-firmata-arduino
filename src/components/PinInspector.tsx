import React from 'react';
import { Activity, Lock, Pin, RotateCcw, Zap } from 'lucide-react';
import {
  BoardSpec,
  getAvailableModesForBoard,
  rawAdcToVoltsForBoard,
} from '../data/boards';
import { rawDacToVolts, voltsToRawDac } from '../data/duePins';
import { DuePinDef, PinMode, PinRuntimeState } from '../types/due';
import { Sparkline } from './Sparkline';

interface PinInspectorProps {
  spec: BoardSpec;
  pin: DuePinDef | null;
  state?: PinRuntimeState;
  isWatched: boolean;
  demoMode: boolean;
  onToggleWatchlist: (pinId: string) => void;
  onChangeMode: (pinId: string, mode: PinMode) => void;
  onChangeValue: (pinId: string, value: number) => void;
  onPulse500ms: (pinId: string) => void;
  onToggleDacSine: (pinId: string, enabled: boolean) => void;
  onResetEdgeCounter: (pinId: string) => void;
  onToggleSimInput: (pinId: string) => void;
}

const MODE_LABELS: Record<PinMode, string> = {
  UNCONFIGURED: 'Unconfigured (Hi-Z)',
  OUTPUT: 'Digital Output',
  PWM: 'PWM Output',
  DAC: 'DAC Output',
  INPUT: 'Digital Input',
  INPUT_PULLUP: 'Input Pull-Up',
  ANALOG: 'Analog Input',
};

export const PinInspector: React.FC<PinInspectorProps> = ({
  spec,
  pin,
  state,
  isWatched,
  demoMode,
  onToggleWatchlist,
  onChangeMode,
  onChangeValue,
  onPulse500ms,
  onToggleDacSine,
  onResetEdgeCounter,
  onToggleSimInput,
}) => {
  if (!pin) {
    return (
      <section className="w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-4 text-center">
        <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <Activity className="w-4 h-4" />
        </div>
        <p className="text-xs font-medium text-slate-600">
          Click any pin on the {spec.name} to inspect or control
        </p>
      </section>
    );
  }

  if (pin.isPower || pin.firmataPin === null) {
    return (
      <section className="w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-white font-mono font-bold text-sm">
              {pin.label}
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{pin.displayName}</h2>
              <p className="text-[11px] font-mono text-slate-500">{pin.altRole}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <Lock className="w-3 h-3" />
            FIXED RAIL
          </span>
        </div>
        <div className="mt-3 rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
          <p className="font-mono font-semibold text-slate-800">{pin.powerNote}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            Non-controllable power or reference header pin.
          </p>
        </div>
      </section>
    );
  }

  const availableModes = getAvailableModesForBoard(pin);
  const mode = state?.mode ?? 'UNCONFIGURED';
  const val = state?.value ?? 0;

  return (
    <section className="w-80 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
      {/* Inspector Header */}
      <div className="p-3.5 border-b border-slate-100">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#005C7A] text-white font-mono font-bold text-sm shrink-0">
              {pin.displayName.split(' ')[0]}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {pin.altRole || `Firmata Pin ${pin.firmataPin}`}
              </div>
              <div className="flex flex-wrap gap-1 mt-1">
                {pin.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 border border-slate-200"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleWatchlist(pin.id)}
            title={isWatched ? 'Unpin from Watchlist' : 'Pin to Watchlist'}
            className={`h-8 w-8 rounded-lg inline-flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
              isWatched
                ? 'bg-sky-50 border-sky-300 text-sky-700'
                : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Pin className={`w-4 h-4 ${isWatched ? 'fill-sky-500' : ''}`} />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="mt-3">
          <label className="block text-[11px] font-mono font-semibold uppercase tracking-wide text-slate-500 mb-1">
            Pin Mode
          </label>
          <select
            value={mode}
            onChange={(e) => onChangeMode(pin.id, e.target.value as PinMode)}
            className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          >
            {availableModes.map((m) => (
              <option key={m} value={m}>
                {MODE_LABELS[m]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dynamic Control Body */}
      <div className="p-3.5 bg-slate-50/60">
        {mode === 'UNCONFIGURED' && (
          <p className="text-xs text-slate-500">
            Pin is high-impedance (Hi-Z). Select a mode above to drive or monitor this pin.
          </p>
        )}

        {/* 1. Digital Output Mode */}
        {mode === 'OUTPUT' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-200/70">
              <button
                type="button"
                onClick={() => onChangeValue(pin.id, 0)}
                className={`py-2 rounded-md text-xs font-mono font-bold transition-all cursor-pointer ${
                  val === 0
                    ? 'bg-slate-800 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                LOW (0.0V)
              </button>
              <button
                type="button"
                onClick={() => onChangeValue(pin.id, 1)}
                className={`py-2 rounded-md text-xs font-mono font-bold transition-all cursor-pointer ${
                  val === 1
                    ? 'bg-[#10B981] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                HIGH ({spec.logicVoltage.toFixed(1)}V)
              </button>
            </div>

            <button
              type="button"
              onClick={() => onPulse500ms(pin.id)}
              className="w-full h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Pulse 500ms</span>
            </button>
          </div>
        )}

        {/* 2. PWM Output Mode (8-bit: 0-255) */}
        {mode === 'PWM' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={255}
                value={val}
                onChange={(e) => onChangeValue(pin.id, Number(e.target.value))}
                className="flex-1 accent-[#10B981] cursor-pointer"
              />
              <input
                type="number"
                min={0}
                max={255}
                value={val}
                onChange={(e) => onChangeValue(pin.id, Number(e.target.value))}
                className="w-16 h-7 px-2 rounded border border-slate-200 bg-white text-xs font-mono text-right tabular-nums"
              />
            </div>

            <div className="grid grid-cols-5 gap-1">
              {[0, 25, 50, 75, 100].map((pct) => {
                const target = Math.round((pct / 100) * 255);
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => onChangeValue(pin.id, target)}
                    className={`py-1 rounded text-[11px] font-mono font-medium border transition-colors cursor-pointer ${
                      Math.abs(val - target) <= 1
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono tabular-nums">
              <span className="text-slate-500">
                Duty: <strong className="text-slate-900">{((val / 255) * 100).toFixed(1)}%</strong>
              </span>
              <span className="text-slate-500">
                Est:{' '}
                <strong className="text-emerald-700">
                  {((val / 255) * spec.logicVoltage).toFixed(2)}V
                </strong>
              </span>
            </div>
          </div>
        )}

        {/* 3. DAC Output Mode (12-bit: 0-4095, Due DAC0/DAC1) */}
        {mode === 'DAC' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={4095}
                value={val}
                disabled={Boolean(state?.dacSineEnabled)}
                onChange={(e) => onChangeValue(pin.id, Number(e.target.value))}
                className="flex-1 accent-amber-500 cursor-pointer disabled:opacity-50"
              />
              <span className="w-14 text-right text-xs font-mono font-semibold text-slate-800 tabular-nums">
                {val}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-mono text-slate-600">Target V:</label>
              <input
                type="number"
                step={0.05}
                min={0.55}
                max={2.75}
                disabled={Boolean(state?.dacSineEnabled)}
                value={Number(rawDacToVolts(val).toFixed(2))}
                onChange={(e) => onChangeValue(pin.id, voltsToRawDac(Number(e.target.value)))}
                className="w-24 h-7 px-2 rounded border border-slate-200 bg-white text-xs font-mono text-right tabular-nums disabled:opacity-50"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-200/70">
              <button
                type="button"
                onClick={() => onToggleDacSine(pin.id, false)}
                className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  !state?.dacSineEnabled
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                DC Level
              </button>
              <button
                type="button"
                onClick={() => onToggleDacSine(pin.id, true)}
                className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  state?.dacSineEnabled
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sine Test
              </button>
            </div>

            <p className="text-[10px] font-mono text-slate-500">
              True Due DAC span: 0.55V (1/6 VCC) – 2.75V (5/6 VCC).
            </p>
          </div>
        )}

        {/* 4. Digital Input / Input Pull-Up Mode */}
        {(mode === 'INPUT' || mode === 'INPUT_PULLUP') && (
          <div className="space-y-3">
            <div
              className={`w-full py-2.5 rounded-lg border text-center font-mono font-bold text-sm transition-colors ${
                val
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                  : 'bg-slate-100 border-slate-300 text-slate-600'
              }`}
            >
              {val ? 'HIGH (1)' : 'LOW (0)'}
            </div>

            <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white border border-slate-200">
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400">Edge Transitions</div>
                <div className="text-sm font-mono font-bold text-slate-800 tabular-nums">
                  {state?.edgeCount ?? 0}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onResetEdgeCounter(pin.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Counter</span>
              </button>
            </div>

            {demoMode && (
              <button
                type="button"
                onClick={() => onToggleSimInput(pin.id)}
                className="w-full py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-semibold text-sky-800 cursor-pointer"
              >
                Simulate Input Toggle
              </button>
            )}
          </div>
        )}

        {/* 5. Analog Input Mode (10-bit on Uno/Mega, 12-bit on Due) */}
        {mode === 'ANALOG' && (
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between">
              <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums">
                {rawAdcToVoltsForBoard(val, spec).toFixed(2)}{' '}
                <span className="text-sm text-slate-500">V</span>
              </div>
              <div className="text-xs font-mono text-slate-500 tabular-nums">
                {val} / {spec.maxAdc}
              </div>
            </div>

            <div className="rounded-lg bg-white border border-slate-200 p-2">
              <Sparkline
                values={state?.history ?? []}
                maxVal={spec.maxAdc}
                vRef={spec.logicVoltage}
                stroke="#F59E0B"
              />
            </div>

            {(() => {
              const hist = state?.history ?? [];
              const minV = rawAdcToVoltsForBoard(state?.minRaw ?? val, spec).toFixed(2);
              const maxV = rawAdcToVoltsForBoard(state?.maxRaw ?? val, spec).toFixed(2);
              const avgRaw =
                hist.length > 0
                  ? hist.reduce((sum, n) => sum + n, 0) / hist.length
                  : val;
              const avgV = rawAdcToVoltsForBoard(avgRaw, spec).toFixed(2);
              return (
                <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[11px] tabular-nums">
                  <div className="rounded bg-white border border-slate-200 py-1">
                    <div className="text-[9px] text-slate-400">MIN</div>
                    <div className="font-semibold text-slate-700">{minV}V</div>
                  </div>
                  <div className="rounded bg-white border border-slate-200 py-1">
                    <div className="text-[9px] text-slate-400">AVG</div>
                    <div className="font-semibold text-slate-700">{avgV}V</div>
                  </div>
                  <div className="rounded bg-white border border-slate-200 py-1">
                    <div className="text-[9px] text-slate-400">MAX</div>
                    <div className="font-semibold text-slate-700">{maxV}V</div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </section>
  );
};
