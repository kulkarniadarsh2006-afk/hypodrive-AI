"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Stethoscope, Lock, ShieldCheck, Loader2, Activity, Users } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

interface ConsentedDriver {
  id: string;
  full_name: string;
  age: number | null;
  driver_category: string | null;
  diabetes_type: string | null;
  previous_hypo_history: boolean;
  sensor_connected_virtual: boolean;
  reading_count: number;
  latest_glucose: { value_mgdl: number; measured_at: string } | null;
  data_status: string;
  medications: { id: string; generic_name: string; drug_class: string; hypo_risk_level: string; dosage: string; schedule: string }[];
  alerts: { id: string; title: string; category: string; triggered_at: string }[];
  driving_sessions: { id: string; status: string; started_at: string; alerts_triggered: number }[];
}

export default function ClinicianDashboardPage() {
  const { user } = useAuth();
  const [drivers, setDrivers] = useState<ConsentedDriver[]>([]);
  const [restricted, setRestricted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/clinician", { cache: "no-store" });
        const data = await res.json();
        if (res.status === 403) {
          setRestricted(true);
          setErrorMsg(data.error);
          return;
        }
        setDrivers(data.drivers ?? []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Verifying role-based access...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="navy" className="mb-2">
          <Stethoscope className="h-3.5 w-3.5" /> Healthcare Professional Portal
        </Badge>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">
          Consented Driver Monitoring Overview
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Role-based, consent-gated view. Health data is never exposed automatically to employers or fleet managers.
        </p>
      </div>

      {restricted ? (
        <Card>
          <CardContent className="p-8">
            <EmptyState
              icon={<Lock className="h-6 w-6 text-navy-secondary" />}
              title="Authorised Healthcare Professional Role Required"
              description={`${errorMsg} You are currently signed in as "${user?.role?.replace("_", " ")}". Drivers control sharing consent in Privacy & Consent Management.`}
              action={
                <Link href="/privacy">
                  <Button variant="primary">Manage Sharing Consent</Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : drivers.length === 0 ? (
        <Card>
          <CardContent className="p-8">
            <EmptyState
              icon={<Users className="h-6 w-6 text-cyan-dark" />}
              title="No consented drivers yet"
              description="Drivers only appear here after explicitly enabling 'Share with Authorised Healthcare Professional' in their Privacy & Consent settings. No synthetic patient accounts are preloaded."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="rounded-xl border border-emerald-200 bg-status-success-soft p-3.5 text-xs text-[#0F7657] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            Displaying {drivers.length} driver(s) with active explicit clinician-sharing consent.
          </div>

          <div className="grid gap-5">
            {drivers.map((d) => (
              <Card key={d.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle>{d.full_name}</CardTitle>
                      <CardDescription>
                        {d.age ? `Age ${d.age} • ` : ""}
                        {d.driver_category ? `${d.driver_category} driver • ` : ""}
                        {d.diabetes_type ? d.diabetes_type.replace("_", " ") : "Diabetes profile pending"}
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant={d.sensor_connected_virtual ? "cyan" : "neutral"}>
                        {d.sensor_connected_virtual ? "Virtual CGM Connected" : "No Sensor"}
                      </Badge>
                      <Badge variant={d.data_status === "available" ? "success" : "warning"}>
                        {d.data_status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="grid md:grid-cols-3 gap-4 text-sm">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
                      <Activity className="h-3.5 w-3.5" /> Latest Glucose
                    </p>
                    {d.latest_glucose ? (
                      <>
                        <p className="text-2xl font-bold text-navy-primary tabular-nums mt-1">
                          {d.latest_glucose.value_mgdl} mg/dL
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {formatDateTime(d.latest_glucose.measured_at)} ({d.reading_count} total)
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-slate-500 mt-1">No measurements available</p>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500 uppercase">Medication Risk Factors</p>
                    {d.medications.length === 0 ? (
                      <p className="text-xs text-slate-500">None saved</p>
                    ) : (
                      d.medications.map((m) => (
                        <div key={m.id} className="text-xs">
                          <span className="font-semibold text-navy-primary">{m.generic_name}</span>{" "}
                          <span className="text-slate-500">({m.dosage})</span>{" "}
                          <Badge
                            variant={m.hypo_risk_level === "high" ? "danger" : m.hypo_risk_level === "moderate" ? "warning" : "success"}
                            className="text-[10px] px-1.5 py-0"
                          >
                            {m.hypo_risk_level}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <p className="text-xs font-semibold text-slate-500 uppercase">Recent Safety Summary</p>
                    <p className="text-xs text-slate-700">Alerts recorded: <strong>{d.alerts.length}</strong></p>
                    <p className="text-xs text-slate-700">Driving sessions: <strong>{d.driving_sessions.length}</strong></p>
                    <p className="text-xs text-slate-700">
                      Previous hypo history: <strong>{d.previous_hypo_history ? "Yes" : "No / Unknown"}</strong>
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
