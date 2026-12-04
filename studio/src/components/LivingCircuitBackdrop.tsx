import React from "react";

/**
 * Subtle site-wide architectural circuit trace backdrop in Deep Ink (#0A0A09)
 * with understated Golden Orange (#F2A900) and Emerald (#25B47A) pulses.
 */
export function LivingCircuitBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="h-full w-full opacity-[0.34]"
      >
        <defs>
          <linearGradient id="pulseAmber" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B87500" stopOpacity="0" />
            <stop offset="50%" stopColor="#F2A900" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#FFBD45" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pulseSuccess" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#166534" stopOpacity="0" />
            <stop offset="50%" stopColor="#25B47A" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#86EFAC" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g stroke="#24211B" strokeWidth="1">
          <path d="M-20 110 H210 L250 150 H480 L510 120 H740" />
          <path d="M-20 132 H195 L235 172 H420" />
          <path d="M1460 170 H1190 L1150 210 H920 L885 245 H780" />
          <path d="M1460 194 H1210 L1170 234 H1020" />
          <path d="M-20 430 H140 L180 470 H340 L375 435 H560" />
          <path d="M1460 490 H1260 L1220 450 H980 L940 490 H810" />
          <path d="M-20 740 H260 L300 700 H580 L620 740 H880" />
          <path d="M1460 770 H1120 L1080 730 H910" />
          <path d="M250 150 V340 L280 370 V470" />
          <path d="M1150 210 V390 L1120 420 V730" />
          <path d="M580 700 V580 L615 545 V435" />
        </g>

        <g strokeWidth="1.35" strokeLinecap="round">
          <path
            d="M-20 110 H210 L250 150 H480 L510 120 H740"
            stroke="url(#pulseAmber)"
            className="circuit-trace-flow"
          />
          <path
            d="M1460 170 H1190 L1150 210 H920 L885 245 H780"
            stroke="url(#pulseAmber)"
            className="circuit-trace-flow-rev"
          />
          <path
            d="M-20 430 H140 L180 470 H340 L375 435 H560"
            stroke="url(#pulseSuccess)"
            className="circuit-trace-flow-slow"
          />
          <path
            d="M1460 490 H1260 L1220 450 H980 L940 490 H810"
            stroke="url(#pulseAmber)"
            className="circuit-trace-flow"
          />
          <path
            d="M-20 740 H260 L300 700 H580 L620 740 H880"
            stroke="url(#pulseAmber)"
            className="circuit-trace-flow-slow"
          />
          <path
            d="M1150 210 V390 L1120 420 V730"
            stroke="url(#pulseSuccess)"
            className="circuit-trace-flow-rev"
          />
        </g>
      </svg>
    </div>
  );
}
