import Phaser from "phaser";
import { SKY_COLOR, TEAL_ACCENT } from "../art/pixelArt.ts";
import type { Profile, LevelProgress } from "../../save/types.ts";

const LEVELS = [
  { id: "addition-01", label: "1-1", name: "First Steps", difficulty: 1 },
  { id: "addition-02", label: "1-2", name: "Desert Pits", difficulty: 2 },
  { id: "addition-03", label: "1-3", name: "Moving Platforms", difficulty: 3 },
  { id: "addition-04", label: "1-4", name: "Math Monsters", difficulty: 4 },
  { id: "addition-05", label: "1-5", name: "Sand Golem", difficulty: 5 },
];

/**
 * Level select screen with a world-map style layout.
 *
 * Features:
 *   - Level cards arranged in a path (left-to-right with vertical offsets)
 *   - Star ratings based on saved progress (0-3 stars)
 *   - Lock/unlock: levels unlock sequentially (must beat previous to unlock next)
 *   - Back button to return to main menu
 *   - Parallax background matching the game's art direction
 */
export class LevelSelectScene extends Phaser.Scene {
  private profile?: Profile;

  constructor() {
    super("LevelSelect");
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(SKY_COLOR);
    this.profile = this.game.registry.get("profile") as Profile | undefined;

    // Parallax background.
    this.buildBackdrop();

    // Title.
    this.add
      .text(width / 2, 60, "World 1: Addition Desert", {
        fontFamily: "sans-serif",
        fontSize: "32px",
        fontStyle: "bold",
        color: "#2b2a22",
      })
      .setOrigin(0.5);

    // Ground strip.
    const groundTop = height - 80;
    for (let x = 0; x < width + 64; x += 64) {
      this.add.image(x, groundTop + 32, "groundTile").setDepth(-1);
    }

    // Build the level path.
    this.buildLevelPath();

    // Back button.
    const backButton = this.add
      .text(60, 40, "< Back", {
        fontFamily: "sans-serif",
        fontSize: "18px",
        color: "#2b2a22",
        backgroundColor: "#ffffffaa",
        padding: { x: 12, y: 6 },
      })
      .setInteractive({ useHandCursor: true });
    backButton.on("pointerdown", () => this.scene.start("MainMenu"));
    backButton.on("pointerover", () => backButton.setBackgroundColor("#ffffff"));
    backButton.on("pointerout", () => backButton.setBackgroundColor("#ffffffaa"));
  }

  private buildBackdrop(): void {
    const { width, height } = this.scale;
    const wedge = this.add.triangle(0, 0, width / 2, 30, width / 2 - 260, height, width / 2 + 260, height);
    wedge.setFillStyle(Phaser.Display.Color.HexStringToColor(TEAL_ACCENT).color, 0.4);
    wedge.setScrollFactor(0.5).setDepth(-30);
    this.add.image(width * 0.15, height * 0.15, "cloud").setScrollFactor(0.3).setDepth(-20);
    this.add.image(width * 0.85, height * 0.2, "cloud").setScrollFactor(0.35).setDepth(-20);
  }

  private buildLevelPath(): void {
    const { width, height } = this.scale;
    const cardSpacing = Math.min(160, (width - 120) / LEVELS.length);
    const startX = width / 2 - ((LEVELS.length - 1) * cardSpacing) / 2;
    const baseY = height * 0.5;

    // Draw connecting path.
    const graphics = this.add.graphics();
    graphics.lineStyle(4, 0x9aa85c, 0.6);
    graphics.beginPath();
    for (let i = 0; i < LEVELS.length; i++) {
      const x = startX + i * cardSpacing;
      const y = baseY + (i % 2 === 0 ? -20 : 20);
      if (i === 0) graphics.moveTo(x, y);
      else graphics.lineTo(x, y);
    }
    graphics.strokePath();
    graphics.setDepth(-5);

    // Determine which levels are unlocked.
    const unlocked = this.getUnlockedLevels();

    for (let i = 0; i < LEVELS.length; i++) {
      const level = LEVELS[i];
      const x = startX + i * cardSpacing;
      const y = baseY + (i % 2 === 0 ? -20 : 20);
      const isUnlocked = unlocked.includes(level.id);
      const stars = this.getLevelStars(level.id);

      this.createLevelCard(x, y, level, isUnlocked, stars);
    }
  }

  private getLevelProgress(levelId: string): LevelProgress | undefined {
    for (const world of this.profile?.worldProgress ?? []) {
      if (world.levels[levelId]) return world.levels[levelId];
    }
    return undefined;
  }

  private getUnlockedLevels(): string[] {
    // First level is always unlocked.
    const unlocked = ["addition-01"];
    for (let i = 1; i < LEVELS.length; i++) {
      const prevId = LEVELS[i - 1].id;
      const progress = this.getLevelProgress(prevId);
      if (progress?.completed) {
        unlocked.push(LEVELS[i].id);
      } else {
        break; // Stop at the first locked level.
      }
    }
    return unlocked;
  }

  private getLevelStars(levelId: string): number {
    return this.getLevelProgress(levelId)?.bestStars ?? 0;
  }

  private createLevelCard(
    x: number,
    y: number,
    level: { id: string; label: string; name: string; difficulty: number },
    isUnlocked: boolean,
    stars: number,
  ): void {
    const container = this.add.container(x, y).setDepth(10);

    // Card background.
    const cardBg = this.add
      .rectangle(0, 0, 120, 80, isUnlocked ? 0xbcc87e : 0x888888, 0.9)
      .setStrokeStyle(3, isUnlocked ? 0x2b2a22 : 0x555555, 1);

    // Level label.
    const label = this.add
      .text(0, -20, level.label, {
        fontFamily: "sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: isUnlocked ? "#2b2a22" : "#666666",
      })
      .setOrigin(0.5);

    // Level name.
    const name = this.add
      .text(0, 5, level.name, {
        fontFamily: "sans-serif",
        fontSize: "11px",
        color: isUnlocked ? "#2b2a22" : "#666666",
      })
      .setOrigin(0.5);

    // Star rating.
    const starText = this.add
      .text(0, 25, this.formatStars(stars), {
        fontFamily: "sans-serif",
        fontSize: "16px",
        color: isUnlocked ? "#facc15" : "#666666",
      })
      .setOrigin(0.5);

    container.add([cardBg, label, name, starText]);

    if (isUnlocked) {
      container.setSize(120, 80);
      container.setInteractive(new Phaser.Geom.Rectangle(-60, -40, 120, 80), Phaser.Geom.Rectangle.Contains);
      container.on("pointerdown", () => {
        this.scene.start("Level", { levelId: level.id });
      });
      container.on("pointerover", () => {
        this.tweens.add({ targets: container, scaleX: 1.1, scaleY: 1.1, duration: 100 });
      });
      container.on("pointerout", () => {
        this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 });
      });
    } else {
      // Lock icon.
      const lock = this.add
        .text(0, -35, "[LOCKED]", {
          fontFamily: "sans-serif",
          fontSize: "10px",
          color: "#555555",
        })
        .setOrigin(0.5);
      container.add(lock);
    }
  }

  private formatStars(stars: number): string {
    return "★".repeat(stars) + "☆".repeat(3 - stars);
  }
}
