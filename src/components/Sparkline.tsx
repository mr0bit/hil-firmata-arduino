import React from 'react';

interface SparklineProps {
  values: number[];
  maxVal?: number;
  vRef?: number;
  width?: number;
  height?: number;
  stroke?: string;
  showAxes?: boolean;
}

export const Sparkline: React.FC<SparklineProps> = ({
  values,
  maxVal = 4095,
  vRef = 3.3,
  width = 264,
  height = 76,
  stroke = '#F59E0B',
  showAxes = true,
}) => {
  const padLeft = showAxes ? 28 : 2;
  const padRight = 4;
  const padTop = 6;
  const padBottom = 6;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const points = (() => {
    if (values.length === 0) return '';
    if (values.length === 1) {
      const y = padTop + innerH - (values[0] / maxVal) * innerH;
      return `${padLeft},${y.toFixed(1)} ${padLeft + innerW},${y.toFixed(1)}`;
    }
    return values
      .map((v, idx) => {
        const x = padLeft + (idx / Math.max(1, values.length - 1)) * innerW;
        const clamped = Math.max(0, Math.min(maxVal, v));
        const y = padTop + innerH - (clamped / maxVal) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  })();

  const areaPoints = points
    ? `${padLeft},${padTop + innerH} ${points} ${padLeft + innerW},${padTop + innerH}`
    : '';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto overflow-visible"
      role="img"
      aria-label="Live signal sparkline"
    >
      {showAxes && (
        <g fontFamily="JetBrains Mono, monospace" fontSize="8.5" fill="#94A3B8">
          <line x1={padLeft} y1={padTop} x2={padLeft + innerW} y2={padTop} stroke="#E2E8F0" strokeDasharray="2 2" />
          <line x1={padLeft} y1={padTop + innerH / 2} x2={padLeft + innerW} y2={padTop + innerH / 2} stroke="#E2E8F0" strokeDasharray="2 2" />
          <line x1={padLeft} y1={padTop + innerH} x2={padLeft + innerW} y2={padTop + innerH} stroke="#CBD5E1" />
          <text x={padLeft - 4} y={padTop + 3} textAnchor="end">{vRef.toFixed(1)}V</text>
          <text x={padLeft - 4} y={padTop + innerH / 2 + 3} textAnchor="end">{(vRef / 2).toFixed(2)}</text>
          <text x={padLeft - 4} y={padTop + innerH + 3} textAnchor="end">0V</text>
        </g>
      )}
      {areaPoints && (
        <polygon points={areaPoints} fill={stroke} fillOpacity="0.12" />
      )}
      {points && (
        <polyline
          fill="none"
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />
      )}
    </svg>
  );
};
