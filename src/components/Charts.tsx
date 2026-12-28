import { useId, useMemo, useState } from 'react';

export interface ChartPoint {
  label: string;
  value: number;
  blocked?: number;
}

const niceMax = (value: number) => {
  if (value <= 0) return 100;
  const exponent = Math.floor(Math.log10(value));
  const base = 10 ** exponent;
  const fraction = value / base;
  const niceFraction = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return niceFraction * base;
};

const shortNumber = (value: number) => {
  if (value >= 10000) return `${Number((value / 10000).toFixed(1))}万`;
  if (value >= 1000) return `${Number((value / 1000).toFixed(1))}k`;
  return String(value);
};

const smoothLine = (points: Array<[number, number]>) => {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;
  let path = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i += 1) {
    const [prevX, prevY] = points[i - 1];
    const [x, y] = points[i];
    const control = (x - prevX) * 0.42;
    path += ` C ${prevX + control} ${prevY}, ${x - control} ${y}, ${x} ${y}`;
  }
  return path;
};

export function AreaChart({
  data,
  height = 244,
  color = '#00a693',
  ariaLabel = '调用量趋势图',
}: {
  data: ChartPoint[];
  height?: number;
  color?: string;
  ariaLabel?: string;
}) {
  const rawId = useId();
  const gradientId = `area-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 780;
  const padding = { top: 20, right: 14, bottom: 34, left: 52 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxValue = useMemo(() => {
    const peak = Math.max(...data.map((point) => point.value), 1);
    return Math.ceil(niceMax(peak * 1.1) / 4) * 4;
  }, [data]);
  const stepX = data.length > 1 ? chartWidth / (data.length - 1) : 0;
  const points: Array<[number, number]> = data.map((point, index) => [
    padding.left + (data.length > 1 ? index * stepX : chartWidth / 2),
    padding.top + chartHeight - (point.value / maxValue) * chartHeight,
  ]);
  const line = smoothLine(points);
  const baseline = padding.top + chartHeight;
  const area = `${line} L ${points[points.length - 1]?.[0] ?? padding.left} ${baseline} L ${points[0]?.[0] ?? padding.left} ${baseline} Z`;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxValue * ratio));
  const labelStride = data.length > 14 ? 5 : data.length > 8 ? 2 : 1;
  const hoveredPoint = hovered !== null ? points[hovered] : null;
  const hoveredData = hovered !== null ? data[hovered] : null;
  const tooltipWidth = 132;
  const tooltipHeight = hoveredData?.blocked !== undefined ? 56 : 44;
  const tooltipX = hoveredPoint
    ? hoveredPoint[0] > width - 170
      ? hoveredPoint[0] - tooltipWidth - 12
      : hoveredPoint[0] + 12
    : 0;
  const tooltipY = hoveredPoint ? Math.max(8, hoveredPoint[1] - 48) : 0;

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="area-chart"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.24" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {yTicks.map((tick) => {
          const y = padding.top + chartHeight - (tick / maxValue) * chartHeight;
          return (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="#dcebe6"
                strokeWidth="1"
                strokeDasharray={tick === 0 ? '0' : '3 5'}
              />
              <text x={padding.left - 10} y={y + 4} textAnchor="end" className="chart-axis-text">
                {shortNumber(tick)}
              </text>
            </g>
          );
        })}
        {data.map((point, index) => {
          if (index % labelStride !== 0 && index !== data.length - 1) return null;
          return (
            <text
              key={`${point.label}-${index}`}
              x={points[index][0]}
              y={height - 10}
              textAnchor="middle"
              className="chart-axis-text"
            >
              {point.label}
            </text>
          );
        })}
        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        {hoveredPoint && (
          <g>
            <line
              x1={hoveredPoint[0]}
              x2={hoveredPoint[0]}
              y1={padding.top}
              y2={baseline}
              stroke={color}
              strokeOpacity="0.25"
              strokeDasharray="4 4"
            />
            <circle cx={hoveredPoint[0]} cy={hoveredPoint[1]} r="5.5" fill="#ffffff" stroke={color} strokeWidth="2.5" />
          </g>
        )}
        {data.map((point, index) => (
          <rect
            key={`hit-${point.label}-${index}`}
            x={points[index][0] - Math.max(stepX / 2, 12)}
            y={padding.top}
            width={Math.max(stepX, 24)}
            height={chartHeight}
            fill="transparent"
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
            style={{ cursor: 'crosshair' }}
          />
        ))}
        {hoveredData && hoveredPoint && (
          <g pointerEvents="none">
            <rect x={tooltipX} y={tooltipY} width={tooltipWidth} height={tooltipHeight} rx="10" fill="#0c2e29" />
            <text x={tooltipX + 13} y={tooltipY + 19} className="chart-tooltip-label">
              {hoveredData.label}
            </text>
            <text x={tooltipX + 13} y={tooltipY + 37} className="chart-tooltip-value">
              {hoveredData.value.toLocaleString('zh-CN')} 次调用
            </text>
            {hoveredData.blocked !== undefined && (
              <text x={tooltipX + 13} y={tooltipY + 51} className="chart-tooltip-small">
                异常拦截 {hoveredData.blocked} 次
              </text>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}

export function Sparkline({
  values,
  color = '#00a693',
  width = 112,
  height = 34,
}: {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * width;
      const y = height - 3 - ((value - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const area = `0,${height} ${points} ${width},${height}`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="sparkline">
      <polygon points={area} fill={color} opacity="0.08" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Ring({
  percent,
  size = 64,
  stroke = 6,
  color = '#00a693',
  label,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, percent)) / 100) * circumference;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#dfeeea" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring-label">{label ?? `${percent}%`}</span>
    </div>
  );
}
