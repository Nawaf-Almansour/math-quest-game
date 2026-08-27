import Phaser from "phaser";

export interface InputState {
  left: boolean;
  right: boolean;
  jumpDown: boolean;
  jumpJustPressed: boolean;
  dashJustPressed: boolean;
  /** Whether the sprint input is currently held. */
  sprintDown: boolean;
}

/**
 * Unifies keyboard and touch input into a single InputState so gameplay
 * code doesn't need to know which device the player is using.
 */
export class InputManager {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA: Phaser.Input.Keyboard.Key;
  private keyD: Phaser.Input.Keyboard.Key;
  private keyShift: Phaser.Input.Keyboard.Key;
  private keySprint: Phaser.Input.Keyboard.Key;

  private touchLeft = false;
  private touchRight = false;
  private touchJump = false;
  private touchJumpJustPressed = false;
  private touchDash = false;
  private touchDashJustPressed = false;
  private touchSprint = false;
  private previousJumpDown = false;
  private previousDashDown = false;

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error("Keyboard plugin is not available on this scene.");
    }
    this.cursors = keyboard.createCursorKeys();
    this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyShift = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.keySprint = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C);
  }

  setTouchLeft(pressed: boolean): void {
    this.touchLeft = pressed;
  }

  setTouchRight(pressed: boolean): void {
    this.touchRight = pressed;
  }

  setTouchJump(pressed: boolean): void {
    if (pressed && !this.touchJump) {
      this.touchJumpJustPressed = true;
    }
    this.touchJump = pressed;
  }

  setTouchDash(pressed: boolean): void {
    if (pressed && !this.touchDash) {
      this.touchDashJustPressed = true;
    }
    this.touchDash = pressed;
  }

  setTouchSprint(pressed: boolean): void {
    this.touchSprint = pressed;
  }

  /** Call once per frame after gameplay has consumed the previous state. */
  getState(): InputState {
    const left = this.cursors.left.isDown || this.keyA.isDown || this.touchLeft;
    const right = this.cursors.right.isDown || this.keyD.isDown || this.touchRight;
    const jumpDown = this.cursors.up.isDown || this.cursors.space.isDown || this.touchJump;
    const jumpJustPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.space) ||
      this.touchJumpJustPressed ||
      (jumpDown && !this.previousJumpDown);

    const dashDown = this.keyShift.isDown || this.touchDash;
    const dashJustPressed =
      Phaser.Input.Keyboard.JustDown(this.keyShift) ||
      this.touchDashJustPressed ||
      (dashDown && !this.previousDashDown);

    this.touchJumpJustPressed = false;
    this.touchDashJustPressed = false;
    this.previousJumpDown = jumpDown;
    this.previousDashDown = dashDown;

    const sprintDown = this.keySprint.isDown || this.touchSprint;

    return { left, right, jumpDown, jumpJustPressed, dashJustPressed, sprintDown };
  }
}
