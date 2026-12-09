"use client";

import React, { useEffect, useState } from "react";

export default function OAuthCallbackRelayPage() {
  const [status, setStatus] = useState<"redirecting" | "error">("redirecting");
  const [deepLink, setDeepLink] = useState<string>("nooralquran://oauth");
  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    const hash = window.location.hash || "";
    const search = window.location.search || "";
    const params = new URLSearchParams(
      (hash ? hash.slice(1) : "") + (search ? "&" + search.slice(1) : "")
    );
    const err = params.get("error");
    if (err) {
      setStatus("error");
      setErrorMessage(params.get("error_description") || err);
    }
    const target = `nooralquran://oauth${hash || search}`;
    setDeepLink(target);
    const timer = window.setTimeout(() => {
      window.location.href = target;
    }, 120);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[var(--background)] text-[var(--foreground)]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 text-center shadow-lg space-y-4">
        <h1 className="text-lg font-semibold">
          {status === "error"
            ? "Google Sign-In Cancelled or Blocked"
            : "Returning to Noor Al-Quran..."}
        </h1>
        <p className="text-sm text-[var(--foreground)]/75">
          {status === "error"
            ? errorMessage
            : "Your Google Sign-In response is ready. Tap the button below if the app does not open automatically."}
        </p>
        <a
          href={deepLink}
          className="inline-flex items-center justify-center rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
        >
          Return to Noor Al-Quran
        </a>
      </div>
    </main>
  );
}
