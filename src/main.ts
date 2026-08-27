import Phaser from "phaser";
import { BootScene } from "./game/scenes/BootScene.ts";
import { PreloadScene } from "./game/scenes/PreloadScene.ts";
import { MainMenuScene } from "./game/scenes/MainMenuScene.ts";
import { LevelSelectScene } from "./game/scenes/LevelSelectScene.ts";
import { SettingsScene } from "./game/scenes/SettingsScene.ts";
import { LevelScene } from "./game/scenes/LevelScene.ts";
import { ResultsScene } from "./game/scenes/ResultsScene.ts";
import { EndlessScene } from "./game/scenes/EndlessScene.ts";
import { GameOverScene } from "./game/scenes/GameOverScene.ts";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "app",
  width: 960,
  height: 540,
  backgroundColor: "#0f172a",
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { x: 0, y: 900 },
      debug: false,
    },
  },
  fps: {
    target: 60,
  },
  scene: [BootScene, PreloadScene, MainMenuScene, LevelSelectScene, SettingsScene, EndlessScene, GameOverScene, LevelScene, ResultsScene],
};

new Phaser.Game(config);
