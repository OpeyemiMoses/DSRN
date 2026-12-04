import React from "react";

/**
 * TapeOut microchip / IC die vector mark matching the TapeOut visual identity
 * (square silicon die with perimeter pins and inner circuit core).
 */
export function TapeOutMark({
  size = 16,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Top & bottom IC pins */}
      <path
        d="M8.5 2.5V5.5M12 2.5V5.5M15.5 2.5V5.5M8.5 18.5V21.5M12 18.5V21.5M15.5 18.5V21.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Left & right IC pins */}
      <path
        d="M2.5 8.5H5.5M2.5 12H5.5M2.5 15.5H5.5M18.5 8.5H21.5M18.5 12H21.5M18.5 15.5H21.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Package & inner silicon die */}
      <rect
        x="5.5"
        y="5.5"
        width="13"
        height="13"
        rx="2.2"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <rect
        x="9"
        y="9"
        width="6"
        height="6"
        rx="0.9"
        fill="#A855F7"
      />
    </svg>
  );
}

/**
 * X Layer 5-square mosaic "X" vector mark (matching OKX / X Layer official brand geometry).
 */
export function XLayerMark({
  size = 16,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="3" width="6" height="6" rx="1" fill="currentColor" />
      <rect x="15" y="3" width="6" height="6" rx="1" fill="currentColor" />
      <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" />
      <rect x="3" y="15" width="6" height="6" rx="1" fill="currentColor" />
      <rect x="15" y="15" width="6" height="6" rx="1" fill="currentColor" />
    </svg>
  );
}

export function TapeOutBadgeInline({
  className = "",
  iconSize = 15,
}: {
  className?: string;
  iconSize?: number;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-medium ${className}`}>
      <TapeOutMark size={iconSize} className="text-[#E4E4F0]" />
      <span>TapeOut</span>
    </span>
  );
}

export function XLayerBadgeInline({
  className = "",
  iconSize = 14,
}: {
  className?: string;
  iconSize?: number;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-medium ${className}`}>
      <XLayerMark size={iconSize} className="text-[#F4F4F8]" />
      <span>X Layer</span>
    </span>
  );
}
