import Phaser from "phaser";
import { Player } from "../entities/Player.ts";
import { InputManager } from "../systems/InputManager.ts";
import { FpsMonitor } from "../systems/FpsMonitor.ts";
import { AnswerPlatforms } from "../mechanics/AnswerPlatforms.ts";
import { TouchControls, isTouchDevice } from "../../ui/TouchControls.ts";
import { generateAdditionQuestion } from "../../math/generator/additionGenerator.ts";
import additionLevel01 from "../../data/levels/addition-01.json";
import type { LevelData } from "../levels/LevelData.ts";
import { SKY_COLOR, TEAL_ACCENT } from "../art/pixelArt.ts";
import type { AudioManager } from "../../audio/AudioManager.ts";
import { shake, flash, popText, burstParticles } from "../systems/Feedback.ts";

const LEVELS: Record<string, LevelData> = {
  "addition-01": additionLevel01 as LevelData,
};

interface LevelSceneData {
  levelId: string;
}

export class LevelScene extends Phaser.Scene {
  private player!: Player;
  private inputManager!: InputManager;
  private ground!: Phaser.Physics.Arcade.StaticGroup;
  private answerPlatforms?: AnswerPlatforms;
  private levelData!: LevelData;
  private correctAnswers = 0;
  private totalQuestions = 0;
  private challengeSolved = false;
  private spawnPoint = { x: 80, y: 384 };
  private hintText?: Phaser.GameObjects.Text;
  private audio?: AudioManager;

  constructor() {
    super("Level");
  }

  create(data: LevelSceneData): void {
    this.levelData = LEVELS[data.levelId] ?? LEVELS["addition-01"];
    this.correctAnswers = 0;
    this.totalQuestions = 0;
    this.challengeSolved = false;
    this.audio = this.game.registry.get("audio") as AudioManager | undefined;

    this.cameras.main.setBackgroundColor(SKY_COLOR);
    this.physics.world.setBounds(0, 0, this.levelData.levelWidth, this.levelData.levelHeight);
    this.cameras.main.setBounds(0, 0, this.levelData.levelWidth, this.levelData.levelHeight);

    this.buildBackdrop();
    this.buildTerrain();
    this.buildPlayer();
    this.buildFinish();
    this.spawnAnswerChallenge();

    this.inputManager = new InputManager(this);

    if (isTouchDevice()) {
      new TouchControls(this, this.inputManager);
    }

    if (import.meta.env.DEV) {
      new FpsMonitor(this);
    }

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
  }

  /**
   * Purely decorative parallax scenery: teal spotlight wedge, drifting clouds,
   * a pipe and a row of brick blocks, echoing the game's art direction.
   */
  private buildBackdrop(): void {
    const { levelWidth, groundY } = this.levelData;

    // Teal light wedge behind the starting area.
    const wedge = this.add.triangle(0, 0, 240, 40, 90, groundY, 620, groundY, 0xffffff, 0.55);
    wedge.setFillStyle(Phaser.Display.Color.HexStringToColor(TEAL_ACCENT).color, 0.55);
    wedge.setScrollFactor(0.5).setDepth(-30);

    const cloudSpots = [
      { x: 180, y: 90, scroll: 0.3 },
      { x: 620, y: 140, scroll: 0.35 },
      { x: 1080, y: 80, scroll: 0.3 },
      { x: 1480, y: 150, scroll: 0.35 },
    ];
    for (const spot of cloudSpots) {
      this.add.image(spot.x, spot.y, "cloud").setScrollFactor(spot.scroll).setDepth(-20);
    }

    // Pipe resting on the ground near the start.
    this.add.image(200, groundY - 48, "pipe").setDepth(-10);

    // Brick run with a question block in the middle, floating above the pipe.
    const brickY = 150;
    for (let i = 0; i < 7; i++) {
      const key = i === 3 ? "questionBlock" : "brickBlock";
      this.add.image(420 + i * 32, brickY, key).setDepth(-10);
    }

    // Red clay wall filling the space below the ground line.
    this.add
      .rectangle(levelWidth / 2, groundY + 96, levelWidth, 128, 0xd9483c)
      .setDepth(-40);
  }

