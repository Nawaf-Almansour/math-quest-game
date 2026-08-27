import Phaser from "phaser";
import type { AudioManager } from "../../audio/AudioManager.ts";
import { burstParticles, popText } from "../systems/Feedback.ts";

export interface SecretCallbacks {
  onCollected?: (secret: Secret) => void;
}

/**
 * A secret collectible or hidden block.
 *
 * Secret types:
 *   - hidden_block: invisible until touched from below (like Mario ? blocks),
 *     reveals a coin or power-up.
 *   - collectible: a special collectible item (star, gem) that's visible
 *     but hidden in a hard-to-reach spot.
 *   - secret_area: a trigger zone that reveals a reward when entered.
 */
export class Secret {
  private scene: Phaser.Scene;
  private type: "hidden_block" | "collectible" | "secret_area";
  private sprite: Phaser.Physics.Arcade.Sprite;
  private reward: number;
  private callbacks: SecretCallbacks;
  private collected = false;
  private audio?: AudioManager;
  private visual?: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    type: "hidden_block" | "collectible" | "secret_area",
    reward: number,
    callbacks?: SecretCallbacks,
  ) {
    this.scene = scene;
    this.type = type;
    this.reward = reward;
    this.callbacks = callbacks ?? {};
    this.audio = scene.game.registry.get("audio") as AudioManager | undefined;

    if (type === "secret_area") {
      // Secret area is a trigger zone — use an invisible body.
      this.sprite = scene.physics.add.sprite(x, y, "particle");
      this.sprite.setDisplaySize(64, 64);
      this.sprite.setVisible(false);
      (this.sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      this.sprite.setImmovable(true);
    } else if (type === "hidden_block") {
      // Hidden block is invisible until hit from below.
      this.sprite = scene.physics.add.staticSprite(x, y, "questionBlock");
      this.sprite.setAlpha(0); // invisible until revealed
      this.sprite.setVisible(false);
    } else {
      // Collectible: visible, sparkly.
      this.sprite = scene.physics.add.staticSprite(x, y, "coin");
      this.sprite.setTint(0xffd700); // gold
      // Sparkle effect.
      scene.tweens.add({
        targets: this.sprite,
        scaleX: 1.2,
        scaleY: 1.2,
        duration: 600,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
    }
  }

  /** Register overlap/collision with the player. */
  registerInteraction(player: Phaser.Physics.Arcade.Sprite): void {
    if (this.type === "hidden_block") {
      // Hit from below: the player jumps up into the block.
      this.scene.physics.add.collider(player, this.sprite, () => {
        const playerBody = player.body as Phaser.Physics.Arcade.Body;
        if (playerBody.touching.up && !this.collected) {
          this.reveal();
        }
      });
    } else {
      // Collectible / secret area: overlap.
      this.scene.physics.add.overlap(player, this.sprite, () => {
        if (!this.collected) {
          this.collect();
        }
      });
    }
  }

  private reveal(): void {
    this.collected = true;
    this.sprite.setVisible(true);
    this.sprite.setAlpha(1);
    this.audio?.playLucky();
    this.audio?.playSecretReveal();
    burstParticles(this.scene, this.sprite.x, this.sprite.y, "particle", 12, 200, 0xf2c76a);
    popText(this.scene, this.sprite.x, this.sprite.y - 20, `Secret! +${this.reward}`, "#facc15");
    this.callbacks.onCollected?.(this);
    // Hide the block after revealing the reward.
    this.scene.time.delayedCall(500, () => {
      this.sprite.setVisible(false);
    });
  }

  private collect(): void {
    this.collected = true;
    this.audio?.playCoin();
    burstParticles(this.scene, this.sprite.x, this.sprite.y, "particle", 10, 180, 0xffd700);
    popText(this.scene, this.sprite.x, this.sprite.y - 10, `+${this.reward}`, "#facc15");
    this.callbacks.onCollected?.(this);
    this.sprite.destroy();
  }

  get isCollected(): boolean {
    return this.collected;
  }

  get secretType(): string {
    return this.type;
  }

  get rewardAmount(): number {
    return this.reward;
  }

  destroy(): void {
    this.sprite.destroy();
    this.visual?.destroy();
  }
}
