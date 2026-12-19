"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CarFront,
  CheckCircle2,
  Cpu,
  Droplets,
  PhoneCall,
  Pill,
  ShieldAlert,
  Utensils,
  Loader2,
  ArrowRight,
  Clock,
  FlaskConical,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { GlucoseTrendChart } from "@/components/charts/GlucoseCharts";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState } from "@/components/ui";
import { DATA_SOURCE_LABELS, STRICT_MESSAGES } from "@/lib/constants";
import type { DrivingSession, GlucoseReading, RiskAssessment } from "@/lib/types";
import { formatDateTime, greetingForNow, timeAgo } from "@/lib/utils";

interface DashboardState {
  latest: GlucoseReading | null;
  chartReadings: GlucoseReading[];
  dataStatus: "available" | "no_readings" | "waiting_virtual_device" | "outdated";
  statusMessage: string;
  trend: { ratePerMin: number | null; direction: string; arrow: string; label: string };
  activeVirtualConnected: boolean;
  risk: RiskAssessment | null;
  activeSession: DrivingSession | null;
  medCount: number;
  firstMedLabel: string | null;
  unackAlerts: number;
}

export default function DashboardPage() {
  const { user, driverProfile } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<DashboardState | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [symptomOpen, setSymptomOpen] = useState(false);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);

  const loadAll = useCallback(async () => {
    try {
      const [gRes, rRes, dRes, mRes, aRes] = await Promise.all([
        fetch("/api/glucose?hours=24", { cache: "no-store" }),
        fetch("/api/risk", { cache: "no-store" }),
        fetch("/api/driving", { cache: "no-store" }),
        fetch("/api/medications", { cache: "no-store" }),
        fetch("/api/alerts", { cache: "no-store" }),
      ]);
      const [g, r, d, m, a] = await Promise.all([
        gRes.json(),
        rRes.json(),
        dRes.json(),
        mRes.json(),
        aRes.json(),
      ]);
      const firstMed = m.driverMedications?.[0];
      setData({
        latest: g.latest ?? null,
        chartReadings: g.chartReadings ?? [],
        dataStatus: g.dataStatus ?? "no_readings",
        statusMessage: g.statusMessage ?? STRICT_MESSAGES.noReadings,
        trend: g.trend ?? { ratePerMin: null, direction: "unavailable", arrow: "—", label: "Unavailable" },
        activeVirtualConnected: Boolean(g.activeVirtualConnected),
        risk: r.current ?? null,
        activeSession: d.activeSession ?? null,
        medCount: m.driverMedications?.length ?? 0,
        firstMedLabel: firstMed ? `${firstMed.reference?.generic_name ?? firstMed.medication_id} (${firstMed.dosage})` : null,
        unackAlerts: (a.alerts ?? []).filter((x: { is_acknowledged: boolean }) => !x.is_acknowledged).length,
      });
    } catch {
      toast({ title: "Unable to load monitoring status", type: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function logMeal() {
    setActionBusy("meal");
    try {
      const res = await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meal_type: "unspecified" }),
      });
      if (res.ok) {
        toast({ title: "Meal logged", description: "Recorded with current timestamp to assist risk context.", type: "success" });
        loadAll();
      }
    } finally {
      setActionBusy(null);
    }
  }

  async function logMedicationTaken() {
    setActionBusy("med");
    try {
      const res = await fetch("/api/medications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm",
          medication_label: data?.firstMedLabel || "Prescribed diabetes medication",
        }),
      });
      if (res.ok) {
        toast({ title: "Medication confirmation saved", description: "Logged without altering your permanent prescription.", type: "success" });
        loadAll();
      }
    } finally {
      setActionBusy(null);
    }
  }

  async function submitSymptoms() {
    if (selectedSymptoms.length === 0) return;
    setActionBusy("symptom");
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "report_symptoms", symptoms: selectedSymptoms }),
      });
      if (res.ok) {
        toast({
          title: "Safety alert recorded",
          description: "If driving, stop safely and check your blood glucose immediately.",
          type: "warning",
        });
        setSymptomOpen(false);
        setSelectedSymptoms([]);
        loadAll();
      }
    } finally {
      setActionBusy(null);
    }
  }

  if (loading || !data) {
    return (
      <div className="py-20 flex items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" />
        Loading your monitoring overview...
      </div>
    );
  }

  const riskBadge = (() => {
    const lvl = data.risk?.stage_a_level ?? "unavailable";
    if (lvl === "high_concern") return <Badge variant="danger">High concern</Badge>;
    if (lvl === "caution") return <Badge variant="warning">Elevated risk</Badge>;
    if (lvl === "normal") return <Badge variant="success">Normal monitoring</Badge>;
    return <Badge variant="neutral">Prediction unavailable</Badge>;
  })();

  const firstName = (driverProfile?.full_name || user?.full_name || "Driver").split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Greeting & Main Driving CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-cyan-dark">
            {data.activeSession ? "Active Driving Session" : "Saved Driver Profile Loaded Automatically"}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary tracking-tight">
            {greetingForNow()}, {firstName}.
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            No daily registration required — interact only when needed.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link href="/driving">
            <Button
              variant={data.activeSession ? "danger" : "cyan"}
              size="lg"
              className="w-full sm:w-auto"
            >
              <CarFront className="h-5 w-5" />
              {data.activeSession ? "Open / Stop Driving Mode" : "Start Driving Mode"}
            </Button>
          </Link>
        </div>
      </div>

      {/* High Concern Alert Banner if present */}
      {data.risk?.stage_a_level === "high_concern" && (
        <div className="rounded-2xl border border-red-300 bg-status-danger-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 text-status-danger shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#B4232C]">Urgent Hypoglycaemia Concern</h2>
              <p className="text-sm text-[#8F1D25] mt-0.5">{data.risk.clinical_explanation}</p>
            </div>
          </div>
          <Link href="/emergency" className="shrink-0">
            <Button variant="danger" size="sm">
              <PhoneCall className="h-4 w-4" /> Emergency Guidance
            </Button>
          </Link>
        </div>
      )}

      {/* Top 4 Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Latest Glucose */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Latest Glucose
            </span>
            <Droplets className="h-4.5 w-4.5 text-cyan-dark" />
          </div>
          {data.latest ? (
            <>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-navy-primary tabular-nums">
                  {data.latest.value_mgdl}
                </span>
                <span className="text-sm text-slate-500">mg/dL</span>
                <span className="ml-auto text-lg font-bold text-navy-secondary" title={data.trend.label}>
                  {data.trend.arrow}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {timeAgo(data.latest.measured_at)} •{" "}
                {DATA_SOURCE_LABELS[data.latest.source_id]}
              </p>
              {data.dataStatus === "outdated" && (
                <Badge variant="warning" className="mt-2">Outdated reading</Badge>
              )}
            </>
          ) : (
            <div>
              <p className="text-lg font-semibold text-slate-400">No Reading</p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{data.statusMessage}</p>
            </div>
          )}
        </Card>

        {/* Sensor Connection */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sensor Status
            </span>
            <Cpu className="h-4.5 w-4.5 text-navy-secondary" />
          </div>
          <p className="text-base font-bold text-navy-primary">
            {data.activeVirtualConnected ? "Connected – Virtual Device" : "No Sensor Connected"}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {data.activeVirtualConnected
              ? "HD-CGM 01 (simulated software device)"
              : "Pair HD-CGM 01 in Device Management"}
          </p>
          <Link href="/devices" className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-dark mt-2.5 hover:underline">
            Manage device <ArrowRight className="h-3 w-3" />
          </Link>
        </Card>

        {/* Stage A Risk Status */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Risk Assessment
            </span>
            <ShieldAlert className="h-4.5 w-4.5 text-navy-secondary" />
          </div>
          <div className="mt-1">{riskBadge}</div>
          <p className="text-xs text-slate-500 mt-2 line-clamp-2">
            {data.risk?.stage_a_level === "unavailable"
              ? data.statusMessage
              : data.risk?.clinical_explanation}
          </p>
          <Link href="/risk" className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-dark mt-2 hover:underline">
            View details <ArrowRight className="h-3 w-3" />
          </Link>
        </Card>

        {/* Monitoring & Data Availability */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Monitoring Status
            </span>
            <Activity className="h-4.5 w-4.5 text-status-success" />
          </div>
          <p className="text-base font-bold text-navy-primary">
            {data.dataStatus === "available"
              ? "Monitoring Active"
              : data.dataStatus === "waiting_virtual_device"
              ? "Waiting for Data"
              : data.dataStatus === "outdated"
              ? "Reading Outdated"
              : "Awaiting Readings"}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {data.medCount} saved medication(s) • {data.unackAlerts} active alert(s)
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">
            {data.latest ? `Updated ${formatDateTime(data.latest.measured_at)}` : "ML: Insufficient verified data"}
          </p>
        </Card>
      </div>

      {/* Optional Minimal Daily Quick Actions */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Optional Quick Actions</CardTitle>
            <Badge variant="outline">Only when needed — not required daily</Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Button
              variant="outline"
              size="lg"
              onClick={logMeal}
              disabled={actionBusy === "meal"}
              className="justify-start"
            >
              <Utensils className="h-5 w-5 text-status-success" />
              <span>{actionBusy === "meal" ? "Logging..." : "I Have Eaten"}</span>
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={logMedicationTaken}
              disabled={actionBusy === "med"}
              className="justify-start"
            >
              <Pill className="h-5 w-5 text-cyan-dark" />
              <span>{actionBusy === "med" ? "Saving..." : "Medication Taken"}</span>
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => setSymptomOpen((v) => !v)}
              className="justify-start border-amber-200 hover:bg-amber-50"
            >
              <AlertTriangle className="h-5 w-5 text-status-warning" />
              <span>Report Symptoms</span>
            </Button>
          </div>

          {symptomOpen && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-status-warning-soft/50 p-4 space-y-3">
              <p className="text-sm font-semibold text-navy-primary">
                Select any symptoms you are experiencing right now:
              </p>
              <div className="flex flex-wrap gap-2">
                {["Shakiness", "Sweating", "Dizziness", "Confusion", "Blurred vision", "Weakness", "Fast heartbeat"].map(
                  (sym) => {
                    const active = selectedSymptoms.includes(sym);
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() =>
                          setSelectedSymptoms((prev) =>
                            prev.includes(sym) ? prev.filter((x) => x !== sym) : [...prev, sym]
                          )
                        }
                        className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                          active
                            ? "bg-status-danger text-white border-status-danger"
                            : "bg-white text-slate-700 border-slate-300"
                        }`}
                      >
                        {sym}
                      </button>
                    );
                  }
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="danger" size="sm" onClick={submitSymptoms} disabled={selectedSymptoms.length === 0 || actionBusy === "symptom"}>
                  Submit Symptom Alert
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setSymptomOpen(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Content Row: Historical Chart + Fast Links */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Recent Glucose History (Actual Readings Only)</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  No interpolated points. Showing only timestamps you explicitly entered or imported.
                </p>
              </div>
              <Link href="/glucose">
                <Button variant="outline" size="sm">Enter / Import Data</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {data.chartReadings.length === 0 ? (
              <EmptyState
                icon={<Droplets className="h-6 w-6 text-cyan-dark" />}
                title={data.activeVirtualConnected ? "Virtual device connected. Waiting for glucose data." : "No glucose measurements available."}
                description={data.statusMessage}
                action={
                  <>
                    <Link href="/glucose">
                      <Button variant="primary" size="sm">Enter Actual Reading</Button>
                    </Link>
                    <Link href="/cgm-lab">
                      <Button variant="outline" size="sm">
                        <FlaskConical className="h-4 w-4" /> Open Virtual CGM Lab
                      </Button>
                    </Link>
                  </>
                }
              />
            ) : (
              <GlucoseTrendChart readings={data.chartReadings} height={270} />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Quick Navigation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[
              { href: "/glucose", label: "Glucose History & CSV Import", icon: Droplets },
              { href: "/medications", label: "Medication Intelligence", icon: Pill },
              { href: "/devices", label: "Device Management (HD-CGM 01)", icon: Cpu },
              { href: "/cgm-lab", label: "Virtual CGM Demo Laboratory", icon: FlaskConical },
              { href: "/emergency", label: "Emergency Contacts & Guide", icon: PhoneCall },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-medium text-navy-primary hover:bg-white hover:border-cyan-brand/50 transition"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4.5 w-4.5 text-navy-secondary" />
                    {item.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </Link>
              );
            })}
            <div className="pt-2 text-[11px] text-slate-500 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-status-success" />
              Profile & regimen saved persistently.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
