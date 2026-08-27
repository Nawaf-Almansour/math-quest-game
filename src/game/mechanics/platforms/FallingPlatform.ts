import Phaser from "phaser";
import { PlatformBase, type PlatformConfig } from "./PlatformBase.ts";

export interface FallingPlatformConfig extends PlatformConfig {
  /** Delay before the platform starts falling after the player lands (ms). */
  teeterDelayMs?: number;
  /** Fall speed (px/s). */
  fallSpeed?: number;
  /** Audio cue played when teetering starts. */
  onTeeter?: () => void;
  /** Audio cue played when the platform falls. */
  onFall?: () => void;
}

/**
 * A platform that teeters briefly when the player lands on it, then
 * falls away. Visual telegraph (shake + tint) warns the player before
 * the drop. After falling off-screen, the platform is destroyed.
 */
export class FallingPlatform extends PlatformBase {
  private state: "idle" | "teetering" | "falling" | "gone" = "idle";
  private teeterTimer = 0;
  private readonly teeterDelayMs: number;
  private readonly onTeeterCue?: () => void;
  private readonly onFallCue?: () => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    tileCount: number,
    config: FallingPlatformConfig,
  ) {
    super(scene, x, y, tileCount, config);
    this.teeterDelayMs = config.teeterDelayMs ?? 600;
    this.onTeeterCue = config.onTeeter;
    this.onFallCue = config.onFall;
  }

  /**
   * Override registerCollision to detect when the player lands on top
   * and trigger the teether sequence.
   */
  override registerCollision(player: Phaser.Physics.Arcade.Sprite): void {
    this.scene.physics.add.collider(player, this.group, () => {
      if (this.state === "idle") {
        this.startTeeter();
      }
    });
  }

  private startTeeter(): void {
    this.state = "teetering";
    this.teeterTimer = 0;
    // Visual telegraph: shake the tiles + tint red.
    this.flashTelegraph(0xff5555, 100);
    for (const tile of this.tiles) {
      this.scene.tweens.add({
        targets: tile,
        x: tile.x + 2,
        duration: 60,
        yoyo: true,
        repeat: -1,
      });
    }
    this.playCue(this.onTeeterCue);
  }

  private startFalling(): void {
    this.state = "falling";
    this.playCue(this.onFallCue);
    // Static bodies can't move; tween the tiles downward and destroy them.
    for (const tile of this.tiles) {
      this.scene.tweens.add({
        targets: tile,
        y: tile.y + 600,
        duration: 2000,
        ease: "cubic.in",
        onComplete: () => {
          tile.destroy();
        },
      });
    }
    this.scene.time.delayedCall(2000, () => {
      this.state = "gone";
    });
  }

  update(_time: number, delta: number): void {
    if (this.state === "teetering") {
      this.teeterTimer += delta;
      if (this.teeterTimer >= this.teeterDelayMs) {
        this.startFalling();
      }
    }
  }

  get isGone(): boolean {
    return this.state === "gone";
  }
}
