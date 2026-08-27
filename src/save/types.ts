/**
 * Save data types. Reserved fields for mastery/attempts are included now
 * to avoid schema migrations in Phase 3, but the engines are not yet
 * implemented.
 */

export interface Settings {
  muted: boolean;
  reducedMotion: boolean;
  /** Preferred language code (e.g. "ar", "en"). */
  language: string;
  /** Preferred digit style: "arabic" (Western) or "hindi" (Arabic-Indic). */
  digits: "arabic" | "hindi";
}

export interface LevelProgress {
  /** Whether the level has been unlocked. */
  unlocked: boolean;
  /** Best star rating (0-3). */
  bestStars: number;
  /** Best accuracy percentage (0-100). */
  bestAccuracy: number;
  /** Whether the level has been completed at least once. */
  completed: boolean;
}

export interface WorldProgress {
  worldId: string;
  unlocked: boolean;
  levels: Record<string, LevelProgress>;
}

export interface PlayerStats {
  totalSessions: number;
  totalQuestionsAttempted: number;
  totalCorrectAnswers: number;
  totalPlayTimeMs: number;
  currentStreak: number;
  bestStreak: number;
}

export interface Profile {
  id: string;
  createdAt: number;
  updatedAt: number;
  settings: Settings;
  worldProgress: WorldProgress[];
  stats: PlayerStats;
  /** Reserved for Phase 3: skill mastery data. */
  mastery?: Record<string, unknown>;
  /** Reserved for Phase 3: attempt history summary. */
  attempts?: Record<string, unknown>;
}

export const DEFAULT_SETTINGS: Settings = {
  muted: false,
  reducedMotion: false,
  language: "en",
  digits: "arabic",
};

export function createDefaultProfile(id = "player-1"): Profile {
  const now = Date.now();
  return {
    id,
    createdAt: now,
    updatedAt: now,
    settings: { ...DEFAULT_SETTINGS },
    worldProgress: [],
    stats: {
      totalSessions: 0,
      totalQuestionsAttempted: 0,
      totalCorrectAnswers: 0,
      totalPlayTimeMs: 0,
      currentStreak: 0,
      bestStreak: 0,
    },
  };
}
