import Phaser from "phaser";
import { SKY_COLOR } from "../art/pixelArt.ts";

export interface GameOverData {
  score: number;
  monstersDefeated: number;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOver");
  }

  create(data: GameOverData): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(SKY_COLOR);

    this.add
      .text(width / 2, height * 0.28, "Game Over", {
        fontFamily: "sans-serif",
        fontSize: "48px",
        fontStyle: "bold",
        color: "#2b2a22",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.45, `Score: ${data.score}`, {
        fontFamily: "sans-serif",
        fontSize: "30px",
        color: "#2b2a22",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.53, `Monsters defeated: ${data.monstersDefeated}`, {
        fontFamily: "sans-serif",
        fontSize: "20px",
        color: "#3f4632",
      })
      .setOrigin(0.5);

    const retryButton = this.add
      .text(width / 2 - 90, height * 0.7, "Retry", {
        fontFamily: "sans-serif",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#f5efe2",
        backgroundColor: "#d9483c",
        padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    retryButton.on("pointerdown", () => this.scene.start("Endless"));
    retryButton.on("pointerover", () => retryButton.setBackgroundColor("#b83a30"));
    retryButton.on("pointerout", () => retryButton.setBackgroundColor("#d9483c"));

    const menuButton = this.add
      .text(width / 2 + 90, height * 0.7, "Menu", {
        fontFamily: "sans-serif",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#2b2a22",
        backgroundColor: "#9aa85c",
        padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    menuButton.on("pointerdown", () => this.scene.start("MainMenu"));
    menuButton.on("pointerover", () => menuButton.setBackgroundColor("#7d8a55"));
    menuButton.on("pointerout", () => menuButton.setBackgroundColor("#9aa85c"));
  }
}
