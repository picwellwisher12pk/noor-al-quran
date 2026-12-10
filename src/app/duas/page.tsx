import type { Metadata } from "next";
import { DuasHub } from "@/components/duas/DuasHub";

export const metadata: Metadata = {
  title: "Masnoon Duain (مسنون دعائیں) | Noor Al-Quran",
  description:
    "Authentic Masnoon supplications from the Quran and Sunnah with Arabic text, transliteration, Urdu & English translations, and Tasbeeh integration.",
};

export default function DuasPage() {
  return <DuasHub />;
}
