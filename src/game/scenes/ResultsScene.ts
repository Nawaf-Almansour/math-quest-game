import Phaser from "phaser";

export interface ResultsData {
  levelId: string;
  accuracy: number;
  correct: number;
  total: number;
}

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super("Results");
  }

  create(data: ResultsData): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor("#0f172a");

    const stars = data.accuracy >= 95 ? 3 : data.accuracy >= 80 ? 2 : 1;

    this.add
      .text(width / 2, height / 3, "Level Complete!", {
        fontFamily: "sans-serif",
        fontSize: "36px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 - 20, "*".repeat(stars).padEnd(3, "-"), {
        fontFamily: "sans-serif",
        fontSize: "40px",
        color: "#facc15",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 + 30, `Accuracy: ${data.accuracy.toFixed(0)}% (${data.correct}/${data.total})`, {
        fontFamily: "sans-serif",
        fontSize: "20px",
        color: "#e2e8f0",
      })
      .setOrigin(0.5);

    const continueButton = this.add
      .text(width / 2, height / 2 + 100, "Continue", {
        fontFamily: "sans-serif",
        fontSize: "26px",
        color: "#4ade80",
        backgroundColor: "#00000060",
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    continueButton.on("pointerdown", () => this.scene.start("MainMenu"));
  }
}
