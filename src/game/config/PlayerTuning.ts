/**
 * Centralized tuning configuration for the player controller.
 *
 * All movement, jump, and dash constants live here so they can be:
 *   - overridden per-level (e.g. disable dash, change air-jump count),
 *   - unit-tested in isolation,
 *   - tweaked without editing Player.ts.
 *
 * Merge a partial override with `mergePlayerTuning()` to keep defaults
 * for any field the caller omits.
 */
export interface PlayerTuning {
  // --- Horizontal movement -------------------------------------------------
  /** Cruising walk speed (px/s). */
  moveSpeed: number;
  /** Optional faster sprint speed (px/s); used when sprint input is held. */
  sprintSpeed: number;
  /** Ground acceleration toward target speed (px/s^2). */
  acceleration: number;
  /** Air acceleration toward target speed (px/s^2). Lower than ground. */
  airAcceleration: number;
  /** Ground drag (px/s^2) applied when no input is held. */
  drag: number;
  /** Air drag (px/s^2) applied when no input is held. Usually 0. */
  airDrag: number;
  /** Acceleration multiplier when input opposes current velocity (reversal boost). */
  reversalBoost: number;
  /** Enables the sprint state (hold sprint input). */
  sprintEnabled: boolean;

  // --- Jump ----------------------------------------------------------------
  /** Initial ground-jump velocity (px/s, negative = up). */
  jumpVelocity: number;
  /** Air-jump velocity (px/s, negative = up). */
  airJumpVelocity: number;
  /** Maximum air jumps allowed before landing. */
  maxAirJumps: number;
  /** Coyote time: ms after leaving ground a jump still counts as grounded. */
  coyoteTimeMs: number;
  /** Jump buffer: ms a jump press is remembered before landing. */
  jumpBufferMs: number;
  /** Landing forgiveness: ms after leaving ground still treated as grounded for jump. */
  landingForgivenessMs: number;
  /** Post-landing jump queue: ms a buffered jump fires after landing. */
  postLandJumpQueueMs: number;
  /** Variable jump height: velocity multiplier when jump released early. */
  jumpCutMultiplier: number;
  /** Gravity scale applied near the jump apex (|vy| small) for floatier hang. */
  apexGravityScale: number;
  /** Gravity scale applied while falling (vy > 0) for snappier arcs. */
  fallGravityScale: number;
  /** Velocity range (px/s) within which apex gravity is used. */
  apexWindow: number;
  /** Maximum downward speed (px/s). */
  terminalFallSpeed: number;

  // --- Wall jump / slide (flag-gated; off by default until wall tiles exist) --
  wallJumpEnabled: boolean;
  wallSlideEnabled: boolean;
  /** Velocity applied on wall jump (px/s). */
  wallJumpVelocityX: number;
  wallJumpVelocityY: number;
  /** Max slide speed while clinging to a wall (px/s). */
  wallSlideMaxSpeed: number;
  /** ms after a wall jump before wall cling re-engages. */
  wallJumpLockoutMs: number;

  // --- Dash ----------------------------------------------------------------
  /** Enables the dash ability. Levels can disable it. */
  dashEnabled: boolean;
  /** Dash speed (px/s). */
  dashSpeed: number;
  /** Dash active duration (ms). */
  dashDurationMs: number;
  /** Dash cooldown (ms) before another dash is allowed. */
  dashCooldownMs: number;
  /** Deceleration (px/s^2) during dash recovery (post-active slow-down). */
  dashRecoveryDecel: number;
  /** Enables the dash afterimage trail. */
  dashTrailEnabled: boolean;
}

export const DEFAULT_PLAYER_TUNING: PlayerTuning = {
  // Movement
  moveSpeed: 250,
  sprintSpeed: 360,
  acceleration: 1500,
  airAcceleration: 900,
  drag: 1200,
  airDrag: 0,
  reversalBoost: 1.6,
  sprintEnabled: false,

  // Jump
  jumpVelocity: -620,
  airJumpVelocity: -560,
  maxAirJumps: 5,
  coyoteTimeMs: 120,
  jumpBufferMs: 130,
  landingForgivenessMs: 80,
  postLandJumpQueueMs: 100,
  jumpCutMultiplier: 0.45,
  apexGravityScale: 0.5,
  fallGravityScale: 1.2,
  apexWindow: 80,
  terminalFallSpeed: 1000,

  // Wall (off by default — no wall tiles yet)
  wallJumpEnabled: false,
  wallSlideEnabled: false,
  wallJumpVelocityX: 320,
  wallJumpVelocityY: -420,
  wallSlideMaxSpeed: 80,
  wallJumpLockoutMs: 200,

  // Dash
  dashEnabled: true,
  dashSpeed: 480,
  dashDurationMs: 160,
  dashCooldownMs: 600,
  dashRecoveryDecel: 2400,
  dashTrailEnabled: true,
};

/**
 * Merge a partial tuning override on top of the defaults.
 * Only the supplied fields replace defaults; the rest are inherited.
 */
export function mergePlayerTuning(override: Partial<PlayerTuning>): PlayerTuning {
  return { ...DEFAULT_PLAYER_TUNING, ...override };
}
