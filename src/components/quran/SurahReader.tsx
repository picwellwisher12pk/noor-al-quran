"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Chapter, Verse } from "@/types/quran";
import { fetchVersesByChapter } from "@/services/quranApi";
import { VerseItem } from "./VerseItem";
import { VerseScrollNavigator } from "./VerseScrollNavigator";
import { TafsirModal } from "@/components/modals/TafsirModal";
import { useBookmarks } from "@/context/BookmarksContext";
import { useKhatmah } from "@/context/KhatmahContext";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { useDesktopWorkspace } from "@/context/DesktopWorkspaceContext";
import { useAudio } from "@/context/AudioContext";
import { useLanguage } from "@/context/LanguageContext";
import { DesktopToolbar } from "@/components/desktop/DesktopToolbar";
import { MobileReaderBar } from "@/components/mobile/MobileReaderBar";
import { MobileAyahActionDock } from "@/components/mobile/MobileAyahActionDock";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowUp, ArrowLeft, ArrowRight, History, X, Compass } from "lucide-react";

interface SurahReaderProps {
  chapter: Chapter;
  initialVerses: Verse[];
  totalPages: number;
}

export function SurahReader({ chapter, initialVerses, totalPages }: SurahReaderProps) {
  const [verses, setVerses] = useState<Verse[]>(initialVerses);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [jumpingToAyah, setJumpingToAyah] = useState<number | null>(null);
  const [dismissResumeBanner, setDismissResumeBanner] = useState(false);
  const [tafsirAyahKey, setTafsirAyahKey] = useState<string | null>(null);
  const [tafsirArabicText, setTafsirArabicText] = useState<string>("");
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Gentle Scroll-Centering & Manual Navigation Tracking
  const [isDetachedFromRecitation, setIsDetachedFromRecitation] = useState(false);
  const [isRecitingVerseOffscreen, setIsRecitingVerseOffscreen] = useState(false);
  const userManuallyScrolledRef = useRef(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const infiniteSentinelRef = useRef<HTMLDivElement>(null);
  const hasUserScrolledRef = useRef(false);
  const isProgrammaticScrollRef = useRef(false);
  const versesRef = useRef<Verse[]>(verses);
  const currentPageRef = useRef<number>(currentPage);
  const loadingMoreRef = useRef<boolean>(loadingMore);
  const totalPagesRef = useRef<number>(totalPages);

  useEffect(() => {
    loadingMoreRef.current = loadingMore;
  }, [loadingMore]);

  useEffect(() => {
    totalPagesRef.current = totalPages;
  }, [totalPages]);

  useEffect(() => {
    versesRef.current = verses;
  }, [verses]);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  const isMobile = useIsMobile();
  const searchParams = useSearchParams();
  const targetAyah = searchParams.get("ayah");
  const shouldAutoplay = searchParams.get("autoplay") === "1";
  const autoplayTriggeredRef = useRef(false);
  const [waitingForAutoplay, setWaitingForAutoplay] = useState(false);
  const { lastRead } = useBookmarks();
  const { plan, targetInfo } = useKhatmah();
  const { prefs } = useReadingPreferences();
  const { isUrdu } = useLanguage();
  const { setActiveChapterId, setActiveAyahNumber, activeAyahNumber, readingMode, selectedAyahKey } = useDesktopWorkspace();
  const {
    currentVerseKey,
    currentChapterId,
    isPlaying,
    isPlayingTranslation,
    isTranslationLoading,
    playSurah,
    preloadVerseAudio,
    updateVersesQueue,
    isPlayingBismillah,
  } = useAudio();
  const isActivePlayback = isPlaying || isPlayingTranslation;
  const isMobileAudioVisible = Boolean(currentVerseKey || isPlaying || isPlayingTranslation);
  const isMobileDockVisible = Boolean(
    selectedAyahKey && selectedAyahKey.startsWith(`${chapter.id}:`)
  );
  const mobileBottomOffsetPx =
    (isMobileAudioVisible ? 54 : 0) + (isMobileDockVisible ? 56 : 0);

  // Sync loaded verses with audio queue
  useEffect(() => {
    if (verses && verses.length > 0) {
      updateVersesQueue(verses);
    }
  }, [verses, updateVersesQueue]);

  // Sync active chapter with global workspace
  useEffect(() => {
    setActiveChapterId(chapter.id);
    if (targetAyah) {
      setActiveAyahNumber(Number(targetAyah) || 1);
    }
  }, [chapter.id, targetAyah, setActiveChapterId, setActiveAyahNumber]);

  // When selected Urdu translation changes, reload verses with the chosen translation!
  useEffect(() => {
    let isCancelled = false;
    fetchVersesByChapter(chapter.id, 1, 50, 20, prefs.selectedUrduTranslationId)
      .then((res) => {
        if (!isCancelled && res.verses?.length > 0) {
          setVerses(res.verses);
          setCurrentPage(1);
        }
      })
      .catch(console.error);
    return () => {
      isCancelled = true;
    };
  }, [chapter.id, prefs.selectedUrduTranslationId]);

  // Scroll smoothly to an ayah, loading any missing pages first if needed
  const jumpToAyah = useCallback(
    async (ayahNum: number) => {
      if (isNaN(ayahNum) || ayahNum < 1 || ayahNum > chapter.verses_count) return;

      const neededPage = Math.min(totalPages, Math.ceil(ayahNum / 50));
      const loadedPage = currentPageRef.current;

      isProgrammaticScrollRef.current = true;
      setJumpingToAyah(ayahNum);

      try {
        if (neededPage > loadedPage) {
          const pagesToFetch = Array.from(
            { length: neededPage - loadedPage },
            (_, idx) => loadedPage + 1 + idx
          );
          const results = await Promise.all(
            pagesToFetch.map((p) =>
              fetchVersesByChapter(chapter.id, p, 50, 20, prefs.selectedUrduTranslationId)
            )
          );

          const newlyFetched = results.flatMap((r) => r.verses || []);
          if (newlyFetched.length > 0) {
            setVerses((prev) => {
              const seen = new Set(prev.map((v) => v.verse_key));
              const merged = [...prev];
              for (const v of newlyFetched) {
                if (!seen.has(v.verse_key)) {
                  seen.add(v.verse_key);
                  merged.push(v);
                }
              }
              return merged;
            });
            setCurrentPage(neededPage);
          }
        }

        // Wait for DOM to paint newly loaded verses before scrolling
        setTimeout(() => {
          const el = document.getElementById(`ayah-${ayahNum}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
          }
          setActiveAyahNumber(ayahNum);

          setTimeout(() => {
            isProgrammaticScrollRef.current = false;
            setJumpingToAyah(null);
          }, 700);
        }, 120);
      } catch (err) {
        console.error("Failed to jump to ayah:", err);
        isProgrammaticScrollRef.current = false;
        setJumpingToAyah(null);
      }
    },
    [chapter.id, chapter.verses_count, totalPages, prefs.selectedUrduTranslationId, setActiveAyahNumber]
  );

  // Handle jump to ayah on initial load or query param change
  useEffect(() => {
    if (targetAyah) {
      const num = Number(targetAyah);
      if (!isNaN(num) && num >= 1) {
        const timer = setTimeout(() => {
          jumpToAyah(num);
        }, 0);
        return () => clearTimeout(timer);
      }
    }
  }, [targetAyah, jumpToAyah]);

  // Wait for Arabic + translation text and audio before starting autoplay
  useEffect(() => {
    if (!shouldAutoplay || autoplayTriggeredRef.current) return;

    const desiredAyah = Number(targetAyah) || 1;
    const readyVerse = verses.find((v) => v.verse_number === desiredAyah);
    const hasTextReady = Boolean(readyVerse && (readyVerse.text_uthmani || readyVerse.text_indopak));

    if (!hasTextReady) {
      setWaitingForAutoplay(true);
      return;
    }

    autoplayTriggeredRef.current = true;
    let isCancelled = false;

    const prepareAndPlay = async () => {
      setWaitingForAutoplay(true);
      try {
        await preloadVerseAudio(chapter.id, desiredAyah);
        if (!isCancelled) {
          void playSurah(chapter.id, desiredAyah, verses);
        }
      } finally {
        if (!isCancelled) {
          setWaitingForAutoplay(false);
        }
      }
    };

    void prepareAndPlay();
    return () => {
      isCancelled = true;
    };
  }, [shouldAutoplay, targetAyah, verses, chapter.id, preloadVerseAudio, playSurah]);

  // Load the next page of verses for continuous reading / infinite scrolling
  const loadMoreVerses = useCallback(async () => {
    if (currentPageRef.current >= totalPagesRef.current || loadingMoreRef.current) return;
    setLoadingMore(true);
    loadingMoreRef.current = true;
    setLoadError(null);
    try {
      const nextPage = currentPageRef.current + 1;
      const res = await fetchVersesByChapter(
        chapter.id,
        nextPage,
        50,
        20,
        prefs.selectedUrduTranslationId
      );
      if (res.verses && res.verses.length > 0) {
        setVerses((prev) => {
          const seen = new Set(prev.map((v) => v.verse_key));
          const merged = [...prev];
          for (const v of res.verses) {
            if (!seen.has(v.verse_key)) {
              seen.add(v.verse_key);
              merged.push(v);
            }
          }
          return merged;
        });
        setCurrentPage(nextPage);
        currentPageRef.current = nextPage;
      }
    } catch (e: any) {
      console.error("Failed to auto-load more verses:", e);
      setLoadError(
        isUrdu
          ? "مزید آیات لوڈ کرنے میں خرابی ہوئی۔ دوبارہ کوشش کریں۔"
          : "Failed to load more verses. Tap to retry."
      );
    } finally {
      setLoadingMore(false);
      loadingMoreRef.current = false;
    }
  }, [chapter.id, prefs.selectedUrduTranslationId, isUrdu]);

  // Load all pages up to a needed page target (for jump-to-ayah or audio playback advancement)
  const loadPagesUpTo = useCallback(
    async (targetPage: number) => {
      const startPage = currentPageRef.current;
      if (
        targetPage <= startPage ||
        targetPage > totalPagesRef.current ||
        loadingMoreRef.current
      )
        return;

      setLoadingMore(true);
      loadingMoreRef.current = true;
      setLoadError(null);
      try {
        const pagesToFetch = Array.from(
          { length: targetPage - startPage },
          (_, idx) => startPage + 1 + idx
        );
        const results = await Promise.all(
          pagesToFetch.map((p) =>
            fetchVersesByChapter(
              chapter.id,
              p,
              50,
              20,
              prefs.selectedUrduTranslationId
            )
          )
        );
        const newlyFetched = results.flatMap((r) => r.verses || []);
        if (newlyFetched.length > 0) {
          setVerses((prev) => {
            const seen = new Set(prev.map((v) => v.verse_key));
            const merged = [...prev];
            for (const v of newlyFetched) {
              if (!seen.has(v.verse_key)) {
                seen.add(v.verse_key);
                merged.push(v);
              }
            }
            return merged;
          });
          setCurrentPage(targetPage);
          currentPageRef.current = targetPage;
        }
      } catch (e) {
        console.error("Failed to load pages up to target:", e);
        setLoadError(
          isUrdu
            ? "مزید آیات لوڈ کرنے میں خرابی ہوئی۔ دوبارہ کوشش کریں۔"
            : "Failed to load more verses. Tap to retry."
        );
      } finally {
        setLoadingMore(false);
        loadingMoreRef.current = false;
      }
    },
    [chapter.id, prefs.selectedUrduTranslationId, isUrdu]
  );

  // Listen for user wheel or touch interaction to distinguish intentional manual browsing
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const onUserInteract = () => {
      userManuallyScrolledRef.current = true;
    };

    container.addEventListener("wheel", onUserInteract, { passive: true });
    container.addEventListener("touchmove", onUserInteract, { passive: true });
    return () => {
      container.removeEventListener("wheel", onUserInteract);
      container.removeEventListener("touchmove", onUserInteract);
    };
  }, []);

  // Reset scroll detachment when playback stops (debounced slightly to bridge Arabic -> translation transition) or chapter switches
  useEffect(() => {
    if (!isActivePlayback && !isTranslationLoading) {
      const timer = setTimeout(() => {
        setIsDetachedFromRecitation(false);
        setIsRecitingVerseOffscreen(false);
        userManuallyScrolledRef.current = false;
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [isActivePlayback, isTranslationLoading]);

  useEffect(() => {
    setIsDetachedFromRecitation(false);
    setIsRecitingVerseOffscreen(false);
    userManuallyScrolledRef.current = false;
  }, [chapter.id]);

  // Track scroll container for Scroll-to-Top visibility, user-scroll activation, and bottom auto-load
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      if (!isProgrammaticScrollRef.current) {
        hasUserScrolledRef.current = true;

        // If user manually scrolls during active recitation/translation, check if active section left viewport
        if (userManuallyScrolledRef.current && isActivePlayback && currentChapterId === chapter.id && currentVerseKey) {
          const playingNum = Number(currentVerseKey.split(":")[1]);
          const targetId = isPlayingTranslation ? `ayah-${playingNum}-translation` : `ayah-${playingNum}-arabic`;
          const sectionEl = document.getElementById(targetId);
          const recitingEl =
            sectionEl && sectionEl.getBoundingClientRect().height > 0
              ? sectionEl
              : document.getElementById(`ayah-${playingNum}`);
          if (recitingEl) {
            const rect = recitingEl.getBoundingClientRect();
            const contRect = container.getBoundingClientRect();
            const isOff = rect.bottom < contRect.top + 30 || rect.top > contRect.bottom - 60;
            setIsRecitingVerseOffscreen(isOff);
            if (isOff) {
              setIsDetachedFromRecitation(true);
            } else {
              setIsDetachedFromRecitation(false);
            }
          }
        }
      }
      setShowScrollTop(container.scrollTop > 400);

      // Aggressively pre-load next page long before the user reaches the bottom (3000px headroom ~ 25 ayahs)
      const distanceToBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      if (
        distanceToBottom < 3000 &&
        !loadingMoreRef.current &&
        currentPageRef.current < totalPagesRef.current
      ) {
        loadMoreVerses();
      }
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [loadMoreVerses, isActivePlayback, isPlayingTranslation, currentChapterId, chapter.id, currentVerseKey]);

  // Infinite Scroll IntersectionObserver on sentinel: loads next batch thousands of pixels in advance
  useEffect(() => {
    const sentinel = infiniteSentinelRef.current;
    const container = scrollContainerRef.current;
    if (!sentinel || !container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry &&
          entry.isIntersecting &&
          !loadingMoreRef.current &&
          currentPageRef.current < totalPagesRef.current
        ) {
          loadMoreVerses();
        }
      },
      {
        root: container,
        rootMargin: "3000px 0px 3000px 0px", // Generous 3000px margin ensures verses load far before user reaches them
        threshold: 0.01,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMoreVerses, verses.length]);

  // Proactively pre-fetch page 2 in background immediately upon opening Surah
  useEffect(() => {
    if (currentPage === 1 && totalPages > 1 && !loadingMoreRef.current) {
      const timer = setTimeout(() => {
        loadMoreVerses();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [chapter.id, totalPages, loadMoreVerses, currentPage]);

  // Track visible Ayah in status bar and trigger eager load if reading advances near end of batch
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || verses.length === 0) return;

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const visibleAyahs = new Set<number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const num = Number((entry.target as HTMLElement).dataset.ayahNumber);
          if (!isNaN(num)) {
            if (entry.isIntersecting) {
              visibleAyahs.add(num);
            } else {
              visibleAyahs.delete(num);
            }
          }
        }

        if (!hasUserScrolledRef.current || isProgrammaticScrollRef.current) return;
        if (visibleAyahs.size === 0) return;

        const topVisibleAyah = Math.min(...Array.from(visibleAyahs));
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          setActiveAyahNumber(topVisibleAyah);
        }, 400);

        // Preload next page when reading passes midpoint / 25 ayahs from end of currently loaded verses
        if (
          topVisibleAyah >= versesRef.current.length - 25 &&
          currentPageRef.current < totalPagesRef.current &&
          !loadingMoreRef.current
        ) {
          loadMoreVerses();
        }
      },
      {
        root: container,
        rootMargin: "-15% 0px -65% 0px",
        threshold: 0.05,
      }
    );

    const elements = container.querySelectorAll("[data-ayah-number]");
    elements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [verses, setActiveAyahNumber, loadMoreVerses]);

  // Proactively auto-fetch more verses and expand queue while audio recitation/translation is happening
  useEffect(() => {
    if (!isActivePlayback || currentChapterId !== chapter.id || !currentVerseKey) return;
    const parts = currentVerseKey.split(":");
    const ayahNum = Number(parts[1]) || 1;

    // A. Proactively buffer ahead when recitation is within 15 ayahs of the loaded boundary
    if (
      ayahNum >= verses.length - 15 &&
      currentPageRef.current < totalPagesRef.current &&
      !loadingMoreRef.current
    ) {
      loadMoreVerses();
      return;
    }

    // B. Recitation has advanced or jumped to an ayah beyond currently loaded verses
    if (
      ayahNum > verses.length &&
      currentPageRef.current < totalPagesRef.current &&
      !loadingMoreRef.current
    ) {
      const neededPage = Math.min(totalPagesRef.current, Math.ceil(ayahNum / 50));
      if (neededPage > currentPageRef.current) {
        loadPagesUpTo(neededPage);
      }
    }
  }, [
    currentVerseKey,
    currentChapterId,
    chapter.id,
    verses.length,
    isActivePlayback,
    loadMoreVerses,
    loadPagesUpTo,
  ]);

  // Resolve the currently active verse section (Arabic during recitation, Translation during translation audio)
  const getActivePlaybackTarget = useCallback((ayahNum: number, focusTranslation: boolean) => {
    const sectionId = focusTranslation
      ? `ayah-${ayahNum}-translation`
      : `ayah-${ayahNum}-arabic`;
    const sectionEl = document.getElementById(sectionId);
    if (sectionEl && sectionEl.getBoundingClientRect().height > 0) {
      return sectionEl;
    }
    return document.getElementById(`ayah-${ayahNum}`);
  }, []);

  // Scroll target section to the vertical center of the viewport; for oversized sections, align start near top
  const scrollTargetIntoReadingZone = useCallback(
    (targetEl: HTMLElement, container: HTMLElement, forceScroll = false) => {
      const rect = targetEl.getBoundingClientRect();
      const contRect = container.getBoundingClientRect();
      const availableHeight = contRect.height - 80;
      const isOversized = rect.height > availableHeight;

      if (isOversized) {
        const isStartVisible =
          rect.top >= contRect.top + 20 && rect.top <= contRect.top + 100;
        if (forceScroll || !isStartVisible) {
          isProgrammaticScrollRef.current = true;
          const targetTop = container.scrollTop + (rect.top - contRect.top) - 48;
          container.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
          setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 700);
        }
        return;
      }

      const targetCenter = rect.top + rect.height / 2;
      const containerCenter = contRect.top + contRect.height / 2;
      const isCentered = Math.abs(targetCenter - containerCenter) <= 24;

      if (forceScroll || !isCentered) {
        isProgrammaticScrollRef.current = true;
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, 700);
      }
    },
    []
  );

  // Smoothly focus the active playback section (Arabic or translation) back into view and re-attach auto-scroll
  const handleRecenterRecitation = useCallback(() => {
    if (!currentVerseKey) return;
    const parts = currentVerseKey.split(":");
    const ayahNum = Number(parts[1]) || 1;
    const el = getActivePlaybackTarget(ayahNum, isPlayingTranslation);
    const container = scrollContainerRef.current;
    if (el && container) {
      scrollTargetIntoReadingZone(el, container, true);
      setIsDetachedFromRecitation(false);
      setIsRecitingVerseOffscreen(false);
      userManuallyScrolledRef.current = false;
    }
  }, [currentVerseKey, isPlayingTranslation, getActivePlaybackTarget, scrollTargetIntoReadingZone]);

  // Dynamic viewport focus: focuses Arabic during recitation and translation when translation audio plays
  useEffect(() => {
    if (!isActivePlayback || currentChapterId !== chapter.id || !currentVerseKey) {
      setIsRecitingVerseOffscreen(false);
      return;
    }

    // While pre-verse Bismillah is being recited, keep viewport steady until the actual verse begins
    if (isPlayingBismillah) {
      return;
    }

    const parts = currentVerseKey.split(":");
    const ayahNum = Number(parts[1]) || 1;

    // If user has intentionally scrolled away to browse, do not pull viewport back
    if (isDetachedFromRecitation) {
      const el = getActivePlaybackTarget(ayahNum, isPlayingTranslation);
      if (el && scrollContainerRef.current) {
        const rect = el.getBoundingClientRect();
        const contRect = scrollContainerRef.current.getBoundingClientRect();
        setIsRecitingVerseOffscreen(rect.bottom < contRect.top + 30 || rect.top > contRect.bottom - 60);
      }
      return;
    }

    if (!prefs.autoScroll) return;

    const timer = setTimeout(() => {
      const el = getActivePlaybackTarget(ayahNum, isPlayingTranslation);
      const container = scrollContainerRef.current;
      if (el && container) {
        scrollTargetIntoReadingZone(el, container, false);
        setIsRecitingVerseOffscreen(false);
      }
    }, 120);

    return () => clearTimeout(timer);
  }, [
    currentVerseKey,
    currentChapterId,
    chapter.id,
    isActivePlayback,
    isPlayingTranslation,
    isPlayingBismillah,
    prefs.autoScroll,
    isDetachedFromRecitation,
    verses.length,
    getActivePlaybackTarget,
    scrollTargetIntoReadingZone,
  ]);

  // Keep activeAyahNumber synchronized whenever audio recitation/translation advances to a new verse
  useEffect(() => {
    if (!isActivePlayback || currentChapterId !== chapter.id || !currentVerseKey) return;
    const parts = currentVerseKey.split(":");
    const ayahNum = Number(parts[1]);
    if (!isNaN(ayahNum) && ayahNum > 0) {
      setActiveAyahNumber(ayahNum);
    }
  }, [isActivePlayback, currentChapterId, chapter.id, currentVerseKey, setActiveAyahNumber]);

  // Compute effective active ayah taking into account live audio recitation/translation and selected card
  const effectiveActiveAyah = useMemo(() => {
    if (isActivePlayback && currentChapterId === chapter.id && currentVerseKey) {
      const playingNum = Number(currentVerseKey.split(":")[1]);
      if (!isNaN(playingNum) && playingNum > 0) return playingNum;
    }
    if (selectedAyahKey && selectedAyahKey.startsWith(`${chapter.id}:`)) {
      const selectedNum = Number(selectedAyahKey.split(":")[1]);
      if (!isNaN(selectedNum) && selectedNum > 0) return selectedNum;
    }
    return activeAyahNumber || 1;
  }, [isActivePlayback, currentChapterId, chapter.id, currentVerseKey, selectedAyahKey, activeAyahNumber]);

  // Explicitly opens dedicated Tafseer modal WITHOUT touching the right inspector pane!
  const handleOpenTafsir = (verseKey: string, arabicText: string) => {
    setTafsirAyahKey(verseKey);
    setTafsirArabicText(arabicText);
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Surah 1 (Al-Fatihah) and Surah 9 (At-Tawbah) bismillah rules
  const showBismillah = chapter.id !== 1 && chapter.id !== 9;
  const isCompact = readingMode === "compact";
  const showSameSurahResume =
    !targetAyah &&
    !dismissResumeBanner &&
    lastRead &&
    lastRead.chapterId === chapter.id &&
    lastRead.verseNumber > 1 &&
    jumpingToAyah === null;

  return (
    <div className="flex-1 flex flex-col w-full h-full min-h-0 relative">
      {/* Sticky Workspace Toolbar — CSS-isolated Mobile & Desktop bars (zero hydration mismatch) */}
      <MobileReaderBar
        chapterId={chapter.id}
        chapterName={chapter.name_simple}
        chapterArabic={chapter.name_arabic}
        totalAyahs={chapter.verses_count}
        verses={verses}
        onJumpToAyah={jumpToAyah}
      />
      <DesktopToolbar
        chapterId={chapter.id}
        chapterName={chapter.name_simple}
        chapterArabic={chapter.name_arabic}
        totalAyahs={chapter.verses_count}
        verses={verses}
        onJumpToAyah={jumpToAyah}
      />

      {/* Reading Canvas Container */}
      <div
        ref={scrollContainerRef}
        className={`flex-1 min-h-0 overflow-y-auto w-full mx-auto pb-6 md:pb-24 overscroll-contain ${
          isCompact ? "max-w-4xl px-2.5 sm:px-4 py-2 space-y-2 sm:pr-12" : "max-w-5xl px-3 sm:px-6 py-3 sm:py-4 space-y-3 sm:pr-12"
        }`}
      >
        {/* Jumping to Ayah Loading Banner */}
        {jumpingToAyah !== null && (
          <div className="sticky top-2 z-20 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--primary)] text-white text-xs font-semibold shadow-lg">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>
                {isUrdu ? `آیت ${jumpingToAyah} پر جا رہے ہیں...` : `Jumping to Ayah ${jumpingToAyah}...`}
              </span>
            </div>
          </div>
        )}

        {/* Same-Surah Resume Banner */}
        {showSameSurahResume && lastRead && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[var(--primary)]/10 border border-[var(--primary)]/30 text-xs shadow-xs">
            <div className="flex items-center gap-2 text-[var(--primary)] font-medium">
              <History className="h-4 w-4 text-[var(--primary)] shrink-0" />
              <span>
                {isUrdu
                  ? `آپ نے آخری بار آیت ${lastRead.verseNumber} پر تلاوت روکی تھی`
                  : `You last stopped at Ayah ${lastRead.verseNumber}`}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDismissResumeBanner(true);
                  jumpToAyah(lastRead.verseNumber);
                }}
                className="px-3 py-1 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary)]/80 text-white font-semibold transition-colors cursor-pointer"
              >
                {isUrdu ? "وہیں سے جاری رکھیں" : "Resume"}
              </button>
              <button
                type="button"
                onClick={() => setDismissResumeBanner(true)}
                aria-label="Dismiss resume banner"
                className="p-1 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
        {/* Compact Chapter Banner */}
        <div
          className={`relative overflow-hidden bg-[var(--surface-raised)] border border-[var(--card-border)] text-center shadow-md ${
            isCompact ? "rounded-xl p-3 sm:p-4" : "rounded-2xl p-5"
          }`}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-[var(--primary)]/5 via-transparent to-transparent pointer-events-none" />

          {/* Surah Title Calligraphy & Translations */}
          <div className="flex flex-col items-center justify-center space-y-0.5">
            <h1
              className={`font-arabic text-[var(--foreground)] py-0.5 ${
                isCompact ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"
              }`}
              dir="rtl"
            >
              سُورَةُ {chapter.name_arabic}
            </h1>

            {/* Subtitle / Meaning: Urdu-only when Urdu is selected, else English */}
            {isUrdu ? (
              <h2 className="text-xs sm:text-sm font-urdu font-semibold text-[var(--foreground)]" dir="rtl">
                سورت {chapter.name_arabic} {chapter.translated_name_urdu?.name ? `• ${chapter.translated_name_urdu.name}` : ""}
              </h2>
            ) : (
              <h2 className="text-xs sm:text-sm font-semibold tracking-tight text-[var(--foreground)]">
                Surah {chapter.name_simple} &bull;{" "}
                <span className="text-[var(--primary)] font-medium">{chapter.translated_name.name}</span>
              </h2>
            )}

            {/* Metadata Badges: Urdu-only when Urdu is selected, else English */}
            {isUrdu ? (
              <div className="flex items-center gap-2 text-[11px] font-urdu text-[var(--muted-foreground)] pt-0.5" dir="rtl">
                <span className="px-2 py-0.2 rounded-md bg-[var(--surface-card)] border border-[var(--border-subtle)] font-medium">
                  {chapter.revelation_place === "makkah" ? "مکیہ" : "مدنیہ"}
                </span>
                <span>&bull;</span>
                <span>{chapter.verses_count} آیات</span>
                <span>&bull;</span>
                <span>پارہ {chapter.pages?.[0] ? Math.ceil(chapter.pages[0] / 20) : 1}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-[var(--muted-foreground)] pt-0.5">
                <span className="capitalize px-2 py-0.2 rounded-md bg-[var(--surface-card)] border border-[var(--border-subtle)] font-medium">
                  {chapter.revelation_place}
                </span>
                <span>&bull;</span>
                <span>{chapter.verses_count} Ayahs</span>
                <span>&bull;</span>
                <span>Juz {chapter.pages?.[0] ? Math.ceil(chapter.pages[0] / 20) : 1}</span>
              </div>
            )}
          </div>

          {/* Bismillah Decoration */}
          {showBismillah && (
            <div
              className={`mt-3 pt-2.5 border-t border-[var(--border-subtle)] transition-all duration-200 ${
                isPlayingBismillah
                  ? "bg-[var(--primary)]/5 rounded-xl py-3 px-2 border border-[var(--primary)]/20 shadow-xs"
                  : ""
              }`}
            >
              <div
                className={`font-arabic text-[var(--primary)] font-bold leading-relaxed transition-transform duration-200 ${
                  isCompact ? "text-xl sm:text-2xl" : "text-2xl"
                } ${isPlayingBismillah ? "scale-105" : ""}`}
                dir="rtl"
              >
                بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
              </div>

              {/* Bismillah Live Playback Badge */}
              {isPlayingBismillah && (
                <div className="flex items-center justify-center gap-1.5 mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium animate-in fade-in">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>
                    {isUrdu
                      ? "تلاوت شروع کرنے سے پہلے تسمیہ (بسم اللہ) پڑھی جا رہی ہے..."
                      : "Reciting Bismillah before verse begins..."}
                  </span>
                </div>
              )}

              {isUrdu ? (
                <p className="text-[12px] font-urdu text-[var(--urdu-color)] mt-0.5" dir="rtl">
                  شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے
                </p>
              ) : (
                <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">
                  In the Name of Allah—the Most Compassionate, Most Merciful
                </p>
              )}
            </div>
          )}
        </div>

        {/* Verses Stream */}
        <div className={`space-y-2 ${isCompact ? "space-y-1.5" : "space-y-3"}`}>
          {verses.map((verse) => (
            <VerseItem
              key={verse.verse_key}
              verse={verse}
              chapterName={chapter.name_simple}
              chapterArabic={chapter.name_arabic}
              allVersesInSurah={verses}
              onOpenTafsir={handleOpenTafsir}
              readingMode={readingMode}
            />
          ))}
        </div>

        {/* Infinite Scroll Sentinel for Auto-Loading while Reading */}
        {currentPage < totalPages && (
          <div ref={infiniteSentinelRef} className="h-6 w-full pointer-events-none" aria-hidden="true" />
        )}

        {/* Retry Button in case of network drop */}
        {loadError && !loadingMore && currentPage < totalPages && (
          <div className="py-4 text-center">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-600 dark:text-red-400">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={loadMoreVerses}
                className="px-2.5 py-1 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary)]/80 text-white font-semibold cursor-pointer shadow-xs transition-colors"
              >
                {isUrdu ? "دوبارہ کوشش کریں" : "Retry"}
              </button>
            </div>
          </div>
        )}

        {/* Surah Completion Indicator + Next / Previous Surah Navigation */}
        {currentPage >= totalPages && verses.length >= chapter.verses_count && (
          <div className="py-6 text-center my-4 border-t border-[var(--border-subtle)]/60 space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--surface-raised)] border border-[var(--card-border)] text-xs text-[var(--muted-foreground)] shadow-xs">
              <span className="font-arabic text-emerald-600 dark:text-emerald-400 text-sm">۞</span>
              <span className="font-medium text-[var(--foreground)]">
                {isUrdu
                  ? `سورت ${chapter.name_arabic} کی تمام ${chapter.verses_count} آیات مکمل ہوئیں`
                  : `All ${chapter.verses_count} Ayahs of Surah ${chapter.name_simple} Loaded`}
              </span>
              <span className="font-arabic text-emerald-600 dark:text-emerald-400 text-sm">۞</span>
            </div>

            <div className="flex items-center justify-center gap-3 px-2">
              {chapter.id > 1 && (
                <Link
                  href={`/surah/${chapter.id - 1}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--hover-bg)] border border-[var(--card-border)] text-xs font-semibold text-[var(--foreground)] transition-all active:scale-95"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{isUrdu ? "پچھلی سورت" : "Previous Surah"}</span>
                </Link>
              )}
              {chapter.id < 114 && (
                <Link
                  href={`/surah/${chapter.id + 1}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-all active:scale-95"
                >
                  <span>{isUrdu ? "اگلی سورت" : "Next Surah"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Waiting Pill while Arabic, Translation & Audio finish preparing for autoplay */}
      {waitingForAutoplay && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--surface-raised)]/95 border border-emerald-500/40 text-[var(--foreground)] text-xs font-semibold shadow-lg backdrop-blur-md">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
          <span>
            {isUrdu
              ? "آیات، ترجمہ اور تلاوت لوڈ ہو رہی ہے..."
              : "Preparing Arabic, translation & audio..."}
          </span>
        </div>
      )}

      {/* Floating Gentle Re-center Pill when user scrolled away during recitation or translation */}
      {isActivePlayback && isDetachedFromRecitation && currentVerseKey && isRecitingVerseOffscreen && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 animate-in fade-in slide-in-from-bottom-3 duration-200 ${
            isMobile ? "" : "bottom-20"
          }`}
          style={
            isMobile
              ? { bottom: `calc(${mobileBottomOffsetPx + 14}px + var(--safe-bottom, 0px))` }
              : undefined
          }
        >
          <button
            type="button"
            onClick={handleRecenterRecitation}
            aria-label={isUrdu ? "تلاوت کی آیت پر واپس جائیں" : "Return to reciting ayah"}
            className="group flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--surface-raised)]/95 hover:bg-[var(--surface-raised)] text-[var(--foreground)] border border-emerald-500/40 shadow-xl backdrop-blur-md text-xs font-semibold transition-all duration-150 cursor-pointer hover:scale-105 active:scale-95 hover:border-emerald-500"
          >
            {/* Glowing audio indicator */}
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>

            <span>
              {isPlayingTranslation
                ? isUrdu
                  ? `آیت ${currentVerseKey.split(":")[1]} کا ترجمہ چل رہا ہے • فوکس کریں`
                  : `Playing Ayah ${currentVerseKey.split(":")[1]} translation • Tap to center`
                : isUrdu
                  ? `آیت ${currentVerseKey.split(":")[1]} تلاوت ہو رہی ہے • فوکس کریں`
                  : `Reciting Ayah ${currentVerseKey.split(":")[1]} • Tap to center`}
            </span>

            <Compass className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 group-hover:rotate-45 transition-transform" />
          </button>
        </div>
      )}

      {/* Scroll to Top Floating Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          style={
            isMobile
              ? { bottom: `calc(${mobileBottomOffsetPx + 16}px + var(--safe-bottom, 0px))` }
              : undefined
          }
          className={`fixed right-4 sm:right-6 z-30 p-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary)]/80 text-white shadow-lg transition-all cursor-pointer ${
            isMobile
              ? ""
              : isActivePlayback || Boolean(currentVerseKey)
              ? "bottom-22"
              : "bottom-12"
          }`}
          title={isUrdu ? "اوپر جائیں" : "Scroll to Top"}
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      {/* Verse Milestone Scroll Navigator alongside the scrollbar */}
      {chapter.verses_count > 1 && (
        <VerseScrollNavigator
          chapterId={chapter.id}
          totalVerses={chapter.verses_count}
          currentVerse={effectiveActiveAyah}
          lastReadVerse={lastRead?.chapterId === chapter.id ? lastRead.verseNumber : null}
          onSelectVerse={(ayahNum) => jumpToAyah(ayahNum)}
          isUrdu={isUrdu}
        />
      )}

      {/* Reserve exact height for fixed mobile bottom bars so the scroll viewport & scrollbar stop above them */}
      <div
        className="md:hidden flex-none transition-all duration-200"
        style={{
          height:
            mobileBottomOffsetPx > 0
              ? `calc(${mobileBottomOffsetPx}px + var(--safe-bottom, 0px))`
              : "var(--safe-bottom, 0px)",
        }}
        aria-hidden="true"
      />

      {/* Mobile Floating/Docked Active Ayah Action Bar */}
      <MobileAyahActionDock
        verses={verses}
        chapterId={chapter.id}
        chapterName={chapter.name_simple}
        chapterArabic={chapter.name_arabic}
        onOpenTafsir={handleOpenTafsir}
      />

      {/* Dedicated Spacious Tafseer Modal Dialog */}
      {tafsirAyahKey && (
        <TafsirModal
          isOpen={!!tafsirAyahKey}
          onClose={() => setTafsirAyahKey(null)}
          verseKey={tafsirAyahKey}
          arabicText={tafsirArabicText}
        />
      )}
    </div>
  );
}
