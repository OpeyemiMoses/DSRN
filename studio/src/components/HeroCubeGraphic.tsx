import React from "react";

/**
 * Technical isometric layered state-capsule schematic echoing the DSRN visual brief:
 * bottom layer = X Layer Commitment, middle layer = TapeOut NAND Reference Circuit,
 * top layer = Canonical Replay Capsule v1.
 */
export function HeroCubeGraphic() {
  return (
    <svg
      viewBox="0 0 360 320"
      fill="none"
      className="h-auto w-full max-w-[360px]"
      role="img"
      aria-label="DSRN layered deterministic replay architecture schematic"
    >
      <defs>
        <linearGradient id="dsrnTopFace" x1="180" y1="36" x2="180" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id="dsrnMidFace" x1="180" y1="108" x2="180" y2="210" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#4C1D95" stopOpacity="0.18" />
        </linearGradient>
        <linearGradient id="dsrnBaseGrid" x1="60" y1="240" x2="300" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.05" />
          <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {/* Base isometric reference plane */}
      <path
        d="M180 176L320 246L180 308L40 246L180 176Z"
        fill="url(#dsrnBaseGrid)"
        stroke="#2A2A40"
        strokeWidth="1"
      />
      <path d="M110 211L250 277" stroke="#232338" strokeWidth="1" />
      <path d="M250 211L110 277" stroke="#232338" strokeWidth="1" />

      {/* Layer 1: X Layer Registry Commitment slab */}
      <g>
        <path
          d="M180 166L278 214L180 262L82 214L180 166Z"
          fill="#151522"
          stroke="#4C1D95"
          strokeWidth="1.25"
        />
        <path
          d="M82 214L180 262V278L82 230V214Z"
          fill="#1B1530"
          stroke="#4C1D95"
          strokeWidth="1.25"
        />
        <path
          d="M278 214L180 262V278L278 230V214Z"
          fill="#131020"
          stroke="#3B1A78"
          strokeWidth="1.25"
        />
      </g>

      {/* Layer 2: TapeOut Reference Circuit (CPU[41] #6) slab */}
      <g>
        <path
          d="M180 112L264 154L180 196L96 154L180 112Z"
          fill="url(#dsrnMidFace)"
          stroke="#8B5CF6"
          strokeWidth="1.35"
        />
        <path
          d="M96 154L180 196V214L96 172V154Z"
          fill="#5B21B6"
          fillOpacity="0.45"
          stroke="#8B5CF6"
          strokeWidth="1.25"
        />
        <path
          d="M264 154L180 196V214L264 172V154Z"
          fill="#3B0764"
          fillOpacity="0.55"
          stroke="#7C3AED"
          strokeWidth="1.25"
        />
      </g>

      {/* Layer 3: Replay Capsule Core Cube */}
      <g>
        <path
          d="M180 42L242 73L180 104L118 73L180 42Z"
          fill="url(#dsrnTopFace)"
          stroke="#C4B5FD"
          strokeWidth="1.5"
        />
        <path
          d="M118 73L180 104V154L118 123V73Z"
          fill="#8B5CF6"
          fillOpacity="0.82"
          stroke="#C4B5FD"
          strokeWidth="1.25"
        />
        <path
          d="M242 73L180 104V154L242 123V73Z"
          fill="#6D28D9"
          fillOpacity="0.72"
          stroke="#A78BFA"
          strokeWidth="1.25"
        />
        {/* Deterministic state vector lines inside cube */}
        <path d="M180 62L204 74L180 86L156 74L180 62Z" fill="#0B0B0F" fillOpacity="0.7" />
        <circle cx="180" cy="74" r="3.5" fill="#DDD6FE" />
      </g>

      {/* Vertical deterministic axis ticks */}
      <line x1="180" y1="16" x2="180" y2="38" stroke="#8B5CF6" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="180" cy="14" r="2.5" fill="#A855F7" />

      {/* Technical callout labels */}
      <text x="256" y="76" fill="#C4B5FD" fontSize="10" fontFamily="monospace">
        CAPSULE v1
      </text>
      <text x="274" y="158" fill="#A1A1B5" fontSize="10" fontFamily="monospace">
        TAPEOUT #6
      </text>
      <text x="284" y="218" fill="#6F6F85" fontSize="10" fontFamily="monospace">
        XLAYER 196
      </text>
    </svg>
  );
}
