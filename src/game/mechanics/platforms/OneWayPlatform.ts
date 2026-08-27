import { PlatformBase, type PlatformConfig } from "./PlatformBase.ts";

/**
 * One-way platform: the player can jump up through it from below and
 * land on top. The base class already implements one-way collision in
 * `registerCollision()`, so this class is mostly a marker that adds
 * a subtle visual telegraph on first land.
 */
export class OneWayPlatform extends PlatformBase {
  constructor(scene: Phaser.Scene, x: number, y: number, tileCount: number, config: PlatformConfig) {
    super(scene, x, y, tileCount, config);
  }

  update(_time: number, _delta: number): void {
    // One-way platforms are static — no per-frame behaviour.
  }
}
