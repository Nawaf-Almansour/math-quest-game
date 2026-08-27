# Math Quest (gaim-html5)

HTML5 educational platformer built with **Phaser 3 + TypeScript + Vite**.
See project plan discussed with the user for the full Epic/Feature/Task backlog.

## Commands

- `npm run dev` — start Vite dev server (http://localhost:5173)
- `npm run build` — type-check (`tsc`) then produce a production build in `dist/`
- `npm run preview` — preview the production build locally
- `npx tsc --noEmit` — type-check only, no build output
- `npm test` — run the Vitest test suite once
- `npm run test:watch` — run Vitest in watch mode
- `npm run test:coverage` — run tests with V8 coverage report

Tests use **Vitest** (configured in `vitest.config.ts`). Test files live in
`src/test/*.test.ts`. Coverage targets: math/learning engine ≥95%, critical
game-logic helpers ≥85%. Phaser-coupled code (Player, scenes) is tested via
pure extracted helpers (see `cameraMath.ts`) — full integration tests via
Playwright are planned for a later phase.

## Structure

```
src/
├── analytics/      Analytics manager + typed event catalog (pluggable sinks)
├── audio/          AudioManager (procedural Web Audio SFX + music)
├── data/levels/    Level JSON definitions
├── game/
│   ├── art/        pixelArt.ts — all sprites as character maps + palette
│   ├── config/     PlayerTuning — centralized movement/jump/dash constants
│   ├── scenes/     Boot, Preload, MainMenu, Endless, GameOver, Level, Results
│   ├── entities/   Player (tuning-driven), Monster (math-carrying patrol enemy)
│   ├── systems/    InputManager, FpsMonitor, CameraDirector + cameraMath, Feedback
│   ├── levels/     LevelData type (incl. checkpoints, camera zones)
│   └── mechanics/  AnswerPlatforms, Checkpoint, platforms/ (OneWay, Moving, Falling)
├── learning/       Skill + mastery tracking (future)
├── math/
│   ├── generator/  Question generators (addition) + seedable RNG
│   ├── difficulty/ Adaptive difficulty (future)
│   └── evaluation/ Answer evaluation helpers (future)
├── save/           SaveService interface + LocalStorageSaveService + Profile types
├── test/           Vitest test files
├── ui/             TouchControls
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
- **Player movement** is driven by a centralized `PlayerTuning` config
  (`src/game/config/PlayerTuning.ts`). Defaults: `moveSpeed` 250,
  `acceleration` 1500 (ground) / 900 (air), `jumpVelocity` -490, with
  coyote time, jump buffering, variable jump height, landing forgiveness,
  post-landing jump queue, apex gravity reduction, stronger fall gravity,
  terminal fall speed, and a **dash** (Shift / touch ">>" button) with a
  600ms cooldown, dash recovery decel, and a `dashCooldownFraction` getter
  for HUD recharge indicators. Default air jumps reduced to 1 (configurable
  per-level via `mergePlayerTuning`). Wall jump/slide are implemented but
  flag-gated OFF by default (no wall tiles yet). Squash & stretch tweens
  fire on jump/land. The player exposes `dashedThisFrame` /
  `airJumpedThisFrame` / `wallJumpedThisFrame` / `landedThisFrame` so
  scenes can spawn particle trails. A debug body/velocity overlay renders
  in dev mode. Sprint input (C key / touch setter) is plumbed but off by
  default (`sprintEnabled: false`).
- **Camera** is driven by `CameraDirector` (`src/game/systems/CameraDirector.ts`)
  with pure math helpers in `cameraMath.ts` (unit-tested). Features:
  velocity-based horizontal look-ahead (with dash multiplier), vertical
  dead zone, fall bias, upward-look, camera zones (from `LevelData`), and
  boss lock (`lockTo(rect, zoom)` / `release()`). Honors a reduced-motion
  setting from the save profile (snaps instead of lerping, suppresses
  zoom tweens). Both `EndlessScene` and `LevelScene` use it instead of
  raw `startFollow`.
- **Save system**: `SaveService` interface (`src/save/`) with a
  `LocalStorageSaveService` implementation. `BootScene` loads (or creates)
  a `Profile` and stashes it on `game.registry` under `"save"` and
  `"profile"`. Profile shape includes settings (mute, reducedMotion,
  language, digits), world/level progress, and aggregate stats. Mastery
  and attempt fields are reserved for Phase 3. Scenes persist stats on
  game over / level complete.
- **Analytics**: `Analytics` manager (`src/analytics/`) with a typed event
  catalog (`events.ts`). Pluggable sinks: `ConsoleAnalytics` (dev) /
  `NoopAnalytics` (prod). Registered on `game.registry` under `"analytics"`
  in `BootScene`. Events emitted: session_started/ended, level_started/
  completed, checkpoint_reached, player_death, enemy_defeated,
  reward_collected. PII-free (anonymous session id + device class only).
- **Checkpoints**: `Checkpoint` mechanic (`src/game/mechanics/Checkpoint.ts`)
  activated on overlap. `LevelScene` respawns at the active checkpoint
  instead of the level start. Defined in `LevelData.checkpoints`.
- **Platform vocabulary** (`src/game/mechanics/platforms/`): `PlatformBase`
  (one-way collision), `OneWayPlatform`, `MovingPlatform` (kinematic,
  carries rider), `FallingPlatform` (teether → drop). More types
  (spring, conveyor, ice, etc.) planned for Phase 2.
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
- **Enemy framework** (`src/game/entities/enemies/`): `EnemyBase` provides
  a state machine (idle/patrol/chase/attack_windup/attack/attack_recovery/
  stun/defeat/math_vulnerable), HP model, contact damage, stomp bounce,
  and defeat tween. Four addition-world enemies: `Beetle` (simple patrol),
  `Scorpion` (chase + telegraphed lunge attack), `Falcon` (aerial sine-wave
  patrol + dive chase), `ShieldGuard` (math-gated, immune until
  `makeVulnerable()` is called). All carry optional math questions.
- **Boss framework** (`src/game/entities/enemies/BossBase.ts`): multi-phase
  state machine (intro → attack → platform_challenge → math_vulnerability →
  vulnerable_window → damage → phase_transition → defeat). `SandGolem`
  (World 1 boss) has 3 phases with escalating attack patterns and spawns
  `AnswerPlatforms` during the math vulnerability phase. Defeating the boss
  requires 3 correct math answers (one per phase) + stomps.
- **Encounter system** (`src/game/levels/Encounter*.ts`): handcrafted
  encounter catalog (18 encounters, difficulty 1-5) + `EncounterComposer`
  for smart Endless mode composition (respects player abilities, avoids
  repetition, inserts rest/reward encounters periodically).
- **Level validator** (`src/game/levels/LevelValidator.ts`): validates
  `LevelData` for bounds errors, missing fields, invalid platforms,
  overlapping camera zones, boss arena issues. Runs in dev mode
  (`import.meta.env.DEV`) and logs errors/warnings to console.
- **Hazards** (`src/game/mechanics/Hazard.ts`): spikes, lava, water, sand
  zones with visual telegraphs and overlap-based damage.
- **Secrets** (`src/game/mechanics/Secret.ts`): hidden blocks (hit from
  below), collectibles (sparkly, hard-to-reach), secret areas (trigger
  zones). All emit `reward_collected` analytics.
- **Production levels**: 5 levels in `src/data/levels/addition-0{1..5}.json`:
  1-1 (First Steps), 1-2 (Desert Pits), 1-3 (Moving Platforms), 1-4 (Math
  Monsters), 1-5 (Sand Golem boss). MainMenu links to LevelSelect scene.
- **Animation system** (`src/game/art/animationFrames.ts`): procedural
  frame-based animations using the same pixel-art-in-code approach.
  Player: idle (breathe), run (2-frame cycle), jump, fall, dash. Enemy
  (critter): walk (3-frame cycle), attack. Frames generated in PreloadScene
  via `generateAnimationTextures()` + `createAnimations()`. Player plays
  animations via `updateAnimation()` called each frame by scenes.
- **Adaptive audio** (`src/audio/AudioManager.ts`): 5 music mood layers
  (calm, exploration, combat, boss, victory) with smooth cross-fade
  transitions via `setMood()`. Each layer has its own tempo + pattern.
  Scenes set mood based on game state (LevelScene: boss/exploration/victory,
  EndlessScene: exploration/combat). Expanded SFX: wall jump, stomp, boss
  hit, phase change, secret reveal, checkpoint, hazard, victory fanfare.
- **HUD** (`src/ui/HUD.ts`): production HUD with heart icons (Endless),
  score counter, dash recharge ring (follows player, color-coded), boss HP
  bar (appears during boss fights), mute toggle. All fixed on screen via
  scrollFactor(0).
- **Level Select** (`LevelSelectScene.ts`): world-map style layout with
  level cards on a path, star ratings (★☆☆), sequential unlock (beat
  previous level to unlock next), hover effects.
- **Settings** (`SettingsScene.ts`): toggle switches for sound, reduced
  motion, language placeholder. Persisted via SaveService.
- **Polished GameOver + Results**: fade-in animations, star pop-in effects,
  next-level progression, gradient backgrounds.
