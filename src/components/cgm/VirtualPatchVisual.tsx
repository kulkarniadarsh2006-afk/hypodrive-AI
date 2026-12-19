"use client";

import React from "react";
import { Wifi, BatteryCharging, Cpu } from "lucide-react";
import { cn } from "@/lib/utils";

interface VirtualPatchVisualProps {
  connected: boolean;
  pairing?: boolean;
  sensorId?: string;
  simulatedBatteryPct?: number;
  attachmentSite?: string;
  size?: "md" | "lg";
  className?: string;
}

/**
 * Interactive visual representation of HD-CGM 01 — HypoDrive Virtual Glucose Sensor.
 * Explicitly labelled as a VIRTUAL / SIMULATED software device.
 */
export function VirtualPatchVisual({
  connected,
  pairing = false,
  sensorId = "HD01-VIR-UNPAIRED",
  simulatedBatteryPct = 100,
  attachmentSite = "Left Upper Arm",
  size = "lg",
  className,
}: VirtualPatchVisualProps) {
  const dim = size === "lg" ? "h-56 w-56 sm:h-64 sm:w-64" : "h-44 w-44";

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div className={cn("relative flex items-center justify-center", dim)}>
        {/* Animated pairing or connected soft ring */}
        {(pairing || connected) && (
          <>
            <span
              className={cn(
                "absolute inset-2 rounded-full border-2 animate-soft-ring",
                pairing ? "border-cyan-brand" : "border-status-success/50"
              )}
            />
            <span
              className={cn(
                "absolute inset-7 rounded-full border",
                pairing ? "border-cyan-brand/60 animate-soft-ring" : "border-cyan-brand/30"
              )}
              style={{ animationDelay: "0.7s" }}
            />
          </>
        )}

        {/* Outer medical adhesive ring */}
        <div
          className={cn(
            "relative flex items-center justify-center rounded-full shadow-xl transition-all duration-500",
            size === "lg" ? "h-48 w-48 sm:h-52 sm:w-52" : "h-36 w-36",
            "bg-gradient-to-br from-white via-slate-50 to-slate-200 ring-1 ring-slate-300/80"
          )}
        >
          {/* Adhesive texture dashed subtle edge */}
          <div className="absolute inset-2 rounded-full border border-dashed border-slate-300/90" />

          {/* Inner circular medical wearable body */}
          <div
            className={cn(
              "relative flex flex-col items-center justify-center rounded-full bg-gradient-to-br from-navy-primary via-navy-secondary to-[#0D1E31] text-white shadow-inner ring-4 ring-white",
              size === "lg" ? "h-36 w-36 sm:h-40 sm:w-40" : "h-28 w-28"
            )}
          >
            {/* Cyan status arc */}
            <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="4"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={connected ? "#20C7C9" : pairing ? "#F2A93B" : "#475569"}
                strokeWidth="4"
                strokeDasharray="326.7"
                strokeDashoffset={connected ? "80" : pairing ? "160" : "260"}
                strokeLinecap="round"
                className="transition-all duration-700"
              />
            </svg>

            {/* Center sensor LED indicator */}
            <div className="relative z-10 flex flex-col items-center text-center px-2">
              <span
                className={cn(
                  "mb-1.5 inline-flex h-2.5 w-2.5 rounded-full shadow-sm",
                  pairing
                    ? "bg-status-warning animate-pulse"
                    : connected
                    ? "bg-status-success shadow-[0_0_10px_#16A77A]"
                    : "bg-slate-500"
                )}
              />
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-brand">
                HD-CGM 01
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-white/90">
                {pairing ? "Pairing..." : connected ? "Connected" : "Standby"}
              </span>
              <span className="mt-1 rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-200">
                Virtual
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Simulated Metadata Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] text-navy-primary">
          <Cpu className="h-3 w-3 text-cyan-dark" />
          {sensorId}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px]">
          <BatteryCharging className="h-3 w-3 text-status-success" />
          {simulatedBatteryPct}% (simulated)
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px]">
          <Wifi className="h-3 w-3 text-navy-secondary" />
          {attachmentSite}
        </span>
      </div>
    </div>
  );
}
