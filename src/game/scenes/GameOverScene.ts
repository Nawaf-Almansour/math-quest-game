import Phaser from "phaser";
import { SKY_COLOR } from "../art/pixelArt.ts";

export interface GameOverData {
  score: number;
  monstersDefeated: number;
}

/**
 * Game Over screen with a polished layout:
 *   - Large "Game Over" title with a subtle fade-in animation
 *   - Stats panel (score, monsters defeated)
 *   - Retry + Menu buttons with hover effects
 *   - Darkened overlay for readability
 */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOver");
  }

  create(data: GameOverData): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(SKY_COLOR);

    // Darkened overlay for readability.
    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.3).setDepth(-1);

    // Title with fade-in.
    const title = this.add
      .text(width / 2, height * 0.25, "Game Over", {
        fontFamily: "sans-serif",
        fontSize: "52px",
        fontStyle: "bold",
        color: "#d9483c",
      })
      .setOrigin(0.5)
      .setAlpha(0);

    this.tweens.add({
      targets: title,
      alpha: 1,
      duration: 400,
      ease: "power2",
    });

    // Stats panel background.
    const panelBg = this.add
      .rectangle(width / 2, height * 0.48, 360, 120, 0xffffff, 0.15)
      .setStrokeStyle(2, 0xffffff, 0.3)
      .setAlpha(0);

    this.tweens.add({
      targets: panelBg,
      alpha: 1,
      duration: 400,
      delay: 200,
      ease: "power2",
    });

    // Score.
    const scoreText = this.add
      .text(width / 2, height * 0.43, `Score: ${data.score}`, {
        fontFamily: "sans-serif",
        fontSize: "32px",
        fontStyle: "bold",
        color: "#f5efe2",
      })
      .setOrigin(0.5)
      .setAlpha(0);

    this.tweens.add({
      targets: scoreText,
      alpha: 1,
      duration: 400,
      delay: 300,
      ease: "power2",
    });

    // Monsters defeated.
    const monstersText = this.add
      .text(width / 2, height * 0.53, `Monsters defeated: ${data.monstersDefeated}`, {
        fontFamily: "sans-serif",
        fontSize: "20px",
        color: "#bcc87e",
      })
      .setOrigin(0.5)
      .setAlpha(0);

    this.tweens.add({
      targets: monstersText,
      alpha: 1,
      duration: 400,
      delay: 400,
      ease: "power2",
    });

    // Retry button.
    const retryButton = this.add
      .text(width / 2 - 100, height * 0.72, "Retry", {
        fontFamily: "sans-serif",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#f5efe2",
        backgroundColor: "#d9483c",
        padding: { x: 28, y: 12 },
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: retryButton,
      alpha: 1,
      duration: 400,
      delay: 500,
      ease: "power2",
    });

    retryButton.on("pointerdown", () => this.scene.start("Endless"));
    retryButton.on("pointerover", () => retryButton.setBackgroundColor("#b83a30"));
    retryButton.on("pointerout", () => retryButton.setBackgroundColor("#d9483c"));

    // Menu button.
    const menuButton = this.add
      .text(width / 2 + 100, height * 0.72, "Menu", {
        fontFamily: "sans-serif",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#2b2a22",
        backgroundColor: "#9aa85c",
        padding: { x: 28, y: 12 },
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: menuButton,
      alpha: 1,
      duration: 400,
      delay: 600,
      ease: "power2",
    });

    menuButton.on("pointerdown", () => this.scene.start("MainMenu"));
    menuButton.on("pointerover", () => menuButton.setBackgroundColor("#7d8a55"));
    menuButton.on("pointerout", () => menuButton.setBackgroundColor("#9aa85c"));

    // Keep overlay referenced to prevent GC.
    void overlay;
  }
}
