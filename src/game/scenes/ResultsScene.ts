import Phaser from "phaser";

export interface ResultsData {
  levelId: string;
  accuracy: number;
  correct: number;
  total: number;
}

/**
 * Level Complete results screen with:
 *   - Star rating animation (stars pop in one by one)
 *   - Accuracy display
 *   - Level progression (Continue to next level or back to level select)
 *   - Dark gradient background for contrast
 */
export class ResultsScene extends Phaser.Scene {
  constructor() {
    super("Results");
  }

  create(data: ResultsData): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor("#0f172a");

    // Gradient overlay.
    const gradient = this.add.rectangle(width / 2, height / 2, width, height, 0x1a2744, 0.8);
    void gradient;

    // Title.
    const title = this.add
      .text(width / 2, height * 0.25, "Level Complete!", {
        fontFamily: "sans-serif",
        fontSize: "40px",
        fontStyle: "bold",
        color: "#facc15",
      })
      .setOrigin(0.5)
      .setAlpha(0);

    this.tweens.add({
      targets: title,
      alpha: 1,
      duration: 400,
      ease: "power2",
    });

    // Star rating.
    const stars = data.accuracy >= 95 ? 3 : data.accuracy >= 80 ? 2 : 1;
    const starSpacing = 60;
    const starStartX = width / 2 - starSpacing;

    for (let i = 0; i < 3; i++) {
      const earned = i < stars;
      const star = this.add
        .text(starStartX + i * starSpacing, height * 0.42, earned ? "★" : "☆", {
          fontFamily: "sans-serif",
          fontSize: "48px",
          color: earned ? "#facc15" : "#475569",
        })
        .setOrigin(0.5)
        .setScale(0);

      // Pop-in animation for earned stars.
      if (earned) {
        this.tweens.add({
          targets: star,
          scaleX: 1.3,
          scaleY: 1.3,
          duration: 300,
          delay: 400 + i * 200,
          ease: "back.out(2)",
          onComplete: () => {
            this.tweens.add({
              targets: star,
              scaleX: 1,
              scaleY: 1,
              duration: 200,
              ease: "power2",
            });
          },
        });
      } else {
        this.tweens.add({
          targets: star,
          scaleX: 1,
          scaleY: 1,
          duration: 300,
          delay: 400 + i * 200,
          ease: "power2",
        });
      }
    }

    // Accuracy.
    const accuracyText = this.add
      .text(width / 2, height * 0.58, `Accuracy: ${data.accuracy.toFixed(0)}% (${data.correct}/${data.total})`, {
        fontFamily: "sans-serif",
        fontSize: "22px",
        color: "#e2e8f0",
      })
      .setOrigin(0.5)
      .setAlpha(0);

    this.tweens.add({
      targets: accuracyText,
      alpha: 1,
      duration: 400,
      delay: 1000,
      ease: "power2",
    });

    // Determine next level.
    const levelNum = parseInt(data.levelId.split("-")[1] ?? "1", 10);
    const nextLevelId = `addition-${String(levelNum + 1).padStart(2, "0")}`;
    const hasNext = levelNum < 5;

    // Continue / Next level button.
    const continueLabel = hasNext ? "Next Level" : "Level Select";
    const continueButton = this.add
      .text(width / 2 - 90, height * 0.75, continueLabel, {
        fontFamily: "sans-serif",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#f5efe2",
        backgroundColor: "#4ade80",
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: continueButton,
      alpha: 1,
      duration: 400,
      delay: 1200,
      ease: "power2",
    });

    continueButton.on("pointerdown", () => {
      if (hasNext) {
        this.scene.start("Level", { levelId: nextLevelId });
      } else {
        this.scene.start("LevelSelect");
      }
    });
    continueButton.on("pointerover", () => continueButton.setBackgroundColor("#22c55e"));
    continueButton.on("pointerout", () => continueButton.setBackgroundColor("#4ade80"));

    // Menu button.
    const menuButton = this.add
      .text(width / 2 + 90, height * 0.75, "Menu", {
        fontFamily: "sans-serif",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#2b2a22",
        backgroundColor: "#9aa85c",
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: menuButton,
      alpha: 1,
      duration: 400,
      delay: 1300,
      ease: "power2",
    });

    menuButton.on("pointerdown", () => this.scene.start("MainMenu"));
    menuButton.on("pointerover", () => menuButton.setBackgroundColor("#7d8a55"));
    menuButton.on("pointerout", () => menuButton.setBackgroundColor("#9aa85c"));
  }
}
