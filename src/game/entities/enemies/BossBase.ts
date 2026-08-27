import Phaser from "phaser";
import type { AudioManager } from "../../../audio/AudioManager.ts";
import type { CameraDirector } from "../../systems/CameraDirector.ts";

/**
 * Boss state machine states per the design document:
 *
 *   Intro → Attack → Platform Challenge → Math Vulnerability Challenge →
 *   Vulnerable Window → Damage → Phase Transition → Final Phase → Defeat
 */
export type BossState =
  | "intro"
  | "attack"
  | "platform_challenge"
  | "math_vulnerability"
  | "vulnerable_window"
  | "damage"
  | "phase_transition"
  | "final_phase"
  | "defeat";

export interface BossPhaseConfig {
  /** Phase number (1-based). */
  phase: number;
  /** HP threshold to advance to the next phase (fraction 0-1). */
  hpThreshold: number;
  /** Attack patterns available in this phase. */
  attackPatterns: string[];
  /** Duration of attack state in ms. */
  attackDurationMs: number;
  /** Duration of platform challenge in ms. */
  platformChallengeDurationMs: number;
  /** Duration of vulnerable window in ms. */
  vulnerableWindowMs: number;
}

export interface BossCallbacks {
  onStateChanged?: (boss: BossBase, newState: BossState, oldState: BossState) => void;
  onPhaseChanged?: (boss: BossBase, newPhase: number) => void;
  onDefeated?: (boss: BossBase) => void;
  onPlayerHit?: (boss: BossBase) => void;
  onAttackPattern?: (boss: BossBase, pattern: string) => void;
  onMathChallengeStart?: (boss: BossBase) => void;
  onMathChallengeResolved?: (boss: BossBase, correct: boolean) => void;
}

/**
 * Base class for boss enemies. Implements the multi-phase state machine
 * described in Epic 8. Subclasses define attack patterns, platform
 * challenges, and math vulnerability challenges.
 *
 * The boss scene is responsible for:
 *   - Locking the camera to the arena (via CameraDirector.lockTo).
 *   - Spawning the boss at the arena center.
 *   - Calling `update()` each frame.
 *   - Calling `onMathAnswered()` when the player answers the math challenge.
 */
