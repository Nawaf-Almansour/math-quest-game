import Phaser from "phaser";
import type { AudioManager } from "../../../audio/AudioManager.ts";

/**
 * Shared enemy state machine states.
 * Not all enemies use all states — subclasses opt in via `supportedStates`.
 */
export type EnemyState =
  | "idle"
  | "patrol"
  | "chase"
  | "attack_windup"
  | "attack"
  | "attack_recovery"
  | "stun"
  | "defeat"
  | "math_vulnerable";

export interface EnemyConfig {
  /** Texture key for the sprite. */
  texture: string;
  /** Base movement speed (px/s). */
  speed: number;
  /** Hit points. */
  hp: number;
  /** Damage dealt to the player on contact. */
  contactDamage: number;
  /** Whether this enemy is affected by gravity. */
  gravity: boolean;
  /** Body width fraction (0-1 of texture width). */
  bodyWidthFraction: number;
  /** Body height fraction (0-1 of texture height). */
  bodyHeightFraction: number;
  /** States this enemy supports. */
  supportedStates: EnemyState[];
  /** Stun duration in ms when stunned. */
  stunDurationMs: number;
  /** Attack windup duration in ms (telegraph). */
  attackWindupMs: number;
  /** Attack active duration in ms. */
  attackActiveMs: number;
  /** Attack recovery duration in ms. */
  attackRecoveryMs: number;
}

export interface EnemyCallbacks {
  onDefeated?: (enemy: EnemyBase) => void;
  onHitPlayer?: (enemy: EnemyBase) => void;
  onWrongAnswer?: (enemy: EnemyBase) => void;
  onStateChanged?: (enemy: EnemyBase, newState: EnemyState, oldState: EnemyState) => void;
}

/**
 * Base class for all enemies. Provides:
 *   - A state machine with configurable transitions.
 *   - Damage model (HP, contact damage, stun, defeat).
 *   - Attack telegraph (windup → active → recovery).
 *   - Math interaction hook (math_vulnerable state).
 *   - Reusable reward logic via callbacks.
 *
 * Subclasses override `onUpdateState(state, delta)` to implement
 * state-specific behaviour.
 */
export abstract class EnemyBase extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  protected config: EnemyConfig;
  protected callbacks: EnemyCallbacks;
  protected enemyState: EnemyState = "idle";
  protected stateTimer = 0;
  protected hp: number;
  protected hitCooldown = 0;
  protected defeated = false;
  protected audio?: AudioManager;
  protected groundCollider?: Phaser.Physics.Arcade.Collider;
  protected playerCollider?: Phaser.Physics.Arcade.Collider;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    config: EnemyConfig,
    callbacks: EnemyCallbacks = {},
  ) {
    super(scene, x, y, config.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.config = config;
    this.callbacks = callbacks;
    this.hp = config.hp;
    this.audio = scene.game.registry.get("audio") as AudioManager | undefined;

    this.setOrigin(0.5, 1).setDepth(5);
    this.body.setSize(this.width * config.bodyWidthFraction, this.height * config.bodyHeightFraction);
    this.body.setAllowGravity(config.gravity);
    this.setCollideWorldBounds(false);

    this.setState("patrol");
  }

  /** Register collisions with the player and ground. */
  registerCollisions(
    player: Phaser.Physics.Arcade.Sprite,
    ground: Phaser.Physics.Arcade.StaticGroup,
  ): void {
    this.groundCollider = this.scene.physics.add.collider(this, ground);
    this.playerCollider = this.scene.physics.add.collider(
      player,
      this,
      (playerObj, enemyObj) => this.handlePlayerCollision(playerObj as Phaser.Physics.Arcade.Sprite, enemyObj as Phaser.Physics.Arcade.Sprite),
    );
  }

  /** Transition to a new state (if supported). */
  protected changeState(newState: EnemyState): void {
    if (newState === this.enemyState) return;
    if (!this.config.supportedStates.includes(newState) && newState !== "defeat") return;
    const old = this.enemyState;
    this.enemyState = newState;
    this.stateTimer = 0;
    this.callbacks.onStateChanged?.(this, newState, old);
  }

  /** Deal damage to this enemy. Returns true if defeated. */
  damage(amount: number): boolean {
    if (this.defeated) return true;
    this.hp -= amount;
    if (this.hp <= 0) {
      this.defeat();
      return true;
    }
    // Brief stun on hit.
    if (this.config.supportedStates.includes("stun")) {
      this.changeState("stun");
      this.stateTimer = this.config.stunDurationMs;
    }
    this.setTint(0xff0000);
    this.scene.time.delayedCall(150, () => this.clearTint());
    return false;
  }

  /** Put the enemy into the math-vulnerable state. */
  makeVulnerable(): void {
    if (this.config.supportedStates.includes("math_vulnerable")) {
      this.changeState("math_vulnerable");
    }
  }

  /** Called when the player answers wrong during a math interaction. */
  wrongAnswer(): void {
    this.callbacks.onWrongAnswer?.(this);
  }

  protected defeat(): void {
    if (this.defeated) return;
    this.defeated = true;
    this.changeState("defeat");
    this.audio?.playDefeat();
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.2,
      alpha: 0,
      duration: 250,
      onComplete: () => {
        this.callbacks.onDefeated?.(this);
        this.destroy();
      },
    });
  }

  private handlePlayerCollision(
    player: Phaser.Physics.Arcade.Sprite,
    _enemy: Phaser.Physics.Arcade.Sprite,
  ): void {
    if (this.defeated) return;
    const playerBody = player.body as Phaser.Physics.Arcade.Body;

    // Landing on top: bounce the player, no damage to either.
    if (playerBody.touching.down && this.enemyState !== "attack") {
      player.setVelocityY(-300);
      // Some enemies take stomp damage.
      this.onStomped();
      return;
    }

    // Side hit: damage the player.
    if (this.hitCooldown > 0) return;
    this.hitCooldown = 800;
    this.callbacks.onHitPlayer?.(this);
  }

  /** Override for enemies that can be stomped. Default: no stomp damage. */
  protected onStomped(): void {
    // Subclasses override.
  }

  update(_time: number, delta: number): void {
    if (this.defeated) return;
    if (this.hitCooldown > 0) this.hitCooldown -= delta;
    this.stateTimer += delta;

    this.onUpdateState(this.enemyState, delta);
  }

  /** Subclasses implement state-specific behaviour. */
  protected abstract onUpdateState(state: EnemyState, delta: number): void;

  destroy(fromScene?: boolean): boolean {
    if (this.scene?.scene) {
      this.groundCollider?.destroy();
      this.playerCollider?.destroy();
    }
    this.groundCollider = undefined;
    this.playerCollider = undefined;
    super.destroy(fromScene);
    return true;
  }

  get currentState(): EnemyState {
    return this.enemyState;
  }

  get isDefeated(): boolean {
    return this.defeated;
  }

  /** Play a Phaser animation if it exists and isn't already playing. */
  protected playAnimation(animKey: string): void {
    if (!this.scene?.anims?.exists(animKey)) return;
    if (this.anims.currentAnim?.key !== animKey) {
      this.play(animKey, true);
    }
  }
}
