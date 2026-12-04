import React from "react";

/**
 * Etched QFN-64 Silicon Processor Die & 8-Bit Ripple-Carry Full-Adder Schematic.
 * Represents the actual TapeOut CPU[41] Circuit #6 (72 pure-NAND gates, 17 inputs,
 * 9 outputs) verified live on X Layer mainnet (Chain ID 196).
 */
export function SiliconDieSchematic({
  blockNumber,
  className = "",
}: {
  blockNumber?: string;
  className?: string;
}) {
  const pins = [100, 134, 168, 202, 236, 270, 304, 338];
  const bitSlices = [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[#302D25] bg-[#090D12] p-5 ${className}`}
    >
      <svg
        viewBox="0 0 560 440"
        fill="none"
        className="h-auto w-full select-none"
        role="img"
        aria-label="TapeOut CPU[41] Circuit 6 8-bit 72-NAND full adder silicon die schematic"
      >
        <defs>
          <linearGradient id="dieSurface" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#121A22" />
            <stop offset="100%" stopColor="#0D0D0B" />
          </linearGradient>
          <linearGradient id="goldBus" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B87500" />
            <stop offset="50%" stopColor="#FFBD45" />
            <stop offset="100%" stopColor="#B87500" />
          </linearGradient>
        </defs>

        {/* Background FR-4 solder mask fiducials */}
        <g stroke="#18222C" strokeWidth="1">
          <path d="M16 40 H544 M16 400 H544" strokeDasharray="3 6" />
          <circle cx="32" cy="32" r="6" stroke="#B87500" strokeWidth="1.2" />
          <circle cx="32" cy="32" r="2" fill="#F2A900" />
          <circle cx="528" cy="32" r="6" stroke="#B87500" strokeWidth="1.2" />
          <circle cx="528" cy="32" r="2" fill="#F2A900" />
          <circle cx="32" cy="408" r="6" stroke="#B87500" strokeWidth="1.2" />
          <circle cx="32" cy="408" r="2" fill="#F2A900" />
          <circle cx="528" cy="408" r="6" stroke="#B87500" strokeWidth="1.2" />
          <circle cx="528" cy="408" r="2" fill="#F2A900" />
        </g>

        {/* Silkscreen markings */}
        <text
          x="52"
          y="36"
          fill="#A5A195"
          fontFamily="var(--font-mono), monospace"
          fontSize="11"
        >
          U41 · TAPEOUT CPU[41] · CIRCUIT #6
        </text>
        <text
          x="508"
          y="36"
          textAnchor="end"
          fill="#25B47A"
          fontFamily="var(--font-mono), monospace"
          fontSize="11"
        >
          {blockNumber ? `XLAYER #${blockNumber}` : "CHAIN 196"}
        </text>

        {/* Left & Right copper leads (Inputs A[7:0], B[7:0] -> Outputs S[7:0]) */}
        {pins.map((y, idx) => (
          <g key={y}>
            {/* Left input copper pad + bond wire */}
            <rect
              x="28"
              y={y - 5}
              width="34"
              height="10"
              rx="2"
              fill="#151E27"
              stroke="#B87500"
              strokeWidth="1"
            />
            <line
              x1="62"
              y1={y}
              x2="112"
              y2={y}
              stroke="#F2A900"
              strokeWidth="1.2"
              strokeOpacity="0.8"
            />
            {/* Live copper input pulse travelling into silicon die */}
            <line
              x1="62"
              y1={y}
              x2="112"
              y2={y}
              stroke="#FFBD45"
              strokeWidth="1.5"
              className="dsrn-gate-pulse"
              style={{ animationDelay: `${idx * 0.22}s` }}
            />
            <text
              x="20"
              y={y + 4}
              textAnchor="end"
              fill="#787366"
              fontFamily="var(--font-mono), monospace"
              fontSize="9"
            >
              A{idx}
            </text>

            {/* Right output copper pad + bond wire */}
            <rect
              x="498"
              y={y - 5}
              width="34"
              height="10"
              rx="2"
              fill="#151E27"
              stroke="#25B47A"
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            <line
              x1="448"
              y1={y}
              x2="498"
              y2={y}
              stroke="#25B47A"
              strokeWidth="1.35"
              className="dsrn-gate-pulse"
              style={{ animationDelay: `${idx * 0.22 + 0.35}s` }}
            />
            <text
              x="540"
              y={y + 4}
              fill="#787366"
              fontFamily="var(--font-mono), monospace"
              fontSize="9"
            >
              S{idx}
            </text>
          </g>
        ))}

        {/* Ceramic IC Package Outer Body */}
        <rect
          x="96"
          y="64"
          width="368"
          height="312"
          rx="10"
          fill="url(#dieSurface)"
          stroke="#464135"
          strokeWidth="1.5"
        />
        {/* Inner Etched Silicon Cavity with ENIG Gold Seal Ring */}
        <rect
          x="114"
          y="82"
          width="332"
          height="276"
          rx="4"
          fill="#0A0A09"
          stroke="#F2A900"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />

        {/* Pin-1 chamfer indicator */}
        <circle cx="128" cy="96" r="3" fill="#FFBD45" />

        {/* Ripple-Carry Chain Copper Spine + Live Travelling Carry Pulse */}
        <path
          d="M280 96 V344"
          stroke="url(#goldBus)"
          strokeWidth="1.8"
          strokeDasharray="6 4"
          strokeOpacity="0.5"
        />
        <path
          d="M280 96 V344"
          stroke="#25B47A"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="dsrn-carry-ripple"
        />

        {/* 8 Full-Adder Bit-Slice Gate Blocks (9 NAND gates each = 72 NAND total) */}
        {bitSlices.map((bit) => {
          const col = bit % 2;
          const row = Math.floor(bit / 2);
          const bx = col === 0 ? 136 : 300;
          const by = 104 + row * 60;
          return (
            <g key={bit}>
              <rect
                x={bx}
                y={by}
                width="124"
                height="46"
                rx="4"
                fill="#0E151C"
                stroke="#233240"
                strokeWidth="1.1"
              />
              {/* Etched micro NAND cells inside each full adder slice */}
              <g fill="#192530" stroke="#304355" strokeWidth="0.7">
                <rect x={bx + 8} y={by + 24} width="12" height="12" rx="1.5" />
                <rect x={bx + 24} y={by + 24} width="12" height="12" rx="1.5" />
                <rect x={bx + 40} y={by + 24} width="12" height="12" rx="1.5" />
                <rect x={bx + 56} y={by + 24} width="12" height="12" rx="1.5" />
                <rect x={bx + 72} y={by + 24} width="12" height="12" rx="1.5" />
                <rect x={bx + 88} y={by + 24} width="12" height="12" rx="1.5" />
                <rect
                  x={bx + 104}
                  y={by + 24}
                  width="12"
                  height="12"
                  rx="1.5"
                  fill="rgba(16,217,150,0.22)"
                  stroke="#25B47A"
                  className="dsrn-gate-pulse"
                  style={{ animationDelay: `${bit * 0.28}s` }}
                />
              </g>
              <text
                x={bx + 8}
                y={by + 16}
                fill="#FFBD45"
                fontFamily="var(--font-mono), monospace"
                fontSize="10"
                fontWeight="600"
              >
                FA[{bit}] · 9 NAND
              </text>
              <text
                x={bx + 116}
                y={by + 16}
                textAnchor="end"
                fill="#787366"
                fontFamily="var(--font-mono), monospace"
                fontSize="9"
              >
                C{bit}→C{bit + 1}
              </text>
              {/* Carry bus tap */}
              <line
                x1={col === 0 ? bx + 124 : bx}
                y1={by + 23}
                x2="280"
                y2={by + 23}
                stroke="#F2A900"
                strokeOpacity="0.65"
                strokeWidth="1.2"
              />
              <circle cx="280" cy={by + 23} r="2.5" fill="#FFBD45" />
            </g>
          );
        })}

        {/* Bottom Silkscreen Spec Line */}
        <text
          x="280"
          y="412"
          textAnchor="middle"
          fill="#8A98A6"
          fontFamily="var(--font-mono), monospace"
          fontSize="10"
        >
          S(t+1) = F(S(t), E(t)) · 17 IN · 9 OUT · 72 PURE NAND GATES · ZERO MOCKS
        </text>
      </svg>
    </div>
  );
}
