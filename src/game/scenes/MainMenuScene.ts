import Phaser from "phaser";
import { SKY_COLOR, TEAL_ACCENT } from "../art/pixelArt.ts";
import type { AudioManager } from "../../audio/AudioManager.ts";

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super("MainMenu");
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(SKY_COLOR);

    // Unlock audio on the first user gesture (browser autoplay policy).
    const audio = this.game.registry.get("audio") as AudioManager | undefined;
    const unlock = () => {
      audio?.resume();
      audio?.startMusic();
    };
    this.input.once("pointerdown", unlock);
    this.input.keyboard?.once("keydown", unlock);

    // Teal wedge + clouds, mirroring the in-game backdrop.
    const wedge = this.add.triangle(0, 0, width / 2, 30, width / 2 - 260, height, width / 2 + 260, height);
    wedge.setFillStyle(Phaser.Display.Color.HexStringToColor(TEAL_ACCENT).color, 0.5);
    this.add.image(width * 0.18, height * 0.2, "cloud");
    this.add.image(width * 0.84, height * 0.28, "cloud");

    // Ground strip with the hero standing on it.
    const groundTop = height - 64;
    for (let x = 0; x < width + 64; x += 64) {
      this.add.image(x, groundTop + 32, "groundTile");
    }
    this.add.image(width / 2, groundTop - 24, "player").setScale(1.5);

    this.add
      .text(width / 2, height * 0.26, "Math Quest", {
        fontFamily: "sans-serif",
        fontSize: "52px",
        fontStyle: "bold",
        color: "#2b2a22",
      })
      .setOrigin(0.5);

    const playButton = this.add
      .text(width / 2, height * 0.44, "Play", {
        fontFamily: "sans-serif",
        fontSize: "32px",
        fontStyle: "bold",
        color: "#f5efe2",
        backgroundColor: "#d9483c",
        padding: { x: 28, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    playButton.on("pointerdown", () => {
      this.scene.start("Endless");
    });

    playButton.on("pointerover", () => playButton.setBackgroundColor("#b83a30"));
    playButton.on("pointerout", () => playButton.setBackgroundColor("#d9483c"));

    const levelSelectButton = this.add
      .text(width / 2, height * 0.56, "Level Select", {
        fontFamily: "sans-serif",
        fontSize: "20px",
        color: "#2b2a22",
        backgroundColor: "#9aa85c",
        padding: { x: 18, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    levelSelectButton.on("pointerdown", () => {
      this.scene.start("LevelSelect");
    });
    levelSelectButton.on("pointerover", () => levelSelectButton.setBackgroundColor("#7d8a55"));
    levelSelectButton.on("pointerout", () => levelSelectButton.setBackgroundColor("#9aa85c"));

    // Settings button.
    const settingsButton = this.add
      .text(width / 2, height * 0.68, "Settings", {
        fontFamily: "sans-serif",
        fontSize: "18px",
        color: "#2b2a22",
        backgroundColor: "#bcc87e",
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    settingsButton.on("pointerdown", () => {
      this.scene.start("Settings");
    });
    settingsButton.on("pointerover", () => settingsButton.setBackgroundColor("#9aa85c"));
    settingsButton.on("pointerout", () => settingsButton.setBackgroundColor("#bcc87e"));

    // Mute toggle in the top-right corner.
    const muteButton = this.add
      .text(width - 20, 20, audio?.isMuted() ? "Sound: OFF" : "Sound: ON", {
        fontFamily: "sans-serif",
        fontSize: "16px",
        color: "#2b2a22",
        backgroundColor: "#ffffffcc",
        padding: { x: 10, y: 6 },
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    muteButton.on("pointerdown", () => {
      const muted = audio?.toggleMute() ?? false;
      muteButton.setText(muted ? "Sound: OFF" : "Sound: ON");
    });
  }
}
