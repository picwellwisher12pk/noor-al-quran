"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useDesktopWorkspace } from "@/context/DesktopWorkspaceContext";
import { DesktopTitleBar } from "./DesktopTitleBar";
import { DesktopSidebar } from "./DesktopSidebar";
import { DesktopRightInspector } from "./DesktopRightInspector";
import { DesktopStatusBar } from "./DesktopStatusBar";
import { MobileHeader } from "@/components/mobile/MobileHeader";
import { MobileBottomNav } from "@/components/mobile/MobileBottomNav";
import { MobileSurahDrawer } from "@/components/mobile/MobileSurahDrawer";
import { MobileInspectorSheet } from "@/components/mobile/MobileInspectorSheet";
import { MobileAudioBar } from "@/components/mobile/MobileAudioBar";
import { MobileMenuSheet } from "@/components/mobile/MobileMenuSheet";
import { SettingsModal } from "@/components/modals/SettingsModal";
import { DraggableSettingsPanel } from "@/components/modals/DraggableSettingsPanel";
import { SearchModal } from "@/components/modals/SearchModal";
import { DownloadManagerModal } from "@/components/modals/DownloadManagerModal";
import { VerseIdentifierModal } from "@/components/modals/VerseIdentifierModal";
import { AboutModal } from "@/components/modals/AboutModal";
import { SupportModal } from "@/components/modals/SupportModal";
import { SetupWizardModal, SETUP_WIZARD_STORAGE_KEY } from "@/components/modals/SetupWizardModal";
import { UpdateNotificationBanner } from "@/components/common/UpdateNotificationBanner";
import { SadqaJariyaBanner } from "@/components/common/SadqaJariyaBanner";

interface DesktopShellProps {
  children: React.ReactNode;
}

export function DesktopShell({ children }: DesktopShellProps) {
  const pathname = usePathname();
  const isSurahReadingPage = pathname.startsWith("/surah");
  const isReadingPage = pathname === "/app" || isSurahReadingPage;

  const {
    isSearchOpen,
    setIsSearchOpen,
    isVerseIdentifierOpen,
    setIsVerseIdentifierOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isLiveSettingsOpen,
    setIsLiveSettingsOpen,
    isDownloadManagerOpen,
    setIsDownloadManagerOpen,
    isAboutOpen,
    setIsAboutOpen,
    isSupportOpen,
    setIsSupportOpen,
    isSetupWizardOpen,
    setIsSetupWizardOpen,
    openSettingsModal,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
  } = useDesktopWorkspace();

  // Launch Setup Wizard automatically on first run inside the app
  useEffect(() => {
    if (pathname === "/" || pathname.startsWith("/download")) return;
    try {
      const done = localStorage.getItem(SETUP_WIZARD_STORAGE_KEY);
      if (done !== "true") {
        setIsSetupWizardOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, [pathname, setIsSetupWizardOpen]);

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-[var(--background)] text-[var(--foreground)] select-none">
      {/* 1. Top Chrome: Desktop TitleBar (>= 768px) or Mobile Header (< 768px on non-Surah pages) */}
      <DesktopTitleBar />
      {!isSurahReadingPage && <MobileHeader />}

      {/* 2. Update Notification Banner (safely below top header/titlebar) */}
      <div className="md:hidden">
        <UpdateNotificationBanner variant={isSurahReadingPage ? "floating" : "inline"} />
      </div>
      <div className="hidden md:block">
        <UpdateNotificationBanner variant="inline" />
      </div>

      {/* 3. Unified Workspace / Canvas (no SSR/client branch mismatch) */}
      <div className="flex-1 w-full flex overflow-hidden relative min-h-0">
        {/* Desktop Left Rail & Explorer (>= 768px) */}
        <DesktopSidebar />

        {/* Primary Reading & App Canvas */}
        <main
          className={`flex-1 h-full relative flex flex-col select-text min-w-0 ${
            isSurahReadingPage
              ? "overflow-hidden md:overflow-y-auto"
              : "overflow-y-auto pb-24 md:pb-0"
          }`}
        >
          {children}
        </main>

        {/* Desktop Right Linguistic & Tafseer Inspector (>= 768px) */}
        {isReadingPage && <DesktopRightInspector />}
      </div>

      {/* 4. Bottom Chrome: Desktop Status Bar (>= 768px) or Mobile Audio/Nav (< 768px) */}
      <DesktopStatusBar />
      <MobileAudioBar />
      {!isSurahReadingPage && <MobileBottomNav />}

      {/* 5. Mobile Drawers & Sheets (< 768px) */}
      <MobileSurahDrawer />
      <MobileInspectorSheet />
      <MobileMenuSheet />

      {/* ================= SHARED GLOBAL MODALS & DRAWERS ================= */}
      {/* Global Command Palette / Search Modal (Ctrl+K) */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />

      {/* Recite to Identify / Verse Finder Modal */}
      <VerseIdentifierModal
        isOpen={isVerseIdentifierOpen}
        onClose={() => setIsVerseIdentifierOpen(false)}
      />

      {/* Unified Master Settings & App Menu Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => {
          setIsSettingsOpen(false);
        }}
        onOpenLiveSettings={() => {
          setIsSettingsOpen(false);
          setIsLiveSettingsOpen(true);
        }}
      />

      {/* Floating Draggable Live Settings Panel */}
      <DraggableSettingsPanel
        isOpen={isLiveSettingsOpen}
        onClose={() => setIsLiveSettingsOpen(false)}
        onOpenFullSettings={() => {
          setIsLiveSettingsOpen(false);
          setIsSettingsOpen(true);
        }}
      />

      {/* Offline Storage & Pre-download Manager Modal */}
      <DownloadManagerModal
        isOpen={isDownloadManagerOpen}
        onClose={() => setIsDownloadManagerOpen(false)}
      />

      {/* About, Credits & Sadaqah Jariyah Modal */}
      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        onOpenUpdates={() => {
          setIsAboutOpen(false);
          openSettingsModal("updates");
        }}
      />

      {/* Support & Feedback Modal */}
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
      />

      {/* Gentle Sadaqah Jariyah Dedication Notification */}
      <SadqaJariyaBanner />

      {/* First-Run Interactive Setup Wizard */}
      <SetupWizardModal
        isOpen={isSetupWizardOpen}
        onClose={() => setIsSetupWizardOpen(false)}
        onOpenDownloadManager={() => setIsDownloadManagerOpen(true)}
      />
    </div>
  );
}
