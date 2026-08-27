import Phaser from "phaser";
import { AudioManager } from "../../audio/AudioManager.ts";
import { LocalStorageSaveService } from "../../save/LocalStorageSaveService.ts";
import { Analytics } from "../../analytics/Analytics.ts";

/**
 * Minimal first scene: configures renderer-level settings, instantiates the
 * shared AudioManager onto the game registry so every scene can reach it,
 * loads the save profile, and immediately hands off to the Preload scene.
 * Kept separate from Preload so we can later add things like save-data
 * migration checks before assets load.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create(): void {
    if (!this.game.registry.has("audio")) {
      this.game.registry.set("audio", new AudioManager());
    }
    // Load (or create) the save profile and stash it on the registry.
    if (!this.game.registry.has("save")) {
      const saveService = new LocalStorageSaveService();
      const profile = saveService.loadOrCreate();
      this.game.registry.set("save", saveService);
      this.game.registry.set("profile", profile);
    }
    // Instantiate the analytics manager.
    if (!this.game.registry.has("analytics")) {
      this.game.registry.set("analytics", new Analytics());
    }
    this.scene.start("Preload");
  }
}
