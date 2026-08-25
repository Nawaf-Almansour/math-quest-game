import Phaser from "phaser";
import type { InputManager } from "../systems/InputManager.ts";
import type { AudioManager } from "../../audio/AudioManager.ts";

const MOVE_SPEED = 250;
const ACCELERATION = 1500;
const DRAG = 1200;
const JUMP_VELOCITY = -490;
const AIR_JUMP_VELOCITY = -410;
const MAX_AIR_JUMPS = 2;
const COYOTE_TIME_MS = 100;
const JUMP_BUFFER_MS = 120;
const DASH_SPEED = 480;
const DASH_DURATION_MS = 160;
const DASH_COOLDOWN_MS = 600;

/**
 * The player-controlled character. Handles horizontal movement with
 * acceleration/drag, jumping with coyote time + jump buffering, an
 * air-dash for extra excitement, squash & stretch on jump/land, and
 * exposes simple state for the animation controller to consume later.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private timeSinceGrounded = Number.POSITIVE_INFINITY;
  private timeSinceJumpPressed = Number.POSITIVE_INFINITY;
  private airJumpsUsed = 0;
  /** Bumped when an air jump fires, so scenes can play a particle effect. */
  airJumpedThisFrame = false;
  /** Bumped when a dash fires this frame, so scenes can play a particle effect. */
  dashedThisFrame = false;

  private dashTimeLeft = 0;
  private dashCooldownLeft = 0;
  private dashDir = 1;
  private wasOnGround = true;
  private audio?: AudioManager;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.setMaxVelocity(MOVE_SPEED, 900);
    this.setDragX(DRAG);
    this.body.setSize(this.width * 0.6, this.height * 0.9);
    this.audio = scene.game.registry.get("audio") as AudioManager | undefined;
  }

  update(input: ReturnType<InputManager["getState"]>, deltaMs: number): void {
    const onGround = this.body.blocked.down || this.body.touching.down;
    this.airJumpedThisFrame = false;
    this.dashedThisFrame = false;

    if (onGround) this.airJumpsUsed = 0;

    this.timeSinceGrounded = onGround ? 0 : this.timeSinceGrounded + deltaMs;
    this.timeSinceJumpPressed = input.jumpJustPressed ? 0 : this.timeSinceJumpPressed + deltaMs;

    if (this.dashCooldownLeft > 0) this.dashCooldownLeft -= deltaMs;

    // --- Dash -----------------------------------------------------------
    if (input.dashJustPressed && this.dashCooldownLeft <= 0 && this.dashTimeLeft <= 0) {
      this.dashDir = input.left && !input.right ? -1 : input.right && !input.left ? 1 : this.flipX ? -1 : 1;
      this.dashTimeLeft = DASH_DURATION_MS;
      this.dashCooldownLeft = DASH_COOLDOWN_MS;
      this.dashedThisFrame = true;
      this.audio?.playDash();
    }

    if (this.dashTimeLeft > 0) {
      this.dashTimeLeft -= deltaMs;
      // During a dash, override horizontal motion and reduce gravity drag.
      this.setVelocityX(this.dashDir * DASH_SPEED);
      this.setMaxVelocity(DASH_SPEED, 900);
    } else {
      this.setMaxVelocity(MOVE_SPEED, 900);
      if (input.left && !input.right) {
        this.setAccelerationX(-ACCELERATION);
        this.setFlipX(true);
      } else if (input.right && !input.left) {
        this.setAccelerationX(ACCELERATION);
        this.setFlipX(false);
      } else {
        this.setAccelerationX(0);
      }
    }

    const withinCoyoteWindow = this.timeSinceGrounded <= COYOTE_TIME_MS;
    const jumpBuffered = this.timeSinceJumpPressed <= JUMP_BUFFER_MS;
    const canGroundJump = jumpBuffered && withinCoyoteWindow;
    const canAirJump = jumpBuffered && !onGround && !withinCoyoteWindow && this.airJumpsUsed < MAX_AIR_JUMPS;

    if (canGroundJump) {
      this.setVelocityY(JUMP_VELOCITY);
      this.timeSinceGrounded = Number.POSITIVE_INFINITY;
      this.timeSinceJumpPressed = Number.POSITIVE_INFINITY;
      this.squashStretch(0.8, 1.2);
      this.audio?.playJump();
    } else if (canAirJump) {
      this.setVelocityY(AIR_JUMP_VELOCITY);
      this.airJumpsUsed++;
      this.timeSinceJumpPressed = Number.POSITIVE_INFINITY;
      this.airJumpedThisFrame = true;
      this.squashStretch(0.85, 1.15);
      this.audio?.playAirJump();
    }

    // Variable jump height: cut the jump short if the button is released early.
    if (!input.jumpDown && this.body.velocity.y < 0) {
      this.setVelocityY(this.body.velocity.y * 0.5);
    }

    // Landing detection -> squash + dust sound.
    if (onGround && !this.wasOnGround) {
      this.squashStretch(1.25, 0.75);
      this.audio?.playLand();
    }
    this.wasOnGround = onGround;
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

  respawnAt(x: number, y: number): void {
    this.setPosition(x, y);
    this.setVelocity(0, 0);
    this.airJumpsUsed = 0;
    this.dashTimeLeft = 0;
    this.setScale(1, 1);
  }
}
