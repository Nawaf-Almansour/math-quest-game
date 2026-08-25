import Phaser from "phaser";

/**
 * Hand-authored pixel art, defined as character maps and rendered to Phaser
 * textures at boot. Keeping the art in code (rather than binary PNGs) means
 * sprites stay diffable, editable and need no asset pipeline.
 *
 * Palette follows the game's retro Saudi-platformer art direction:
 * lime sky, red-clay ground with olive grass caps, and a thobe + shemagh hero.
 */
export const PALETTE: Record<string, string> = {
  // Structure / outlines
  k: "#2b2a22", // ink outline
  n: "#3f4632", // deep shadow
  // Ground
  r: "#d9483c", // red clay
  x: "#b83a30", // red clay shadow
  o: "#9aa85c", // olive grass
  l: "#bcc87e", // olive highlight
  // Pipe
  q: "#7d8a55",
  Q: "#cfd8a8",
  e: "#55613a",
  // Stone brick
  s: "#7a7a70",
  S: "#98988c",
  t: "#4d4d46",
  // Gold / question block / coin
  g: "#d99a33",
  G: "#f2c76a",
  y: "#8a5f1a",
  // Character
  R: "#d8443a", // shemagh red
  W: "#f5efe2", // shemagh white
  C: "#efe7d5", // thobe cream
  D: "#d3c9b2", // thobe shadow
  A: "#c9a173", // skin
  B: "#1e1b17", // sandals / agal
  // Sky extras
  w: "#f7f1e1", // cloud cream
  v: "#2f9e5b", // flag green
  V: "#57c085", // flag green light
  c: "#4bbccd", // teal accent
  P: "#7c3aed", // lucky box purple
  b: "#6ba8d4", // rain drop blue
};

export const SKY_COLOR = "#dbe86b";
export const TEAL_ACCENT = "#4bbccd";

export interface SpriteDef {
  key: string;
  /** Each pixel is drawn as a scale x scale square. */
  scale: number;
  rows: string[];
}

