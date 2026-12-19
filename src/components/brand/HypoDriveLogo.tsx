import React from "react";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "light" | "dark";
  showTagline?: boolean;
}

export function HypoDriveLogo({
  className,
  size = "md",
  variant = "dark",
  showTagline = false,
}: LogoProps) {
  const iconSizes = { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-12 w-12" };
  const textSizes = { sm: "text-base", md: "text-lg", lg: "text-2xl" };

  return (
    <div className={cn("flex items-center gap-3 select-none", className)}>
      <div
        className={cn(
          "relative flex items-center justify-center rounded-xl bg-navy-primary shadow-sm ring-1 ring-white/10 shrink-0",
          iconSizes[size]
        )}
      >
        <svg viewBox="0 0 64 64" className="h-3/4 w-3/4" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="22" stroke="#173B57" strokeWidth="4.5" />
          <path
            d="M32 10a22 22 0 1 1-15.56 6.44"
            stroke="#20C7C9"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M15 33h9l4.2-10 6 19 4.8-9H49"
            stroke="#20C7C9"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="49" cy="33" r="3" fill="#16A77A" />
        </svg>
      </div>
      <div className="leading-tight">
        <div
          className={cn(
            "font-bold tracking-tight",
            textSizes[size],
            variant === "light" ? "text-white" : "text-navy-primary"
          )}
        >
          HypoDrive <span className="text-cyan-brand">AI</span>
        </div>
        {showTagline && (
          <p
            className={cn(
              "text-[11px] font-medium tracking-wide",
              variant === "light" ? "text-slate-300" : "text-slate-500"
            )}
          >
            Predict Early. Drive Safer.
          </p>
        )}
      </div>
    </div>
  );
}
