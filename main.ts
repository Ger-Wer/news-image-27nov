// news-image-27nov — sums up the world news of Friday 27 November 2026 in one image.
// Node 22, standard library only. No network. Deterministic: two runs write the
// same bytes. Writes exactly one file, entry.png, into MAKEFUN_OUTPUT_DIR (default /output).
//
// Run locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------------------
// Minimal PNG encoder: RGBA scanlines + zlib deflate + CRC32, nothing else.
// ---------------------------------------------------------------------------

const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width: number, height: number, rgba: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;    // bit depth
  ihdr[9] = 6;    // color type: RGBA
  ihdr[10] = 0;   // compression
  ihdr[11] = 0;   // filter
  ihdr[12] = 0;   // interlace
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter type none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Tiny 5x7 pixel font: capitals A-Z, digits 0-9, . , : ' - ( ) & % !
// Each glyph is 7 row-strings of 5 dots ('.' = off, '#' = on).
// ---------------------------------------------------------------------------

const FONT: Record<string, string[]> = {
  A: ['..#..', '.#.#.', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['####.', '#...#', '#....', '#....', '#....', '#...#', '####.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['####.', '#...#', '#....', '#.###', '#...#', '#...#', '####.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
  O: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['####.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '##.#.'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['####.', '#...#', '#....', '###..', '....#', '#...#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['####.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '####.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '#####'],
  '2': ['####.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['####.', '#...#', '....#', '..##.', '....#', '#...#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '####.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '####.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  '9': ['####.', '#...#', '#...#', '####.', '....#', '...#.', '.##..'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.#...', '.#...', '..#..'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '(': ['..##.', '.#...', '.#...', '.#...', '.#...', '.#...', '..##.'],
  ')': ['.##..', '...#.', '...#.', '...#.', '...#.', '...#.', '.##..'],
  '&': ['.##..', '#..#.', '#....', '.#...', '#.#.#', '#..#.', '..##.'],
  '%': ['##.##', '##.#.', '..#..', '.#...', '#.##.', '#.##.', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
};

// ---------------------------------------------------------------------------
// Canvas: 1024x1024 RGBA, plus tiny drawing primitives.
// ---------------------------------------------------------------------------

const W = 1024;
const H = 1024;

const PAPER: [number, number, number] = [244, 240, 229];
const INK: [number, number, number] = [36, 33, 29];
const RED: [number, number, number] = [176, 58, 46];
const STEEL: [number, number, number] = [74, 99, 128];
const CREAM: [number, number, number] = [244, 240, 229];
const ORANGE: [number, number, number] = [224, 122, 35];
const YELLOW: [number, number, number] = [240, 200, 74];
const OLIVE: [number, number, number] = [94, 118, 66];
const SLATE: [number, number, number] = [92, 96, 140];

type RGB = [number, number, number];

const canvas = Buffer.alloc(W * H * 4);

function px(x: number, y: number, c: RGB, a = 255): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  canvas[i] = c[0];
  canvas[i + 1] = c[1];
  canvas[i + 2] = c[2];
  canvas[i + 3] = a;
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}

function textWidth(s: string, scale: number): number {
  let w = 0;
  for (const ch of s) w += (6) * scale;
  return w - scale;
}

function text(s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    if (ch === ' ') { cx += 6 * scale; continue; }
    const g = FONT[ch];
    if (!g) throw new Error(`no glyph: ${ch}`);
    for (let r = 0; r < 7; r++) {
      for (let k = 0; k < 5; k++) {
        if (g[r][k] === '#') rect(cx + k * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}

function centerText(s: string, y: number, scale: number, c: RGB): void {
  text(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}

function rightText(s: string, rightX: number, y: number, scale: number, c: RGB): void {
  text(s, rightX - textWidth(s, scale), y, scale, c);
}

// Circle (filled, mid-test), radius in pixels.
function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let j = cy - r; j <= cy + r; j++) {
    for (let i = cx - r; i <= cx + r; i++) {
      const dx = i - cx, dy = j - cy;
      if (dx * dx + dy * dy <= r * r) px(i, j, c);
    }
  }
}

// Icon: 10x10 row-strings; each character is a palette key or '.' (skip).
const ICON_PALETTE: Record<string, RGB> = {
  i: INK, r: RED, s: STEEL, p: PAPER, c: CREAM, o: ORANGE, y: YELLOW, v: OLIVE, l: SLATE,
};

function icon(rows: string[], x: number, y: number, scale: number): void {
  for (let r = 0; r < rows.length; r++) {
    for (let k = 0; k < rows[r].length; k++) {
      const ch = rows[r][k];
      if (ch === '.') continue;
      const c = ICON_PALETTE[ch];
      if (!c) throw new Error(`no icon color: ${ch}`);
      rect(x + k * scale, y + r * scale, scale, scale, c);
    }
  }
}

// ---------------------------------------------------------------------------
// The front page. One newspaper sheet: masthead with the date on top, then
// five ruled panels, each a drawn pictogram plus a two-line headline and a
// detail line, then a footer. All coordinates fixed: the output is static.
// ---------------------------------------------------------------------------

const STORIES = [
  {
    tag: '1',
    tint: [238, 231, 214] as RGB,
    icon: [
      'rrr....rrr',
      '.ii....ii.',
      '.iiiiiiii.',
      '.iiiiiiii.',
      '..i....i..',
      '..i....i..',
      'ssssssssss',
      'sspsppspss',
      'sspsppspss',
      'ssssssssss',
    ],
    h1: 'IRAN DRONE KILLS',
    h2: '2 ITALIANS IN KUWAIT',
    d1: 'STRIKE ON A FACTORY:',
    d2: 'SKYGUARD TECHNICIANS DIE',
  },
  {
    tag: '2',
    tint: [227, 231, 238] as RGB,
    icon: [
      'rrrr..llll',
      'rrrr..llll',
      'rrrriiilll',
      'rrriiiilll',
      'rrriiiilll',
      'rrrriiilll',
      'rrrr..llll',
      'rrrr..llll',
      'rrrr..llll',
      '..........',
    ],
    h1: 'TRUMP & RUTTE:',
    h2: "DON'T ESCALATE",
    d1: 'US PRESIDENT AND NATO',
    d2: 'SECRETARY-GENERAL URGE RUSSIA',
  },
  {
    tag: '3',
    tint: [231, 238, 224] as RGB,
    icon: [
      '...oo.....',
      '..oo......',
      '..oo..y...',
      '.vvvvv.y..',
      'vvvvvv..y.',
      'vvvvvv..y.',
      'vppppv.y..',
      'vppppv.yy.',
      'vppppv.y..',
      'vvvvvv....',
    ],
    h1: 'UKRAINE DRONES HIT',
    h2: 'RUSSIAN POWER PLANT',
    d1: 'NEVINNOMYSSK, SOUTH',
    d2: 'OF RUSSIA, STRUCK',
  },
  {
    tag: '4',
    tint: [228, 228, 240] as RGB,
    icon: [
      '..llllll..',
      '.llllllll.',
      'llllllllll',
      'llllllllll',
      'lpppllpppl',
      'lpppllpppl',
      'lpppllpppl',
      'lpppllpppl',
      'llllllllll',
      '....yyyy..',
    ],
    h1: 'EU BUDGET DEADLOCK',
    h2: '2028-2034 NO DEAL',
    d1: 'ABOUT 1.7 TRILLION EUROS',
    d2: 'TALKS CONTINUE IN DECEMBER',
  },
  {
    tag: '5',
    tint: [242, 233, 222] as RGB,
    icon: [
      '....oooo..',
      '...oooyoo.',
      '..oooyyooo',
      '.rrrrrrrr.',
      'rrrrrrrrrr',
      'rppppppppr',
      'rppiippppr',
      'rppiippppr',
      'rppiippppr',
      'iiiiiiiii.',
    ],
    h1: 'HONG KONG FIRE:',
    h2: 'TOLL REACHES 168',
    d1: 'FLAMES IN A RESIDENTIAL',
    d2: 'BUILDING: 168 PEOPLE DEAD',
  },
];

function masthead(): void {
  // Top and bottom ink bars of the sheet.
  rect(0, 0, W, 6, INK);
  rect(0, H - 6, W, 6, INK);
  // Globe mark, left of the title.
  circle(36, 34, 14, STEEL);
  rect(36 - 14, 32, 28, 4, RED);
  // Title, big.
  text('THE WORLD NEWS', 66, 20, 4, INK);
  // Date bar: the day the sheet sums up. Date line sits below the title
  // with a clear gap; the corner mark is pushed to the right end so the
  // centered date never touches it.
  rect(0, 58, W, 34, INK);
  centerText('FRIDAY, 27 NOVEMBER 2026', 66, 3, CREAM);
  rightText('VOL. 27 - NO. 331', W - 14, 70, 1, CREAM);
  // Double rule under the masthead.
  rect(0, 98, W, 4, INK);
  rect(0, 104, W, 2, INK);
}

// One story panel: tinted row, number tag, framed pictogram, headline pair
// and detail lines. Panel rows are fixed: 173 px each, from y 112 to 977.
const PANEL_TOP = 112;
const PANEL_H = 173;

function panel(i: number, s: (typeof STORIES)[number]): void {
  const top = PANEL_TOP + i * PANEL_H;
  rect(12, top + 2, 1000, 163, s.tint);       // tinted paper
  rect(12, top + 2, 6, 163, RED);             // left accent bar
  rect(12, top + 167, 1000, 3, INK);          // rule under the panel
  // Number tag.
  rect(26, top + 14, 24, 24, INK);
  const tw = textWidth(s.tag, 2);
  text(s.tag, 26 + Math.round((24 - tw) / 2), top + 17, 2, CREAM);
  // Framed pictogram.
  rect(66, top + 30, 96, 96, PAPER);
  rect(66, top + 30, 96, 2, INK);
  rect(66, top + 124, 96, 2, INK);
  rect(66, top + 30, 2, 96, INK);
  rect(160, top + 30, 2, 96, INK);
  icon(s.icon, 74, top + 38, 8);
  // Headline and detail text.
  text(s.h1, 190, top + 38, 3, INK);
  text(s.h2, 190, top + 66, 3, INK);
  text(s.d1, 190, top + 102, 2, RED);
  text(s.d2, 190, top + 120, 2, RED);
}

function footer(): void {
  rect(0, 984, W, 2, INK);
  centerText('ONE IMAGE, FIVE STORIES, ONE DAY', 996, 2, INK);
  rect(0, H - 6, W, 6, INK);
}

function main(): void {
  rect(0, 0, W, H, PAPER);
  masthead();
  for (let i = 0; i < STORIES.length; i++) panel(i, STORIES[i]);
  footer();
  const png = encodePng(W, H, canvas);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'entry.png'), png);
}

main();
