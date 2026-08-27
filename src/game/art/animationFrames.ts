import Phaser from "phaser";
import { PALETTE, type SpriteDef } from "./pixelArt.ts";

/**
 * Animation frame definitions for Math Quest.
 *
 * Each animation is defined as a set of sprite frames (character maps) that
 * are rendered to separate textures during Preload. Phaser's animation
 * manager then plays them by cycling through the frame texture keys.
 *
 * Since the project uses code-based pixel art (no binary PNGs), animation
 * frames are authored as variations of the base sprites — slight pixel
 * shifts in legs, arms, and body to create the illusion of motion.
 */

// --- Player animation frames (16x24 logical -> 32x48 texture) ------------

const PLAYER_IDLE_2: string[] = [
  "                ",
  "     kkkkkk     ",
  "    kBBBBBBk    ",
  "   kRWRRWRRWk   ",
  "   kRRWRRWRRk   ",
  "   kRAAAAAARk   ",
  "   kRAAAAAARk   ",
  "   kRAkAAkARk   ",
  "   kRAAAAAARk   ",
  "   kRAAkkAARk   ",
  "   kRRAAAARRk   ",
  "    kRRRRRRk    ",
  "    kCCCCCCk    ",
  "   kCCCCCCCCk   ",
  "   kCCCDCCCCk   ",
  "   kCCCDCCCCk   ",
  "   kCCCDCCCCk   ",
  "   kCCCDCCCCk   ",
  "   kCCCDCCCCk   ",
  "   kCCCCCCCCk   ",
  "    kCCCCCCk    ",
  "    kCC  CCk    ",
  "    BBB  BBB    ",
  "   kBBk  kBBk   ",
];

const PLAYER_RUN_1: string[] = [
  "                ",
  "     kkkkkk     ",
  "    kBBBBBBk    ",
  "   kRWRRWRRWk   ",
  "   kRRWRRWRRk   ",
  "   kRAAAAAARk   ",
  "   kRAAAAAARk   ",
  "   kRAkAAkARk   ",
  "   kRAAAAAARk   ",
  "   kRAAkkAARk   ",
  "   kRRAAAARRk   ",
  "    kRRRRRRk    ",
  "    kCCCCCCk    ",
  "   kCCCCCCCCk   ",
  "   kCCCDCCCCk   ",
  "  kCCCDCCCCCk   ",
  "  kCCCDCCCCCk   ",
  "  kCCCDCCCCk    ",
  "   kCCCCCCCk    ",
  "   kCCCCCCk     ",
  "    kCCCCk      ",
  "    kCC k       ",
  "    BBB kBBk    ",
  "   kBBk   kBk   ",
];

const PLAYER_RUN_2: string[] = [
  "                ",
  "     kkkkkk     ",
  "    kBBBBBBk    ",
  "   kRWRRWRRWk   ",
  "   kRRWRRWRRk   ",
  "   kRAAAAAARk   ",
  "   kRAAAAAARk   ",
  "   kRAkAAkARk   ",
  "   kRAAAAAARk   ",
  "   kRAAkkAARk   ",
  "   kRRAAAARRk   ",
  "    kRRRRRRk    ",
  "    kCCCCCCk    ",
  "   kCCCCCCCCk   ",
  "   kCCCDCCCCk   ",
  "   kCCCDCCCCk   ",
  "    kCCCDCCk    ",
  "    kCCCDCCk    ",
  "   kCCCCCCCk    ",
  "  kCCCCCCCk     ",
  "  kCCCCCk       ",
  "  kCC k         ",
  "  kBBk BBB      ",
  "  kBk  kBBk     ",
];

const PLAYER_JUMP: string[] = [
  "                ",
  "     kkkkkk     ",
  "    kBBBBBBk    ",
  "   kRWRRWRRWk   ",
  "   kRRWRRWRRk   ",
  "   kRAAAAAARk   ",
  "   kRAAAAAARk   ",
  "   kRAkAAkARk   ",
  "   kRAAAAAARk   ",
  "   kRAAkkAARk   ",
  "   kRRAAAARRk   ",
  "    kRRRRRRk    ",
  "    kCCCCCCk    ",
  "   kCCCCCCCCk   ",
  "  kCCCDCCCCCk   ",
  " kCCCDCCCCCCk   ",
  "  kCCCDCCCCk    ",
  "   kCCCDCCk     ",
  "   kCCCCCk      ",
  "   kCCCCk       ",
  "    kCCk        ",
  "   kCC k        ",
  "   kBBk kBBk    ",
  "   kkk  kBBk    ",
];

