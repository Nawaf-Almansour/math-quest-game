import Phaser from "phaser";
import type { AudioManager } from "../../audio/AudioManager.ts";

/**
 * A checkpoint flag that the player activates by overlapping it.
 * On activation, it records the player's position and any solved
 * challenge state so the scene can restore from here on death.
 *
 * Visual: a flag that raises from a down state to an up state with
 * a brief flash + audio cue.
 */
export class Checkpoint {
  private scene: Phaser.Scene;
  private sprite: Phaser.Physics.Arcade.Sprite;
  private activated = false;
  private audio?: AudioManager;
  private onActivateCb?: (checkpoint: Checkpoint) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    onActivate?: (checkpoint: Checkpoint) => void,
  ) {
    this.scene = scene;
    this.audio = scene.game.registry.get("audio") as AudioManager | undefined;
    this.onActivateCb = onActivate;

    this.sprite = scene.physics.add.staticSprite(x, y, texture);
    this.sprite.setTint(0x888888); // dim until activated
  }

  registerCollision(player: Phaser.Physics.Arcade.Sprite): void {
    this.scene.physics.add.overlap(player, this.sprite, () => {
      if (!this.activated) {
        this.activate();
      }
    });
  }

  activate(): void {
    if (this.activated) return;
    this.activated = true;
    this.sprite.clearTint();
    // Raise animation: scale up briefly.
    this.scene.tweens.add({
      targets: this.sprite,
      scaleY: 1.3,
      duration: 150,
      yoyo: true,
      ease: "cubic.out",
    });
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.7,
      duration: 400,
      yoyo: true,
    });
    this.audio?.playCorrect();
    this.onActivateCb?.(this);
  }

  get isActive(): boolean {
    return this.activated;
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  destroy(): void {
    this.sprite.destroy();
  }
}
