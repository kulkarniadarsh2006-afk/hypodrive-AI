"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Cpu, Link2, Unlink, CheckCircle2, Info, Loader2, FlaskConical } from "lucide-react";
import { VirtualPatchVisual } from "@/components/cgm/VirtualPatchVisual";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { STRICT_MESSAGES } from "@/lib/constants";
import type { CgmDeviceConnection, VirtualCgmDevice } from "@/lib/types";
import type { CgmProviderDescriptor } from "@/lib/cgm-provider";
import { formatDateTime } from "@/lib/utils";

export default function DevicesPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [activeConnection, setActiveConnection] = useState<CgmDeviceConnection | null>(null);
  const [virtualMeta, setVirtualMeta] = useState<VirtualCgmDevice | null>(null);
  const [providers, setProviders] = useState<CgmProviderDescriptor[]>([]);
  const [readingCount, setReadingCount] = useState(0);

  const loadDevices = useCallback(async () => {
    try {
      const res = await fetch("/api/devices", { cache: "no-store" });
      const data = await res.json();
      setActiveConnection(data.activeConnection ?? null);
      setVirtualMeta(data.virtualDevices?.[0] ?? null);
      setProviders(data.providers ?? []);
      setReadingCount(data.readingCount ?? 0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  async function disconnectVirtual() {
    setBusy(true);
    try {
      const res = await fetch("/api/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect" }),
      });
      if (res.ok) {
        toast({ title: "HD-CGM 01 disconnected", description: "A system disconnection notice was recorded.", type: "info" });
        await loadDevices();
      }
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Loading device registry...
      </div>
    );
  }

  const isConnected = activeConnection?.status === "connected_virtual";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">Device Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your virtual HD-CGM 01 wearable sensor and inspect future physical CGM adapters.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/devices/pair">
            <Button variant="cyan">
              <Link2 className="h-4 w-4" />
              {isConnected ? "Re-open Pairing View" : "Connect Virtual CGM"}
            </Button>
          </Link>
          <Link href="/cgm-lab">
            <Button variant="outline">
              <FlaskConical className="h-4 w-4" /> Virtual CGM Lab
            </Button>
          </Link>
        </div>
      </div>

      {/* Clear Virtual Device Disclosure */}
      <div className="rounded-2xl border border-cyan-brand/35 bg-cyan-soft/60 p-4 flex items-start gap-3 text-sm text-navy-primary">
        <Info className="h-5 w-5 text-cyan-dark shrink-0 mt-0.5" />
        <p>{STRICT_MESSAGES.virtualDisclaimer}</p>
      </div>

      {/* HD-CGM 01 Active Card */}
      <Card>
        <CardContent className="p-6 sm:p-8 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <VirtualPatchVisual
              connected={isConnected}
              sensorId={virtualMeta?.sensor_identifier || "HD01-VIR-UNPAIRED"}
              simulatedBatteryPct={virtualMeta?.simulated_battery_pct ?? 100}
              attachmentSite={virtualMeta?.attachment_site || "Left Upper Arm"}
            />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-navy-primary">
                HD-CGM 01 — HypoDrive Virtual Glucose Sensor
              </h2>
              <Badge variant={isConnected ? "success" : "neutral"}>
                {isConnected ? "Connected – Virtual Device" : "Not Connected"}
              </Badge>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Device Connection</p>
                <p className="font-semibold text-navy-primary mt-0.5">
                  {isConnected ? "Connected – Virtual Device" : "Disconnected"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Glucose Data Availability</p>
                <p className="font-semibold text-navy-primary mt-0.5">
                  {readingCount > 0
                    ? `${readingCount} actual reading(s) stored`
                    : isConnected
                    ? "Waiting for glucose data"
                    : "No readings available"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Digital Sensor ID</p>
                <p className="font-mono font-semibold text-navy-primary mt-0.5">
                  {virtualMeta?.sensor_identifier || "Assigned upon pairing"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Last Paired</p>
                <p className="font-semibold text-navy-primary mt-0.5">
                  {activeConnection?.paired_at ? formatDateTime(activeConnection.paired_at) : "Never"}
                </p>
              </div>
            </div>

            {isConnected && readingCount === 0 && (
              <p className="rounded-xl border border-amber-200 bg-status-warning-soft px-4 py-2.5 text-xs font-medium text-[#9C650D]">
                {STRICT_MESSAGES.waitingVirtual}
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              {isConnected ? (
                <>
                  <Link href="/cgm-lab">
                    <Button variant="primary">Supply Actual Reading via Virtual Lab</Button>
                  </Link>
                  <Button variant="outline" onClick={disconnectVirtual} disabled={busy}>
                    <Unlink className="h-4 w-4" /> Disconnect Virtual Device
                  </Button>
                </>
              ) : (
                <Link href="/devices/pair">
                  <Button variant="cyan" size="lg">
                    <Link2 className="h-4 w-4" /> Connect Virtual CGM
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Extensible CGMProvider Registry */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-cyan-dark" /> Extensible CGMProvider Architecture
          </CardTitle>
          <CardDescription>
            Future adapters for manufacturer-supported physical CGM integrations. No unverified APIs
            or assumptions about third-party Bluetooth access are used.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          {providers.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-navy-primary">{p.displayName}</h3>
                  <p className="text-xs text-slate-500">{p.modelCode}</p>
                </div>
                <Badge variant={p.availability === "available_virtual" ? "cyan" : "outline"}>
                  {p.availability === "available_virtual" ? "Ready (Virtual)" : "Future Adapter"}
                </Badge>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>
              <ul className="space-y-1">
                {p.integrationRequirements.map((req) => (
                  <li key={req} className="text-[11px] text-slate-500 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3 text-slate-400 shrink-0" /> {req}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
