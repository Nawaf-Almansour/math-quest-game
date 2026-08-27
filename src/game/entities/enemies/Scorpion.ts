import Phaser from "phaser";
import { EnemyBase, type EnemyConfig, type EnemyCallbacks, type EnemyState } from "./EnemyBase.ts";

const SCORPION_CONFIG: EnemyConfig = {
  texture: "critter",
  speed: 100,
  hp: 1,
  contactDamage: 1,
  gravity: true,
  bodyWidthFraction: 0.7,
  bodyHeightFraction: 0.7,
  supportedStates: ["idle", "patrol", "chase", "attack_windup", "attack", "attack_recovery", "stun", "defeat"],
  stunDurationMs: 400,
  attackWindupMs: 300,
  attackActiveMs: 200,
  attackRecoveryMs: 400,
};

/**
 * Scorpion — a forward-attacking patrol enemy.
 *
 * Patrols slowly until the player gets within detection range, then
 * enters a chase state. When close enough, telegraphs a forward lunge
 * attack (windup → active dash → recovery). The windup gives the player
 * time to jump over or dash away.
 */
export class Scorpion extends EnemyBase {
  private patrolMin: number;
  private patrolMax: number;
  private patrolSpeed: number;
  private chaseSpeed: number;
  private attackDashSpeed: number;
  private detectionRange: number;
  private attackRange: number;
  private attackDir = 1;
  private player?: Phaser.Physics.Arcade.Sprite;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    patrolRange: number,
    callbacks?: EnemyCallbacks,
    player?: Phaser.Physics.Arcade.Sprite,
  ) {
    super(scene, x, y, SCORPION_CONFIG, callbacks);
    this.patrolMin = x - patrolRange;
    this.patrolMax = x + patrolRange;
    this.patrolSpeed = SCORPION_CONFIG.speed * 0.5;
    this.chaseSpeed = SCORPION_CONFIG.speed;
    this.attackDashSpeed = SCORPION_CONFIG.speed * 2.5;
    this.detectionRange = 200;
    this.attackRange = 80;
    this.player = player;
    this.setVelocityX(this.patrolSpeed);
  }

  protected onUpdateState(state: EnemyState, _delta: number): void {
    const player = this.player;
    const distToPlayer = player ? Math.abs(player.x - this.x) : Infinity;

    switch (state) {
      case "patrol": {
        if (this.x <= this.patrolMin && this.body.velocity.x < 0) {
          this.setVelocityX(this.patrolSpeed);
          this.setFlipX(false);
        } else if (this.x >= this.patrolMax && this.body.velocity.x > 0) {
          this.setVelocityX(-this.patrolSpeed);
          this.setFlipX(true);
        }
        this.playAnimation("critter_walk");
        if (distToPlayer < this.detectionRange) {
          this.changeState("chase");
        }
        break;
      }
      case "chase": {
        if (!player) {
          this.changeState("patrol");
          break;
        }
        const dir = player.x > this.x ? 1 : -1;
        this.setVelocityX(dir * this.chaseSpeed);
        this.setFlipX(dir < 0);
        this.playAnimation("critter_walk");
        if (distToPlayer < this.attackRange) {
          this.attackDir = dir;
          this.changeState("attack_windup");
        } else if (distToPlayer > this.detectionRange * 1.5) {
          this.changeState("patrol");
        }
        break;
      }
      case "attack_windup": {
        // Stop and telegraph (flash + slight scale change).
        this.setVelocityX(0);
        this.setTint(0xffaa00);
        this.playAnimation("critter_attack");
        if (this.stateTimer >= this.config.attackWindupMs) {
          this.clearTint();
          this.changeState("attack");
        }
        break;
      }
      case "attack": {
        // Forward lunge dash.
        this.setVelocityX(this.attackDir * this.attackDashSpeed);
        if (this.stateTimer >= this.config.attackActiveMs) {
          this.changeState("attack_recovery");
        }
        break;
      }
      case "attack_recovery": {
        this.setVelocityX(0);
        if (this.stateTimer >= this.config.attackRecoveryMs) {
          this.changeState("chase");
        }
        break;
      }
      case "stun": {
        this.setVelocityX(0);
        if (this.stateTimer >= this.config.stunDurationMs) {
          this.changeState("patrol");
        }
        break;
      }
    }
  }

  protected override onStomped(): void {
    this.damage(1);
  }
}
