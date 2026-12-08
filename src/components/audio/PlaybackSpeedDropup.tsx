"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronUp } from "lucide-react";

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5];

interface PlaybackSpeedDropupProps {
  playbackRate: number;
  onChangeRate: (rate: number) => void;
  accent?: "primary" | "teal";
}

export function PlaybackSpeedDropup({
  playbackRate,
  onChangeRate,
  accent = "primary",
}: PlaybackSpeedDropupProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  const activeTextClass =
    accent === "teal"
      ? "text-teal-700 dark:text-teal-300 bg-teal-500/15 border-teal-500/30"
      : "text-[var(--primary)] bg-[var(--primary)]/15 border-[var(--primary)]/30";

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-label={`Playback speed ${playbackRate}x`}
        aria-expanded={open}
        title="Playback speed"
        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-semibold transition-colors cursor-pointer ${
          playbackRate !== 1
            ? activeTextClass
            : "border-[var(--card-border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
        }`}
      >
        <span>{playbackRate}x</span>
        <ChevronUp
          className={`h-2.5 w-2.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-full right-0 mb-1.5 z-30 min-w-[64px] rounded-lg border border-[var(--card-border)] bg-[var(--surface-raised)] shadow-lg py-1 flex flex-col"
        >
          {PLAYBACK_RATES.map((rate) => {
            const isSelected = playbackRate === rate;
            return (
              <button
                key={rate}
                type="button"
                onClick={() => {
                  onChangeRate(rate);
                  setOpen(false);
                }}
                className={`px-2.5 py-1 text-[11px] font-mono text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  isSelected
                    ? accent === "teal"
                      ? "bg-teal-500/15 text-teal-700 dark:text-teal-300 font-bold"
                      : "bg-[var(--primary)]/15 text-[var(--primary)] font-bold"
                    : "text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
                }`}
              >
                <span>{rate}x</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
