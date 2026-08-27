/**
 * Typed analytics event catalog. Each event has a specific payload shape
 * so callers get compile-time safety and the analytics sink knows what
 * to expect.
 *
 * Events are PII-free: no user identity, only an anonymous session id
 * and device class.
 */

export type DeviceClass = "desktop" | "tablet" | "mobile";

export interface BaseEventPayload {
  sessionId: string;
  deviceClass: DeviceClass;
  timestamp: number;
}

// --- Event payload types ---------------------------------------------------

export interface SessionStartedPayload extends BaseEventPayload {}
export interface SessionEndedPayload extends BaseEventPayload {
  durationMs: number;
}
export interface LevelStartedPayload extends BaseEventPayload {
  levelId: string;
}
export interface LevelCompletedPayload extends BaseEventPayload {
  levelId: string;
  accuracy: number;
  correct: number;
  total: number;
  stars?: number;
}
export interface LevelFailedPayload extends BaseEventPayload {
  levelId: string;
  reason: "death" | "timeout";
}
export interface CheckpointReachedPayload extends BaseEventPayload {
  levelId: string;
  checkpointIndex: number;
}
export interface PlayerDeathPayload extends BaseEventPayload {
  levelId?: string;
  cause: "pit" | "monster" | "wrong_answer";
  x: number;
  y: number;
}
export interface QuestionShownPayload extends BaseEventPayload {
  questionId: string;
  operation: string;
  difficulty: number;
  levelId?: string;
}
export interface QuestionResultPayload extends BaseEventPayload {
  questionId: string;
  correct: boolean;
  selectedAnswer: number;
  correctAnswer: number;
  responseTimeMs: number;
}
export interface EnemyEncounteredPayload extends BaseEventPayload {
  enemyType: string;
  levelId?: string;
}
export interface EnemyDefeatedPayload extends BaseEventPayload {
  enemyType: string;
  levelId?: string;
}
export interface RewardCollectedPayload extends BaseEventPayload {
  rewardType: "coin" | "lucky_box" | "checkpoint" | "level_complete";
  amount: number;
}
export interface SettingsChangedPayload extends BaseEventPayload {
  setting: string;
  value: unknown;
}

// --- Event type map --------------------------------------------------------

export interface AnalyticsEventMap {
  session_started: SessionStartedPayload;
  session_ended: SessionEndedPayload;
  level_started: LevelStartedPayload;
  level_completed: LevelCompletedPayload;
  level_failed: LevelFailedPayload;
  checkpoint_reached: CheckpointReachedPayload;
  player_death: PlayerDeathPayload;
  question_shown: QuestionShownPayload;
  question_correct: QuestionResultPayload;
  question_wrong: QuestionResultPayload;
  enemy_encountered: EnemyEncounteredPayload;
  enemy_defeated: EnemyDefeatedPayload;
  reward_collected: RewardCollectedPayload;
  settings_changed: SettingsChangedPayload;
}

export type AnalyticsEventType = keyof AnalyticsEventMap;
export type AnalyticsEventPayload<E extends AnalyticsEventType> = AnalyticsEventMap[E];

export interface AnalyticsEvent<E extends AnalyticsEventType = AnalyticsEventType> {
  type: E;
  payload: AnalyticsEventPayload<E>;
}
