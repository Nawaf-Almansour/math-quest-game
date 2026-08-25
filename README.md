# Math Quest

An educational HTML5 platformer where you jump, dash, and solve math problems to defeat monsters and cross the desert. Built with **Phaser 3 + TypeScript + Vite**, with fully procedural art and audio — no binary asset files.

![Math Quest](public/math-quest.png)

---

## Overview

Math Quest is a retro-styled educational platformer with a Saudi/Gulf art direction: a lime sky, red-clay ground with olive grass caps, and a hero dressed in a thobe and shemagh. The core gameplay loop fuses math practice with classic platformer mechanics — instead of clicking buttons to answer, you **jump onto the platform holding the correct answer** to defeat a monster or bridge a pit.

The game ships with two modes:

- **Endless mode** (default, launched from the **Play** button): a procedurally generated runner where terrain, pits, coins, lucky boxes, and math-carrying monsters spawn endlessly as you advance. Difficulty scales with your score — sums get bigger and monsters appear more often. You have 3 lives (with a chance to earn more from lucky boxes).
- **Level mode** (the **Level 1** button): a fixed, hand-authored level (`addition-01`) with a math challenge that bridges a pit so you can reach the finish flag. Completing it shows a star rating based on accuracy.

---

## Features

- **Math-integrated gameplay** — answer questions by physically landing on the correct floating answer platform. Wrong answers crumble away so you can retry.
- **Energetic player movement** — acceleration-based running, coyote time + jump buffering, up to 2 air jumps, and a dash (Shift / `>>` button) with a 600 ms cooldown. Squash & stretch animations fire on jump and land.
- **Math-carrying monsters** — patrolling desert critters hover an addition question above their heads. Stomp on the correct answer platform to defeat them; a side-hit costs you a life.
- **Procedural endless world** — terrain segments (solid ground, pits, floating platforms, monster arenas) generate as you advance. Ground tiles, coins, and monsters behind you are recycled to bound memory.
- **Adaptive difficulty** — the max sum total and monster spawn rate grow with your score, keeping the challenge steady as you improve.
- **Pickups** — coins (+1), and rare **lucky boxes** that grant a bonus: extra life, a bundle of points, or a few coins.
- **Lives & respawn** — 3 hearts shown in the HUD. A wrong answer, a monster side-hit, or falling into a pit costs a life and respawns you at the last safe ground (with brief invulnerability).
- **Fully procedural audio** — every sound effect and the background music loop are synthesised live with the Web Audio API. No binary sound files.
- **Touch + keyboard support** — a unified `InputManager` blends both; on-screen virtual buttons auto-appear on touch devices.
- **Responsive & mobile-ready** — `Phaser.Scale.FIT` with `CENTER_BOTH`, notched-device safe-area insets, and a portrait orientation prompt that asks players to rotate to landscape.

---

## Controls

| Action          | Keyboard                    | Touch        |
| --------------- | --------------------------- | ------------ |
| Move left/right | Arrow keys / `A` `D`        | `<` `>`      |
| Jump (x3)       | `Space` / `Up`              | `^`          |
| Dash            | `Shift`                     | `>>`         |
| Mute toggle     | — (on-screen Sound button)  | Sound button |

> Tip: hold jump for a higher jump (variable jump height). Tap again in mid-air for an air jump, up to two times.

---

## Tech Stack

