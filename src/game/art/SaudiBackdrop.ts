import Phaser from "phaser";
import { PALETTE } from "../art/pixelArt.ts";

/**
 * Saudi-themed decorative backdrop for Math Quest.
 *
 * Generates procedural pixel-art textures for:
 *   - Sand dunes (rolling desert hills)
 *   - Rocky mountains (Hijaz/Asir style)
 *   - Palm trees (Nakheel)
 *   - Mud-brick buildings (traditional Najdi architecture)
 *
 * These are rendered as static background elements with parallax
 * scroll factors to create depth.
 */

/** Render a pixel-art sprite from a character map into a texture. */
function renderSprite(scene: Phaser.Scene, key: string, rows: string[], scale: number): void {
  const width = rows[0].length;
  const graphics = scene.make.graphics({ x: 0, y: 0 });
  graphics.clear();
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = PALETTE[row[x]];
      if (!color) continue;
      graphics.fillStyle(Phaser.Display.Color.HexStringToColor(color).color, 1);
      graphics.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  graphics.generateTexture(key, width * scale, rows.length * scale);
  graphics.destroy();
}

// --- Sprite definitions ---------------------------------------------------

// Sand dune: wide rolling hill shape. 32x16 -> 128x64.
const DUNE_ROWS = [
  "                                ",
  "                                ",
  "                                ",
  "          rrrrrrrrrrrr          ",
  "       rrxxxxxxxxxxxxrrr        ",
  "     rxxxxxxxxxxxxxxxxxxxr      ",
  "   rxxxxxxxxxxxxxxxxxxxxxxxr    ",
  "  rxxxxxxxxxxxxxxxxxxxxxxxxxxr  ",
  " rxxxxxxxxxxxxxxxxxxxxxxxxxxxxxr",
  "rxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx".substring(0, 32),
  "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx".substring(0, 32),
  "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx".substring(0, 32),
  "rrrrxxxxxxxxxxxxxxxxxxxxxxxxrrrrr".substring(0, 32),
  "  rrrrrrrrrrrrrrrrrrrrrrrrrrrrr  ",
  "                                ",
];

// Rocky mountain: jagged peaks. 32x24 -> 128x96.
const MOUNTAIN_ROWS = [
  "                                ",
  "                                ",
  "               ss               ",
  "              stts              ",
  "             ststts             ",
  "            stssttts            ",
  "           ststtsttts           ",
  "          ststtsttttts          ",
  "         ststtstttsttts         ",
  "        ststtstttsstttts        ",
  "       sststtstttssstttts       ",
  "      ssststtstttssstttttts     ",
  "     sssststtstttsssttttttts    ",
  "    ssssststtstttssstttttttts   ",
  "   sssssststtstttsssttttttttts  ",
  "  sssssststtstttssstttttttttts  ",
  " sssssststtstttssstttttttttttts ",
  "sssssststtstttsssttttttttttttts ",
  "tttttttttttttttttttttttttttttttt".substring(0, 32),
  "tttttttttttttttttttttttttttttttt".substring(0, 32),
  "tttttttttttttttttttttttttttttttt".substring(0, 32),
  "tttttttttttttttttttttttttttttttt".substring(0, 32),
  "tttttttttttttttttttttttttttttttt".substring(0, 32),
  "tttttttttttttttttttttttttttttttt".substring(0, 32),
];

// Palm tree: trunk + fronds. 16x24 -> 48x72.
const PALM_ROWS = [
  "                ",
  "     o o o      ",
  "   oooo oooo    ",
  "  ooooo ooooo   ",
  " oooooo oooooo  ",
  "  ooooo ooooo   ",
  "   oooo oooo    ",
  "     o o o      ",
  "       e        ",
  "       e        ",
  "       e        ",
  "       e        ",
  "       e        ",
  "       e        ",
  "       e        ",
  "       e        ",
  "       e        ",
  "       e        ",
  "       e        ",
  "      eee       ",
  "     eeeee      ",
  "    eeeeee      ",
  "   eeeeeee      ",
  "  eeeeeeee      ",
];

// Mud-brick building: Najdi style with triangular crenellations. 20x24 -> 80x96.
const BUILDING_ROWS = [
  "                    ",
  "    s s s s s s     ",
  "   sssssssssssss    ",
  "  sssssssssssssss   ",
  " sssssssssssssssss  ",
  " sssssssssssssssss  ",
  " ststststststststs  ",
  " ststststststststs  ",
  " ststststststststs  ",
  " ststststststststs  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " stst  ststst  sts  ",
  " sssssssssssssssss  ",
  " sssssssssssssssss  ",
  " sssssssssssssssss  ",
];

/** Generate all backdrop textures. Call during Preload. */
export function generateBackdropTextures(scene: Phaser.Scene): void {
  renderSprite(scene, "sandDune", DUNE_ROWS, 4);
  renderSprite(scene, "rockyMountain", MOUNTAIN_ROWS, 4);
  renderSprite(scene, "palmTree", PALM_ROWS, 3);
  renderSprite(scene, "mudBuilding", BUILDING_ROWS, 4);
}

/**
 * Saudi-themed parallax backdrop. Renders layers of decorative elements
 * at different scroll factors for depth:
 *   - Far: rocky mountains (scrollFactor 0.1)
 *   - Mid: sand dunes (scrollFactor 0.3)
 *   - Near: palm trees + mud buildings (scrollFactor 0.5)
 */
export class SaudiBackdrop {
  private scene: Phaser.Scene;
  private elements: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, worldWidth: number) {
    this.scene = scene;
    this.build(worldWidth);
  }

  private build(worldWidth: number): void {
    const height = this.scene.scale.height;

    // --- Far layer: mountains ---
    const mountainSpacing = 300;
    for (let x = -100; x < worldWidth + 200; x += mountainSpacing) {
      const m = this.scene.add
        .image(x, height * 0.55, "rockyMountain")
        .setOrigin(0, 1)
        .setDepth(-50)
        .setScrollFactor(0.1)
        .setAlpha(0.6);
      // Slight randomization in tint.
      m.setTint(0xb0b0b0);
      this.elements.push(m);
    }

    // --- Mid layer: sand dunes ---
    const duneSpacing = 200;
    for (let x = -50; x < worldWidth + 100; x += duneSpacing) {
      const d = this.scene.add
        .image(x, height * 0.72, "sandDune")
        .setOrigin(0, 1)
        .setDepth(-40)
        .setScrollFactor(0.3)
        .setAlpha(0.8);
      this.elements.push(d);
    }

    // --- Near layer: palm trees + buildings ---
    const nearSpacing = 250;
    for (let x = 0; x < worldWidth; x += nearSpacing) {
      // Alternate between palm tree and mud building.
      if (Math.random() < 0.5) {
        const p = this.scene.add
          .image(x + 40, height * 0.85, "palmTree")
          .setOrigin(0, 1)
          .setDepth(-30)
          .setScrollFactor(0.5)
          .setAlpha(0.9);
        this.elements.push(p);
      } else {
        const b = this.scene.add
          .image(x + 80, height * 0.88, "mudBuilding")
          .setOrigin(0, 1)
          .setDepth(-30)
          .setScrollFactor(0.5)
          .setAlpha(0.85);
        this.elements.push(b);
      }
    }
  }

  destroy(): void {
    this.elements.forEach((e) => e.destroy());
    this.elements = [];
  }
}