const PLAYER_FALL: string[] = [
  "                ",
  "     kkkkkk     ",
  "    kBBBBBBk    ",
  "   kRWRRWRRWk   ",
  "   kRRWRRWRRk   ",
  "   kRAAAAAARk   ",
  "   kRAAAAAARk   ",
  "   kRAkAAkARk   ",
  "   kRAAAAAARk   ",
  "   kRAAkkAARk   ",
  "   kRRAAAARRk   ",
  "    kRRRRRRk    ",
  "    kCCCCCCk    ",
  "   kCCCCCCCCk   ",
  "  kCCCDCCCCCk   ",
  "  kCCCDCCCCCk   ",
  "  kCCCDCCCCCk   ",
  "  kCCCDCCCCCk   ",
  "   kCCCCCCCk    ",
  "   kCCCCCCk     ",
  "   kCC  CCk     ",
  "   kC    Ck     ",
  "   kBB  BBk     ",
  "   kBBk kBBk    ",
];

const PLAYER_DASH: string[] = [
  "                ",
  "      kkkkk     ",
  "     kBBBBBBk   ",
  "    kRWRRWRRWk  ",
  "    kRRWRRWRRk  ",
  "    kRAAAAAARk  ",
  "    kRAAAAAARk  ",
  "    kRAkAAkARk  ",
  "    kRAAAAAARk  ",
  "    kRAAkkAARk  ",
  "    kRRAAAARRk  ",
  "     kRRRRRRk   ",
  "     kCCCCCCk   ",
  "    kCCCCCCCCk  ",
  "   kCCCDCCCCCk  ",
  "  kCCCDCCCCCCk  ",
  "  kCCCDCCCCCk   ",
  "   kCCCDCCCk    ",
  "    kCCCCCk     ",
  "    kCCCCk      ",
  "    kCCCk       ",
  "    kCCk        ",
  "    kBBk        ",
  "    kBBk        ",
];

// --- Enemy animation frames -----------------------------------------------

const CRITTER_WALK_1: string[] = [
  "                ",
  "                ",
  "      kkkk      ",
  "    kkxxxxkk    ",
  "   kxxxxxxxxk   ",
  "  kxxGGxxGGxxk  ",
  "  kxxGkxxkGxxk  ",
  "  kxxxxxxxxxxk  ",
  "  kxxxxxxxxxxk  ",
  "  kxxxxxxxxxxk  ",
  "   kxxxxxxxxk   ",
  "   kxxxxxxxxk   ",
  "    kkxxxxkk    ",
  "   BB  BB  BB   ",
  "  kBBk kBBk kBk ",
  "  kkk  kkk  kkk ",
];

const CRITTER_WALK_2: string[] = [
  "                ",
  "                ",
  "      kkkk      ",
  "    kkxxxxkk    ",
  "   kxxxxxxxxk   ",
  "  kxxGGxxGGxxk  ",
  "  kxxGkxxkGxxk  ",
  "  kxxxxxxxxxxk  ",
  "  kxxxxxxxxxxk  ",
  "  kxxxxxxxxxxk  ",
  "   kxxxxxxxxk   ",
  "   kxxxxxxxxk   ",
  "    kkxxxxkk    ",
  "  kBB  BB  BBk  ",
  " kBBk kBBk  BBk ",
  " kkk  kkk   kkk ",
];

const CRITTER_ATTACK: string[] = [
  "                ",
  "                ",
  "      kkkk      ",
  "    kkxxxxkk    ",
  "   kxxxxxxxxk   ",
  "  kxGGGGGGGGxk  ",
  "  kxGkGGGGkGxk  ",
  "  kxxxxxxxxxxk  ",
  "  kxxxxxxxxxxk  ",
  "  kxxxxxxxxxxk  ",
  "   kxxxxxxxxk   ",
  "   kxxxxxxxxk   ",
  "    kkxxxxkk    ",
  "   BB  BB  BB   ",
  "  kBBk kBBk kBk ",
  "  kkk  kkk  kkk ",
];

