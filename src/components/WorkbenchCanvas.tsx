import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { BoardSpec } from '../data/boards';
import { DuePinDef, OverlayOptions, PinRuntimeState } from '../types/due';
import { ArduinoBoard } from './ArduinoBoard';
import { PinTooltip } from './PinTooltip';

interface WorkbenchCanvasProps {
  spec: BoardSpec;
  pinStates: Record<string, PinRuntimeState>;
  selectedPinId: string | null;
  watchlist: string[];
  isBoardPowered: boolean;
  txActive: boolean;
  rxActive: boolean;
  resetPressed: boolean;
  onSelectPin: (pin: DuePinDef) => void;
  onResetClick: () => void;
  consoleExpanded: boolean;
  children?: React.ReactNode;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;

export const WorkbenchCanvas: React.FC<WorkbenchCanvasProps> = ({
  spec,
  pinStates,
  selectedPinId,
  watchlist,
  isBoardPowered,
  txActive,
  rxActive,
  resetPressed,
  onSelectPin,
  onResetClick,
  consoleExpanded,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(0.88);
  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const [hoveredPin, setHoveredPin] = useState<DuePinDef | null>(null);
  const [overlays, setOverlays] = useState<OverlayOptions>({
    showPinNumbers: true,
    showAltFunctions: false,
    showVoltageBadges: true,
  });

  const fitToCenter = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const reservedRight = rect.width >= 1024 ? 344 : 24;
    const reservedBottom = consoleExpanded ? 176 : 52;
    const availW = Math.max(300, rect.width - reservedRight - 48);
    const availH = Math.max(240, rect.height - reservedBottom - 64);

    const scale = Math.max(
      MIN_ZOOM,
      Math.min(1.15, Math.min(availW / spec.viewBoxWidth, availH / spec.viewBoxHeight))
    );
    const centerX = (rect.width - reservedRight) / 2;
    const centerY = (rect.height - reservedBottom) / 2;
    setZoom(Number(scale.toFixed(2)));
    setPan({
      x: Math.round(centerX - (spec.viewBoxWidth * scale) / 2),
      y: Math.round(centerY - (spec.viewBoxHeight * scale) / 2),
    });
  }, [consoleExpanded, spec.viewBoxHeight, spec.viewBoxWidth]);

  useEffect(() => {
    fitToCenter();
  }, [fitToCenter, spec.id]);

  useEffect(() => {
    setHoveredPin(null);
  }, [spec.id]);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom * factor).toFixed(3))));
      if (nextZoom === zoom) return;

      const bx = (cx - pan.x) / zoom;
      const by = (cy - pan.y) / zoom;
      setZoom(nextZoom);
      setPan({
        x: cx - bx * nextZoom,
        y: cy - by * nextZoom,
      });
    },
    [pan.x, pan.y, zoom]
  );

  const zoomAroundCenter = useCallback(
    (delta: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const reservedRight = rect.width >= 1024 ? 344 : 0;
      const cx = (rect.width - reservedRight) / 2;
      const cy = rect.height / 2;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom + delta).toFixed(2))));
      const bx = (cx - pan.x) / zoom;
      const by = (cy - pan.y) / zoom;
      setZoom(nextZoom);
      setPan({
        x: cx - bx * nextZoom,
        y: cy - by * nextZoom,
      });
    },
    [pan.x, pan.y, zoom]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const tooltipCoords = (() => {
    if (!hoveredPin || !containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: rect.left + pan.x + hoveredPin.x * zoom,
      y: rect.top + pan.y + hoveredPin.y * zoom,
    };
  })();

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{
        backgroundPosition: `${pan.x}px ${pan.y}px`,
        backgroundSize: `${16 * zoom}px ${16 * zoom}px`,
      }}
      className={`relative w-full flex-1 overflow-hidden workbench-grid ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Top-Left Floating Canvas Overlay Toggles */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-white/90 backdrop-blur border border-slate-200 shadow-sm select-none"
      >
        {(
          [
            { key: 'showPinNumbers', label: 'Pin Numbers' },
            { key: 'showAltFunctions', label: 'Alternate Functions (PWM/SDA/SCL)' },
            { key: 'showVoltageBadges', label: 'Live Voltage Badges' },
          ] as const
        ).map((item) => {
          const active = overlays[item.key];
          return (
            <label
              key={item.key}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <button
                type="button"
                role="switch"
                aria-checked={active}
                onClick={() =>
                  setOverlays((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                }
                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors cursor-pointer ${
                  active ? 'bg-[#005C7A]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
                    active ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
              <span>{item.label}</span>
            </label>
          );
        })}
      </div>

      {/* Pan & Zoom Board Layer */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
        className="absolute top-0 left-0 will-change-transform"
      >
        <ArduinoBoard
          spec={spec}
          pinStates={pinStates}
          selectedPinId={selectedPinId}
          hoveredPinId={hoveredPin?.id ?? null}
          watchlist={watchlist}
          overlays={overlays}
          isBoardPowered={isBoardPowered}
          txActive={txActive}
          rxActive={rxActive}
          resetPressed={resetPressed}
          onSelectPin={onSelectPin}
          onHoverPin={setHoveredPin}
          onResetClick={onResetClick}
        />
      </div>

      {/* Zero-delay Hover Quick-Peek Tooltip */}
      {hoveredPin && tooltipCoords && (
        <PinTooltip
          pin={hoveredPin}
          spec={spec}
          state={pinStates[hoveredPin.id]}
          screenX={tooltipCoords.x}
          screenY={tooltipCoords.y}
        />
      )}

      {/* Bottom-Left Floating Viewport Controls Pill */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        style={{ bottom: consoleExpanded ? '11rem' : '3rem' }}
        className="absolute left-3 z-20 inline-flex items-center bg-white/90 backdrop-blur border border-slate-200 shadow-sm rounded-lg overflow-hidden select-none transition-all duration-150"
      >
        <button
          type="button"
          onClick={() => zoomAroundCenter(-0.15)}
          title="Zoom Out"
          className="h-8 w-8 inline-flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="px-2.5 text-xs font-mono font-semibold text-slate-700 tabular-nums border-x border-slate-200">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => zoomAroundCenter(0.15)}
          title="Zoom In"
          className="h-8 w-8 inline-flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToCenter}
          title="Fit to Center"
          className="h-8 w-8 inline-flex items-center justify-center text-slate-700 hover:bg-slate-100 border-l border-slate-200 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div onPointerDown={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
};
