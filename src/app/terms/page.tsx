import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText, BookOpen, AlertCircle, ExternalLink } from "lucide-react";
import { APP_CONFIG } from "@/config/version";

export const metadata: Metadata = {
  title: `Terms of Service | ${APP_CONFIG.name}`,
  description: `Terms of Service for ${APP_CONFIG.name}.`,
};

export default function TermsOfServicePage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to {APP_CONFIG.name}</span>
          </Link>
          <Link
            href="/privacy"
            className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            Privacy Policy
          </Link>
        </div>

        <header className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 sm:p-8 space-y-3 shadow-xs">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
            <FileText className="h-3.5 w-3.5" />
            <span>Terms of Service</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--foreground)]">
            Terms of Service
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
            By using {APP_CONFIG.name} ({APP_CONFIG.nameArabic}), you agree to the following terms.
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Last updated: December 2026 • App Version {APP_CONFIG.version}
          </p>
        </header>

        <div className="space-y-6">
          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)] flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>1. Free &amp; Sadaqah Jariyah Use</span>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              {APP_CONFIG.name} is provided free of charge and without advertisements as a Sadaqah Jariyah by {APP_CONFIG.author}. You are welcome to use the web, desktop, and mobile applications for personal Quran reading, study, and reflection.
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)]">
              2. Content &amp; External Data Sources
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              Quranic Arabic text, translations, tafsirs, audio recitations, and prayer time calculations are sourced from established Islamic data providers and APIs. While we strive for accuracy, translations and tafsirs are human scholarly works and should be verified with qualified scholars for religious rulings.
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)]">
              3. Optional Google Drive Backup
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              If you connect your Google Account for AppData sync, you are responsible for maintaining the security of your Google Account. Backup storage is subject to your Google Drive quota and Google&apos;s Terms of Service. Please review our{" "}
              <Link href="/privacy" className="text-emerald-600 dark:text-emerald-400 hover:underline">
                Privacy Policy
              </Link>{" "}
              for details on how Google user data is handled.
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)] flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>4. Disclaimer of Warranties</span>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              {APP_CONFIG.name} is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind, express or implied. We do not guarantee uninterrupted availability of third-party audio streams, translation APIs, or cloud sync services.
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-2 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)]">
              5. Updates &amp; Contact
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              We may update these Terms from time to time alongside new application releases. For questions or feedback, please visit our{" "}
              <a
                href={APP_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
              >
                GitHub repository
                <ExternalLink className="h-3 w-3" />
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
