import Phaser from "phaser";
import { Player } from "../entities/Player.ts";
import { Monster } from "../entities/Monster.ts";
import { InputManager } from "../systems/InputManager.ts";
import { FpsMonitor } from "../systems/FpsMonitor.ts";
import { TouchControls, isTouchDevice } from "../../ui/TouchControls.ts";
import { HUD } from "../../ui/HUD.ts";
import { DayNightCycle } from "../systems/DayNightCycle.ts";
import { SaudiBackdrop } from "../art/SaudiBackdrop.ts";
import { generateAdditionQuestion } from "../../math/generator/additionGenerator.ts";
import { SKY_COLOR, TEAL_ACCENT } from "../art/pixelArt.ts";
import type { AudioManager } from "../../audio/AudioManager.ts";
import { shake, flash, popText, burstParticles } from "../systems/Feedback.ts";
import { CameraDirector } from "../systems/CameraDirector.ts";
import type { SaveService } from "../../save/SaveService.ts";
import type { Profile } from "../../save/types.ts";
import type { Analytics } from "../../analytics/Analytics.ts";

const TILE = 64;
const GROUND_Y = 448;
const VIEW_H = 540;
const START_LIVES = 3;
const RECYCLE_BEHIND = 900;
const STEP_SIZE = 24; // height of each terrain step (px)
const MAX_RISE = 160; // max height above base ground
const MAX_DROP = 64; // max depth below base ground

interface Segment {
  startX: number;
  endX: number;
  tiles: Phaser.Physics.Arcade.Sprite[];
}

/**
 * Endless runner-ish platformer: terrain, pits, coins and math-carrying
 * monsters are generated procedurally as the player advances. The player has
 * 3 lives; a wrong answer or a side-hit from a monster (or falling in a pit)
 * costs a life and respawns at the last safe ground. Score accumulates from
 * defeated monsters and collected coins. Difficulty (maxTotal, monster
 * frequency) scales with score.
 */
export class EndlessScene extends Phaser.Scene {
  private player!: Player;
  private inputManager!: InputManager;
  private ground!: Phaser.Physics.Arcade.StaticGroup;
  private monsters: Monster[] = [];
  private coins!: Phaser.Physics.Arcade.StaticGroup;
  private luckyBoxes!: Phaser.Physics.Arcade.StaticGroup;
  private segments: Segment[] = [];
  private frontierX = 0;
  private worldEndX = 0;
  private currentGroundY = GROUND_Y; // tracks terrain elevation as it rises/falls
  private lives = START_LIVES;
  private score = 0;
  private monstersDefeated = 0;
  private lastSafeX = 80;
  private lastSafeY = GROUND_Y - 48;
  private invulnerableUntil = 0;
  private hud?: HUD;
  private dayNight?: DayNightCycle;
  private questionText?: Phaser.GameObjects.Text;
  private hint?: Phaser.GameObjects.Text;
  private rng: () => number;
  private clouds: Phaser.GameObjects.Image[] = [];
  private rainClouds: { image: Phaser.GameObjects.Image; drops: Phaser.GameObjects.Image[] }[] = [];
  private nextCloudSpawnX = 0;
  private audio?: AudioManager;
  private cameraDirector?: CameraDirector;
  private saveService?: SaveService;
  private profile?: Profile;
  private analytics?: Analytics;

  constructor() {
    super("Endless");
    this.rng = Math.random;
  }

