import { ArabicFontFamily, UrduFontFamily } from "@/types/quran";
import {
  ExtractedVerseTranslations,
  VerseShareContentOptions,
  VerseSharePayload,
  getShareArabicText,
} from "@/utils/verseShareFormatter";

export type ShareAspectRatioId = "story" | "portrait" | "square" | "desktop" | "card";

export interface ShareAspectRatioPreset {
  id: ShareAspectRatioId;
  label: string;
  shortLabel: string;
  ratioLabel: string;
  width: number;
  height: number;
  deviceHint: "mobile" | "desktop" | "universal";
}

export const SHARE_ASPECT_RATIOS: ShareAspectRatioPreset[] = [
  {
    id: "story",
    label: "Mobile Story / Status",
    shortLabel: "Story",
    ratioLabel: "9:16",
    width: 1080,
    height: 1920,
    deviceHint: "mobile",
  },
  {
    id: "portrait",
    label: "Portrait Post",
    shortLabel: "Portrait",
    ratioLabel: "4:5",
    width: 1080,
    height: 1350,
    deviceHint: "mobile",
  },
  {
    id: "square",
    label: "Square Post",
    shortLabel: "Square",
    ratioLabel: "1:1",
    width: 1080,
    height: 1080,
    deviceHint: "universal",
  },
  {
    id: "desktop",
    label: "Desktop / Widescreen",
    shortLabel: "Desktop",
    ratioLabel: "16:9",
    width: 1920,
    height: 1080,
    deviceHint: "desktop",
  },
  {
    id: "card",
    label: "Wide Link Card",
    shortLabel: "Wide",
    ratioLabel: "1.91:1",
    width: 1200,
    height: 630,
    deviceHint: "desktop",
  },
];

export type ShareCardThemeId =
  | "emerald-light"
  | "cream-light"
  | "midnight-dark"
  | "royal-dark";

export interface ShareCardTheme {
  id: ShareCardThemeId;
  label: string;
  mode: "light" | "dark";
  bgTop: string;
  bgBottom: string;
  glowColor: string;
  borderColor: string;
  accentColor: string;
  pillBg: string;
  pillText: string;
  arabicColor: string;
  urduColor: string;
  englishColor: string;
  mutedColor: string;
}

export const SHARE_CARD_THEMES: ShareCardTheme[] = [
  {
    id: "emerald-light",
    label: "Emerald Parchment",
    mode: "light",
    bgTop: "#F8FAF7",
    bgBottom: "#ECF4EE",
    glowColor: "rgba(16, 185, 129, 0.12)",
    borderColor: "rgba(5, 150, 105, 0.22)",
    accentColor: "#059669",
    pillBg: "rgba(5, 150, 105, 0.10)",
    pillText: "#065F46",
    arabicColor: "#0F172A",
    urduColor: "#1E293B",
    englishColor: "#334155",
    mutedColor: "#64748B",
  },
  {
    id: "cream-light",
    label: "Minimalist Cream",
    mode: "light",
    bgTop: "#FFFDF8",
    bgBottom: "#F6EFE2",
    glowColor: "rgba(217, 119, 6, 0.10)",
    borderColor: "rgba(180, 83, 9, 0.20)",
    accentColor: "#B45309",
    pillBg: "rgba(180, 83, 9, 0.09)",
    pillText: "#78350F",
    arabicColor: "#1C1917",
    urduColor: "#292524",
    englishColor: "#44403C",
    mutedColor: "#78716C",
  },
  {
    id: "midnight-dark",
    label: "Midnight Sanctuary",
    mode: "dark",
    bgTop: "#0B1615",
    bgBottom: "#060D13",
    glowColor: "rgba(16, 185, 129, 0.16)",
    borderColor: "rgba(52, 211, 153, 0.24)",
    accentColor: "#34D399",
    pillBg: "rgba(16, 185, 129, 0.14)",
    pillText: "#6EE7B7",
    arabicColor: "#F8FAFC",
    urduColor: "#E2E8F0",
    englishColor: "#CBD5E1",
    mutedColor: "#94A3B8",
  },
  {
    id: "royal-dark",
    label: "Royal Gold & Slate",
    mode: "dark",
    bgTop: "#111827",
    bgBottom: "#090D16",
    glowColor: "rgba(245, 158, 11, 0.14)",
    borderColor: "rgba(251, 191, 36, 0.26)",
    accentColor: "#FBBF24",
    pillBg: "rgba(245, 158, 11, 0.14)",
    pillText: "#FDE68A",
    arabicColor: "#FEF3C7",
    urduColor: "#F1F5F9",
    englishColor: "#CBD5E1",
    mutedColor: "#94A3B8",
  },
];