export abstract class BossBase extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  protected callbacks: BossCallbacks;
  protected bossState: BossState = "intro";
  protected stateTimer = 0;
  protected hp: number;
  protected maxHp: number;
  protected currentPhase = 1;
  protected phases: BossPhaseConfig[];
  protected defeated = false;
  protected audio?: AudioManager;
  protected cameraDirector?: CameraDirector;
  protected player?: Phaser.Physics.Arcade.Sprite;
  protected currentAttackPattern?: string;
  protected hitCooldown = 0;
  protected playerCollider?: Phaser.Physics.Arcade.Collider;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    maxHp: number,
    phases: BossPhaseConfig[],
    callbacks: BossCallbacks = {},
  ) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.maxHp = maxHp;
    this.hp = maxHp;
    this.phases = phases;
    this.callbacks = callbacks;
    this.audio = scene.game.registry.get("audio") as AudioManager | undefined;

    this.setOrigin(0.5, 1).setDepth(10);
    this.body.setAllowGravity(false);
    this.setImmovable(true);
  }

  setPlayer(player: Phaser.Physics.Arcade.Sprite): void {
    this.player = player;
  }

  setCameraDirector(director: CameraDirector): void {
    this.cameraDirector = director;
  }

  /** Register collision with the player. */
  registerCollision(player: Phaser.Physics.Arcade.Sprite): void {
    this.playerCollider = this.scene.physics.add.collider(player, this, (_p, _b) => {
      if (this.defeated) return;
      if (this.hitCooldown > 0) return;
      this.hitCooldown = 500;
      this.callbacks.onPlayerHit?.(this);
    });
  }

  /** Start the boss fight (intro → first attack). */
  start(): void {
    this.changeState("intro");
  }

  /** Called by the scene when the player answers the math challenge. */
  onMathAnswered(correct: boolean): void {
    this.callbacks.onMathChallengeResolved?.(this, correct);
    if (correct && this.bossState === "math_vulnerability") {
      this.changeState("vulnerable_window");
    } else if (!correct && this.bossState === "math_vulnerability") {
      // Wrong answer: restart the attack cycle.
      this.changeState("attack");
    }
  }

  protected changeState(newState: BossState): void {
    if (newState === this.bossState) return;
    const old = this.bossState;
    this.bossState = newState;
    this.stateTimer = 0;
    this.callbacks.onStateChanged?.(this, newState, old);

    switch (newState) {
      case "intro":
        this.onIntro();
        break;
      case "attack":
        this.onAttackStart();
        break;
      case "platform_challenge":
        this.onPlatformChallengeStart();
        break;
      case "math_vulnerability":
        this.onMathVulnerabilityStart();
        this.callbacks.onMathChallengeStart?.(this);
        break;
      case "vulnerable_window":
        this.onVulnerableWindowStart();
        break;
      case "defeat":
        this.onDefeat();
        break;
    }
  }

  update(_time: number, delta: number): void {
    if (this.defeated) return;
    if (this.hitCooldown > 0) this.hitCooldown -= delta;
    this.stateTimer += delta;

    const phase = this.getCurrentPhase();

    switch (this.bossState) {
      case "intro":
        if (this.stateTimer >= 1500) {
          this.changeState("attack");
        }
        break;
      case "attack":
        this.onAttackUpdate(delta);
        if (this.stateTimer >= phase.attackDurationMs) {
          this.changeState("platform_challenge");
        }
        break;
      case "platform_challenge":
        this.onPlatformChallengeUpdate(delta);
        if (this.stateTimer >= phase.platformChallengeDurationMs) {
          this.changeState("math_vulnerability");
        }
        break;
      case "math_vulnerability":
        // Wait for the player to answer (scene calls onMathAnswered).
        break;
      case "vulnerable_window":
        this.onVulnerableWindowUpdate(delta);
        if (this.stateTimer >= phase.vulnerableWindowMs) {
          // Window closed — back to attack.
          this.changeState("attack");
        }
        break;
      case "phase_transition":
        if (this.stateTimer >= 1000) {
          this.changeState("attack");
        }
        break;
    }
  }

  /** Deal damage to the boss (only during vulnerable window). */
  damage(amount: number): boolean {
    if (this.defeated) return true;
    if (this.bossState !== "vulnerable_window") return false;
    this.hp -= amount;
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => this.clearTint());

    if (this.hp <= 0) {
      this.changeState("defeat");
      return true;
    }

    // Check phase transition.
    const phase = this.getCurrentPhase();
    if (this.hp / this.maxHp <= phase.hpThreshold && this.currentPhase < this.phases.length) {
      this.currentPhase++;
      this.callbacks.onPhaseChanged?.(this, this.currentPhase);
      this.changeState("phase_transition");
    }
    return false;
  }

  protected getCurrentPhase(): BossPhaseConfig {
    return this.phases[Math.min(this.currentPhase - 1, this.phases.length - 1)];
  }

  // --- State handlers (subclasses override) -------------------------------

  protected onIntro(): void {
    // Subclasses override for intro cinematic.
  }

  protected onAttackStart(): void {
    const phase = this.getCurrentPhase();
    const patterns = phase.attackPatterns;
    this.currentAttackPattern = patterns[Math.floor(Math.random() * patterns.length)];
    this.callbacks.onAttackPattern?.(this, this.currentAttackPattern);
  }

  protected abstract onAttackUpdate(delta: number): void;

  protected onPlatformChallengeStart(): void {
    // Subclasses override to spawn platforms.
  }

  protected onPlatformChallengeUpdate(_delta: number): void {
    // Subclasses override.
  }

  protected onMathVulnerabilityStart(): void {
    // Subclasses override to show the math challenge.
  }

  protected onVulnerableWindowStart(): void {
    // Subclasses override (e.g. change tint, lower guard).
    this.clearTint();
  }

  protected onVulnerableWindowUpdate(_delta: number): void {
    // Subclasses override.
  }

  protected onDefeat(): void {
    if (this.defeated) return;
    this.defeated = true;
    this.audio?.playDefeat();
    this.cameraDirector?.release();
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.1,
      alpha: 0,
      duration: 800,
      onComplete: () => {
        this.callbacks.onDefeated?.(this);
        this.destroy();
      },
    });
  }

  destroy(fromScene?: boolean): boolean {
    if (this.scene?.scene) {
      this.playerCollider?.destroy();
    }
    this.playerCollider = undefined;
    super.destroy(fromScene);
    return true;
  }

  get currentState(): BossState {
    return this.bossState;
  }

  get currentHp(): number {
    return this.hp;
  }

  get maxHpValue(): number {
    return this.maxHp;
  }

  get isDefeated(): boolean {
    return this.defeated;
  }

  get currentPhaseNumber(): number {
    return this.currentPhase;
  }

  /** HP fraction 0-1 for HUD bars. */
  get hpFraction(): number {
    return this.hp / this.maxHp;
  }
}
