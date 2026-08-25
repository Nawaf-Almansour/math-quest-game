import Phaser from "phaser";

/**
 * Displays a live FPS counter in the top-left corner. Intended for
 * development builds only (guarded by import.meta.env.DEV at call sites).
 */
export class FpsMonitor {
  private readonly text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.text = scene.add
      .text(8, 8, "FPS: --", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#00ff00",
        backgroundColor: "#00000080",
        padding: { x: 4, y: 2 },
      })
      .setScrollFactor(0)
      .setDepth(1000);

    scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.UPDATE, this.update, this);
    });
  }

  private update(): void {
    if (!this.text?.scene) return;
    const fps = this.text.scene.game.loop.actualFps;
    this.text.setText(`FPS: ${fps.toFixed(0)}`);
  }
}
