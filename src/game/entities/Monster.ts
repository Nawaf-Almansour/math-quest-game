import Phaser from "phaser";
import type { MathQuestion } from "../../math/types.ts";
import { AnswerPlatforms } from "../mechanics/AnswerPlatforms.ts";
import type { AudioManager } from "../../audio/AudioManager.ts";

export interface MonsterCallbacks {
  onDefeated: (monster: Monster) => void;
  onHit: (monster: Monster) => void;
  onWrongAnswer: (monster: Monster) => void;
}

/**
 * A desert critter that patrols a horizontal range and carries a math
 * question. Floating answer platforms hover above it; the player must jump
 * onto the platform holding the correct answer to defeat it. Touching the
 * critter from the side costs the player a life.
 */
export class Monster extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly patrolMin: number;
  private readonly patrolMax: number;
  private readonly speed: number;
  private readonly callbacks: MonsterCallbacks;
  private answerPlatforms: AnswerPlatforms;
  private defeated = false;
  private hitCooldown = 0;
  private groundCollider?: Phaser.Physics.Arcade.Collider;
  private playerCollider?: Phaser.Physics.Arcade.Collider;
  private audio?: AudioManager;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    question: MathQuestion,
    patrolRange: number,
    callbacks: MonsterCallbacks,
  ) {
    super(scene, x, y, "critter");
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 1).setDepth(5);
    this.body.setSize(this.width * 0.7, this.height * 0.7);
    this.body.setOffset(this.width * 0.15, this.height * 0.3);
    this.setCollideWorldBounds(false);
    this.body.setAllowGravity(true);

    this.callbacks = callbacks;
    this.speed = 75;
    this.audio = scene.game.registry.get("audio") as AudioManager | undefined;
    this.patrolMin = x - patrolRange;
    this.patrolMax = x + patrolRange;
    this.setVelocityX(this.speed);

    // Answer platforms float above the critter, low enough for the player's
    // jump (~98px at JUMP_VELOCITY -420 / gravity 900) to comfortably reach.
    const platformY = y - this.height - 60;
    const platformXStart = x;
    this.answerPlatforms = new AnswerPlatforms(scene, question, platformY, platformXStart, 130, {
      onCorrect: () => this.defeat(),
      onIncorrect: () => {
        if (this.defeated) return;
        this.callbacks.onWrongAnswer(this);
      },
    });
  }

  registerCollisions(
    player: Phaser.Physics.Arcade.Sprite,
    ground: Phaser.Physics.Arcade.StaticGroup,
  ): void {
    this.groundCollider = this.scene.physics.add.collider(this, ground);
    this.answerPlatforms.registerCollision(player);
    // Solid collider: the player can't walk through the monster. Landing on
    // top is a safe stomp (bounce); hitting it from the side damages the
    // player. This avoids the pass-through overlap edge cases entirely.
    this.playerCollider = this.scene.physics.add.collider(
      player,
      this,
      (playerObj, monsterObj) => this.handlePlayerCollision(playerObj as Phaser.Physics.Arcade.Sprite, monsterObj as Phaser.Physics.Arcade.Sprite),
    );
  }

  private handlePlayerCollision(
    player: Phaser.Physics.Arcade.Sprite,
    _monster: Phaser.Physics.Arcade.Sprite,
  ): void {
    if (this.defeated) return;
    const playerBody = player.body as Phaser.Physics.Arcade.Body;
    // Landing on top of the monster: safe bounce, no damage. Only the
    // answer-platform logic above can defeat the monster.
    if (playerBody.touching.down) {
      player.setVelocityY(-300);
      return;
    }
    // Side hit: damage the player.
    if (this.hitCooldown > 0) return;
    this.hitCooldown = 800;
    this.callbacks.onHit(this);
  }

  private defeat(): void {
    if (this.defeated) return;
    this.defeated = true;
    this.answerPlatforms.destroy();
    this.audio?.playDefeat();
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.2,
      alpha: 0,
      duration: 250,
      onComplete: () => {
        this.callbacks.onDefeated(this);
        this.destroy();
      },
    });
  }

  update(_time: number, deltaMs: number): void {
    if (this.defeated) return;
    if (this.hitCooldown > 0) this.hitCooldown -= deltaMs;

    if (this.x <= this.patrolMin && this.body.velocity.x < 0) {
      this.setVelocityX(this.speed);
      this.setFlipX(false);
    } else if (this.x >= this.patrolMax && this.body.velocity.x > 0) {
      this.setVelocityX(-this.speed);
      this.setFlipX(true);
    }
  }

  destroy(fromScene?: boolean): boolean {
    // Colliders/answer platforms must be torn down before the sprite itself
    // is destroyed, otherwise Phaser tries to access a null scene. Guard
    // against a scene that has already shut down.
    if (this.scene) {
      this.groundCollider?.destroy();
      this.playerCollider?.destroy();
    }
    this.groundCollider = undefined;
    this.playerCollider = undefined;
    this.answerPlatforms.destroy();
    super.destroy(fromScene);
    return true;
  }
}
