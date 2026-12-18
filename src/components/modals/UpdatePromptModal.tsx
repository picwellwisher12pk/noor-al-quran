"use client";

import React, { useState } from "react";
import { Modal } from "@/components/common/Modal";
import { useLanguage } from "@/context/LanguageContext";
import {
  AppUpdateInfo,
  UpdateDownloadProgress,
  InAppUpdateResult,
  formatUpdateSize,
  installUpdateInApp,
  relaunchAfterUpdate,
  openAppUpdateLink,
  openAndroidUnknownAppsSettings,
} from "@/services/updateService";
import { isTauri } from "@/utils/platform";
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
  Loader2,
  RotateCw,
  AlertCircle,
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
  const [downloadState, setDownloadState] = useState<"idle" | "downloading" | "completed" | "error">("idle");
  const [progress, setProgress] = useState<UpdateDownloadProgress | null>(null);
  const [downloadSpeed, setDownloadSpeed] = useState<string>("");
  const [updateResult, setUpdateResult] = useState<InAppUpdateResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const downloadStartRef = React.useRef<number>(0);

  if (!updateInfo) return null;

  const targetAsset = updateInfo.targetAsset;
  const platform = updateInfo.detectedPlatform;
  const isWindowsPlatform = platform === "windows";
  const isAndroidPlatform = platform === "android";
  const inNativeApp = isTauri();

  const handleStartDownload = async () => {
    setDownloadState("downloading");
    setErrorMessage("");
    setDownloadSpeed("");
    downloadStartRef.current = Date.now();
    setProgress({ downloaded: 0, total: targetAsset?.size, percent: 0 });
    try {
      const result = await installUpdateInApp(updateInfo, (p) => {
        setProgress(p);
        const elapsedSec = (Date.now() - downloadStartRef.current) / 1000;
        if (elapsedSec > 0.4 && p.downloaded > 0) {
          const mbPerSec = p.downloaded / (1024 * 1024) / elapsedSec;
          setDownloadSpeed(
            mbPerSec >= 1 ? `${mbPerSec.toFixed(1)} MB/s` : `${Math.round(mbPerSec * 1024)} KB/s`
          );
        }
      });
      setUpdateResult(result);
      setDownloadState("completed");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to download or install update";
      setErrorMessage(msg);
      setDownloadState("error");
    }
  };

  const handleRestartNow = async () => {
    try {
      await relaunchAfterUpdate();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Please restart the app manually.";
      setErrorMessage(msg);
    }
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

        {/* Download Progress / State Messages */}
        {downloadState === "downloading" && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400" />
                <span>
                  {progress?.stage === "connecting"
                    ? isUrdu
                      ? "اپ ڈیٹ سرور سے رابطہ ہو رہا ہے..."
                      : "Connecting to update server..."
                    : progress?.stage === "installing"
                    ? isUrdu
                      ? "انسٹالر کھولا جا رہا ہے..."
                      : "Launching package installer..."
                    : isUrdu
                    ? "ایپ کے اندر اپ ڈیٹ ڈاؤن لوڈ ہو رہی ہے..."
                    : "Downloading update inside app..."}
                </span>
              </div>
              {progress?.percent !== undefined && (
                <span className="font-mono text-[11px]">{progress.percent}%</span>
              )}
            </div>
            <div className="w-full h-2 rounded-full bg-[var(--surface-raised)] overflow-hidden border border-emerald-500/20">
              <div
                className="h-full bg-emerald-600 transition-all duration-200"
                style={{ width: `${progress?.percent ?? 15}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] opacity-85 font-mono">
              <span>
                {progress ? formatUpdateSize(progress.downloaded) || "0.0 MB" : "0.0 MB"}
                {progress?.total ? ` / ${formatUpdateSize(progress.total)}` : ""}
              </span>
              <span>{downloadSpeed || (isUrdu ? "براہ کرم انتظار کریں" : "Please wait")}</span>
            </div>
          </div>
        )}

        {downloadState === "error" && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 space-y-2 animate-in fade-in">
            <div className="flex items-center gap-2 font-bold text-xs">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{isUrdu ? "اپ ڈیٹ ڈاؤن لوڈ کرنے میں مسئلہ" : "Update download failed"}</span>
            </div>
            <p className="text-[11px] opacity-90 pl-6 break-words">
              {errorMessage.replace(/^PERMISSION_REQUIRED:INSTALL_UNKNOWN_APPS:\s*/i, "")}
            </p>
            <div className="pl-6 flex flex-wrap items-center gap-2 pt-0.5">
              {isAndroidPlatform && errorMessage.includes("INSTALL_UNKNOWN_APPS") && (
                <button
                  type="button"
                  onClick={() => openAndroidUnknownAppsSettings()}
                  className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  {isUrdu ? "انسٹال کی اجازت کھولیں" : "Allow Install Unknown Apps"}
                </button>
              )}
              <button
                type="button"
                onClick={() => openAppUpdateLink(updateInfo.targetDownloadUrl)}
                className="px-2.5 py-1 rounded-lg bg-[var(--surface-raised)] hover:bg-[var(--hover-bg)] border border-red-500/30 text-[var(--foreground)] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>{isUrdu ? "براؤزر سے ڈاؤن لوڈ کریں" : "Download via Browser"}</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {downloadState === "completed" && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 space-y-1 animate-in fade-in">
            <div className="flex items-center gap-2 font-bold text-xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                {updateResult?.needsRestart
                  ? isUrdu
                    ? "اپ ڈیٹ انسٹال ہو گئی ہے! لاگو کرنے کے لیے ایپ ری اسٹارٹ کریں۔"
                    : "Update installed! Restart to apply."
                  : updateResult?.method === "native-package"
                  ? isUrdu
                    ? "انسٹالر کھل گیا ہے — جاری رکھنے کے لیے Install / Update دبائیں۔"
                    : "Installer launched — tap Install / Update to finish."
                  : isUrdu
                  ? "ڈاؤن لوڈ شروع ہو گیا ہے!"
                  : "Download initiated!"}
              </span>
            </div>
            {!updateResult?.needsRestart && (
              <p className="text-[11px] opacity-90 pl-6">
                {isAndroidPlatform
                  ? isUrdu
                    ? "اگر اینڈرائیڈ اجازت مانگے تو 'Install unknown apps' کی اجازت دیں۔"
                    : "If prompted by Android, allow installing from this app to complete the update."
                  : isWindowsPlatform
                  ? isUrdu
                    ? "سیٹ اپ ونڈو میں ہدایات پر عمل کر کے اپ گریڈ مکمل کریں۔"
                    : "Follow the native setup prompt to complete the in-place upgrade."
                  : isUrdu
                  ? "پیکیج کھول کر انسٹالیشن مکمل کریں۔"
                  : "Open the downloaded package to finish updating."}
              </p>
            )}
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
              disabled={downloadState === "downloading"}
              className="px-3.5 py-2 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border border-[var(--border-subtle)] text-[var(--foreground)] font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 flex-1 sm:flex-initial"
            >
              <Clock className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
              <span>{isUrdu ? "بعد میں یاد دلائیں" : "Remind Me Later"}</span>
            </button>

            {downloadState === "completed" && updateResult?.needsRestart ? (
              <button
                type="button"
                onClick={handleRestartNow}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer flex-1 sm:flex-initial"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>{isUrdu ? "ابھی ری اسٹارٹ کریں" : "Restart Now"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartDownload}
                disabled={downloadState === "downloading"}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-60 flex-1 sm:flex-initial"
              >
                {downloadState === "downloading" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>
                  {downloadState === "downloading"
                    ? isUrdu
                      ? "ڈاؤن لوڈ ہو رہا ہے..."
                      : "Downloading..."
                    : downloadState === "completed"
                    ? isUrdu
                      ? "دوبارہ انسٹالر کھولیں"
                      : "Re-run Installer"
                    : downloadState === "error"
                    ? isUrdu
                      ? "دوبارہ کوشش کریں"
                      : "Retry Update"
                    : !inNativeApp
                    ? isUrdu
                      ? "اپ ڈیٹ ڈاؤن لوڈ کریں"
                      : "Download Update"
                    : isUrdu
                    ? "ابھی اپ ڈیٹ انسٹال کریں"
                    : isAndroidPlatform
                    ? "Download & Install APK"
                    : "Download & Install"}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
