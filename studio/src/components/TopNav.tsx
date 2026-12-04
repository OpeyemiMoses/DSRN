"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, Settings, Wallet, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { XLayerMark } from "@/components/PartnerLogos";
import { Button, truncateHex } from "@/components/ui";
import { useStudio } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/studio", label: "Studio" },
  { href: "/capsules", label: "Capsules" },
  { href: "/replay", label: "Replay" },
  { href: "/verify", label: "Verify" },
  { href: "/registry", label: "Registry" },
  { href: "/docs", label: "Docs" },
] as const;

/**
 * Signature DSRN Navigation:
 * - Starts as a clean, full-width horizontal header at y = 0.
 * - Smoothly transforms into a compact, centered floating pill navigation container
 *   when scrolling (`scrollY > 24`), shared seamlessly between the landing page and app.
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

  return (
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
              <Button size="sm" className={scrolled ? "rounded-full px-4" : ""}>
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

        {/* Mobile menu trigger */}
        <button
          type="button"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#302D25] bg-[#12120F] text-[#F5F1E8] lg:hidden cursor-pointer"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" />
          ) : (
            <Menu className="h-4 w-4" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-5xl rounded-2xl border border-[#302D25] bg-[#12120F]/96 px-4 py-4 shadow-[0_18px_48px_rgba(0,0,0,0.65)] backdrop-blur-md lg:hidden">
          <div className="mb-3 flex items-center justify-between border-b border-[#302D25] pb-3 font-mono text-xs text-[#F5F1E8]">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <XLayerMark size={13} className="text-[#F5F1E8]" />
              X Layer 196
            </span>
            {status?.network.blockNumber && (
              <span className="text-[#25B47A]">
                #{status.network.blockNumber}
              </span>
            )}
          </div>

          <nav className="grid gap-1">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? "bg-[#1B1A16] text-[#FFFFFF]"
                      : "text-[#A5A195] hover:text-[#FFFFFF]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/settings"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#A5A195] hover:text-[#FFFFFF]"
            >
              Settings
            </Link>
          </nav>

          <div className="mt-4 border-t border-[#302D25] pt-3">
            {isLanding ? (
              <Link
                href="/studio"
                onClick={() => setMobileOpen(false)}
                className="block"
              >
                <Button className="w-full">Launch Studio</Button>
              </Link>
            ) : walletAddress ? (
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-[#FFBD45]">
                  {truncateHex(walletAddress, 8, 6)} (Chain{" "}
                  {walletChainId ?? "?"})
                </span>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    disconnectWallet();
                    setMobileOpen(false);
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Disconnect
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
        </div>
      )}
    </header>
  );
}
