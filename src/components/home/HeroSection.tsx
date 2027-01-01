"use client";

import React from "react";
import { Sparkles, CheckCircle } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { HeroResumeActions } from "@/components/home/HeroResumeActions";

export function HeroSection() {
  const { isUrdu } = useLanguage();

  return (
    <div className="relative overflow-hidden rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-4 sm:p-6 md:p-8 text-center shadow-lg">
      <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/10 via-transparent to-amber-500/5 pointer-events-none" />

      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 dark:bg-emerald-950/60 border border-emerald-500/30 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold mb-3">
        <Sparkles className="h-3.5 w-3.5" />
        <span>
          {isUrdu
            ? "مستند عثمانی رسم الخط اور ملٹی قاری اسٹوڈیو"
            : "Authentic Uthmani Script & Multi-Reciter Studio"}
        </span>
      </div>

      <h1 className="font-arabic text-2xl sm:text-4xl md:text-5xl text-[var(--foreground)] mb-2 leading-relaxed" dir="rtl">
        إِنَّ هَـٰذَا ٱلْقُرْءَانَ يَهْدِى لِلَّتِى هِىَ أَقْوَمُ
      </h1>
      <p
        className={`text-xs sm:text-base text-[var(--muted-foreground)] max-w-2xl mx-auto mb-4 sm:mb-5 leading-normal px-2 ${
          isUrdu ? "font-urdu" : ""
        }`}
        dir={isUrdu ? "rtl" : "ltr"}
      >
        {isUrdu
          ? "«بیشک یہ قرآن وہ راستہ دکھاتا ہے جو سب سے زیادہ سیدھا ہے اور ایمان والوں کو خوشخبری دیتا ہے۔»"
          : "“Indeed, this Qur’an guides to that which is most suitable and gives good tidings to the believers.”"}
        <span className="block text-xs text-emerald-700 dark:text-emerald-400 mt-0.5 font-bold">
          {isUrdu ? "سورۃ الاسراء [17:9]" : "Surah Al-Isra [17:9]"}
        </span>
      </p>

      {/* Resume Reading & Recite Actions */}
      <HeroResumeActions />

      {/* Quick Specs - 2-col on mobile, flex on desktop */}
      <div
        className="mt-5 sm:mt-6 pt-4 border-t border-[var(--border-subtle)] grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2.5 sm:gap-6 text-[10px] sm:text-[11px] text-[var(--muted-foreground)] text-left sm:text-center"
        dir={isUrdu ? "rtl" : "ltr"}
      >
        <span className="flex items-center gap-1.5 font-medium">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-none" />
          {isUrdu ? "114 سورتیں" : "114 Chapters"}
        </span>
        <span className="flex items-center gap-1.5 font-medium">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-none" />
          {isUrdu ? "30 پارے" : "30 Juzs (Parts)"}
        </span>
        <span className="flex items-center gap-1.5 font-medium">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-none" />
          {isUrdu ? "الفاظ کے مادے اور صرف و نحو" : "Word Roots & Grammar"}
        </span>
        <span className="flex items-center gap-1.5 font-medium">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-none" />
          {isUrdu ? "مسنون رفتار" : "Sunnah Pacing"}
        </span>
      </div>
    </div>
  );
}
