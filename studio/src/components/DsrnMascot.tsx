"use client";

import React from "react";

export type MascotMood =
  | "idle"
  | "curious"
  | "thinking"
  | "working"
  | "searching"
  | "discovering"
  | "happy"
  | "concerned"
  | "flying";

/**
 * The DSRN Mascot — an original 3D-shaded little microchip character carrying
 * its own miniature desktop PC. Designed with warm dark titanium surfaces,
 * golden-orange copper pins (#F2A900 / #FFBD45), expressive eyes, and 9 reusable
 * personality states.
 */
export function DsrnMascot({
  mood = "idle",
  size = 160,
  caption,
  className = "",
}: {
  mood?: MascotMood;
  size?: number;
  caption?: string;
  className?: string;
}) {
  // Pupil & head transforms per mood
  const bodyTransform =
    mood === "curious"
      ? "rotate(-4 100 105)"
      : mood === "thinking"
        ? "rotate(3 100 105)"
        : mood === "discovering"
          ? "translate(0 -5) rotate(-3 100 105)"
          : mood === "happy"
            ? "translate(0 -4)"
            : mood === "flying"
              ? "translate(0 -10) rotate(-6 100 105)"
              : "";

  const pupilShiftX =
    mood === "curious"
      ? 3
      : mood === "searching"
        ? 4
        : mood === "thinking" || mood === "working"
          ? 2.5
          : mood === "discovering"
            ? 2
            : 0;

  const pupilShiftY =
    mood === "thinking" || mood === "working"
      ? 3.5
      : mood === "discovering"
        ? -1.5
        : mood === "concerned"
          ? 1.5
          : 0;

  const pcScreenAccent =
    mood === "discovering"
      ? "#F2A900"
      : mood === "happy"
        ? "#25B47A"
        : mood === "concerned"
          ? "#E65B48"
          : "#FFBD45";

  return (
    <div
      className={`inline-flex flex-col items-center select-none ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 220 220"
        fill="none"
        role="img"
        aria-label={`DSRN chip mascot carrying a desktop PC (${mood})`}
        className={mood === "flying" ? "dsrn-mascot-breath" : ""}
      >
        <defs>
          {/* 3D Metallic Titanium Microchip Shading */}
          <linearGradient id="chipBody3d" x1="25%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#353129" />
            <stop offset="38%" stopColor="#1D1B16" />
            <stop offset="100%" stopColor="#0E0D0B" />
          </linearGradient>
          <linearGradient id="chipRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFBD45" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#F2A900" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#5C4212" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="copperPin" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFBD45" />
            <stop offset="55%" stopColor="#F2A900" />
            <stop offset="100%" stopColor="#B87500" />
          </linearGradient>
          <linearGradient id="pcCaseWarm" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="60%" stopColor="#F5F1E8" />
            <stop offset="100%" stopColor="#CFC7B6" />
          </linearGradient>
          <linearGradient id="pcCaseSide" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D9D1C1" />
            <stop offset="100%" stopColor="#A9A08E" />
          </linearGradient>
          <radialGradient id="eyeLens" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#2A2721" />
            <stop offset="60%" stopColor="#12110E" />
            <stop offset="100%" stopColor="#050504" />
          </radialGradient>
          <radialGradient id="groundShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground ambient contact shadow */}
        <ellipse
          cx="104"
          cy="198"
          rx={mood === "flying" ? "38" : "56"}
          ry={mood === "flying" ? "7" : "11"}
          fill="url(#groundShadow)"
        />

        <g transform={bodyTransform} className="transition-transform duration-300">
          {/* Articulated Legs & Golden-Tipped Boots */}
          <g>
            {/* Left leg */}
            <path
              d={
                mood === "flying"
                  ? "M76 154 Q70 170 62 178"
                  : "M78 154 V178"
              }
              stroke="#2C2922"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <rect
              x={mood === "flying" ? "52" : "66"}
              y={mood === "flying" ? "174" : "176"}
              width="20"
              height="11"
              rx="5.5"
              fill="url(#copperPin)"
            />
            {/* Right leg */}
            <path
              d={
                mood === "flying"
                  ? "M114 154 Q120 168 128 175"
                  : "M112 154 V178"
              }
              stroke="#2C2922"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <rect
              x={mood === "flying" ? "120" : "104"}
              y={mood === "flying" ? "171" : "176"}
              width="20"
              height="11"
              rx="5.5"
              fill="url(#copperPin)"
            />
          </g>

          {/* Back / Top & Side Copper Pins (QFN Silicon Package Silhouette) */}
          <g fill="url(#copperPin)">
            {/* Top pins */}
            <rect x="66" y="42" width="7" height="14" rx="2.5" />
            <rect x="82" y="40" width="7" height="16" rx="2.5" />
            <rect x="98" y="40" width="7" height="16" rx="2.5" />
            <rect x="114" y="42" width="7" height="14" rx="2.5" />
            {/* Left pins */}
            <rect x="35" y="74" width="14" height="7" rx="2.5" />
            <rect x="33" y="92" width="16" height="7" rx="2.5" />
            <rect x="35" y="110" width="14" height="7" rx="2.5" />
            <rect x="38" y="128" width="12" height="7" rx="2.5" />
            {/* Right pins */}
            <rect x="142" y="74" width="14" height="7" rx="2.5" />
            <rect x="142" y="92" width="15" height="7" rx="2.5" />
          </g>

          {/* Main 3D Rounded-Bevel Microchip Torso */}
          <rect
            x="46"
            y="52"
            width="100"
            height="106"
            rx="22"
            fill="url(#chipBody3d)"
            stroke="url(#chipRim)"
            strokeWidth="2.4"
          />

          {/* Subtle Inner Etched Silicon Die Frame */}
          <rect
            x="56"
            y="62"
            width="80"
            height="86"
            rx="15"
            fill="#141310"
            stroke="#302D25"
            strokeWidth="1.2"
          />

          {/* Warm Top Specular Highlight */}
          <path
            d="M66 56 H126"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Pin-1 Golden Orientation Mark */}
          <circle cx="65" cy="71" r="2.5" fill="#F2A900" />

          {/* Expressive Pixar-Style Eyes */}
          <g className="dsrn-mascot-blink">
            {/* Left Eye Socket & Glossy Lens */}
            <ellipse cx="79" cy="96" rx="13" ry="14" fill="url(#eyeLens)" stroke="#3D382C" strokeWidth="1.2" />
            {/* Right Eye Socket & Glossy Lens */}
            <ellipse cx="113" cy="96" rx="13" ry="14" fill="url(#eyeLens)" stroke="#3D382C" strokeWidth="1.2" />

            {mood === "happy" ? (
              <>
                <path
                  d="M71 97 Q79 88 87 97"
                  stroke="#FFBD45"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M105 97 Q113 88 121 97"
                  stroke="#FFBD45"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
              </>
            ) : (
              <>
                {/* Glowing Golden-Amber Iris */}
                <circle
                  cx={79 + pupilShiftX}
                  cy={96 + pupilShiftY}
                  r={mood === "discovering" ? "7.5" : "6.8"}
                  fill="#F2A900"
                />
                <circle
                  cx={79 + pupilShiftX}
                  cy={96 + pupilShiftY}
                  r="3.4"
                  fill="#12110E"
                />
                <circle
                  cx={76.5 + pupilShiftX}
                  cy={93 + pupilShiftY}
                  r="2.4"
                  fill="#FFFFFF"
                />
                <circle
                  cx={81.5 + pupilShiftX}
                  cy={99 + pupilShiftY}
                  r="1"
                  fill="#FFFFFF"
                  fillOpacity="0.7"
                />

                <circle
                  cx={113 + pupilShiftX}
                  cy={96 + pupilShiftY}
                  r={mood === "discovering" ? "7.5" : "6.8"}
                  fill="#F2A900"
                />
                <circle
                  cx={113 + pupilShiftX}
                  cy={96 + pupilShiftY}
                  r="3.4"
                  fill="#12110E"
                />
                <circle
                  cx={110.5 + pupilShiftX}
                  cy={93 + pupilShiftY}
                  r="2.4"
                  fill="#FFFFFF"
                />
                <circle
                  cx={115.5 + pupilShiftX}
                  cy={99 + pupilShiftY}
                  r="1"
                  fill="#FFFFFF"
                  fillOpacity="0.7"
                />
              </>
            )}
          </g>

          {/* Subtle Expressive Eyebrows */}
          {mood === "curious" && (
            <>
              <path d="M68 79 Q79 75 88 80" stroke="#FFBD45" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M104 77 Q114 71 124 76" stroke="#FFBD45" strokeWidth="2.2" strokeLinecap="round" />
            </>
          )}
          {mood === "concerned" && (
            <>
              <path d="M68 82 L88 77" stroke="#E65B48" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M104 77 L124 82" stroke="#E65B48" strokeWidth="2.2" strokeLinecap="round" />
            </>
          )}
          {mood === "discovering" && (
            <>
              <path d="M68 76 Q79 71 89 76" stroke="#FFBD45" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M103 76 Q113 71 124 76" stroke="#FFBD45" strokeWidth="2.4" strokeLinecap="round" />
            </>
          )}

          {/* Expressive Minimal Mouth */}
          {mood === "happy" || mood === "discovering" ? (
            <path
              d="M88 119 Q96 127 104 119"
              stroke="#F5F1E8"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          ) : mood === "concerned" ? (
            <path
              d="M89 124 Q96 118 103 124"
              stroke="#E65B48"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          ) : mood === "thinking" || mood === "working" ? (
            <path
              d="M91 121 H101"
              stroke="#A5A195"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M90 120 Q96 124 102 120"
              stroke="#F5F1E8"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Left Arm reaching around to cradle the Miniature PC */}
          <path
            d="M52 126 Q64 148 110 144"
            stroke="#2C2922"
            strokeWidth="8.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* THE MINIATURE DESKTOP PC CARRIED BY THE CHIP */}
          <g transform="translate(112, 92)">
            {/* Desktop PC Tower Base */}
            <rect
              x="4"
              y="52"
              width="76"
              height="16"
              rx="4"
              fill="url(#pcCaseWarm)"
              stroke="#8F8776"
              strokeWidth="1.2"
            />
            {/* Floppy / Drive slot & power LED */}
            <rect x="44" y="58" width="24" height="3.5" rx="1.5" fill="#464135" />
            <circle cx="14" cy="60" r="2.2" fill={pcScreenAccent} />
            <rect x="22" y="58.5" width="12" height="3" rx="1" fill="#A5A195" />

            {/* Monitor Neck */}
            <rect x="33" y="46" width="18" height="7" fill="#A9A08E" />

            {/* 3D Retro-Modern CRT Monitor Casing */}
            <path
              d="M72 6 L82 11 V44 L72 48 Z"
              fill="url(#pcCaseSide)"
            />
            <rect
              x="6"
              y="4"
              width="68"
              height="46"
              rx="7"
              fill="url(#pcCaseWarm)"
              stroke="#8F8776"
              strokeWidth="1.3"
            />

            {/* Recessed Dark Phosphor Display Bezel */}
            <rect
              x="12"
              y="10"
              width="56"
              height="34"
              rx="4"
              fill="#0E0E0B"
              stroke="#302D25"
              strokeWidth="1"
            />

            {/* Live Screen Graphics reflecting Mascot Mood */}
            {mood === "discovering" ? (
              <>
                <path
                  d="M17 33 H29 V22 H41 V33 H50 L56 17 L63 29"
                  stroke="#F2A900"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <circle cx="56" cy="17" r="2.5" fill="#E65B48" />
              </>
            ) : mood === "happy" ? (
              <path
                d="M31 27 L38 34 L51 20"
                stroke="#25B47A"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ) : mood === "concerned" ? (
              <>
                <line x1="33" y1="20" x2="47" y2="34" stroke="#E65B48" strokeWidth="2.6" strokeLinecap="round" />
                <line x1="47" y1="20" x2="33" y2="34" stroke="#E65B48" strokeWidth="2.6" strokeLinecap="round" />
              </>
            ) : (
              <>
                {/* Crisp square-wave replay signal + blinking cursor on mini PC */}
                <path
                  d="M17 31 H25 V21 H36 V31 H46 V23 H58"
                  stroke={pcScreenAccent}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <rect
                  x="60"
                  y="20"
                  width="3"
                  height="9"
                  fill={pcScreenAccent}
                  className="dsrn-cursor-blink"
                />
              </>
            )}

            {/* Tiny Attached Keyboard Strip */}
            <rect
              x="12"
              y="70"
              width="60"
              height="6"
              rx="2.5"
              fill="#E5DEC9"
              stroke="#8F8776"
              strokeWidth="0.9"
            />
          </g>

          {/* Right Arm + Golden-Tipped Hands Holding the Mini PC Securely */}
          <path
            d="M142 122 Q166 130 170 144"
            stroke="#2C2922"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="114" cy="144" r="6" fill="url(#copperPin)" />
          <circle cx="171" cy="146" r="6" fill="url(#copperPin)" />

          {/* Subtle Discovering Spark above chip when a divergence is caught */}
          {mood === "discovering" && (
            <g stroke="#FFBD45" strokeWidth="2.2" strokeLinecap="round">
              <line x1="96" y1="22" x2="96" y2="31" />
              <line x1="78" y1="27" x2="84" y2="33" />
              <line x1="114" y1="27" x2="108" y2="33" />
            </g>
          )}
        </g>
      </svg>

      {caption && (
        <span className="mt-1 font-mono text-[11px] text-[#A5A195]">
          {caption}
        </span>
      )}
    </div>
  );
}
