import Phaser from "phaser";
import { BossBase, type BossPhaseConfig, type BossCallbacks } from "./BossBase.ts";
import { generateAdditionQuestion } from "../../../math/generator/additionGenerator.ts";
import type { MathQuestion } from "../../../math/types.ts";
import { AnswerPlatforms } from "../../mechanics/AnswerPlatforms.ts";

const SAND_GOLEM_PHASES: BossPhaseConfig[] = [
  {
    phase: 1,
    hpThreshold: 0.66,
    attackPatterns: ["sand_wave", "ground_slam"],
    attackDurationMs: 3000,
    platformChallengeDurationMs: 4000,
    vulnerableWindowMs: 3000,
  },
  {
    phase: 2,
    hpThreshold: 0.33,
    attackPatterns: ["sand_wave", "ground_slam", "rock_throw"],
    attackDurationMs: 2500,
    platformChallengeDurationMs: 3500,
    vulnerableWindowMs: 2500,
  },
  {
    phase: 3,
    hpThreshold: 0,
    attackPatterns: ["sand_wave", "ground_slam", "rock_throw", "sandstorm"],
    attackDurationMs: 2000,
    platformChallengeDurationMs: 3000,
    vulnerableWindowMs: 2000,
  },
];

export interface SandGolemCallbacks extends BossCallbacks {
  onQuestionShown?: (question: MathQuestion) => void;
}

/**
 * Sand Golem — the World 1 (Addition) boss.
 *
 * Three phases with escalating attack patterns:
 *   Phase 1: sand_wave + ground_slam
 *   Phase 2: + rock_throw
 *   Phase 3: + sandstorm (faster attacks)
 *
 * The fight cycle: attack → platform challenge → math vulnerability →
 * vulnerable window (stomp to damage) → repeat. Three correct answers
 * (one per phase) defeat the boss.
 */
export class SandGolem extends BossBase {
  private currentQuestion?: MathQuestion;
  private answerPlatforms?: AnswerPlatforms;
  private golemCallbacks: SandGolemCallbacks;
  private maxTotal: number;
  private attackTimer = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    maxHp: number,
    maxTotal: number,
    callbacks?: SandGolemCallbacks,
  ) {
    super(scene, x, y, "critter", maxHp, SAND_GOLEM_PHASES, callbacks ?? {});
    this.golemCallbacks = callbacks ?? {};
    this.maxTotal = maxTotal;
    // Scale up the golem sprite to look imposing.
    this.setScale(2.5, 2.5);
    this.setTint(0xc8a878); // sandy color
  }

  protected override onAttackUpdate(delta: number): void {
    this.attackTimer += delta;
    // Move slightly during attacks for visual interest.
    if (this.player) {
      const dir = this.player.x > this.x ? 1 : -1;
      this.setFlipX(dir < 0);
    }
    // Subtle idle bob.
    if (this.attackTimer % 1000 < 500) {
      this.y += 0.5;
    } else {
      this.y -= 0.5;
    }
  }

  protected override onPlatformChallengeStart(): void {
    // Spawn temporary platforms the player must navigate.
    // In a full implementation, these would be positioned in the arena.
    // For now, the platform challenge is a visual telegraph.
    this.setTint(0xddaa66);
  }

  protected override onPlatformChallengeUpdate(_delta: number): void {
    // Platforms persist until the math vulnerability phase.
  }

  protected override onMathVulnerabilityStart(): void {
    // Generate a math question and spawn answer platforms.
    this.currentQuestion = generateAdditionQuestion({
      maxTotal: this.maxTotal,
      difficulty: this.currentPhase + 1,
    });
    this.golemCallbacks.onQuestionShown?.(this.currentQuestion);

    // Spawn answer platforms in front of the golem.
    const platformY = this.y - 120;
    const platformX = this.x - 140;
    this.answerPlatforms = new AnswerPlatforms(
      this.scene,
      this.currentQuestion,
      platformY,
      platformX,
      100,
      {
        onCorrect: () => {
          this.onMathAnswered(true);
        },
        onIncorrect: () => {
          this.onMathAnswered(false);
        },
      },
    );
    if (this.player) {
      this.answerPlatforms.registerCollision(this.player);
    }
    this.setTint(0xff8800); // orange = vulnerable to math
  }

  protected override onVulnerableWindowStart(): void {
    // Clean up answer platforms.
    this.answerPlatforms?.destroy();
    this.answerPlatforms = undefined;
    // Flash white — the golem is now stompable.
    this.setTint(0xffffff);
    this.scene.tweens.add({
      targets: this,
      duration: 200,
      repeat: -1,
      yoyo: true,
      onStart: () => this.setTint(0xffffff),
      onComplete: () => this.clearTint(),
    });
  }

  protected override onVulnerableWindowUpdate(_delta: number): void {
    // The player can stomp the golem during this window.
    // Damage is handled by the scene calling boss.damage(1) on stomp.
  }

  protected override onAttackStart(): void {
    super.onAttackStart();
    this.clearTint();
    this.setTint(0xc8a878);
    this.attackTimer = 0;
  }

  destroy(fromScene?: boolean): boolean {
    this.answerPlatforms?.destroy();
    super.destroy(fromScene);
    return true;
  }

  get question(): MathQuestion | undefined {
    return this.currentQuestion;
  }
}
