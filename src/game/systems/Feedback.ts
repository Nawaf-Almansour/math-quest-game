import Phaser from "phaser";

/**
 * Centralised "juice" helpers: camera shake/flash and floating score popups.
 * Kept tiny and side-effect-only so any scene can call them without wiring.
 */

/** Shake the main camera. Intensity ~0.01 is a light nudge, ~0.02 is a hit. */
export function shake(scene: Phaser.Scene, intensity = 0.01, durationMs = 200): void {
  scene.cameras.main.shake(durationMs, intensity);
}

/** Full-screen colour flash. */
export function flash(scene: Phaser.Scene, color = "#ffffff", durationMs = 120): void {
  const hex = Phaser.Display.Color.HexStringToColor(color).color;
  scene.cameras.main.flash(durationMs, (hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff);
}

/**
 * A short text that floats upward and fades — used for "+10", "+1 Life", etc.
 * `x`/`y` are in world space unless `screenSpace` is true (then scrollFactor 0).
 */
export function popText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  message: string,
  color = "#ffffff",
  screenSpace = false,
): void {
  const text = scene.add
    .text(x, y, message, {
      fontFamily: "sans-serif",
      fontSize: "22px",
      fontStyle: "bold",
      color,
      stroke: "#000000",
      strokeThickness: 3,
    })
    .setOrigin(0.5)
    .setDepth(150);
  if (screenSpace) text.setScrollFactor(0);
  scene.tweens.add({
    targets: text,
    y: y - 50,
    alpha: 0,
    duration: 800,
    ease: "cubic.out",
    onComplete: () => text.destroy(),
  });
}

/**
 * Burst a handful of particles from a texture key. Uses the Phaser 3.60+
 * particle emitter API (`scene.add.particles(x, y, key, config)`).
 */
export function burstParticles(
  scene: Phaser.Scene,
  x: number,
  y: number,
  textureKey: string,
  count = 12,
  speed = 180,
  color = 0xffffff,
): void {
  const emitter = scene.add.particles(x, y, textureKey, {
    speed: { min: speed * 0.4, max: speed },
    angle: { min: 0, max: 360 },
    scale: { start: 0.8, end: 0 },
    lifespan: 500,
    quantity: count,
    emitting: false,
    tint: color,
  });
  emitter.explode(count);
  scene.time.delayedCall(600, () => emitter.destroy());
}
