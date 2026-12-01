"use client";

import React, { useState, useCallback } from "react";
import { Modal } from "@/components/common/Modal";
import { useLanguage } from "@/context/LanguageContext";
import { APP_CONFIG } from "@/config/version";
import {
  submitSupportTicket,
  detectAppPlatform,
  SupportCategory,
} from "@/services/supportService";
import { trackEvent } from "@/lib/analytics";
import {
  LifeBuoy,
  Bug,
  Sparkles,
  BookOpen,
  Volume2,
  MessageSquare,
  Send,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES: Array<{
  id: SupportCategory;
  labelEn: string;
  labelUr: string;
  icon: React.ElementType;
}> = [
  { id: "bug", labelEn: "Bug Report", labelUr: "بگ رپورٹ", icon: Bug },
  { id: "feature", labelEn: "Feature Idea", labelUr: "نئی تجویز", icon: Sparkles },
  { id: "content", labelEn: "Text / Translation", labelUr: "متن / ترجمہ", icon: BookOpen },
  { id: "audio", labelEn: "Audio / Recitation", labelUr: "تلاوت / آڈیو", icon: Volume2 },
  { id: "general", labelEn: "General", labelUr: "عمومی رائے", icon: MessageSquare },
];

export function SupportModal({ isOpen, onClose }: SupportModalProps) {
  const { isUrdu } = useLanguage();

  const [category, setCategory] = useState<SupportCategory>("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const platform = typeof window !== "undefined" ? detectAppPlatform() : "web";

  const resetForm = useCallback(() => {
    setSubject("");
    setMessage("");
    setReplyEmail("");
    setErrorMsg(null);
    setSubmitted(false);
  }, []);

  const handleClose = useCallback(() => {
    if (submitted) {
      resetForm();
    }
    onClose();
  }, [submitted, resetForm, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const result = await submitSupportTicket({
      category,
      subject,
      message,
      replyEmail,
      language: isUrdu ? "ur" : "en",
    });

    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }

    trackEvent("support_ticket_submitted", { category });
    setSubmitted(true);
  };

  const handleCopyFallback = async () => {
    const text = [
      `App: ${APP_CONFIG.name} v${APP_CONFIG.version} (${platform})`,
      `Category: ${category}`,
      `Subject: ${subject}`,
      replyEmail ? `Reply-To: ${replyEmail}` : null,
      "",
      message,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const githubIssueUrl = `${APP_CONFIG.githubUrl}/issues/new?title=${encodeURIComponent(
    subject ? `[${category}] ${subject}` : ""
  )}&body=${encodeURIComponent(
    `${message}\n\n---\nApp Version: v${APP_CONFIG.version}\nPlatform: ${platform}`
  )}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      maxWidth="lg"
      draggable={true}
      title={
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <LifeBuoy className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-sm sm:text-base text-[var(--foreground)]">
              {isUrdu ? "سپورٹ اور تاثرات" : "Support & Feedback"}
            </span>
            <span className="block text-[10px] text-[var(--muted-foreground)] -mt-0.5 font-normal">
              {isUrdu
                ? "بگ رپورٹ کریں، تجویز دیں یا پیغام بھیجیں"
                : "Report an issue, suggest a feature, or send a message"}
            </span>
          </div>
        </div>
      }
    >
      {submitted ? (
        <div className="py-6 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {isUrdu ? "آپ کا پیغام موصول ہو گیا ہے!" : "Thank you — message received!"}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] max-w-sm mx-auto">
              {isUrdu
                ? "آپ کے قیمتی تاثرات کا شکریہ۔ ان شاء اللہ جلد اس کا جائزہ لیا جائے گا۔"
                : "JazakAllahu Khayran for helping improve Noor Al-Quran. Your feedback has been logged."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--foreground)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              {isUrdu ? "ایک اور پیغام بھیجیں" : "Send Another"}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
            >
              {isUrdu ? "بند کریں" : "Done"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Category Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--foreground)]">
              {isUrdu ? "زمرہ منتخب کریں" : "Category"}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "bg-[var(--surface-card)] text-[var(--muted-foreground)] border-[var(--border-subtle)] hover:text-[var(--foreground)] hover:border-emerald-500/40"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{isUrdu ? cat.labelUr : cat.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subject */}
          <div className="space-y-1.5">
            <label
              htmlFor="support-subject"
              className="block text-xs font-medium text-[var(--foreground)]"
            >
              {isUrdu ? "موضوع" : "Subject"}
            </label>
            <input
              id="support-subject"
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={
                isUrdu
                  ? "مختصر عنوان لکھیں..."
                  : "Brief summary of your feedback or issue..."
              }
              className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-[var(--background)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {/* Message */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="support-message"
                className="block text-xs font-medium text-[var(--foreground)]"
              >
                {isUrdu ? "تفصیل" : "Message"}
              </label>
              <span className="text-[11px] text-[var(--muted-foreground)]">
                {message.trim().length}/10 {isUrdu ? "کم از کم" : "min"}
              </span>
            </div>
            <textarea
              id="support-message"
              required
              minLength={10}
              maxLength={5000}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isUrdu
                  ? "تفصیل سے لکھیں (کم از کم 10 حروف)..."
                  : "Describe what happened, what you expected, or your suggestion (min 10 characters)..."
              }
              className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-[var(--background)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-y"
            />
          </div>

          {/* Optional Reply Email */}
          <div className="space-y-1.5">
            <label
              htmlFor="support-email"
              className="block text-xs font-medium text-[var(--foreground)]"
            >
              {isUrdu ? "ای میل (اختیاری)" : "Reply Email (Optional)"}
            </label>
            <input
              id="support-email"
              type="email"
              value={replyEmail}
              onChange={(e) => setReplyEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-[var(--background)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {/* Diagnostics & Error Fallback */}
          {errorMsg && (
            <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-[var(--foreground)] space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyFallback}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-emerald-500/40 cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copied ? "Copied!" : "Copy Message"}</span>
                </button>
                <a
                  href={githubIssueUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-emerald-500/40"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Open GitHub Issue</span>
                </a>
              </div>
            </div>
          )}

          {/* Footer: Submit */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white transition-colors cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {submitting
                  ? isUrdu
                    ? "بھیجا جا رہا ہے..."
                    : "Sending..."
                  : isUrdu
                  ? "پیغام بھیجیں"
                  : "Send Feedback"}
              </span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
