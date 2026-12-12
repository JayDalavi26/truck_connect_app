"use client";

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

type Row = Record<string, string | number>;
interface Series { key: string; color: string; name?: string }

const axis = { tick: { fontSize: 12, fill: "#718096" }, axisLine: false, tickLine: false };

export function TrendChart({ data, xKey, series, bar = false, height = 240 }: {
  data: Row[]; xKey: string; series: Series[]; bar?: boolean; height?: number;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {bar ? (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey={xKey} {...axis} />
            <YAxis width={44} {...axis} />
            <Tooltip cursor={{ fill: "#F5F7FA" }} contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0" }} />
            {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
            {series.map((s) => <Bar key={s.key} dataKey={s.key} name={s.name ?? s.key} fill={s.color} radius={[6, 6, 0, 0]} maxBarSize={36} />)}
          </BarChart>
        ) : (
          <AreaChart data={data}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey={xKey} {...axis} />
            <YAxis width={44} {...axis} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0" }} />
            {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
            {series.map((s) => (
              <Area key={s.key} type="monotone" dataKey={s.key} name={s.name ?? s.key} stroke={s.color} strokeWidth={2} fill={`url(#fill-${s.key})`} />
            ))}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
