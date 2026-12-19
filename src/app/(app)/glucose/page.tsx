"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Droplets,
  Plus,
  Upload,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Loader2,
  Clock,
} from "lucide-react";
import { GlucoseTrendChart } from "@/components/charts/GlucoseCharts";
import { useToast } from "@/components/providers/ToastProvider";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Label,
  Select,
} from "@/components/ui";
import { DATA_SOURCE_LABELS, STRICT_MESSAGES } from "@/lib/constants";
import type { GlucoseImportBatch, GlucoseReading, GlucoseUnit } from "@/lib/types";
import { formatDateTime, timeAgo } from "@/lib/utils";

function localDateTimeNow(): string {
  const now = new Date();
  const off = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - off).toISOString().slice(0, 16);
}

interface CsvPreviewRow {
  rowNumber: number;
  measured_at: string;
  original_value: number;
  original_unit: string;
  value_mgdl: number;
  status: "valid" | "duplicate" | "invalid";
  error?: string;
}

export default function GlucoseMonitorPage() {
  const { toast } = useToast();
  const [hours, setHours] = useState<number>(24);
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [chartReadings, setChartReadings] = useState<GlucoseReading[]>([]);
  const [latest, setLatest] = useState<GlucoseReading | null>(null);
  const [dataStatus, setDataStatus] = useState("no_readings");
  const [statusMessage, setStatusMessage] = useState(STRICT_MESSAGES.noReadings);
  const [trend, setTrend] = useState({ ratePerMin: null as number | null, direction: "unavailable", arrow: "—", label: "Unavailable" });
  const [virtualConnected, setVirtualConnected] = useState(false);
  const [batches, setBatches] = useState<GlucoseImportBatch[]>([]);
  const [loading, setLoading] = useState(true);

  // Manual Entry State
  const [val, setVal] = useState("");
  const [unit, setUnit] = useState<GlucoseUnit>("mg/dL");
  const [measuredAt, setMeasuredAt] = useState(localDateTimeNow());
  const [sourceId, setSourceId] = useState<"manual_entry" | "virtual_device_entry">("manual_entry");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // CSV Import State
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState("");
  const [deviceIdentifier, setDeviceIdentifier] = useState("");
  const [preview, setPreview] = useState<{
    summary: { total_rows: number; valid_rows: number; duplicate_rows: number; invalid_rows: number };
    rows: CsvPreviewRow[];
  } | null>(null);
  const [importing, setImporting] = useState(false);

  const loadData = useCallback(async (selectedHours: number) => {
    try {
      const res = await fetch(`/api/glucose?hours=${selectedHours}`, { cache: "no-store" });
      const data = await res.json();
      setReadings(data.readings ?? []);
      setChartReadings(data.chartReadings ?? []);
      setLatest(data.latest ?? null);
      setDataStatus(data.dataStatus ?? "no_readings");
      setStatusMessage(data.statusMessage ?? STRICT_MESSAGES.noReadings);
      setTrend(data.trend ?? { ratePerMin: null, direction: "unavailable", arrow: "—", label: "Unavailable" });
      setVirtualConnected(Boolean(data.activeVirtualConnected));
      setBatches(data.importBatches ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(hours);
  }, [hours, loadData]);

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/glucose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          value: Number(val),
          unit,
          measured_at: new Date(measuredAt).toISOString(),
          source_id: sourceId,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Could not save reading", type: "error" });
        return;
      }
      toast({
        title: `Saved ${data.reading.original_value} ${data.reading.original_unit}`,
        description: data.alert ? `Alert triggered: ${data.alert.title}` : "Dashboard and risk assessment updated.",
        type: data.alert?.category === "high_concern" ? "warning" : "success",
      });
      setVal("");
      setNotes("");
      setMeasuredAt(localDateTimeNow());
      await loadData(hours);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/glucose?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Reading deleted", type: "info" });
      loadData(hours);
    }
  }

  function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setPreview(null);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result ?? ""));
    };
    reader.readAsText(file);
  }

  async function previewCsv() {
    if (!csvText.trim()) return;
    setImporting(true);
    try {
      const res = await fetch("/api/glucose/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "preview",
          file_name: fileName || "uploaded-glucose.csv",
          csv_text: csvText,
          device_identifier: deviceIdentifier,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "CSV validation failed", type: "error" });
        return;
      }
      setPreview(data);
    } finally {
      setImporting(false);
    }
  }

  async function confirmImport() {
    if (!csvText.trim()) return;
    setImporting(true);
    try {
      const res = await fetch("/api/glucose/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "confirm",
          file_name: fileName || "uploaded-glucose.csv",
          csv_text: csvText,
          device_identifier: deviceIdentifier,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Import failed", type: "error" });
        return;
      }
      toast({
        title: `Imported ${data.batch.imported_rows} actual reading(s)`,
        description: `${data.batch.duplicate_rows} duplicate(s) skipped, ${data.batch.invalid_rows} invalid row(s) ignored.`,
        type: "success",
      });
      setPreview(null);
      setCsvText("");
      setFileName("");
      await loadData(hours);
    } finally {
      setImporting(false);
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Loading glucose monitor...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">Glucose Monitoring</h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter actual readings manually or import your own CSV history. Original values are never modified.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={virtualConnected ? "cyan" : "neutral"}>
            {virtualConnected ? "Connected – Virtual Device" : "No CGM Connected"}
          </Badge>
          <Badge variant={dataStatus === "available" ? "success" : dataStatus === "outdated" ? "warning" : "neutral"}>
            {dataStatus === "available"
              ? "Data Available"
              : dataStatus === "outdated"
              ? "Outdated"
              : "No Readings"}
          </Badge>
        </div>
      </div>

      {/* Summary & Trend Chart */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-3">
                {latest ? (
                  <>
                    <span className="text-3xl font-bold tabular-nums">{latest.value_mgdl} mg/dL</span>
                    <span className="text-xl text-cyan-dark font-bold">{trend.arrow}</span>
                  </>
                ) : (
                  <span>No glucose measurements available</span>
                )}
              </CardTitle>
              <CardDescription>
                {latest ? (
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    <Clock className="h-3.5 w-3.5" /> {formatDateTime(latest.measured_at)} ({timeAgo(latest.measured_at)}) •{" "}
                    {DATA_SOURCE_LABELS[latest.source_id]} • Trend: {trend.label}
                    {trend.ratePerMin !== null ? ` (${trend.ratePerMin} mg/dL/min)` : ""}
                  </span>
                ) : (
                  statusMessage
                )}
              </CardDescription>
            </div>
            {/* Time window buttons */}
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {[1, 3, 6, 12, 24].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHours(h)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    hours === h ? "bg-navy-primary text-white shadow-sm" : "text-slate-600 hover:text-navy-primary"
                  }`}
                >
                  {h}h
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <GlucoseTrendChart
            readings={chartReadings}
            height={290}
            emptyMessage={`No actual glucose readings found in the last ${hours} hour(s). ${statusMessage}`}
          />
        </CardContent>
      </Card>

      {/* Two-Column Input Panels: Manual Entry + CSV Import */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* A. Manual Glucose Entry */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-cyan-dark" /> Manual Glucose Entry
            </CardTitle>
            <CardDescription>
              Saved with exact timestamp and unit. Never presented as continuous physical CGM data.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label htmlFor="m-val">Actual Glucose Measurement *</Label>
                  <Input
                    id="m-val"
                    type="number"
                    step="0.1"
                    required
                    value={val}
                    onChange={(e) => setVal(e.target.value)}
                    placeholder="e.g., 112"
                  />
                </div>
                <div>
                  <Label htmlFor="m-unit">Unit</Label>
                  <Select id="m-unit" value={unit} onChange={(e) => setUnit(e.target.value as GlucoseUnit)}>
                    <option value="mg/dL">mg/dL</option>
                    <option value="mmol/L">mmol/L</option>
                  </Select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="m-time">Date & Time *</Label>
                  <Input
                    id="m-time"
                    type="datetime-local"
                    required
                    value={measuredAt}
                    onChange={(e) => setMeasuredAt(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="m-src">Measurement Source</Label>
                  <Select
                    id="m-src"
                    value={sourceId}
                    onChange={(e) => setSourceId(e.target.value as "manual_entry" | "virtual_device_entry")}
                  >
                    <option value="manual_entry">Manual entry (personal meter)</option>
                    <option value="virtual_device_entry">Virtual device association (HD-CGM 01)</option>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="m-notes">Optional Notes</Label>
                <Input
                  id="m-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Fasting, post-meal, before starting shift"
                />
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Droplets className="h-4 w-4" />}
                Save Actual Measurement
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* B. CSV Import */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-cyan-dark" /> CSV Glucose History Import
            </CardTitle>
            <CardDescription>
              Upload a CSV with columns: <code>timestamp,glucose,unit,source,notes</code>. Supports
              validation, preview, duplicate detection, and import history.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="csv-file">Choose CSV File</Label>
              <Input
                id="csv-file"
                type="file"
                accept=".csv,text/csv"
                onChange={onFileSelected}
                className="py-2"
              />
            </div>

            <div>
              <Label htmlFor="csv-dev">Optional Source / Device Identifier</Label>
              <Input
                id="csv-dev"
                value={deviceIdentifier}
                onChange={(e) => setDeviceIdentifier(e.target.value)}
                placeholder="e.g., Personal glucometer export"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!csvText.trim() || importing}
                onClick={previewCsv}
              >
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Validate & Preview CSV
              </Button>
              {preview && preview.summary.valid_rows > 0 && (
                <Button
                  type="button"
                  variant="cyan"
                  disabled={importing}
                  onClick={confirmImport}
                >
                  <CheckCircle2 className="h-4 w-4" /> Confirm Import ({preview.summary.valid_rows})
                </Button>
              )}
            </div>

            {preview && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3 text-xs">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="neutral">Total: {preview.summary.total_rows}</Badge>
                  <Badge variant="success">Valid: {preview.summary.valid_rows}</Badge>
                  <Badge variant="warning">Duplicates: {preview.summary.duplicate_rows}</Badge>
                  <Badge variant="danger">Invalid: {preview.summary.invalid_rows}</Badge>
                </div>
                <div className="max-h-40 overflow-y-auto bg-white rounded-lg border border-slate-200">
                  <table className="w-full text-[11px]">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr className="text-left">
                        <th className="p-2">Row</th>
                        <th className="p-2">Timestamp</th>
                        <th className="p-2">Value</th>
                        <th className="p-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {preview.rows.map((r) => (
                        <tr key={r.rowNumber}>
                          <td className="p-2">{r.rowNumber}</td>
                          <td className="p-2 truncate max-w-[120px]">{r.measured_at}</td>
                          <td className="p-2 tabular-nums">
                            {Number.isNaN(r.original_value) ? "—" : `${r.original_value} ${r.original_unit}`}
                          </td>
                          <td className="p-2">
                            {r.status === "valid" ? (
                              <span className="text-status-success font-semibold">Valid</span>
                            ) : (
                              <span className={r.status === "duplicate" ? "text-amber-700" : "text-status-danger"}>
                                {r.status}: {r.error}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {batches.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-navy-primary mb-2">Recent Import History</p>
                <div className="space-y-1.5">
                  {batches.slice(0, 4).map((b) => (
                    <div key={b.id} className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                      <span className="font-medium truncate max-w-[180px]">{b.file_name}</span>
                      <span className="text-slate-500">
                        {b.imported_rows} imported • {b.duplicate_rows} dup • {b.invalid_rows} invalid
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Stored Actual Readings Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Recorded Measurements ({readings.length})</CardTitle>
          <CardDescription>Complete provenance log preserving every original measurement.</CardDescription>
        </CardHeader>
        <CardContent>
          {readings.length === 0 ? (
            <EmptyState
              icon={<AlertTriangle className="h-5 w-5 text-slate-400" />}
              title="No readings stored yet"
              description={STRICT_MESSAGES.noReadings}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-4">Date & Time</th>
                    <th className="py-2.5 pr-4">Original Value</th>
                    <th className="py-2.5 pr-4">Normalized (mg/dL)</th>
                    <th className="py-2.5 pr-4">Source</th>
                    <th className="py-2.5 pr-4">Notes</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {readings.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 whitespace-nowrap">{formatDateTime(r.measured_at)}</td>
                      <td className="py-3 pr-4 tabular-nums font-medium">
                        {r.original_value} {r.original_unit}
                      </td>
                      <td className="py-3 pr-4 tabular-nums font-bold text-navy-primary">
                        {r.value_mgdl} mg/dL
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={r.source_id === "virtual_device_entry" ? "cyan" : "neutral"}>
                          {DATA_SOURCE_LABELS[r.source_id]}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 max-w-xs truncate">{r.notes || "—"}</td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="text-slate-400 hover:text-status-danger p-1"
                          aria-label="Delete reading"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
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
