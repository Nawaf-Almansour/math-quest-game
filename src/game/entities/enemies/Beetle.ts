import { EnemyBase, type EnemyConfig, type EnemyCallbacks, type EnemyState } from "./EnemyBase.ts";

const BEETLE_CONFIG: EnemyConfig = {
  texture: "critter",
  speed: 75,
  hp: 1,
  contactDamage: 1,
  gravity: true,
  bodyWidthFraction: 0.7,
  bodyHeightFraction: 0.7,
  supportedStates: ["idle", "patrol", "stun", "defeat"],
  stunDurationMs: 500,
  attackWindupMs: 0,
  attackActiveMs: 0,
  attackRecoveryMs: 0,
};

/**
 * Desert Beetle — the simplest enemy type.
 * Patrols a horizontal range at a slow speed. Carries a math question
 * (optional). Can be defeated by answering the question correctly or
 * stomped (1 HP). Contact from the side damages the player.
 */
export class Beetle extends EnemyBase {
  private patrolMin: number;
  private patrolMax: number;
  private patrolSpeed: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    patrolRange: number,
    callbacks?: EnemyCallbacks,
    speedOverride?: number,
  ) {
    super(scene, x, y, BEETLE_CONFIG, callbacks);
    this.patrolMin = x - patrolRange;
    this.patrolMax = x + patrolRange;
    this.patrolSpeed = speedOverride ?? BEETLE_CONFIG.speed;
    this.setVelocityX(this.patrolSpeed);
  }

  protected onUpdateState(state: EnemyState, _delta: number): void {
    if (state === "patrol") {
      if (this.x <= this.patrolMin && this.body.velocity.x < 0) {
        this.setVelocityX(this.patrolSpeed);
        this.setFlipX(false);
      } else if (this.x >= this.patrolMax && this.body.velocity.x > 0) {
        this.setVelocityX(-this.patrolSpeed);
        this.setFlipX(true);
      }
      this.playAnimation("critter_walk");
    } else if (state === "stun") {
      this.setVelocityX(0);
      this.playAnimation("critter_walk");
      if (this.stateTimer >= this.config.stunDurationMs) {
        this.changeState("patrol");
        this.setVelocityX(this.patrolSpeed * (this.flipX ? -1 : 1));
      }
    }
  }

  protected override onStomped(): void {
    this.damage(1);
  }
}
