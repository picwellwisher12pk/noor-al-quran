"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { Chapter, Juz, Word } from "@/types/quran";
import { fetchChapters, fetchJuzs } from "@/services/quranApi";

export type SidebarTab = "surahs" | "juz" | "khatmah" | "bookmarks";
export type InspectorTab = "morphology" | "translations" | "tafseer" | "scholars" | "notes";
export type ReadingLayoutMode = "continuous" | "compact" | "mushaf";
export type InspectorWidthMode = number;
export type SettingsModalTab =
  | "navigation"
  | "account"
  | "learner"
  | "theme"
  | "typography"
  | "languages"
  | "tafseer"
  | "audio"
  | "notes"
  | "shortcuts"
  | "live"
  | "storage"
  | "updates"
  | "about";

interface DesktopWorkspaceContextType {
  // Sidebar state
  isLeftSidebarOpen: boolean;
  toggleLeftSidebar: () => void;
  setLeftSidebarOpen: (open: boolean) => void;
  activeSidebarTab: SidebarTab;
  setActiveSidebarTab: (tab: SidebarTab) => void;

  // Inspector state
  isRightInspectorOpen: boolean;
  toggleRightInspector: () => void;
  setRightInspectorOpen: (open: boolean) => void;
  activeInspectorTab: InspectorTab;
  setActiveInspectorTab: (tab: InspectorTab) => void;
  inspectorWidth: number;
  setInspectorWidth: React.Dispatch<React.SetStateAction<number>>;
  toggleExpandInspector: () => void;

  // Reading layout mode
  readingMode: ReadingLayoutMode;
  setReadingMode: (mode: ReadingLayoutMode) => void;

  // Active word & ayah selection for inspector
  selectedWord: Word | null;
  selectedAyahKey: string | null;
  selectedAyahArabic: string;
  setSelectedAyahKey: (key: string | null) => void;
  setSelectedAyahArabic: (text: string) => void;
  setActiveAyahFromPlayback: (verseKey: string, arabicText: string) => void;
  openWordInInspector: (word: Word, ayahArabic?: string) => void;
  openTafsirInInspector: (verseKey: string, arabicText: string) => void;
  openAyahInInspector: (verseKey: string, arabicText: string) => void;
  openNotesInInspector: (verseKey?: string, arabicText?: string, word?: Word) => void;
  closeInspector: () => void;

  // Global Quran metadata
  chapters: Chapter[];
  juzs: Juz[];
  loadingMeta: boolean;
  activeChapterId: number;
  setActiveChapterId: (id: number) => void;
  activeAyahNumber: number;
  setActiveAyahNumber: (num: number) => void;

  // Modals & Panels
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isVerseIdentifierOpen: boolean;
  setIsVerseIdentifierOpen: (open: boolean) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  settingsTab: SettingsModalTab;
  setSettingsTab: (tab: SettingsModalTab) => void;
  openSettingsModal: (tab?: SettingsModalTab) => void;
  isLiveSettingsOpen: boolean;
  setIsLiveSettingsOpen: (open: boolean) => void;
  isDownloadManagerOpen: boolean;
  setIsDownloadManagerOpen: (open: boolean) => void;
  isAboutOpen: boolean;
  setIsAboutOpen: (open: boolean) => void;
  isSupportOpen: boolean;
  setIsSupportOpen: (open: boolean) => void;
  isSetupWizardOpen: boolean;
  setIsSetupWizardOpen: (open: boolean) => void;

