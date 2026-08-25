import Phaser from "phaser";
import { AudioManager } from "../../audio/AudioManager.ts";

/**
 * Minimal first scene: configures renderer-level settings, instantiates the
 * shared AudioManager onto the game registry so every scene can reach it,
 * and immediately hands off to the Preload scene. Kept separate from Preload
 * so we can later add things like save-data migration checks before assets load.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create(): void {
    if (!this.game.registry.has("audio")) {
      this.game.registry.set("audio", new AudioManager());
    }
    this.scene.start("Preload");
  }
}
