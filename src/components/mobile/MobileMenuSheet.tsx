"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useDesktopWorkspace } from "@/context/DesktopWorkspaceContext";
import { useLanguage } from "@/context/LanguageContext";
import { useGoogleAuth } from "@/context/GoogleAuthContext";
import { APP_CONFIG } from "@/config/version";
import { AppUpdateInfo, getValidCachedUpdateInfo } from "@/services/updateService";
import { OPEN_UPDATE_MODAL_EVENT } from "@/components/common/UpdateNotificationBanner";
import {
  X,
  Download,
  LifeBuoy,
  Info,
  Settings,
  CloudDownload,
  Search,
  Mic,
  SlidersHorizontal,
  ChevronRight,
  Sparkles,
  RefreshCw,
  BookHeart,
  Repeat,
  Clock,
} from "lucide-react";

export function MobileMenuSheet() {
  const {
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    setIsSupportOpen,
    setIsAboutOpen,
    setIsSettingsOpen,
    setIsDownloadManagerOpen,
    setIsSearchOpen,
    setIsVerseIdentifierOpen,
    setIsSetupWizardOpen,
    openSettingsModal,
  } = useDesktopWorkspace();

  const { isUrdu } = useLanguage();
  const { user, isSignedIn, isSyncing, signInWithGoogle, syncNow } = useGoogleAuth();
  const [cachedUpdate, setCachedUpdate] = useState<AppUpdateInfo | null>(null);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    queueMicrotask(() => {
      setCachedUpdate(getValidCachedUpdateInfo());
    });
  }, [isMobileMenuOpen]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen, setIsMobileMenuOpen]);

  if (!isMobileMenuOpen) return null;

  const closeMenu = () => setIsMobileMenuOpen(false);

  const openAction = (action: () => void) => {
    closeMenu();
    action();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isUrdu ? "ایپ مینو" : "App Menu"}
      className="md:hidden fixed inset-0 z-50 flex flex-col justify-end"
      dir={isUrdu ? "rtl" : "ltr"}
    >
      {/* Backdrop */}
      <div
        onClick={closeMenu}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
      />

      {/* Sheet Surface */}
      <div className="relative w-full max-h-[85dvh] bg-[var(--modal-bg)] rounded-t-3xl border-t border-[var(--card-border)] shadow-2xl flex flex-col overflow-hidden z-10 pb-[var(--safe-bottom,0px)]">
        {/* Drag Handle */}
        <div className="pt-3 pb-1 flex items-center justify-center">
          <div className="h-1.5 w-12 rounded-full bg-[var(--border-subtle)]" />
        </div>

        {/* Header */}
        <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <h2 className="font-bold text-base text-[var(--foreground)]">
              {isUrdu ? "ایپ مینو اور وسائل" : "App Menu & Resources"}
            </h2>
            <p className="text-[11px] text-[var(--muted-foreground)] font-mono">
              {APP_CONFIG.name} • v{APP_CONFIG.version}
            </p>
          </div>
          <button
            type="button"
            onClick={closeMenu}
            aria-label={isUrdu ? "بند کریں" : "Close menu"}
            className="p-1.5 rounded-xl text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 overflow-y-auto">
          {/* Always-Accessible Software Update Card inside Menu when an update exists */}
          {cachedUpdate?.hasUpdate && (
            <button
              type="button"
              onClick={() =>
                openAction(() => {
                  window.dispatchEvent(new Event(OPEN_UPDATE_MODAL_EVENT));
                })
              }
              className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white border border-emerald-400/35 shadow-md flex items-center justify-between gap-3 text-left cursor-pointer active:scale-98 transition-transform"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <RefreshCw className="h-4 w-4 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>{isUrdu ? "نئی اپ ڈیٹ دستیاب ہے" : "New Update Ready"}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/20 font-mono text-[10px]">
                      v{cachedUpdate.latestVersion}
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-100/90 truncate">
                    {isUrdu
                      ? "انسٹال کرنے کے لیے یہاں ٹیپ کریں"
                      : "Tap to review & install inside app"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-white/80 shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </button>
          )}
          {/* Google Cross-Device Sync Card */}
          <div className="p-3.5 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--foreground)] truncate">
                {isSignedIn && user
                  ? user.name
                  : isUrdu
                  ? "گوگل کلاؤڈ سنک"
                  : "Google Cloud Sync"}
              </div>
              <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                {isSignedIn && user
                  ? user.email
                  : isUrdu
                  ? "ڈیسک ٹاپ اور موبائل پر پیشرفت و سیٹنگز محفوظ کریں"
                  : "Sync progress & settings across desktop & mobile"}
              </div>
            </div>
            {isSignedIn ? (
              <button
                type="button"
                onClick={() => syncNow()}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                <span>{isSyncing ? (isUrdu ? "سنک..." : "Syncing") : (isUrdu ? "سنک" : "Sync")}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  signInWithGoogle().catch(() => {
                    openAction(() => openSettingsModal("account"));
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                <span>{isUrdu ? "منسلک کریں" : "Connect"}</span>
              </button>
            )}
          </div>

          {/* Quick Utilities Row */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => openAction(() => setIsSearchOpen(true))}
              className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--primary)]/40 text-[var(--foreground)] transition-all active:scale-97 cursor-pointer"
            >
              <Search className="h-4 w-4 text-[var(--primary)]" />
              <span className="text-[11px] font-semibold">
                {isUrdu ? "تلاش" : "Search"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openAction(() => setIsVerseIdentifierOpen(true))}
              className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--primary)]/40 text-[var(--foreground)] transition-all active:scale-97 cursor-pointer"
            >
              <Mic className="h-4 w-4 text-[var(--primary)]" />
              <span className="text-[11px] font-semibold">
                {isUrdu ? "آیت پہچانیں" : "Identify Ayah"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openAction(() => openSettingsModal("typography"))}
              className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--primary)]/40 text-[var(--foreground)] transition-all active:scale-97 cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4 text-[var(--primary)]" />
              <span className="text-[11px] font-semibold">
                {isUrdu ? "فونٹ و ترتیبات" : "Display Settings"}
              </span>
            </button>
          </div>

          {/* Primary Menu Items (Matching Desktop Sidebar Bottom Actions) */}
          <div className="rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {/* Secondary Worship Tools: Prayer Timings */}
            <Link
              href="/prayer-times"
              onClick={closeMenu}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "اوقاتِ نماز" : "Prayer Timings"}
                  </div>
                  <div className="ui-helper-text text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "حنفی و شافعی اوقات، زوال اور سالانہ کیلنڈر" : "Hanafi & Shafi'i, Sunrise, Sunset, Zawal & 365-day schedule"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </Link>

            {/* Secondary Worship Tools: Masnoon Duain */}
            <Link
              href="/duas"
              onClick={closeMenu}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-[var(--primary)]/12 text-[var(--primary)] flex items-center justify-center shrink-0">
                  <BookHeart className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "مسنون دعائیں" : "Masnoon Duain"}
                  </div>
                  <div className="ui-helper-text text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "قرآن و سنت کی مستند دعائیں" : "Authentic daily supplications & references"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </Link>

            {/* Secondary Worship Tools: Tasbeeh Counter */}
            <Link
              href="/tasbeeh"
              onClick={closeMenu}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <Repeat className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "تسبیح کاؤنٹر" : "Tasbeeh Counter"}
                  </div>
                  <div className="ui-helper-text text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "آواز اور وائبریشن کے ساتھ ذکر" : "Tap counter with tone, vibration & custom dhikr"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </Link>

            {/* 1. Home & Downloads Hub */}
            <Link
              href="/"
              onClick={closeMenu}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Download className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "مرکزی صفحہ اور ڈاؤنلوڈ" : "Home & Downloads Hub"}
                  </div>
                  <div className="ui-helper-text text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "نئے ورژن اور پلیٹ فارم ایپس" : "App releases, installers & overview"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </Link>

            {/* 2. Offline Audios & Storage */}
            <button
              type="button"
              onClick={() => openAction(() => setIsDownloadManagerOpen(true))}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-[var(--primary)]/12 text-[var(--primary)] flex items-center justify-center shrink-0">
                  <CloudDownload className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "آف لائن آڈیو اور اسٹوریج" : "Offline Audios & Storage"}
                  </div>
                  <div className="ui-helper-text text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "سورتیں اور تلاوت محفوظ کریں" : "Download Surahs & recitations offline"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </button>

            {/* 3. Support & Feedback */}
            <button
              type="button"
              onClick={() => openAction(() => setIsSupportOpen(true))}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <LifeBuoy className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "سپورٹ اور تاثرات" : "Support & Feedback"}
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "مسئلہ رپورٹ کریں یا تجویز دیں" : "Report an issue or send feedback"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </button>

            {/* 4. About, Credits & Sadaqah Jariyah */}
            <button
              type="button"
              onClick={() => openAction(() => setIsAboutOpen(true))}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Info className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "تعارف، کریڈٹس اور صدقہ جاریہ" : "About, Credits & Sadaqah Jariyah"}
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "ایپ کی تفصیلات اور دعا کی درخواست" : "Project story, credits & dedication"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </button>

            {/* 5. Quick Setup Wizard */}
            <button
              type="button"
              onClick={() => openAction(() => setIsSetupWizardOpen(true))}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "فوری سیٹ اپ وزرڈ" : "Quick Setup Wizard"}
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "تھیم، فونٹس، زبان اور قاری کو اپنی پسند کے مطابق بنائیں" : "Personalize theme, fonts, translations & reciter"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </button>

            {/* 6. Check for App Updates */}
            <button
              type="button"
              onClick={() => openAction(() => openSettingsModal("updates"))}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <RefreshCw className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "ایپ اپ ڈیٹس چیک کریں" : "Check for Updates"}
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "تازہ ترین ورژن اور فیچرز انسٹال کریں" : "Verify latest version & install updates"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </button>

            {/* 7. App Settings */}
            <button
              type="button"
              onClick={() => openAction(() => setIsSettingsOpen(true))}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-raised)] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-[var(--surface-sunken)] text-[var(--muted-foreground)] flex items-center justify-center shrink-0">
                  <Settings className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--foreground)] truncate">
                    {isUrdu ? "مکمل ترتیبات (سیٹنگز)" : "Full App Settings"}
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                    {isUrdu ? "رسم الخط، ترجمہ، قاری اور اپڈیٹس" : "Script, translations, reciter & updates"}
                  </div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 ${isUrdu ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
