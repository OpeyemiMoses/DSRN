import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StudioProvider } from "@/lib/store";
import { TopNav } from "@/components/TopNav";
import { Footer } from "@/components/Footer";
import { CommandPalette } from "@/components/CommandPalette";
import { LivingCircuitBackdrop } from "@/components/LivingCircuitBackdrop";
import { PageTransition } from "@/components/MotionEffects";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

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
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="relative flex min-h-screen flex-col bg-[#0A0A09] text-[#FFFFFF]">
        <LivingCircuitBackdrop />
        <StudioProvider>
          <TopNav />
          <CommandPalette />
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