  private buildTerrain(): void {
    this.ground = this.physics.add.staticGroup();
    const { levelWidth, groundY, groundGap } = this.levelData;
    const tileWidth = 64;
    for (let x = 0; x < levelWidth; x += tileWidth) {
      if (x >= groundGap.startX && x < groundGap.endX) continue;
      this.ground.create(x + tileWidth / 2, groundY + 32, "groundTile");
    }

    for (const platform of this.levelData.platforms) {
      for (let i = 0; i < platform.tiles; i++) {
        this.ground.create(platform.x + i * 64, platform.y, "platformTile");
      }
    }
  }

  private buildPlayer(): void {
    this.player = new Player(this, this.spawnPoint.x, this.spawnPoint.y, "player");
    this.physics.add.collider(this.player, this.ground);
  }

  private buildFinish(): void {
    const flag = this.physics.add.staticSprite(this.levelData.finish.x, this.levelData.finish.y, "finishFlag");
    this.physics.add.overlap(this.player, flag, () => this.completeLevel());
  }

  private spawnAnswerChallenge(): void {
    const question = generateAdditionQuestion({ maxTotal: this.levelData.maxTotal });
    const { x, y } = this.levelData.gapAnswerChallenge;

    this.answerPlatforms = new AnswerPlatforms(this, question, y, x, 140, {
      onCorrect: () => {
        this.correctAnswers++;
        this.totalQuestions++;
        this.challengeSolved = true;
        this.audio?.playCorrect();
        flash(this, "#4ade80", 140);
        shake(this, 0.005, 150);
        burstParticles(this, x, y, "particle", 16, 220, 0x4ade80);
        popText(this, x, y - 30, "Correct!", "#4ade80");
        this.buildBridge();
      },
      onIncorrect: (_q, chosen) => {
        this.totalQuestions++;
        this.audio?.playWrong();
        shake(this, 0.01, 180);
        this.showHint(`Not quite: ${chosen}. Try again!`, "#f87171");
        // Give the learner a fresh attempt with a new question rather than
        // leaving them with fewer (and therefore easier) options.
        this.time.delayedCall(1400, () => {
          if (this.challengeSolved) return;
          this.answerPlatforms?.destroy();
          this.spawnAnswerChallenge();
        });
      },
    });
    this.answerPlatforms.registerCollision(this.player);
  }

  /**
   * A correct answer bridges the pit so the player can reach the finish.
   * The path forward only opens once the math challenge is solved.
   */
  private buildBridge(): void {
    const { groundGap, groundY } = this.levelData;
    for (let x = groundGap.startX; x < groundGap.endX; x += 64) {
      const tile = this.ground.create(x + 32, groundY + 32, "groundTile") as Phaser.Physics.Arcade.Sprite;
      tile.setAlpha(0);
      this.tweens.add({ targets: tile, alpha: 1, duration: 300 });
    }
  }

  private showHint(message: string, color: string): void {
    this.hintText?.destroy();
    this.hintText = this.add
      .text(this.levelData.gapAnswerChallenge.x, this.levelData.gapAnswerChallenge.y - 140, message, {
        fontFamily: "sans-serif",
        fontSize: "22px",
        color,
        backgroundColor: "#00000090",
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5);
    this.time.delayedCall(1200, () => this.hintText?.destroy());
  }

  private completeLevel(): void {
    if (!this.scene.isActive()) return;
    const total = Math.max(this.totalQuestions, 1);
    const accuracy = (this.correctAnswers / total) * 100;
    this.scene.start("Results", {
      levelId: this.levelData.levelId,
      accuracy,
      correct: this.correctAnswers,
      total,
    });
  }

  update(_time: number, delta: number): void {
    if (!this.player || !this.inputManager) return;
    const input = this.inputManager.getState();
    this.player.update(input, delta);

    if (this.player.y > this.levelData.levelHeight + 100) {
      this.player.respawnAt(this.spawnPoint.x, this.spawnPoint.y);
    }
  }
}
