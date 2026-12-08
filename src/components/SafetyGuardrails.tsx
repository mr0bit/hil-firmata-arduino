import React from 'react';
import { AlertCircle, RefreshCw, Unplug, X } from 'lucide-react';
import { ConnectionStatus } from '../types/due';

interface SafetyGuardrailsProps {
  serialSupported: boolean;
  connectionStatus: ConnectionStatus;
  demoMode: boolean;
  onEnableDemo: () => void;
  onReconnect: () => void;
  onDismissDisconnect: () => void;
}

export const SafetyGuardrails: React.FC<SafetyGuardrailsProps> = ({
  serialSupported,
  connectionStatus,
  demoMode,
  onEnableDemo,
  onReconnect,
  onDismissDisconnect,
}) => {
  return (
    <>
      {!serialSupported && !demoMode && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Web Serial API is unavailable</strong> in this browser. Use{' '}
              <strong>Chrome, Microsoft Edge, or Opera</strong> over HTTPS / localhost for live USB
              control—or explore everything right now in Demo Mode.
            </span>
          </div>
          {!demoMode && (
            <button
              type="button"
              onClick={onEnableDemo}
              className="shrink-0 px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              Enable Demo Mode
            </button>
          )}
        </div>
      )}

      {connectionStatus === 'disconnected_unexpected' && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white shadow-xl border border-red-500/40">
          <Unplug className="w-4 h-4 text-red-400 shrink-0" />
          <div className="text-xs">
            <span className="font-semibold text-red-200">Device Disconnected</span>
            <span className="text-slate-300 ml-1.5">
              Polling paused; your watchlist and pin layout are preserved.
            </span>
          </div>
          <button
            type="button"
            onClick={onReconnect}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#005C7A] hover:bg-[#0284c7] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reconnect</span>
          </button>
          <button
            type="button"
            onClick={onDismissDisconnect}
            aria-label="Dismiss disconnect notice"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
};