- **[Phaser 3.90](https://phaser.io/)** — the 2D game framework (chosen over the newer Phaser 4 line for ecosystem maturity and Tiled tilemap support).
- **TypeScript ~6.0** — strict, type-checked build.
- **[Vite 8](https://vite.dev/)** — dev server, HMR, and production bundler.
- **Web Audio API** — procedural SFX and music synthesis.

No external art or audio assets are loaded — all sprites are authored as pixel character maps in code and rasterised into Phaser textures at boot.

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (a recent LTS version) and npm.

### Install & run

```bash
npm install      # install dependencies
npm run dev      # start the Vite dev server (http://localhost:5173)
```

Open <http://localhost:5173> in your browser. Click anywhere (or press a key) on the main menu to unlock audio.

### Build & preview

```bash
npm run build    # type-check with tsc, then build to dist/
npm run preview  # serve the production build locally
```

### Type-check only

```bash
npx tsc --noEmit
```

> There is no test runner configured yet. When adding tests (e.g. for the math generators in `src/math/generator/`), prefer [Vitest](https://vitest.dev/) since it integrates natively with the existing Vite config.

---

## Project Structure

```
src/
├── game/
│   ├── art/        pixelArt.ts — all sprites as character maps + palette
│   ├── scenes/     Boot, Preload, MainMenu, Endless, GameOver, Level, Results
│   ├── entities/   Player, Monster (math-carrying patrol enemy)
│   ├── systems/    InputManager (keyboard+touch unification), FpsMonitor, Feedback
│   ├── levels/     LevelData type
│   └── mechanics/  AnswerPlatforms (the core math-jump mechanic)
├── math/
│   ├── generator/  Question generators (addition) + seedable RNG
│   ├── difficulty/ Adaptive difficulty (future)
│   └── evaluation/ Answer evaluation helpers (future)
├── learning/       Skill + mastery tracking (future)
├── ui/             TouchControls (auto-enable on touch devices)
├── audio/          AudioManager + sfx (procedural Web Audio synthesis)
├── data/levels/    Level JSON definitions
└── main.ts         Phaser.Game config + scene list
```

---

## How the Math Works

Questions are generated by `src/math/generator/additionGenerator.ts`. Given a `maxTotal`, it picks two operands whose sum stays within the limit, then produces a set of unique, plausible distractor choices (near the correct answer, capped to the `maxTotal` range) and shuffles them.

```ts
const q = generateAdditionQuestion({ maxTotal: 15, choiceCount: 3 });
// e.g. { operandA: 6, operandB: 4, answer: 10, choices: [8, 10, 12] }
```

The `MathQuestion` type (`src/math/types.ts`) supports `addition`, `subtraction`, and `multiplication`; only addition is implemented so far. The seedable RNG (`src/math/generator/random.ts`) makes future level replay/debugging deterministic.

---

## Roadmap

- [ ] Subtraction & multiplication question generators
- [ ] Adaptive difficulty engine (`src/math/difficulty/`)
- [ ] Skill & mastery tracking (`src/learning/`)
- [ ] Tiled tilemap support for richer level art
- [ ] Tests (Vitest) for the math generators

---

## License

This project is private and currently has no license file. Add one before any public distribution.

---

---

# Math Quest — بالعربية

لعبة منصّات (platformer) تعليمية بتصميم ريترو، تجمع بين القفز والجري وحل المسائل الحسابية لهزيمة الوحوش وعبور الصحراء. مبنية بـ **Phaser 3 + TypeScript + Vite**، مع رسم وشخصيات وأصوات مُولّدة برمجيًا بالكامل — بدون أي ملفات صور أو صوت خارجية.

![Math Quest](public/math-quest.png)

## نبذة

تتميّز اللعبة بهوية بصرية سعودية/خليجية: سماء ليمونية، أرض طينية حمراء مع أغطية عشب زيتونية، وبطل يرتدي الثوب والشماغ. الفكرة الأساسية تدمج الحساب مع ميكانيكا ألعاب المنصّات — بدل اختيار الإجابة بالضغط، **تقفز فوق المنصّة التي تحمل الإجابة الصحيحة** لهزيمة وحش أو لعبور حفرة.

تضم اللعبة وضعين:

- **الوضع اللانهائي** (الافتراضي، عبر زر **Play**): عالم يُولَّد إجرائيًا أثناء تقدّمك — تضاريس وحفر وعملات وصناديق حظ ووحوش تحمل مسائل حسابية. تزداد الصعوبة مع ارتفاع نتيجتك، ولك 3 أرواح (يمكنك كسب المزيد من صناديق الحظ).
- **وضع المراحل** (زر **Level 1**): مرحلة ثابتة (`addition-01`) تتطلّب حل مسألة لبناء جسر فوق حفرة للوصول إلى خط النهاية. يُحتسب تقييم بالنجوم حسب دقتك.

## المميزات

- **دمج الحساب مع اللعب** — تُجيب بالقفز على المنصّة الصحيحة؛ والإجابة الخاطئة تتفتّت لتتمكّن من المحاولة مجددًا.
- **حركة ديناميكية** — تسارع أثناء الجري، وزمن تسامح للقفز (coyote time)، وقفزة هوائية مزدوجة، واندفاع (dash) بفترة تبريد 600 ملّي ثانية، مع أنيميشن ضغط/تمدّد عند القفز والهبوط.
- **وحوش تحمل مسائل** — مخلوقات صحراوية تطارد وتحلّق مسألة جمع فوقها. اطّعن على المنصّة الصحيحة لهزيمتها؛ والاصطدام جانبيًا يكلّفك روحًا.
- **عالم لانهائي إجرائي** — تُولّد القطع أثناء تقدّمك، وتُعاد تدوير القطع خلفك لتوفير الذاكرة.
- **صعوبة تكيّفية** — يزيد أكبر مجموع للجمع ومعدّل ظهور الوحوش مع نتيجتك.
- **مكافآت** — عملات (+1)، وصناديق حظ نادرة تمنح روحًا إضافية أو نقاطًا أو عملات.
- **أرواح وإعادة ظهور** — 3 قلوب تظهر في الواجهة؛ الإجابة الخاطئة أو الاصطدام الجانبي أو السقوط في حفرة يكلّف روحًا ويعيدك لآخر أرض آمنة (مع مناعة لحظية).
- **صوت مُولَّد بالكامل** — جميع المؤثرات والموسيقى تُركّب مباشرةً عبر Web Audio API دون أي ملفات صوت.
- **دعم اللمس ولوحة المفاتيح** — أزرار لمسية تظهر تلقائيًا على الأجهزة اللمسية.
- **متجاوبة وجاهزة للجوال** — ملاءمة تلقائية مع مراعاة حواف الشاشات ذات النتوءات، ورسالة تطلب تدوير الجهاز لوضع أفقي.

## التحكّم

| الإجراء          | لوحة المفاتيح               | اللمس        |
| ---------------- | --------------------------- | ------------ |
| تحرّك يسار/يمين  | الأسهم / `A` `D`            | `<` `>`      |
| قفز (×3)         | `Space` / السهم للأعلى      | `^`          |
| اندفاع (Dash)    | `Shift`                     | `>>`         |
| كتم الصوت        | زر Sound على الشاشة         | زر Sound     |

> نصيحة: اضغط مع الاستمرار للقفز أعلى (ارتفاع قفز متغيّر)، واضغط مجددًا في الهواء لقفزة هوائية (حتى مرتين).

## التقنيات

- **[Phaser 3.90](https://phaser.io/)** — محرّك الألعاب ثنائي الأبعاد.
- **TypeScript ~6.0** — بناء مع فحص أنواع صارم.
- **[Vite 8](https://vite.dev/)** — خادم تطوير وبناء الإنتاج.
- **Web Audio API** — توليد المؤثرات والموسيقى.

## التشغيل

```bash
npm install      # تثبيت الاعتماديات
npm run dev      # تشغيل خادم التطوير (http://localhost:5173)
```

افتح <http://localhost:5173> في المتصفح، واضغط في أي مكان بقائمة البداية لتفعيل الصوت.

```bash
npm run build    # فحص الأنواع ثم البناء إلى dist/
npm run preview  # معاينة نسخة الإنتاج محليًا
npx tsc --noEmit # فحص الأنواع فقط
```

## كيف يعمل الحساب

تُولَّد المسائل في `src/math/generator/additionGenerator.ts`: عند تحديد `maxTotal` يختار المولّد حدين مجموعهما ضمن الحد، ثم ينتج إجابات مضلِّلة فريدة وقريبة من الصحيحة ويخلطها.

```ts
const q = generateAdditionQuestion({ maxTotal: 15, choiceCount: 3 });
// مثال: { operandA: 6, operandB: 4, answer: 10, choices: [8, 10, 12] }
```

النوع `MathQuestion` يدعم الجمع والطرح والضرب، لكن الجمع وحده مُنفّذ حاليًا. المولّد العشوائي القابل للبذر يجعل إعادة عرض المراحل وتصحيح الأخطاء حتمية مستقبلاً.

## خارطة الطريق

- [ ] مولّدات الطرح والضرب
- [ ] محرّك الصعوبة التكيّفية
- [ ] تتبّع المهارات والإتقان
- [ ] دعم خرائط Tiled لرسومات أغنى
- [ ] اختبارات (Vitest) لمولّدات الحساب

## الترخيص

هذا المشروع خاصّ ولا يملك ملف ترخيص حاليًا. أضِف ترخيصًا قبل أي توزيع عام.
# math-quest-game
