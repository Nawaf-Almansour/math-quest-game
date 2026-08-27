import Phaser from "phaser";
import type { MathQuestion } from "../../math/types.ts";

export interface AnswerPlatformsCallbacks {
  onCorrect: (question: MathQuestion) => void;
  onIncorrect: (question: MathQuestion, chosen: number) => void;
}

/**
 * Spawns one solid platform per answer choice for a MathQuestion, suspended
 * over a pit. The player must jump and *land on top of* the platform holding
 * the correct answer; landing on a wrong one makes it crumble away so the
 * player falls back and can retry. This is the core "math-integrated
 * gameplay" mechanic (Feature 8.1).
 */
export class AnswerPlatforms {
  readonly group: Phaser.Physics.Arcade.StaticGroup;
  private readonly scene: Phaser.Scene;
  private readonly question: MathQuestion;
  private readonly callbacks: AnswerPlatformsCallbacks;
  private readonly equationText: Phaser.GameObjects.Text;
  private resolved = false;
  private destroyed = false;
  private collider?: Phaser.Physics.Arcade.Collider;

  constructor(
    scene: Phaser.Scene,
    question: MathQuestion,
    spawnY: number,
    spawnXStart: number,
    spawnXGap: number,
    callbacks: AnswerPlatformsCallbacks,
  ) {
    this.scene = scene;
    this.question = question;
    this.callbacks = callbacks;
    this.group = scene.physics.add.staticGroup();

    this.equationText = scene.add
      .text(spawnXStart, spawnY - 96, `${question.operandA} + ${question.operandB} = ?`, {
        fontFamily: "sans-serif",
        fontSize: "28px",
        color: "#ffffff",
        backgroundColor: "#00000090",
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5);

    question.choices.forEach((choice, index) => {
      const x = spawnXStart + index * spawnXGap;
      const platform = scene.physics.add.staticSprite(x, spawnY, "answerPlatform");
      platform.setData("value", choice);
      // One-way platform: the player can jump up through it from below and
      // land on top, so every answer is reachable from the ground.
      const platformBody = platform.body as Phaser.Physics.Arcade.StaticBody;
      platformBody.checkCollision.down = false;
      platformBody.checkCollision.left = false;
      platformBody.checkCollision.right = false;
      const label = scene.add
        .text(x, spawnY + 26, String(choice), {
          fontFamily: "sans-serif",
          fontSize: "24px",
          color: "#ffffff",
          backgroundColor: "#00000070",
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);
      platform.setData("label", label);
      this.group.add(platform);
    });
  }

  /**
   * Platforms are solid, so the player can stand on them. A choice only
   * counts once the player actually lands on top of a platform.
   */
  registerCollision(player: Phaser.Physics.Arcade.Sprite): void {
    this.collider = this.scene.physics.add.collider(player, this.group, (playerObj, platformObj) => {
      if (this.resolved) return;
      const playerBody = (playerObj as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
      if (!playerBody.touching.down) return;

      const platform = platformObj as Phaser.Physics.Arcade.Sprite;
      const value = platform.getData("value") as number;

      if (value === this.question.answer) {
        this.resolved = true;
        this.callbacks.onCorrect(this.question);
      } else {
        this.crumble(platform);
        this.callbacks.onIncorrect(this.question, value);
      }
    });
  }

  /** Removes a wrong platform so the player drops through and can retry. */
  private crumble(platform: Phaser.Physics.Arcade.Sprite): void {
    const label = platform.getData("label") as Phaser.GameObjects.Text | undefined;
    this.scene.tweens.add({
      targets: [platform, label].filter(Boolean),
      alpha: 0,
      duration: 250,
      onComplete: () => {
        label?.destroy();
        platform.destroy();
      },
    });
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    // Destroy the collider immediately so no more collision callbacks fire
    // against this group during the current or future physics steps.
    if (this.scene?.scene) this.collider?.destroy();
    this.collider = undefined;
    // Disable all platform bodies immediately. Phaser's
    // World.collideSpriteVsGroup loop checks `!bodyB.enable` BEFORE
    // `group.contains()`, so disabling bodies makes the loop short-circuit
    // and skip the group.contains() call entirely — even if the group is
    // later destroyed mid-loop.
    this.group.children.each((child) => {
      const body = (child as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) body.enable = false;
      return true;
    });
    // Defer the actual group + text destruction to after the current physics
    // step. Destroying a StaticPhysicsGroup synchronously inside a collision
    // callback (which runs inside World.collideSpriteVsGroup's for-loop) sets
    // group.children to undefined; the loop's next group.contains() call
    // then throws: "Cannot read properties of undefined (reading 'contains')".
    // Using delayedCall(0) pushes destruction to the next frame, after the
    // physics step has completed. If the scene is shutting down, the deferred
    // call won't fire, but Phaser's shutdown process cleans up the group and
    // text anyway.
    this.scene?.time?.delayedCall(0, () => {
      this.group.children.each((child) => {
        const label = child.getData("label") as Phaser.GameObjects.Text | undefined;
        label?.destroy();
        return true;
      });
      this.group.destroy(true);
      this.equationText.destroy();
    });
  }
}
