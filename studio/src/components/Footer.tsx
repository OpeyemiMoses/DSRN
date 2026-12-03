import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#1C1C2A] bg-[#09090D]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-2">
          <BrandLogo size="sm" showSubtitle />
          <p className="max-w-md text-xs text-[#6F6F85]">
            A bug report should be something you can execute, not merely
            something you can read. Powered by TapeOut circuits and X Layer
            mainnet (Chain ID 196).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8E8EA3]">
          <Link href="/studio" className="hover:text-[#F4F4F8]">
            Studio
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