  // Mobile specific drawers & sheets
  isMobileSurahDrawerOpen: boolean;
  setIsMobileSurahDrawerOpen: (open: boolean) => void;
  isMobileInspectorOpen: boolean;
  setIsMobileInspectorOpen: (open: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
}

const DesktopWorkspaceContext = createContext<DesktopWorkspaceContextType | undefined>(undefined);

export function DesktopWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [isLeftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [isRightInspectorOpen, setRightInspectorOpen] = useState(false);
  const [activeSidebarTab, setActiveSidebarTab] = useState<SidebarTab>("surahs");
  const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorTab>("morphology");
  const [readingMode, setReadingMode] = useState<ReadingLayoutMode>("compact");
  const [inspectorWidth, setInspectorWidth] = useState<number>(400);

  const [selectedWord, setSelectedWord] = useState<Word | null>(null);
  const [selectedAyahKey, setSelectedAyahKey] = useState<string | null>(null);
  const [selectedAyahArabic, setSelectedAyahArabic] = useState<string>("");

  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [juzs, setJuzs] = useState<Juz[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [activeChapterId, setActiveChapterId] = useState<number>(1);
  const [activeAyahNumber, setActiveAyahNumber] = useState<number>(1);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isVerseIdentifierOpen, setIsVerseIdentifierOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsModalTab>("theme");
  const [isLiveSettingsOpen, setIsLiveSettingsOpen] = useState(false);
  const [isDownloadManagerOpen, setIsDownloadManagerOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isSetupWizardOpen, setIsSetupWizardOpen] = useState(false);

  const openSettingsModal = (tab?: SettingsModalTab) => {
    if (tab) setSettingsTab(tab);
    setIsSettingsOpen(true);
  };

  // Mobile drawer states
  const [isMobileSurahDrawerOpen, setIsMobileSurahDrawerOpen] = useState(false);
  const [isMobileInspectorOpen, setIsMobileInspectorOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [mounted, setMounted] = useState(false);

  // Restore persistent workspace state from localStorage on mount
  useEffect(() => {
    const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 768;
    try {
      const savedReadingMode = localStorage.getItem("naq_reading_mode") as ReadingLayoutMode;
      if (savedReadingMode === "continuous" || savedReadingMode === "compact" || savedReadingMode === "mushaf") {
        setReadingMode(savedReadingMode);
      }

      if (isMobileViewport) {
        setLeftSidebarOpen(false);
      } else {
        const savedSidebar = localStorage.getItem("naq_desktop_sidebar_open");
        if (savedSidebar !== null) {
          setLeftSidebarOpen(savedSidebar === "true");
        }
      }

      const savedInspector = localStorage.getItem("naq_desktop_inspector_open");
      if (savedInspector !== null) {
        setRightInspectorOpen(savedInspector === "true");
      }

      const savedInspectorWidth = localStorage.getItem("naq_desktop_inspector_width_px")
        || localStorage.getItem("naq_desktop_inspector_width");
      if (savedInspectorWidth) {
        if (savedInspectorWidth === "default") {
          setInspectorWidth(400);
        } else if (savedInspectorWidth === "expanded") {
          setInspectorWidth(560);
        } else if (savedInspectorWidth === "maximized") {
          setInspectorWidth(780);
        } else {
          const parsed = parseInt(savedInspectorWidth, 10);
          if (!isNaN(parsed) && parsed >= 320 && parsed <= 1200) {
            setInspectorWidth(parsed);
          }
        }
      }

      const savedInspectorTab = localStorage.getItem("naq_desktop_inspector_tab") as InspectorTab;
      if (savedInspectorTab) {
        setActiveInspectorTab(savedInspectorTab);
      }
    } catch (e) {
      console.error("Error reading saved workspace settings:", e);
    }
    setMounted(true);

    const handleCloudSync = () => {
      try {
        const savedReadingMode = localStorage.getItem("naq_reading_mode") as ReadingLayoutMode;
        if (savedReadingMode === "continuous" || savedReadingMode === "compact" || savedReadingMode === "mushaf") {
          setReadingMode(savedReadingMode);
        }
      } catch {}
    };
    window.addEventListener("naq:cloud-sync-applied", handleCloudSync);
    return () => window.removeEventListener("naq:cloud-sync-applied", handleCloudSync);
  }, []);

  // Save persistent state changes
  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("naq_reading_mode", readingMode);
      localStorage.setItem("naq_desktop_sidebar_open", String(isLeftSidebarOpen));
      localStorage.setItem("naq_desktop_inspector_open", String(isRightInspectorOpen));
      localStorage.setItem("naq_desktop_inspector_width", String(inspectorWidth));
      localStorage.setItem("naq_desktop_inspector_width_px", String(inspectorWidth));
      localStorage.setItem("naq_desktop_inspector_tab", activeInspectorTab);
    } catch (e) {
      console.error("Error saving workspace settings:", e);
    }
  }, [readingMode, isLeftSidebarOpen, isRightInspectorOpen, inspectorWidth, activeInspectorTab, mounted]);

