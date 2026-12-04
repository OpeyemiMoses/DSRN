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
 * Primary buttons start crisp Silkscreen White with obsidian ink and sweep
 * left-to-right into ENIG Copper Gold (#D4A359) on hover.
 * Secondary and ghost buttons remain transparent with hairline borders.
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
    "group relative inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-lg font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer";

  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-[#EEF2F5] text-[#070A0D] border border-[#EEF2F5] hover:border-[#D4A359] hover:text-[#070A0D]",
    secondary:
      "bg-transparent text-[#DDE4EB] border border-[#263340] hover:border-[#D4A359]/75 hover:text-[#EEF2F5]",
    ghost:
      "bg-transparent text-[#98A6B3] border border-transparent hover:text-[#EEF2F5]",
    danger:
      "bg-transparent text-[#FDA4AF] border border-[#F43F5E]/45 hover:bg-[#F43F5E]/15 hover:text-white",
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
          className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#D4A359] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-disabled:scale-x-0"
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
  | "copper"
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
    neutral: "bg-[#131B22] text-[#B8C4CF] border-[#25323E]",
    violet: "bg-[#D4A359]/12 text-[#E6BA73] border-[#D4A359]/35",
    copper: "bg-[#D4A359]/12 text-[#E6BA73] border-[#D4A359]/35",
    success: "bg-[#10D996]/12 text-[#5EEAD4] border-[#10D996]/35",
    warning: "bg-[#F59E0B]/12 text-[#FCD34D] border-[#F59E0B]/35",
    error: "bg-[#F43F5E]/12 text-[#FDA4AF] border-[#F43F5E]/35",
    observed: "bg-[#10D996]/10 text-[#5EEAD4] border-[#10D996]/30",
    reconstructed: "bg-[#F59E0B]/10 text-[#FCD34D] border-[#F59E0B]/30",
    assumed: "bg-[#22D3EE]/10 text-[#67E8F9] border-[#22D3EE]/30",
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
      className={`rounded-xl border border-[#1E2832] bg-[#0D1217]/92 backdrop-blur-[2px] transition-colors duration-200 hover:border-[#2C3B4A] ${className}`}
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
      className={`flex items-center gap-1 overflow-x-auto border-b border-[#1E2832] ${className}`}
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
                ? "text-[#EEF2F5]"
                : "text-[#8A98A6] hover:text-[#DDE4EB]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {item.label}
              {item.count !== undefined && (
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
                    active
                      ? "bg-[#D4A359]/18 text-[#E6BA73]"
                      : "bg-[#131B22] text-[#7D8C9A]"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </span>
            {active && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#D4A359]" />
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
      className="mb-4 flex items-center gap-1.5 text-xs text-[#8594A2]"
    >
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#52526B]" />}
          {item.href ? (
            <Link
              href={item.href}
              className="transition-colors hover:text-[#EEF2F5]"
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
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#263340] bg-transparent px-2.5 py-1 text-xs text-[#B8C4CF] transition-colors hover:border-[#D4A359]/70 hover:text-white cursor-pointer ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#10D996]" />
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
      className="flex items-start gap-3 rounded-xl border border-[#F43F5E]/35 bg-[#F43F5E]/10 p-4 text-sm text-[#FECACA]"
    >
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F5E]" />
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
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2C2C42] bg-[#0D1217]/90 px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#263340] bg-[#131B22] text-[#D4A359]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#EEF2F5]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#98A6B3]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function truncateHex(hex: string, head = 10, tail = 6): string {
  if (!hex || hex.length <= head + tail + 2) return hex;
  return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
}