  create(): void {
    this.lives = START_LIVES;
    this.score = 0;
    this.monstersDefeated = 0;
    this.frontierX = 0;
    this.worldEndX = 0;
    this.currentGroundY = GROUND_Y;
    this.lastSafeX = 80;
    this.lastSafeY = GROUND_Y - 48;
    this.invulnerableUntil = 0;
    this.monsters = [];
    this.segments = [];
    this.clouds = [];
    this.rainClouds = [];
    this.nextCloudSpawnX = 0;
    this.audio = this.game.registry.get("audio") as AudioManager | undefined;
    this.saveService = this.game.registry.get("save") as SaveService | undefined;
    this.profile = this.game.registry.get("profile") as Profile | undefined;
    this.analytics = this.game.registry.get("analytics") as Analytics | undefined;
    // Increment session count.
    if (this.profile) {
      this.profile.stats.totalSessions++;
    }
    this.analytics?.emit("session_started", {});
    this.audio?.setMood("exploration");

    this.cameras.main.setBackgroundColor(SKY_COLOR);
    // No bottom world bound: the player must be able to fall past the
    // visible area into a pit so the death check can trigger.
    // World is taller to accommodate terrain elevation changes.
    this.physics.world.setBounds(0, -200, 4096, VIEW_H + 300, true, true, true, false);
    this.cameras.main.setBounds(0, -200, 4096, VIEW_H + 300);

    this.ground = this.physics.add.staticGroup();
    this.coins = this.physics.add.staticGroup();
    this.luckyBoxes = this.physics.add.staticGroup();

    this.buildBackdrop();
    // Saudi-themed parallax backdrop (mountains, dunes, palms, buildings).
    new SaudiBackdrop(this, 4096);
    // Day/night cycle with 90s full cycle.
    this.dayNight = new DayNightCycle(this, { cycleDurationMs: 90000, startTime: "day" });
    this.buildPlayer();
    this.buildHud();

    // Pre-fill terrain AFTER the player exists, since spawning a monster
    // registers physics collisions against the player.
    while (this.frontierX < 1600) this.generateSegment();

    this.inputManager = new InputManager(this);
    if (isTouchDevice()) new TouchControls(this, this.inputManager);
    if (import.meta.env.DEV) new FpsMonitor(this);

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameraDirector = new CameraDirector(this.cameras.main, this.player, 250);
    if (this.profile?.settings.reducedMotion) {
      this.cameraDirector.setReducedMotion(true);
    }
  }

  private buildBackdrop(): void {
    const wedge = this.add.triangle(0, 0, 240, 40, 90, GROUND_Y, 620, GROUND_Y, 0xffffff, 0.55);
    wedge.setFillStyle(Phaser.Display.Color.HexStringToColor(TEAL_ACCENT).color, 0.55);
    wedge.setScrollFactor(0.5).setDepth(-30);
    // Red clay wall below the ground line, spanning the visible area.
    this.add.rectangle(2048, GROUND_Y + 96, 4096, 128, 0xd9483c).setDepth(-40).setScrollFactor(0.25);

    // Pre-spawn drifting clouds and a few rain clouds across the sky.
    for (let i = 0; i < 6; i++) {
      this.spawnDriftCloud(200 + i * 350 + this.rng() * 100, 60 + this.rng() * 80);
    }
    for (let i = 0; i < 3; i++) {
      this.spawnRainCloud(400 + i * 500 + this.rng() * 150, 40 + this.rng() * 50);
    }
    this.nextCloudSpawnX = 2400;
  }

  /** A slow drifting white cloud. */
  private spawnDriftCloud(x: number, y: number): void {
    // scrollFactor 1 = clouds stay fixed in world space and only drift via
    // their tween, so they never appear to slide backwards when the player
    // moves right.
    const cloud = this.add.image(x, y, "cloud").setDepth(-20).setScrollFactor(1);
    // Gentle horizontal drift via tween.
    const speed = 12000 + this.rng() * 8000;
    this.tweens.add({
      targets: cloud,
      x: cloud.x + 300,
      duration: speed,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });
    this.clouds.push(cloud);
  }

  /** A darker rain cloud that continuously emits rain drops below it. */
  private spawnRainCloud(x: number, y: number): void {
    const image = this.add.image(x, y, "rainCloud").setDepth(-15).setScrollFactor(1);
    // Slow drift like the normal clouds.
    const speed = 14000 + this.rng() * 6000;
    this.tweens.add({
      targets: image,
      x: image.x + 200,
      duration: speed,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });

    const entry = { image, drops: [] as Phaser.GameObjects.Image[] };
    this.rainClouds.push(entry);

    // Emit rain drops on a timer for as long as the cloud exists.
    this.time.addEvent({
      delay: 180,
      loop: true,
      callback: () => this.emitRainDrop(entry),
    });
  }

  /** Spawns a single rain drop below a rain cloud that falls and fades. */
  private emitRainDrop(entry: { image: Phaser.GameObjects.Image; drops: Phaser.GameObjects.Image[] }): void {
    if (!entry.image.active) return;
    const drop = this.add
      .image(entry.image.x - 20 + this.rng() * 40, entry.image.y + 16, "rainDrop")
      .setDepth(-14)
      .setScrollFactor(1)
      .setAlpha(0.7);
    entry.drops.push(drop);
    this.tweens.add({
      targets: drop,
      y: drop.y + 280,
      alpha: 0,
      duration: 1400,
      ease: "cubic.in",
      onComplete: () => {
        drop.destroy();
        entry.drops = entry.drops.filter((d) => d !== drop);
      },
    });
  }

