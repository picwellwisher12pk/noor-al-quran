"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { ReadingPreferences, ArabicFontFamily, UrduFontFamily, QuranStudyMode, QuranScriptType } from "@/types/quran";
import { useLanguage } from "@/context/LanguageContext";

interface ReadingPreferencesContextType {
  prefs: ReadingPreferences;
  setQuranStudyMode: (mode: QuranStudyMode) => void;
  setQuranScript: (script: QuranScriptType) => void;
  toggleQuranScript: () => void;
  setArabicFontSize: (size: number) => void;
  setEnglishFontSize: (size: number) => void;
  setUrduFontSize: (size: number) => void;
  setTafsirFontSize: (size: number) => void;
  setArabicFont: (font: ArabicFontFamily) => void;
  setUrduFont: (font: UrduFontFamily) => void;
  toggleShowTranslation: () => void;
  toggleShowUrduTranslation: () => void;
  toggleShowTransliteration: () => void;
  toggleShowWordByWord: () => void;
  toggleShowStopSignsHelp: () => void;
  toggleShowUiHelperText: () => void;
  setWbwLanguage: (lang: "english" | "urdu" | "both") => void;
  toggleAutoScroll: () => void;
  setSelectedUrduTranslationId: (id: number) => void;
  setSelectedTafsirId: (id: number) => void;
  setPlayTranslationAudio: (enabled: boolean) => void;
  setUrduTranslationAudioVoice: (voice: string) => void;
  setEnglishTranslationAudioVoice: (voice: string) => void;
  updatePreferences: (updates: Partial<ReadingPreferences>) => void;
}

const DEFAULT_PREFERENCES: ReadingPreferences = {
  quranStudyMode: "read",
  quranScript: "uthmani",
  arabicFontSize: 32,
  englishFontSize: 16,
  urduFontSize: 20,
  tafsirFontSize: 18,
  arabicFont: "amiri",
  urduFont: "nastaliq",
  wbwLanguage: "english",
  showTranslation: true,
  showUrduTranslation: true,
  showTransliteration: true,
  showWordByWord: true,
  showStopSignsHelp: true,
  showUiHelperText: true,
  autoScroll: true,
  selectedReciterId: 7,
  selectedReciterName: "Mishari Rashid al-`Afasy",
  selectedUrduTranslationId: 234,
  selectedTafsirId: 169,
  playTranslationAudio: false,
  urduTranslationAudioVoice: "urdu_shamshad_ali_khan_46kbps",
  englishTranslationAudioVoice: "Sahih_Intnl_Ibrahim_Walk_192kbps",
  lastReadRibbonStyle: "tassel",
};

export const ReadingPreferencesContext = createContext<ReadingPreferencesContextType | undefined>(undefined);

