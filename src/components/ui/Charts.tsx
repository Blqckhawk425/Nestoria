'use client';

/**
 * Codenza Core - Lightweight SVG Chart Components
 * Zero-dependency, responsive, accessible data visualizations.
 */

import React, { useState } from 'react';
import { cn } from '@/lib/utils';

// ==========================================
// 1. AREA CHART (Smooth SVG Gradient Curve)
// ==========================================
export interface AreaChartPoint {
  label: string;
  value: number;
}

export interface AreaChartProps {
  data: AreaChartPoint[];
  height?: number;
  color?: 'blue' | 'emerald' | 'amber' | 'purple';
  valuePrefix?: string;
  valueSuffix?: string;
  className?: string;
}

export const AreaChart: React.FC<AreaChartProps> = ({
  data,
  height = 200,
  color = 'blue',
  valuePrefix = '',
  valueSuffix = '',
  className,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) return null;

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const minVal = Math.min(...data.map((d) => d.value), 0);
  const range = maxVal - minVal || 1;

  const width = 600;
  const paddingX = 20;
  const paddingY = 20;
  const graphWidth = width - paddingX * 2;
  const graphHeight = height - paddingY * 2;

  const points = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1 || 1)) * graphWidth;
    const y = height - paddingY - ((d.value - minVal) / range) * graphHeight;
    return { x, y, ...d };
  });

  const pathD = points.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = points[i - 1];
    const cx1 = prev.x + (pt.x - prev.x) / 2;
    const cy1 = prev.y;
    const cx2 = prev.x + (pt.x - prev.x) / 2;
    const cy2 = pt.y;
    return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${pt.x} ${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;

  const colorPalettes = {
    blue: { stroke: '#2563EB', fillStart: 'rgba(37, 99, 235, 0.25)', fillEnd: 'rgba(37, 99, 235, 0.0)' },
    emerald: { stroke: '#10B981', fillStart: 'rgba(16, 185, 129, 0.25)', fillEnd: 'rgba(16, 185, 129, 0.0)' },
    amber: { stroke: '#D97706', fillStart: 'rgba(217, 119, 6, 0.25)', fillEnd: 'rgba(217, 119, 6, 0.0)' },
    purple: { stroke: '#7C3AED', fillStart: 'rgba(124, 58, 237, 0.25)', fillEnd: 'rgba(124, 58, 237, 0.0)' },
  };

  const palette = colorPalettes[color];

  return (
    <div className={cn('w-full relative flex flex-col', className)}>
      <div className="relative w-full overflow-hidden" style={{ height }}>
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="w-full h-full">
          <defs>
            <linearGradient id={`area-grad-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.fillStart} />
              <stop offset="100%" stopColor={palette.fillEnd} />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line x1={paddingX} y1={paddingY} x2={width - paddingX} y2={paddingY} stroke="currentColor" strokeDasharray="3 3" className="text-brand-charcoal-200 dark:text-brand-charcoal-800" strokeWidth="1" />
          <line x1={paddingX} y1={height / 2} x2={width - paddingX} y2={height / 2} stroke="currentColor" strokeDasharray="3 3" className="text-brand-charcoal-200 dark:text-brand-charcoal-800" strokeWidth="1" />
          <line x1={paddingX} y1={height - paddingY} x2={width - paddingX} y2={height - paddingY} stroke="currentColor" className="text-brand-charcoal-200 dark:text-brand-charcoal-800" strokeWidth="1" />

          {/* Area Fill & Stroke */}
          <path d={areaD} fill={`url(#area-grad-${color})`} />
          <path d={pathD} fill="none" stroke={palette.stroke} strokeWidth="2.5" strokeLinecap="round" />

          {/* Data Points */}
          {points.map((pt, i) => (
            <g key={i} className="cursor-pointer" onMouseEnter={() => setHoveredIdx(i)} onMouseLeave={() => setHoveredIdx(null)}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === i ? 6 : 3.5}
                fill="#ffffff"
                stroke={palette.stroke}
                strokeWidth={hoveredIdx === i ? 3 : 2}
                className="transition-all duration-150"
              />
            </g>
          ))}
        </svg>

        {/* Hover Tooltip */}
        {hoveredIdx !== null && (
          <div
            className="absolute -translate-x-1/2 -translate-y-full px-2.5 py-1 bg-brand-charcoal-900 text-white rounded-md text-xs font-semibold shadow-md pointer-events-none z-10 transition-all duration-150"
            style={{
              left: `${(points[hoveredIdx].x / width) * 100}%`,
              top: `${points[hoveredIdx].y - 8}px`,
            }}
          >
            {valuePrefix}
            {points[hoveredIdx].value.toLocaleString()}
            {valueSuffix}
          </div>
        )}
      </div>

      {/* X-Axis Labels */}
      <div className="flex justify-between px-2 pt-2 text-[11px] text-brand-charcoal-400 font-medium">
        {data.map((d, i) => (
          <span key={i}>{d.label}</span>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 2. BAR CHART
// ==========================================
export interface BarChartProps {
  data: { label: string; value: number }[];
  height?: number;
  color?: 'blue' | 'emerald' | 'amber' | 'purple';
  valueSuffix?: string;
  className?: string;
}

export const BarChart: React.FC<BarChartProps> = ({
  data,
  height = 180,
  color = 'blue',
  valueSuffix = '',
  className,
}) => {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  const barColors = {
    blue: 'bg-brand-blue-500 hover:bg-brand-blue-600',
    emerald: 'bg-brand-emerald-500 hover:bg-brand-emerald-600',
    amber: 'bg-amber-500 hover:bg-amber-600',
    purple: 'bg-purple-500 hover:bg-purple-600',
  };

  return (
    <div className={cn('w-full flex flex-col', className)}>
      <div className="flex items-end justify-between gap-2 w-full" style={{ height }}>
        {data.map((item, i) => {
          const heightPercent = (item.value / maxVal) * 100;
          return (
            <div key={i} className="flex-1 flex flex-col items-center h-full justify-end group relative">
              {/* Tooltip */}
              <div className="absolute -top-7 opacity-0 group-hover:opacity-100 transition-opacity bg-brand-charcoal-900 text-white text-[10px] font-semibold py-0.5 px-1.5 rounded shadow pointer-events-none whitespace-nowrap z-10">
                {item.value} {valueSuffix}
              </div>
              <div
                style={{ height: `${Math.max(heightPercent, 4)}%` }}
                className={cn('w-full max-w-[40px] rounded-t-md transition-all duration-300', barColors[color])}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between gap-2 mt-2 pt-2 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 text-[11px] text-brand-charcoal-400 text-center">
        {data.map((item, i) => (
          <span key={i} className="flex-1 truncate">
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 3. DONUT CHART
// ==========================================
export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export interface DonutChartProps {
  data: DonutSegment[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  className?: string;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  data,
  size = 160,
  thickness = 20,
  centerLabel,
  centerValue,
  className,
}) => {
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1;
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;

  return (
    <div className={cn('flex flex-col sm:flex-row items-center gap-6', className)}>
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          {data.map((item, i) => {
            const strokeDasharray = `${(item.value / total) * circumference} ${circumference}`;
            const strokeDashoffset = -accumulated * circumference;
            accumulated += item.value / total;

            return (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={item.color}
                strokeWidth={thickness}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-500"
              />
            );
          })}
        </svg>

        {(centerValue || centerLabel) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
            {centerValue && (
              <span className="font-heading font-bold text-lg text-brand-charcoal-900 dark:text-white leading-tight">
                {centerValue}
              </span>
            )}
            {centerLabel && (
              <span className="text-[10px] text-brand-charcoal-500 dark:text-brand-charcoal-400 font-medium">
                {centerLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-col gap-2">
        {data.map((item, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
            <span className="text-brand-charcoal-600 dark:text-brand-charcoal-300 font-medium">{item.label}</span>
            <span className="text-brand-charcoal-400 dark:text-brand-charcoal-500 ml-auto font-semibold">
              {Math.round((item.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
