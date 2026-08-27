import { EnemyBase, type EnemyConfig, type EnemyCallbacks, type EnemyState } from "./EnemyBase.ts";

const SHIELD_GUARD_CONFIG: EnemyConfig = {
  texture: "critter",
  speed: 50,
  hp: 2,
  contactDamage: 1,
  gravity: true,
  bodyWidthFraction: 0.7,
  bodyHeightFraction: 0.8,
  supportedStates: ["idle", "patrol", "math_vulnerable", "stun", "defeat"],
  stunDurationMs: 600,
  attackWindupMs: 0,
  attackActiveMs: 0,
  attackRecoveryMs: 0,
};

/**
 * Shield Guard — a math-gated enemy that can only be damaged after
 * answering a math question correctly.
 *
 * Patrols slowly. Has 2 HP and a "shield" that makes it immune to
 * stomps and normal damage. When the player answers a math question
 * correctly (scene calls `makeVulnerable()`), the shield drops and
 * the enemy enters the `math_vulnerable` state for a window. During
 * this window, a stomp deals 1 HP damage. Two correct answers + stomps
 * are needed to defeat it.
 *
 * Visual telegraph: tinted blue while shielded, flashes white when
 * vulnerable.
 */
export class ShieldGuard extends EnemyBase {
  private patrolMin: number;
  private patrolMax: number;
  private vulnerableWindowMs = 3000;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    patrolRange: number,
    callbacks?: EnemyCallbacks,
  ) {
    super(scene, x, y, SHIELD_GUARD_CONFIG, callbacks);
    this.patrolMin = x - patrolRange;
    this.patrolMax = x + patrolRange;
    this.setVelocityX(SHIELD_GUARD_CONFIG.speed);
    // Blue tint indicates shielded.
    this.setTint(0x4488ff);
  }

  protected onUpdateState(state: EnemyState, _delta: number): void {
    switch (state) {
      case "patrol": {
        if (this.x <= this.patrolMin && this.body.velocity.x < 0) {
          this.setVelocityX(SHIELD_GUARD_CONFIG.speed);
          this.setFlipX(false);
        } else if (this.x >= this.patrolMax && this.body.velocity.x > 0) {
          this.setVelocityX(-SHIELD_GUARD_CONFIG.speed);
          this.setFlipX(true);
        }
        this.playAnimation("critter_walk");
        break;
      }
      case "math_vulnerable": {
        // Flash white while vulnerable.
        this.setVelocityX(0);
        if (this.stateTimer % 200 < 100) {
          this.setTint(0xffffff);
        } else {
          this.clearTint();
        }
        if (this.stateTimer >= this.vulnerableWindowMs) {
          // Shield restored.
          this.setTint(0x4488ff);
          this.changeState("patrol");
          this.setVelocityX(SHIELD_GUARD_CONFIG.speed * (this.flipX ? -1 : 1));
        }
        break;
      }
      case "stun": {
        this.setVelocityX(0);
        if (this.stateTimer >= this.config.stunDurationMs) {
          // Return to patrol (shielded again).
          this.setTint(0x4488ff);
          this.changeState("patrol");
          this.setVelocityX(SHIELD_GUARD_CONFIG.speed * (this.flipX ? -1 : 1));
        }
        break;
      }
    }
  }

  protected override onStomped(): void {
    if (this.enemyState === "math_vulnerable") {
      // Stomp deals damage only when shield is down.
      this.damage(1);
      if (!this.defeated) {
        // Shield restored after a stomp hit.
        this.setTint(0x4488ff);
        this.changeState("patrol");
        this.setVelocityX(SHIELD_GUARD_CONFIG.speed * (this.flipX ? -1 : 1));
      }
    }
    // If shielded, stomp does nothing (player bounces off).
  }

  override damage(amount: number): boolean {
    // Only takes damage when vulnerable.
    if (this.enemyState !== "math_vulnerable" && this.enemyState !== "stun") return false;
    return super.damage(amount);
  }
}
