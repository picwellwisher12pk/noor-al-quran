export type DuaCategory =
  | "morning_evening"
  | "daily_life"
  | "prayer_istighfar"
  | "protection_relief"
  | "quranic_rabbana";

export interface MasnoonDua {
  id: string;
  category: DuaCategory;
  titleEn: string;
  titleUr: string;
  arabic: string;
  transliteration: string;
  translationEn: string;
  translationUr: string;
  reference: string;
  verseKey?: string;
  audioUrl?: string;
  recommendedCount?: number;
  virtueEn?: string;
  virtueUr?: string;
}

export interface TasbeehItem {
  id: string;
  arabic: string;
  transliteration?: string;
  meaningEn: string;
  meaningUr?: string;
  defaultTarget: number;
  isCustom?: boolean;
}

export type TasbeehSoundMode = "chime" | "click" | "off";

export interface TasbeehPersistedState {
  selectedId: string;
  countsById: Record<string, number>;
  lifetimeTotal: number;
  targetOverrides: Record<string, number>;
  targetEnabled: boolean;
  soundMode: TasbeehSoundMode;
  vibrationEnabled: boolean;
  sequenceMode: boolean;
  sequenceStep: 0 | 1 | 2;
  customItems: TasbeehItem[];
}
