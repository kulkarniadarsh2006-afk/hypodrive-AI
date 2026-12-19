"use client";

import React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import { Activity } from "lucide-react";
import { EmptyState } from "@/components/ui";
import { DATA_SOURCE_LABELS, STRICT_MESSAGES } from "@/lib/constants";
import type { GlucoseAnalyticsSummary, GlucoseReading } from "@/lib/types";
import { formatDateTime, formatTimeOnly } from "@/lib/utils";

/**
 * Plots ONLY actual user-entered / imported timestamped readings.
 * Never interpolates or fabricates data points to fill gaps.
 */
export function GlucoseTrendChart({
  readings,
  height = 290,
  emptyMessage,
}: {
  readings: GlucoseReading[];
  height?: number;
  emptyMessage?: string;
}) {
  if (!readings || readings.length === 0) {
    return (
      <EmptyState
        icon={<Activity className="h-6 w-6 text-slate-400" />}
        title="No glucose chart data available"
        description={emptyMessage || STRICT_MESSAGES.noReadings}
        className="min-h-[240px]"
      />
    );
  }

  const data = readings.map((r) => ({
    ts: new Date(r.measured_at).getTime(),
    label: formatTimeOnly(r.measured_at),
    fullDate: formatDateTime(r.measured_at),
    mgdl: r.value_mgdl,
    original: `${r.original_value} ${r.original_unit}`,
    source: DATA_SOURCE_LABELS[r.source_id] ?? r.source_id,
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <ReferenceArea y1={70} y2={180} fill="#16A77A" fillOpacity={0.06} />
          <ReferenceLine
            y={70}
            stroke="#F2A93B"
            strokeDasharray="4 4"
            label={{ value: "70 mg/dL", position: "insideTopRight", fill: "#9C650D", fontSize: 11 }}
          />
          <ReferenceLine
            y={54}
            stroke="#E34B54"
            strokeDasharray="4 4"
            label={{ value: "54 mg/dL", position: "insideBottomRight", fill: "#B4232C", fontSize: 11 }}
          />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#64748B" }}
            axisLine={{ stroke: "#CBD5E1" }}
            tickLine={false}
          />
          <YAxis
            domain={[30, (dataMax: number) => Math.max(220, Math.ceil((dataMax + 20) / 10) * 10)]}
            tick={{ fontSize: 11, fill: "#64748B" }}
            axisLine={false}
            tickLine={false}
            unit=" "
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as (typeof data)[number];
              return (
                <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg text-xs">
                  <p className="font-semibold text-navy-primary">{p.fullDate}</p>
                  <p className="mt-1 text-base font-bold text-navy-primary tabular-nums">
                    {p.mgdl} <span className="text-xs font-normal text-slate-500">mg/dL</span>
                  </p>
                  <p className="text-slate-500">Entered: {p.original}</p>
                  <p className="mt-1 text-[11px] font-medium text-cyan-dark">Source: {p.source}</p>
                </div>
              );
            }}
          />
          <Line
            type="linear"
            dataKey="mgdl"
            stroke="#10243A"
            strokeWidth={2.5}
            dot={{ r: 4.5, fill: "#20C7C9", stroke: "#10243A", strokeWidth: 2 }}
            activeDot={{ r: 6.5, fill: "#10243A", stroke: "#20C7C9", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RangeDistributionChart({
  analytics,
}: {
  analytics: GlucoseAnalyticsSummary;
}) {
  if (!analytics.sufficient_for_tir) {
    return (
      <EmptyState
        icon={<Activity className="h-5 w-5 text-slate-400" />}
        title="More readings needed for distribution"
        description="Time in Range distribution requires at least 3 actual glucose measurements."
        className="py-8"
      />
    );
  }

  const below54 = analytics.below_54_count;
  const between54And70 = Math.max(0, analytics.below_70_count - analytics.below_54_count);
  const inRange = analytics.in_range_count;
  const above180 = analytics.above_180_count;

  const data = [
    { name: "<54 mg/dL", count: below54, color: "#E34B54" },
    { name: "54–69 mg/dL", count: between54And70, color: "#F2A93B" },
    { name: "70–180 mg/dL", count: inRange, color: "#16A77A" },
    { name: ">180 mg/dL", count: above180, color: "#173B57" },
  ];

  return (
    <div style={{ width: "100%", height: 220 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={(value: number) => [`${value} reading(s)`, "Count"]}
            contentStyle={{ borderRadius: "12px", border: "1px solid #E2E8F0", fontSize: "12px" }}
          />
          <Bar dataKey="count" radius={[8, 8, 0, 0]} isAnimationActive={false}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
