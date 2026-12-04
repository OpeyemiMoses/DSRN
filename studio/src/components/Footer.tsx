"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { Button } from "@/components/ui";

export function Footer() {
  const pathname = usePathname();

  // Keep workspace & studio pages focused without the marketing footer
  if (pathname !== "/") {
    return null;
  }

  return (
    <footer className="mt-24 border-t border-[#302D25] bg-[#080807]">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-16 sm:px-6 lg:px-8">
        {/* Top multi-column editorial footer */}
        <div className="grid gap-10 pb-14 lg:grid-cols-12">
          {/* Brand & Mission */}
          <div className="space-y-4 lg:col-span-4">
            <BrandLogo size="md" showSubtitle />
            <p className="max-w-sm text-sm leading-6 text-[#A5A195]">
              Universal developer infrastructure for reproducible software
              behavior. Turn application-state failures into executable Replay
              Capsules verified with TapeOut on X Layer.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#A5A195]">
              <span>Powered by</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#F5F1E8]">
                <TapeOutMark size={14} className="text-[#F2A900]" />
                TapeOut
              </span>
              <span className="text-[#464135]">×</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#F5F1E8]">
                <XLayerMark size={13} className="text-[#FFFFFF]" />
                X Layer
              </span>
              <span className="text-[#464135]">·</span>
              <span className="font-mono text-[#787366]">Chain ID 196</span>
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#F5F1E8]">
                Product
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#A5A195]">
                <li>
                  <Link href="/studio" className="transition-colors hover:text-[#FFFFFF]">
                    DSRN Studio
                  </Link>
                </li>
                <li>
                  <Link href="/capsules/new" className="transition-colors hover:text-[#FFFFFF]">
                    Create Capsule
                  </Link>
                </li>
                <li>
                  <Link href="/replay" className="transition-colors hover:text-[#FFFFFF]">
                    Replay Studio
                  </Link>
                </li>
                <li>
                  <Link href="/verify" className="transition-colors hover:text-[#FFFFFF]">
                    Verify &amp; Publish
                  </Link>
                </li>
                <li>
                  <Link href="/registry" className="transition-colors hover:text-[#FFFFFF]">
                    X Layer Registry
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#F5F1E8]">
                Developers
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#A5A195]">
                <li>
                  <Link href="/docs" className="transition-colors hover:text-[#FFFFFF]">
                    Documentation
                  </Link>
                </li>
                <li>
                  <Link href="/capsules" className="transition-colors hover:text-[#FFFFFF]">
                    Capsule Library
                  </Link>
                </li>
                <li>
                  <Link href="/settings" className="transition-colors hover:text-[#FFFFFF]">
                    Network Settings
                  </Link>
                </li>
                <li>
                  <a
                    href="https://github.com/OpeyemiMoses/DSRN"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-[#FFBD45]"
                  >
                    GitHub Repo
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#F5F1E8]">
                Infrastructure
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#A5A195]">
                <li>
                  <a
                    href="https://www.oklink.com/xlayer/address/0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-[#FFBD45]"
                  >
                    DsrnRegistry
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.oklink.com/xlayer/address/0x1f09DAeFA827f02CBb40967cc91b259763760761"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-[#FFBD45]"
                  >
                    TapeOut Factory
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </li>
                <li>
                  <span className="font-mono text-xs text-[#787366]">
                    CPU[41] #6 · 72 NAND
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right CTA */}
          <div className="flex flex-col justify-between gap-4 border-t border-[#302D25] pt-6 lg:col-span-3 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div>
              <div className="text-sm font-semibold text-[#FFFFFF]">
                Ready to reproduce a real failure?
              </div>
              <p className="mt-1.5 text-xs leading-5 text-[#A5A195]">
                Start from a blank scenario, paste a JSON app trace, or verify a
                shared capsule link.
              </p>
            </div>
            <div>
              <Link href="/studio">
                <Button size="sm">Open DSRN Studio</Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Fine divider above signature wordmark */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#24221C] pt-6 text-xs text-[#787366]">
          <span>DSRN — Capture. Replay. Compare. Verify. Reuse.</span>
          <span className="font-mono">
            TapeOut × X Layer Mainnet (196) · Open Source
          </span>
        </div>

        {/* Oversized Editorial Outlined DSRN Wordmark */}
        <div
          aria-hidden="true"
          className="mt-6 w-full overflow-hidden select-none"
        >
          <svg
            viewBox="0 0 1200 250"
            className="h-auto w-full"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient
                id="dsrnFooterStroke"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#B87500" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#F2A900" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#FFBD45" stopOpacity="0.45" />
              </linearGradient>
            </defs>
            <text
              x="600"
              y="218"
              textAnchor="middle"
              fill="none"
              stroke="url(#dsrnFooterStroke)"
              strokeWidth="2.2"
              fontFamily="var(--font-sans), Inter, sans-serif"
              fontSize="248"
              fontWeight="800"
              letterSpacing="0.14em"
            >
              DSRN
            </text>
          </svg>
        </div>
      </div>
    </footer>
  );
}