  private buildPlayer(): void {
    this.player = new Player(this, 80, GROUND_Y - 48, "player");
    this.physics.add.collider(this.player, this.ground);
    this.physics.add.overlap(this.player, this.coins, (_p, coinObj) => {
      const coin = coinObj as Phaser.Physics.Arcade.Sprite;
      coin.destroy();
      this.addScore(1);
      this.audio?.playCoin();
      popText(this, coin.x, coin.y - 10, "+1", "#f2c76a");
    });
    this.physics.add.overlap(this.player, this.luckyBoxes, (_p, boxObj) => {
      this.openLuckyBox(boxObj as Phaser.Physics.Arcade.Sprite);
    });
  }

  private buildHud(): void {
    this.hud = new HUD(this);
    this.hud.initEndless(START_LIVES);
  }

  /** Difficulty curve: maxTotal grows with score, capped at 60. */
  private currentMaxTotal(): number {
    return Math.min(60, 10 + Math.floor(this.score / 40) * 5);
  }

  /** Probability (0..1) that a given segment spawns a monster. */
  private monsterChance(): number {
    return Math.min(0.75, 0.30 + this.score / 350);
  }

  private generateSegment(): void {
    const maxTotal = this.currentMaxTotal();
    const roll = this.rng();

    // Segment types: solid ground (always first), ground+pits, platforms,
    // monster arena, hill (rising terrain), valley (descending terrain).
    // Keep the very first segment safe and flat.
    let kind: "solid" | "pit" | "platforms" | "monster" | "hill" | "valley";
    if (this.frontierX < 640) {
      kind = "solid";
    } else if (roll < 0.15) {
      kind = "solid";
    } else if (roll < 0.40) {
      kind = "pit";
    } else if (roll < 0.58) {
      kind = "platforms";
    } else if (roll < 0.73) {
      kind = "monster";
    } else if (roll < 0.87) {
      kind = "hill";
    } else {
      kind = "valley";
    }

    const segLen = 4 + Math.floor(this.rng() * 3);
    const segStart = this.frontierX;
    const segEnd = segStart + segLen * TILE;

    const tiles: Phaser.Physics.Arcade.Sprite[] = [];

    if (kind === "hill") {
      // Terrain rises in steps — each tile is higher than the last.
      const totalRise = Math.min(MAX_RISE, 2 + Math.floor(this.rng() * 5)) * STEP_SIZE;
      const stepPerTile = totalRise / segLen;
      for (let i = 0; i < segLen; i++) {
        const tx = segStart + i * TILE + TILE / 2;
        const tileY = this.currentGroundY + 32 - stepPerTile * i;
        const t = this.ground.create(tx, tileY, "groundTile") as Phaser.Physics.Arcade.Sprite;
        tiles.push(t);
      }
      this.currentGroundY -= totalRise;
      // Occasionally scatter coins on the hill.
      if (this.rng() < 0.4) {
        const cx = segStart + TILE + Math.floor(this.rng() * (segLen - 1)) * TILE + TILE / 2;
        const cy = this.currentGroundY - 30 + totalRise * 0.5;
        this.coins.create(cx, cy, "coin");
      }
    } else if (kind === "valley") {
      // Terrain descends in steps, then levels back to base ground.
      const totalDrop = Math.min(MAX_DROP, 2 + Math.floor(this.rng() * 3)) * STEP_SIZE;
      const halfLen = Math.floor(segLen / 2);
      // First half: descend.
      for (let i = 0; i < halfLen; i++) {
        const tx = segStart + i * TILE + TILE / 2;
        const tileY = this.currentGroundY + 32 + (totalDrop / halfLen) * i;
        const t = this.ground.create(tx, tileY, "groundTile") as Phaser.Physics.Arcade.Sprite;
        tiles.push(t);
      }
      // Second half: ascend back toward base.
      for (let i = halfLen; i < segLen; i++) {
        const tx = segStart + i * TILE + TILE / 2;
        const tileY = this.currentGroundY + 32 + totalDrop - (totalDrop / (segLen - halfLen)) * (i - halfLen);
        const t = this.ground.create(tx, tileY, "groundTile") as Phaser.Physics.Arcade.Sprite;
        tiles.push(t);
      }
      // Valley returns to the starting elevation.
    } else if (kind === "pit") {
      // Solid run then a 1-2 tile gap, at current elevation.
      const solid = segLen - (1 + Math.floor(this.rng() * 2));
      for (let i = 0; i < solid; i++) {
        const tx = segStart + i * TILE + TILE / 2;
        const t = this.ground.create(tx, this.currentGroundY + 32, "groundTile") as Phaser.Physics.Arcade.Sprite;
        tiles.push(t);
      }
    } else if (kind === "platforms") {
      // Solid ground underneath at current elevation, plus floating platforms.
      for (let i = 0; i < segLen; i++) {
        const tx = segStart + i * TILE + TILE / 2;
        const t = this.ground.create(tx, this.currentGroundY + 32, "groundTile") as Phaser.Physics.Arcade.Sprite;
        tiles.push(t);
      }
      const platY = this.currentGroundY - 120 - Math.floor(this.rng() * 60);
      const platTiles = 2 + Math.floor(this.rng() * 2);
      const platX = segStart + TILE + Math.floor(this.rng() * (segLen - platTiles - 1)) * TILE;
      for (let i = 0; i < platTiles; i++) {
        const pt = this.ground.create(platX + i * TILE, platY, "platformTile") as Phaser.Physics.Arcade.Sprite;
        tiles.push(pt);
      }
      for (let i = 0; i < platTiles; i++) {
        this.coins.create(platX + i * TILE + TILE / 2, platY - 30, "coin");
      }
    } else if (kind === "monster") {
      // Solid ground with a monster, at current elevation.
      for (let i = 0; i < segLen; i++) {
        const tx = segStart + i * TILE + TILE / 2;
        const t = this.ground.create(tx, this.currentGroundY + 32, "groundTile") as Phaser.Physics.Arcade.Sprite;
        tiles.push(t);
      }
      this.spawnMonster(segStart + segLen * TILE * 0.5, maxTotal);
    } else {
      // solid — flat ground at current elevation, with gradual return to base.
      // If we're elevated, gradually step back toward GROUND_Y.
      const elevationDiff = GROUND_Y - this.currentGroundY;
      if (Math.abs(elevationDiff) > STEP_SIZE) {
        // Step back toward base ground over this segment.
        const stepPerTile = elevationDiff / segLen;
        for (let i = 0; i < segLen; i++) {
          const tx = segStart + i * TILE + TILE / 2;
          const tileY = this.currentGroundY + 32 - stepPerTile * i;
          const t = this.ground.create(tx, tileY, "groundTile") as Phaser.Physics.Arcade.Sprite;
          tiles.push(t);
        }
        this.currentGroundY += elevationDiff * 0.6; // partial return
      } else {
        // Flat at base level.
        this.currentGroundY = GROUND_Y;
        for (let i = 0; i < segLen; i++) {
          const tx = segStart + i * TILE + TILE / 2;
          const t = this.ground.create(tx, GROUND_Y + 32, "groundTile") as Phaser.Physics.Arcade.Sprite;
          tiles.push(t);
        }
      }
      // Occasionally scatter coins on solid ground.
      if (this.rng() < 0.4) {
        const cx = segStart + TILE + Math.floor(this.rng() * (segLen - 1)) * TILE + TILE / 2;
        this.coins.create(cx, this.currentGroundY - 30, "coin");
      }
    }

    this.segments.push({ startX: segStart, endX: segEnd, tiles });
    this.frontierX = segEnd;

    // Occasionally spawn a monster on non-monster segments too, scaling
    // with difficulty, to keep pressure on.
    if (kind !== "monster" && kind !== "pit" && this.rng() < this.monsterChance() * 0.5) {
      this.spawnMonster(segStart + segLen * TILE * 0.5, maxTotal);
    }

    // Lucky boxes: spawn on solid and platform segments, floating just
    // above ground level so the player can grab them while walking or with
    // a small jump. ~22% chance per non-pit segment.
    if (kind !== "pit" && this.rng() < 0.22) {
      const bx = segStart + TILE + Math.floor(this.rng() * (segLen - 1)) * TILE + TILE / 2;
      const by = GROUND_Y - 48;
      this.luckyBoxes.create(bx, by, "luckyBox");
    }

    // Extend world bounds if we're approaching the edge.
    if (this.frontierX > this.worldEndX - 800) {
      this.worldEndX += 2048;
      this.physics.world.setBounds(0, 0, this.worldEndX, VIEW_H, true, true, true, false);
      this.cameras.main.setBounds(0, 0, this.worldEndX, VIEW_H);
    }
  }

