import Phaser from "phaser";
import type { InputManager } from "../systems/InputManager.ts";
import type { AudioManager } from "../../audio/AudioManager.ts";
import { mergePlayerTuning, type PlayerTuning } from "../config/PlayerTuning.ts";

/**
 * The player-controlled character. Handles horizontal movement with
 * acceleration/drag, jumping with coyote time + jump buffering, an
 * air-dash for extra excitement, squash & stretch on jump/land, and
 * exposes simple state for the animation controller to consume later.
 *
 * All movement constants are driven by a `PlayerTuning` config so they
 * can be overridden per-level and unit-tested in isolation.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly tuning: PlayerTuning;

  private timeSinceGrounded = Number.POSITIVE_INFINITY;
  private timeSinceJumpPressed = Number.POSITIVE_INFINITY;
  private timeSinceLeftGround = Number.POSITIVE_INFINITY;
  private timeSinceLanded = Number.POSITIVE_INFINITY;
  private airJumpsUsed = 0;
  /** Bumped when an air jump fires, so scenes can play a particle effect. */
  airJumpedThisFrame = false;
  /** Bumped when a dash fires this frame, so scenes can play a particle effect. */
  dashedThisFrame = false;
  /** Bumped when a wall jump fires this frame, so scenes can play a particle effect. */
  wallJumpedThisFrame = false;
  /** Bumped when the player lands this frame, so scenes can spawn dust. */
  landedThisFrame = false;

  private dashTimeLeft = 0;
  private dashCooldownLeft = 0;
  private dashDir = 1;
  private dashRecovering = false;
  private wasOnGround = true;
  private audio?: AudioManager;

  // Wall state
  private touchingWallLeft = false;
  private touchingWallRight = false;
  private wallJumpLockoutLeft = 0;

  // Debug overlay removed — was drawing a velocity vector line during play.

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    tuningOverride?: Partial<PlayerTuning>,
  ) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.tuning = mergePlayerTuning(tuningOverride ?? {});

    this.setCollideWorldBounds(true);
    this.setMaxVelocity(this.tuning.moveSpeed, this.tuning.terminalFallSpeed);
    this.setDragX(this.tuning.drag);
    this.body.setSize(this.width * 0.6, this.height * 0.9);
    this.audio = scene.game.registry.get("audio") as AudioManager | undefined;

    // Debug overlay disabled — was showing a velocity vector line during play.
    // Re-enable only when explicitly debugging via a flag.
    void import.meta.env.DEV;
  }

  update(input: ReturnType<InputManager["getState"]>, deltaMs: number): void {
    const onGround = this.body.blocked.down || this.body.touching.down;
    this.airJumpedThisFrame = false;
    this.dashedThisFrame = false;
    this.wallJumpedThisFrame = false;
    this.landedThisFrame = false;

    // Track wall contact (blocked left/right means pressing into a wall).
    this.touchingWallLeft = this.body.blocked.left || this.body.touching.left;
    this.touchingWallRight = this.body.blocked.right || this.body.touching.right;

    if (onGround) {
      this.airJumpsUsed = 0;
      this.timeSinceLeftGround = 0;
    } else {
      this.timeSinceLeftGround += deltaMs;
    }

    this.timeSinceGrounded = onGround ? 0 : this.timeSinceGrounded + deltaMs;
    this.timeSinceJumpPressed = input.jumpJustPressed ? 0 : this.timeSinceJumpPressed + deltaMs;
    this.timeSinceLanded = onGround ? 0 : this.timeSinceLanded + deltaMs;

    if (this.dashCooldownLeft > 0) this.dashCooldownLeft -= deltaMs;
    if (this.wallJumpLockoutLeft > 0) this.wallJumpLockoutLeft -= deltaMs;

    // --- Dash -----------------------------------------------------------
    if (
      this.tuning.dashEnabled &&
      input.dashJustPressed &&
      this.dashCooldownLeft <= 0 &&
      this.dashTimeLeft <= 0 &&
      !this.dashRecovering
    ) {
      this.dashDir = input.left && !input.right ? -1 : input.right && !input.left ? 1 : this.flipX ? -1 : 1;
      this.dashTimeLeft = this.tuning.dashDurationMs;
      this.dashCooldownLeft = this.tuning.dashCooldownMs;
      this.dashedThisFrame = true;
      this.dashRecovering = false;
      this.audio?.playDash();
    }

    if (this.dashTimeLeft > 0) {
      this.dashTimeLeft -= deltaMs;
      // During a dash, override horizontal motion and reduce gravity drag.
      this.setVelocityX(this.dashDir * this.tuning.dashSpeed);
      this.setMaxVelocity(this.tuning.dashSpeed, this.tuning.terminalFallSpeed);
      // Dash ends on wall hit.
      if ((this.dashDir < 0 && this.touchingWallLeft) || (this.dashDir > 0 && this.touchingWallRight)) {
        this.dashTimeLeft = 0;
        this.dashRecovering = true;
      }
      if (this.dashTimeLeft <= 0) {
        this.dashRecovering = true;
      }
    } else {
      this.setMaxVelocity(this.tuning.sprintEnabled && input.sprintDown ? this.tuning.sprintSpeed : this.tuning.moveSpeed, this.tuning.terminalFallSpeed);

      if (this.dashRecovering) {
        // Decelerate from dash speed toward target speed.
        const targetSpeed = this.tuning.sprintEnabled && input.sprintDown ? this.tuning.sprintSpeed : this.tuning.moveSpeed;
        const currentSpeed = Math.abs(this.body.velocity.x);
        if (currentSpeed <= targetSpeed + 5) {
          this.dashRecovering = false;
        } else {
          const decel = this.tuning.dashRecoveryDecel;
          const sign = Math.sign(this.body.velocity.x);
          const newSpeed = Math.max(targetSpeed, currentSpeed - decel * (deltaMs / 1000));
          this.setVelocityX(sign * newSpeed);
          this.setAccelerationX(0);
        }
      }

      if (!this.dashRecovering) {
        this.applyHorizontalMovement(input, onGround, deltaMs);
      }
    }

    // --- Jump logic -----------------------------------------------------
    const withinCoyoteWindow = this.timeSinceGrounded <= this.tuning.coyoteTimeMs;
    const withinLandingForgiveness = this.timeSinceLeftGround <= this.tuning.landingForgivenessMs;
    const jumpBuffered = this.timeSinceJumpPressed <= this.tuning.jumpBufferMs;
    const postLandQueue = this.timeSinceLanded <= this.tuning.postLandJumpQueueMs;
    const effectivelyGrounded = onGround || withinCoyoteWindow || withinLandingForgiveness;

    const canGroundJump = jumpBuffered && effectivelyGrounded;
    const canPostLandJump = !effectivelyGrounded && postLandQueue && jumpBuffered && this.timeSinceLanded <= this.tuning.postLandJumpQueueMs;
    const canAirJump =
      jumpBuffered && !effectivelyGrounded && this.airJumpsUsed < this.tuning.maxAirJumps && this.wallJumpLockoutLeft <= 0;
    const canWallJump =
      this.tuning.wallJumpEnabled &&
      jumpBuffered &&
      !effectivelyGrounded &&
      (this.touchingWallLeft || this.touchingWallRight) &&
      this.wallJumpLockoutLeft <= 0;

    if (canGroundJump || canPostLandJump) {
      this.setVelocityY(this.tuning.jumpVelocity);
      this.timeSinceGrounded = Number.POSITIVE_INFINITY;
      this.timeSinceJumpPressed = Number.POSITIVE_INFINITY;
      this.timeSinceLanded = Number.POSITIVE_INFINITY;
      this.squashStretch(0.8, 1.2);
      this.audio?.playJump();
    } else if (canWallJump) {
      const wallDir = this.touchingWallLeft ? 1 : -1;
      this.setVelocity(this.tuning.wallJumpVelocityX * wallDir, this.tuning.wallJumpVelocityY);
      this.setFlipX(wallDir < 0);
      this.wallJumpLockoutLeft = this.tuning.wallJumpLockoutMs;
      this.timeSinceJumpPressed = Number.POSITIVE_INFINITY;
      this.airJumpsUsed = 0;
      this.wallJumpedThisFrame = true;
      this.squashStretch(0.85, 1.15);
      this.audio?.playJump();
    } else if (canAirJump) {
      this.setVelocityY(this.tuning.airJumpVelocity);
      this.airJumpsUsed++;
      this.timeSinceJumpPressed = Number.POSITIVE_INFINITY;
      this.airJumpedThisFrame = true;
      this.squashStretch(0.85, 1.15);
      this.audio?.playAirJump();
    }

    // Variable jump height: cut the jump short if the button is released early.
    if (!input.jumpDown && this.body.velocity.y < 0) {
      this.setVelocityY(this.body.velocity.y * this.tuning.jumpCutMultiplier);
    }

    // --- Wall slide -----------------------------------------------------
    if (this.tuning.wallSlideEnabled && !onGround && this.wallJumpLockoutLeft <= 0) {
      if (this.touchingWallLeft && this.body.velocity.y > 0) {
        this.setVelocityY(Math.min(this.body.velocity.y, this.tuning.wallSlideMaxSpeed));
      } else if (this.touchingWallRight && this.body.velocity.y > 0) {
        this.setVelocityY(Math.min(this.body.velocity.y, this.tuning.wallSlideMaxSpeed));
      }
    }

    // --- Gravity modulation (apex float + stronger fall) ----------------
    this.applyGravityModulation();

    // --- Landing detection -> squash + dust sound -----------------------
    if (onGround && !this.wasOnGround) {
      this.squashStretch(1.25, 0.75);
      this.audio?.playLand();
      this.landedThisFrame = true;
    }
    this.wasOnGround = onGround;
  }

  /** Horizontal acceleration toward the input direction with reversal boost. */
  private applyHorizontalMovement(
    input: ReturnType<InputManager["getState"]>,
    onGround: boolean,
    _deltaMs: number,
  ): void {
    const accel = onGround ? this.tuning.acceleration : this.tuning.airAcceleration;

    if (input.left && !input.right) {
      const opposing = this.body.velocity.x > 10;
      this.setAccelerationX(-accel * (opposing ? this.tuning.reversalBoost : 1));
      this.setFlipX(true);
    } else if (input.right && !input.left) {
      const opposing = this.body.velocity.x < -10;
      this.setAccelerationX(accel * (opposing ? this.tuning.reversalBoost : 1));
      this.setFlipX(false);
    } else {
      this.setAccelerationX(0);
      // Air drag is usually 0; ground drag is set on the body via setDragX.
      if (!onGround && this.tuning.airDrag > 0) {
        this.setDragX(this.tuning.airDrag);
      }
    }
    // Restore ground drag when on ground (in case air drag was applied).
    if (onGround) {
      this.setDragX(this.tuning.drag);
    }
  }

  /**
   * Modulates gravity via setGravityY to create a floatier apex and a
   * snappier fall. Phaser arcade gravity is the baseline (world gravity).
   */
  private applyGravityModulation(): void {
    const vy = this.body.velocity.y;
    const worldGravity = this.scene.physics.world.gravity.y;
    const apexActive = Math.abs(vy) <= this.tuning.apexWindow && vy <= 0;
    const falling = vy > 0;

    let scale = 1;
    if (apexActive) {
      scale = this.tuning.apexGravityScale;
    } else if (falling) {
      scale = this.tuning.fallGravityScale;
    }
    this.body.setGravityY(worldGravity * scale);
  }

  /** A quick squash/stretch tween that eases back to (1,1). */
  private squashStretch(scaleX: number, scaleY: number): void {
    this.setScale(scaleX, scaleY);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: 150,
      ease: "cubic.out",
    });
  }

  /**
   * Updates the player's sprite animation based on current physics state.
   * Called by the scene each frame after `update()`.
   */
  updateAnimation(): void {
    if (!this.scene.anims.exists) return;
    const onGround = this.body.blocked.down || this.body.touching.down;

    let targetAnim: string;
    if (this.isDashing) {
      targetAnim = "player_dash";
    } else if (!onGround) {
      targetAnim = this.body.velocity.y < -10 ? "player_jump" : "player_fall";
    } else if (this.isMoving) {
      targetAnim = "player_run";
    } else {
      targetAnim = "player_idle";
    }

    if (this.anims.currentAnim?.key !== targetAnim) {
      this.play(targetAnim, true);
    }
  }

  get isFalling(): boolean {
    return this.body.velocity.y > 10;
  }

  get isJumping(): boolean {
    return this.body.velocity.y < -10;
  }

  get isMoving(): boolean {
    return Math.abs(this.body.velocity.x) > 10;
  }

  get isDashing(): boolean {
    return this.dashTimeLeft > 0;
  }

  /** Dash cooldown as a 0..1 fraction (1 = ready, 0 = just used). */
  get dashCooldownFraction(): number {
    if (this.dashCooldownLeft <= 0) return 1;
    return 1 - this.dashCooldownLeft / this.tuning.dashCooldownMs;
  }

  get isWallSliding(): boolean {
    return (
      this.tuning.wallSlideEnabled &&
      !this.wasOnGround &&
      this.wallJumpLockoutLeft <= 0 &&
      ((this.touchingWallLeft && this.body.velocity.y > 0) ||
        (this.touchingWallRight && this.body.velocity.y > 0))
    );
  }

  respawnAt(x: number, y: number): void {
    this.setPosition(x, y);
    this.setVelocity(0, 0);
    this.airJumpsUsed = 0;
    this.dashTimeLeft = 0;
    this.dashRecovering = false;
    this.dashCooldownLeft = 0;
    this.wallJumpLockoutLeft = 0;
    this.setScale(1, 1);
  }
}
