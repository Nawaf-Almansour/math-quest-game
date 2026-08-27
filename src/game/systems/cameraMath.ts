/**
 * Pure camera math helpers — no Phaser dependency, so they can be
 * unit-tested in a Node environment without a DOM.
 */

export interface CameraDirectorSettings {
  /** Horizontal look-ahead distance (px) at max velocity. */
  lookAheadX: number;
  /** How quickly the look-ahead offset eases toward its target (0..1, higher = snappier). */
  lookAheadLerp: number;
  /** Multiplier applied to look-ahead while dashing. */
  dashLookAheadMultiplier: number;
  /** Vertical dead-zone half-height (px). Camera only moves vertically when the player exits this band. */
  verticalDeadZone: number;
  /** Downward bias (px) added to the vertical follow target so the camera sits slightly below the player. */
  fallBias: number;
  /** Extra downward bias (px) when the player is falling fast. */
  fastFallBias: number;
  /** Fall speed (px/s) above which the fast-fall bias kicks in. */
  fastFallThreshold: number;
  /** Upward look offset (px) applied when the player has sustained upward velocity. */
  upwardLookOffset: number;
  /** Vertical smoothing lerp factor (0..1). */
  verticalLerp: number;
  /** If true, all camera effects (shake, zoom tweens) are suppressed and transitions snap. */
  reducedMotion: boolean;
}

export const DEFAULT_CAMERA_SETTINGS: CameraDirectorSettings = {
  lookAheadX: 80,
  lookAheadLerp: 0.08,
  dashLookAheadMultiplier: 1.8,
  verticalDeadZone: 60,
  fallBias: 40,
  fastFallBias: 80,
  fastFallThreshold: 400,
  upwardLookOffset: 50,
  verticalLerp: 0.06,
  reducedMotion: false,
};

/**
 * A camera zone definition. When the player enters the zone's trigger
 * rect, the camera lerps to the zone's target rect (or locks to it).
 */
export interface CameraZone {
  /** Trigger rectangle in world space. */
  trigger: { x: number; y: number; width: number; height: number };
  /** Camera target rectangle in world space. Defaults to the trigger rect. */
  target?: { x: number; y: number; width: number; height: number };
  /** If true, the camera locks hard to the target (no follow). */
  lock?: boolean;
  /** Optional zoom multiplier while inside this zone. */
  zoom?: number;
}

/**
 * Computes the horizontal look-ahead offset based on player velocity.
 * Returns a value proportional to velocity, capped at lookAheadX.
 */
export function computeLookAheadX(
  velocityX: number,
  maxSpeed: number,
  settings: CameraDirectorSettings,
  isDashing: boolean,
): number {
  if (maxSpeed <= 0) return 0;
  const base = settings.lookAheadX;
  const multiplier = isDashing ? settings.dashLookAheadMultiplier : 1;
  const clampedSpeed = Math.max(-maxSpeed, Math.min(maxSpeed, velocityX));
  const ratio = clampedSpeed / maxSpeed;
  return ratio * base * multiplier;
}

/**
 * Computes the vertical camera target offset relative to the player.
 * Combines the resting fall bias with a larger bias when falling fast
 * and an upward offset when rising.
 */
export function computeVerticalOffset(
  velocityY: number,
  settings: CameraDirectorSettings,
): number {
  if (velocityY > settings.fastFallThreshold) {
    return settings.fallBias + settings.fastFallBias;
  }
  if (velocityY < -50) {
    return settings.fallBias - settings.upwardLookOffset;
  }
  return settings.fallBias;
}

/**
 * Determines whether the vertical dead-zone has been exceeded and, if so,
 * returns the amount the camera should move (signed). Returns 0 when the
 * player is within the dead zone.
 */
export function computeDeadZoneExcess(
  playerY: number,
  cameraCenterY: number,
  settings: CameraDirectorSettings,
): number {
  const delta = playerY - cameraCenterY;
  if (Math.abs(delta) <= settings.verticalDeadZone) return 0;
  const sign = Math.sign(delta);
  return sign * (Math.abs(delta) - settings.verticalDeadZone);
}