export interface GenerateVerseImageParams {
  payload: VerseSharePayload;
  translations: ExtractedVerseTranslations;
  contentOptions: VerseShareContentOptions;
  aspectRatioId: ShareAspectRatioId;
  themeId: ShareCardThemeId;
  arabicFont?: ArabicFontFamily;
  urduFont?: UrduFontFamily;
}

export interface GeneratedVerseImage {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
}

function resolveCssFont(cssVar: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
  return val ? `${val}, ${fallback}` : fallback;
}

function getArabicCanvasFont(font: ArabicFontFamily | undefined, script: "uthmani" | "indopak"): string {
  if (script === "indopak" && (!font || font === "amiri")) {
    return resolveCssFont("--font-noto-nastaliq-urdu", '"Traditional Arabic", serif');
  }
  const map: Record<ArabicFontFamily, [string, string]> = {
    amiri: ["--font-amiri", '"Traditional Arabic", serif'],
    "amiri-quran": ["--font-amiri-quran", '"Amiri", serif'],
    "noto-naskh-arabic": ["--font-noto-naskh-arabic", '"Noto Naskh Arabic", serif'],
    scheherazade: ["--font-scheherazade", '"Scheherazade New", serif'],
    lateef: ["--font-lateef", '"Lateef", serif'],
    "noto-sans-arabic": ["--font-noto-sans-arabic", '"Noto Sans Arabic", sans-serif'],
    cairo: ["--font-cairo", '"Cairo", sans-serif'],
    nastaliq: ["--font-noto-nastaliq-urdu", '"Jameel Noori Nastaleeq", serif'],
  };
  const [cssVar, fallback] = (font && map[font]) || map.amiri;
  return resolveCssFont(cssVar, fallback);
}

function getUrduCanvasFont(font?: UrduFontFamily): string {
  const map: Record<UrduFontFamily, [string, string]> = {
    nastaliq: ["--font-noto-nastaliq-urdu", '"Jameel Noori Nastaleeq", serif'],
    "noto-sans-arabic": ["--font-noto-sans-arabic", '"Noto Sans Arabic", sans-serif'],
    scheherazade: ["--font-scheherazade", '"Scheherazade New", serif'],
    amiri: ["--font-amiri", '"Traditional Arabic", serif'],
  };
  const [cssVar, fallback] = (font && map[font]) || map.nastaliq;
  return resolveCssFont(cssVar, fallback);
}

function getEnglishCanvasFont(): string {
  return resolveCssFont("--font-inter", 'system-ui, -apple-system, "Segoe UI", sans-serif');
}

