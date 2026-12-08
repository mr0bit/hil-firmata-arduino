import React, { useState } from 'react';
import { AlertTriangle, Cpu, HelpCircle, Plug, RotateCcw, Unplug } from 'lucide-react';
import { BOARD_LIST, BoardSpec } from '../data/boards';
import { BoardId, ConnectionStatus } from '../types/due';

interface TopBarProps {
  boardSpec: BoardSpec;
  autoDetectedBoardId: BoardId | null;
  onSelectBoard: (boardId: BoardId) => void;
  connectionStatus: ConnectionStatus;
  portLabel: string;
  firmwareLabel: string;
  baudRate: number;
  onBaudRateChange: (baud: number) => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onOpenSetupGuide: () => void;
  demoMode: boolean;
  onToggleDemo: (enabled: boolean) => void;
  onResetBoard: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  boardSpec,
  autoDetectedBoardId,
  onSelectBoard,
  connectionStatus,
  portLabel,
  firmwareLabel,
  baudRate,
  onBaudRateChange,
  onConnect,
  onDisconnect,
  onOpenSetupGuide,
  demoMode,
  onToggleDemo,
  onResetBoard,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const isBusyOrConnected =
    connectionStatus === 'connected' || connectionStatus === 'handshaking';

  const statusConfig = (() => {
    switch (connectionStatus) {
      case 'handshaking':
        return {
          dotClass: 'bg-[#F59E0B] animate-pulse',
          text: 'Querying Firmata...',
        };
      case 'connected':
        return {
          dotClass: 'bg-[#10B981]',
          text: `Online · ${firmwareLabel.split(' ')[0] || 'StandardFirmata'}`,
        };
      case 'disconnected_unexpected':
        return {
          dotClass: 'bg-red-500',
          text: 'Device Disconnected',
        };
      case 'offline':
      default:
        return {
          dotClass: 'bg-[#94A3B8]',
          text: 'Offline',
        };
    }
  })();

  const isAutoMatched = autoDetectedBoardId === boardSpec.id;

  return (
    <header className="sticky top-0 z-30 h-14 w-full bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-2.5 select-none">
      {/* Left Group: Brand, Board Selector & Logic Level */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#005C7A] text-white shadow-xs shrink-0">
            <Cpu className="w-4 h-4" />
          </span>
          <span className="font-mono font-bold text-sm tracking-tight text-[#0F172A]">
            DUE//TWIN
          </span>
        </div>

        <select
          aria-label="Target Arduino Board"
          value={boardSpec.id}
          onChange={(e) => onSelectBoard(e.target.value as BoardId)}
          disabled={isBusyOrConnected}
          className="h-8 px-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
        >
          {BOARD_LIST.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        {isAutoMatched && (
          <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            AUTO
          </span>
        )}

        <span
          className={`hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${
            boardSpec.logicVoltage === 3.3
              ? 'bg-amber-50 text-amber-800 border-amber-200'
              : 'bg-sky-50 text-sky-800 border-sky-200'
          }`}
          title={
            boardSpec.logicVoltage === 3.3
              ? 'Arduino Due I/O pins are strictly 3.3V tolerant.'
              : `${boardSpec.name} I/O pins operate at 5.0V TTL logic.`
          }
        >
          {boardSpec.logicVoltage === 3.3 && (
            <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
          )}
          {boardSpec.logicBadge}
        </span>
      </div>

      {/* Center Group: Connection Controls */}
      <div className="flex items-center gap-2">
        {!isBusyOrConnected ? (
          <button
            type="button"
            onClick={onConnect}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#005C7A] hover:bg-[#004a63] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plug className="w-3.5 h-3.5" />
            <span>Connect {boardSpec.shortName}</span>
          </button>
        ) : (
          <div className="inline-flex items-center h-8 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden shadow-xs">
            <span className="px-2.5 text-xs font-mono font-semibold text-slate-800 flex items-center gap-1.5">
              <Plug className="w-3.5 h-3.5 text-[#005C7A]" />
              {portLabel || 'USB Serial'}
            </span>
            <button
              type="button"
              onClick={onDisconnect}
              className="h-full px-2.5 bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 border-l border-slate-200 text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Unplug className="w-3 h-3" />
              <span>Disconnect</span>
            </button>
          </div>
        )}

        <select
          aria-label="Baud Rate"
          value={baudRate}
          onChange={(e) => onBaudRateChange(Number(e.target.value))}
          disabled={isBusyOrConnected}
          className="hidden sm:block h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-mono text-slate-700 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
        >
          <option value={57600}>57600 baud</option>
          <option value={115200}>115200 baud</option>
        </select>

        <div className="hidden md:inline-flex items-center gap-2 h-8 px-2.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 whitespace-nowrap">
          <span className={`w-2 h-2 rounded-full ${statusConfig.dotClass}`} />
          <span>{statusConfig.text}</span>
        </div>

        <button
          type="button"
          onClick={onOpenSetupGuide}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#D95D39]" />
          <span className="hidden sm:inline">Setup Guide</span>
        </button>
      </div>

      {/* Right Group: Utilities & Simulation */}
      <div className="flex items-center gap-2.5">
        <label className="inline-flex items-center gap-2 cursor-pointer whitespace-nowrap">
          <span className="text-xs font-medium text-slate-600">Demo Mode</span>
          <button
            type="button"
            role="switch"
            aria-checked={demoMode}
            onClick={() => onToggleDemo(!demoMode)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              demoMode
                ? 'bg-[#005C7A] border-[#005C7A]'
                : 'bg-slate-200 border-slate-300'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                demoMode ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </button>
        </label>

        <div className="relative">
          <button
            type="button"
            onClick={() => setConfirmReset((v) => !v)}
            title="Send Firmata System Reset (0xFF)"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {confirmReset && (
            <div className="absolute right-0 top-10 z-40 w-56 rounded-lg bg-[#0F172A] text-white p-2.5 shadow-xl border border-slate-700">
              <p className="text-[11px] font-mono text-slate-200 mb-2">
                Send Firmata System Reset (0xFF)? All pin states will reset to Hi-Z.
              </p>
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1 rounded text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetBoard();
                  }}
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                >
                  Reset 0xFF
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
