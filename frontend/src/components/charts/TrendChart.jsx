import { useId } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const DEFAULT_COLORS = ['#28D7FF', '#1677FF', '#FBBF24', '#FB7185'];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-white/15 bg-[#050C1A]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
      <p className="mb-1 font-medium text-[#F4F8FF]">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center justify-between gap-4 tabular-nums">
          <span style={{ color: entry.color }}>{entry.name}:</span>
          <span className="font-mono font-semibold text-[#F4F8FF]">
            {entry.value !== null && entry.value !== undefined ? entry.value : '—'}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function TrendChart({
  data = [],
  xKey = 'month',
  series = [],
  type = 'line',
  height = 260,
  yUnit = '',
  connectNulls = true,
}) {
  const uid = useId().replace(/:/g, '');

  if (!data || data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-[#7E96B5]">
        No chart points available.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        {type === 'bar' ? (
          <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid stroke="rgba(148,197,255,0.1)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey={xKey} stroke="#7E96B5" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis
              stroke="#7E96B5"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              unit={yUnit ? ` ${yUnit}` : ''}
              width={56}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#A8BCD6' }} />
            {series.map((s, idx) => (
              <Bar
                key={s.dataKey}
                dataKey={s.dataKey}
                name={s.name}
                fill={s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                radius={[4, 4, 0, 0]}
              />
            ))}
          </BarChart>
        ) : (
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
            <defs>
              {series.map((s, idx) => {
                const color = s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
                return (
                  <linearGradient key={s.dataKey} id={`grad-${uid}-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={color} stopOpacity={0.02} />
                  </linearGradient>
                );
              })}
            </defs>
            <CartesianGrid stroke="rgba(148,197,255,0.1)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey={xKey} stroke="#7E96B5" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis
              stroke="#7E96B5"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              unit={yUnit ? ` ${yUnit}` : ''}
              width={56}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#A8BCD6' }} />
            {series.map((s, idx) => {
              const color = s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
              return (
                <Area
                  key={s.dataKey}
                  type="monotone"
                  dataKey={s.dataKey}
                  name={s.name}
                  stroke={color}
                  strokeWidth={2.2}
                  fill={`url(#grad-${uid}-${idx})`}
                  connectNulls={connectNulls}
                  dot={{ r: 3, fill: color }}
                  activeDot={{ r: 5 }}
                />
              );
            })}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
