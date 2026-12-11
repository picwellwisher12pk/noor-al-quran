"use client";

import React, { useState } from "react";
import { APP_CONFIG } from "@/config/version";
import {
  checkForAppUpdates,
  openAppUpdateLink,
  AppUpdateInfo,
} from "@/services/updateService";
import { isTauri } from "@/utils/platform";
import { useLanguage } from "@/context/LanguageContext";
import {
  RefreshCw,
  CheckCircle2,
  Sparkles,
  Download,
  ExternalLink,
  AlertCircle,
  Smartphone,
  Laptop,
} from "lucide-react";
import { UpdatePromptModal } from "@/components/modals/UpdatePromptModal";

export function UpdateChecker() {
  const { isUrdu } = useLanguage();
  const [status, setStatus] = useState<"idle" | "checking" | "success" | "error">("idle");
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);

  const handleCheckUpdates = async () => {
    setStatus("checking");
    setErrorMessage("");
    try {
      const info = await checkForAppUpdates();
      setUpdateInfo(info);
      setStatus("success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to connect to update server";
      setErrorMessage(msg);
      setStatus("error");
    }
  };

  const isWindows = updateInfo?.detectedPlatform === "windows";
  const isAndroid = updateInfo?.detectedPlatform === "android";
  const inNativeApp = isTauri();
  const showWindowsOption = Boolean(updateInfo?.windowsDownloadUrl && (!inNativeApp || isWindows));
  const showAndroidOption = Boolean(updateInfo?.apkDownloadUrl && (!inNativeApp || isAndroid));

  return (
    <div className="w-full rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-4 sm:p-5 shadow-xs text-[var(--foreground)]">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <RefreshCw className={`h-4 w-4 ${status === "checking" ? "animate-spin" : ""}`} />
          </div>
          <div>
            <h4 className="font-bold text-xs sm:text-sm text-[var(--foreground)] leading-tight">
              {isUrdu ? "ایپ اپ ڈیٹ مینیجر" : "App Updates & Releases"}
            </h4>
            <p className="text-[11px] text-[var(--muted-foreground)] leading-tight mt-0.5">
              {isUrdu ? "موجودہ ورژن:" : "Current version:"}{" "}
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                v{APP_CONFIG.version}
              </span>
            </p>
          </div>
        </div>

        {/* Check Button */}
        <button
          type="button"
          onClick={handleCheckUpdates}
          disabled={status === "checking"}
          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50 cursor-pointer active:scale-95 shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${status === "checking" ? "animate-spin" : ""}`} />
          <span>{status === "checking" ? (isUrdu ? "جانچ ہو رہی ہے..." : "Checking...") : (isUrdu ? "اپ ڈیٹ چیک کریں" : "Check for Updates")}</span>
        </button>
      </div>

      {/* State Displays */}
      {status === "checking" && (
        <div className="py-3 text-center text-xs text-[var(--muted-foreground)] animate-pulse">
          {isUrdu
            ? "تازہ ترین ریلیز کے لیے گٹ ہب سرور سے رابطہ کیا جا رہا ہے..."
            : "Querying latest release from GitHub releases server..."}
        </div>
      )}

      {status === "error" && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold">{isUrdu ? "اپ ڈیٹ چیک کرنے میں ناکامی" : "Unable to check for updates"}</p>
            <p className="text-[11px] opacity-90 mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {status === "success" && updateInfo && (
        <div>
          {updateInfo.hasUpdate ? (
            /* Update Available Card */
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-950/40 border border-emerald-500/30 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
                        {isUrdu ? "نیا ورژن دستیاب ہے!" : "New Version Available!"}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-mono font-bold text-[11px]">
                        v{updateInfo.latestVersion}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--muted-foreground)] mt-1">
                      {updateInfo.releaseName}
                    </p>
                  </div>
                </div>

                {/* Primary CTA button that opens the confirmation dialog */}
                <button
                  type="button"
                  onClick={() => setIsPromptModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer active:scale-95 transition-all"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isUrdu ? "اپ ڈیٹ کی تفصیلات" : "Review & Update"}</span>
                </button>
              </div>

              {/* Direct Package Selection */}
              <div className={`grid grid-cols-1 ${showWindowsOption && showAndroidOption ? "sm:grid-cols-2" : ""} gap-2`}>
                {/* Windows Desktop Setup Download Button */}
                {showWindowsOption && updateInfo.windowsDownloadUrl && (
                  <button
                    type="button"
                    onClick={() => setIsPromptModalOpen(true)}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all active:scale-98 cursor-pointer ${
                      isWindows
                        ? "bg-emerald-500/10 border-emerald-500/40 text-[var(--foreground)]"
                        : "bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border-[var(--border-subtle)] text-[var(--foreground)]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Laptop className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="truncate">
                        <div className="font-bold text-xs leading-tight flex items-center gap-1.5">
                          <span>{isUrdu ? "ونڈوز انسٹالر" : "Windows Installer"}</span>
                          {isWindows && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-600 text-white font-semibold">
                              {isUrdu ? "تجویز کردہ" : "Recommended"}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--muted-foreground)] leading-tight mt-0.5">
                          .exe setup installer
                        </div>
                      </div>
                    </div>
                    <Download className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                  </button>
                )}

                {/* Android APK Download Button */}
                {showAndroidOption && updateInfo.apkDownloadUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isAndroid) {
                        setIsPromptModalOpen(true);
                      } else {
                        openAppUpdateLink(updateInfo.apkDownloadUrl!);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all active:scale-98 cursor-pointer ${
                      isAndroid
                        ? "bg-emerald-500/10 border-emerald-500/40 text-[var(--foreground)]"
                        : "bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border-[var(--border-subtle)] text-[var(--foreground)]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Smartphone className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0" />
                      <div className="truncate">
                        <div className="font-bold text-xs leading-tight flex items-center gap-1.5">
                          <span>{isUrdu ? "اینڈرائیڈ APK" : "Android Package"}</span>
                          {isAndroid && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-teal-600 text-white font-semibold">
                              {isUrdu ? "تجویز کردہ" : "Recommended"}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--muted-foreground)] leading-tight mt-0.5">
                          .apk direct install
                        </div>
                      </div>
                    </div>
                    <Download className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                  </button>
                )}
              </div>

              {/* Full Changelog Link */}
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => openAppUpdateLink(updateInfo.htmlUrl)}
                  className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
                >
                  <span>{isUrdu ? "ریلیز نوٹس دیکھیں" : "View Full Release Notes on GitHub"}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            /* Up-to-Date Confirmation */
            <div className="p-3.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-950/30 border border-emerald-500/25 flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="font-bold text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
                  {isUrdu ? "آپ کا ایپ بالکل اپ ٹو ڈیٹ ہے!" : "You are using the latest version!"}
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                  {isUrdu
                    ? `ورژن v${updateInfo.currentVersion} تازہ ترین مستحکم ورژن ہے۔`
                    : `Version v${updateInfo.currentVersion} is the most recent official release.`}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirmation & Details Modal before downloading */}
      <UpdatePromptModal
        isOpen={isPromptModalOpen}
        onClose={() => setIsPromptModalOpen(false)}
        updateInfo={updateInfo}
      />
    </div>
  );
}
