import React from "react";

/**
 * Official TapeOut brand mark: twin symmetric outlined trapezoids facing each
 * other across a clean central gap (matching @TapeOutWorld official identity).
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
      <path
        d="M2.8 4.4L10.6 8.8V15.2L2.8 19.6V4.4Z"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinejoin="miter"
      />
      <path
        d="M21.2 4.4L13.4 8.8V15.2L21.2 19.6V4.4Z"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinejoin="miter"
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
  iconSize = 16,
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
      <XLayerMark size={iconSize} className="text-[#F5F1E8]" />
      <span>X Layer</span>
    </span>
  );
}
