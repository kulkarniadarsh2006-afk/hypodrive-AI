"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCircle2, AlertTriangle, ShieldCheck, Loader2, Volume2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, EmptyState } from "@/components/ui";
import { speakSafetyAlert } from "@/lib/i18n-alerts";
import type { SafetyAlert } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export default function AlertsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [filter, setFilter] = useState<"all" | "high_concern" | "caution" | "system">("all");
  const [loading, setLoading] = useState(true);

  const loadAlerts = useCallback(async () => {
    try {
      const res = await fetch("/api/alerts", { cache: "no-store" });
      const data = await res.json();
      setAlerts(data.alerts ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  async function acknowledge(id: string) {
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "acknowledge", alert_id: id }),
    });
    if (res.ok) {
      toast({ title: "Alert acknowledged", type: "success" });
      loadAlerts();
    }
  }

  async function requestNotificationPerm() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast({ title: "Notifications unsupported in this browser", type: "warning" });
      return;
    }
    const perm = await Notification.requestPermission();
    toast({
      title: `Browser notification permission: ${perm}`,
      type: perm === "granted" ? "success" : "info",
    });
  }

  const visible = filter === "all" ? alerts : alerts.filter((a) => a.category === filter);

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Loading alert history...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">Alert History</h1>
          <p className="text-sm text-slate-500 mt-1">
            Includes duplicate alert prevention (20-min window), disconnection notices, and stale-reading alerts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={requestNotificationPerm}>
            <Bell className="h-4 w-4" /> Enable Notifications
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => speakSafetyAlert("test", user?.preferred_lang ?? "en")}
          >
            <Volume2 className="h-4 w-4" /> Test Audio Warning
          </Button>
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "all" as const, label: `All (${alerts.length})` },
          { key: "high_concern" as const, label: "High Concern" },
          { key: "caution" as const, label: "Caution" },
          { key: "system" as const, label: "Sensor / System" },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold border transition ${
              filter === f.key
                ? "bg-navy-primary text-white border-navy-primary"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6 text-status-success" />}
          title="No alerts recorded"
          description="Alerts are generated strictly when actual glucose readings, trends, sensor disconnections, or reported symptoms meet safety criteria."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((alert) => (
            <Card key={alert.id}>
              <CardContent className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className={`h-5 w-5 shrink-0 mt-0.5 ${
                      alert.category === "high_concern"
                        ? "text-status-danger"
                        : alert.category === "caution"
                        ? "text-status-warning"
                        : "text-navy-secondary"
                    }`}
                  />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-navy-primary">{alert.title}</h3>
                      <Badge
                        variant={
                          alert.category === "high_concern"
                            ? "danger"
                            : alert.category === "caution"
                            ? "warning"
                            : "neutral"
                        }
                      >
                        {alert.category.replace("_", " ")}
                      </Badge>
                      {alert.is_acknowledged && (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" /> Acknowledged
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-slate-700">{alert.message}</p>
                    {alert.guidance && (
                      <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-2.5 mt-1.5">
                        <strong>Guidance:</strong> {alert.guidance}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 pt-1">
                      Triggered {formatDateTime(alert.triggered_at)}
                      {alert.acknowledged_at ? ` • Acknowledged ${formatDateTime(alert.acknowledged_at)}` : ""}
                    </p>
                  </div>
                </div>
                {!alert.is_acknowledged && (
                  <Button variant="outline" size="sm" onClick={() => acknowledge(alert.id)} className="shrink-0">
                    Acknowledge
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