  private spawnMonster(x: number, maxTotal: number): void {
    const question = generateAdditionQuestion({ maxTotal });
    const monster = new Monster(this, x, this.currentGroundY, question, 90, {
      onDefeated: (m) => {
        this.monstersDefeated++;
        this.addScore(10);
        this.audio?.playCorrect();
        shake(this, 0.006, 160);
        burstParticles(this, m.x, m.y - m.height / 2, "particle", 16, 220, 0xf2c76a);
        popText(this, m.x, m.y - m.height - 10, "+10", "#4ade80");
        this.monsters = this.monsters.filter((mm) => mm !== m);
        this.questionText?.destroy();
        this.questionText = undefined;
        this.analytics?.emit("enemy_defeated", { enemyType: "monster" });
        this.analytics?.emit("reward_collected", { rewardType: "coin", amount: 10 });
      },
      onHit: () => {
        this.analytics?.emit("player_death", { cause: "monster", x: this.player.x, y: this.player.y });
        this.loseLife();
      },
      onWrongAnswer: () => {
        this.showHint("Wrong answer!", "#f87171");
        this.audio?.playWrong();
        shake(this, 0.01, 180);
        this.analytics?.emit("player_death", { cause: "wrong_answer", x: this.player.x, y: this.player.y });
        this.loseLife();
      },
    });
    monster.registerCollisions(this.player, this.ground);
    this.monsters.push(monster);

    // Show the equation near the top of the screen while a monster is active.
    this.questionText?.destroy();
    this.questionText = this.add
      .text(this.scale.width / 2, 60, `${question.operandA} + ${question.operandB} = ?`, {
        fontFamily: "sans-serif",
        fontSize: "30px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#00000080",
        padding: { x: 14, y: 6 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(100);
  }

  private addScore(amount: number): void {
    this.score += amount;
    this.hud?.updateScore(this.score);
  }

  /**
   * Opens a lucky box and grants a random reward: extra life (rare), a
   * bundle of points, or a few coins. The box is consumed on open.
   */
  private openLuckyBox(box: Phaser.Physics.Arcade.Sprite): void {
    if (!box.active) return;
    box.destroy();
    this.audio?.playLucky();
    flash(this, "#facc15", 120);
    shake(this, 0.004, 120);
    burstParticles(this, box.x, box.y, "particle", 14, 200, 0x7c3aed);

    // Bounce animation + pop effect.
    const pop = this.add.image(box.x, box.y, "luckyBox").setDepth(50);
    this.tweens.add({
      targets: pop,
      scaleX: 2,
      scaleY: 2,
      alpha: 0,
      duration: 400,
      onComplete: () => pop.destroy(),
    });

    // Weighted random reward: 15% extra life, 50% points, 35% coins.
    const roll = this.rng();
    if (roll < 0.15 && this.lives < 5) {
      this.lives++;
      this.hud?.updateHearts(this.lives);
      popText(this, box.x, box.y - 20, "Lucky! +1 Life", "#f472b6");
    } else if (roll < 0.65) {
      const pts = 5 + Math.floor(this.rng() * 16);
      this.addScore(pts);
      popText(this, box.x, box.y - 20, `Lucky! +${pts}`, "#facc15");
    } else {
      const coinCount = 1 + Math.floor(this.rng() * 3);
      this.addScore(coinCount);
      popText(this, box.x, box.y - 20, `Lucky! +${coinCount} coins`, "#facc15");
    }
  }

  private loseLife(): void {
    if (this.time.now < this.invulnerableUntil) return;
    this.lives--;
    this.invulnerableUntil = this.time.now + 900;
    this.hud?.updateHearts(this.lives);
    this.audio?.playDamage();
    // Escalate music mood as the player gets into danger.
    if (this.lives <= 1) this.audio?.setMood("combat");
    else if (this.score > 100) this.audio?.setMood("combat");
    shake(this, 0.012, 220);
    flash(this, "#ff0000", 100);
    // Flash the player.
    this.player.setTint(0xff0000);
    this.time.delayedCall(200, () => this.player.clearTint());
    // Knockback + respawn at last safe spot.
    this.player.respawnAt(this.lastSafeX, this.lastSafeY);
    this.player.setVelocity(-150, -300);
    if (this.lives <= 0) this.gameOver();
  }

  private gameOver(): void {
    // Persist stats to the save profile.
    if (this.profile && this.saveService) {
      this.profile.stats.totalQuestionsAttempted += this.monstersDefeated;
      this.profile.stats.totalCorrectAnswers += this.monstersDefeated;
      this.saveService.save(this.profile);
    }
    this.analytics?.emit("session_ended", { durationMs: this.time.now });
    this.scene.start("GameOver", {
      score: this.score,
      monstersDefeated: this.monstersDefeated,
    });
  }

  private showHint(message: string, color: string): void {
    this.hint?.destroy();
    this.hint = this.add
      .text(this.scale.width / 2, 110, message, {
        fontFamily: "sans-serif",
        fontSize: "22px",
        color,
        backgroundColor: "#00000090",
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(101);
    this.time.delayedCall(1100, () => this.hint?.destroy());
  }

  /** Destroy ground tiles and monsters far behind the player to free memory. */
  private recycleBehind(): void {
    const cutoff = this.player.x - RECYCLE_BEHIND;
    if (cutoff <= 0) return;
    const remaining: Segment[] = [];
    for (const seg of this.segments) {
      if (seg.endX < cutoff) {
        for (const t of seg.tiles) t.destroy();
      } else {
        remaining.push(seg);
      }
    }
    this.segments = remaining;

    // Remove monsters that have fallen off the left edge.
    this.monsters = this.monsters.filter((m) => {
      if (m.x < cutoff - 200 || !m.active) {
        m.destroy();
        return false;
      }
      return true;
    });

    // Recycle lucky boxes and coins behind the player.
    this.luckyBoxes.children.each((child) => {
      const b = child as Phaser.Physics.Arcade.Sprite;
      if (b.x < cutoff) b.destroy();
      return true;
    });
    this.coins.children.each((child) => {
      const c = child as Phaser.Physics.Arcade.Sprite;
      if (c.x < cutoff) c.destroy();
      return true;
    });
  }

  update(time: number, delta: number): void {
    if (!this.player || !this.inputManager) return;
    const input = this.inputManager.getState();
    this.player.update(input, delta);
    this.player.updateAnimation();

    // Smart camera follow.
    this.cameraDirector?.update(delta, this.player.isDashing, this.player.body.velocity.x, this.player.body.velocity.y);

    // Update day/night cycle.
    this.dayNight?.update(delta);

    // Dash trail particle puff.
    if (this.player.dashedThisFrame) {
      burstParticles(this, this.player.x, this.player.y, "particle", 8, 140, 0x4bbccd);
    }

    // Track last safe ground position (when standing on ground, not on a
    // monster's answer platform). Use a wide Y range to accommodate hills.
    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    if (onGround && this.player.y > GROUND_Y - 250 && this.player.y < GROUND_Y + 50) {
      this.lastSafeX = this.player.x;
      this.lastSafeY = this.player.y;
    }

    // Generate more terrain as the player approaches the frontier.
    while (this.frontierX < this.player.x + 1400) this.generateSegment();

    // Spawn new clouds ahead of the player as they advance.
    this.maybeSpawnClouds();

    // Recycle behind.
    this.recycleBehind();

    // Update monsters.
    for (const m of this.monsters) m.update(time, delta);

    // Fell into a pit.
    if (this.player.y > VIEW_H + 100) {
      this.analytics?.emit("player_death", { cause: "pit", x: this.player.x, y: this.player.y });
      this.loseLife();
    }
  }

  /** Spawns drift/rain clouds ahead of the player and cleans up old ones. */
  private maybeSpawnClouds(): void {
    const camRight = this.cameras.main.scrollX + this.scale.width;
    while (this.nextCloudSpawnX < camRight + 400) {
      // ~70% drift cloud, ~30% rain cloud.
      if (this.rng() < 0.7) {
        this.spawnDriftCloud(this.nextCloudSpawnX, 50 + this.rng() * 90);
      } else {
        this.spawnRainCloud(this.nextCloudSpawnX, 30 + this.rng() * 60);
      }
      this.nextCloudSpawnX += 250 + this.rng() * 300;
    }
    // Clean up clouds far behind the camera.
    const camLeft = this.cameras.main.scrollX - 600;
    this.clouds = this.clouds.filter((c) => {
      if (c.x < camLeft || !c.active) {
        c.destroy();
        return false;
      }
      return true;
    });
    this.rainClouds = this.rainClouds.filter((rc) => {
      if (rc.image.x < camLeft || !rc.image.active) {
        rc.image.destroy();
        for (const d of rc.drops) d.destroy();
        return false;
      }
      return true;
    });
  }
}
