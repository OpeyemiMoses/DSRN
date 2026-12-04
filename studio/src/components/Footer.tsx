import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-[#1B242E] bg-[#06090C]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-3">
          <BrandLogo size="sm" showSubtitle />
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#7D8C9A]">
            <span>Powered by</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#DDE4EB]">
              <TapeOutMark size={14} className="text-[#D4A359]" />
              TapeOut
            </span>
            <span className="text-[#3C4C5C]">×</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#DDE4EB]">
              <XLayerMark size={13} className="text-[#EEF2F5]" />
              X Layer
            </span>
            <span className="text-[#3C4C5C]">·</span>
            <span className="font-mono text-[#647482]">Chain ID 196</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8A98A6]">
          <Link href="/studio" className="transition-colors hover:text-[#EEF2F5]">
            Studio
          </Link>
          <Link href="/capsules" className="transition-colors hover:text-[#EEF2F5]">
            Capsules
          </Link>
          <Link href="/replay" className="transition-colors hover:text-[#EEF2F5]">
            Replay
          </Link>
          <Link href="/verify" className="transition-colors hover:text-[#EEF2F5]">
            Verify
          </Link>
          <Link href="/registry" className="transition-colors hover:text-[#EEF2F5]">
            Registry
          </Link>
          <Link href="/docs" className="transition-colors hover:text-[#EEF2F5]">
            Docs
          </Link>
          <Link href="/settings" className="transition-colors hover:text-[#EEF2F5]">
            Settings
          </Link>
        </div>
      </div>
    </footer>
  );
}
