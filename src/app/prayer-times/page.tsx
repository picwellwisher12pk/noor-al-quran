import type { Metadata } from "next";
import { PrayerTimesHub } from "@/components/prayer/PrayerTimesHub";

export const metadata: Metadata = {
  title: "Prayer Timings (اوقاتِ نماز) | Noor Al-Quran",
  description:
    "Accurate Hanafi and Shafi'i prayer times, sunrise, sunset, zawal/makruh windows, and 365-day annual timetable for your city.",
};

export default function PrayerTimesPage() {
  return <PrayerTimesHub />;
}
