import type {
  GlucoseAnalyticsSummary,
  GlucoseReading,
  GlucoseUnit,
  TrendDirection,
} from "./types";
import { CLINICAL_THRESHOLDS, STRICT_MESSAGES } from "./constants";

export function toMgDl(value: number, unit: GlucoseUnit): number {
  if (unit === "mmol/L") return Number((value * 18.0182).toFixed(1));
  return Number(value.toFixed(1));
}

export function sortReadingsAsc(readings: GlucoseReading[]): GlucoseReading[] {
  return [...readings].sort(
    (a, b) => new Date(a.measured_at).getTime() - new Date(b.measured_at).getTime()
  );
}

export function sortReadingsDesc(readings: GlucoseReading[]): GlucoseReading[] {
  return [...readings].sort(
    (a, b) => new Date(b.measured_at).getTime() - new Date(a.measured_at).getTime()
  );
}

export function filterReadingsByHours(readings: GlucoseReading[], hours: number): GlucoseReading[] {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  return sortReadingsAsc(
    readings.filter((r) => new Date(r.measured_at).getTime() >= cutoff)
  );
}

export function isReadingOutdated(
  latest: GlucoseReading | null,
  staleThresholdMinutes: number = CLINICAL_THRESHOLDS.defaultStaleMinutes
): boolean {
  if (!latest) return false;
  const ageMin = (Date.now() - new Date(latest.measured_at).getTime()) / 60000;
  return ageMin > staleThresholdMinutes;
}

export function computeTrend(
  readings: GlucoseReading[],
  maxGapMinutes: number = CLINICAL_THRESHOLDS.defaultStaleMinutes
): { ratePerMin: number | null; direction: TrendDirection; arrow: string; label: string } {
  const sorted = sortReadingsAsc(readings);
  if (sorted.length < 2) {
    return { ratePerMin: null, direction: "unavailable", arrow: "—", label: "Insufficient data for trend" };
  }
  const latest = sorted[sorted.length - 1];
  const prev = sorted[sorted.length - 2];
  const deltaMin =
    (new Date(latest.measured_at).getTime() - new Date(prev.measured_at).getTime()) / 60000;

  if (deltaMin <= 0 || deltaMin > maxGapMinutes) {
    return {
      ratePerMin: null,
      direction: "unavailable",
      arrow: "—",
      label: "Gap between readings too large for rate-of-change trend",
    };
  }

  const roc = Number(((latest.value_mgdl - prev.value_mgdl) / deltaMin).toFixed(3));
  if (roc >= 2.0) return { ratePerMin: roc, direction: "rising_fast", arrow: "↑↑", label: "Rising rapidly" };
  if (roc >= 1.0) return { ratePerMin: roc, direction: "rising", arrow: "↑", label: "Rising" };
  if (roc <= -2.0) return { ratePerMin: roc, direction: "falling_fast", arrow: "↓↓", label: "Falling rapidly" };
  if (roc <= -1.0) return { ratePerMin: roc, direction: "falling", arrow: "↓", label: "Falling" };
  return { ratePerMin: roc, direction: "stable", arrow: "→", label: "Stable" };
}

export function computeAnalytics(
  readings: GlucoseReading[],
  targetLow: number = CLINICAL_THRESHOLDS.level1HypoMgdl,
  targetHigh: number = CLINICAL_THRESHOLDS.targetHighMgdl
): GlucoseAnalyticsSummary {
  const sorted = sortReadingsAsc(readings);
  const count = sorted.length;

  if (count === 0) {
    return {
      reading_count: 0,
      sufficient_for_average: false,
      sufficient_for_tir: false,
      sufficient_for_variability: false,
      average_mgdl: null,
      min_mgdl: null,
      max_mgdl: null,
      std_dev_mgdl: null,
      cv_percent: null,
      time_in_range_pct: null,
      below_70_count: 0,
      below_54_count: 0,
      above_180_count: 0,
      in_range_count: 0,
      rising_transitions: 0,
      falling_transitions: 0,
      message: STRICT_MESSAGES.noReadings,
    };
  }

  const vals = sorted.map((r) => r.value_mgdl);
  const below54 = vals.filter((v) => v < CLINICAL_THRESHOLDS.level2HypoMgdl).length;
  const below70 = vals.filter((v) => v < targetLow).length;
  const above180 = vals.filter((v) => v > targetHigh).length;
  const inRange = vals.filter((v) => v >= targetLow && v <= targetHigh).length;

  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const sufficientAvg = count >= 2;
  const sufficientTir = count >= 3;
  const sufficientVar = count >= 3;

  const mean = vals.reduce((a, b) => a + b, 0) / count;
  const variance =
    count >= 2
      ? vals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (count - 1)
      : 0;
  const stdDev = Math.sqrt(variance);

  let rising = 0;
  let falling = 0;
  for (let i = 1; i < vals.length; i++) {
    const diff = vals[i] - vals[i - 1];
    if (diff >= 5) rising++;
    if (diff <= -5) falling++;
  }

  return {
    reading_count: count,
    sufficient_for_average: sufficientAvg,
    sufficient_for_tir: sufficientTir,
    sufficient_for_variability: sufficientVar,
    average_mgdl: sufficientAvg ? Number(mean.toFixed(1)) : null,
    min_mgdl: Number(min.toFixed(1)),
    max_mgdl: Number(max.toFixed(1)),
    std_dev_mgdl: sufficientVar ? Number(stdDev.toFixed(1)) : null,
    cv_percent: sufficientVar && mean > 0 ? Number(((stdDev / mean) * 100).toFixed(1)) : null,
    time_in_range_pct: sufficientTir ? Number(((inRange / count) * 100).toFixed(1)) : null,
    below_70_count: below70,
    below_54_count: below54,
    above_180_count: above180,
    in_range_count: inRange,
    rising_transitions: rising,
    falling_transitions: falling,
    message: sufficientTir
      ? `Calculated strictly from ${count} actual user-supplied measurement(s).`
      : `Only ${count} actual measurement(s) available. Enter or import more actual readings for Time in Range and variability metrics.`,
  };
}

