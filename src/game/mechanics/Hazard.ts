import Phaser from "phaser";
import type { HazardType } from "../levels/LevelData.ts";

export interface HazardCallbacks {
  onPlayerHit?: (hazard: Hazard) => void;
}

/**
 * A hazard zone that damages the player on contact.
 *
 * Hazard types:
 *   - spikes: instant damage, player respawns
 *   - lava: instant damage + slow sink visual
 *   - water: slows movement, gradual damage
 *   - sand: slows movement, no damage (impediment only)
 *
 * Hazards are implemented as invisible physics bodies with a visual
 * overlay. The scene registers overlap with the player.
 */
export class Hazard {
  private scene: Phaser.Scene;
  private type: HazardType;
  private body: Phaser.Physics.Arcade.Sprite;
  private callbacks: HazardCallbacks;
  private visual: Phaser.GameObjects.Rectangle;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    type: HazardType,
    callbacks?: HazardCallbacks,
  ) {
    this.scene = scene;
    this.type = type;
    this.callbacks = callbacks ?? {};

    // Visual representation.
    const color = this.getColor();
    this.visual = scene.add.rectangle(x, y, width, height, color, 0.7).setDepth(-5);

    // Invisible physics body for overlap detection.
    this.body = scene.physics.add.sprite(x, y, "particle");
    this.body.setDisplaySize(width, height);
    this.body.setVisible(false);
    const body = this.body.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    this.body.setImmovable(true);
    body.setFriction(0);

    // Add visual telegraph for spikes.
    if (type === "spikes") {
      this.drawSpikes(x, y, width, height);
    }
  }

  private getColor(): number {
    switch (this.type) {
      case "spikes":
        return 0x888888;
      case "lava":
        return 0xff4500;
      case "water":
        return 0x4488cc;
      case "sand":
        return 0xddcc88;
    }
  }

  /** Draws spike triangles on top of the hazard zone. */
  private drawSpikes(x: number, y: number, width: number, _height: number): void {
    const spikeCount = Math.floor(width / 16);
    const graphics = this.scene.add.graphics();
    graphics.fillStyle(0x999999, 1);
    graphics.lineStyle(1, 0x444444, 1);
    for (let i = 0; i < spikeCount; i++) {
      const sx = x - width / 2 + i * 16 + 8;
      const sy = y;
      graphics.beginPath();
      graphics.moveTo(sx - 6, sy + 8);
      graphics.lineTo(sx, sy - 8);
      graphics.lineTo(sx + 6, sy + 8);
      graphics.closePath();
      graphics.fillPath();
      graphics.strokePath();
    }
    graphics.setDepth(-4);
  }

  /** Register overlap with the player. */
  registerOverlap(player: Phaser.Physics.Arcade.Sprite): void {
    this.scene.physics.add.overlap(player, this.body, () => {
      this.callbacks.onPlayerHit?.(this);
    });
  }

  update(_time: number, _delta: number): void {
    // Water/sand could apply slow effects here in a full implementation.
    // Lava could have a bubbling animation.
  }

  get hazardType(): HazardType {
    return this.type;
  }

  destroy(): void {
    this.visual.destroy();
    this.body.destroy();
  }
}
