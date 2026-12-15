"use client";

import React, { useId } from "react";
import type { LastReadRibbonStyle } from "@/types/quran";

export const RIBBON_GOLD = "#c99a2e";
export const RIBBON_GOLD_LIGHT = "#e2b847";
export const RIBBON_GOLD_DARK = "#8a6a1c";

interface LastReadRibbonProps {
  variant?: LastReadRibbonStyle;
  /** Static render (no entrance/hover motion) — used for settings previews. */
  still?: boolean;
  className?: string;
}

/**
 * Decorative bookmark that hangs in the left gutter of the last-read verse card.
 * Purely visual (aria-hidden, pointer-events-none) so it never blocks content.
 */
export function LastReadRibbon({ variant = "tassel", still = false, className = "" }: LastReadRibbonProps) {
  const uid = useId().replace(/:/g, "");
  const motion = still ? "" : `naq-ribbon naq-ribbon--${variant}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none origin-top drop-shadow-md ${motion} ${className}`}
    >
      {variant === "tassel" && <TasselSvg />}
      {variant === "satin" && <SatinSvg uid={uid} />}
      {variant === "gilded" && <GildedSvg uid={uid} />}
    </div>
  );
}

function TasselSvg() {
  return (
    <svg width="20" height="96" viewBox="0 0 20 96" className="block">
      {/* Braided cord */}
      <path d="M10 0V52" style={{ stroke: "var(--primary)" }} strokeWidth="2.4" />
      <path d="M10 0V52" stroke="#fff" strokeOpacity=".35" strokeWidth=".8" strokeDasharray="1.5 2.5" />
      {/* Knot + cap */}
      <circle cx="10" cy="55" r="4" fill={RIBBON_GOLD_LIGHT} stroke={RIBBON_GOLD_DARK} strokeWidth=".6" />
      <path d="M6 59H14L15 64H5Z" fill={RIBBON_GOLD} />
      {/* Tassel strands */}
      <g style={{ stroke: "var(--primary)" }} strokeWidth="1.3" strokeLinecap="round">
        <path d="M6 64L3.5 90" />
        <path d="M8 64L7 92" />
        <path d="M10 64V93" />
        <path d="M12 64L13 92" />
        <path d="M14 64L16.5 90" />
      </g>
      <path d="M5 70H15" stroke={RIBBON_GOLD} strokeWidth="1.6" />
    </svg>
  );
}

function SatinSvg({ uid }: { uid: string }) {
  return (
    <svg width="18" height="78" viewBox="0 0 18 78" className="block">
      <defs>
        <linearGradient id={`sat-${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".35" />
          <stop offset=".35" stopColor="#fff" stopOpacity=".28" />
          <stop offset=".55" stopColor="#fff" stopOpacity=".05" />
          <stop offset="1" stopColor="#000" stopOpacity=".4" />
        </linearGradient>
        <clipPath id={`clip-${uid}`}>
          <path d="M0 0H18V78L9 69L0 78Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip-${uid})`}>
        <rect width="18" height="78" style={{ fill: "var(--primary)" }} />
        <rect width="18" height="78" fill={`url(#sat-${uid})`} />
        <rect className="naq-ribbon-sheen" width="18" height="24" fill="#fff" opacity=".18" />
        <rect width="18" height="4" fill="#000" opacity=".3" />
      </g>
      <path d="M3 6V72M15 6V72" stroke="#fff" strokeOpacity=".45" strokeDasharray="2 2" strokeWidth=".8" />
    </svg>
  );
}

function GildedSvg({ uid }: { uid: string }) {
  return (
    <svg width="22" height="86" viewBox="0 0 22 86" className="block">
      <defs>
        <linearGradient id={`gil-${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".3" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".18" />
          <stop offset="1" stopColor="#000" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <path d="M0 0H22V86L11 76L0 86Z" style={{ fill: "var(--primary)" }} />
      <path d="M0 0H22V86L11 76L0 86Z" fill={`url(#gil-${uid})`} />
      <path d="M2.5 0V80M19.5 0V80" stroke={RIBBON_GOLD} strokeWidth="1.2" />
      {/* Rub el Hizb star */}
      <g transform="translate(11 58)" fill={RIBBON_GOLD_LIGHT} stroke={RIBBON_GOLD_DARK} strokeWidth=".5">
        <rect x="-5" y="-5" width="10" height="10" />
        <rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" />
        <circle r="2" style={{ fill: "var(--primary)" }} stroke="none" />
      </g>
      <circle cx="11" cy="14" r="1.2" fill={RIBBON_GOLD_LIGHT} />
      <circle cx="11" cy="22" r="1.2" fill={RIBBON_GOLD_LIGHT} />
      <circle cx="11" cy="30" r="1.2" fill={RIBBON_GOLD_LIGHT} />
    </svg>
  );
}
