import React from "react";

/**
 * Subtle site-wide living PCB / netlist signal backdrop.
 * Renders crisp orthogonal hardware traces with slow travelling logic pulses
 * behind every page so the entire DSRN build feels like a living deterministic
 * circuit without interfering with text contrast or readability.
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
          <linearGradient id="pulseViolet" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6D28D9" stopOpacity="0" />
            <stop offset="50%" stopColor="#A855F7" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pulseEmerald" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
            <stop offset="50%" stopColor="#34D399" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Static faint copper/silicon PCB routing lines */}
        <g stroke="#24203B" strokeWidth="1">
          {/* Upper left bus */}
          <path d="M-20 110 H210 L250 150 H480 L510 120 H740" />
          <path d="M-20 132 H195 L235 172 H420" />
          {/* Upper right bus */}
          <path d="M1460 170 H1190 L1150 210 H920 L885 245 H780" />
          <path d="M1460 194 H1210 L1170 234 H1020" />
          {/* Mid-canvas cross traces */}
          <path d="M-20 430 H140 L180 470 H340 L375 435 H560" />
          <path d="M1460 490 H1260 L1220 450 H980 L940 490 H810" />
          {/* Lower bus */}
          <path d="M-20 740 H260 L300 700 H580 L620 740 H880" />
          <path d="M1460 770 H1120 L1080 730 H910" />
          {/* Vertical interconnects */}
          <path d="M250 150 V340 L280 370 V470" />
          <path d="M1150 210 V390 L1120 420 V730" />
          <path d="M580 700 V580 L615 545 V435" />
        </g>

        {/* Animated live signal pulses travelling along the traces */}
        <g strokeWidth="1.4" strokeLinecap="round">
          <path
            d="M-20 110 H210 L250 150 H480 L510 120 H740"
            stroke="url(#pulseViolet)"
            className="circuit-trace-flow"
          />
          <path
            d="M1460 170 H1190 L1150 210 H920 L885 245 H780"
            stroke="url(#pulseViolet)"
            className="circuit-trace-flow-rev"
          />
          <path
            d="M-20 430 H140 L180 470 H340 L375 435 H560"
            stroke="url(#pulseEmerald)"
            className="circuit-trace-flow-slow"
          />
          <path
            d="M1460 490 H1260 L1220 450 H980 L940 490 H810"
            stroke="url(#pulseViolet)"
            className="circuit-trace-flow"
          />
          <path
            d="M-20 740 H260 L300 700 H580 L620 740 H880"
            stroke="url(#pulseViolet)"
            className="circuit-trace-flow-slow"
          />
          <path
            d="M1150 210 V390 L1120 420 V730"
            stroke="url(#pulseEmerald)"
            className="circuit-trace-flow-rev"
          />
          <path
            d="M250 150 V340 L280 370 V470"
            stroke="url(#pulseViolet)"
            className="circuit-trace-flow-slow"
          />
        </g>

        {/* Logic-gate / via solder pads pulsing gently on clock beats */}
        <g>
          {[
            [250, 150, "#A855F7", "0s"],
            [480, 150, "#8B5CF6", "0.6s"],
            [1150, 210, "#A855F7", "1.1s"],
            [920, 210, "#10B981", "1.7s"],
            [180, 470, "#10B981", "0.9s"],
            [375, 435, "#8B5CF6", "2.1s"],
            [1220, 450, "#A855F7", "0.4s"],
            [940, 490, "#8B5CF6", "1.5s"],
            [300, 700, "#A855F7", "1.9s"],
            [580, 700, "#10B981", "0.3s"],
            [1120, 730, "#A855F7", "1.3s"],
          ].map(([cx, cy, color, delay], i) => (
            <g key={i}>
              <circle
                cx={Number(cx)}
                cy={Number(cy)}
                r="4.5"
                fill="#0B0B0F"
                stroke="#352B5C"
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
