"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  Cpu,
  PhoneCall,
  Play,
  Square,
  Volume2,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, Select } from "@/components/ui";
import { LANGUAGES, STRICT_MESSAGES } from "@/lib/constants";
import { speakSafetyAlert, triggerOptionalVibration } from "@/lib/i18n-alerts";
import type { DrivingSession, GlucoseReading, RiskAssessment, SupportedLanguage } from "@/lib/types";
import { cn, formatDateTime, timeAgo } from "@/lib/utils";

export default function DrivingModePage() {
  const { user, driverProfile } = useAuth();
  const { toast } = useToast();

  const [session, setSession] = useState<DrivingSession | null>(null);
  const [sessions, setSessions] = useState<DrivingSession[]>([]);
  const [latest, setLatest] = useState<GlucoseReading | null>(null);
  const [dataStatus, setDataStatus] = useState<string>("no_readings");
  const [trend, setTrend] = useState<{ arrow: string; label: string; direction: string }>({
    arrow: "—",
    label: "Unavailable",
    direction: "unavailable",
  });
  const [virtualConnected, setVirtualConnected] = useState(false);
  const [risk, setRisk] = useState<RiskAssessment | null>(null);
  const [lang, setLang] = useState<SupportedLanguage>("en");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadState = useCallback(async () => {
    try {
      const [dRes, gRes, rRes] = await Promise.all([
        fetch("/api/driving", { cache: "no-store" }),
        fetch("/api/glucose?hours=6", { cache: "no-store" }),
        fetch("/api/risk", { cache: "no-store" }),
      ]);
      const [d, g, r] = await Promise.all([dRes.json(), gRes.json(), rRes.json()]);
      setSession(d.activeSession ?? null);
      setSessions(d.sessions ?? []);
      setLatest(g.latest ?? null);
      setDataStatus(g.dataStatus ?? "no_readings");
      setTrend(g.trend ?? { arrow: "—", label: "Unavailable", direction: "unavailable" });
      setVirtualConnected(Boolean(g.activeVirtualConnected));
      setRisk(r.current ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.preferred_lang) setLang(user.preferred_lang);
    loadState();
  }, [user, loadState]);

  async function toggleDriving(action: "start" | "stop") {
    setBusy(true);
    try {
      const res = await fetch("/api/driving", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, language: lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Action failed", type: "error" });
        return;
      }
      if (action === "start") {
        toast({ title: "Driving Mode started", description: "Distraction-minimising monitor active.", type: "success" });
        const assessed: RiskAssessment | undefined = data.assessment;
        if (assessed?.observed_hypoglycaemia === "level_2_below_54") {
          speakSafetyAlert("low_54", lang);
          if (driverProfile?.vibration_alerts_enabled) triggerOptionalVibration([400, 150, 400]);
        } else if (assessed?.observed_hypoglycaemia === "level_1_below_70") {
          speakSafetyAlert("low_70", lang);
          if (driverProfile?.vibration_alerts_enabled) triggerOptionalVibration([300, 120, 300]);
        } else if (assessed?.trend_direction === "falling" || assessed?.trend_direction === "falling_fast") {
          speakSafetyAlert("falling", lang);
        } else if (assessed?.data_status === "outdated") {
          speakSafetyAlert("outdated", lang);
        }
      } else {
        toast({ title: "Driving session ended", description: "Session saved to history.", type: "info" });
      }
      await loadState();
    } finally {
      setBusy(false);
    }
  }

  function playWarningTest(kind: "test" | "falling" | "low_70" = "test") {
    const ok = speakSafetyAlert(kind, lang);
    if (!ok) {
      toast({
        title: "Audio unavailable in this browser",
        description: "Text-based safety advisories remain active.",
        type: "warning",
      });
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Preparing Driving Mode...
      </div>
    );
  }

  const isHighConcern = risk?.stage_a_level === "high_concern";
  const isCaution = risk?.stage_a_level === "caution";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-navy-primary">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <div className="flex items-center gap-2">
          <Select
            aria-label="Audio alert language"
            value={lang}
            onChange={(e) => setLang(e.target.value as SupportedLanguage)}
            className="w-40 min-h-[40px]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label} ({l.native})
              </option>
            ))}
          </Select>
          <Button variant="outline" size="sm" onClick={() => playWarningTest("test")}>
            <Volume2 className="h-4 w-4" /> Test Audio
          </Button>
        </div>
      </div>

      {/* Main High-Contrast Distraction-Minimising Cockpit Card */}
      <div
        className={cn(
          "rounded-3xl p-7 sm:p-10 text-white shadow-xl transition-colors",
          isHighConcern
            ? "bg-gradient-to-br from-[#9F1D26] to-[#6E1219]"
            : isCaution
            ? "bg-gradient-to-br from-[#8A5A0A] to-[#5D3C06]"
            : "bg-gradient-to-br from-navy-primary to-navy-secondary"
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div className="flex items-center gap-2.5">
            <CarFront className="h-6 w-6 text-cyan-brand" />
            <span className="text-lg font-bold tracking-tight">Driving Mode</span>
          </div>
          <Badge
            className={cn(
              "px-3 py-1 text-xs",
              session
                ? "bg-status-success text-white border-emerald-400"
                : "bg-white/15 text-slate-100 border-white/25"
            )}
          >
            {session ? "Session Active" : "Standby"}
          </Badge>
        </div>

        {/* Giant Readable Glucose Display */}
        <div className="text-center py-6">
          {latest ? (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
                Latest Actual Measurement
              </p>
              <div className="mt-2 flex items-center justify-center gap-4">
                <span className="text-7xl sm:text-8xl font-bold tabular-nums leading-none">
                  {latest.value_mgdl}
                </span>
                <div className="text-left">
                  <span className="block text-4xl sm:text-5xl font-bold text-cyan-brand">
                    {trend.arrow}
                  </span>
                  <span className="text-sm text-white/80">mg/dL</span>
                </div>
              </div>
              <p className="mt-3 text-base text-white/85">
                {trend.label} • Recorded {timeAgo(latest.measured_at)}
              </p>
              {dataStatus === "outdated" && (
                <p className="mt-3 inline-block rounded-full bg-black/30 px-4 py-1.5 text-sm font-medium text-amber-200">
                  {STRICT_MESSAGES.outdated}
                </p>
              )}
            </>
          ) : (
            <div className="py-4">
              <p className="text-4xl sm:text-5xl font-bold text-white/60">No Data</p>
              <p className="mt-3 text-base text-white/85 max-w-md mx-auto">
                {virtualConnected ? STRICT_MESSAGES.waitingVirtual : STRICT_MESSAGES.noReadings}
              </p>
            </div>
          )}
        </div>

        {/* Important Warning Banner */}
        <div className="mt-6 rounded-2xl bg-black/25 border border-white/15 p-5">
          <div className="flex items-start gap-3">
            {isHighConcern || isCaution ? (
              <AlertTriangle className="h-6 w-6 shrink-0 text-amber-300 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-cyan-brand mt-0.5" />
            )}
            <div className="flex-1">
              <p className="text-base font-bold">
                {isHighConcern
                  ? "STOP SAFELY — Hypoglycaemia Concern"
                  : isCaution
                  ? "CAUTION — Monitor Closely"
                  : risk?.stage_a_level === "normal"
                  ? "Monitoring Active — No Immediate Warning"
                  : "Monitoring Unavailable Until Actual Reading Arrives"}
              </p>
              <p className="text-sm text-white/85 mt-1 leading-relaxed">
                {risk?.clinical_explanation || STRICT_MESSAGES.noReadings}
              </p>
            </div>
          </div>
        </div>

        {/* Status Chips */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs text-white/85">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5">
            <Cpu className="h-3.5 w-3.5 text-cyan-brand" />
            {virtualConnected ? "Connected – Virtual Device (HD-CGM 01)" : "No CGM Connected"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5">
            <Volume2 className="h-3.5 w-3.5 text-cyan-brand" />
            Voice alerts: {LANGUAGES.find((l) => l.code === lang)?.label}
          </span>
        </div>

        {/* Large Start / Stop Button */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          {!session ? (
            <Button
              variant="cyan"
              size="xl"
              onClick={() => toggleDriving("start")}
              disabled={busy}
              className="w-full sm:w-auto min-w-[260px]"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
              Start Driving Mode
            </Button>
          ) : (
            <Button
              variant="danger"
              size="xl"
              onClick={() => toggleDriving("stop")}
              disabled={busy}
              className="w-full sm:w-auto min-w-[260px] border-2 border-white/40"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Square className="h-5 w-5" />}
              Stop Driving Mode
            </Button>
          )}
          <Link href="/emergency" className="w-full sm:w-auto">
            <Button
              variant="outline"
              size="xl"
              className="w-full bg-white/10 border-white/25 text-white hover:bg-white/20"
            >
              <PhoneCall className="h-5 w-5" /> Emergency Info
            </Button>
          </Link>
        </div>

        <p className="mt-5 text-center text-xs text-white/65">
          Safety rule: Do not operate this phone while the vehicle is moving. Audio warnings play
          before/when alerts trigger.
        </p>
      </div>

      {/* Audio Preview Controls */}
      <Card>
        <CardContent className="p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-navy-primary">
              Multilingual Audio Safety Prompts (EN / HI / TE / KN)
            </p>
            <p className="text-xs text-slate-500">
              Preview spoken safety advisories before your journey.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => playWarningTest("falling")}>
              <Volume2 className="h-3.5 w-3.5" /> Preview Falling Warning
            </Button>
            <Button variant="outline" size="sm" onClick={() => playWarningTest("low_70")}>
              <Volume2 className="h-3.5 w-3.5" /> Preview Low (&lt;70) Warning
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Session History */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-navy-primary mb-3">Driving Session History</h2>
          {sessions.length === 0 ? (
            <p className="text-sm text-slate-500">No driving sessions recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-4">Started</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Start Glucose</th>
                    <th className="py-2.5 pr-4">Alerts</th>
                    <th className="py-2.5">Device State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessions.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 pr-4 whitespace-nowrap">{formatDateTime(s.started_at)}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={s.status === "active" ? "success" : "neutral"}>
                          {s.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 tabular-nums">
                        {s.start_glucose_mgdl !== undefined ? `${s.start_glucose_mgdl} mg/dL` : "—"}
                      </td>
                      <td className="py-3 pr-4">{s.alerts_triggered}</td>
                      <td className="py-3 text-slate-600 text-xs">{s.device_status_at_start}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
