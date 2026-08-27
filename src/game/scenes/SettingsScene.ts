import Phaser from "phaser";
import { SKY_COLOR } from "../art/pixelArt.ts";
import type { AudioManager } from "../../audio/AudioManager.ts";
import type { SaveService } from "../../save/SaveService.ts";
import type { Profile } from "../../save/types.ts";

interface ToggleRow {
  bg: Phaser.GameObjects.Rectangle;
  knob: Phaser.GameObjects.Arc;
  state: boolean;
}

/**
 * Settings menu with toggles for:
 *   - Sound on/off
 *   - Reduced motion (disables camera shake, flash, zoom tweens)
 *   - Language (placeholder — i18n is Phase-later)
 *
 * All settings are persisted via SaveService.
 */
export class SettingsScene extends Phaser.Scene {
  private saveService?: SaveService;
  private profile?: Profile;
  private audio?: AudioManager;

  constructor() {
    super("Settings");
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(SKY_COLOR);
    this.saveService = this.game.registry.get("save") as SaveService | undefined;
    this.profile = this.game.registry.get("profile") as Profile | undefined;
    this.audio = this.game.registry.get("audio") as AudioManager | undefined;

    // Title.
    this.add
      .text(width / 2, 80, "Settings", {
        fontFamily: "sans-serif",
        fontSize: "36px",
        fontStyle: "bold",
        color: "#2b2a22",
      })
      .setOrigin(0.5);

    let yPos = 180;
    const rowSpacing = 80;

    // Sound toggle.
    const soundOn = !this.audio?.isMuted();
    this.createToggleRow(width / 2, yPos, "Sound", soundOn, (row) => {
      // Directly set mute state based on toggle.
      if (row.state) {
        // Want sound ON — unmute if currently muted.
        if (this.audio?.isMuted()) this.audio.toggleMute();
      } else {
        // Want sound OFF — mute if currently unmuted.
        if (this.audio && !this.audio.isMuted()) this.audio.toggleMute();
      }
      this.persistSetting("mute", !row.state);
    });
    yPos += rowSpacing;

    // Reduced motion toggle.
    this.createToggleRow(width / 2, yPos, "Reduced Motion", this.profile?.settings.reducedMotion ?? false, (row) => {
      this.persistSetting("reducedMotion", row.state);
    });
    yPos += rowSpacing;

    // Language selector (placeholder).
    this.createToggleRow(width / 2, yPos, "Language: English", true, () => {
      // i18n is Phase-later — placeholder only.
    });
    yPos += rowSpacing;

    // Back button.
    const backButton = this.add
      .text(width / 2, height - 80, "Back", {
        fontFamily: "sans-serif",
        fontSize: "24px",
        fontStyle: "bold",
        color: "#f5efe2",
        backgroundColor: "#d9483c",
        padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    backButton.on("pointerdown", () => this.scene.start("MainMenu"));
    backButton.on("pointerover", () => backButton.setBackgroundColor("#b83a30"));
    backButton.on("pointerout", () => backButton.setBackgroundColor("#d9483c"));
  }

  /**
   * Creates a toggle row with a label and a clickable switch.
   * The entire row (label + switch) is interactive.
   */
  private createToggleRow(centerX: number, y: number, label: string, isOn: boolean, onToggle: (row: ToggleRow) => void): void {
    // Label (left side).
    const labelText = this.add
      .text(centerX - 100, y, label, {
        fontFamily: "sans-serif",
        fontSize: "20px",
        color: "#2b2a22",
      })
      .setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true });

    // Toggle switch background (right side).
    const toggleX = centerX + 20;
    const toggleBg = this.add
      .rectangle(toggleX + 30, y, 60, 28, isOn ? 0x4ade80 : 0x888888, 0.9)
      .setStrokeStyle(2, 0x2b2a22, 0.4)
      .setInteractive({ useHandCursor: true });

    // Toggle knob (circle that slides).
    const toggleKnob = this.add
      .circle(toggleX + (isOn ? 50 : 10), y, 12, 0xf5efe2)
      .setStrokeStyle(2, 0x2b2a22, 0.6);

    const row: ToggleRow = { bg: toggleBg, knob: toggleKnob, state: isOn };

    // Handler for both label and background clicks.
    const handleToggle = () => {
      row.state = !row.state;
      // Animate the knob.
      this.tweens.add({
        targets: toggleKnob,
        x: toggleX + (row.state ? 50 : 10),
        duration: 150,
        ease: "back.out",
      });
      toggleBg.setFillStyle(row.state ? 0x4ade80 : 0x888888, 0.9);
      onToggle(row);
    };

    labelText.on("pointerdown", handleToggle);
    toggleBg.on("pointerdown", handleToggle);
  }

  private persistSetting(key: string, value: boolean): void {
    if (!this.profile || !this.saveService) return;
    if (key === "mute") {
      this.profile.settings.muted = value;
    } else if (key === "reducedMotion") {
      this.profile.settings.reducedMotion = value;
    }
    this.saveService.save(this.profile);
  }
}
