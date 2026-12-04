"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Copy,
  Loader2,
  ShieldAlert,
} from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

/**
 * Primary buttons start crisp white with dark obsidian ink and sweep
 * left-to-right into electric violet (#8B5CF6) on hover.
 * Secondary and ghost buttons use transparent backgrounds (no heavy fill boxes).
 */
export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}) {
  const base =
    "group relative inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-lg font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer";

  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-[#F4F4F8] text-[#0B0B0F] border border-[#F4F4F8] hover:border-[#8B5CF6] hover:text-white",
    secondary:
      "bg-transparent text-[#E4E4F0] border border-[#2D2D44] hover:border-[#8B5CF6]/70 hover:text-white",
    ghost:
      "bg-transparent text-[#A1A1B5] border border-transparent hover:text-[#F4F4F8]",
    danger:
      "bg-transparent text-[#FCA5A5] border border-[#EF4444]/45 hover:bg-[#EF4444]/15 hover:text-white",
  };

  const sizes: Record<ButtonSize, string> = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-5 text-sm",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {variant === "primary" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#8B5CF6] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-disabled:scale-x-0"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </span>
    </button>
  );
}

export type BadgeTone =
  | "neutral"
  | "violet"
  | "success"
  | "warning"
  | "error"
  | "observed"
  | "reconstructed"
  | "assumed";

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  const styles: Record<BadgeTone, string> = {
    neutral: "bg-[#1A1A26] text-[#C4C4D4] border-[#2C2C40]",
    violet: "bg-[#8B5CF6]/15 text-[#C4B5FD] border-[#8B5CF6]/35",
    success: "bg-[#10B981]/15 text-[#6EE7B7] border-[#10B981]/35",
    warning: "bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/35",
    error: "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/35",
    observed: "bg-[#10B981]/12 text-[#6EE7B7] border-[#10B981]/30",
    reconstructed: "bg-[#F59E0B]/12 text-[#FCD34D] border-[#F59E0B]/30",
    assumed: "bg-[#38BDF8]/12 text-[#7DD3FC] border-[#38BDF8]/30",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium leading-5 ${styles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border border-[#232334] bg-[#111118]/92 backdrop-blur-[2px] transition-colors duration-200 hover:border-[#32324B] ${className}`}
    >
      {children}
    </div>
  );
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className = "",
}: {
  items: ReadonlyArray<{ id: T; label: string; count?: number }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-1 overflow-x-auto border-b border-[#232334] ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative whitespace-nowrap px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              active
                ? "text-[#F4F4F8]"
                : "text-[#A1A1B5] hover:text-[#E2E2EE]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {item.label}
              {item.count !== undefined && (
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
                    active
                      ? "bg-[#8B5CF6]/20 text-[#C4B5FD]"
                      : "bg-[#1A1A24] text-[#8E8EA3]"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </span>
            {active && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#8B5CF6]" />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: ReadonlyArray<{ label: string; href?: string }>;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-4 flex items-center gap-1.5 text-xs text-[#8E8EA3]"
    >
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#52526B]" />}
          {item.href ? (
            <Link
              href={item.href}
              className="transition-colors hover:text-[#F4F4F8]"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-[#D4D4E2]">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function CopyButton({
  value,
  label = "Copy",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in restricted environments
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#2A2A3E] bg-transparent px-2.5 py-1 text-xs text-[#C4C4D4] transition-colors hover:border-[#8B5CF6]/60 hover:text-white cursor-pointer ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#10B981]" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          {label && <span>{label}</span>}
        </>
      )}
    </button>
  );
}

export function ErrorBanner({
  title = "Operation failed",
  message,
}: {
  title?: string;
  message: string;
}) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-4 text-sm text-[#FECACA]"
    >
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
      <div className="min-w-0">
        <div className="font-semibold text-[#FCA5A5]">{title}</div>
        <p className="mt-1 break-words text-xs leading-relaxed text-[#FECACA]/90">
          {message}
        </p>
      </div>
    </div>
  );
}

export function UnavailableState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/[0.07] p-5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-[#FDE68A]">{title}</div>
          <p className="mt-1 text-sm leading-relaxed text-[#D4D4E2]">
            {description}
          </p>
          {action && <div className="mt-4">{action}</div>}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2C2C42] bg-[#111118]/90 px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#2A2A3E] bg-[#161620] text-[#8B5CF6]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#F4F4F8]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#A1A1B5]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function truncateHex(hex: string, head = 10, tail = 6): string {
  if (!hex || hex.length <= head + tail + 2) return hex;
  return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
}
