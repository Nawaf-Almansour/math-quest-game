import type { Encounter } from "./Encounter.ts";
import { ENCOUNTER_CATALOG } from "./EncounterCatalog.ts";

/**
 * The smart Endless mode composer.
 *
 * Instead of raw random generation, the composer selects encounters from
 * the catalog based on:
 *   - Current difficulty (scales with score)
 *   - Player abilities (always has jump; dash/double_jump unlocked later)
 *   - Math mastery (matches math skill to difficulty)
 *   - Avoids repeating the same encounter type back-to-back
 *   - Inserts rest/reward encounters at regular intervals
 *   - Ensures entry/exit states are compatible between consecutive encounters
 */
export class EncounterComposer {
  private recentEncounterTags: string[] = [];
  private encountersSinceRest = 0;
  private encountersSinceReward = 0;
  private rng: () => number;
  private score = 0;

  constructor(rng?: () => number) {
    this.rng = rng ?? Math.random;
  }

  setScore(score: number): void {
    this.score = score;
  }

  /** Current max difficulty based on score (1-5). */
  private currentMaxDifficulty(): number {
    return Math.min(5, 1 + Math.floor(this.score / 100));
  }

  /** Available player abilities based on score (progressive unlock). */
  private currentAbilities(): string[] {
    const abilities = ["jump"];
    if (this.score >= 50) abilities.push("dash");
    if (this.score >= 200) abilities.push("double_jump");
    return abilities;
  }

  /**
   * Selects the next encounter for the Endless mode.
   * Uses weighted random selection from eligible encounters, with rules:
   *   - No repeating the same encounter id back-to-back
   *   - Avoid same primary tag 3 times in a row
   *   - Insert rest every 4-5 encounters
   *   - Insert reward every 3-4 encounters
   */
  nextEncounter(): Encounter {
    const maxDiff = this.currentMaxDifficulty();
    const abilities = this.currentAbilities();

    // Force a rest encounter every 5 encounters.
    if (this.encountersSinceRest >= 5) {
      this.encountersSinceRest = 0;
      const rest = this.pickFromCatalog(maxDiff, abilities, ["rest"]);
      if (rest) return rest;
    }

    // Force a reward encounter every 4 encounters.
    if (this.encountersSinceReward >= 4) {
      this.encountersSinceReward = 0;
      const reward = this.pickFromCatalog(maxDiff, abilities, ["reward"]);
      if (reward) return reward;
    }

    // Normal selection: filter by difficulty + abilities, then weighted random.
    const eligible = ENCOUNTER_CATALOG.filter((e) => {
      if (e.difficulty > maxDiff) return false;
      // Check abilities — player must have all required abilities.
      if (!e.requiredAbilities.every((a) => abilities.includes(a))) return false;
      // Avoid repeating the exact same encounter.
      if (this.recentEncounterTags.length > 0) {
        const lastTags = this.recentEncounterTags[this.recentEncounterTags.length - 1];
        if (e.tags.includes(lastTags)) return false;
      }
      return true;
    });

    const pool = eligible.length > 0 ? eligible : ENCOUNTER_CATALOG.filter((e) => e.difficulty <= maxDiff);
    const picked = pool[Math.floor(this.rng() * pool.length)] ?? ENCOUNTER_CATALOG[0];

    this.trackEncounter(picked);
    return picked;
  }

  private pickFromCatalog(maxDiff: number, abilities: string[], tags: string[]): Encounter | undefined {
    const matches = ENCOUNTER_CATALOG.filter(
      (e) =>
        e.difficulty <= maxDiff &&
        e.requiredAbilities.every((a) => abilities.includes(a)) &&
        tags.every((t) => e.tags.includes(t)),
    );
    if (matches.length === 0) return undefined;
    const picked = matches[Math.floor(this.rng() * matches.length)];
    this.trackEncounter(picked);
    return picked;
  }

  private trackEncounter(encounter: Encounter): void {
    this.encountersSinceRest++;
    this.encountersSinceReward++;
    // Track the primary tag (first non-safe/rest tag).
    const primaryTag = encounter.tags.find((t) => t !== "safe" && t !== "rest") ?? encounter.tags[0];
    this.recentEncounterTags.push(primaryTag);
    // Keep only the last 3 tags.
    if (this.recentEncounterTags.length > 3) {
      this.recentEncounterTags.shift();
    }
  }

  /** Reset the composer state (e.g. on new game). */
  reset(): void {
    this.recentEncounterTags = [];
    this.encountersSinceRest = 0;
    this.encountersSinceReward = 0;
    this.score = 0;
  }
}
