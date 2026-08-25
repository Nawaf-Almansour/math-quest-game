import Phaser from "phaser";
import type { InputManager } from "../game/systems/InputManager.ts";

const BUTTON_RADIUS = 40;
const BUTTON_ALPHA = 0.5;
const MARGIN = 28;

/**
 * Virtual on-screen buttons for touch devices. Only rendered when the
 * game detects a touch-capable device. Wires directly into InputManager
 * so the rest of the gameplay code stays input-source agnostic.
 *
 * Buttons reposition themselves on RESIZE/orientation change so they stay
 * anchored to the bottom corners regardless of how the canvas is scaled.
 */
export class TouchControls {
  private readonly container: Phaser.GameObjects.Container;
  private readonly leftBtn: Phaser.GameObjects.Container;
  private readonly rightBtn: Phaser.GameObjects.Container;
  private readonly jumpBtn: Phaser.GameObjects.Container;
  private readonly dashBtn: Phaser.GameObjects.Container;
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, input: InputManager) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(999).setScrollFactor(0);

    this.leftBtn = this.createButton(scene, "<");
    this.rightBtn = this.createButton(scene, ">");
    this.jumpBtn = this.createButton(scene, "^");
    this.dashBtn = this.createButton(scene, ">>", BUTTON_RADIUS * 0.8);

    this.container.add([this.leftBtn, this.rightBtn, this.jumpBtn, this.dashBtn]);
    this.reposition();

    this.bindHold(this.leftBtn, (pressed) => input.setTouchLeft(pressed));
    this.bindHold(this.rightBtn, (pressed) => input.setTouchRight(pressed));
    this.bindHold(this.jumpBtn, (pressed) => input.setTouchJump(pressed));
    this.bindHold(this.dashBtn, (pressed) => input.setTouchDash(pressed));

    scene.scale.on(Phaser.Scale.Events.RESIZE, () => this.reposition());
  }

  private createButton(scene: Phaser.Scene, label: string, radius = BUTTON_RADIUS): Phaser.GameObjects.Container {
    const circle = scene.add.circle(0, 0, radius, 0xffffff, BUTTON_ALPHA).setStrokeStyle(2, 0xffffff, 0.8);
    const text = scene.add
      .text(0, 0, label, { fontSize: "26px", fontStyle: "bold", color: "#000000" })
      .setOrigin(0.5);
    const button = scene.add.container(0, 0, [circle, text]);
    button.setSize(radius * 2, radius * 2);
    // Slightly larger hit area than the visual for forgiving touch targets.
    button.setInteractive(new Phaser.Geom.Circle(0, 0, radius * 1.15), Phaser.Geom.Circle.Contains);
    return button;
  }

  private bindHold(button: Phaser.GameObjects.Container, onChange: (pressed: boolean) => void): void {
    button.on("pointerdown", () => onChange(true));
    button.on("pointerup", () => onChange(false));
    button.on("pointerupoutside", () => onChange(false));
    // Don't release on pointerout — fingers drift during play and releasing
    // mid-hold feels broken. Only release on explicit pointer up.
  }

  /** Recompute button positions from the current canvas size. */
  private reposition(): void {
    const { width, height } = this.scene.scale;
    const bottomY = height - BUTTON_RADIUS - MARGIN;

    // Left cluster: < >  (bottom-left corner)
    this.leftBtn.setPosition(MARGIN + BUTTON_RADIUS, bottomY);
    this.rightBtn.setPosition(MARGIN + BUTTON_RADIUS * 3 + 16, bottomY);

    // Right cluster: dash then jump, with comfortable spacing (bottom-right).
    // Jump is the rightmost (thumb's natural rest); dash sits to its left
    // with enough gap to avoid mis-taps.
    this.jumpBtn.setPosition(width - MARGIN - BUTTON_RADIUS, bottomY);
    this.dashBtn.setPosition(width - MARGIN - BUTTON_RADIUS * 3 - 24, bottomY);
  }

  setVisible(visible: boolean): void {
    this.container.setVisible(visible);
  }

  destroy(): void {
    this.scene.scale.off(Phaser.Scale.Events.RESIZE, this.reposition, this);
    this.container.destroy();
  }
}

export function isTouchDevice(): boolean {
  return "ontouchstart" in window || navigator.maxTouchPoints > 0;
}
