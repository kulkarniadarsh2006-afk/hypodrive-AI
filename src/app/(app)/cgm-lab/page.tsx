"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FlaskConical, Info, Send, Upload, CheckCircle2, Loader2 } from "lucide-react";
import { VirtualPatchVisual } from "@/components/cgm/VirtualPatchVisual";
import { GlucoseTrendChart } from "@/components/charts/GlucoseCharts";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select } from "@/components/ui";
import { STRICT_MESSAGES } from "@/lib/constants";
import type { GlucoseReading, GlucoseUnit, VirtualCgmDevice } from "@/lib/types";

function localDateTimeNow(): string {
  const now = new Date();
  const off = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - off).toISOString().slice(0, 16);
}

export default function CgmLabPage() {
  const { toast } = useToast();
  const [connected, setConnected] = useState(false);
  const [virtualMeta, setVirtualMeta] = useState<VirtualCgmDevice | null>(null);
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [value, setValue] = useState("");
  const [unit, setUnit] = useState<GlucoseUnit>("mg/dL");
  const [measuredAt, setMeasuredAt] = useState(localDateTimeNow());
  const [notes, setNotes] = useState("");

  const loadLab = useCallback(async () => {
    try {
      const [dRes, gRes] = await Promise.all([
        fetch("/api/devices", { cache: "no-store" }),
        fetch("/api/glucose?hours=24", { cache: "no-store" }),
      ]);
      const [d, g] = await Promise.all([dRes.json(), gRes.json()]);
      setConnected(d.activeConnection?.status === "connected_virtual");
      setVirtualMeta(d.virtualDevices?.[0] ?? null);
      setReadings(g.chartReadings ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLab();
  }, [loadLab]);

  async function sendActualReading(e: React.FormEvent) {
    e.preventDefault();
    if (!connected) {
      toast({
        title: "Connect HD-CGM 01 first",
        description: "Pair the virtual device before routing readings through it.",
        type: "warning",
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/glucose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          value: Number(value),
          unit,
          measured_at: new Date(measuredAt).toISOString(),
          source_id: "virtual_device_entry",
          notes: notes || "Supplied via Virtual CGM Demonstration Laboratory",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Unable to send reading", type: "error" });
        return;
      }
      toast({
        title: "Reading processed through HD-CGM 01 pipeline",
        description: data.alert
          ? `Safety alert triggered: ${data.alert.title}`
          : `Saved ${data.reading.value_mgdl} mg/dL without modification.`,
        type: data.alert?.category === "high_concern" ? "warning" : "success",
      });
      setValue("");
      setNotes("");
      setMeasuredAt(localDateTimeNow());
      await loadLab();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Loading Virtual CGM Lab...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="cyan" className="mb-2">
            <FlaskConical className="h-3.5 w-3.5" /> Demonstration Laboratory
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">
            Virtual CGM Demonstration Lab
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Live presenter workbench: explicitly supply your own actual measurements and watch the
            dashboard, trends, risk rules, and alerts update in real time.
          </p>
        </div>
        {!connected && (
          <Link href="/devices/pair">
            <Button variant="cyan">Pair HD-CGM 01 First</Button>
          </Link>
        )}
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3 text-xs text-amber-900">
        <Info className="h-4.5 w-4.5 shrink-0 mt-0.5 text-amber-600" />
        <p>
          <strong>Strict Zero-Simulation Rule:</strong> This laboratory does NOT auto-generate
          glucose readings every few seconds and never fabricates patient streams. If no new data
          is supplied, HD-CGM 01 remains honestly in the waiting state.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Virtual Patch Status + Entry Form */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Transmit Actual Measurement</CardTitle>
            <CardDescription>
              Route an explicitly entered real reading through HD-CGM 01.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <VirtualPatchVisual
              connected={connected}
              sensorId={virtualMeta?.sensor_identifier || "HD01-VIR-UNPAIRED"}
              attachmentSite={virtualMeta?.attachment_site || "Left Upper Arm"}
              size="md"
            />

            <form onSubmit={sendActualReading} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <Label htmlFor="lab-val">Actual Glucose Value</Label>
                  <Input
                    id="lab-val"
                    type="number"
                    step="0.1"
                    required
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="e.g., 104"
                  />
                </div>
                <div>
                  <Label htmlFor="lab-unit">Unit</Label>
                  <Select
                    id="lab-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as GlucoseUnit)}
                  >
                    <option value="mg/dL">mg/dL</option>
                    <option value="mmol/L">mmol/L</option>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="lab-ts">Exact Measurement Time</Label>
                <Input
                  id="lab-ts"
                  type="datetime-local"
                  required
                  value={measuredAt}
                  onChange={(e) => setMeasuredAt(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="lab-notes">Optional Notes</Label>
                <Input
                  id="lab-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Pre-drive meter check"
                />
              </div>

              <Button
                type="submit"
                variant="cyan"
                size="lg"
                className="w-full"
                disabled={submitting || !connected}
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send Actual Reading Through HD-CGM 01
              </Button>
            </form>

            <Link href="/glucose" className="block">
              <Button variant="outline" className="w-full">
                <Upload className="h-4 w-4" /> Or Import Actual CSV History
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Right: Live Pipeline Output */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Live Pipeline Output (24h Window)</CardTitle>
              <Badge variant={readings.length > 0 ? "success" : "neutral"}>
                {readings.length > 0 ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> {readings.length} actual point(s)
                  </>
                ) : connected ? (
                  "Waiting for data"
                ) : (
                  "Disconnected"
                )}
              </Badge>
            </div>
            <CardDescription>
              Updates immediately whenever you transmit an actual measurement or import a CSV.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <GlucoseTrendChart
              readings={readings}
              height={320}
              emptyMessage={connected ? STRICT_MESSAGES.waitingVirtual : STRICT_MESSAGES.noReadings}
            />
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="font-semibold text-navy-primary">Live Demo Workflow Tips</p>
                <p className="text-slate-600 mt-1">
                  Enter consecutive actual measurements (e.g., 10–15 minutes apart) to demonstrate
                  live rate-of-change calculation and clinical Stage A alerts.
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="font-semibold text-navy-primary">Data Provenance</p>
                <p className="text-slate-600 mt-1">
                  Values entered here are explicitly tagged <strong>Virtual device association</strong>,
                  never misrepresented as real physical CGM sensor readings.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
