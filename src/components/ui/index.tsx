"use client";

import React from "react";
import { cn } from "@/lib/utils";

// Button
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "cyan" | "outline" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg" | "xl";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", disabled, ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-navy-primary text-white hover:bg-navy-secondary shadow-sm disabled:opacity-50",
      secondary:
        "bg-slate-100 text-navy-primary hover:bg-slate-200 border border-slate-200 disabled:opacity-50",
      cyan:
        "bg-cyan-brand text-navy-primary font-semibold hover:bg-cyan-dark hover:text-white shadow-sm disabled:opacity-50",
      outline:
        "bg-white text-navy-primary border border-slate-300 hover:bg-slate-50 hover:border-slate-400 disabled:opacity-50",
      ghost:
        "bg-transparent text-slate-700 hover:bg-slate-100 disabled:opacity-50",
      danger:
        "bg-status-danger text-white hover:bg-red-600 shadow-sm disabled:opacity-50",
      success:
        "bg-status-success text-white hover:bg-emerald-700 shadow-sm disabled:opacity-50",
    };
    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "px-3 py-1.5 text-sm rounded-lg min-h-[36px]",
      md: "px-4 py-2.5 text-sm rounded-xl min-h-[42px]",
      lg: "px-6 py-3 text-base rounded-xl min-h-[48px]",
      xl: "px-7 py-4 text-lg rounded-2xl min-h-[58px]",
    };
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 active:scale-[0.99] disabled:pointer-events-none",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

// Card
export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-slate-200/80 shadow-card",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 sm:p-6 pb-3", className)} {...props} />;
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("text-base sm:text-lg font-semibold text-navy-primary tracking-tight", className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-sm text-slate-500 mt-1", className)} {...props} />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 sm:p-6 pt-3", className)} {...props} />;
}

// Badge
export function Badge({
  className,
  variant = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "neutral" | "navy" | "cyan" | "success" | "warning" | "danger" | "outline";
}) {
  const styles: Record<string, string> = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    navy: "bg-navy-primary text-white border-navy-primary",
    cyan: "bg-cyan-soft text-[#0E7476] border-[#A7ECEC]",
    success: "bg-status-success-soft text-[#0F7657] border-[#B4E8D5]",
    warning: "bg-status-warning-soft text-[#9C650D] border-[#F8D89E]",
    danger: "bg-status-danger-soft text-[#B4232C] border-[#F6C2C6]",
    outline: "bg-white text-slate-600 border-slate-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}

// Input & Label & Select & Textarea
export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("block text-sm font-medium text-navy-primary mb-1.5", className)}
      {...props}
    />
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-primary placeholder:text-slate-400 transition focus:border-cyan-brand focus:outline-none focus:ring-2 focus:ring-cyan-brand/20 min-h-[44px]",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-primary transition focus:border-cyan-brand focus:outline-none focus:ring-2 focus:ring-cyan-brand/20 min-h-[44px]",
      className
    )}
    {...props}
  />
));
Select.displayName = "Select";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-primary placeholder:text-slate-400 transition focus:border-cyan-brand focus:outline-none focus:ring-2 focus:ring-cyan-brand/20",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

// Accessible Switch
export function Switch({
  checked,
  onCheckedChange,
  disabled,
  id,
}: {
  checked: boolean;
  onCheckedChange: (val: boolean) => void;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none disabled:opacity-50",
        checked ? "bg-cyan-brand" : "bg-slate-300"
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-5" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

// Empty State
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-navy-secondary shadow-sm ring-1 ring-slate-200">
        {icon}
      </div>
      <h4 className="text-base font-semibold text-navy-primary">{title}</h4>
      <p className="mt-1.5 max-w-md text-sm text-slate-500 leading-relaxed">{description}</p>
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </div>
  );
}
