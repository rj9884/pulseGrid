"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { LatencyBucket } from "@/lib/schemas";

interface LatencyChartProps {
  data: LatencyBucket[];
}

export function LatencyChart({ data }: LatencyChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border-default bg-surface-card/40 text-sm text-text-muted">
        No latency telemetry recorded in the last 24 hours.
      </div>
    );
  }

  const formatted = data.map((d) => ({
    time: new Date(d.bucket).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    p50: Math.round(d.p50_ms),
    p95: Math.round(d.p95_ms),
    p99: Math.round(d.p99_ms),
  }));

  return (
    <div className="h-72 w-full pt-2">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="p50Fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00e599" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#00e599" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="p95Fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1b1f27" vertical={false} />
          <XAxis
            dataKey="time"
            stroke="#828c9b"
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: "#1b1f27" }}
          />
          <YAxis
            stroke="#828c9b"
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: "#1b1f27" }}
            unit="ms"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0b0d11",
              borderColor: "#262c38",
              borderRadius: "0.75rem",
              boxShadow: "0 14px 30px -10px rgba(0, 0, 0, 0.85)",
              color: "#f4f6f9",
              fontSize: "13px",
              padding: "10px 14px",
            }}
            itemStyle={{ padding: "2px 0" }}
          />
          <Legend
            verticalAlign="top"
            height={36}
            wrapperStyle={{ fontSize: "13px", color: "#bcc4d0", paddingBottom: "12px" }}
          />
          <Area
            type="monotone"
            dataKey="p50"
            name="p50 Median"
            stroke="#00e599"
            fill="url(#p50Fill)"
            strokeWidth={2.2}
            dot={false}
            activeDot={{ r: 5, fill: "#2ef2aa", stroke: "#0b0d11", strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="p95"
            name="p95 Latency"
            stroke="#f59e0b"
            fill="url(#p95Fill)"
            strokeWidth={1.8}
            dot={false}
            activeDot={{ r: 5, fill: "#fbbf24", stroke: "#0b0d11", strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="p99"
            name="p99 Tail Latency"
            stroke="#ef4444"
            fill="none"
            strokeWidth={1.8}
            dot={false}
            activeDot={{ r: 5, fill: "#f87171", stroke: "#0b0d11", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
