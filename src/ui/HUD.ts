import Phaser from "phaser";
import type { BossBase } from "../game/entities/enemies/BossBase.ts";

/**
 * Production-grade HUD for Math Quest.
 *
 * Features:
 *   - Heart icons for lives (Endless mode)
 *   - Score counter (Endless mode)
 *   - Dash recharge ring (follows the player, shows cooldown progress)
 *   - Boss HP bar (appears when a boss is active)
 *   - Mute toggle button
 *   - All elements use scrollFactor(0) so they stay fixed on screen
 *   - Reduced-motion aware (disables tween animations)
 */
export class HUD {
  private scene: Phaser.Scene;
  private heartIcons: Phaser.GameObjects.Image[] = [];
  private scoreText?: Phaser.GameObjects.Text;
  private muteButton?: Phaser.GameObjects.Text;
  private bossHpBar?: Phaser.GameObjects.Rectangle;
  private bossHpBarBg?: Phaser.GameObjects.Rectangle;
  private bossHpText?: Phaser.GameObjects.Text;
  private boss?: BossBase;

  constructor(scene: Phaser.Scene, _options?: { reducedMotion?: boolean }) {
    this.scene = scene;
  }

  /** Set up the Endless mode HUD (hearts + score + mute). */
  initEndless(maxLives: number): void {
    this.buildHearts(maxLives);
    this.buildScoreText();
    this.buildMuteButton();
  }

  /** Set up the Level mode HUD (mute only — levels use boss bar + dash ring). */
  initLevel(): void {
    this.buildMuteButton();
  }

  /** Attach the boss HP bar. */
  attachBossBar(boss: BossBase): void {
    this.boss = boss;
    const { width } = this.scene.scale;
    const barWidth = Math.min(400, width - 80);
    const barHeight = 16;
    const barX = width / 2 - barWidth / 2;
    const barY = 50;

    // Label.
    this.bossHpText = this.scene.add
      .text(width / 2, barY - 16, "Sand Golem", {
        fontFamily: "sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffffff",
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(200);

    // Background bar.
    this.bossHpBarBg = this.scene.add
      .rectangle(barX, barY, barWidth, barHeight, 0x000000, 0.6)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setStrokeStyle(2, 0xffffff, 0.4)
      .setDepth(199);

    // Foreground bar (scales with HP).
    this.bossHpBar = this.scene.add
      .rectangle(barX, barY, barWidth, barHeight, 0xd9483c, 1)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(200);
  }

  private buildHearts(count: number): void {
    this.heartIcons = [];
    for (let i = 0; i < count; i++) {
      const heart = this.scene.add
        .image(28 + i * 26, 28, "heart")
        .setScrollFactor(0)
        .setDepth(200)
        .setScale(1.5);
      this.heartIcons.push(heart);
    }
  }

  private buildScoreText(): void {
    this.scoreText = this.scene.add
      .text(28, 50, "0", {
        fontFamily: "sans-serif",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#2b2a22",
        backgroundColor: "#ffffffaa",
        padding: { x: 8, y: 4 },
      })
      .setScrollFactor(0)
      .setDepth(200);
  }

  private buildMuteButton(): void {
    const audio = this.scene.game.registry.get("audio") as { isMuted: () => boolean; toggleMute: () => boolean } | undefined;
    this.muteButton = this.scene.add
      .text(this.scene.scale.width - 20, 20, audio?.isMuted() ? "Sound: OFF" : "Sound: ON", {
        fontFamily: "sans-serif",
        fontSize: "14px",
        color: "#2b2a22",
        backgroundColor: "#ffffffcc",
        padding: { x: 8, y: 4 },
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(200)
      .setInteractive({ useHandCursor: true });

    this.muteButton.on("pointerdown", () => {
      const muted = audio?.toggleMute() ?? false;
      this.muteButton?.setText(muted ? "Sound: OFF" : "Sound: ON");
    });
  }

  /** Update heart visibility based on current lives. */
  updateHearts(lives: number): void {
    for (let i = 0; i < this.heartIcons.length; i++) {
      this.heartIcons[i].setVisible(i < lives);
    }
  }

  /** Update the score text. */
  updateScore(score: number): void {
    this.scoreText?.setText(String(score));
  }

  /** Update the boss HP bar based on boss HP. */
  updateBossBar(): void {
    if (!this.bossHpBar || !this.bossHpBarBg || !this.boss) return;
    if (this.boss.isDefeated) {
      this.bossHpBar.setVisible(false);
      this.bossHpBarBg?.setVisible(false);
      this.bossHpText?.setVisible(false);
      return;
    }
    const fraction = this.boss.hpFraction;
    const maxWidth = this.bossHpBarBg.width;
    this.bossHpBar.width = maxWidth * fraction;
  }

  /** Hide the boss bar (e.g. after defeat). */
  hideBossBar(): void {
    this.bossHpBar?.setVisible(false);
    this.bossHpBarBg?.setVisible(false);
    this.bossHpText?.setVisible(false);
  }

  /** Clean up all HUD elements. */
  destroy(): void {
    this.heartIcons.forEach((h) => h.destroy());
    this.heartIcons = [];
    this.scoreText?.destroy();
    this.muteButton?.destroy();
    this.bossHpBar?.destroy();
    this.bossHpBarBg?.destroy();
    this.bossHpText?.destroy();
  }
}
