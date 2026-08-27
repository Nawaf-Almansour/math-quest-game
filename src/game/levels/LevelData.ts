/**
 * Level data schema for Math Quest.
 *
 * Supports both hand-authored lightweight JSON (Phase 1 style) and
 * richer level definitions with enemies, hazards, secrets, encounters,
 * and boss rooms (Phase 2+).
 *
 * The Tiled migration path: when Tiled maps are introduced, a converter
 * will transform Tiled object layers into this same `LevelData` shape,
 * so all gameplay code reads from one interface.
 */

export interface PlatformSpec {
  x: number;
  y: number;
  tiles: number;
  /** Optional platform type for special mechanics. */
  type?: "static" | "oneway" | "moving" | "falling";
  /** Moving platform config (required when type === "moving"). */
  moving?: {
    axis: "horizontal" | "vertical";
    distance: number;
    durationMs: number;
  };
  /** Falling platform config (required when type === "falling"). */
  falling?: {
    teeterDelayMs?: number;
    fallSpeed?: number;
  };
}

export interface EnemySpec {
  /** Enemy archetype ID. */
  type: EnemyType;
  x: number;
  y: number;
  /** Patrol range in px (left/right of spawn). */
  patrolRange?: number;
  /** Movement speed override (defaults from archetype). */
  speed?: number;
  /** HP override (defaults from archetype). */
  hp?: number;
  /** Math difficulty override (1-5). */
  mathDifficulty?: number;
  /** Whether this enemy carries a math question. */
  carriesQuestion?: boolean;
}

export type EnemyType =
  | "beetle" // simple patrol
  | "scorpion" // forward attack
  | "falcon" // aerial movement
  | "shield_guard" // math-gated enemy
  | "rock" // charge behavior
  | "slime" // splitting enemy
  | "burrower" // ambush pattern
  | "ranged"; // projectile pattern

export interface HazardSpec {
  /** Hazard type. */
  type: HazardType;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type HazardType = "spikes" | "lava" | "water" | "sand";

export interface SecretSpec {
  /** Secret type. */
  type: "hidden_block" | "collectible" | "secret_area";
  x: number;
  y: number;
  /** Reward value (coins/points). */
  reward?: number;
  /** Width for secret areas. */
  width?: number;
  height?: number;
}

export interface DecorationSpec {
  /** Texture key from pixelArt. */
  texture: string;
  x: number;
  y: number;
  /** Scroll factor for parallax (0 = fixed, 1 = world space). */
  scrollFactor?: number;
  depth?: number;
}

export interface TriggerSpec {
  /** Trigger type. */
  type: "camera_zone" | "boss_lock" | "boss_release" | "dialog" | "event";
  x: number;
  y: number;
  width: number;
  height: number;
  /** Trigger-specific data. */
  data?: Record<string, unknown>;
}

export interface BossSpec {
  /** Boss type ID. */
  type: "sand_golem";
  x: number;
  y: number;
  /** Arena bounds for camera lock. */
  arena: { x: number; y: number; width: number; height: number };
  /** Math skill required for vulnerability phases. */
  mathSkill: string;
  maxTotal: number;
}

export interface CameraZoneSpec {
  trigger: { x: number; y: number; width: number; height: number };
  target?: { x: number; y: number; width: number; height: number };
  lock?: boolean;
  zoom?: number;
}

export interface LevelData {
  // --- Metadata -----------------------------------------------------------
  levelId: string;
  world: string;
  difficulty: number;
  mathSkill: string;
  maxTotal: number;
  /** Display name (localized key or plain string). */
  name?: string;
  /** Level design notes: the primary mechanic taught. */
  primaryMechanic?: string;
  /** Secondary mechanic. */
  secondaryMechanic?: string;

  // --- Layout -------------------------------------------------------------
  levelWidth: number;
  levelHeight: number;
  groundY: number;
  /** Horizontal range with no ground tiles, forcing the player to cross it. */
  groundGap?: { startX: number; endX: number };
  /** Player spawn point (defaults to {80, groundY-48}). */
  spawn?: { x: number; y: number };

  // --- Terrain ------------------------------------------------------------
  platforms: PlatformSpec[];
  /** Ground tile gaps (multiple pits supported). */
  groundGaps?: { startX: number; endX: number }[];

  // --- Math challenges ----------------------------------------------------
  gapAnswerChallenge?: { x: number; y: number };
  /** Standalone math doors (choose the correct answer to proceed). */
  mathDoors?: MathDoorSpec[];

  // --- Entities -----------------------------------------------------------
  enemies?: EnemySpec[];
  boss?: BossSpec;

  // --- Hazards ------------------------------------------------------------
  hazards?: HazardSpec[];

  // --- Secrets ------------------------------------------------------------
  secrets?: SecretSpec[];

  // --- Decoration ---------------------------------------------------------
  decorations?: DecorationSpec[];

  // --- Triggers -----------------------------------------------------------
  triggers?: TriggerSpec[];

  // --- Camera -------------------------------------------------------------
  cameraZones?: CameraZoneSpec[];

  // --- Checkpoints --------------------------------------------------------
  checkpoints?: { x: number; y: number }[];

  // --- Finish -------------------------------------------------------------
  finish: { x: number; y: number };

  // --- Player tuning overrides --------------------------------------------
  /** Per-level player tuning overrides (e.g. disable dash, change air jumps). */
  playerTuning?: Record<string, number | boolean>;

  // --- Tiled integration (future) -----------------------------------------
  /** If set, load a Tiled JSON map instead of the lightweight format. */
  tiledMap?: string;
}

export interface MathDoorSpec {
  x: number;
  y: number;
  /** Door spacing between choices. */
  spacing?: number;
  /** Math operation override. */
  operation?: string;
}
