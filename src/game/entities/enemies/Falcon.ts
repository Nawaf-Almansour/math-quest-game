import Phaser from "phaser";
import { EnemyBase, type EnemyConfig, type EnemyCallbacks, type EnemyState } from "./EnemyBase.ts";

const FALCON_CONFIG: EnemyConfig = {
  texture: "cloud",
  speed: 120,
  hp: 1,
  contactDamage: 1,
  gravity: false,
  bodyWidthFraction: 0.8,
  bodyHeightFraction: 0.8,
  supportedStates: ["idle", "patrol", "chase", "stun", "defeat"],
  stunDurationMs: 300,
  attackWindupMs: 0,
  attackActiveMs: 0,
  attackRecoveryMs: 0,
};

/**
 * Falcon — an aerial enemy that flies in a sine-wave pattern.
 *
 * Patrols horizontally at a fixed altitude with a gentle vertical
 * oscillation. When the player gets close, enters a chase state and
 * dives toward the player. No gravity (flies). Can be stomped from
 * above (requires a well-timed jump or double-jump).
 */
export class Falcon extends EnemyBase {
  private patrolMin: number;
  private patrolMax: number;
  private baseY: number;
  private amplitude: number;
  private frequency: number;
  private time = 0;
  private chaseSpeed: number;
  private detectionRange: number;
  private player?: Phaser.Physics.Arcade.Sprite;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    patrolRange: number,
    callbacks?: EnemyCallbacks,
    player?: Phaser.Physics.Arcade.Sprite,
  ) {
    super(scene, x, y, FALCON_CONFIG, callbacks);
    this.patrolMin = x - patrolRange;
    this.patrolMax = x + patrolRange;
    this.baseY = y;
    this.amplitude = 30;
    this.frequency = 0.003;
    this.chaseSpeed = FALCON_CONFIG.speed;
    this.detectionRange = 250;
    this.player = player;
    this.setVelocityX(FALCON_CONFIG.speed * 0.5);
  }

  protected onUpdateState(state: EnemyState, delta: number): void {
    this.time += delta;
    const player = this.player;
    const distToPlayer = player ? Math.abs(player.x - this.x) : Infinity;

    switch (state) {
      case "patrol": {
        // Sine-wave vertical movement.
        this.y = this.baseY + Math.sin(this.time * this.frequency) * this.amplitude;
        if (this.x <= this.patrolMin && this.body.velocity.x < 0) {
          this.setVelocityX(FALCON_CONFIG.speed * 0.5);
          this.setFlipX(false);
        } else if (this.x >= this.patrolMax && this.body.velocity.x > 0) {
          this.setVelocityX(-FALCON_CONFIG.speed * 0.5);
          this.setFlipX(true);
        }
        if (distToPlayer < this.detectionRange) {
          this.changeState("chase");
        }
        break;
      }
      case "chase": {
        if (!player || distToPlayer > this.detectionRange * 1.5) {
          this.changeState("patrol");
          this.baseY = this.y;
          break;
        }
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0) {
          this.setVelocityX((dx / dist) * this.chaseSpeed);
          this.setVelocityY((dy / dist) * this.chaseSpeed);
        }
        this.setFlipX(dx < 0);
        break;
      }
      case "stun": {
        this.setVelocity(0, 0);
        if (this.stateTimer >= this.config.stunDurationMs) {
          this.changeState("patrol");
          this.baseY = this.y;
        }
        break;
      }
    }
  }

  protected override onStomped(): void {
    this.damage(1);
  }
}
