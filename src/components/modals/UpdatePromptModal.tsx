"use client";

import React, { useState } from "react";
import { Modal } from "@/components/common/Modal";
import { useLanguage } from "@/context/LanguageContext";
import {
  AppUpdateInfo,
  formatUpdateSize,
  openAppUpdateLink,
} from "@/services/updateService";
import {
  Sparkles,
  Download,
  Laptop,
  Smartphone,
  Globe,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Clock,
} from "lucide-react";

interface UpdatePromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  updateInfo: AppUpdateInfo | null;
  onDismissForNow?: () => void;
}

export function UpdatePromptModal({
  isOpen,
  onClose,
  updateInfo,
  onDismissForNow,
}: UpdatePromptModalProps) {
  const { isUrdu } = useLanguage();
  const [downloadStarted, setDownloadStarted] = useState(false);

  if (!updateInfo) return null;

  const targetAsset = updateInfo.targetAsset;
  const platform = updateInfo.detectedPlatform;
  const isWindowsPlatform = platform === "windows";
  const isAndroidPlatform = platform === "android";

  const handleStartDownload = async () => {
    setDownloadStarted(true);
    await openAppUpdateLink(updateInfo.targetDownloadUrl);
  };

  const handleRemindLater = () => {
    onDismissForNow?.();
    onClose();
  };

  const getPlatformIcon = () => {
    if (isWindowsPlatform) return <Laptop className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
    if (isAndroidPlatform) return <Smartphone className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
    return <Globe className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
  };

  const getPlatformTitle = () => {
    if (isWindowsPlatform) {
      return isUrdu ? "ونڈوز ڈیسک ٹاپ انسٹالر (.exe)" : "Windows Desktop Installer (.exe Setup)";
    }
    if (isAndroidPlatform) {
      return isUrdu ? "اینڈرائیڈ ایپلیکیشن (.apk)" : "Android Application Package (.apk)";
    }
    return `${updateInfo.detectedPlatformName} Release`;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      draggable={true}
      title={
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-sm sm:text-base text-[var(--foreground)]">
              {isUrdu ? "سافٹ ویئر اپ ڈیٹ دستیاب ہے" : "Software Update Available"}
            </span>
            <span className="block text-[10px] text-[var(--muted-foreground)] -mt-0.5 font-normal">
              {isUrdu
                ? `ورژن v${updateInfo.latestVersion} انسٹالیشن کے لیے تیار ہے`
                : `Version v${updateInfo.latestVersion} is ready to install`}
            </span>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs text-[var(--foreground)]">
        {/* Version Change Highlight Card */}
        <div className="p-3.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--card-border)] flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-[var(--muted-foreground)]">
              {isUrdu ? "موجودہ ورژن" : "Current Installed"}
            </div>
            <div className="font-mono font-semibold text-xs text-[var(--foreground)] mt-0.5">
              v{updateInfo.currentVersion}
            </div>
          </div>

          <div className="h-px flex-1 bg-[var(--border-subtle)] mx-1" />

          <div className="text-right">
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
              {isUrdu ? "نیا دستیاب ورژن" : "New Release"}
            </div>
            <div className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400 mt-0.5">
              v{updateInfo.latestVersion}
            </div>
          </div>
        </div>

        {/* Target Package & Platform Card */}
        <div className="p-3.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {getPlatformIcon()}
              <div>
                <div className="font-bold text-xs text-[var(--foreground)]">
                  {getPlatformTitle()}
                </div>
                {targetAsset && (
                  <div className="text-[10px] text-[var(--muted-foreground)] font-mono truncate max-w-[220px] sm:max-w-xs">
                    {targetAsset.name}
                  </div>
                )}
              </div>
            </div>

            {targetAsset?.size ? (
              <span className="px-2 py-0.5 rounded-md bg-[var(--surface-raised)] border border-[var(--card-border)] text-[11px] font-mono font-medium text-[var(--muted-foreground)] shrink-0">
                {formatUpdateSize(targetAsset.size)}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted-foreground)] pt-1 border-t border-[var(--border-subtle)]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              {isUrdu
                ? "آپ کے بُک مارکس، نوٹس اور ڈیٹا اپ ڈیٹ کے بعد بالکل محفوظ رہیں گے۔"
                : "Your bookmarks, reading history, and saved notes remain 100% intact."}
            </span>
          </div>
        </div>

        {/* Release Notes / Summary */}
        {updateInfo.releaseNotes && (
          <div className="space-y-1.5">
            <span className="font-semibold text-[11px] text-[var(--muted-foreground)]">
              {isUrdu ? "اس ریلیز میں کیا نیا ہے:" : "Release Highlights:"}
            </span>
            <div className="max-h-32 overflow-y-auto p-2.5 rounded-xl bg-[var(--surface-card)] border border-[var(--card-border)] text-[11px] text-[var(--muted-foreground)] whitespace-pre-line leading-relaxed font-sans">
              {updateInfo.releaseNotes}
            </div>
          </div>
        )}

        {/* Download State Message */}
        {downloadStarted && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 space-y-1 animate-in fade-in">
            <div className="flex items-center gap-2 font-bold text-xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                {isUrdu ? "ڈاؤن لوڈ شروع ہو گیا ہے!" : "Download initiated!"}
              </span>
            </div>
            <p className="text-[11px] opacity-90 pl-6">
              {isWindowsPlatform
                ? isUrdu
                  ? "ڈاؤن لوڈ مکمل ہونے پر سیٹ اپ فائل کو کھول کر انسٹالیشن مکمل کریں۔"
                  : "When the setup installer finishes downloading, run it to complete the in-place upgrade."
                : isUrdu
                ? "ڈاؤن لوڈ مکمل ہونے پر نوٹیفکیشن سے فائل پر کلک کریں اور 'Update' دبائیں۔"
                : "When downloaded, open the package from notifications to finish updating."}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2.5 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => openAppUpdateLink(updateInfo.htmlUrl)}
            className="text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] inline-flex items-center gap-1 font-medium transition-colors order-2 sm:order-1 cursor-pointer"
          >
            <span>{isUrdu ? "گٹ ہب پر نوٹس دیکھیں" : "View on GitHub"}</span>
            <ExternalLink className="h-3 w-3" />
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end order-1 sm:order-2">
            <button
              type="button"
              onClick={handleRemindLater}
              className="px-3.5 py-2 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border border-[var(--border-subtle)] text-[var(--foreground)] font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer flex-1 sm:flex-initial"
            >
              <Clock className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
              <span>{isUrdu ? "بعد میں یاد دلائیں" : "Remind Me Later"}</span>
            </button>

            <button
              type="button"
              onClick={handleStartDownload}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer flex-1 sm:flex-initial"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {downloadStarted
                  ? isUrdu
                    ? "دوبارہ ڈاؤن لوڈ کریں"
                    : "Re-download Package"
                  : isUrdu
                  ? "ابھی اپ ڈیٹ ڈاؤن لوڈ کریں"
                  : isWindowsPlatform
                  ? "Download Windows Installer"
                  : isAndroidPlatform
                  ? "Download Android APK"
                  : "Download & Update"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
