import type { EnemyType, HazardType } from "../levels/LevelData.ts";

/**
 * A reusable encounter definition — a self-contained chunk of gameplay
 * that the Endless composer can stitch together.
 *
 * Each encounter defines its terrain, enemies, hazards, math challenge,
 * and reward, plus metadata about what abilities/skills it requires so
 * the composer can match encounters to the player's current state.
 */
export interface Encounter {
  /** Unique encounter ID (e.g. "E001"). */
  id: string;
  /** Difficulty rating 1-5. */
  difficulty: number;
  /** Required player abilities (e.g. "jump", "dash", "double_jump"). */
  requiredAbilities: string[];
  /** Required math skills (e.g. "addition_to_10"). */
  requiredMathSkills: string[];
  /** Width of the encounter in px. */
  width: number;
  /** Entry state: what the player should be doing when entering. */
  entryState: "ground" | "air" | "either";
  /** Exit state: what the player should be doing when leaving. */
  exitState: "ground" | "air" | "either";
  /** Terrain definition. */
  terrain: EncounterTerrain;
  /** Enemy composition. */
  enemies: EncounterEnemy[];
  /** Hazards. */
  hazards?: EncounterHazard[];
  /** Math challenge config. */
  mathChallenge?: EncounterMathChallenge;
  /** Reward config. */
  reward: EncounterReward;
  /** Safety rules (e.g. guaranteed safe landing). */
  safetyRules: string[];
  /** Tags for categorization. */
  tags: string[];
}

export interface EncounterTerrain {
  /** "solid" = full ground, "pit" = ground with gap, "platforms" = floating platforms. */
  type: "solid" | "pit" | "platforms" | "elevated";
  /** Number of ground tiles. */
  tiles: number;
  /** Pit gap width (for "pit" type). */
  pitGap?: { startTile: number; width: number };
  /** Platform specs (for "platforms" type). */
  platforms?: { x: number; y: number; tiles: number }[];
}

export interface EncounterEnemy {
  type: EnemyType;
  x: number;
  y: number;
  patrolRange?: number;
  carriesQuestion?: boolean;
}

export interface EncounterHazard {
  type: HazardType;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EncounterMathChallenge {
  /** Challenge type. */
  type: "answer_platforms" | "math_door" | "monster_question";
  x: number;
  y: number;
}

export interface EncounterReward {
  /** Reward type. */
  type: "coins" | "lucky_box" | "none";
  /** Amount/quantity. */
  amount: number;
  /** Position (relative to encounter start). */
  x?: number;
  y?: number;
}
