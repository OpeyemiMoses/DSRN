import type { Metadata } from "next";
import "./globals.css";
import { StudioProvider } from "@/lib/store";
import { TopNav } from "@/components/TopNav";
import { Footer } from "@/components/Footer";
import { CommandPalette } from "@/components/CommandPalette";
import { WalletPickerModal } from "@/components/WalletPickerModal";
import { LivingCircuitBackdrop } from "@/components/LivingCircuitBackdrop";
import { PageTransition } from "@/components/MotionEffects";

export const metadata: Metadata = {
  title: "DSRN — Deterministic State Replay Network",
  description:
    "Universal developer infrastructure for reproducible software behavior. Capture, replay, compare, and verify application state with TapeOut on X Layer.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="relative flex min-h-screen flex-col bg-[#0A0A09] text-[#FFFFFF]">
        <LivingCircuitBackdrop />
        <StudioProvider>
          <TopNav />
          <CommandPalette />
          <WalletPickerModal />
          <main className="relative z-10 flex-1">
            <PageTransition>{children}</PageTransition>
          </main>
          <div className="relative z-10">
            <Footer />
          </div>
        </StudioProvider>
      </body>
    </html>
  );
}
