import React from 'react';
import { Pin, X } from 'lucide-react';
import { BoardSpec, rawAdcToVoltsForBoard } from '../data/boards';
import { formatModeShort, rawDacToVolts } from '../data/duePins';
import { PinRuntimeState } from '../types/due';
import { Sparkline } from './Sparkline';

interface WatchlistPanelProps {
  spec: BoardSpec;
  watchlist: string[];
  pinStates: Record<string, PinRuntimeState>;
  selectedPinId: string | null;
  onSelectPin: (pinId: string) => void;
  onRemovePin: (pinId: string) => void;
  onClearAll: () => void;
  onChangeValue: (pinId: string, value: number) => void;
}

export const WatchlistPanel: React.FC<WatchlistPanelProps> = ({
  spec,
  watchlist,
  pinStates,
  selectedPinId,
  onSelectPin,
  onRemovePin,
  onClearAll,
  onChangeValue,
}) => {
  return (
    <section className="w-80 bg-white border border-slate-200 rounded-xl shadow-lg flex flex-col max-h-[300px] overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Pin className="w-3.5 h-3.5 text-[#005C7A]" />
          <h3 className="text-xs font-semibold text-slate-800">
            Active Pin Watchlist ({watchlist.length})
          </h3>
        </div>
        {watchlist.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-[11px] font-medium text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {watchlist.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">
            Pin a GPIO, PWM, or Analog channel from the Inspector to monitor it here.
          </p>
        ) : (
          watchlist.map((pinId) => {
            const pin = spec.pinById.get(pinId);
            const st = pinStates[pinId];
            if (!pin || !st) return null;
            const isSelected = selectedPinId === pinId;

            return (
              <div
                key={pinId}
                onClick={() => onSelectPin(pinId)}
                className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-sky-400 bg-sky-50/40'
                    : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[11px] font-bold">
                      {pin.displayName.split(' ')[0]}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {pin.displayName.split(' ')[0]} · {formatModeShort(st.mode)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {st.mode === 'OUTPUT' && (
                      <button
                        type="button"
                        onClick={() => onChangeValue(pinId, st.value ? 0 : 1)}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold cursor-pointer ${
                          st.value
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {st.value ? 'HIGH' : 'LOW'}
                      </button>
                    )}

                    {st.mode === 'PWM' && (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="range"
                          min={0}
                          max={255}
                          value={st.value}
                          onChange={(e) => onChangeValue(pinId, Number(e.target.value))}
                          className="w-16 accent-[#10B981] cursor-pointer"
                        />
                        <span className="w-7 text-right font-mono text-[11px] text-slate-700 tabular-nums">
                          {st.value}
                        </span>
                      </div>
                    )}

                    {st.mode === 'DAC' && (
                      <span className="font-mono text-[11px] font-semibold text-amber-700 tabular-nums">
                        {rawDacToVolts(st.value).toFixed(2)}V
                      </span>
                    )}

                    {(st.mode === 'INPUT' || st.mode === 'INPUT_PULLUP') && (
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                          st.value
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {st.value ? 'HIGH' : 'LOW'}
                      </span>
                    )}

                    {st.mode === 'ANALOG' && (
                      <div className="flex items-center gap-1.5">
                        <div className="w-14">
                          <Sparkline
                            values={st.history}
                            maxVal={spec.maxAdc}
                            vRef={spec.logicVoltage}
                            width={56}
                            height={20}
                            showAxes={false}
                            stroke="#F59E0B"
                          />
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-amber-700 tabular-nums">
                          {rawAdcToVoltsForBoard(st.value, spec).toFixed(2)}V
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onRemovePin(pinId)}
                      aria-label={`Remove ${pin.displayName} from watchlist`}
                      className="text-slate-400 hover:text-red-600 p-0.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
