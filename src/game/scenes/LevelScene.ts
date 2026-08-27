import Phaser from "phaser";
import { Player } from "../entities/Player.ts";
import { InputManager } from "../systems/InputManager.ts";
import { FpsMonitor } from "../systems/FpsMonitor.ts";
import { AnswerPlatforms } from "../mechanics/AnswerPlatforms.ts";
import { TouchControls, isTouchDevice } from "../../ui/TouchControls.ts";
import { generateAdditionQuestion } from "../../math/generator/additionGenerator.ts";
import additionLevel01 from "../../data/levels/addition-01.json";
import additionLevel02 from "../../data/levels/addition-02.json";
import additionLevel03 from "../../data/levels/addition-03.json";
import additionLevel04 from "../../data/levels/addition-04.json";
import additionLevel05 from "../../data/levels/addition-05.json";
import type { LevelData, EnemySpec } from "../levels/LevelData.ts";
import { validateLevel } from "../levels/LevelValidator.ts";
import { SKY_COLOR, TEAL_ACCENT } from "../art/pixelArt.ts";
import type { AudioManager } from "../../audio/AudioManager.ts";
import { shake, flash, popText, burstParticles } from "../systems/Feedback.ts";
import { CameraDirector, type CameraZone } from "../systems/CameraDirector.ts";
import { Checkpoint } from "../mechanics/Checkpoint.ts";
import { Hazard } from "../mechanics/Hazard.ts";
import { Secret } from "../mechanics/Secret.ts";
import { MovingPlatform } from "../mechanics/platforms/MovingPlatform.ts";
import { FallingPlatform } from "../mechanics/platforms/FallingPlatform.ts";
import type { SaveService } from "../../save/SaveService.ts";
import type { Profile } from "../../save/types.ts";
import type { Analytics } from "../../analytics/Analytics.ts";
import type { EnemyBase } from "../entities/enemies/EnemyBase.ts";
import { Beetle } from "../entities/enemies/Beetle.ts";
import { Scorpion } from "../entities/enemies/Scorpion.ts";
import { Falcon } from "../entities/enemies/Falcon.ts";
import { ShieldGuard } from "../entities/enemies/ShieldGuard.ts";
import { SandGolem } from "../entities/enemies/SandGolem.ts";
import type { BossBase } from "../entities/enemies/BossBase.ts";
import { HUD } from "../../ui/HUD.ts";
import { DayNightCycle } from "../systems/DayNightCycle.ts";
import { SaudiBackdrop } from "../art/SaudiBackdrop.ts";

