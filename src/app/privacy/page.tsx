import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, Database, Cloud, BarChart3, ExternalLink } from "lucide-react";
import { APP_CONFIG } from "@/config/version";

export const metadata: Metadata = {
  title: `Privacy Policy | ${APP_CONFIG.name}`,
  description: `Privacy Policy and Google API Limited Use disclosure for ${APP_CONFIG.name}.`,
};

export default function PrivacyPolicyPage() {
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
            href="/terms"
            className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            Terms of Service
          </Link>
        </div>

        <header className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 sm:p-8 space-y-3 shadow-xs">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Zero Ads • Local-First Privacy</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--foreground)]">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
            {APP_CONFIG.name} ({APP_CONFIG.nameArabic}) is built as a free, ad-free Sadaqah Jariyah application by {APP_CONFIG.author}. Your privacy is fundamental to our design.
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Last updated: December 2026 • App Version {APP_CONFIG.version}
          </p>
        </header>

        <div className="space-y-6">
          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)] flex items-center gap-2">
              <Database className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>1. Local-First Data Storage</span>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              By default, all of your reading progress, bookmarks, personal verse notes, Khatmah plans, learning streaks, and display preferences are stored strictly on your own device (via browser local storage or local application storage). We do not operate a central user database or sell or rent your personal information.
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)] flex items-center gap-2">
              <Cloud className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>2. Optional Google Sign-In &amp; Google Drive AppData Sync</span>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              If you choose to enable Cloud Backup &amp; Sync, {APP_CONFIG.name} uses Google OAuth 2.0 to request the following non-sensitive scopes:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              <li>
                <strong className="text-[var(--foreground)]">profile &amp; email</strong>: Used solely to display your name, email address, and avatar inside the Settings sync panel so you know which Google account is connected.
              </li>
              <li>
                <strong className="text-[var(--foreground)]">https://www.googleapis.com/auth/drive.appdata</strong>: Used solely to read and write your backup file (<code className="px-1.5 py-0.5 rounded bg-[var(--surface-sunken)] text-xs">noor_al_quran_backup.json</code>) inside Google Drive&apos;s hidden, app-specific <code className="px-1.5 py-0.5 rounded bg-[var(--surface-sunken)] text-xs">appDataFolder</code>.
              </li>
            </ul>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              {APP_CONFIG.name} <strong className="text-[var(--foreground)]">cannot</strong> view, access, modify, or delete any other files or folders in your personal Google Drive. All backup communication occurs directly between your device and Google&apos;s official APIs.
            </p>
            <div className="rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] p-4 text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              <strong className="text-[var(--foreground)]">Google API Limited Use Disclosure:</strong>{" "}
              {APP_CONFIG.name}&apos;s use and transfer to any other app of information received from Google APIs will adhere to the{" "}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
              >
                Google API Services User Data Policy
                <ExternalLink className="h-3 w-3" />
              </a>
              , including the Limited Use requirements. We do not use Google user data for advertising, profiling, or third-party data brokering.
            </div>
          </section>

          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)] flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>3. Optional Analytics &amp; External Services</span>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              {APP_CONFIG.name} may collect privacy-preserving, anonymous usage events (such as app launch or feature usage) to help improve stability. You can disable analytics at any time in <strong className="text-[var(--foreground)]">Settings → Updates, Support &amp; Privacy</strong>.
            </p>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              When streaming Quran audio recitations, fetching translations, or calculating prayer times, your device connects to public Islamic data and audio CDNs. If you optionally enter your own AI API key (for example, in the Verse Identifier feature), that key is stored strictly on your local device.
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)] flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>4. Data Deletion &amp; Revoking Access</span>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              You remain in full control of your data at all times:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              <li>Disconnect Google Drive sync at any time inside {APP_CONFIG.name} Settings.</li>
              <li>
                Revoke {APP_CONFIG.name}&apos;s access to your Google Account at any time from your{" "}
                <a
                  href="https://myaccount.google.com/permissions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                >
                  Google Account Permissions
                  <ExternalLink className="h-3 w-3" />
                </a>
                .
              </li>
              <li>Clear local app data via your browser settings or by uninstalling the desktop/mobile app.</li>
            </ul>
          </section>

          <section className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] p-6 space-y-2 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[var(--foreground)]">
              5. Contact &amp; Source Transparency
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
              {APP_CONFIG.name} is developed by {APP_CONFIG.author}. For privacy questions, support, or to review the source code, please visit our{" "}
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
