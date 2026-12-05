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
 * Primary action buttons: crisp Warm White (#F5F1E8) with Deep Ink text
 * sweeping left-to-right into Golden Orange (#F2A900) on hover, with satisfying
 * pressed depth (#B87500). Secondary/ghost buttons remain clean and understated.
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
    "group relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2A900] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer";

  const variants: Record<ButtonVariant, string> = {
    primary:
      "overflow-hidden bg-[#F5F1E8] text-[#0A0A09] border border-[#F5F1E8] hover:border-[#F2A900] active:border-[#B87500]",
    secondary:
      "bg-transparent text-[#D6D2C7] border-0 hover:-translate-y-0.5 hover:bg-transparent hover:text-[#FFFFFF] active:translate-y-0 active:text-[#FFBD45] disabled:hover:translate-y-0",
    ghost:
      "bg-transparent text-[#A5A195] border border-transparent hover:text-[#FFFFFF]",
    danger:
      "bg-transparent text-[#FCA5A5] border border-[#E65B48]/50 hover:bg-[#E65B48]/15 hover:text-white",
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
          className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-active:bg-[#B87500] group-disabled:scale-x-0"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
        {variant === "secondary" && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 left-0 right-0 h-[1.5px] origin-right scale-x-0 bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-disabled:scale-x-0"
          />
        )}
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
    neutral: "bg-[#1B1A16] text-[#C5C0B4] border-[#302D25]",
    violet: "bg-[#F2A900]/12 text-[#FFBD45] border-[#F2A900]/35",
    copper: "bg-[#F2A900]/12 text-[#FFBD45] border-[#F2A900]/35",
    success: "bg-[#25B47A]/12 text-[#6EE7B7] border-[#25B47A]/35",
    warning: "bg-[#E9A23B]/12 text-[#FCD34D] border-[#E9A23B]/35",
    error: "bg-[#E65B48]/12 text-[#FCA5A5] border-[#E65B48]/35",
    observed: "bg-[#25B47A]/12 text-[#6EE7B7] border-[#25B47A]/30",
    reconstructed: "bg-[#E9A23B]/12 text-[#FCD34D] border-[#E9A23B]/30",
    assumed: "bg-[#6DA9D8]/12 text-[#93C5FD] border-[#6DA9D8]/30",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium leading-5 ${styles[tone]} ${className}`}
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
      className={`rounded-xl border border-[#302D25] bg-[#12120F]/94 transition-all duration-200 hover:border-[#464135] ${className}`}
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
      className={`flex items-center gap-1 overflow-x-auto border-b border-[#302D25] ${className}`}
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
                ? "text-[#FFFFFF]"
                : "text-[#A5A195] hover:text-[#F5F1E8]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {item.label}
              {item.count !== undefined && (
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
                    active
                      ? "bg-[#F2A900]/18 text-[#FFBD45]"
                      : "bg-[#1B1A16] text-[#A5A195]"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </span>
            {active && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#F2A900]" />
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
      className="mb-4 flex items-center gap-1.5 text-xs text-[#A5A195]"
    >
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#52526B]" />}
          {item.href ? (
            <Link
              href={item.href}
              className="transition-colors hover:text-[#F5F1E8]"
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
      className={`group relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-transparent px-2.5 py-1 text-xs text-[#B8C4CF] transition-all duration-200 hover:-translate-y-0.5 hover:text-white active:translate-y-0 cursor-pointer ${className}`}
    >
      <span className="relative inline-flex items-center gap-1.5">
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#25B47A]" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            {label && <span>{label}</span>}
          </>
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1 left-0 right-0 h-[1.5px] origin-right scale-x-0 bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
        />
      </span>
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
      className="flex items-start gap-3 rounded-xl border border-[#E65B48]/35 bg-[#E65B48]/10 p-4 text-sm text-[#FECACA]"
    >
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E65B48]" />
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
    <div className="rounded-xl border border-[#E9A23B]/30 bg-[#E9A23B]/[0.07] p-5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E9A23B]" />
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
  mascot,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  mascot?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#302D25] bg-[#12120F]/90 px-6 py-12 text-center">
      {mascot ? (
        <div className="mb-3">{mascot}</div>
      ) : icon ? (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#38342B] bg-[#1B1A16] text-[#F2A900]">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[#F5F1E8]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#A5A195]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function truncateHex(hex: string, head = 10, tail = 6): string {
  if (!hex || hex.length <= head + tail + 2) return hex;
  return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
}
