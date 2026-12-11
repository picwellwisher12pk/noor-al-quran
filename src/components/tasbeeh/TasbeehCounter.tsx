"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Volume2,
  VolumeX,
  Vibrate,
  RotateCcw,
  Plus,
  Trash2,
  Target,
  Infinity as InfinityIcon,
  BookHeart,
  Repeat,
  CheckCircle2,
  Minus,
  Sparkles,
} from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { useLanguage } from "@/context/LanguageContext";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { MASNOON_DUAS } from "@/data/masnoonDuas";
import { FATIMAH_SEQUENCE_STEPS, TASBEEH_PRESETS } from "@/data/tasbeehPresets";
import { TasbeehItem, TasbeehPersistedState, TasbeehSoundMode } from "@/types/duas";
import {
  DEFAULT_TASBEEH_STATE,
  loadTasbeehState,
  saveTasbeehState,
} from "@/services/tasbeehStorage";
import { playTasbeehTone, triggerTasbeehHaptic } from "@/utils/tasbeehFeedback";

export function TasbeehCounter() {
  const { isUrdu, isEnglish, isBilingual } = useLanguage();
  const { prefs } = useReadingPreferences();
  const showEnglish = prefs.showTranslation && (isEnglish || isBilingual);
  const showUrdu = prefs.showUrduTranslation && (isUrdu || isBilingual);
  const effectiveShowUrdu = showUrdu || (!showEnglish && isUrdu);
  const effectiveShowEnglish = showEnglish || (!showUrdu && !isUrdu);
  const searchParams = useSearchParams();
  const duaParam = searchParams.get("dua");

  const [state, setState] = useState<TasbeehPersistedState>(DEFAULT_TASBEEH_STATE);
  const [hydrated, setHydrated] = useState(false);

  // Visual tap feedback
  const [tapPulse, setTapPulse] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);

  // In-app modals (no native alert/prompt)
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customPhrase, setCustomPhrase] = useState("");
  const [customMeaning, setCustomMeaning] = useState("");
  const [customTargetInput, setCustomTargetInput] = useState("33");
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [isTargetEditorOpen, setIsTargetEditorOpen] = useState(false);
  const [manualTargetInput, setManualTargetInput] = useState("33");

  // Load persisted state + handle ?dua=<id> deep-link
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const loaded = loadTasbeehState();
      let nextState = loaded;

      if (duaParam) {
        const matchedDua = MASNOON_DUAS.find((d) => d.id === duaParam);
        if (matchedDua) {
          const customId = `dua_${matchedDua.id}`;
          const existsInCustom = loaded.customItems.some((c) => c.id === customId);
          const duaItem: TasbeehItem = {
            id: customId,
            arabic: matchedDua.arabic,
            transliteration: matchedDua.transliteration,
            meaningEn: matchedDua.titleEn,
            meaningUr: matchedDua.titleUr,
            defaultTarget: matchedDua.recommendedCount || 33,
            isCustom: true,
          };
          nextState = {
            ...loaded,
            sequenceMode: false,
            selectedId: customId,
            customItems: existsInCustom ? loaded.customItems : [duaItem, ...loaded.customItems],
          };
        }
      }

      setState(nextState);
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [duaParam]);

  // Persist on change
  useEffect(() => {
    if (!hydrated) return;
    saveTasbeehState(state);
  }, [state, hydrated]);

  const allItems = useMemo(
    () => [...state.customItems, ...TASBEEH_PRESETS],
    [state.customItems]
  );

  const activeItem = useMemo(() => {
    if (state.sequenceMode) {
      const step = FATIMAH_SEQUENCE_STEPS[state.sequenceStep] || FATIMAH_SEQUENCE_STEPS[0];
      return {
        id: `fatimah_step_${state.sequenceStep}`,
        arabic: step.arabic,
        transliteration: step.transliteration,
        meaningEn: step.meaningEn,
        meaningUr: step.meaningUr,
        defaultTarget: step.target,
      } satisfies TasbeehItem;
    }
    return allItems.find((item) => item.id === state.selectedId) || TASBEEH_PRESETS[0];
  }, [allItems, state.selectedId, state.sequenceMode, state.sequenceStep]);

  const currentCount = state.countsById[activeItem.id] || 0;
  const activeTarget = state.sequenceMode
    ? activeItem.defaultTarget
    : state.targetOverrides[activeItem.id] ?? activeItem.defaultTarget;

  const progressRatio =
    state.targetEnabled && activeTarget > 0
      ? Math.min(1, currentCount / activeTarget)
      : 0;

  const handleTap = () => {
    const nextCount = currentCount + 1;
    const hitTarget = state.targetEnabled && activeTarget > 0 && nextCount === activeTarget;

    playTasbeehTone(state.soundMode, hitTarget);
    triggerTasbeehHaptic(state.vibrationEnabled, hitTarget);

    setTapPulse(true);
    setTimeout(() => setTapPulse(false), 140);

    if (hitTarget) {
      setJustCompleted(true);
      setTimeout(() => setJustCompleted(false), 1200);
    }

    setState((prev) => {
      // Auto-advance Tasbeeh-e-Fatimah sequence when target is reached
      if (prev.sequenceMode && nextCount >= activeTarget) {
        const nextStep = ((prev.sequenceStep + 1) % 3) as 0 | 1 | 2;
        return {
          ...prev,
          countsById: {
            ...prev.countsById,
            [activeItem.id]: 0,
          },
          sequenceStep: nextStep,
          lifetimeTotal: prev.lifetimeTotal + 1,
        };
      }

      return {
        ...prev,
        countsById: {
          ...prev.countsById,
          [activeItem.id]: nextCount,
        },
        lifetimeTotal: prev.lifetimeTotal + 1,
      };
    });
  };

  const handleResetCurrent = () => {
    setState((prev) => ({
      ...prev,
      countsById: {
        ...prev.countsById,
        [activeItem.id]: 0,
      },
    }));
    setConfirmResetOpen(false);
  };

  const handleSelectItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      sequenceMode: false,
      selectedId: id,
    }));
  };

  const handleSelectFatimahSequence = () => {
    setState((prev) => ({
      ...prev,
      sequenceMode: true,
      targetEnabled: true,
    }));
  };

  const handleSetTarget = (newTarget: number) => {
    const clamped = Math.max(1, Math.min(99999, Math.floor(newTarget)));
    setState((prev) => ({
      ...prev,
      targetEnabled: true,
      targetOverrides: {
        ...prev.targetOverrides,
        [activeItem.id]: clamped,
      },
    }));
  };

  const handleToggleTargetEnabled = () => {
    if (state.sequenceMode) return; // Sequence mode requires targets
    setState((prev) => ({
      ...prev,
      targetEnabled: !prev.targetEnabled,
    }));
  };

  const cycleSoundMode = () => {
    const order: TasbeehSoundMode[] = ["chime", "click", "off"];
    const next = order[(order.indexOf(state.soundMode) + 1) % order.length];
    setState((prev) => ({ ...prev, soundMode: next }));
    if (next !== "off") {
      playTasbeehTone(next, false);
    }
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customPhrase.trim();
    if (!trimmed) return;
    const parsedTarget = Math.max(1, Math.min(99999, Number(customTargetInput) || 33));
    const newItem: TasbeehItem = {
      id: `custom_${Date.now()}`,
      arabic: trimmed,
      meaningEn: customMeaning.trim() || "Custom Dhikr",
      meaningUr: customMeaning.trim() || "ذکر",
      defaultTarget: parsedTarget,
      isCustom: true,
    };

    setState((prev) => ({
      ...prev,
      sequenceMode: false,
      selectedId: newItem.id,
      customItems: [newItem, ...prev.customItems],
    }));

    setCustomPhrase("");
    setCustomMeaning("");
    setCustomTargetInput("33");
    setIsCustomModalOpen(false);
  };

  const handleDeleteCustom = (id: string) => {
    setState((prev) => {
      const remaining = prev.customItems.filter((c) => c.id !== id);
      const nextSelected = prev.selectedId === id ? TASBEEH_PRESETS[0].id : prev.selectedId;
      return {
        ...prev,
        customItems: remaining,
        selectedId: nextSelected,
      };
    });
  };

  // SVG Ring math
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-4 pb-24 flex flex-col gap-4 min-h-[calc(100dvh-7.5rem)] text-[var(--foreground)]">
      {/* Top Bar: Switcher + Lifetime Count */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)]">
          <Link
            href="/duas"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)] transition-colors flex items-center gap-1.5"
          >
            <BookHeart className="h-3.5 w-3.5" />
            <span>{isUrdu ? "دعائیں" : "Duain"}</span>
          </Link>
          <span className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5">
            <Repeat className="h-3.5 w-3.5" />
            <span>{isUrdu ? "تسبیح" : "Tasbeeh"}</span>
          </span>
        </div>

        <div className="px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs font-semibold flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
          <span className="text-[var(--muted-foreground)]">
            {isUrdu ? "کل ذکر:" : "Total:"}
          </span>
          <span className="font-mono text-[var(--foreground)]">{state.lifetimeTotal}</span>
        </div>
      </div>

      {/* Dhikr Selector Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setIsCustomModalOpen(true)}
          className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap bg-[var(--primary)]/12 hover:bg-[var(--primary)]/20 border border-[var(--primary)]/35 text-[var(--primary)] flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{isUrdu ? "اپنا ذکر" : "Custom"}</span>
        </button>

        <button
          type="button"
          onClick={handleSelectFatimahSequence}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
            state.sequenceMode
              ? "bg-[var(--primary)] text-white border-[var(--primary)] shadow-xs"
              : "bg-[var(--surface-raised)] text-[var(--muted-foreground)] border-[var(--border-subtle)] hover:text-[var(--foreground)]"
          }`}
        >
          {isUrdu ? "تسبیحِ فاطمہ (33·33·34)" : "Tasbeeh Fatimah (33·33·34)"}
        </button>

        {allItems.map((item) => {
          const isSelected = !state.sequenceMode && activeItem.id === item.id;
          return (
            <div key={item.id} className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => handleSelectItem(item.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-[var(--primary)] text-white border-[var(--primary)] shadow-xs"
                    : "bg-[var(--surface-raised)] text-[var(--muted-foreground)] border-[var(--border-subtle)] hover:text-[var(--foreground)]"
                }`}
              >
                <span className="max-w-[140px] truncate">
                  {item.transliteration || item.arabic}
                </span>
              </button>
              {item.isCustom && (
                <button
                  type="button"
                  onClick={() => handleDeleteCustom(item.id)}
                  aria-label="Delete custom dhikr"
                  className="ml-1 p-1 rounded-full text-[var(--muted-foreground)] hover:text-rose-500 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Controls Strip: Sound, Vibration, Target Toggle & Adjuster, Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)]">
        <div className="flex items-center gap-1.5">
          {/* Sound Mode */}
          <button
            type="button"
            onClick={cycleSoundMode}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              state.soundMode !== "off"
                ? "bg-[var(--primary)]/12 border-[var(--primary)]/30 text-[var(--primary)]"
                : "bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--muted-foreground)]"
            }`}
            title="Cycle sound feedback"
          >
            {state.soundMode === "off" ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
            <span className="capitalize">
              {state.soundMode === "off"
                ? isUrdu
                  ? "آواز بند"
                  : "Muted"
                : state.soundMode === "click"
                ? isUrdu
                  ? "کلک"
                  : "Click"
                : isUrdu
                ? "ٹون"
                : "Tone"}
            </span>
          </button>

          {/* Vibration Toggle */}
          <button
            type="button"
            onClick={() =>
              setState((prev) => {
                const next = !prev.vibrationEnabled;
                if (next) triggerTasbeehHaptic(true, false);
                return { ...prev, vibrationEnabled: next };
              })
            }
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              state.vibrationEnabled
                ? "bg-[var(--primary)]/12 border-[var(--primary)]/30 text-[var(--primary)]"
                : "bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--muted-foreground)]"
            }`}
            title="Toggle vibration feedback"
          >
            <Vibrate className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {state.vibrationEnabled ? (isUrdu ? "وائبریشن آن" : "Vibrate") : isUrdu ? "وائبریشن آف" : "No Vibrate"}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Toggle Target On/Off */}
          {!state.sequenceMode && (
            <button
              type="button"
              onClick={handleToggleTargetEnabled}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                state.targetEnabled
                  ? "bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--foreground)] hover:border-[var(--primary)]/40"
                  : "bg-[var(--primary)]/12 border-[var(--primary)]/30 text-[var(--primary)]"
              }`}
              title={state.targetEnabled ? "Switch to Unlimited Free Count" : "Enable Target Goal"}
            >
              {state.targetEnabled ? (
                <>
                  <Target className="h-3.5 w-3.5 text-[var(--primary)]" />
                  <span>{isUrdu ? "ہدف آن" : "Goal"}</span>
                </>
              ) : (
                <>
                  <InfinityIcon className="h-3.5 w-3.5" />
                  <span>{isUrdu ? "لا محدود" : "Unlimited"}</span>
                </>
              )}
            </button>
          )}

          {/* Adjust Target Count */}
          {state.targetEnabled && !state.sequenceMode && (
            <button
              type="button"
              onClick={() => {
                setManualTargetInput(String(activeTarget));
                setIsTargetEditorOpen(true);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border border-[var(--border-subtle)] text-xs font-mono font-bold text-[var(--primary)] cursor-pointer transition-colors"
              title="Adjust target count"
            >
              {activeTarget}
            </button>
          )}

          {/* Reset */}
          <button
            type="button"
            onClick={() => {
              if (currentCount === 0) return;
              setConfirmResetOpen(true);
            }}
            disabled={currentCount === 0}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] disabled:opacity-40 flex items-center gap-1 cursor-pointer transition-colors"
            title="Reset current count"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isUrdu ? "ری سیٹ" : "Reset"}</span>
          </button>
        </div>
      </div>

      {/* Main Mobile-First Tap-Anywhere Counter Surface */}
      <button
        type="button"
        onClick={handleTap}
        aria-label="Tap to count Tasbeeh"
        className={`relative flex-1 min-h-[340px] sm:min-h-[400px] w-full rounded-3xl bg-[var(--surface-raised)] border-2 transition-all duration-150 select-none touch-manipulation flex flex-col items-center justify-between p-6 sm:p-8 text-center shadow-sm cursor-pointer overflow-hidden active:scale-[0.992] ${
          justCompleted
            ? "border-emerald-500 shadow-emerald-500/20"
            : tapPulse
            ? "border-[var(--primary)] bg-[var(--primary)]/5"
            : "border-[var(--border-subtle)] hover:border-[var(--primary)]/45"
        }`}
      >
        {/* Sequence Step Indicator */}
        {state.sequenceMode ? (
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--primary)] bg-[var(--primary)]/10 px-3 py-1 rounded-full border border-[var(--primary)]/25">
            <span>
              {isUrdu
                ? `مرحلہ ${state.sequenceStep + 1} از 3`
                : `Step ${state.sequenceStep + 1} of 3`}
            </span>
          </div>
        ) : (
          <div className="text-[11px] font-medium text-[var(--muted-foreground)]">
            {isUrdu ? "تسبیح پڑھنے کے لیے اسکرین پر کہیں بھی ٹیپ کریں" : "Tap anywhere on this card to count"}
          </div>
        )}

        {/* Phrase / Word to Repeat */}
        <div className="my-auto py-4 space-y-2.5 max-w-xl">
          <p
            className="font-arabic text-2xl sm:text-4xl leading-[1.9] font-semibold text-[var(--foreground)]"
            dir="rtl"
          >
            {activeItem.arabic}
          </p>

          {prefs.showTransliteration && activeItem.transliteration && (
            <p className="text-xs sm:text-sm font-medium text-[var(--primary)]">
              {activeItem.transliteration}
            </p>
          )}

          <div className="space-y-1 text-xs sm:text-sm text-[var(--muted-foreground)]">
            {effectiveShowEnglish && activeItem.meaningEn && (
              <p>{activeItem.meaningEn}</p>
            )}
            {effectiveShowUrdu && activeItem.meaningUr && (
              <p className="font-urdu" dir="rtl">
                {activeItem.meaningUr}
              </p>
            )}
          </div>
        </div>

        {/* Circular Progress Ring + Count Display */}
        <div className="relative flex items-center justify-center my-2">
          <svg className="h-36 w-36 -rotate-90" viewBox="0 0 148 148">
            <circle
              cx="74"
              cy="74"
              r={radius}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="8"
            />
            {state.targetEnabled && (
              <circle
                cx="74"
                cy="74"
                r={radius}
                fill="none"
                stroke={justCompleted ? "#10b981" : "var(--primary)"}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-200"
              />
            )}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`font-mono text-4xl font-bold tracking-tight transition-transform duration-150 ${
                tapPulse ? "scale-110 text-[var(--primary)]" : "text-[var(--foreground)]"
              }`}
            >
              {currentCount}
            </span>
            <span className="text-xs font-mono text-[var(--muted-foreground)] mt-0.5">
              {state.targetEnabled ? `/ ${activeTarget}` : "∞"}
            </span>
          </div>
        </div>

        {/* Completion Banner */}
        <div className="h-6 flex items-center justify-center">
          {justCompleted && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500 animate-pulse">
              <CheckCircle2 className="h-4 w-4" />
              <span>{isUrdu ? "ہدف مکمل ہو گیا!" : "Target Completed!"}</span>
            </span>
          )}
        </div>
      </button>

      {/* Custom Dhikr Modal (Recite Anything) */}
      <Modal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        maxWidth="md"
        title={isUrdu ? "اپنا ذکر یا دعا شامل کریں" : "Add Custom Dhikr / Phrase"}
      >
        <form onSubmit={handleCreateCustom} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--foreground)] mb-1.5">
              {isUrdu ? "پڑھنے کے لیے عبارت (عربی، اردو یا انگریزی)" : "Text to Repeat (Arabic, Urdu, or English)"}
            </label>
            <textarea
              required
              rows={3}
              value={customPhrase}
              onChange={(e) => setCustomPhrase(e.target.value)}
              placeholder="e.g. سُبْحَانَ اللَّهِ وَبِحَمْدِهِ or Astaghfirullah..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--foreground)] mb-1.5">
              {isUrdu ? "مطلب / عنوان (اختیاری)" : "Meaning or Label (Optional)"}
            </label>
            <input
              type="text"
              value={customMeaning}
              onChange={(e) => setCustomMeaning(e.target.value)}
              placeholder={isUrdu ? "مثلاً: استغفار" : "e.g. Seeking forgiveness"}
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--foreground)] mb-1.5">
              {isUrdu ? "تعداد کا ہدف" : "Target Count"}
            </label>
            <div className="flex items-center gap-2">
              {[33, 99, 100, 313].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCustomTargetInput(String(preset))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                    Number(customTargetInput) === preset
                      ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                      : "bg-[var(--surface-card)] text-[var(--muted-foreground)] border-[var(--border-subtle)]"
                  }`}
                >
                  {preset}
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={99999}
                value={customTargetInput}
                onChange={(e) => setCustomTargetInput(e.target.value)}
                className="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCustomModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--muted-foreground)] cursor-pointer"
            >
              {isUrdu ? "منسوخ" : "Cancel"}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-white text-xs font-semibold cursor-pointer"
            >
              {isUrdu ? "شامل کریں" : "Start Counting"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Adjust Target Count Modal */}
      <Modal
        isOpen={isTargetEditorOpen}
        onClose={() => setIsTargetEditorOpen(false)}
        maxWidth="sm"
        title={isUrdu ? "تسبیح کا ہدف مقرر کریں" : "Set Target Count"}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[7, 11, 33, 99, 100, 313, 1000].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  handleSetTarget(num);
                  setIsTargetEditorOpen(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border cursor-pointer transition-colors ${
                  activeTarget === num
                    ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                    : "bg-[var(--surface-card)] text-[var(--foreground)] border-[var(--border-subtle)] hover:border-[var(--primary)]/50"
                }`}
              >
                {num}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setManualTargetInput(String(Math.max(1, (Number(manualTargetInput) || 1) - 1)))
              }
              className="p-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--foreground)] cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              min={1}
              max={99999}
              value={manualTargetInput}
              onChange={(e) => setManualTargetInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-center font-mono text-sm font-bold text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() =>
                setManualTargetInput(String(Math.min(99999, (Number(manualTargetInput) || 0) + 1)))
              }
              className="p-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--foreground)] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsTargetEditorOpen(false)}
              className="px-3.5 py-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--muted-foreground)] cursor-pointer"
            >
              {isUrdu ? "منسوخ" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={() => {
                handleSetTarget(Number(manualTargetInput) || 33);
                setIsTargetEditorOpen(false);
              }}
              className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold cursor-pointer"
            >
              {isUrdu ? "محفوظ کریں" : "Apply"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Reset Confirmation Modal */}
      <Modal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        maxWidth="sm"
        title={isUrdu ? "تسبیح ری سیٹ کریں؟" : "Reset Counter?"}
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted-foreground)]">
            {isUrdu
              ? `کیا آپ موجودہ گنتی (${currentCount}) کو صفر کرنا چاہتے ہیں؟`
              : `Reset the current count (${currentCount}) back to 0?`}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="px-3.5 py-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--muted-foreground)] cursor-pointer"
            >
              {isUrdu ? "نہیں" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleResetCurrent}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
            >
              {isUrdu ? "ری سیٹ کریں" : "Reset"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
