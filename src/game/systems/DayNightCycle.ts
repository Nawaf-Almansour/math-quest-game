import Phaser from "phaser";

/**
 * Day/Night cycle system for Math Quest.
 *
 * Features:
 *   - Sun and moon arcs across the sky
 *   - Smooth sky color transitions: dawn → day → dusk → night → dawn
 *   - Stars appear at night, fade during day
 *   - Ambient light overlay that darkens at night
 *   - Configurable cycle duration (default 60s full cycle)
 *
 * The system is pure-visual: it does not affect gameplay, only the
 * atmosphere. It uses camera-fixed elements (scrollFactor 0) so the
 * sky/sun/moon stay visible regardless of camera position.
 */

export type TimeOfDay = "dawn" | "day" | "dusk" | "night";

interface SkyPhase {
  name: TimeOfDay;
  top: number; // top sky color (0xRRGGBB)
  bottom: number; // bottom sky color
  ambient: number; // ambient overlay alpha (0 = no darkening)
  ambientColor: number;
}

const PHASES: SkyPhase[] = [
  // Dawn: warm orange-pink
  { name: "dawn", top: 0xf4a261, bottom: 0xfde6c8, ambient: 0.05, ambientColor: 0xff8c42 },
  // Day: lime sky (matches original Math Quest palette)
  { name: "day", top: 0xdbe86b, bottom: 0xf0f3d4, ambient: 0, ambientColor: 0x000000 },
  // Dusk: deep orange / purple
  { name: "dusk", top: 0x6c5b7b, bottom: 0xd97742, ambient: 0.12, ambientColor: 0x4a2c5e },
  // Night: deep blue / indigo
  { name: "night", top: 0x1a1a3e, bottom: 0x2d2d5e, ambient: 0.35, ambientColor: 0x0a0a2e },
];

export class DayNightCycle {
  private scene: Phaser.Scene;
  private cycleDurationMs: number;
  private elapsed = 0;
  private sun?: Phaser.GameObjects.Arc;
  private moon?: Phaser.GameObjects.Arc;
  private sunGlow?: Phaser.GameObjects.Arc;
  private stars: Phaser.GameObjects.Arc[] = [];
  private ambientOverlay?: Phaser.GameObjects.Rectangle;
  private skyGradient?: Phaser.GameObjects.Rectangle;
  private currentPhaseIndex = 1; // start at "day"
  private paused = false;

  constructor(scene: Phaser.Scene, options?: { cycleDurationMs?: number; startTime?: TimeOfDay }) {
    this.scene = scene;
    this.cycleDurationMs = options?.cycleDurationMs ?? 60000;

    // Set starting phase.
    const startName = options?.startTime ?? "day";
    this.currentPhaseIndex = PHASES.findIndex((p) => p.name === startName);
    if (this.currentPhaseIndex < 0) this.currentPhaseIndex = 1;
    // Advance elapsed to the start of that phase.
    this.elapsed = (this.currentPhaseIndex / PHASES.length) * this.cycleDurationMs;

    this.build();
  }

  private build(): void {
    const { width, height } = this.scene.scale;

    // Sky gradient rectangle (we'll tint it).
    this.skyGradient = this.scene.add
      .rectangle(0, 0, width, height, 0xdbe86b, 1)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-100);

    // Sun: yellow circle with glow.
    this.sunGlow = this.scene.add
      .circle(width * 0.5, height * 0.2, 50, 0xffeb3b, 0.2)
      .setScrollFactor(0)
      .setDepth(-99);
    this.sun = this.scene.add
      .circle(width * 0.5, height * 0.2, 24, 0xfff176, 1)
      .setStrokeStyle(2, 0xffd54f, 0.8)
      .setScrollFactor(0)
      .setDepth(-98);

    // Moon: pale silver circle.
    this.moon = this.scene.add
      .circle(width * 0.5, height * 0.2, 20, 0xe0e0e0, 1)
      .setStrokeStyle(2, 0xbdbdbd, 0.6)
      .setScrollFactor(0)
      .setDepth(-98)
      .setAlpha(0);

    // Stars: scatter across upper portion of sky.
    for (let i = 0; i < 40; i++) {
      const star = this.scene.add
        .circle(
          Phaser.Math.Between(0, width),
          Phaser.Math.Between(0, height * 0.5),
          Phaser.Math.Between(1, 3),
          0xffffff,
          0,
        )
        .setScrollFactor(0)
        .setDepth(-97);
      this.stars.push(star);
    }

    // Ambient overlay (darkens the scene at night).
    this.ambientOverlay = this.scene.add
      .rectangle(0, 0, width, height, 0x000000, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(500); // above game, below UI

    this.applyPhase(PHASES[this.currentPhaseIndex], 1);
  }

  /** Get the fractional position in the cycle (0..1). */
  private get cycleFraction(): number {
    return (this.elapsed % this.cycleDurationMs) / this.cycleDurationMs;
  }

  /** Get the current phase index based on cycle fraction. */
  private get phaseIndex(): number {
    return Math.floor(this.cycleFraction * PHASES.length) % PHASES.length;
  }

  /** Get the interpolation factor within the current phase (0..1). */
  private get phaseFraction(): number {
    const segmentSize = 1 / PHASES.length;
    return (this.cycleFraction % segmentSize) / segmentSize;
  }

