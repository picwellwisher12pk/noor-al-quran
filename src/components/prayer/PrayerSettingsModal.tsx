"use client";

import React from "react";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import {
  CALCULATION_METHODS,
  DEFAULT_PRAYER_SETTINGS,
} from "@/services/prayerTimesEngine";
import {
  CalculationMethodId,
  HighLatitudeRule,
  PrayerAdjustments,
  PrayerSettings,
} from "@/types/prayer";
import { useLanguage } from "@/context/LanguageContext";

interface PrayerSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: PrayerSettings;
  onChange: (next: PrayerSettings) => void;
}

export function PrayerSettingsModal({
  isOpen,
  onClose,
  settings,
  onChange,
}: PrayerSettingsModalProps) {
  const { isUrdu } = useLanguage();

  const updateAdjustment = (key: keyof PrayerAdjustments, delta: number) => {
    onChange({
      ...settings,
      adjustments: {
        ...settings.adjustments,
        [key]: Math.max(-30, Math.min(30, settings.adjustments[key] + delta)),
      },
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      title={
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[var(--primary)]" />
          <span>{isUrdu ? "اوقاتِ نماز کی ترتیبات" : "Prayer Calculation Settings"}</span>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Calculation Method */}
        <div>
          <label className="block text-xs font-semibold text-[var(--foreground)] mb-1.5">
            {isUrdu ? "حساب کا معیار (Calculation Method)" : "Calculation Angle Standard"}
          </label>
          <select
            value={settings.method}
            onChange={(e) =>
              onChange({ ...settings, method: e.target.value as CalculationMethodId })
            }
            className="w-full px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
          >
            {Object.values(CALCULATION_METHODS).map((m) => (
              <option key={m.id} value={m.id}>
                {isUrdu ? m.nameUr : `${m.nameEn} (${m.fajrAngle}° / ${m.ishaAngle ?? `${m.ishaMinutesAfterMaghrib}m`})`}
              </option>
            ))}
          </select>
        </div>

        {/* Custom Angles */}
        {settings.method === "custom" && (
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)]">
            <div>
              <label className="block text-xs text-[var(--muted-foreground)] mb-1">
                {isUrdu ? "فجر زاویہ (°)" : "Fajr Angle (°)"}
              </label>
              <input
                type="number"
                step="0.5"
                min={10}
                max={24}
                value={settings.customFajrAngle}
                onChange={(e) =>
                  onChange({ ...settings, customFajrAngle: Number(e.target.value) || 18 })
                }
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--foreground)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--muted-foreground)] mb-1">
                {isUrdu ? "عشاء زاویہ (°)" : "Isha Angle (°)"}
              </label>
              <input
                type="number"
                step="0.5"
                min={10}
                max={24}
                value={settings.customIshaAngle}
                onChange={(e) =>
                  onChange({ ...settings, customIshaAngle: Number(e.target.value) || 18 })
                }
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--foreground)]"
              />
            </div>
          </div>
        )}

        {/* Zawal & Dhuhr Safety Buffers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
              {isUrdu ? "زوال مکروہ دورانیہ (منٹ)" : "Zawal Prohibited Window (min)"}
            </label>
            <input
              type="number"
              min={3}
              max={20}
              value={settings.zawalBufferMinutes}
              onChange={(e) =>
                onChange({
                  ...settings,
                  zawalBufferMinutes: Math.max(3, Math.min(20, Number(e.target.value) || 10)),
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--foreground)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
              {isUrdu ? "ظہر احتیاطی وقفہ (منٹ)" : "Dhuhr Safety Margin (min)"}
            </label>
            <input
              type="number"
              min={0}
              max={15}
              value={settings.dhuhrSafetyMinutes}
              onChange={(e) =>
                onChange({
                  ...settings,
                  dhuhrSafetyMinutes: Math.max(0, Math.min(15, Number(e.target.value) || 0)),
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--foreground)]"
            />
          </div>
        </div>

        {/* High Latitude Rule & Both Asr Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
              {isUrdu ? "بلند عرضِ بلد اصول" : "High Latitude Rule"}
            </label>
            <select
              value={settings.highLatitudeRule}
              onChange={(e) =>
                onChange({
                  ...settings,
                  highLatitudeRule: e.target.value as HighLatitudeRule,
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-xs text-[var(--foreground)]"
            >
              <option value="angle_based">{isUrdu ? "زاویہ کے مطابق" : "Angle-Based"}</option>
              <option value="middle_of_night">{isUrdu ? "نصف شب" : "Middle of Night"}</option>
              <option value="one_seventh">{isUrdu ? "رات کا ساتواں حصہ" : "One-Seventh of Night"}</option>
              <option value="none">{isUrdu ? "کوئی نہیں" : "None"}</option>
            </select>
          </div>

          <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] cursor-pointer">
            <span className="text-xs font-medium text-[var(--foreground)]">
              {isUrdu ? "حنفی و شافعی عصر دونوں دکھائیں" : "Compare Hanafi & Shafi'i Asr"}
            </span>
            <input
              type="checkbox"
              checked={settings.showBothAsr}
              onChange={(e) => onChange({ ...settings, showBothAsr: e.target.checked })}
              className="h-4 w-4 accent-[var(--primary)]"
            />
          </label>
        </div>

        {/* Fine-tune Ihtiyat adjustments */}
        <div>
          <div className="text-xs font-semibold text-[var(--foreground)] mb-2">
            {isUrdu ? "مقامی مسجد کے مطابق منٹ ایڈجسٹمنٹ (احتیاط)" : "Per-Prayer Minute Adjustments (Ihtiyat)"}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(
              [
                ["fajr", "Fajr", "فجر"],
                ["sunrise", "Sunrise", "طلوع"],
                ["dhuhr", "Dhuhr", "ظہر"],
                ["asr", "Asr", "عصر"],
                ["maghrib", "Maghrib", "مغرب"],
                ["isha", "Isha", "عشاء"],
              ] as const
            ).map(([key, en, ur]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)]"
              >
                <span className="text-xs text-[var(--foreground)]">
                  {isUrdu ? ur : en}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateAdjustment(key, -1)}
                    className="h-6 w-6 rounded-md bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-bold hover:bg-[var(--hover-bg)] cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-7 text-center text-xs font-mono text-[var(--foreground)]">
                    {settings.adjustments[key] > 0
                      ? `+${settings.adjustments[key]}`
                      : settings.adjustments[key]}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateAdjustment(key, 1)}
                    className="h-6 w-6 rounded-md bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-bold hover:bg-[var(--hover-bg)] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reset */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_PRAYER_SETTINGS)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isUrdu ? "ڈیفالٹ پر بحال کریں" : "Reset to Defaults"}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
          >
            {isUrdu ? "مکمل" : "Done"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