/** Space characters are left transparent. */
export const SPRITES: SpriteDef[] = [
  {
    // Hero: thobe + red shemagh, 16x24 logical pixels -> 32x48 texture.
    key: "player",
    scale: 2,
    rows: [
      "                ",
      "     kkkkkk     ",
      "    kBBBBBBk    ",
      "   kRWRRWRRWk   ",
      "   kRRWRRWRRk   ",
      "   kRAAAAAARk   ",
      "   kRAAAAAARk   ",
      "   kRAkAAkARk   ",
      "   kRAAAAAARk   ",
      "   kRAAkkAARk   ",
      "   kRRAAAARRk   ",
      "    kRRRRRRk    ",
      "    kCCCCCCk    ",
      "   kCCCCCCCCk   ",
      "   kCCCDCCCCk   ",
      "   kCCCDCCCCk   ",
      "   kCCCDCCCCk   ",
      "   kCCCDCCCCk   ",
      "   kCCCDCCCCk   ",
      "   kCCCCCCCCk   ",
      "    kCCCCCCk    ",
      "    kCC  CCk    ",
      "    BBB  BBB    ",
      "   kBBk  kBBk   ",
    ],
  },
  {
    // Ground: olive grass cap with scalloped edge over red clay. 16x16 -> 64x64.
    key: "groundTile",
    scale: 4,
    rows: [
      "nnnnnnnnnnnnnnnn",
      "llllllllllllllll",
      "oooooooooooooooo",
      "oooooooooooooooo",
      "ooorooorooorooor",
      "rrrrrrrrrrrrrrrr",
      "rrrrrxrrrrrrxrrr",
      "rrrrrrrrrrrrrrrr",
      "rrxrrrrrrxrrrrrr",
      "rrrrrrrrrrrrrrrr",
      "rrrrrrrrrrrrrxrr",
      "rrrxrrrrrrrrrrrr",
      "rrrrrrrrrxrrrrrr",
      "rrrrrrrrrrrrrrrr",
      "rrrrrxrrrrrrrrrr",
      "xxxxxxxxxxxxxxxx",
    ],
  },
  {
    // Floating platform: grass cap with shadowed underside. 16x6 -> 64x24.
    key: "platformTile",
    scale: 4,
    rows: [
      "nnnnnnnnnnnnnnnn",
      "llllllllllllllll",
      "oooooooooooooooo",
      "oooooooooooooooo",
      "oooooooooooooooo",
      "nnnnnnnnnnnnnnnn",
    ],
  },
  {
    // Answer platform: gold block bar. 20x5 -> 80x20.
    key: "answerPlatform",
    scale: 4,
    rows: [
      "yyyyyyyyyyyyyyyyyyyy",
      "yGGGGGGGGGGGGGGGGGGy",
      "yggggggggggggggggggy",
      "yggggggggggggggggggy",
      "yyyyyyyyyyyyyyyyyyyy",
    ],
  },
  {
    // Coin. 8x8 -> 16x16.
    key: "coin",
    scale: 2,
    rows: [
      "  yyyy  ",
      " yGGGGy ",
      "yGGGGGGy",
      "yGGgGGGy",
      "yGGgGGGy",
      "yGGGGGGy",
      " yGGGGy ",
      "  yyyy  ",
    ],
  },
  {
    // Finish flag. 10x16 -> 40x64.
    key: "finishFlag",
    scale: 4,
    rows: [
      "kss       ",
      "kssvvvvvv ",
      "kssvvvvvvv",
      "kssvvVvvvv",
      "kssvvVVvvv",
      "kssvvVvvv ",
      "kssvvvvv  ",
      "kssvvv    ",
      "kss       ",
      "kss       ",
      "kss       ",
      "kss       ",
      "kss       ",
      "kss       ",
      "kssk      ",
      "kkkk      ",
    ],
  },
  {
    // Cloud. 16x8 -> 64x32.
    key: "cloud",
    scale: 4,
    rows: [
      "     wwww       ",
      "   wwwwwwww     ",
      "  wwwwwwwwww w  ",
      " wwwwwwwwwwwwww ",
      "wwwwwwwwwwwwwwww",
      "wwwwwwwwwwwwwwww",
      " wwwwwwwwwwwwww ",
      "  nnnnnnnnnnnn  ",
    ],
  },
  {
    // Rain cloud: darker grey underside with rain drops. 16x10 -> 64x40.
    // Wider/taller than the plain cloud to read as a heavy storm cloud.
    key: "rainCloud",
    scale: 4,
    rows: [
      "      wwww       ",
      "   wwwwwwwwww    ",
      "  wwwwwwwwwwww   ",
      " wwwwwwwwwwwwww  ",
      "wwwwwwwwwwwwwwww ",
      " nnnnnnnnnnnnnnn ",
      "  nnnnnnnnnnnn   ",
      "  b b  b b  b b  ",
      " b   b   b   b   ",
      "  b   b   b   b  ",
    ],
  },
  {
    // Rain drop. 4x8 -> 8x16. Small teardrop shape.
    key: "rainDrop",
    scale: 2,
    rows: [
      " bb ",
      " bbb",
      "bbbb",
      "bbbb",
      "bbbb",
      "bbbb",
      " bbb",
      " bb ",
    ],
  },
  {
    // Decorative pipe. 16x24 -> 64x96.
    key: "pipe",
    scale: 4,
    rows: [
      "eeeeeeeeeeeeeeee",
      "eqqQQqqqqqqqqqqe",
      "eqqQQqqqqqqqqqqe",
      "eeeeeeeeeeeeeeee",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eqqQQqqqqqqqqe ",
      " eeeeeeeeeeeeee ",
    ],
  },
  {
    // Stone brick block. 8x8 -> 32x32.
    key: "brickBlock",
    scale: 4,
    rows: [
      "tttttttt",
      "tSSStSSS",
      "tssstsss",
      "tttttttt",
      "SStSSSSt",
      "sstsssst",
      "tttttttt",
      "tttttttt",
    ],
  },
  {
    // Question block. 8x8 -> 32x32.
    key: "questionBlock",
    scale: 4,
    rows: [
      "yyyyyyyy",
      "yGGGGGGy",
      "yGyyyyGy",
      "yGGGyyGy",
      "yGGyyGGy",
      "yGGyGGGy",
      "yGGyGGGy",
      "yyyyyyyy",
    ],
  },
  {
    // Desert critter (goomba-like): 16x16 -> 32x32. Brown shell, yellow eyes,
    // little legs, angry brow. Same texture size as a ground tile so it sits
    // neatly on top of one.
    key: "critter",
    scale: 2,
    rows: [
      "                ",
      "                ",
      "      kkkk      ",
      "    kkxxxxkk    ",
      "   kxxxxxxxxk   ",
      "  kxxGGxxGGxxk  ",
      "  kxxGkxxkGxxk  ",
      "  kxxxxxxxxxxk  ",
      "  kxxxxxxxxxxk  ",
      "  kxxxxxxxxxxk  ",
      "   kxxxxxxxxk   ",
      "   kxxxxxxxxk   ",
      "    kkxxxxkk    ",
      "   BB  BB  BB   ",
      "  kBBk kBBk kBk ",
      "  kkk  kkk  kkk ",
    ],
  },
  {
    // Heart (life icon). 8x7 -> 16x14.
    key: "heart",
    scale: 2,
    rows: [
      " RR RR ",
      "RRRRRRR",
      "RRRRRRR",
      "RRRRRRR",
      " RRRRR ",
      "  RRR  ",
      "   R   ",
    ],
  },
  {
    // Lucky box: sparkly purple/gold mystery block. 8x8 -> 32x32.
    // Distinct from the yellow question block — this one is violet with a
    // golden star, signalling "random reward".
    key: "luckyBox",
    scale: 4,
    rows: [
      "kkkkkkkk",
      "kPPPPPPk",
      "kPGGGGGk",
      "kPGkGGGk",
      "kPGGGkGk",
      "kPGkGGGk",
      "kPGGGGGk",
      "kkkkkkkk",
    ],
  },
  {
    // Tiny 2x2 particle for burst effects. White so it can be tinted.
    key: "particle",
    scale: 2,
    rows: [
      "ww",
      "ww",
    ],
  },
];

/** Renders every sprite definition into the scene's texture manager. */
export function generatePixelTextures(scene: Phaser.Scene): void {
  const graphics = scene.make.graphics({ x: 0, y: 0 });

  for (const sprite of SPRITES) {
    const width = sprite.rows[0].length;
    graphics.clear();

    sprite.rows.forEach((row, y) => {
      if (row.length !== width) {
        throw new Error(`Sprite "${sprite.key}" row ${y} is ${row.length} px wide, expected ${width}.`);
      }
      for (let x = 0; x < row.length; x++) {
        const color = PALETTE[row[x]];
        if (!color) continue; // spaces (and unknown chars) stay transparent
        graphics.fillStyle(Phaser.Display.Color.HexStringToColor(color).color, 1);
        graphics.fillRect(x * sprite.scale, y * sprite.scale, sprite.scale, sprite.scale);
      }
    });

    graphics.generateTexture(sprite.key, width * sprite.scale, sprite.rows.length * sprite.scale);
  }

  graphics.destroy();
}