// =============================================================================
// CSV Parsing, Validation & Duplicate Detection (preserves original values)
// =============================================================================
export interface ParsedCsvRow {
  rowNumber: number;
  measured_at: string;
  original_value: number;
  original_unit: GlucoseUnit;
  value_mgdl: number;
  device_identifier?: string;
  notes?: string;
  status: "valid" | "duplicate" | "invalid";
  error?: string;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseGlucoseCsv(
  csvText: string,
  existingReadings: GlucoseReading[] = []
): { rows: ParsedCsvRow[]; headerError?: string } {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      rows: [],
      headerError:
        "CSV must include a header row and at least one data row (columns: timestamp, glucose, unit, source/device, notes).",
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const tsIdx = headers.findIndex((h) =>
    ["timestamp", "measured_at", "datetime", "date_time", "time", "date"].includes(h)
  );
  const valIdx = headers.findIndex((h) =>
    ["glucose", "glucose_value", "value", "reading", "bg", "glucose_mgdl", "glucose_mg_dl"].includes(h)
  );
  const unitIdx = headers.findIndex((h) => ["unit", "units"].includes(h));
  const devIdx = headers.findIndex((h) =>
    ["device", "device_id", "device_identifier", "source"].includes(h)
  );
  const notesIdx = headers.findIndex((h) => ["notes", "note", "comment"].includes(h));

  if (tsIdx === -1 || valIdx === -1) {
    return {
      rows: [],
      headerError:
        "Required columns missing. Include at minimum a timestamp column (e.g., timestamp) and a glucose value column (e.g., glucose).",
    };
  }

  const existingKeys = new Set(
    existingReadings.map(
      (r) => `${new Date(r.measured_at).toISOString()}|${r.original_value}|${r.original_unit}`
    )
  );
  const seenInBatch = new Set<string>();
  const rows: ParsedCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const rawTs = cols[tsIdx] ?? "";
    const rawVal = cols[valIdx] ?? "";
    const rawUnit = unitIdx >= 0 ? (cols[unitIdx] ?? "mg/dL").trim() : "mg/dL";
    const dev = devIdx >= 0 ? cols[devIdx]?.trim() || undefined : undefined;
    const notes = notesIdx >= 0 ? cols[notesIdx]?.trim() || undefined : undefined;

    const parsedDate = new Date(rawTs);
    if (!rawTs || Number.isNaN(parsedDate.getTime())) {
      rows.push({
        rowNumber: i + 1,
        measured_at: rawTs,
        original_value: Number.NaN,
        original_unit: "mg/dL",
        value_mgdl: Number.NaN,
        device_identifier: dev,
        notes,
        status: "invalid",
        error: `Invalid timestamp "${rawTs}"`,
      });
      continue;
    }

    const numVal = Number(rawVal);
    if (!rawVal || Number.isNaN(numVal) || !Number.isFinite(numVal) || numVal <= 0) {
      rows.push({
        rowNumber: i + 1,
        measured_at: parsedDate.toISOString(),
        original_value: Number.NaN,
        original_unit: "mg/dL",
        value_mgdl: Number.NaN,
        device_identifier: dev,
        notes,
        status: "invalid",
        error: `Invalid glucose value "${rawVal}"`,
      });
      continue;
    }

    const normUnit = rawUnit.toLowerCase();
    let unit: GlucoseUnit;
    if (!normUnit || normUnit === "mg/dl" || normUnit === "mgdl") {
      unit = "mg/dL";
    } else if (normUnit === "mmol/l" || normUnit === "mmol") {
      unit = "mmol/L";
    } else {
      rows.push({
        rowNumber: i + 1,
        measured_at: parsedDate.toISOString(),
        original_value: numVal,
        original_unit: "mg/dL",
        value_mgdl: Number.NaN,
        device_identifier: dev,
        notes,
        status: "invalid",
        error: `Unsupported unit "${rawUnit}" (use mg/dL or mmol/L)`,
      });
      continue;
    }

    const valueMgdl = toMgDl(numVal, unit);
    if (valueMgdl < 15 || valueMgdl > 900) {
      rows.push({
        rowNumber: i + 1,
        measured_at: parsedDate.toISOString(),
        original_value: numVal,
        original_unit: unit,
        value_mgdl: valueMgdl,
        device_identifier: dev,
        notes,
        status: "invalid",
        error: `Value out of physiologically plausible bounds (${valueMgdl} mg/dL)`,
      });
      continue;
    }

    const iso = parsedDate.toISOString();
    const dedupKey = `${iso}|${numVal}|${unit}`;
    if (existingKeys.has(dedupKey) || seenInBatch.has(dedupKey)) {
      rows.push({
        rowNumber: i + 1,
        measured_at: iso,
        original_value: numVal,
        original_unit: unit,
        value_mgdl: valueMgdl,
        device_identifier: dev,
        notes,
        status: "duplicate",
        error: "Duplicate timestamp and glucose measurement",
      });
      continue;
    }

    seenInBatch.add(dedupKey);
    rows.push({
      rowNumber: i + 1,
      measured_at: iso,
      original_value: numVal,
      original_unit: unit,
      value_mgdl: valueMgdl,
      device_identifier: dev,
      notes,
      status: "valid",
    });
  }

  return { rows };
}
