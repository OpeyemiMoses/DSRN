import React from "react";

/**
 * Full-scale, borderless 3D isometric stacked crystal-cube hero visual.
 * Renders directly in the hero canvas (no modal/card wrapper), blending into
 * the #0B0B0F background with true multi-plane isometric lighting, translucent
 * crystal faces, internal circuit traces, and receding perspective grid lines.
 */
export function HeroCubeGraphic({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 620 560"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label="DSRN 3D isometric deterministic state replay architecture"
    >
      <defs>
        {/* Soft atmospheric violet depth behind cube, fading smoothly to transparent */}
        <radialGradient id="heroAmbient" cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.34" />
          <stop offset="42%" stopColor="#6D28D9" stopOpacity="0.14" />
          <stop offset="75%" stopColor="#3B0764" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#0B0B0F" stopOpacity="0" />
        </radialGradient>

        {/* Bottom slab lighting */}
        <linearGradient id="slab1Top" x1="310" y1="258" x2="310" y2="424" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#1E1038" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="slab1Left" x1="120" y1="340" x2="310" y2="470" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#1A0D33" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id="slab1Right" x1="500" y1="340" x2="310" y2="470" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B1A78" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0F091C" stopOpacity="0.82" />
        </linearGradient>

        {/* Middle slab (TapeOut execution plane) */}
        <linearGradient id="slab2Top" x1="310" y1="184" x2="310" y2="332" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#5B21B6" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="slab2Left" x1="158" y1="260" x2="310" y2="365" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#4C1D95" stopOpacity="0.78" />
        </linearGradient>
        <linearGradient id="slab2Right" x1="462" y1="260" x2="310" y2="365" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5B21B6" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#26104D" stopOpacity="0.88" />
        </linearGradient>

        {/* Top 3D core cube (Replay Capsule crystal block) */}
        <linearGradient id="cubeTop" x1="310" y1="68" x2="310" y2="196" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E9D5FF" stopOpacity="0.96" />
          <stop offset="45%" stopColor="#A855F7" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.78" />
        </linearGradient>
        <linearGradient id="cubeLeft" x1="200" y1="132" x2="310" y2="288" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9333EA" stopOpacity="0.92" />
          <stop offset="60%" stopColor="#6D28D9" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#3B0764" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="cubeRight" x1="420" y1="132" x2="310" y2="288" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5B21B6" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#1E0B3D" stopOpacity="0.96" />
        </linearGradient>

        {/* Rim highlight stroke */}
        <linearGradient id="rimHighlight" x1="200" y1="68" x2="420" y2="288" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F3FF" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#A855F7" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#4C1D95" stopOpacity="0.25" />
        </linearGradient>

        {/* Perspective grid fade mask */}
        <radialGradient id="gridFade" cx="50%" cy="68%" r="48%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <mask id="floorMask">
          <rect width="620" height="560" fill="url(#gridFade)" />
        </mask>

        <filter id="softGlow" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="10" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Atmospheric backdrop glow fading seamlessly into canvas */}
      <ellipse cx="310" cy="260" rx="280" ry="230" fill="url(#heroAmbient)" />

      {/* Isometric floor grid fading smoothly into background */}
      <g mask="url(#floorMask)" stroke="#7C3AED" strokeOpacity="0.32" strokeWidth="1">
        {/* Parallel lines along NE-SW axis */}
        <line x1="310" y1="262" x2="64" y2="394" />
        <line x1="351" y1="284" x2="105" y2="416" />
        <line x1="392" y1="306" x2="146" y2="438" />
        <line x1="433" y1="328" x2="187" y2="460" />
        <line x1="474" y1="350" x2="228" y2="482" />
        <line x1="515" y1="372" x2="269" y2="504" />
        <line x1="556" y1="394" x2="310" y2="526" />

        {/* Parallel lines along NW-SE axis */}
        <line x1="310" y1="262" x2="556" y2="394" />
        <line x1="269" y1="284" x2="515" y2="416" />
        <line x1="228" y1="306" x2="474" y2="438" />
        <line x1="187" y1="328" x2="433" y2="460" />
        <line x1="146" y1="350" x2="392" y2="482" />
        <line x1="105" y1="372" x2="351" y2="504" />
        <line x1="64" y1="394" x2="310" y2="526" />
      </g>

      {/* Drop shadow beneath lower slab */}
      <path
        d="M310 318L498 416L310 510L122 416L310 318Z"
        fill="#05030A"
        fillOpacity="0.65"
      />

      {/* LAYER 1 (Bottom): X Layer Commitment Base Slab */}
      <g>
        <path
          d="M310 264L492 358L310 452L128 358L310 264Z"
          fill="url(#slab1Top)"
          stroke="#7C3AED"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <path
          d="M128 358L310 452V484L128 390V358Z"
          fill="url(#slab1Left)"
          stroke="#7C3AED"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <path
          d="M492 358L310 452V484L492 390V358Z"
          fill="url(#slab1Right)"
          stroke="#5B21B6"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        {/* Illuminated edge crease */}
        <path
          d="M128 358L310 452L492 358"
          stroke="#C4B5FD"
          strokeOpacity="0.4"
          strokeWidth="1.1"
        />
      </g>

      {/* LAYER 2 (Middle): TapeOut Circuit Execution Slab */}
      <g>
        <path
          d="M310 186L458 262L310 338L162 262L310 186Z"
          fill="url(#slab2Top)"
          stroke="#A855F7"
          strokeOpacity="0.7"
          strokeWidth="1.35"
        />
        <path
          d="M162 262L310 338V376L162 300V262Z"
          fill="url(#slab2Left)"
          stroke="#A855F7"
          strokeOpacity="0.55"
          strokeWidth="1.25"
        />
        <path
          d="M458 262L310 338V376L458 300V262Z"
          fill="url(#slab2Right)"
          stroke="#6D28D9"
          strokeOpacity="0.55"
          strokeWidth="1.25"
        />
        {/* Circuit bus ribs on left & right thickness faces */}
        <path
          d="M198 298L230 314M246 323L278 339"
          stroke="#DDD6FE"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M422 298L390 314M374 323L342 339"
          stroke="#A78BFA"
          strokeOpacity="0.4"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M162 262L310 338L458 262"
          stroke="#E9D5FF"
          strokeOpacity="0.6"
          strokeWidth="1.25"
        />
      </g>

      {/* LAYER 3 (Top): 3D Replay Capsule Crystal Core */}
      <g filter="url(#softGlow)">
        {/* Top isometric face */}
        <path
          d="M310 68L422 126L310 184L198 126L310 68Z"
          fill="url(#cubeTop)"
          stroke="url(#rimHighlight)"
          strokeWidth="1.6"
        />
        {/* Left isometric face */}
        <path
          d="M198 126L310 184V286L198 228V126Z"
          fill="url(#cubeLeft)"
          stroke="#C4B5FD"
          strokeOpacity="0.55"
          strokeWidth="1.35"
        />
        {/* Right isometric face */}
        <path
          d="M422 126L310 184V286L422 228V126Z"
          fill="url(#cubeRight)"
          stroke="#8B5CF6"
          strokeOpacity="0.55"
          strokeWidth="1.35"
        />
      </g>

      {/* Crisp unblurred specular edges & internal hollow state chamber */}
      <g>
        {/* Outer specular edge */}
        <path
          d="M310 68L422 126L310 184L198 126L310 68Z"
          stroke="#F5F3FF"
          strokeOpacity="0.78"
          strokeWidth="1.2"
        />
        <line
          x1="310"
          y1="184"
          x2="310"
          y2="286"
          stroke="#E9D5FF"
          strokeOpacity="0.65"
          strokeWidth="1.3"
        />

        {/* Inner recessed isometric state core on top face */}
        <path
          d="M310 96L364 124L310 152L256 124L310 96Z"
          fill="#140A29"
          fillOpacity="0.78"
          stroke="#E9D5FF"
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
        {/* Glowing inner state cube */}
        <path
          d="M310 107L334 119.5L310 132L286 119.5L310 107Z"
          fill="#E9D5FF"
        />
        <path
          d="M286 119.5L310 132V144L286 131.5V119.5Z"
          fill="#A855F7"
        />
        <path
          d="M334 119.5L310 132V144L334 131.5V119.5Z"
          fill="#6D28D9"
        />

        {/* Subtle geometric split notches on front faces echoing the DSRN logo */}
        <path
          d="M222 162L284 194V212L222 180V162Z"
          fill="#0B0B0F"
          fillOpacity="0.35"
          stroke="#DDD6FE"
          strokeOpacity="0.38"
          strokeWidth="1"
        />
        <path
          d="M398 162L336 194V212L398 180V162Z"
          fill="#0B0B0F"
          fillOpacity="0.45"
          stroke="#A78BFA"
          strokeOpacity="0.32"
          strokeWidth="1"
        />
      </g>

      {/* Subtle vertical alignment beams connecting the 3 layers */}
      <g stroke="#C4B5FD" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 4">
        <line x1="310" y1="24" x2="310" y2="62" />
        <line x1="198" y1="234" x2="198" y2="268" />
        <line x1="422" y1="234" x2="422" y2="268" />
      </g>
      <circle cx="310" cy="22" r="3" fill="#C4B5FD" />
    </svg>
  );
}
