import Phaser from "phaser";
import type { PlatformConfig } from "./PlatformBase.ts";

export interface MovingPlatformConfig extends PlatformConfig {
  /** Start position. */
  x: number;
  y: number;
  /** Movement axis. */
  axis: "horizontal" | "vertical";
  /** Travel distance in px (total range). */
  distance: number;
  /** Round-trip duration in ms. */
  durationMs: number;
  /** Number of tiles wide (visual width). */
  tileCount?: number;
}

/**
 * A kinematic platform that moves back and forth between two points.
 * The player rides on top and is carried horizontally by tracking the
 * platform's per-frame delta and applying it to any rider.
 *
 * Uses a dynamic body with gravity disabled so it moves under tween
 * control while still colliding with the player.
 */
export class MovingPlatform {
  private scene: Phaser.Scene;
  private platform: Phaser.Physics.Arcade.Sprite;
  private prevX: number;

  constructor(scene: Phaser.Scene, config: MovingPlatformConfig) {
    this.scene = scene;
    const tileW = config.tileWidth ?? 64;
    const tileH = config.tileHeight ?? 24;
    const count = config.tileCount ?? 2;

    // Create a single sprite sized to the tile count.
    this.platform = scene.physics.add.sprite(config.x, config.y, config.texture);
    this.platform.setImmovable(true);
    const body = this.platform.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setFriction(0);
    this.platform.setDisplaySize(tileW * count, tileH);
    this.prevX = this.platform.x;

    // Set up the movement tween.
    const props: Phaser.Types.Tweens.TweenBuilderConfig = {
      targets: this.platform,
      duration: config.durationMs,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut",
    };
    if (config.axis === "horizontal") {
      props.x = config.x + config.distance;
    } else {
      props.y = config.y + config.distance;
    }
    scene.tweens.add(props);
  }

  /**
   * Register one-way collision with the player (land on top only).
   */
  registerCollision(player: Phaser.Physics.Arcade.Sprite): void {
    this.scene.physics.add.collider(player, this.platform, undefined, (playerObj, platObj) => {
      const p = playerObj as Phaser.Physics.Arcade.Sprite;
      const plat = platObj as Phaser.Physics.Arcade.Sprite;
      const pBody = p.body as Phaser.Physics.Arcade.Body;
      // One-way: only collide from above.
      const playerBottom = p.y + pBody.height / 2;
      const platTop = plat.y - plat.height / 2;
      return playerBottom <= platTop + 12 && pBody.velocity.y >= 0;
    });
  }

  update(_time: number, _delta: number): void {
    // Movement is handled by the tween. Rider carrying is done via carryRider().
  }

  /**
   * Call each frame with the player to carry them horizontally if standing
   * on this platform.
   */
  carryRider(player: Phaser.Physics.Arcade.Sprite): void {
    const dx = this.platform.x - this.prevX;
    const pBody = player.body as Phaser.Physics.Arcade.Body;
    const onTop =
      (pBody.blocked.down || pBody.touching.down) &&
      Math.abs(player.y + pBody.height / 2 - (this.platform.y - this.platform.height / 2)) < 8;
    if (onTop && dx !== 0) {
      player.x += dx;
    }
    this.prevX = this.platform.x;
  }

  get x(): number {
    return this.platform.x;
  }

  get y(): number {
    return this.platform.y;
  }

  destroy(): void {
    this.platform.destroy();
  }
}
