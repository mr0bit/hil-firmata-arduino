import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Terminal, Trash2 } from 'lucide-react';
import { ConsoleEntry } from '../types/due';

interface SerialConsoleProps {
  logs: ConsoleEntry[];
  expanded: boolean;
  onToggleExpand: () => void;
  onClear: () => void;
}

type LogFilter = 'ALL' | 'TX' | 'RX' | 'ERR';

export const SerialConsole: React.FC<SerialConsoleProps> = ({
  logs,
  expanded,
  onToggleExpand,
  onClear,
}) => {
  const [filter, setFilter] = useState<LogFilter>('ALL');
  const [autoScroll, setAutoScroll] = useState(true);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const filteredLogs = logs.filter((entry) => {
    if (filter === 'ALL') return true;
    return entry.direction === filter;
  });

  useEffect(() => {
    if (expanded && autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [expanded, autoScroll, filteredLogs.length]);

  const badgeStyle = (dir: ConsoleEntry['direction']) => {
    switch (dir) {
      case 'TX':
        return 'text-emerald-400';
      case 'RX':
        return 'text-sky-400';
      case 'ERR':
        return 'text-red-400';
      case 'SYS':
      default:
        return 'text-amber-300';
    }
  };

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-30 bg-[#0F172A] text-slate-100 border-t border-slate-700 transition-all duration-150 ${
        expanded ? 'h-40' : 'h-9'
      }`}
    >
      {/* Header Bar */}
      <div className="h-9 px-4 flex items-center justify-between border-b border-slate-800 select-none">
        <button
          type="button"
          onClick={onToggleExpand}
          className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-slate-200 hover:text-white cursor-pointer"
        >
          <Terminal className="w-3.5 h-3.5 text-sky-400" />
          <span>Firmata & Serial Console</span>
          <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 text-[10px] tabular-nums">
            {logs.length}
          </span>
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          )}
        </button>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1">
            {(
              [
                { key: 'ALL', label: 'All' },
                { key: 'TX', label: 'TX' },
                { key: 'RX', label: 'RX' },
                { key: 'ERR', label: 'Errors' },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                  filter === f.key
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-300 cursor-pointer ml-2">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              className="accent-sky-500"
            />
            <span>Auto-scroll</span>
          </label>

          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear Log</span>
          </button>
        </div>
      </div>

      {/* Console Log Stream */}
      {expanded && (
        <div
          ref={scrollRef}
          className="h-[calc(100%-2.25rem)] overflow-y-auto px-4 py-2 font-mono text-[12px] leading-relaxed space-y-0.5"
        >
          {filteredLogs.length === 0 ? (
            <div className="text-slate-500">No log entries matching filter.</div>
          ) : (
            filteredLogs.map((entry) => (
              <div key={entry.id} className="flex items-baseline gap-2">
                <span className="text-slate-500 shrink-0 tabular-nums">[{entry.timestamp}]</span>
                <span className={`font-semibold shrink-0 ${badgeStyle(entry.direction)}`}>
                  [{entry.direction}]
                </span>
                <span className="text-slate-200 break-all">{entry.message}</span>
                {entry.hex && (
                  <span className="text-slate-500 text-[11px] shrink-0">({entry.hex})</span>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
