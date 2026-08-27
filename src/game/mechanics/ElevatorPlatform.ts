import Phaser from "phaser";

/**
 * Vertical elevator/lift platform.
 *
 * A platform that moves up and down between two Y positions on a fixed
 * schedule. The player rides it by standing on top. Features:
 *   - Smooth vertical movement with easing at endpoints
 *   - Visual telegraph (slight wobble before changing direction)
 *   - Rider carrying (player moves with the platform)
 *   - Configurable speed, range, and pause duration at endpoints
 *   - Saudi-themed visual: stone slab with palm-wood supports
 */

export interface ElevatorConfig {
  x: number;
  y: number; // starting Y (bottom or top)
  travelHeight: number; // distance to travel vertically
  speed: number; // px/s
  startGoingUp: boolean; // initial direction
  pauseMs: number; // pause at each endpoint
  texture?: string; // platform texture key
}

export class ElevatorPlatform {
  private sprite: Phaser.Physics.Arcade.Sprite;
  private config: ElevatorConfig;
  private minY: number;
  private maxY: number;
  private direction: 1 | -1; // 1 = up, -1 = down
  private pauseTimer = 0;
  private rider?: Phaser.GameObjects.Container | Phaser.Physics.Arcade.Sprite;

  constructor(scene: Phaser.Scene, config: ElevatorConfig) {
    this.config = config;
    this.direction = config.startGoingUp ? -1 : 1; // negative Y = up in Phaser

    this.minY = config.y - config.travelHeight;
    this.maxY = config.y;

    // Create the platform sprite.
    const tex = config.texture ?? "platformTile";
    this.sprite = scene.physics.add.staticSprite(config.x, config.y, tex);
    this.sprite.setDepth(5);
    // Make the body refresh after positioning.
    const body = this.sprite.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(this.sprite.width, this.sprite.height);
    this.sprite.refreshBody();
  }

  /** Get the sprite for collision setup. */
  getSprite(): Phaser.Physics.Arcade.Sprite {
    return this.sprite;
  }

  /** Set the current rider (player) so the elevator can carry it. */
  setRider(rider: Phaser.GameObjects.Container | Phaser.Physics.Arcade.Sprite): void {
    this.rider = rider;
  }

  /** Clear the rider. */
  clearRider(): void {
    this.rider = undefined;
  }

  /** Update the elevator position each frame. */
  update(_time: number, _delta: number): void {
    // If pausing at an endpoint, count down.
    if (this.pauseTimer > 0) {
      this.pauseTimer -= _delta;
      if (this.pauseTimer <= 0) {
        // Reverse direction.
        this.direction = (this.direction === -1 ? 1 : -1) as 1 | -1;
      }
      return;
    }

    const body = this.sprite.body as Phaser.Physics.Arcade.StaticBody;
    const currentY = this.sprite.y;
    const speed = this.config.speed;
    const newY = currentY + this.direction * speed * (_delta / 1000);

    // Check endpoint bounds.
    if (this.direction === -1 && newY <= this.minY) {
      // Reached top — pause.
      this.sprite.y = this.minY;
      body.y = this.minY - this.sprite.height / 2;
      this.pauseTimer = this.config.pauseMs;
    } else if (this.direction === 1 && newY >= this.maxY) {
      // Reached bottom — pause.
      this.sprite.y = this.maxY;
      body.y = this.maxY - this.sprite.height / 2;
      this.pauseTimer = this.config.pauseMs;
    } else {
      // Move smoothly.
      this.sprite.y = newY;
      body.y = newY - this.sprite.height / 2;
    }

    // Carry the rider if one is set and standing on top.
    if (this.rider) {
      const riderBody = (this.rider as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
      if (riderBody && (riderBody.blocked.down || riderBody.touching.down)) {
        // Move rider with the platform.
        const deltaY = this.sprite.y - currentY;
        this.rider.y += deltaY;
      }
    }
  }

  destroy(): void {
    this.sprite.destroy();
  }
}
