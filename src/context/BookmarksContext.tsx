"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Bookmark } from "@/types/quran";

export interface LastRead {
  chapterId: number;
  chapterName: string;
  chapterArabic?: string;
  verseNumber: number;
  verseKey: string;
  juzNumber?: number;
  updatedAt: string;
}

interface BookmarksContextType {
  bookmarks: Bookmark[];
  lastRead: LastRead | null;
  addBookmark: (bookmark: Omit<Bookmark, "created_at">) => void;
  removeBookmark: (verseKey: string) => void;
  isBookmarked: (verseKey: string) => boolean;
  setLastReadPosition: (pos: Omit<LastRead, "updatedAt">) => void;
  clearLastRead: () => void;
  clearAllBookmarks: () => void;
}

const BookmarksContext = createContext<BookmarksContextType | undefined>(undefined);

export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [lastRead, setLastRead] = useState<LastRead | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const loadBookmarks = () => {
      try {
        const savedBookmarks = localStorage.getItem("naq_bookmarks");
        if (savedBookmarks) {
          setBookmarks(JSON.parse(savedBookmarks));
        }
        const savedLastRead = localStorage.getItem("naq_last_read");
        if (savedLastRead) {
          setLastRead(JSON.parse(savedLastRead));
        }
      } catch (e) {
        console.error("Failed to load bookmarks from storage:", e);
      }
    };
    loadBookmarks();
    setMounted(true);

    window.addEventListener("naq:cloud-sync-applied", loadBookmarks);
    return () => window.removeEventListener("naq:cloud-sync-applied", loadBookmarks);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("naq_bookmarks", JSON.stringify(bookmarks));
      window.dispatchEvent(new Event("naq:local-data-changed"));
    } catch (e) {
      console.error("Failed to persist bookmarks:", e);
    }
  }, [bookmarks, mounted]);

  useEffect(() => {
    if (!mounted || !lastRead) return;
    try {
      localStorage.setItem("naq_last_read", JSON.stringify(lastRead));
      window.dispatchEvent(new Event("naq:local-data-changed"));
    } catch (e) {
      console.error("Failed to persist last read:", e);
    }
  }, [lastRead, mounted]);

  const addBookmark = (bookmark: Omit<Bookmark, "created_at">) => {
    setBookmarks((prev) => {
      if (prev.some((b) => b.verse_key === bookmark.verse_key)) return prev;
      return [
        {
          ...bookmark,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  const removeBookmark = (verseKey: string) => {
    setBookmarks((prev) => prev.filter((b) => b.verse_key !== verseKey));
  };

  const isBookmarked = (verseKey: string) => {
    return bookmarks.some((b) => b.verse_key === verseKey);
  };

  const setLastReadPosition = useCallback((pos: Omit<LastRead, "updatedAt">) => {
    setLastRead((prev) => {
      if (prev?.verseKey === pos.verseKey) return prev;
      return {
        ...pos,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const clearLastRead = useCallback(() => {
    setLastRead(null);
    try {
      localStorage.removeItem("naq_last_read");
    } catch (e) {
      console.error("Failed to clear last read:", e);
    }
  }, []);

  const clearAllBookmarks = () => {
    setBookmarks([]);
  };

  return (
    <BookmarksContext.Provider
      value={{
        bookmarks,
        lastRead,
        addBookmark,
        removeBookmark,
        isBookmarked,
        setLastReadPosition,
        clearLastRead,
        clearAllBookmarks,
      }}
    >
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  const context = useContext(BookmarksContext);
  if (!context) {
    throw new Error("useBookmarks must be used within a BookmarksProvider");
  }
  return context;
}
