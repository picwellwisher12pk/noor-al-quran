"use client";

import React from "react";
import { useAudio, RepeatMode } from "@/context/AudioContext";
import { useDesktopWorkspace } from "@/context/DesktopWorkspaceContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Repeat,
  Repeat1,
  Volume2,
  X,
  Gauge,
  Loader2,
} from "lucide-react";

export function AudioPlayerBar() {
  const {
    isPlaying,
    isLoading,
    isPlayingBismillah,
    isPlayingTranslation,
    isTranslationLoading,
    currentVerseKey,
    currentReciter,
    currentTime,
    duration,
    translationCurrentTime,
    translationDuration,
    playbackRate,
    repeatMode,
    togglePlayPause,
    toggleTranslationPlayPause,
    playNextVerse,
    playPreviousVerse,
    seek,
    seekTranslation,
    setPlaybackRate,
    setRepeatMode,
    stopAudio,
  } = useAudio();

  const { chapters } = useDesktopWorkspace();
  const { isUrdu } = useLanguage();

  if (!currentVerseKey && !isPlaying && !isPlayingTranslation) return null;

  const [rawChapterId, rawVerseNum] = (currentVerseKey ?? "1:1").split(":");
  const chapterId = Number(rawChapterId) || 1;
  const verseNum = Number(rawVerseNum) || 1;
  const chapter = chapters.find((c) => c.id === chapterId);
  const surahName = chapter?.name_simple ?? `Surah ${chapterId}`;

  const activeCurrentTime = isPlayingTranslation ? translationCurrentTime : currentTime;
  const activeDuration = isPlayingTranslation ? translationDuration : duration;
  const activeLoading = isPlayingTranslation ? isTranslationLoading : isLoading;
  const activePlaying = isPlaying || isPlayingTranslation;

  const handleActiveToggle = () => {
    if (isPlayingTranslation) {
      toggleTranslationPlayPause();
    } else {
      togglePlayPause();
    }
  };

  const handleSeek = (time: number) => {
    if (isPlayingTranslation) {
      seekTranslation(time);
    } else {
      seek(time);
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return "0:00";
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const cycleRepeatMode = () => {
    const modes: RepeatMode[] = ["none", "verse", "infinite"];
    const nextIdx = (modes.indexOf(repeatMode) + 1) % modes.length;
    setRepeatMode(modes[nextIdx]);
  };

  const cyclePlaybackRate = () => {
    const rates = [0.75, 1, 1.25, 1.5];
    const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length;
    setPlaybackRate(rates[nextIdx]);
  };

  return (
    <div className="hidden md:flex flex-none w-full z-30 bg-[var(--surface-raised)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-4 py-2 select-none transition-colors">
      <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: Surah, Ayah & Stream Info */}
        <div className="flex items-center gap-3 w-1/4 min-w-0">
          <div className="h-9 w-9 shrink-0 rounded-xl bg-[var(--primary)]/12 border border-[var(--primary)]/30 flex items-center justify-center text-[var(--primary)]">
            <Volume2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--foreground)] truncate">
              <span className="truncate">
                {isPlayingBismillah
                  ? `Bismillah • ${surahName}`
                  : `${surahName} : ${verseNum}`}
              </span>
              <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-[var(--primary)]/12 text-[var(--primary)] border border-[var(--primary)]/25 shrink-0">
                {isPlayingTranslation
                  ? isUrdu
                    ? "ترجمہ"
                    : "Translation"
                  : isUrdu
                  ? "تلاوت"
                  : "Arabic"}
              </span>
            </div>
            <div className="text-[11px] text-[var(--muted-foreground)] truncate">
              {currentReciter ? currentReciter.reciter_name : "Mishari Rashid al-Afasy"}
            </div>
          </div>
        </div>

        {/* Center: Playback Controls & Scrubber */}
        <div className="flex items-center gap-3 flex-1 max-w-xl">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={playPreviousVerse}
              aria-label="Previous verse"
              className="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
              title="Previous Ayah"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleActiveToggle}
              disabled={activeLoading}
              aria-label={activePlaying ? "Pause" : "Play"}
              className="h-8 w-8 rounded-full bg-[var(--primary)] hover:bg-[var(--primary)]/85 text-white flex items-center justify-center shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              {activeLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : activePlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={playNextVerse}
              aria-label="Next verse"
              className="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
              title="Next Ayah"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="text-[10px] font-mono text-[var(--muted-foreground)] w-9 text-right shrink-0">
              {formatTime(activeCurrentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={activeDuration > 0 ? activeDuration : 100}
              step={0.1}
              value={activeCurrentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Seek audio position"
              className="w-full h-1.5 bg-[var(--border-subtle)] rounded-lg appearance-none cursor-pointer accent-[var(--primary)]"
            />
            <span className="text-[10px] font-mono text-[var(--muted-foreground)] w-9 shrink-0">
              {activeDuration > 0 ? formatTime(activeDuration) : "--:--"}
            </span>
          </div>
        </div>

        {/* Right: Repeat, Speed, Close */}
        <div className="flex items-center justify-end gap-1.5 w-1/4 shrink-0">
          <button
            type="button"
            onClick={cycleRepeatMode}
            title={
              repeatMode === "none"
                ? "Repeat: Off"
                : repeatMode === "verse"
                ? "Repeat: Loop 3x for Memorization"
                : "Repeat: Infinite"
            }
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              repeatMode !== "none"
                ? "bg-[var(--primary)]/12 border-[var(--primary)]/40 text-[var(--primary)]"
                : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
            }`}
          >
            {repeatMode === "verse" ? (
              <>
                <Repeat1 className="h-3.5 w-3.5" />
                <span className="text-[10px] font-mono">3x</span>
              </>
            ) : repeatMode === "infinite" ? (
              <>
                <Repeat className="h-3.5 w-3.5" />
                <span className="text-[10px] font-mono">∞</span>
              </>
            ) : (
              <Repeat className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={cyclePlaybackRate}
            title="Playback Speed"
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
          >
            <Gauge className="h-3.5 w-3.5" />
            <span className="text-[10px] font-mono">{playbackRate}x</span>
          </button>

          <button
            type="button"
            onClick={stopAudio}
            aria-label="Stop and close audio player"
            title="Stop & Close Player"
            className="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
