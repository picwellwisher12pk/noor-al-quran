import React, { Suspense } from "react";
import type { Metadata } from "next";
import { TasbeehCounter } from "@/components/tasbeeh/TasbeehCounter";

export const metadata: Metadata = {
  title: "Tasbeeh Counter (تسبیح) | Noor Al-Quran",
  description:
    "Mobile-friendly digital Tasbeeh counter with custom dhikr text, adjustable targets, synthesized tone, and haptic vibration feedback.",
};

export default function TasbeehPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--muted-foreground)]">Loading Tasbeeh...</div>}>
      <TasbeehCounter />
    </Suspense>
  );
}
