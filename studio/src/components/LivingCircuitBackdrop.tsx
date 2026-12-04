import React from "react";

/**
 * Subtle site-wide living PCB / netlist signal backdrop.
 * Authentic FR-4 dark copper traces with slow ENIG gold & logic-emerald pulses.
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
        className="h-full w-full opacity-[0.42]"
      >
        <defs>
          <linearGradient id="pulseCopper" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8A6327" stopOpacity="0" />
            <stop offset="50%" stopColor="#D4A359" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#F5D79E" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pulseEmerald" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" stopOpacity="0" />
            <stop offset="50%" stopColor="#10D996" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Etched PCB copper routing traces */}
        <g stroke="#18222C" strokeWidth="1">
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

        {/* Travelling logic pulses */}
        <g strokeWidth="1.35" strokeLinecap="round">
          <path
            d="M-20 110 H210 L250 150 H480 L510 120 H740"
            stroke="url(#pulseCopper)"
            className="circuit-trace-flow"
          />
          <path
            d="M1460 170 H1190 L1150 210 H920 L885 245 H780"
            stroke="url(#pulseCopper)"
            className="circuit-trace-flow-rev"
          />
          <path
            d="M-20 430 H140 L180 470 H340 L375 435 H560"
            stroke="url(#pulseEmerald)"
            className="circuit-trace-flow-slow"
          />
          <path
            d="M1460 490 H1260 L1220 450 H980 L940 490 H810"
            stroke="url(#pulseCopper)"
            className="circuit-trace-flow"
          />
          <path
            d="M-20 740 H260 L300 700 H580 L620 740 H880"
            stroke="url(#pulseCopper)"
            className="circuit-trace-flow-slow"
          />
          <path
            d="M1150 210 V390 L1120 420 V730"
            stroke="url(#pulseEmerald)"
            className="circuit-trace-flow-rev"
          />
          <path
            d="M250 150 V340 L280 370 V470"
            stroke="url(#pulseCopper)"
            className="circuit-trace-flow-slow"
          />
        </g>

        {/* Plated ENIG copper vias */}
        <g>
          {[
            [250, 150, "#D4A359", "0s"],
            [480, 150, "#E6BA73", "0.6s"],
            [1150, 210, "#D4A359", "1.1s"],
            [920, 210, "#10D996", "1.7s"],
            [180, 470, "#10D996", "0.9s"],
            [375, 435, "#D4A359", "2.1s"],
            [1220, 450, "#E6BA73", "0.4s"],
            [940, 490, "#D4A359", "1.5s"],
            [300, 700, "#D4A359", "1.9s"],
            [580, 700, "#10D996", "0.3s"],
            [1120, 730, "#D4A359", "1.3s"],
          ].map(([cx, cy, color, delay], i) => (
            <g key={i}>
              <circle
                cx={Number(cx)}
                cy={Number(cy)}
                r="4.5"
                fill="#070A0D"
                stroke="#352B1B"
                strokeWidth="1"
              />
              <circle
                cx={Number(cx)}
                cy={Number(cy)}
                r="2"
                fill={String(color)}
                className="circuit-node-beat"
                style={{ animationDelay: String(delay) }}
              />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
