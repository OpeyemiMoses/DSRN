"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Settings, Wallet, X } from "lucide-react";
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

export function TopNav() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    status,
    statusLoading,
    walletAddress,
    walletChainId,
    connectWallet,
    switchToXLayer,
  } = useStudio();

  const isLanding = pathname === "/";

  return (
    <header className="sticky top-0 z-50 border-b border-[#1B242E] bg-[#070A0D]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Left: DSRN Brand Logo */}
        <div className="shrink-0">
          <Link
            href="/"
            className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359]"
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
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors xl:px-3.5 ${
                  active
                    ? "bg-[#131B22] text-[#EEF2F5]"
                    : "text-[#8A98A6] hover:text-[#EEF2F5]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Unboxed X Layer indicator + Wallet / Launch Studio + Settings */}
        <div className="hidden shrink-0 items-center gap-4 whitespace-nowrap lg:flex">
          <div className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-xs text-[#C9D3DC]">
            <XLayerMark
              size={14}
              className={`shrink-0 ${
                status
                  ? "text-[#EEF2F5]"
                  : statusLoading
                    ? "text-[#F59E0B]"
                    : "text-[#F43F5E]"
              }`}
            />
            <span className="font-medium text-[#EEF2F5]">X Layer 196</span>
            {status?.network.blockNumber && (
              <span className="hidden items-center gap-1.5 xl:inline-flex">
                <span className="text-[#3C4C5C]">·</span>
                <span className="text-[#10D996]">
                  #{status.network.blockNumber}
                </span>
              </span>
            )}
          </div>

          <span
            className="h-4 w-px shrink-0 bg-[#1E2832]"
            aria-hidden="true"
          />

          {isLanding ? (
            <Link href="/studio" className="shrink-0">
              <Button size="sm">Launch Studio</Button>
            </Link>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              {walletAddress ? (
                walletChainId !== 196 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void switchToXLayer()}
                  >
                    Switch to 196
                  </Button>
                ) : (
                  <div className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mono text-xs text-[#E6BA73]">
                    <Wallet className="h-3.5 w-3.5 shrink-0 text-[#D4A359]" />
                    {truncateHex(walletAddress, 6, 4)}
                  </div>
                )
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void connectWallet()}
                >
                  <Wallet className="h-3.5 w-3.5 shrink-0" />
                  <span>Connect</span>
                </Button>
              )}

              <Link
                href="/settings"
                aria-label="Settings"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  pathname === "/settings"
                    ? "bg-[#131B22] text-[#E6BA73]"
                    : "text-[#8A98A6] hover:bg-[#131B22] hover:text-[#EEF2F5]"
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
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1E2832] bg-[#0D1217] text-[#E2E2EE] lg:hidden cursor-pointer"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" />
          ) : (
            <Menu className="h-4 w-4" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#1B2530] bg-[#0A0F14] px-4 py-4 lg:hidden">
          <div className="mb-3 flex items-center justify-between border-b border-[#1D1D2B] pb-3 font-mono text-xs text-[#D4D4E2]">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <XLayerMark size={14} className="text-[#EEF2F5]" />
              X Layer 196
            </span>
            {status?.network.blockNumber && (
              <span className="text-[#10D996]">
                #{status.network.blockNumber}
              </span>
            )}
          </div>

          <nav className="grid gap-1">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href ||
                pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-[#1A1A28] text-white"
                      : "text-[#98A6B3] hover:bg-[#14141F] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/settings"
              onClick={() => setMobileOpen(false)}
              className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                pathname === "/settings"
                  ? "bg-[#1A1A28] text-white"
                  : "text-[#98A6B3] hover:bg-[#14141F] hover:text-white"
              }`}
            >
              Settings
            </Link>
          </nav>

          <div className="mt-3 border-t border-[#1B2530] pt-3">
            {walletAddress ? (
              <div className="flex items-center justify-between font-mono text-xs text-[#F2D196]">
                <span>{truncateHex(walletAddress, 8, 6)}</span>
                {walletChainId !== 196 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void switchToXLayer()}
                  >
                    Switch to 196
                  </Button>
                )}
              </div>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                className="w-full"
                onClick={() => void connectWallet()}
              >
                <Wallet className="h-3.5 w-3.5" />
                Connect Wallet
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
