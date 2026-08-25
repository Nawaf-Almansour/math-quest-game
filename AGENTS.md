# Math Quest (gaim-html5)

HTML5 educational platformer built with **Phaser 3 + TypeScript + Vite**.
See project plan discussed with the user for the full Epic/Feature/Task backlog.

## Commands

- `npm run dev` — start Vite dev server (http://localhost:5173)
- `npm run build` — type-check (`tsc`) then produce a production build in `dist/`
- `npm run preview` — preview the production build locally
- `npx tsc --noEmit` — type-check only, no build output

There is no test runner configured yet. When adding tests (e.g. for the math
generators in `src/math/generator/`), prefer Vitest since it integrates
natively with the existing Vite config.

## Structure

```
src/
├── game/
│   ├── art/        pixelArt.ts — all sprites as character maps + palette
│   ├── scenes/     Boot, Preload, MainMenu, Endless, GameOver, Level, Results
│   ├── entities/   Player, Monster (math-carrying patrol enemy)
│   ├── systems/    InputManager (keyboard+touch unification), FpsMonitor
│   ├── levels/     LevelData type
│   └── mechanics/  Math-integrated gameplay (AnswerPlatforms, doors, enemies...)
├── math/
│   ├── generator/  Question generators (addition/subtraction/multiplication) + seedable RNG
│   ├── difficulty/ Adaptive difficulty (future)
│   └── evaluation/ Answer evaluation helpers (future)
├── learning/       Skill + mastery tracking (future)
├── ui/             TouchControls, HUD (future)
├── audio/          Sound/music management (future)
├── data/levels/    Level JSON definitions
└── main.ts         Phaser.Game config + scene list
```

## Notes

- Phaser **3.90** was chosen deliberately over the newer Phaser 4 line for
  ecosystem maturity (tutorials, plugins, Tiled tilemap support).
- **Art**: sprites are authored as pixel-character maps in
  `src/game/art/pixelArt.ts` (`PALETTE` maps a char to a hex colour; a space
  is transparent) and rasterised into Phaser textures by
  `generatePixelTextures()` during Preload. To edit a sprite, just edit its
  `rows`; every row in a sprite must be the same length or generation throws.
  Art direction: lime sky, red-clay ground with olive grass caps, thobe +
  shemagh hero.
- Texture sizes are load-bearing: `player` must stay 32x48, `groundTile`
  64x64, `platformTile` 64x24, `answerPlatform` 80x20, `finishFlag` 40x64,
  since level layout and physics bodies are tuned to them. Change `scale` or
  row counts only together with the level data.
- `LevelScene` builds terrain from a lightweight JSON format
  (`src/data/levels/*.json` + `LevelData` type) rather than full Tiled maps;
  migrate to `this.load.tilemapTiledJSON` + `Phaser.Tilemaps` when real
  tilesets are introduced (Feature 3.1).
- Scale mode is `Phaser.Scale.FIT` with `CENTER_BOTH` for responsiveness.
  Touch controls auto-enable via `isTouchDevice()` in `src/ui/TouchControls.ts`.
- **Mobile support**: `index.html` viewport locks zoom (`user-scalable=no`)
  and uses `viewport-fit=cover` for notched devices; `style.css` applies
  `env(safe-area-inset-*)` padding and `touch-action: none`. A CSS-only
  orientation overlay (`#orient-overlay`) prompts the player to rotate to
  landscape on portrait phones. `TouchControls` repositions its buttons on
  `Scale.RESIZE` (orientation change) and uses forgiving hit areas; it does
  NOT release on `pointerout` (fingers drift during play). Buttons: left/right
  (bottom-left), jump (bottom-right), dash (left of jump).
- **Endless mode** (`EndlessScene`) is the default game mode launched from the
  MainMenu "Play" button. Terrain, pits, coins, and math-carrying monsters
  (`Monster`) are generated procedurally as the player advances; ground tiles
  and monsters behind the player are recycled to bound memory. The player has
  3 lives (heart icons HUD); a wrong answer, a side-hit from a monster, or
  falling in a pit costs a life and respawns at the last safe ground. Score
  scales difficulty (`currentMaxTotal()` grows with score). `GameOverScene`
  shows the final score with Retry/Menu buttons. The original fixed
  `LevelScene` is still reachable via the "Level 1" button for testing.
- **Player movement** is tuned for an energetic feel: `MOVE_SPEED` 250,
  `ACCELERATION` 1500, `JUMP_VELOCITY` -490, with coyote time + jump
  buffering, up to 2 air jumps, and a **dash** (Shift / touch ">>" button)
  with a 600ms cooldown. Squash & stretch tweens fire on jump/land. The
  player exposes `dashedThisFrame` / `airJumpedThisFrame` so scenes can
  spawn particle trails.
- **Audio** is fully procedural via the Web Audio API — no binary sound
  files. `src/audio/AudioManager.ts` (registered on `game.registry` key
  `"audio"` in `BootScene`) synthesises jump/coin/defeat/damage/lucky/
  wrong/correct SFX and a fast arpeggio background loop. The context starts
  suspended; `resume()` + `startMusic()` are called on the first user
  gesture in `MainMenuScene`. A mute toggle lives in both the main menu and
  the in-game HUD.
- **Juice / feedback** helpers live in `src/game/systems/Feedback.ts`:
  `shake`, `flash`, `popText` (floating score text), and `burstParticles`
  (uses the `particle` sprite from `pixelArt.ts`). Scenes call these on
  hits, defeats, correct/wrong answers, and lucky-box opens.
