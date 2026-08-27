import Phaser from "phaser";

/**
 * Shared configuration for all platform types.
 * Each platform type extends this with its own behaviour-specific fields.
 */
export interface PlatformConfig {
  /** Texture key to use for the platform tiles. */
  texture: string;
  /** Tile size in px (defaults to 64x24 matching `platformTile`). */
  tileWidth?: number;
  tileHeight?: number;
}

/**
 * Base class for special platform mechanics.
 *
 * Subclasses implement `onPlayerLanded()` and `update()` to define their
 * behaviour. The base handles:
 *   - creating a row of tile sprites from a config,
 *   - registering a one-way collider with the player (player can jump up
 *     through from below and land on top),
 *   - visual telegraph hooks (flash/tween),
 *   - audio cue hooks.
 *
 * One-way collision is achieved by checking the player's previous bottom
 * edge was above the platform's top before allowing collision.
 */
export abstract class PlatformBase {
  protected scene: Phaser.Scene;
  protected group: Phaser.Physics.Arcade.StaticGroup;
  protected tiles: Phaser.Physics.Arcade.Sprite[] = [];
  protected config: PlatformConfig;
  protected tileWidth: number;
  protected tileHeight: number;
  protected collider?: Phaser.Physics.Arcade.Collider;

  constructor(scene: Phaser.Scene, x: number, y: number, tileCount: number, config: PlatformConfig) {
    this.scene = scene;
    this.config = config;
    this.tileWidth = config.tileWidth ?? 64;
    this.tileHeight = config.tileHeight ?? 24;
    this.group = scene.physics.add.staticGroup();

    for (let i = 0; i < tileCount; i++) {
      const tx = x + i * this.tileWidth;
      const tile = this.group.create(tx, y, config.texture) as Phaser.Physics.Arcade.Sprite;
      this.tiles.push(tile);
    }
  }

  /**
   * Register one-way collision with the player: the player only collides
   * when falling onto the top of the platform.
   */
  registerCollision(player: Phaser.Physics.Arcade.Sprite): void {
    this.collider = this.scene.physics.add.collider(player, this.group, undefined, (playerObj, platformObj) => {
      const p = playerObj as Phaser.Physics.Arcade.Sprite;
      const plat = platformObj as Phaser.Physics.Arcade.Sprite;
      const pBody = p.body as Phaser.Physics.Arcade.Body;
      // One-way: only collide if player's bottom is near the platform's top
      // and the player is falling.
      const playerBottom = p.y + pBody.height / 2;
      const platTop = plat.y - plat.height / 2;
      return playerBottom <= platTop + 8 && pBody.velocity.y >= 0;
    });
  }

  /** Visual telegraph: a brief flash tween on all tiles. */
  protected flashTelegraph(color: number, durationMs: number): void {
    for (const tile of this.tiles) {
      this.scene.tweens.add({
        targets: tile,
        duration: durationMs,
        yoyo: true,
        repeat: 0,
        onStart: () => tile.setTint(color),
        onComplete: () => tile.clearTint(),
      });
    }
  }

  /** Audio cue hook — scenes can pass an AudioManager callback. */
  protected playCue(cue?: () => void): void {
    cue?.();
  }

  /** Per-frame update — subclasses override. */
  abstract update(time: number, delta: number): void;

  destroy(): void {
    // Destroy the collider immediately so the physics world no longer
    // processes collisions against this group.
    if (this.scene?.scene) this.collider?.destroy();
    this.collider = undefined;
    // Disable all tile bodies so that any in-flight collision loop
    // (World.collideSpriteVsGroup) short-circuits on !bodyB.enable
    // instead of calling group.contains() on a destroyed group.
    for (const tile of this.tiles) {
      const body = tile.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) body.enable = false;
    }
    // Defer group + tile destruction to after the current physics step.
    // Destroying a StaticPhysicsGroup synchronously inside a collision
    // callback nulls group.children; the collision loop's subsequent
    // group.contains() call then crashes.
    this.scene?.time?.delayedCall(0, () => {
      for (const tile of this.tiles) tile.destroy();
      this.group.destroy();
    });
  }

  get x(): number {
    return this.tiles[0]?.x ?? 0;
  }

  get y(): number {
    return this.tiles[0]?.y ?? 0;
  }
}
