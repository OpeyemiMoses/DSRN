import React from "react";

interface BrandLogoProps {
  variant?: "wordmark" | "symbol" | "stacked";
  theme?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  className?: string;
}

export function DsrnSymbol({
  size = 28,
  theme = "dark",
  className = "",
}: {
  size?: number;
  theme?: "dark" | "light";
  className?: string;
}) {
  const dieBg = theme === "dark" ? "#0D1217" : "#F8FAFC";
  const coreBg = theme === "dark" ? "#070A0D" : "#FFFFFF";
  const pinColor = theme === "dark" ? "#8A6327" : "#A67C37";
  const frameColor = "#D4A359";
  const playFill = "#10D996";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* QFN / IC perimeter copper leads */}
      <path
        d="M22 7V14M32 7V14M42 7V14M22 50V57M32 50V57M42 50V57M7 22H14M7 32H14M7 42H14M50 22H57M50 32H57M50 42H57"
        stroke={pinColor}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* ENIG Gold silicon package frame */}
      <rect
        x="14"
        y="14"
        width="36"
        height="36"
        rx="5"
        fill={dieBg}
        stroke={frameColor}
        strokeWidth="2.4"
      />
      {/* Inner etched die cavity */}
      <rect
        x="20"
        y="20"
        width="24"
        height="24"
        rx="2.5"
        fill={coreBg}
        stroke="#2F3E4D"
        strokeWidth="1.2"
      />
      {/* Pin-1 orientation gold fiducial dot */}
      <circle cx="18" cy="18" r="1.5" fill="#E6BA73" />
      {/* Deterministic replay trigger */}
      <path d="M27.5 26.5L39 32L27.5 37.5V26.5Z" fill={playFill} />
    </svg>
  );
}

export function BrandLogo({
  variant = "wordmark",
  theme = "dark",
  size = "md",
  showSubtitle = false,
  className = "",
}: BrandLogoProps) {
  const iconSize = size === "sm" ? 26 : size === "lg" ? 42 : 30;
  const wordmarkSize =
    size === "sm"
      ? "text-base tracking-[0.15em]"
      : size === "lg"
        ? "text-2xl tracking-[0.16em]"
        : "text-lg tracking-[0.15em]";
  const textColor = theme === "dark" ? "text-[#EEF2F5]" : "text-[#070A0D]";
  const subColor = theme === "dark" ? "text-[#98A6B3]" : "text-[#52606D]";

  if (variant === "symbol") {
    return <DsrnSymbol size={iconSize} theme={theme} className={className} />;
  }

  if (variant === "stacked") {
    return (
      <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
        <DsrnSymbol size={iconSize} theme={theme} />
        <div className="text-center">
          <div className={`font-bold leading-none ${wordmarkSize} ${textColor}`}>
            DSRN
          </div>
          {showSubtitle && (
            <div className={`mt-1 text-xs ${subColor}`}>
              Deterministic State Replay Network
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <DsrnSymbol size={iconSize} theme={theme} />
      <div className="flex flex-col">
        <span className={`font-bold leading-none ${wordmarkSize} ${textColor}`}>
          DSRN
        </span>
        {showSubtitle && (
          <span className={`mt-1 text-[11px] leading-none ${subColor}`}>
            Deterministic State Replay Network
          </span>
        )}
      </div>
    </div>
  );
}
