import React from "react";

interface BrandLogoProps {
  variant?: "wordmark" | "symbol" | "stacked";
  theme?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  className?: string;
}

/**
 * Original DSRN isometric hexagon-cube mark rendered in Warm Ink & Golden Orange (#F2A900).
 */
export function DsrnSymbol({
  size = 28,
  theme = "dark",
  className = "",
}: {
  size?: number;
  theme?: "dark" | "light";
  className?: string;
}) {
  const innerBg = theme === "dark" ? "#0A0A09" : "#F5F1E8";
  const playFill = theme === "dark" ? "#FFBD45" : "#B87500";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M32 6L55 19.2V44.8L32 58L9 44.8V19.2L32 6Z"
        stroke="#F2A900"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M32 6L55 19.2L32 32.4L9 19.2L32 6Z"
        fill="#FFBD45"
        fillOpacity="0.34"
      />
      <path
        d="M9 19.2L32 32.4V58L9 44.8V19.2Z"
        fill="#F2A900"
        fillOpacity="0.94"
      />
      <path
        d="M55 19.2L32 32.4V58L55 44.8V19.2Z"
        fill="#B87500"
        fillOpacity="0.78"
      />
      <path
        d="M32 18.5L43.5 25.1V38.9L32 45.5L20.5 38.9V25.1L32 18.5Z"
        fill={innerBg}
      />
      <path d="M27.5 27.5L38.5 32L27.5 36.5V27.5Z" fill={playFill} />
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
  const textColor = theme === "dark" ? "text-[#FFFFFF]" : "text-[#0A0A09]";
  const subColor = theme === "dark" ? "text-[#A5A195]" : "text-[#5C574D]";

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
