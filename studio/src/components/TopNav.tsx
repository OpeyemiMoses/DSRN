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
    <header className="sticky top-0 z-40 border-b border-[#1D1D2B] bg-[#0B0B0F]/88 backdrop-blur-md">
      {/* True 3-column desktop grid: Left = Logo, Center = Nav Links, Right = Live Chain + Actions */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-8">
        <div className="justify-self-start">
          <Link
            href="/"
            className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            <BrandLogo size="sm" />
          </Link>
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center justify-center gap-1 justify-self-center lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#171724] text-[#F4F4F8]"
                    : "text-[#9A9AB0] hover:text-[#F4F4F8]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-4 justify-self-end lg:flex">
          {/* Clean, borderless X Layer live chain + block indicator with X Layer logo */}
          <div className="inline-flex items-center gap-2 font-mono text-xs text-[#D4D4E2]">
            <XLayerMark
              size={14}
              className={
                status
                  ? "text-[#F4F4F8]"
                  : statusLoading
                    ? "text-[#F59E0B]"
                    : "text-[#EF4444]"
              }
            />
            <span className="font-medium text-[#E8E8F2]">X Layer 196</span>
            {status?.network.blockNumber && (
              <>
                <span className="text-[#44445C]">/</span>
                <span className="text-[#10B981]">
                  #{status.network.blockNumber}
                </span>
              </>
            )}
          </div>

          <span className="h-4 w-px bg-[#232334]" aria-hidden="true" />

          {isLanding ? (
            <Link href="/studio">
              <Button size="sm">Launch Studio</Button>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              {walletAddress ? (
                walletChainId !== 196 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void switchToXLayer()}
                  >
                    Switch to X Layer
                  </Button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#DDD6FE]">
                    <Wallet className="h-3.5 w-3.5 text-[#A855F7]" />
                    {truncateHex(walletAddress, 6, 4)}
                  </div>
                )
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void connectWallet()}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  Connect Wallet
                </Button>
              )}

              <Link
                href="/settings"
                aria-label="Settings"
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  pathname === "/settings"
                    ? "bg-[#1A1A28] text-white"
                    : "text-[#9A9AB0] hover:bg-[#151520] hover:text-white"
                }`}
              >
                <Settings className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#232334] bg-[#111118] text-[#E2E2EE] lg:hidden cursor-pointer"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" />
          ) : (
            <Menu className="h-4 w-4" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#1E1E2D] bg-[#0E0E15] px-4 py-4 lg:hidden">
          <div className="mb-3 flex items-center justify-between border-b border-[#1D1D2B] pb-3 font-mono text-xs text-[#D4D4E2]">
            <span className="inline-flex items-center gap-2">
              <XLayerMark size={14} className="text-[#F4F4F8]" />
              X Layer 196
            </span>
            {status?.network.blockNumber && (
              <span className="text-[#10B981]">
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
                      : "text-[#A1A1B5] hover:bg-[#14141F] hover:text-white"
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
                  : "text-[#A1A1B5] hover:bg-[#14141F] hover:text-white"
              }`}
            >
              Settings
            </Link>
          </nav>

          <div className="mt-3 border-t border-[#1E1E2D] pt-3">
            {walletAddress ? (
              <div className="flex items-center justify-between font-mono text-xs text-[#DDD6FE]">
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
