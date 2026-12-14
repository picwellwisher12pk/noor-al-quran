import React from "react";

interface RibbonMarkerIconProps {
  className?: string;
  active?: boolean;
}

/**
 * Classic book-ribbon marker icon (distinct from the standard Bookmark icon).
 * Features a top page-edge fold bar and a slender swallowtail ribbon body.
 */
export function RibbonMarkerIcon({
  className = "h-4 w-4",
  active = false,
}: RibbonMarkerIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top book-edge clip/fold */}
      <path
        d="M5 3.5H19"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Slender hanging ribbon with swallowtail V-cut */}
      <path
        d="M8.5 3.5V20.5L12 17.25L15.5 20.5V3.5"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle center crease/weave detail when inactive for distinct silhouette */}
      {!active && (
        <path
          d="M12 6.5V13.5"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
      )}
    </svg>
  );
}
