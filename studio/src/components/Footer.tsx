import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#1C1C2A] bg-[#09090D]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-3">
          <BrandLogo size="sm" showSubtitle />
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8E8EA3]">
            <span>Powered by</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#D4D4E2]">
              <TapeOutMark size={14} className="text-[#C4B5FD]" />
              TapeOut
            </span>
            <span className="text-[#52526B]">×</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#D4D4E2]">
              <XLayerMark size={13} className="text-[#F4F4F8]" />
              X Layer
            </span>
            <span className="text-[#52526B]">·</span>
            <span className="font-mono text-[#6F6F85]">Chain ID 196</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8E8EA3]">
          <Link href="/studio" className="hover:text-[#F4F4F8]">
            Studio
          </Link>
          <Link href="/capsules" className="hover:text-[#F4F4F8]">
            Capsules
          </Link>
          <Link href="/replay" className="hover:text-[#F4F4F8]">
            Replay
          </Link>
          <Link href="/verify" className="hover:text-[#F4F4F8]">
            Verify
          </Link>
          <Link href="/registry" className="hover:text-[#F4F4F8]">
            Registry
          </Link>
          <Link href="/docs" className="hover:text-[#F4F4F8]">
            Docs
          </Link>
          <Link href="/settings" className="hover:text-[#F4F4F8]">
            Settings
          </Link>
        </div>
      </div>
    </footer>
  );
}