  /** Lerp between two hex colors. */
  private lerpColor(a: number, b: number, t: number): number {
    const ar = (a >> 16) & 0xff;
    const ag = (a >> 8) & 0xff;
    const ab = a & 0xff;
    const br = (b >> 16) & 0xff;
    const bg = (b >> 8) & 0xff;
    const bb = b & 0xff;
    const r = Math.round(ar + (br - ar) * t);
    const g = Math.round(ag + (bg - ag) * t);
    const bl = Math.round(ab + (bb - ab) * t);
    return (r << 16) | (g << 8) | bl;
  }

  /** Apply a phase with optional interpolation factor. */
  private applyPhase(phase: SkyPhase, _t: number): void {
    if (!this.skyGradient || !this.ambientOverlay) return;

    // Interpolate from current phase to next.
    const nextPhase = PHASES[(this.currentPhaseIndex + 1) % PHASES.length];
    const t = this.phaseFraction;

    const topColor = this.lerpColor(phase.top, nextPhase.top, t);
    const ambientAlpha = phase.ambient + (nextPhase.ambient - phase.ambient) * t;
    const ambientColor = this.lerpColor(phase.ambientColor, nextPhase.ambientColor, t);

    // Use a solid color for the sky (gradient would need WebGL shader).
    this.skyGradient.setFillStyle(topColor, 1);

    this.ambientOverlay.setFillStyle(ambientColor, ambientAlpha);
  }

  /** Update sun/moon position based on cycle fraction. */
  private updateCelestialBodies(): void {
    if (!this.sun || !this.moon || !this.sunGlow) return;
    const { width, height } = this.scene.scale;
    const frac = this.cycleFraction;

    // Sun arcs from left (0) to right (1) during day phases (0..0.5 of cycle).
    // Night phases (0.5..1) the moon takes over.
    const isDaytime = frac < 0.5;

    if (isDaytime) {
      const sunFrac = frac / 0.5; // 0..1 across the day
      const sunX = width * (0.1 + sunFrac * 0.8);
      // Parabolic arc: high in the middle.
      const sunY = height * 0.5 - Math.sin(sunFrac * Math.PI) * height * 0.35;
      this.sun.setPosition(sunX, sunY).setAlpha(1);
      this.sunGlow.setPosition(sunX, sunY).setAlpha(0.3);
      // Fade moon out.
      this.moon.setAlpha(0);
    } else {
      const moonFrac = (frac - 0.5) / 0.5; // 0..1 across the night
      const moonX = width * (0.1 + moonFrac * 0.8);
      const moonY = height * 0.5 - Math.sin(moonFrac * Math.PI) * height * 0.35;
      this.moon.setPosition(moonX, moonY).setAlpha(1);
      // Fade sun out.
      this.sun.setAlpha(0);
      this.sunGlow.setAlpha(0);
    }

    // Stars: visible at night, hidden during day.
    const nightFactor = this.getNightFactor();
    for (const star of this.stars) {
      star.setAlpha(nightFactor * Phaser.Math.FloatBetween(0.5, 1));
    }
  }

  /** Returns 0 during full day, 1 during full night, interpolated in between. */
  private getNightFactor(): number {
    const frac = this.cycleFraction;
    // Night is strongest at frac ~0.75 (middle of night phases).
    if (frac < 0.4) return 0;
    if (frac < 0.5) return (frac - 0.4) / 0.1; // fade in at dusk
    if (frac < 0.9) return 1;
    return 1 - (frac - 0.9) / 0.1; // fade out at dawn
  }

  /** Called each frame by the scene. */
  update(_delta: number): void {
    if (this.paused) return;
    this.elapsed += _delta;

    // Check for phase transition.
    const newPhaseIndex = this.phaseIndex;
    if (newPhaseIndex !== this.currentPhaseIndex) {
      this.currentPhaseIndex = newPhaseIndex;
    }

    this.applyPhase(PHASES[this.currentPhaseIndex], this.phaseFraction);
    this.updateCelestialBodies();
  }

  /** Get the current time of day name. */
  getTimeOfDay(): TimeOfDay {
    return PHASES[this.currentPhaseIndex].name;
  }

  /** Pause the cycle (e.g. during boss fights). */
  pause(): void {
    this.paused = true;
  }

  /** Resume the cycle. */
  resume(): void {
    this.paused = false;
  }

  /** Skip to a specific time of day. */
  setTimeOfDay(time: TimeOfDay): void {
    const idx = PHASES.findIndex((p) => p.name === time);
    if (idx < 0) return;
    this.currentPhaseIndex = idx;
    this.elapsed = (idx / PHASES.length) * this.cycleDurationMs;
  }

  /** Resize handler — repositions sky and ambient overlay. */
  resize(width: number, height: number): void {
    this.skyGradient?.setSize(width, height);
    this.ambientOverlay?.setSize(width, height);
    // Stars stay in place (they're fixed positions in upper sky).
  }

  destroy(): void {
    this.sun?.destroy();
    this.moon?.destroy();
    this.sunGlow?.destroy();
    this.stars.forEach((s) => s.destroy());
    this.stars = [];
    this.ambientOverlay?.destroy();
    this.skyGradient?.destroy();
  }
}