const LEVELS: Record<string, LevelData> = {
  "addition-01": additionLevel01 as LevelData,
  "addition-02": additionLevel02 as LevelData,
  "addition-03": additionLevel03 as LevelData,
  "addition-04": additionLevel04 as LevelData,
  "addition-05": additionLevel05 as LevelData,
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
  private cameraDirector?: CameraDirector;
  private checkpoints: Checkpoint[] = [];
  private activeCheckpoint?: Checkpoint;
  private saveService?: SaveService;
  private profile?: Profile;
  private analytics?: Analytics;
  private enemies: EnemyBase[] = [];
  private hazards: Hazard[] = [];
  private secrets: Secret[] = [];
  private movingPlatforms: MovingPlatform[] = [];
  private fallingPlatforms: FallingPlatform[] = [];
  private boss?: BossBase;
  private bossDefeated = false;
  private hud?: HUD;
  private dayNight?: DayNightCycle;

  private resolveSpawnPoint(): { x: number; y: number } {
    if (this.levelData.spawn) return this.levelData.spawn;
    return { x: 80, y: this.levelData.groundY - 48 };
  }

  constructor() {
    super("Level");
  }

  create(data: LevelSceneData): void {
    this.levelData = LEVELS[data.levelId] ?? LEVELS["addition-01"];
    this.correctAnswers = 0;
    this.totalQuestions = 0;
    this.challengeSolved = false;
    this.checkpoints = [];
    this.activeCheckpoint = undefined;
    this.enemies = [];
    this.hazards = [];
    this.secrets = [];
    this.movingPlatforms = [];
    this.fallingPlatforms = [];
    this.boss = undefined;
    this.bossDefeated = false;
    this.spawnPoint = this.resolveSpawnPoint();
    this.audio = this.game.registry.get("audio") as AudioManager | undefined;
    this.saveService = this.game.registry.get("save") as SaveService | undefined;
    this.profile = this.game.registry.get("profile") as Profile | undefined;
    this.analytics = this.game.registry.get("analytics") as Analytics | undefined;

    // Validate the level data in dev mode.
    if (import.meta.env.DEV) {
      const result = validateLevel(this.levelData);
      for (const issue of result.issues) {
        if (issue.level === "error") {
          console.error(`[LevelValidator] ${this.levelData.levelId}: ${issue.message}`);
        } else {
          console.warn(`[LevelValidator] ${this.levelData.levelId}: ${issue.message}`);
        }
      }
    }

    this.analytics?.emit("level_started", { levelId: this.levelData.levelId });

    // Start in exploration mood; escalate to boss mood if there's a boss.
    this.audio?.setMood(this.levelData.boss ? "boss" : "exploration");

    this.cameras.main.setBackgroundColor(SKY_COLOR);
    this.physics.world.setBounds(0, 0, this.levelData.levelWidth, this.levelData.levelHeight);
    this.cameras.main.setBounds(0, 0, this.levelData.levelWidth, this.levelData.levelHeight);

    this.buildBackdrop();
    // Saudi-themed parallax backdrop.
    new SaudiBackdrop(this, this.levelData.levelWidth);
    // Day/night cycle — boss levels start at dusk for atmosphere.
    this.dayNight = new DayNightCycle(this, {
      cycleDurationMs: 120000,
      startTime: this.levelData.boss ? "dusk" : "day",
    });
    this.buildTerrain();
    this.buildPlayer();
    this.buildFinish();
    this.buildCheckpoints();
    this.buildEnemies();
    this.buildHazards();
    this.buildSecrets();
    this.buildBoss();
    this.spawnAnswerChallenge();

    // Initialize HUD.
    this.hud = new HUD(this);
    this.hud.initLevel();
    if (this.boss) {
      this.hud.attachBossBar(this.boss);
    }

    this.inputManager = new InputManager(this);

    if (isTouchDevice()) {
      new TouchControls(this, this.inputManager);
    }

    if (import.meta.env.DEV) {
      new FpsMonitor(this);
    }

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameraDirector = new CameraDirector(this.cameras.main, this.player, 250);
    if (this.profile?.settings.reducedMotion) {
      this.cameraDirector.setReducedMotion(true);
    }
    if (this.levelData.cameraZones) {
      this.cameraDirector.setZones(this.levelData.cameraZones as CameraZone[]);
    }
  }

  private buildBackdrop(): void {
    const { levelWidth, groundY } = this.levelData;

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

    this.add.image(200, groundY - 48, "pipe").setDepth(-10);

    const brickY = 150;
    for (let i = 0; i < 7; i++) {
      const key = i === 3 ? "questionBlock" : "brickBlock";
      this.add.image(420 + i * 32, brickY, key).setDepth(-10);
    }

    this.add.rectangle(levelWidth / 2, groundY + 96, levelWidth, 128, 0xd9483c).setDepth(-40);
  }

  private buildTerrain(): void {
    this.ground = this.physics.add.staticGroup();
    const { levelWidth, groundY } = this.levelData;
    const tileWidth = 64;
    const gaps: { startX: number; endX: number }[] = [];
    if (this.levelData.groundGap) gaps.push(this.levelData.groundGap);
    if (this.levelData.groundGaps) gaps.push(...this.levelData.groundGaps);

    for (let x = 0; x < levelWidth; x += tileWidth) {
      const inGap = gaps.some((g) => x >= g.startX && x < g.endX);
      if (inGap) continue;
      this.ground.create(x + tileWidth / 2, groundY + 32, "groundTile");
    }

    // Build platforms — handle special types.
    for (const platform of this.levelData.platforms) {
      if (platform.type === "moving" && platform.moving) {
        const mp = new MovingPlatform(this, {
          x: platform.x,
          y: platform.y,
          axis: platform.moving.axis,
          distance: platform.moving.distance,
          durationMs: platform.moving.durationMs,
          texture: "platformTile",
          tileCount: platform.tiles,
        });
        mp.registerCollision(this.player);
        this.movingPlatforms.push(mp);
      } else if (platform.type === "falling") {
        const fp = new FallingPlatform(this, platform.x, platform.y, platform.tiles, {
          texture: "platformTile",
          teeterDelayMs: platform.falling?.teeterDelayMs,
        });
        fp.registerCollision(this.player);
        this.fallingPlatforms.push(fp);
      } else {
        // Static or one-way: add to ground group.
        for (let i = 0; i < platform.tiles; i++) {
          this.ground.create(platform.x + i * 64, platform.y, "platformTile");
        }
      }
    }
  }

  private buildPlayer(): void {
    // Apply per-level player tuning overrides.
    const tuningOverride = this.levelData.playerTuning as Record<string, number | boolean> | undefined;
    this.player = new Player(this, this.spawnPoint.x, this.spawnPoint.y, "player", tuningOverride as never);
    this.physics.add.collider(this.player, this.ground);
  }

  private buildFinish(): void {
    const flag = this.physics.add.staticSprite(this.levelData.finish.x, this.levelData.finish.y, "finishFlag");
    this.physics.add.overlap(this.player, flag, () => this.completeLevel());
  }

  private buildCheckpoints(): void {
    if (!this.levelData.checkpoints) return;
    for (let i = 0; i < this.levelData.checkpoints.length; i++) {
      const cp = this.levelData.checkpoints[i];
      const checkpoint = new Checkpoint(this, cp.x, cp.y, "finishFlag", (activated) => {
        this.activeCheckpoint = activated;
        const idx = this.checkpoints.indexOf(activated);
        this.analytics?.emit("checkpoint_reached", {
          levelId: this.levelData.levelId,
          checkpointIndex: idx >= 0 ? idx : 0,
        });
        this.audio?.playCheckpoint();
      });
      checkpoint.registerCollision(this.player);
      this.checkpoints.push(checkpoint);
    }
  }

  private buildEnemies(): void {
    if (!this.levelData.enemies) return;
    for (const spec of this.levelData.enemies) {
      const enemy = this.createEnemy(spec);
      if (enemy) {
        enemy.registerCollisions(this.player, this.ground);
        this.enemies.push(enemy);
        this.analytics?.emit("enemy_encountered", { enemyType: spec.type });
      }
    }
  }

  private createEnemy(spec: EnemySpec): EnemyBase | undefined {
    const y = spec.y > 0 ? spec.y : this.levelData.groundY;
    const callbacks = {
      onDefeated: (enemy: EnemyBase) => {
        this.analytics?.emit("enemy_defeated", { enemyType: spec.type });
        this.enemies = this.enemies.filter((e) => e !== enemy);
      },
      onHitPlayer: () => {
        this.playerHit();
      },
      onWrongAnswer: () => {
        this.audio?.playWrong();
        shake(this, 0.01, 180);
      },
    };

    switch (spec.type) {
      case "beetle":
        return new Beetle(this, spec.x, y, spec.patrolRange ?? 60, callbacks, spec.speed);
      case "scorpion":
        return new Scorpion(this, spec.x, y, spec.patrolRange ?? 80, callbacks, this.player);
      case "falcon":
        return new Falcon(this, spec.x, y, spec.patrolRange ?? 100, callbacks, this.player);
      case "shield_guard":
        return new ShieldGuard(this, spec.x, y, spec.patrolRange ?? 60, callbacks);
      default:
        // Unsupported enemy types fall back to beetle.
        return new Beetle(this, spec.x, y, spec.patrolRange ?? 60, callbacks);
    }
  }

  private buildHazards(): void {
    if (!this.levelData.hazards) return;
    for (const spec of this.levelData.hazards) {
      const hazard = new Hazard(this, spec.x, spec.y, spec.width, spec.height, spec.type, {
        onPlayerHit: () => {
          this.playerHit();
        },
      });
      hazard.registerOverlap(this.player);
      this.hazards.push(hazard);
    }
  }

  private buildSecrets(): void {
    if (!this.levelData.secrets) return;
    for (const spec of this.levelData.secrets) {
      const secret = new Secret(this, spec.x, spec.y, spec.type, spec.reward ?? 5, {
        onCollected: (s) => {
          this.analytics?.emit("reward_collected", { rewardType: "coin", amount: s.rewardAmount });
        },
      });
      secret.registerInteraction(this.player);
      this.secrets.push(secret);
    }
  }

  private buildBoss(): void {
    if (!this.levelData.boss) return;
    const bossSpec = this.levelData.boss;
    const golem = new SandGolem(this, bossSpec.x, bossSpec.y, 3, bossSpec.maxTotal, {
      onDefeated: () => {
        this.bossDefeated = true;
        this.analytics?.emit("enemy_defeated", { enemyType: "sand_golem" });
        this.cameraDirector?.release();
        this.audio?.setMood("victory");
        this.audio?.playVictory();
        this.hud?.hideBossBar();
        flash(this, "#facc15", 300);
        popText(this, bossSpec.x, bossSpec.y - 100, "Boss Defeated!", "#facc15");
      },
      onPlayerHit: () => {
        this.playerHit();
      },
      onPhaseChanged: () => {
        this.audio?.playPhaseChange();
      },
      onMathChallengeStart: () => {
        this.totalQuestions++;
      },
      onMathChallengeResolved: (_boss, correct) => {
        if (correct) {
          this.correctAnswers++;
          this.audio?.playCorrect();
        }
      },
      onQuestionShown: (question) => {
        // Could display the question in HUD — for now the AnswerPlatforms handle it.
        void question;
      },
    });
    golem.setPlayer(this.player);
    if (this.cameraDirector) {
      golem.setCameraDirector(this.cameraDirector);
    }
    golem.registerCollision(this.player);
    golem.start();
    this.boss = golem;
  }

  private playerHit(): void {
    this.audio?.playDamage();
    this.audio?.playHazard();
    shake(this, 0.012, 220);
    flash(this, "#ff0000", 100);
    this.player.setTint(0xff0000);
    this.time.delayedCall(200, () => this.player.clearTint());
    // Respawn at checkpoint or spawn point.
    const cp = this.activeCheckpoint;
    if (cp) {
      this.player.respawnAt(cp.x, cp.y - 48);
    } else {
      this.player.respawnAt(this.spawnPoint.x, this.spawnPoint.y);
    }
  }

  private spawnAnswerChallenge(): void {
    if (!this.levelData.gapAnswerChallenge) return;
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
        this.time.delayedCall(1400, () => {
          if (this.challengeSolved) return;
          this.answerPlatforms?.destroy();
          this.spawnAnswerChallenge();
        });
      },
    });
    this.answerPlatforms.registerCollision(this.player);
  }

  private buildBridge(): void {
    const gap = this.levelData.groundGap;
    if (!gap) return;
    const { groundY } = this.levelData;
    for (let x = gap.startX; x < gap.endX; x += 64) {
      const tile = this.ground.create(x + 32, groundY + 32, "groundTile") as Phaser.Physics.Arcade.Sprite;
      tile.setAlpha(0);
      this.tweens.add({ targets: tile, alpha: 1, duration: 300 });
    }
  }

  private showHint(message: string, color: string): void {
    this.hintText?.destroy();
    const challenge = this.levelData.gapAnswerChallenge;
    this.hintText = this.add
      .text(challenge?.x ?? this.scale.width / 2, (challenge?.y ?? 200) - 140, message, {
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
    // Don't complete if boss is still alive.
    if (this.boss && !this.bossDefeated) return;
    const total = Math.max(this.totalQuestions, 1);
    const accuracy = (this.correctAnswers / total) * 100;
    const stars = accuracy >= 95 ? 3 : accuracy >= 80 ? 2 : 1;

    if (this.profile && this.saveService) {
      this.profile.stats.totalQuestionsAttempted += this.totalQuestions;
      this.profile.stats.totalCorrectAnswers += this.correctAnswers;
      // Persist level progress (stars, completion, accuracy).
      this.updateLevelProgress(this.profile, this.levelData.world, this.levelData.levelId, stars, accuracy);
      this.saveService.save(this.profile);
    }
    this.analytics?.emit("level_completed", {
      levelId: this.levelData.levelId,
      accuracy,
      correct: this.correctAnswers,
      total,
      stars,
    });
    this.audio?.setMood("victory");
    this.audio?.playVictory();
    this.scene.start("Results", {
      levelId: this.levelData.levelId,
      accuracy,
      correct: this.correctAnswers,
      total,
    });
  }

  /** Update level progress in the profile's worldProgress structure. */
  private updateLevelProgress(profile: Profile, worldId: string, levelId: string, stars: number, accuracy: number): void {
    let world = profile.worldProgress.find((w) => w.worldId === worldId);
    if (!world) {
      world = { worldId, unlocked: true, levels: {} };
      profile.worldProgress.push(world);
    }
    const existing = world.levels[levelId];
    world.levels[levelId] = {
      unlocked: true,
      completed: true,
      bestStars: Math.max(existing?.bestStars ?? 0, stars),
      bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, accuracy),
    };
  }

  update(time: number, delta: number): void {
    if (!this.player || !this.inputManager) return;
    const input = this.inputManager.getState();
    this.player.update(input, delta);
    this.player.updateAnimation();

    // Smart camera follow.
    this.cameraDirector?.update(delta, this.player.isDashing, this.player.body.velocity.x, this.player.body.velocity.y);

    // Update HUD.
    this.hud?.updateBossBar();

    // Update day/night cycle.
    this.dayNight?.update(delta);

    // Update enemies.
    for (const enemy of this.enemies) enemy.update(time, delta);

    // Update boss.
    this.boss?.update(time, delta);

    // Update moving platforms + carry rider.
    for (const mp of this.movingPlatforms) {
      mp.update(time, delta);
      mp.carryRider(this.player);
    }

    // Update falling platforms.
    for (const fp of this.fallingPlatforms) fp.update(time, delta);

    // Update hazards.
    for (const hazard of this.hazards) hazard.update(time, delta);

    // Fell off the level.
    if (this.player.y > this.levelData.levelHeight + 100) {
      const cp = this.activeCheckpoint;
      if (cp) {
        this.player.respawnAt(cp.x, cp.y - 48);
      } else {
        this.player.respawnAt(this.spawnPoint.x, this.spawnPoint.y);
      }
    }
  }
}
