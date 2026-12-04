"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Repeatable character-by-character typewriter for "Capture. Replay. Verify."
 * Keeps "Verify." highlighted in violet as it types and reserves line height
 * to prevent layout shift. Respects prefers-reduced-motion.
 */
export function TypewriterHeadline({
  className = "",
}: {
  className?: string;
}) {
  const fullText = "Capture. Replay. Verify.";
  const accentStart = "Capture. Replay. ".length;

  const [count, setCount] = useState(fullText.length);
  const [phase, setPhase] = useState<"typing" | "holding" | "deleting">(
    "holding",
  );
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    if (!mq.matches) {
      setCount(0);
      setPhase("typing");
    }
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    let timer: ReturnType<typeof setTimeout>;
    if (phase === "typing") {
      if (count < fullText.length) {
        const nextChar = fullText[count];
        const delay = nextChar === "." ? 260 : nextChar === " " ? 90 : 68;
        timer = setTimeout(() => setCount((c) => c + 1), delay);
      } else {
        timer = setTimeout(() => setPhase("holding"), 50);
      }
    } else if (phase === "holding") {
      timer = setTimeout(() => setPhase("deleting"), 2400);
    } else {
      if (count > 0) {
        timer = setTimeout(() => setCount((c) => c - 1), 34);
      } else {
        timer = setTimeout(() => setPhase("typing"), 420);
      }
    }

    return () => clearTimeout(timer);
  }, [count, phase, reducedMotion, fullText]);

  const visible = reducedMotion ? fullText : fullText.slice(0, count);
  const basePart = visible.slice(0, Math.min(visible.length, accentStart));
  const accentPart =
    visible.length > accentStart ? visible.slice(accentStart) : "";

  return (
    <h1
      className={`min-h-[1.12em] whitespace-nowrap ${className}`}
      aria-label={fullText}
    >
      <span>{basePart}</span>
      {accentPart && <span className="text-[#F2A900]">{accentPart}</span>}
      {!reducedMotion && (
        <span
          aria-hidden="true"
          className="ml-1 inline-block h-[0.84em] w-[3px] translate-y-[0.06em] bg-[#F2A900] align-baseline dsrn-cursor-blink"
        />
      )}
    </h1>
  );
}

/**
 * Quote reveal: draws the vertical purple line first, then slides the text
 * horizontally out from behind that purple line.
 */
export function LineRevealQuote({
  children,
  className = "",
  textClassName = "text-[15px] leading-6 text-[#F5F1E8]",
}: {
  children: React.ReactNode;
  className?: string;
  textClassName?: string;
}) {
  return (
    <div className={`relative flex items-stretch ${className}`}>
      <span
        aria-hidden="true"
        className="w-[2.5px] shrink-0 origin-top rounded-full bg-[#F2A900] dsrn-line-grow"
      />
      <div className="overflow-hidden pl-3.5">
        <p className={`${textClassName} dsrn-emerge-from-line`}>
          {children}
        </p>
      </div>
    </div>
  );
}

/**
 * Scroll-triggered reveal wrapper for sections, cards, and staggered grids.
 */
export function Reveal({
  children,
  delayMs = 0,
  direction = "up",
  className = "",
}: {
  children: React.ReactNode;
  delayMs?: number;
  direction?: "up" | "left" | "none";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform =
    direction === "up"
      ? "translate-y-6"
      : direction === "left"
        ? "-translate-x-5"
        : "";

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
        visible
          ? "translate-x-0 translate-y-0 opacity-100"
          : `${hiddenTransform} opacity-0`
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Route-level entrance animation applied automatically across all pages.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="dsrn-page-enter">
      {children}
    </div>
  );
}
