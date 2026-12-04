"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  LogOut,
  Menu,
  Search,
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { XLayerMark } from "@/components/PartnerLogos";
import { Button, truncateHex } from "@/components/ui";
import { useStudio } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/studio", label: "Studio" },
  { href: "/workbench", label: "Workbench" },
  { href: "/capsules", label: "Capsules" },
  { href: "/replay", label: "Replay" },
  { href: "/verify", label: "Verify" },
  { href: "/registry", label: "Registry" },
  { href: "/docs", label: "Docs" },
] as const;

/**
 * Signature DSRN Navigation:
 * - Desktop: Full-width horizontal header at y = 0 that smoothly transforms into a
 *   centered floating pill navigation container on scroll (`scrollY > 28`).
 * - Mobile: Hamburger button opens a full-height slide-over Side Navigation Drawer.
 */
export function TopNav() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const {
    status,
    statusLoading,
    walletAddress,
    walletChainId,
    connectWallet,
    disconnectWallet,
    switchToXLayer,
  } = useStudio();

  const isLanding = pathname === "/";

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 28);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile drawer automatically on route navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Escape key & body scroll lock while mobile side drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled ? "px-3 pt-3 sm:px-6" : "px-0 pt-0"
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-between gap-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            scrolled
              ? "h-14 max-w-5xl rounded-full border border-[#302D25] bg-[#12120F]/92 px-4 shadow-[0_14px_42px_rgba(0,0,0,0.58)] backdrop-blur-md sm:px-5"
              : "h-16 max-w-7xl rounded-none border-b border-[#302D25]/70 bg-[#0A0A09]/88 px-4 backdrop-blur-md sm:px-6 lg:px-8"
          }`}
        >
          {/* Left: DSRN Brand Logo */}
          <div className="shrink-0">
            <Link
              href="/"
              className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2A900]"
            >
              <BrandLogo size="sm" />
            </Link>
          </div>

          {/* Center: Spacious single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center justify-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#1B1A16] text-[#FFFFFF]"
                      : "text-[#A5A195] hover:text-[#FFFFFF]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: X Layer readout + Primary CTA / Wallet */}
          <div className="hidden shrink-0 items-center gap-3.5 whitespace-nowrap lg:flex">
            <div className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-xs text-[#F5F1E8]">
              <XLayerMark
                size={13}
                className={`shrink-0 ${
                  status
                    ? "text-[#F5F1E8]"
                    : statusLoading
                      ? "text-[#E9A23B]"
                      : "text-[#E65B48]"
                }`}
              />
              <span className="font-medium">X Layer 196</span>
              {!scrolled && status?.network.blockNumber && (
                <span className="hidden items-center gap-1.5 xl:inline-flex">
                  <span className="text-[#464135]">·</span>
                  <span className="text-[#25B47A]">
                    #{status.network.blockNumber}
                  </span>
                </span>
              )}
            </div>

            <span
              className="h-4 w-px shrink-0 bg-[#302D25]"
              aria-hidden="true"
            />

            {isLanding ? (
              <Link href="/studio" className="shrink-0">
                <Button
                  size="sm"
                  className={scrolled ? "rounded-full px-4" : ""}
                >
                  Launch Studio
                </Button>
              </Link>
            ) : (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new Event("dsrn:open-command-palette"))
                  }
                  title="Quick Command Palette (⌘K)"
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#302D25] bg-[#12120F] px-2.5 font-mono text-[11px] text-[#A5A195] transition-colors hover:border-[#F2A900]/70 hover:text-[#FFFFFF] cursor-pointer"
                >
                  <span>⌘K</span>
                </button>
                {walletAddress ? (
                  <div className="flex shrink-0 items-center gap-1.5">
                    {walletChainId !== 196 ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void switchToXLayer()}
                      >
                        Switch to 196
                      </Button>
                    ) : (
                      <div className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#302D25] bg-[#1B1A16]/80 px-2.5 py-1 font-mono text-xs text-[#FFBD45]">
                        <Wallet className="h-3.5 w-3.5 shrink-0 text-[#F2A900]" />
                        {truncateHex(walletAddress, 6, 4)}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={disconnectWallet}
                      title="Disconnect wallet"
                      aria-label="Disconnect wallet"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#302D25] text-[#A5A195] transition-colors hover:border-[#E65B48]/70 hover:text-[#E65B48] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void connectWallet()}
                    className={scrolled ? "rounded-full" : ""}
                  >
                    <Wallet className="h-3.5 w-3.5 shrink-0" />
                    <span>Connect</span>
                  </Button>
                )}

                <Link
                  href="/settings"
                  aria-label="Settings"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                    pathname === "/settings"
                      ? "bg-[#1B1A16] text-[#F2A900]"
                      : "text-[#A5A195] hover:bg-[#1B1A16] hover:text-[#FFFFFF]"
                  }`}
                >
                  <Settings className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation drawer" : "Open navigation drawer"}
            aria-expanded={mobileOpen}
            aria-controls="dsrn-mobile-sidenav"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#302D25] bg-[#12120F] text-[#F5F1E8] transition-colors hover:border-[#F2A900]/70 lg:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Side Navigation Drawer (outside sticky header) */}
      <div
        className={`fixed inset-0 z-[70] lg:hidden transition-opacity duration-300 ${
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!mobileOpen}
      >
        {/* Backdrop */}
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/72 backdrop-blur-sm"
        />

        {/* Side Nav Panel */}
        <aside
          id="dsrn-mobile-sidenav"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className={`fixed inset-y-0 right-0 z-[80] flex h-[100dvh] w-[300px] max-w-[85vw] flex-col border-l border-[#302D25] bg-[#0D0D0B] shadow-[-24px_0_64px_rgba(0,0,0,0.85)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Drawer Header */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#24221C] px-5">
            <Link href="/" onClick={() => setMobileOpen(false)}>
              <BrandLogo size="sm" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation drawer"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#302D25] bg-[#12120F] text-[#A5A195] transition-colors hover:border-[#F2A900]/70 hover:text-[#FFFFFF] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Live X Layer Telemetry Strip */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#24221C] bg-[#12120F]/70 px-5 py-3 font-mono text-xs">
            <span className="inline-flex items-center gap-2 text-[#F5F1E8]">
              <XLayerMark size={13} className="text-[#F5F1E8]" />
              X Layer 196
            </span>
            {status?.network.blockNumber ? (
              <span className="text-[#25B47A]">
                #{status.network.blockNumber}
              </span>
            ) : (
              <span className="text-[#E9A23B]">Syncing...</span>
            )}
          </div>

          {/* Scrollable Nav Links */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                window.dispatchEvent(new Event("dsrn:open-command-palette"));
              }}
              className="mb-4 flex w-full items-center justify-between rounded-xl border border-[#302D25] bg-[#12120F] px-3.5 py-2.5 text-xs text-[#A5A195] transition-colors hover:border-[#F2A900]/70 hover:text-[#F5F1E8] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="h-3.5 w-3.5 text-[#F2A900]" />
                Quick Jump &amp; Search
              </span>
              <span className="font-mono text-[10px] text-[#787366]">⌘K</span>
            </button>

            <div className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#787366]">
              Navigation
            </div>
            <nav aria-label="Mobile side navigation" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#1B1A16] text-[#FFFFFF]"
                        : "text-[#A5A195] hover:bg-[#141310] hover:text-[#F5F1E8]"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-[#F2A900]"
                      />
                    )}
                    <span>{item.label}</span>
                    <ChevronRight
                      className={`h-3.5 w-3.5 ${
                        active ? "text-[#F2A900]" : "text-[#464135]"
                      }`}
                    />
                  </Link>
                );
              })}

              <Link
                href="/settings"
                onClick={() => setMobileOpen(false)}
                className={`relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  pathname === "/settings"
                    ? "bg-[#1B1A16] text-[#FFFFFF]"
                    : "text-[#A5A195] hover:bg-[#141310] hover:text-[#F5F1E8]"
                }`}
              >
                {pathname === "/settings" && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-[#F2A900]"
                  />
                )}
                <span className="inline-flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Settings
                </span>
                <ChevronRight
                  className={`h-3.5 w-3.5 ${
                    pathname === "/settings"
                      ? "text-[#F2A900]"
                      : "text-[#464135]"
                  }`}
                />
              </Link>
            </nav>
          </div>

          {/* Drawer Footer: Primary CTA / Wallet */}
          <div className="shrink-0 border-t border-[#24221C] bg-[#12120F]/80 p-4">
            {isLanding ? (
              <Link
                href="/studio"
                onClick={() => setMobileOpen(false)}
                className="block"
              >
                <Button className="w-full">Launch Studio</Button>
              </Link>
            ) : walletAddress ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 py-2 font-mono text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#FFBD45]">
                    <Wallet className="h-3.5 w-3.5 text-[#F2A900]" />
                    {truncateHex(walletAddress, 8, 6)}
                  </span>
                  <span className="text-[10px] text-[#A5A195]">
                    Chain {walletChainId ?? "?"}
                  </span>
                </div>
                {walletChainId !== 196 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    onClick={() => void switchToXLayer()}
                  >
                    Switch to X Layer (196)
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="danger"
                  className="w-full"
                  onClick={() => {
                    disconnectWallet();
                    setMobileOpen(false);
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Disconnect Wallet
                </Button>
              </div>
            ) : (
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => void connectWallet()}
              >
                <Wallet className="h-4 w-4" />
                Connect Wallet
              </Button>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
