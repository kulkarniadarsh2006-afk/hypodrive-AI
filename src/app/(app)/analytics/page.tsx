"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, TrendingUp, TrendingDown, Activity, AlertTriangle, Loader2 } from "lucide-react";
import { GlucoseTrendChart, RangeDistributionChart } from "@/components/charts/GlucoseCharts";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@/components/ui";
import { STRICT_MESSAGES } from "@/lib/constants";
import type { GlucoseAnalyticsSummary, GlucoseReading } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export default function AnalyticsPage() {
  const [hours, setHours] = useState<number>(24);
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [analytics, setAnalytics] = useState<GlucoseAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async (h: number) => {
    try {
      const res = await fetch(`/api/glucose?hours=${h}`, { cache: "no-store" });
      const data = await res.json();
      setReadings(data.chartReadings ?? []);
      setAnalytics(data.analytics ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(hours);
  }, [hours, loadAnalytics]);

  if (loading || !analytics) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Calculating glucose analytics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">Glucose Analytics</h1>
          <p className="text-sm text-slate-500 mt-1">
            Computed strictly from actual measurements you entered or imported. Zero fabricated metrics.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-white border border-slate-200 p-1">
          {[1, 3, 6, 12, 24, 168].map((h) => (
            <button
              key={h}
              onClick={() => setHours(h)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                hours === h ? "bg-navy-primary text-white" : "text-slate-600 hover:text-navy-primary"
              }`}
            >
              {h === 168 ? "7d" : `${h}h`}
            </button>
          ))}
        </div>
      </div>

      {analytics.reading_count === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-7 w-7 text-cyan-dark" />}
          title="No analytics data available yet"
          description={STRICT_MESSAGES.noReadings}
          action={
            <Link href="/glucose">
              <Button variant="primary">Enter or Import Actual Readings</Button>
            </Link>
          }
          className="py-16"
        />
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Average Glucose</p>
              <p className="text-3xl font-bold text-navy-primary tabular-nums mt-2">
                {analytics.average_mgdl !== null ? `${analytics.average_mgdl}` : "—"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {analytics.sufficient_for_average ? `mg/dL (${analytics.reading_count} readings)` : "Need ≥ 2 readings"}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Time in Range (70–180)</p>
              <p className="text-3xl font-bold text-status-success tabular-nums mt-2">
                {analytics.time_in_range_pct !== null ? `${analytics.time_in_range_pct}%` : "—"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {analytics.sufficient_for_tir ? "From actual points only" : "Need ≥ 3 readings"}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Variability (%CV)</p>
              <p className="text-3xl font-bold text-navy-primary tabular-nums mt-2">
                {analytics.cv_percent !== null ? `${analytics.cv_percent}%` : "—"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {analytics.std_dev_mgdl !== null ? `SD: ${analytics.std_dev_mgdl} mg/dL` : "Need ≥ 3 readings"}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Observed Hypo Events</p>
              <p className="text-3xl font-bold text-status-danger tabular-nums mt-2">
                {analytics.below_70_count}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                &lt;70 mg/dL ({analytics.below_54_count} below 54)
              </p>
            </Card>
          </div>

          {/* Trend Summary Strip */}
          <div className="grid sm:grid-cols-3 gap-4">
            <Card className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 text-status-success flex items-center justify-center">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Rising Transitions (≥ +5 mg/dL)</p>
                <p className="text-lg font-bold text-navy-primary tabular-nums">{analytics.rising_transitions}</p>
              </div>
            </Card>
            <Card className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-50 text-status-warning flex items-center justify-center">
                <TrendingDown className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Falling Transitions (≤ −5 mg/dL)</p>
                <p className="text-lg font-bold text-navy-primary tabular-nums">{analytics.falling_transitions}</p>
              </div>
            </Card>
            <Card className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-slate-100 text-navy-secondary flex items-center justify-center">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Min / Max Observed</p>
                <p className="text-lg font-bold text-navy-primary tabular-nums">
                  {analytics.min_mgdl} – {analytics.max_mgdl} mg/dL
                </p>
              </div>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Historical Glucose Trend</CardTitle>
                <CardDescription>{analytics.message}</CardDescription>
              </CardHeader>
              <CardContent>
                <GlucoseTrendChart readings={readings} height={290} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Range Distribution</CardTitle>
                <CardDescription>Count of actual readings per clinical range.</CardDescription>
              </CardHeader>
              <CardContent>
                <RangeDistributionChart analytics={analytics} />
              </CardContent>
            </Card>
          </div>

          {/* Observed Hypoglycaemic Events List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-status-danger" /> Observed Hypoglycaemic Measurements (&lt;70 mg/dL)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {readings.filter((r) => r.value_mgdl < 70).length === 0 ? (
                <p className="text-sm text-slate-500">No readings below 70 mg/dL observed in this window.</p>
              ) : (
                <div className="space-y-2">
                  {readings
                    .filter((r) => r.value_mgdl < 70)
                    .map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-xl border border-red-200 bg-status-danger-soft px-4 py-3 text-sm">
                        <div>
                          <span className="font-bold text-[#B4232C] tabular-nums">{r.value_mgdl} mg/dL</span>
                          <span className="text-xs text-[#8F1D25] ml-3">{formatDateTime(r.measured_at)}</span>
                        </div>
                        <Badge variant="danger">{r.value_mgdl < 54 ? "Level 2 (<54)" : "Level 1 (<70)"}</Badge>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
