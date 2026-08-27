import type { Encounter } from "./Encounter.ts";

/**
 * A catalog of handcrafted encounters for the Endless mode composer.
 *
 * Each encounter is a self-contained gameplay chunk that the composer
 * stitches together. Encounters are tagged by difficulty and required
 * abilities so the composer can match them to the player's state.
 *
 * Target: 100-150 encounters for full production. This is the initial
 * set of ~20 covering the core mechanics.
 */
export const ENCOUNTER_CATALOG: Encounter[] = [
  // --- Difficulty 1: Safe introductions -----------------------------------
  {
    id: "E001_safe_ground",
    difficulty: 1,
    requiredAbilities: [],
    requiredMathSkills: [],
    width: 320,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "solid", tiles: 5 },
    enemies: [],
    reward: { type: "coins", amount: 1 },
    safetyRules: ["guaranteed_safe_landing"],
    tags: ["safe", "intro", "rest"],
  },
  {
    id: "E002_small_pit",
    difficulty: 1,
    requiredAbilities: ["jump"],
    requiredMathSkills: [],
    width: 320,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "pit", tiles: 5, pitGap: { startTile: 3, width: 1 } },
    enemies: [],
    reward: { type: "coins", amount: 2 },
    safetyRules: ["gap_is_jumpable"],
    tags: ["pit", "jump"],
  },
  {
    id: "E003_single_beetle",
    difficulty: 1,
    requiredAbilities: ["jump"],
    requiredMathSkills: ["addition_to_5"],
    width: 384,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "solid", tiles: 6 },
    enemies: [{ type: "beetle", x: 192, y: 0, patrolRange: 60, carriesQuestion: true }],
    mathChallenge: { type: "monster_question", x: 192, y: 0 },
    reward: { type: "none", amount: 0 },
    safetyRules: ["enemy_on_solid_ground"],
    tags: ["enemy", "beetle", "math"],
  },
  {
    id: "E004_coin_run",
    difficulty: 1,
    requiredAbilities: [],
    requiredMathSkills: [],
    width: 320,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "solid", tiles: 5 },
    enemies: [],
    reward: { type: "coins", amount: 3 },
    safetyRules: ["guaranteed_safe_landing"],
    tags: ["reward", "coins", "rest"],
  },

  // --- Difficulty 2: Basic combinations -----------------------------------
  {
    id: "E005_platform_coins",
    difficulty: 2,
    requiredAbilities: ["jump"],
    requiredMathSkills: [],
    width: 384,
    entryState: "ground",
    exitState: "ground",
    terrain: {
      type: "platforms",
      tiles: 6,
      platforms: [{ x: 128, y: -120, tiles: 2 }],
    },
    enemies: [],
    reward: { type: "coins", amount: 3, x: 128, y: -150 },
    safetyRules: ["platform_reachable_by_jump"],
    tags: ["platforms", "coins"],
  },
  {
    id: "E006_beetle_pit",
    difficulty: 2,
    requiredAbilities: ["jump"],
    requiredMathSkills: ["addition_to_10"],
    width: 384,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "pit", tiles: 6, pitGap: { startTile: 4, width: 1 } },
    enemies: [{ type: "beetle", x: 100, y: 0, patrolRange: 50, carriesQuestion: true }],
    mathChallenge: { type: "monster_question", x: 100, y: 0 },
    reward: { type: "none", amount: 0 },
    safetyRules: ["enemy_before_pit"],
    tags: ["enemy", "beetle", "pit", "math"],
  },
  {
    id: "E007_math_bridge",
    difficulty: 2,
    requiredAbilities: ["jump"],
    requiredMathSkills: ["addition_to_10"],
    width: 384,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "pit", tiles: 6, pitGap: { startTile: 3, width: 2 } },
    enemies: [],
    mathChallenge: { type: "answer_platforms", x: 192, y: -60 },
    reward: { type: "none", amount: 0 },
    safetyRules: ["answer_platforms_bridge_gap"],
    tags: ["math", "bridge", "answer_platforms"],
  },
  {
    id: "E008_double_pit",
    difficulty: 2,
    requiredAbilities: ["jump"],
    requiredMathSkills: [],
    width: 448,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "pit", tiles: 7, pitGap: { startTile: 2, width: 1 } },
    enemies: [],
    reward: { type: "coins", amount: 2 },
    safetyRules: ["gaps_are_jumpable"],
    tags: ["pit", "jump"],
  },

  // --- Difficulty 3: Pressure ---------------------------------------------
  {
    id: "E009_scorpion_patrol",
    difficulty: 3,
    requiredAbilities: ["jump"],
    requiredMathSkills: ["addition_to_15"],
    width: 384,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "solid", tiles: 6 },
    enemies: [{ type: "scorpion", x: 200, y: 0, patrolRange: 80, carriesQuestion: true }],
    mathChallenge: { type: "monster_question", x: 200, y: 0 },
    reward: { type: "none", amount: 0 },
    safetyRules: ["enemy_on_solid_ground"],
    tags: ["enemy", "scorpion", "math"],
  },
  {
    id: "E010_speed_section",
    difficulty: 3,
    requiredAbilities: ["dash"],
    requiredMathSkills: [],
    width: 512,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "solid", tiles: 8 },
    enemies: [],
    reward: { type: "lucky_box", amount: 1, x: 400, y: -48 },
    safetyRules: ["wide_open"],
    tags: ["speed", "dash", "reward"],
  },
  {
    id: "E011_elevated_climb",
    difficulty: 3,
    requiredAbilities: ["jump", "double_jump"],
    requiredMathSkills: [],
    width: 384,
    entryState: "ground",
    exitState: "air",
    terrain: {
      type: "elevated",
      tiles: 6,
      platforms: [
        { x: 100, y: -80, tiles: 2 },
        { x: 250, y: -160, tiles: 2 },
      ],
    },
    enemies: [],
    reward: { type: "coins", amount: 4, x: 250, y: -190 },
    safetyRules: ["platforms_reachable"],
    tags: ["vertical", "platforms", "double_jump"],
  },
  {
    id: "E012_beetle_platform",
    difficulty: 3,
    requiredAbilities: ["jump"],
    requiredMathSkills: ["addition_to_15"],
    width: 384,
    entryState: "ground",
    exitState: "ground",
    terrain: {
      type: "platforms",
      tiles: 6,
      platforms: [{ x: 200, y: -100, tiles: 2 }],
    },
    enemies: [{ type: "beetle", x: 200, y: -100, patrolRange: 40, carriesQuestion: true }],
    mathChallenge: { type: "monster_question", x: 200, y: -100 },
    reward: { type: "none", amount: 0 },
    safetyRules: ["platform_reachable_by_jump"],
    tags: ["enemy", "beetle", "platform", "math"],
  },

  // --- Difficulty 4: Advanced combinations --------------------------------
  {
    id: "E013_falcon_gauntlet",
    difficulty: 4,
    requiredAbilities: ["jump", "dash"],
    requiredMathSkills: ["addition_to_20"],
    width: 448,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "solid", tiles: 7 },
    enemies: [
      { type: "falcon", x: 150, y: -100, carriesQuestion: false },
      { type: "beetle", x: 300, y: 0, patrolRange: 50, carriesQuestion: true },
    ],
    mathChallenge: { type: "monster_question", x: 300, y: 0 },
    reward: { type: "none", amount: 0 },
    safetyRules: ["ground_is_safe"],
    tags: ["enemy", "falcon", "beetle", "math", "pressure"],
  },
  {
    id: "E014_spike_pit",
    difficulty: 4,
    requiredAbilities: ["jump", "dash"],
    requiredMathSkills: [],
    width: 384,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "pit", tiles: 6, pitGap: { startTile: 3, width: 2 } },
    enemies: [],
    hazards: [{ type: "spikes", x: 192, y: 20, width: 128, height: 16 }],
    reward: { type: "coins", amount: 5, x: 320, y: -30 },
    safetyRules: ["spikes_in_pit_not_on_path"],
    tags: ["hazard", "spikes", "pit", "reward"],
  },
  {
    id: "E015_shield_guard",
    difficulty: 4,
    requiredAbilities: ["jump"],
    requiredMathSkills: ["addition_to_20"],
    width: 384,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "solid", tiles: 6 },
    enemies: [{ type: "shield_guard", x: 200, y: 0, carriesQuestion: true }],
    mathChallenge: { type: "monster_question", x: 200, y: 0 },
    reward: { type: "lucky_box", amount: 1, x: 320, y: -48 },
    safetyRules: ["enemy_on_solid_ground"],
    tags: ["enemy", "shield_guard", "math", "reward"],
  },
  {
    id: "E016_reward_room",
    difficulty: 4,
    requiredAbilities: [],
    requiredMathSkills: [],
    width: 256,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "solid", tiles: 4 },
    enemies: [],
    reward: { type: "lucky_box", amount: 2, x: 128, y: -48 },
    safetyRules: ["guaranteed_safe_landing"],
    tags: ["reward", "rest", "lucky_box"],
  },

  // --- Difficulty 5: Climax -----------------------------------------------
  {
    id: "E017_combined_gauntlet",
    difficulty: 5,
    requiredAbilities: ["jump", "dash", "double_jump"],
    requiredMathSkills: ["addition_to_20"],
    width: 512,
    entryState: "ground",
    exitState: "ground",
    terrain: {
      type: "platforms",
      tiles: 8,
      platforms: [
        { x: 150, y: -80, tiles: 2 },
        { x: 320, y: -140, tiles: 2 },
      ],
    },
    enemies: [
      { type: "scorpion", x: 100, y: 0, patrolRange: 40, carriesQuestion: false },
      { type: "falcon", x: 300, y: -120, carriesQuestion: false },
    ],
    hazards: [{ type: "spikes", x: 200, y: 20, width: 64, height: 16 }],
    reward: { type: "coins", amount: 8, x: 400, y: -170 },
    safetyRules: ["has_safe_path"],
    tags: ["climax", "combined", "platforms", "enemy", "hazard"],
  },
  {
    id: "E018_checkpoint_rest",
    difficulty: 1,
    requiredAbilities: [],
    requiredMathSkills: [],
    width: 256,
    entryState: "ground",
    exitState: "ground",
    terrain: { type: "solid", tiles: 4 },
    enemies: [],
    reward: { type: "none", amount: 0 },
    safetyRules: ["guaranteed_safe_landing", "checkpoint_eligible"],
    tags: ["rest", "checkpoint", "safe"],
  },
];

/**
 * Returns all encounters matching the given criteria.
 */
export function findEncounters(options: {
  maxDifficulty?: number;
  requiredAbility?: string;
  tags?: string[];
}): Encounter[] {
  return ENCOUNTER_CATALOG.filter((e) => {
    if (options.maxDifficulty !== undefined && e.difficulty > options.maxDifficulty) return false;
    if (options.requiredAbility && !e.requiredAbilities.includes(options.requiredAbility)) return false;
    if (options.tags && !options.tags.every((t) => e.tags.includes(t))) return false;
    return true;
  });
}