export const ANIMATION_FRAMES: SpriteDef[] = [
  { key: "player_idle_2", scale: 2, rows: PLAYER_IDLE_2 },
  { key: "player_run_1", scale: 2, rows: PLAYER_RUN_1 },
  { key: "player_run_2", scale: 2, rows: PLAYER_RUN_2 },
  { key: "player_jump", scale: 2, rows: PLAYER_JUMP },
  { key: "player_fall", scale: 2, rows: PLAYER_FALL },
  { key: "player_dash", scale: 2, rows: PLAYER_DASH },
  { key: "critter_walk_1", scale: 2, rows: CRITTER_WALK_1 },
  { key: "critter_walk_2", scale: 2, rows: CRITTER_WALK_2 },
  { key: "critter_attack", scale: 2, rows: CRITTER_ATTACK },
];

/** Renders all animation frame textures into the scene's texture manager. */
export function generateAnimationTextures(scene: Phaser.Scene): void {
  const graphics = scene.make.graphics({ x: 0, y: 0 });

  for (const sprite of ANIMATION_FRAMES) {
    const width = sprite.rows[0].length;
    graphics.clear();

    sprite.rows.forEach((row, y) => {
      if (row.length !== width) {
        throw new Error(`Sprite "${sprite.key}" row ${y} is ${row.length} px wide, expected ${width}.`);
      }
      for (let x = 0; x < row.length; x++) {
        const color = PALETTE[row[x]];
        if (!color) continue;
        graphics.fillStyle(Phaser.Display.Color.HexStringToColor(color).color, 1);
        graphics.fillRect(x * sprite.scale, y * sprite.scale, sprite.scale, sprite.scale);
      }
    });

    graphics.generateTexture(sprite.key, width * sprite.scale, sprite.rows.length * sprite.scale);
  }

  graphics.destroy();
}

/** Phaser animation key constants. */
export const AnimKey = {
  PLAYER_IDLE: "player_idle",
  PLAYER_RUN: "player_run",
  PLAYER_JUMP: "player_jump",
  PLAYER_FALL: "player_fall",
  PLAYER_DASH: "player_dash",
  CRITTER_WALK: "critter_walk",
  CRITTER_ATTACK: "critter_attack",
} as const;

export type AnimationKey = (typeof AnimKey)[keyof typeof AnimKey];

/**
 * Creates all Phaser animations from the generated frame textures.
 * Call once during Preload after `generateAnimationTextures`.
 */
export function createAnimations(scene: Phaser.Scene): void {
  // Player idle: breathe between the two idle frames.
  scene.anims.create({
    key: AnimKey.PLAYER_IDLE,
    frames: [
      { key: "player" },
      { key: "player_idle_2" },
    ],
    frameRate: 2,
    repeat: -1,
  });

  // Player run: cycle through run frames.
  scene.anims.create({
    key: AnimKey.PLAYER_RUN,
    frames: [
      { key: "player_run_1" },
      { key: "player_run_2" },
    ],
    frameRate: 10,
    repeat: -1,
  });

  // Player jump: single frame.
  scene.anims.create({
    key: AnimKey.PLAYER_JUMP,
    frames: [{ key: "player_jump" }],
    frameRate: 1,
  });

  // Player fall: single frame.
  scene.anims.create({
    key: AnimKey.PLAYER_FALL,
    frames: [{ key: "player_fall" }],
    frameRate: 1,
  });

  // Player dash: single frame.
  scene.anims.create({
    key: AnimKey.PLAYER_DASH,
    frames: [{ key: "player_dash" }],
    frameRate: 1,
  });

  // Critter walk.
  scene.anims.create({
    key: AnimKey.CRITTER_WALK,
    frames: [
      { key: "critter" },
      { key: "critter_walk_1" },
      { key: "critter_walk_2" },
    ],
    frameRate: 8,
    repeat: -1,
  });

  // Critter attack.
  scene.anims.create({
    key: AnimKey.CRITTER_ATTACK,
    frames: [{ key: "critter_attack" }],
    frameRate: 1,
  });
}