export function ReadingPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<ReadingPreferences>(DEFAULT_PREFERENCES);
  const [mounted, setMounted] = useState(false);
  const skipNextPersistRef = React.useRef(true);
  const { language } = useLanguage();

  useEffect(() => {
    const loadFromStorage = () => {
      try {
        const saved = localStorage.getItem("naq_reading_prefs");
        if (saved) {
          skipNextPersistRef.current = true;
          setPrefs((prev) => ({ ...prev, ...JSON.parse(saved) }));
        }
      } catch (e) {
        console.error("Failed to load reading preferences:", e);
      }
    };
    loadFromStorage();
    setMounted(true);

    window.addEventListener("naq:cloud-sync-applied", loadFromStorage);
    return () => window.removeEventListener("naq:cloud-sync-applied", loadFromStorage);
  }, []);

  // React to global language changes (after initial mount) and synchronize Quran verse display & WBW
  const prevLanguageRef = React.useRef(language);
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute(
        "data-ui-helpers",
        prefs.showUiHelperText === false ? "hidden" : "visible"
      );
    }
  }, [prefs.showUiHelperText]);

  useEffect(() => {
    if (!mounted) return;
    if (prevLanguageRef.current === language) return;
    prevLanguageRef.current = language;
    if (language === "urdu") {
      setPrefs((prev) => ({
        ...prev,
        showUrduTranslation: true,
        showTranslation: false,
        showTransliteration: false,
        wbwLanguage: "urdu",
        selectedTafsirId: [160, 159, 157, 818].includes(prev.selectedTafsirId) ? prev.selectedTafsirId : 160,
      }));
    } else if (language === "english") {
      setPrefs((prev) => ({
        ...prev,
        showTranslation: true,
        showUrduTranslation: false,
        wbwLanguage: "english",
      }));
    } else if (language === "bilingual") {
      setPrefs((prev) => ({
        ...prev,
        showTranslation: true,
        showUrduTranslation: true,
        wbwLanguage: "both",
      }));
    }
  }, [language, mounted]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute(
        "data-ui-helpers",
        prefs.showUiHelperText === false ? "hidden" : "visible"
      );
    }
  }, [prefs.showUiHelperText]);

  useEffect(() => {
    if (!mounted) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }
    try {
      localStorage.setItem("naq_reading_prefs", JSON.stringify(prefs));
      localStorage.setItem("naq_settings_updated_at", new Date().toISOString());
      window.dispatchEvent(new Event("naq:local-data-changed"));
    } catch (e) {
      console.error("Failed to persist reading preferences:", e);
    }
  }, [prefs, mounted]);

  const setQuranStudyMode = (mode: QuranStudyMode) => {
    setPrefs((prev) => ({ ...prev, quranStudyMode: mode }));
  };

  const setQuranScript = (script: QuranScriptType) => {
    setPrefs((prev) => ({ ...prev, quranScript: script }));
  };

  const toggleQuranScript = () => {
    setPrefs((prev) => ({
      ...prev,
      quranScript: prev.quranScript === "indopak" ? "uthmani" : "indopak",
    }));
  };

  const setArabicFontSize = (size: number) => {
    setPrefs((prev) => ({ ...prev, arabicFontSize: Math.max(20, Math.min(56, size)) }));
  };

  const setEnglishFontSize = (size: number) => {
    setPrefs((prev) => ({ ...prev, englishFontSize: Math.max(12, Math.min(26, size)) }));
  };

  const setUrduFontSize = (size: number) => {
    setPrefs((prev) => ({ ...prev, urduFontSize: Math.max(14, Math.min(32, size)) }));
  };

  const setTafsirFontSize = (size: number) => {
    setPrefs((prev) => ({ ...prev, tafsirFontSize: Math.max(13, Math.min(34, size)) }));
  };

  const setArabicFont = (font: ArabicFontFamily) => {
    setPrefs((prev) => ({ ...prev, arabicFont: font }));
  };

  const setUrduFont = (font: UrduFontFamily) => {
    setPrefs((prev) => ({ ...prev, urduFont: font }));
  };

  // Sync root CSS variable for all .font-urdu elements across the app
  useEffect(() => {
    if (typeof document === "undefined") return;
    const fontMapping: Record<UrduFontFamily, string> = {
      nastaliq: 'var(--font-noto-nastaliq-urdu), "Jameel Noori Nastaleeq", serif',
      "noto-sans-arabic": 'var(--font-noto-sans-arabic), system-ui, sans-serif',
      scheherazade: 'var(--font-scheherazade), serif',
      amiri: 'var(--font-amiri), "Traditional Arabic", serif',
    };
    document.documentElement.style.setProperty(
      "--font-selected-urdu",
      fontMapping[prefs.urduFont || "nastaliq"]
    );
  }, [prefs.urduFont]);

  const toggleShowTranslation = () => {
    setPrefs((prev) => {
      const nextShow = !prev.showTranslation;
      return {
        ...prev,
        showTranslation: nextShow,
        // When hiding English translation, also hide transliteration along with it
        showTransliteration: nextShow ? prev.showTransliteration : false,
      };
    });
  };

  const toggleShowUrduTranslation = () => {
    setPrefs((prev) => ({ ...prev, showUrduTranslation: !prev.showUrduTranslation }));
  };

  const toggleShowTransliteration = () => {
    setPrefs((prev) => ({ ...prev, showTransliteration: !prev.showTransliteration }));
  };

  const toggleShowWordByWord = () => {
    setPrefs((prev) => ({ ...prev, showWordByWord: !prev.showWordByWord }));
  };

  const toggleShowStopSignsHelp = () => {
    setPrefs((prev) => ({
      ...prev,
      showStopSignsHelp: prev.showStopSignsHelp === undefined ? false : !prev.showStopSignsHelp,
    }));
  };

  const setWbwLanguage = (lang: "english" | "urdu" | "both") => {
    setPrefs((prev) => ({ ...prev, wbwLanguage: lang }));
  };

  const toggleAutoScroll = () => {
    setPrefs((prev) => ({ ...prev, autoScroll: !prev.autoScroll }));
  };

  const setSelectedUrduTranslationId = (id: number) => {
    setPrefs((prev) => ({ ...prev, selectedUrduTranslationId: id }));
  };

  const setSelectedTafsirId = (id: number) => {
    setPrefs((prev) => ({ ...prev, selectedTafsirId: id }));
  };

  const setPlayTranslationAudio = (enabled: boolean) => {
    setPrefs((prev) => ({ ...prev, playTranslationAudio: enabled }));
  };

  const setUrduTranslationAudioVoice = (voice: string) => {
    setPrefs((prev) => ({ ...prev, urduTranslationAudioVoice: voice }));
  };

  const setEnglishTranslationAudioVoice = (voice: string) => {
    setPrefs((prev) => ({ ...prev, englishTranslationAudioVoice: voice }));
  };

  const updatePreferences = (updates: Partial<ReadingPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...updates }));
  };

  const toggleShowUiHelperText = () => {
    setPrefs((prev) => ({ ...prev, showUiHelperText: prev.showUiHelperText === false }));
  };

  return (
    <ReadingPreferencesContext.Provider
      value={{
        prefs,
        setQuranStudyMode,
        setQuranScript,
        toggleQuranScript,
        setArabicFontSize,
        setEnglishFontSize,
        setUrduFontSize,
        setTafsirFontSize,
        setArabicFont,
        setUrduFont,
        toggleShowTranslation,
        toggleShowUrduTranslation,
        toggleShowTransliteration,
        toggleShowWordByWord,
        toggleShowStopSignsHelp,
        toggleShowUiHelperText,
        setWbwLanguage,
        toggleAutoScroll,
        setSelectedUrduTranslationId,
        setSelectedTafsirId,
        setPlayTranslationAudio,
        setUrduTranslationAudioVoice,
        setEnglishTranslationAudioVoice,
        updatePreferences,
      }}
    >
      {children}
    </ReadingPreferencesContext.Provider>
  );
}

export function useReadingPreferences() {
  const context = useContext(ReadingPreferencesContext);
  if (!context) {
    throw new Error("useReadingPreferences must be used within a ReadingPreferencesProvider");
  }
  return context;
}
