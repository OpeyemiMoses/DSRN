"use client";

import React, { useEffect } from "react";
import { ArrowRight, ExternalLink, ShieldCheck, Wallet, X } from "lucide-react";
import { XLayerMark } from "@/components/PartnerLogos";
import { Badge } from "@/components/ui";
import { useStudio } from "@/lib/store";

export function WalletPickerModal() {
  const {
    walletPickerOpen,
    closeWalletPicker,
    detectedWallets,
    connectWalletWithProvider,
    walletError,
  } = useStudio();

  useEffect(() => {
    if (!walletPickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeWalletPicker();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [walletPickerOpen, closeWalletPicker]);

  if (!walletPickerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Choose a browser wallet"
    >
      {/* Backdrop */}
      <div
        onClick={closeWalletPicker}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
      />

      {/* Modal Panel */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#302D25] bg-[#12120F] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between gap-4 border-b border-[#24221C] pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFBD45]">
              <XLayerMark size={12} className="text-[#F5F1E8]" />
              X Layer Mainnet (196)
            </div>
            <h2 className="mt-1.5 text-lg font-semibold text-[#F5F1E8]">
              Choose Wallet
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#A5A195]">
              Select which installed browser wallet extension should sign X Layer
              proof publications.
            </p>
          </div>
          <button
            type="button"
            onClick={closeWalletPicker}
            aria-label="Close wallet chooser"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#302D25] bg-[#0A0A09] text-[#A5A195] transition-colors hover:border-[#F2A900] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {detectedWallets.length === 0 ? (
            <div className="rounded-xl border border-[#2A2720] bg-[#0A0A09] p-5 text-center">
              <Wallet className="mx-auto h-6 w-6 text-[#8E897C]" />
              <div className="mt-2.5 text-sm font-medium text-[#F5F1E8]">
                No EVM wallet extension detected
              </div>
              <p className="mt-1 text-xs leading-5 text-[#A5A195]">
                Install OKX Wallet (recommended for X Layer) or MetaMask, then
                refresh this page.
              </p>
              <a
                href="https://www.okx.com/web3"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#F2A900]/50 bg-[#F2A900]/15 px-3.5 py-2 text-xs font-semibold text-[#FFBD45] hover:bg-[#F2A900]/25"
              >
                Get OKX Wallet
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : (
            detectedWallets.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => void connectWalletWithProvider(w)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                  w.isOkx
                    ? "border-[#F2A900]/45 bg-[#F2A900]/[0.07] hover:border-[#F2A900] hover:bg-[#F2A900]/12"
                    : "border-[#2A2720] bg-[#0A0A09] hover:border-[#464135] hover:bg-[#171612]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {w.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={w.icon}
                      alt={w.name}
                      className="h-8 w-8 shrink-0 rounded-lg bg-[#1B1A16] p-1 object-contain"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#302D25] bg-[#1B1A16] text-[#FFBD45]">
                      <Wallet className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#F5F1E8]">
                        {w.name}
                      </span>
                      {w.isOkx && (
                        <Badge tone="success">Recommended</Badge>
                      )}
                    </div>
                    <div className="truncate font-mono text-[11px] text-[#8E897C]">
                      {w.rdns}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#8E897C]" />
              </button>
            ))
          )}
        </div>

        {walletError && (
          <div className="mt-4 rounded-lg border border-[#E65B48]/40 bg-[#E65B48]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
            {walletError}
          </div>
        )}

        <div className="mt-5 flex items-center gap-2 border-t border-[#24221C] pt-4 text-[11px] text-[#8E897C]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#25B47A]" />
          <span>
            Uses EIP-6963 &amp; direct <span className="font-mono">window.okxwallet</span>{" "}
            isolation so multiple extensions never collide.
          </span>
        </div>
      </div>
    </div>
  );
}
