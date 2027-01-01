import { fetchChapters, fetchJuzs } from "@/services/quranApi";
import { Chapter, Juz } from "@/types/quran";
import { QuranDirectoryTabs } from "@/components/home/QuranDirectoryTabs";
import { KhatmahWidget } from "@/components/home/KhatmahWidget";
import { HeroSection } from "@/components/home/HeroSection";

export default async function QuranAppPage() {
  let chapters: Chapter[] = [];
  let juzs: Juz[] = [];
  let error: string | null = null;

  try {
    [chapters, juzs] = await Promise.all([fetchChapters(), fetchJuzs()]);
  } catch (e) {
    console.error("Failed to load initial Quran data:", e);
    error = "Unable to connect to Quran.com API. Please check your network connection and reload.";
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-20 space-y-4 sm:space-y-6">
      {/* Desktop & Mobile Hub Hero Banner */}
      <HeroSection />

      {error ? (
        <div className="rounded-2xl bg-red-950/40 border border-red-800/50 p-6 text-center text-red-200">
          <p className="font-semibold mb-1">Live Connection Issue</p>
          <p className="text-sm">{error}</p>
        </div>
      ) : (
        <>
          {/* Khatmah & Daily Goal Tracker */}
          <KhatmahWidget />

          {/* Directory Tabs (Surahs vs Juzs) */}
          <QuranDirectoryTabs chapters={chapters} juzs={juzs} />
        </>
      )}
    </div>
  );
}
