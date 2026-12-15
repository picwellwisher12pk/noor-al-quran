"use client";

import React from "react";
import { Check } from "lucide-react";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { useLanguage } from "@/context/LanguageContext";
import { LastReadRibbon } from "@/components/quran/LastReadRibbon";
import type { LastReadRibbonStyle } from "@/types/quran";

const RIBBON_OPTIONS: {
  id: LastReadRibbonStyle;
  en: string;
  ur: string;
  descEn: string;
  descUr: string;
}[] = [
  {
    id: "tassel",
    en: "Tassel Cord",
    ur: "دھاگہ و پھندنا",
    descEn: "Traditional mushaf cord with a gold knot",
    descUr: "روایتی مصحف کا سنہری گرہ والا دھاگہ",
  },
  {
    id: "satin",
    en: "Satin Silk",
    ur: "ریشمی فیتہ",
    descEn: "Stitched silk ribbon with a soft sheen",
    descUr: "سلائی والا چمکدار ریشمی فیتہ",
  },
  {
    id: "gilded",
    en: "Gilded Mushaf",
    ur: "سنہری مصحف",
    descEn: "Gold-trimmed ribbon with a Rub el Hizb star",
    descUr: "سنہری کناروں اور ربع الحزب ستارے والا فیتہ",
  },
];

/** Settings control for choosing the last-read bookmark style on verse cards. */
export function RibbonStylePicker() {
  const { prefs, updatePreferences } = useReadingPreferences();
  const { isUrdu } = useLanguage();
  const active = prefs.lastReadRibbonStyle ?? "tassel";

  return (
    <div className="p-3.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] space-y-2.5">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--foreground)] block">
          {isUrdu ? "آخری تلاوت کا نشان (بُک مارک)" : "Last-Read Bookmark Style"}
        </span>
        <span className="text-[10px] text-[var(--muted-foreground)]">
          {isUrdu
            ? "آخری پڑھی گئی آیت کے کارڈ پر لٹکنے والے نشان کا انداز منتخب کریں"
            : "Choose the bookmark that hangs on the verse you last recited"}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2" role="radiogroup">
        {RIBBON_OPTIONS.map((opt) => {
          const selected = active === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => updatePreferences({ lastReadRibbonStyle: opt.id })}
              className={`relative flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all cursor-pointer ${
                selected
                  ? "border-[var(--primary)] bg-[var(--primary)]/10 ring-1 ring-[var(--primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-card)] hover:border-[var(--primary)]/40"
              }`}
            >
              {selected && (
                <Check className="absolute top-1.5 right-1.5 h-3.5 w-3.5 text-[var(--primary)]" />
              )}
              <div className="h-[100px] flex items-start justify-center">
                <LastReadRibbon variant={opt.id} still />
              </div>
              <span className="text-[11px] font-semibold text-[var(--foreground)] text-center leading-tight">
                {isUrdu ? opt.ur : opt.en}
              </span>
              <span className="hidden sm:block text-[10px] text-[var(--muted-foreground)] text-center leading-tight">
                {isUrdu ? opt.descUr : opt.descEn}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