  // Load global chapters and juzs on launch
  useEffect(() => {
    let isMounted = true;
    Promise.all([fetchChapters(), fetchJuzs()])
      .then(([chaps, jzs]) => {
        if (!isMounted) return;
        setChapters(chaps);
        setJuzs(jzs);
      })
      .catch((err) => console.error("Error loading metadata:", err))
      .finally(() => {
        if (isMounted) setLoadingMeta(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Global desktop keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl + K or Cmd + K: Quick Search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      // Ctrl + B or Cmd + B: Toggle Left Sidebar
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setLeftSidebarOpen((prev) => !prev);
      }
      // Ctrl + Shift + R or Cmd + Shift + R: Recite to Identify Ayah
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        setIsVerseIdentifierOpen((prev) => !prev);
      }
      // Ctrl + \ or Cmd + \: Toggle Right Inspector
      if ((e.ctrlKey || e.metaKey) && e.key === "\\") {
        e.preventDefault();
        setRightInspectorOpen((prev) => !prev);
      }
      // Escape closes search & verse identifier
      if (e.key === "Escape") {
        if (isSearchOpen) setIsSearchOpen(false);
        if (isVerseIdentifierOpen) setIsVerseIdentifierOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSearchOpen, isVerseIdentifierOpen]);

  const toggleLeftSidebar = () => setLeftSidebarOpen((prev) => !prev);
  const toggleRightInspector = () => setRightInspectorOpen((prev) => !prev);

  const toggleExpandInspector = () => {
    setInspectorWidth((prev) => (prev > 500 ? 400 : 640));
  };

  const openWordInInspector = (word: Word, ayahArabic?: string) => {
    const derivedVerseKey =
      word.verse_key ||
      (word.location ? word.location.split(":").slice(0, 2).join(":") : undefined);
    setSelectedWord(word);
    if (derivedVerseKey) {
      setSelectedAyahKey(derivedVerseKey);
    }
    if (ayahArabic) {
      setSelectedAyahArabic(ayahArabic);
    } else if (!selectedAyahArabic || (derivedVerseKey && selectedAyahKey !== derivedVerseKey)) {
      setSelectedAyahArabic(word.text_uthmani || word.text);
    }
    setActiveInspectorTab("morphology");
    setRightInspectorOpen(true);
    setIsMobileInspectorOpen(true);
  };

  const openTafsirInInspector = (verseKey: string, arabicText: string) => {
    setSelectedAyahKey(verseKey);
    setSelectedAyahArabic(arabicText);
    const num = Number(verseKey.split(":")[1]);
    if (!isNaN(num) && num > 0) setActiveAyahNumber(num);
    setActiveInspectorTab("tafseer");
    setRightInspectorOpen(true);
    setIsMobileInspectorOpen(true);
  };

  const setActiveAyahFromPlayback = (verseKey: string, arabicText: string) => {
    setSelectedAyahKey(verseKey);
    setSelectedAyahArabic(arabicText);
    setSelectedWord(null);
    const num = Number(verseKey.split(":")[1]);
    if (!isNaN(num) && num > 0) setActiveAyahNumber(num);
  };

  const openAyahInInspector = (verseKey: string, arabicText: string) => {
    setSelectedAyahKey(verseKey);
    setSelectedAyahArabic(arabicText);
    setSelectedWord(null);
    const num = Number(verseKey.split(":")[1]);
    if (!isNaN(num) && num > 0) setActiveAyahNumber(num);
    setRightInspectorOpen(true);
    setIsMobileInspectorOpen(true);
  };

  const openNotesInInspector = (verseKey?: string, arabicText?: string, word?: Word) => {
    if (word) {
      setSelectedWord(word);
      setSelectedAyahKey(word.verse_key);
      setSelectedAyahArabic(word.text_uthmani || word.text);
    } else if (verseKey) {
      setSelectedAyahKey(verseKey);
      if (arabicText) setSelectedAyahArabic(arabicText);
      setSelectedWord(null);
    }
    setActiveInspectorTab("notes");
    setRightInspectorOpen(true);
    setIsMobileInspectorOpen(true);
  };

  const closeInspector = () => {
    setRightInspectorOpen(false);
    setIsMobileInspectorOpen(false);
  };

  return (
    <DesktopWorkspaceContext.Provider
      value={{
        isLeftSidebarOpen,
        toggleLeftSidebar,
        setLeftSidebarOpen,
        activeSidebarTab,
        setActiveSidebarTab,

        isRightInspectorOpen,
        toggleRightInspector,
        setRightInspectorOpen,
        activeInspectorTab,
        setActiveInspectorTab,
        inspectorWidth,
        setInspectorWidth,
        toggleExpandInspector,

        readingMode,
        setReadingMode,

        selectedWord,
        selectedAyahKey,
        selectedAyahArabic,
        setSelectedAyahKey,
        setSelectedAyahArabic,
        setActiveAyahFromPlayback,
        openWordInInspector,
        openTafsirInInspector,
        openAyahInInspector,
        openNotesInInspector,
        closeInspector,

        chapters,
        juzs,
        loadingMeta,
        activeChapterId,
        setActiveChapterId,
        activeAyahNumber,
        setActiveAyahNumber,

        isSearchOpen,
        setIsSearchOpen,
        isVerseIdentifierOpen,
        setIsVerseIdentifierOpen,
        isSettingsOpen,
        setIsSettingsOpen,
        settingsTab,
        setSettingsTab,
        openSettingsModal,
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

        isMobileSurahDrawerOpen,
        setIsMobileSurahDrawerOpen,
        isMobileInspectorOpen,
        setIsMobileInspectorOpen,
        isMobileMenuOpen,
        setIsMobileMenuOpen,
      }}
    >
      {children}
    </DesktopWorkspaceContext.Provider>
  );
}

export function useDesktopWorkspace() {
  const context = useContext(DesktopWorkspaceContext);
  if (!context) {
    throw new Error("useDesktopWorkspace must be used within DesktopWorkspaceProvider");
  }
  return context;
}