async function ensureCanvasFontsLoaded(
  arabicFont: string,
  urduFont: string,
  englishFont: string
): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await document.fonts.ready;
    await Promise.allSettled([
      document.fonts.load(`48px ${arabicFont}`, "بِسْمِ ٱللَّهِ"),
      document.fonts.load(`32px ${urduFont}`, "اللہ کے نام سے"),
      document.fonts.load(`600 24px ${englishFont}`, "Surah Noor-ul-Quran"),
    ]);
  } catch {
    // Ignore font loader timing errors and proceed with available glyphs
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
  direction: "rtl" | "ltr"
): string[] {
  if (!text.trim()) return [];
  ctx.save();
  ctx.font = font;
  ctx.direction = direction;

  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  ctx.restore();
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Renders a high-resolution PNG card of the selected verse & translations
 * using HTML5 Canvas 2D with automatic typography scaling for any aspect ratio.
 */
export async function generateVerseImage(
  params: GenerateVerseImageParams
): Promise<GeneratedVerseImage> {
  const preset =
    SHARE_ASPECT_RATIOS.find((p) => p.id === params.aspectRatioId) || SHARE_ASPECT_RATIOS[2];
  const theme =
    SHARE_CARD_THEMES.find((t) => t.id === params.themeId) || SHARE_CARD_THEMES[0];

  const arabicFontFamily = getArabicCanvasFont(
    params.arabicFont,
    params.contentOptions.arabicScript
  );
  const urduFontFamily = getUrduCanvasFont(params.urduFont);
  const englishFontFamily = getEnglishCanvasFont();

  await ensureCanvasFontsLoaded(arabicFontFamily, urduFontFamily, englishFontFamily);

  const width = preset.width;
  let height = preset.height;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  // Layout metrics based on target width/height
  const baseUnit = Math.min(width, height);
  const frameInset = Math.round(baseUnit * 0.042);
  const frameRadius = Math.round(baseUnit * 0.03);
  const contentPadX = Math.round(width * 0.095);
  const maxTextWidth = width - contentPadX * 2;
  const topPad = frameInset + Math.round(baseUnit * 0.055);
  const bottomPad = frameInset + Math.round(baseUnit * 0.055);

  const arabicText = params.contentOptions.includeArabic
    ? getShareArabicText(params.payload.verse, params.contentOptions.arabicScript)
    : "";
  const urduText =
    params.contentOptions.includeUrdu && params.translations.urduText
      ? params.translations.urduText
      : "";
  const englishText =
    params.contentOptions.includeEnglish && params.translations.englishText
      ? `"${params.translations.englishText}"`
      : "";

  const headerHeight = params.contentOptions.includeReference ? Math.round(baseUnit * 0.075) : 0;
  const footerHeight =
    params.contentOptions.includeWatermark ||
    (params.contentOptions.includeEnglish && !!englishText) ||
    (params.contentOptions.includeUrdu && !!urduText)
      ? Math.round(baseUnit * 0.06)
      : 0;

  const availableBodyHeight =
    height - topPad - bottomPad - headerHeight - footerHeight - Math.round(baseUnit * 0.04);

  // Auto-fit typography scale (never clips or truncates long ayahs)
  const baseScale = baseUnit / 1080;
  const isWideShort = width / height > 1.5;
  const initialArabicSize = Math.round((isWideShort ? 44 : 58) * baseScale);
  const initialUrduSize = Math.round((isWideShort ? 28 : 34) * baseScale);
  const initialEnglishSize = Math.round((isWideShort ? 24 : 30) * baseScale);

  let scale = 1;
  let measured: {
    arabicSize: number;
    urduSize: number;
    englishSize: number;
    arabicLineHeight: number;
    urduLineHeight: number;
    englishLineHeight: number;
    arabicLines: string[];
    urduLines: string[];
    englishLines: string[];
    blockGap: number;
    totalHeight: number;
  } | null = null;

  for (let attempt = 0; attempt < 24; attempt++) {
    const arabicSize = Math.max(18, Math.round(initialArabicSize * scale));
    const urduSize = Math.max(14, Math.round(initialUrduSize * scale));
    const englishSize = Math.max(13, Math.round(initialEnglishSize * scale));

    const compactFactor = scale < 0.65 ? 0.9 : 1;
    const arabicLineHeight = Math.round(arabicSize * 1.82 * compactFactor);
    const urduLineHeight = Math.round(urduSize * 1.92 * compactFactor);
    const englishLineHeight = Math.round(englishSize * 1.48 * compactFactor);
    const blockGap = Math.round(baseUnit * 0.034 * Math.max(0.5, scale));

    const arabicLines = arabicText
      ? wrapTextLines(ctx, arabicText, maxTextWidth, `${arabicSize}px ${arabicFontFamily}`, "rtl")
      : [];
    const urduLines = urduText
      ? wrapTextLines(ctx, urduText, maxTextWidth, `${urduSize}px ${urduFontFamily}`, "rtl")
      : [];
    const englishLines = englishText
      ? wrapTextLines(ctx, englishText, maxTextWidth, `${englishSize}px ${englishFontFamily}`, "ltr")
      : [];

    const blocks: number[] = [];
    if (arabicLines.length) blocks.push(arabicLines.length * arabicLineHeight);
    if (urduLines.length) blocks.push(urduLines.length * urduLineHeight);
    if (englishLines.length) blocks.push(englishLines.length * englishLineHeight);

    const dividerOverhead =
      arabicLines.length > 0 && (urduLines.length > 0 || englishLines.length > 0)
        ? Math.round(blockGap * 1.5)
        : 0;
    const nonDividerGaps =
      arabicLines.length > 0 && urduLines.length > 0 && englishLines.length > 0
        ? Math.round(blockGap * 0.8)
        : arabicLines.length === 0 && urduLines.length > 0 && englishLines.length > 0
        ? Math.round(blockGap * 0.8)
        : 0;

    const totalHeight =
      blocks.reduce((sum, h) => sum + h, 0) + dividerOverhead + nonDividerGaps;

    measured = {
      arabicSize,
      urduSize,
      englishSize,
      arabicLineHeight,
      urduLineHeight,
      englishLineHeight,
      arabicLines,
      urduLines,
      englishLines,
      blockGap,
      totalHeight,
    };

    if (totalHeight <= availableBodyHeight || scale <= 0.3) {
      break;
    }
    scale *= 0.91;
  }

  // Expand canvas height automatically for extra-long ayahs (e.g. 2:282) so no Quranic word ever clips
  if (measured && measured.totalHeight > availableBodyHeight) {
    height =
      measured.totalHeight +
      topPad +
      bottomPad +
      headerHeight +
      footerHeight +
      Math.round(baseUnit * 0.08);
    canvas.height = height;
  }

  // 1. Background gradient & ambient glow
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const glowRadius = Math.max(width, height) * 0.55;
  const glowGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.38,
    0,
    width * 0.5,
    height * 0.38,
    glowRadius
  );
  glowGrad.addColorStop(0, theme.glowColor);
  glowGrad.addColorStop(1, "transparent");
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Outer & inner decorative frame
  ctx.save();
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = Math.max(2, Math.round(baseUnit * 0.0025));
  drawRoundedRect(
    ctx,
    frameInset,
    frameInset,
    width - frameInset * 2,
    height - frameInset * 2,
    frameRadius
  );
  ctx.stroke();

  const innerInset = frameInset + Math.round(baseUnit * 0.012);
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = Math.max(1, Math.round(baseUnit * 0.0014));
  drawRoundedRect(
    ctx,
    innerInset,
    innerInset,
    width - innerInset * 2,
    height - innerInset * 2,
    Math.max(8, frameRadius - 8)
  );
  ctx.stroke();
  ctx.restore();

  // 5. Draw Reference Pill Header
  if (params.contentOptions.includeReference) {
    const pillText = `Surah ${params.payload.chapterName}  •  ${params.payload.verse.verse_key}`;
    const pillFontSize = Math.max(16, Math.round(24 * baseScale));
    ctx.save();
    ctx.font = `600 ${pillFontSize}px ${englishFontFamily}`;
    ctx.direction = "ltr";
    const textWidth = ctx.measureText(pillText).width;
    const pillPadX = Math.round(pillFontSize * 1.15);
    const pillH = Math.round(pillFontSize * 2.0);
    const pillW = textWidth + pillPadX * 2;
    const pillX = (width - pillW) / 2;
    const pillY = topPad;

    ctx.fillStyle = theme.pillBg;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();

    ctx.strokeStyle = theme.borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = theme.pillText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(pillText, width / 2, pillY + pillH / 2 + 1);
    ctx.restore();
  }

  // 6. Vertically center the verse & translation body
  const bodyStartArea = topPad + headerHeight;
  const bodyEndArea = height - bottomPad - footerHeight;
  const bodyCenterY = (bodyStartArea + bodyEndArea) / 2;
  let cursorY = bodyCenterY - (measured?.totalHeight || 0) / 2;

  if (measured) {
    // Arabic block
    if (measured.arabicLines.length > 0) {
      ctx.save();
      ctx.font = `${measured.arabicSize}px ${arabicFontFamily}`;
      ctx.fillStyle = theme.arabicColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "rtl";

      for (const line of measured.arabicLines) {
        ctx.fillText(line, width / 2, cursorY + measured.arabicLineHeight / 2);
        cursorY += measured.arabicLineHeight;
      }
      ctx.restore();
    }

    // Divider if both Arabic and any translation are shown
    if (
      measured.arabicLines.length > 0 &&
      (measured.urduLines.length > 0 || measured.englishLines.length > 0)
    ) {
      cursorY += measured.blockGap * 0.75;
      const divW = Math.min(width * 0.28, 260);
      ctx.save();
      ctx.strokeStyle = theme.accentColor;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = Math.max(2, Math.round(baseUnit * 0.0025));
      ctx.beginPath();
      ctx.moveTo((width - divW) / 2, cursorY);
      ctx.lineTo((width + divW) / 2, cursorY);
      ctx.stroke();
      ctx.restore();
      cursorY += measured.blockGap * 0.75;
    }

    // Urdu block
    if (measured.urduLines.length > 0) {
      ctx.save();
      ctx.font = `${measured.urduSize}px ${urduFontFamily}`;
      ctx.fillStyle = theme.urduColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "rtl";

      for (const line of measured.urduLines) {
        ctx.fillText(line, width / 2, cursorY + measured.urduLineHeight / 2);
        cursorY += measured.urduLineHeight;
      }
      ctx.restore();

      if (measured.englishLines.length > 0) {
        cursorY += measured.blockGap * 0.8;
      }
    }

    // English block
    if (measured.englishLines.length > 0) {
      ctx.save();
      ctx.font = `${measured.englishSize}px ${englishFontFamily}`;
      ctx.fillStyle = theme.englishColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "ltr";

      for (const line of measured.englishLines) {
        ctx.fillText(line, width / 2, cursorY + measured.englishLineHeight / 2);
        cursorY += measured.englishLineHeight;
      }
      ctx.restore();
    }
  }

  // 7. Footer (Translator credit + Watermark)
  if (footerHeight > 0) {
    const footerFontSize = Math.max(13, Math.round(19 * baseScale));
    const footerParts: string[] = [];
    if (params.contentOptions.includeEnglish && englishText) {
      footerParts.push(params.translations.englishTranslator);
    }
    if (params.contentOptions.includeUrdu && urduText) {
      footerParts.push(params.translations.urduTranslator);
    }
    if (params.contentOptions.includeWatermark) {
      footerParts.push("Noor-ul-Quran");
    }

    if (footerParts.length > 0) {
      ctx.save();
      ctx.font = `500 ${footerFontSize}px ${englishFontFamily}`;
      ctx.fillStyle = theme.mutedColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "ltr";
      ctx.fillText(footerParts.join("  •  "), width / 2, height - bottomPad - footerFontSize * 0.5);
      ctx.restore();
    }
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error("Failed to encode verse image"));
    }, "image/png");
  });

  return {
    blob,
    dataUrl: canvas.toDataURL("image/png"),
    width,
    height,
  };
}
