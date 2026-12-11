"use client";

import React, { useEffect, useState } from "react";
import {
  checkForAppUpdates,
  compareVersions,
  getValidCachedUpdateInfo,
  AppUpdateInfo,
} from "@/services/updateService";
import { APP_CONFIG } from "@/config/version";
import { useLanguage } from "@/context/LanguageContext";
import { Sparkles, Download, X } from "lucide-react";
import { UpdatePromptModal } from "@/components/modals/UpdatePromptModal";

interface UpdateNotificationBannerProps {
  /**
   * "inline" renders cleanly below the app header / desktop titlebar.
   * "floating" renders as a rounded card below the mobile Surah reader bar,
   * completely clear of OS status bars, camera notches, and header controls.
   */
  variant?: "inline" | "floating";
}

export const OPEN_UPDATE_MODAL_EVENT = "naq:open-update-prompt";

export function UpdateNotificationBanner({
  variant = "inline",
}: UpdateNotificationBannerProps) {
  const { isUrdu } = useLanguage();
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);

  useEffect(() => {
    const handleOpenEvent = () => {
      if (updateInfo?.hasUpdate) {
        setIsPromptModalOpen(true);
      } else {
        checkForAppUpdates()
          .then((info) => {
            localStorage.setItem("naq_last_update_check_time", String(Date.now()));
            localStorage.setItem("naq_cached_update_info", JSON.stringify(info));
            setUpdateInfo(info);
            if (info.hasUpdate) {
              setIsPromptModalOpen(true);
            }
          })
          .catch(() => {});
      }
    };

    window.addEventListener(OPEN_UPDATE_MODAL_EVENT, handleOpenEvent);
    return () => window.removeEventListener(OPEN_UPDATE_MODAL_EVENT, handleOpenEvent);
  }, [updateInfo]);

  useEffect(() => {
    // Only check every 4 hours to avoid GitHub API rate limits
    const lastCheck = localStorage.getItem("naq_last_update_check_time");
    const dismissedVersion = localStorage.getItem("naq_dismissed_update_version");
    const now = Date.now();

    if (lastCheck && now - Number(lastCheck) < 4 * 60 * 60 * 1000) {
      const validCached = getValidCachedUpdateInfo();
      if (validCached) {
        queueMicrotask(() => {
          setUpdateInfo(validCached);
          if (validCached.latestVersion === dismissedVersion) {
            setDismissed(true);
          }
        });
        return;
      }
      // If cached update was for an already-installed version, fall through to re-check
    }

    // Run silent background update check
    checkForAppUpdates()
      .then((info) => {
        localStorage.setItem("naq_last_update_check_time", String(now));
        localStorage.setItem("naq_cached_update_info", JSON.stringify(info));
        window.dispatchEvent(new CustomEvent("naq:update-info-changed", { detail: info }));
        if (info.hasUpdate) {
          setUpdateInfo(info);
          if (info.latestVersion === dismissedVersion) {
            setDismissed(true);
          }
        }
      })
      .catch(() => {
        // Silent failure in background
      });
  }, []);

  const handleDismiss = () => {
    if (updateInfo) {
      localStorage.setItem("naq_dismissed_update_version", updateInfo.latestVersion);
    }
    setDismissed(true);
  };

  const handleOpenPrompt = () => {
    setIsPromptModalOpen(true);
  };

  const showBanner = Boolean(
    updateInfo &&
      updateInfo.hasUpdate &&
      compareVersions(updateInfo.latestVersion, APP_CONFIG.version) > 0 &&
      !dismissed
  );

  return (
    <>
      {showBanner && updateInfo && (
        <aside
          aria-label="App update announcement"
          style={
            variant === "floating"
              ? { top: "calc(var(--safe-top, 0px) + 56px)" }
              : undefined
          }
          className={
            variant === "floating"
              ? "fixed inset-x-3 z-40 rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white border border-emerald-400/35 text-xs shadow-xl select-none animate-in fade-in slide-in-from-top-2"
              : "w-full flex-none bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white border-b border-emerald-500/30 text-xs shadow-sm z-35 select-none animate-in fade-in slide-in-from-top-1"
          }
        >
          <div className="max-w-6xl mx-auto px-3.5 py-2.5 flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleOpenPrompt}
              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
            >
              <div className="p-1.5 rounded-lg bg-white/20 shrink-0">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="truncate leading-tight">
                  <span className="font-bold">
                    {isUrdu ? "نئی اپ ڈیٹ دستیاب ہے" : "Update Available"}
                  </span>{" "}
                  <span className="font-mono bg-white/25 px-1.5 py-0.5 rounded font-semibold text-[11px]">
                    v{updateInfo.latestVersion}
                  </span>
                </div>
                <div className="text-[10px] text-emerald-100/90 truncate">
                  {isUrdu
                    ? "ڈاؤن لوڈ اور انسٹال کرنے کے لیے یہاں ٹیپ کریں"
                    : updateInfo.releaseName || "Tap to review & install update"}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleOpenPrompt}
                className="px-3 py-1.5 min-h-[32px] rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 font-bold text-[11px] flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isUrdu ? "اپ ڈیٹ" : "Update"}</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss update notification"
                className="p-1.5 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-xl text-white/85 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Confirmation & Details Modal before downloading */}
      {updateInfo && (
        <UpdatePromptModal
          isOpen={isPromptModalOpen}
          onClose={() => setIsPromptModalOpen(false)}
          updateInfo={updateInfo}
          onDismissForNow={handleDismiss}
        />
      )}
    </>
  );
}
