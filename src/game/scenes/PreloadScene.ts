import Phaser from "phaser";
import { generatePixelTextures } from "../art/pixelArt.ts";
import { generateAnimationTextures, createAnimations } from "../art/animationFrames.ts";
import { generateBackdropTextures } from "../art/SaudiBackdrop.ts";

/**
 * Builds all sprite textures from the pixel-art definitions in
 * `game/art/pixelArt.ts` and `game/art/animationFrames.ts`, then creates
 * Phaser animations. Shows a loading bar wired to Phaser's loader for when
 * streamed assets (audio, fonts) are added.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("Preload");
  }

  preload(): void {
    const { width, height } = this.scale;
    const box = this.add.rectangle(width / 2, height / 2, 320, 24, 0x222222).setStrokeStyle(2, 0xffffff);
    const bar = this.add.rectangle(width / 2 - 156, height / 2, 4, 16, 0x4ade80).setOrigin(0, 0.5);

    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
      bar.width = 312 * value;
    });
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      box.destroy();
      bar.destroy();
    });
  }

  create(): void {
    generatePixelTextures(this);
    generateAnimationTextures(this);
    generateBackdropTextures(this);
    createAnimations(this);
    this.scene.start("MainMenu");
  }
}
