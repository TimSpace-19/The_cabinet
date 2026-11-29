import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '../config';
import { paintTexture, type Painter } from './painter';
import { RAMP, type Colour } from './palette';

/**
 * The labour camp mine (look A, "tunnel", chosen on the ?mine test screen on 29 Nov over a
 * propaganda poster; made more mine-like after a reference the user sent): cobbled back
 * wall, timber with bolts, torches, a lantern, barrels, a crate of ore, rails and an ore
 * cart. The tunnel ends on the right in a solid rock face: that is what the prisoner digs
 * into (the user's wish), and a hollow grows in it as the quota fills.
 * Every piece is its own texture so the face can shake and the worker can swing.
 */

const FACE_X = 420, BAND = 316, STRIKE_Y = 262;

/** The rock face's jagged left edge, in face pixels from FACE_X, for a row y. */
function edge(y: number): number {
  const roof = y < 40 ? Math.round((40 - y) * 0.6) : 0;
  return Math.max(0, 14 + Math.round(8 * Math.sin(y / 29) + 5 * Math.sin(y / 11 + 2)) - roof);
}

const STRIKE_X = FACE_X + edge(STRIKE_Y);

/** Where things stand on the 640 × 360 screen. */
export const MINE = {
  floor: 300,
  /** The worker's box (90 × 100), feet on the floor: the pick head lands on the face. */
  worker: { x: STRIKE_X - 85, y: 200 },
  /** The rock face's box (to the right edge, down to the band). */
  rock: { x: FACE_X, y: 0 },
  /** Where the pick strikes. */
  strike: { x: STRIKE_X, y: STRIKE_Y },
  cart: { x: 226, y: 250, w: 100 },
  /** Torch flames (they flicker): one on the post, one driven into the rock face. */
  torches: [{ x: 35, y: 120 }, { x: FACE_X + 74, y: 156 }],
  band: BAND,
};

const WORKER_W = 90, WORKER_H = 100, ROCK_W = VIEW_W - FACE_X, ROCK_H = BAND;
/** How many steps the notch dug into the face takes on the way to the quota. */
export const HOLLOW_STAGES = 4;

/** How deep the notch reaches into the face at the strike row, for a stage (0-4). */
export function notchDepth(stage: number): number {
  return stage ? 6 + stage * 7 : 0;
}

/** Paints every texture of the mine (once) and returns their keys. */
export function paintMine(scene: Phaser.Scene): { bg: string; up: string; down: string; rocks: string[]; cracks: string[]; lump: string; flames: string[] } {
  const k = (name: string) => `mine-${name}`;
  if (!scene.textures.exists(k('bg'))) {
    paintTexture(scene, k('bg'), VIEW_W, VIEW_H, tunnel);
    paintTexture(scene, k('up'), WORKER_W, WORKER_H, (p) => worker(p, false));
    paintTexture(scene, k('down'), WORKER_W, WORKER_H, (p) => worker(p, true));
    for (let stage = 0; stage <= HOLLOW_STAGES; stage++) {
      paintTexture(scene, k(`rock${stage}`), ROCK_W, ROCK_H, (p) => {
        rock(p);
        notch(p, stage);
      });
    }
    for (let stage = 1; stage <= 3; stage++) paintTexture(scene, k(`crack${stage}`), ROCK_W, ROCK_H, (p) => cracks(p, stage));
    paintTexture(scene, k('lump'), 9, 8, (p) => p.ellipse(4, 4, 4, 3, 'gold').px(2, 2, 'paper').px(3, 2, 'paper').rect(2, 6, 5, 1, 'goldDark'));
    for (const f of [0, 1]) {
      paintTexture(scene, k(`flame${f}`), 10, 16, (p) => {
        p.ellipse(5, 10 - f, 4, 5 + f, 'red').ellipse(5 - f, 4, 2, 3, 'red');
        p.ellipse(5, 11, 2, 3, 'gold').px(5, 12, 'paper').px(4 + f, 1 + f, 'gold');
      });
    }
  }
  const stages = Array.from({ length: HOLLOW_STAGES + 1 }, (_, i) => i);
  return { bg: k('bg'), up: k('up'), down: k('down'), rocks: stages.map((s) => k(`rock${s}`)), cracks: [1, 2, 3].map((s) => k(`crack${s}`)), lump: k('lump'), flames: [k('flame0'), k('flame1')] };
}

// ------------------------------------------------------------ backgrounds

/** A small seeded random source, so the cobbles land the same way every time. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** One rounded stone: ink outline, a dark rim at the bottom, a lit top-left. */
function cobble(p: Painter, x: number, y: number, rx: number, ry: number, fill: Colour): void {
  p.ellipse(x, y, rx + 1, ry + 1, 'ink');
  p.ellipse(x, y, rx, ry, RAMP[fill].dark);
  p.ellipse(x, y - 1, rx - 1, ry - 1, fill);
  p.ellipse(x - rx * 0.35, y - ry * 0.4, Math.max(1, rx * 0.35), Math.max(1, ry * 0.25), RAMP[fill].light);
}

/** A nugget of ore set in a stone. */
function nugget(p: Painter, x: number, y: number): void {
  p.rect(x - 1, y - 2, 3, 5, 'gold').rect(x - 2, y - 1, 5, 3, 'gold').px(x - 1, y - 1, 'paper').px(x + 1, y + 1, 'goldDark');
}

/** A wooden beam or post: planks with grain, a lit edge and a shadowed edge. */
function timber(p: Painter, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, 'ink').rect(x + 1, y + 1, w - 2, h - 2, 'desk');
  const across = w > h;
  if (across) {
    p.rect(x + 1, y + 1, w - 2, 2, 'goldDark').rect(x + 1, y + h - 3, w - 2, 2, 'deskDark');
    for (let i = x + 6; i < x + w - 6; i += 23) p.rect(i, y + 5, 12, 1, 'deskDark').rect(i + 7, y + 8, 9, 1, 'deskDark');
  } else {
    p.rect(x + 1, y + 1, 2, h - 2, 'goldDark').rect(x + w - 3, y + 1, 2, h - 2, 'deskDark');
    for (let j = y + 6; j < y + h - 6; j += 19) p.rect(x + 5, j, 1, 10, 'deskDark').rect(x + 9, j + 6, 1, 8, 'deskDark');
  }
}

function bolt(p: Painter, x: number, y: number): void {
  p.disc(x, y, 2, 'iron').px(x - 1, y - 1, 'paperShade');
}

function barrel(p: Painter, x: number, y: number): void {
  p.rect(x, y + 2, 26, 32, 'ink').rect(x + 1, y + 3, 24, 30, 'desk');
  for (let i = x + 4; i < x + 24; i += 5) p.rect(i, y + 4, 1, 28, 'deskDark');
  p.rect(x + 1, y + 3, 3, 30, 'goldDark');
  for (const hy of [y + 7, y + 26]) p.rect(x, hy, 26, 2, 'iron').px(x + 3, hy, 'stone');
  p.ellipse(x + 13, y + 3, 12, 3, 'ink').ellipse(x + 13, y + 3, 10, 2, 'deskDark');
}

function crateOfOre(p: Painter, x: number, y: number): void {
  for (const [ox, oy] of [[6, 0], [14, -2], [22, 1], [10, -5], [18, -6]]) {
    p.disc(x + ox, y + oy + 4, 4, 'ink').disc(x + ox, y + oy + 4, 3, 'gold').px(x + ox - 1, y + oy + 3, 'paper');
  }
  p.rect(x, y + 6, 30, 20, 'ink').rect(x + 1, y + 7, 28, 18, 'goldDark');
  p.rect(x + 1, y + 7, 28, 2, 'gold').rect(x + 1, y + 15, 28, 1, 'deskDark').line(x + 2, y + 24, x + 27, y + 9, 'deskDark', 1);
}

function shovel(p: Painter, x: number, y: number): void {
  p.line(x, y, x + 8, y + 40, 'ink', 3).line(x, y, x + 8, y + 40, 'desk', 1);
  p.rect(x - 3, y - 2, 7, 3, 'desk');
  p.ellipse(x + 9, y + 46, 5, 7, 'ink').ellipse(x + 9, y + 46, 4, 6, 'stone').px(x + 7, y + 43, 'paperShade');
}

function pick(p: Painter, x: number, y: number): void {
  p.line(x, y, x + 2, y + 44, 'ink', 3).line(x, y, x + 2, y + 44, 'desk', 1);
  p.line(x - 10, y + 6, x, y - 1, 'ink', 3).line(x, y - 1, x + 10, y + 6, 'ink', 3);
  p.line(x - 9, y + 5, x, y, 'stone', 1).line(x, y, x + 9, y + 5, 'stone', 1);
}

/** A torch on its iron bracket (the flame is a separate, flickering image). */
function torch(p: Painter, x: number, y: number): void {
  p.rect(x - 4, y + 10, 8, 3, 'ink').rect(x - 3, y + 10, 6, 2, 'iron');
  p.rect(x - 2, y, 4, 14, 'ink').rect(x - 1, y, 2, 13, 'desk');
}

function tunnel(p: Painter): void {
  const { floor, cart, band } = MINE;
  const rnd = seeded(146);
  // Earth between the stones, then the cobbled walls: darker towards the roof.
  p.rect(0, 0, VIEW_W, VIEW_H, 'ink');
  for (let row = 0, y = 4; y < floor + 6; row++, y += 13) {
    const roof = y < 40;
    for (let x = row % 2 ? -6 : 5; x < VIEW_W + 12; x += 21 + Math.floor(rnd() * 5)) {
      const fill: Colour = roof ? 'charcoal' : (['iron', 'charcoal', 'iron', 'deskDark', 'wallDark'] as const)[Math.floor(rnd() * 5)];
      cobble(p, x + rnd() * 3, y + rnd() * 2, 9 + rnd() * 3, 6 + rnd() * 1.5, fill);
      if (!roof) rnd(); // (was a gold nugget in the back wall: keeps the stones where they were)
    }
  }
  p.dither(0, 0, VIEW_W, 36, 'ink');
  // Earth floor with pebbles.
  p.rect(0, floor - 6, VIEW_W, band - floor + 6, 'desk').grain(0, floor - 6, VIEW_W, band - floor + 6, 'deskDark', 0.18, 5);
  p.rect(0, floor - 7, VIEW_W, 1, 'deskDark');
  for (let i = 0; i < 26; i++) p.ellipse(rnd() * VIEW_W, floor - 4 + rnd() * 3, 1 + rnd() * 2, 1, 'stone');
  // Rails on sleepers.
  for (let x = 2; x < VIEW_W; x += 14) p.rect(x, floor + 3, 9, 10, 'ink').rect(x + 1, floor + 4, 7, 8, 'deskDark').rect(x + 1, floor + 4, 7, 1, 'desk');
  for (const ry of [floor + 5, floor + 10]) p.rect(0, ry, VIEW_W, 2, 'stone').rect(0, ry, VIEW_W, 1, 'paperShade');
  // Timber: two posts, the beam with bolts, corner braces.
  // Timber: a post on the left, the beam running into the rock face, a brace.
  timber(p, 26, 40, 18, floor - 38);
  bolt(p, 35, 50);
  bolt(p, 35, floor - 10);
  timber(p, 14, 38, FACE_X + 30 - 14, 16);
  for (const x of [40, 120, 200, 280, 360]) bolt(p, x, 46);
  p.line(44, 80, 74, 54, 'ink', 6).line(45, 79, 73, 55, 'desk', 4);
  // The torch on the post (the one on the face is painted with the face) and the lantern.
  torch(p, MINE.torches[0].x, MINE.torches[0].y);
  const lx = 300;
  p.rect(lx - 1, 54, 2, 20, 'ink').rect(lx - 8, 72, 16, 3, 'ink').rect(lx - 7, 75, 14, 14, 'ink').rect(lx - 5, 76, 10, 12, 'gold').rect(lx - 1, 76, 2, 12, 'goldDark').rect(lx - 8, 89, 16, 3, 'ink');
  // The loudspeaker on the beam (the foreman's voice).
  p.rect(366, 56, 12, 16, 'ink').rect(367, 57, 10, 14, 'iron').rect(378, 59, 4, 10, 'stone').rect(382, 56, 4, 16, 'stone').rect(386, 54, 3, 20, 'paperShade');
  // Barrels, a crate of ore and tools leaning on the wall.
  barrel(p, 52, floor - 34);
  barrel(p, 76, floor - 30);
  crateOfOre(p, 108, floor - 26);
  shovel(p, 146, floor - 56);
  pick(p, 158, floor - 50);
  // The cart, with rivets.
  p.rect(cart.x, cart.y, cart.w, 44, 'ink').rect(cart.x + 1, cart.y + 1, cart.w - 2, 42, 'steel').rect(cart.x + 4, cart.y + 6, cart.w - 8, 34, 'iron');
  p.rect(cart.x - 3, cart.y - 2, cart.w + 6, 5, 'ink').rect(cart.x - 2, cart.y - 1, cart.w + 4, 3, 'stone');
  for (const rx of [cart.x + 6, cart.x + cart.w - 7]) for (const ry of [cart.y + 8, cart.y + 36]) p.px(rx, ry, 'paperShade');
  for (const wx of [cart.x + 20, cart.x + cart.w - 20]) p.disc(wx, cart.y + 47, 7, 'ink').disc(wx, cart.y + 47, 5, 'iron').disc(wx, cart.y + 47, 2, 'stone');
  p.rect(cart.x + 28, cart.y + 16, 44, 14, 'ink').rect(cart.x + 29, cart.y + 17, 42, 12, 'paperShade');
  // The quota board hangs from the beam on chains.
  for (const cx of [84, 196]) for (let cy = 54; cy < 66; cy += 3) p.rect(cx, cy, 2, 2, 'iron');
  p.rect(64, 64, 154, 86, 'ink').rect(65, 65, 152, 84, 'deskDark').rect(68, 68, 146, 78, 'desk').rect(68, 68, 146, 2, 'goldDark').rect(72, 128, 138, 1, 'deskDark');
  // The band for the sentence at the bottom.
  p.rect(0, band, VIEW_W, VIEW_H - band, 'ink').rect(0, band, VIEW_W, 1, 'red');
  p.vignette(VIEW_W, VIEW_H, 'ink');
}

// ------------------------------------------------------------ the worker

const C = { uniform: 'paperShade', stripe: 'iron', skin: 'skinMid', cap: 'iron', handle: 'desk', head: 'stone' } as const;

/** The prisoner with the pickaxe raised (`down` false) or striking the rock. */
function worker(p: Painter, down: boolean): void {
  const c = C;
  // Legs and boots.
  p.rect(26, 72, 6, 22, c.uniform).rect(37, 72, 6, 22, c.uniform).rect(23, 94, 11, 4, 'ink').rect(36, 94, 11, 4, 'ink');
  // Torso with prison stripes.
  p.rect(23, 44, 23, 30, c.uniform);
  for (let y = 46; y < 74; y += 4) p.rect(23, y, 23, 2, c.stripe);
  // Head and cap.
  p.disc(35, 36, 7, c.skin).rect(27, 27, 16, 5, c.cap).rect(39, 31, 7, 2, c.cap);
  p.px(39, 36, 'ink').px(40, 40, 'skinBrown');
  // Arms, handle and pick head.
  if (down) {
    p.line(42, 48, 62, 58, c.uniform, 4).rect(60, 56, 4, 4, c.skin);
    p.line(62, 58, 84, 64, c.handle, 2);
    p.line(81, 50, 86, 76, c.head, 3);
    p.px(82, 51, 'paperShade');
  } else {
    p.line(41, 48, 45, 22, c.uniform, 4).rect(43, 18, 4, 4, c.skin);
    p.line(45, 20, 29, 6, c.handle, 2);
    p.line(19, 12, 38, 1, c.head, 3);
    p.px(20, 12, 'paperShade');
  }
}

// ------------------------------------------------------------ the rock and its cracks

/** The rock face the prisoner digs into: layered rock with ore veins, rubble at its foot. */
function rock(p: Painter): void {
  const rnd = seeded(1620);
  const h = ROCK_H, w = ROCK_W;
  // The mass, lit along its jagged edge by the lamp on the left.
  for (let y = 0; y < h; y++) {
    const x0 = edge(y);
    p.rect(x0, y, w - x0, 1, 'stone').px(x0, y, 'ink').px(x0 + 1, y, 'paperShade').px(x0 + 2, y, 'paperShade');
  }
  // Layers of rock, slightly tilted and wavy.
  const inside = (x: number, y: number) => y >= 0 && y < h && x > edge(y) + 2 && x < w;
  const layers: [number, Colour][] = [[14, 'iron'], [44, 'deskDark'], [76, 'iron'], [112, 'wallDark'], [146, 'iron'], [184, 'deskDark'], [218, 'iron'], [252, 'wallDark'], [286, 'iron']];
  for (const [ly, c] of layers) {
    for (let x = 0; x < w; x++) {
      const y = Math.round(ly + x * 0.12 + 3 * Math.sin(x / 13 + ly));
      const t = 7 + Math.round(4 * Math.sin(x / 9 + ly));
      for (let j = 0; j < t; j++) if (inside(x, y + j)) p.px(x, y + j, c);
      if (inside(x, y - 1)) p.px(x, y - 1, 'charcoal');
      if (inside(x, y + t)) p.px(x, y + t, 'paperShade');
    }
  }
  // Rough grain: dark pocks and pale specks, only on the rock.
  for (let i = 0; i < 1400; i++) {
    const x = Math.floor(rnd() * w), y = Math.floor(rnd() * h);
    if (inside(x, y)) p.px(x, y, rnd() < 0.7 ? 'charcoal' : 'paperShade');
  }
  // Facets and seams.
  for (let i = 0; i < 60; i++) {
    const y = Math.floor(rnd() * (h - 20)) + 8, x = edge(y) + 8 + Math.floor(rnd() * (w - 30));
    const len = 6 + rnd() * 16;
    p.line(x, y, x + len, y + (rnd() - 0.5) * 10, 'ink', 1);
    p.line(x, y + 1, x + len, y + 1 + (rnd() - 0.5) * 2, 'paperShade', 1);
  }
  // Veins of ore, richest around where the pick lands.
  const sx = STRIKE_X - FACE_X, sy = STRIKE_Y;
  for (let i = 0; i < 26; i++) {
    const near = i < 10;
    const y = near ? sy - 40 + rnd() * 70 : 20 + rnd() * (h - 40);
    const x = near ? sx + 10 + rnd() * 60 : edge(y) + 10 + rnd() * (w - 30);
    if (x > edge(Math.round(y)) + 4) nugget(p, Math.round(x), Math.round(y));
  }
  // The roof darkens into shadow, and so does the deep side.
  p.dither(0, 0, w, 30, 'ink');
  p.dither(w - 40, 0, 40, h, 'ink');
  // Rubble at the foot of the face.
  const rubble: [number, number, number, number, Colour][] = [[sx - 4, 300, 9, 5, 'stone'], [sx + 14, 302, 7, 4, 'iron'], [sx - 16, 304, 5, 3, 'stone'], [sx + 30, 299, 6, 4, 'stone']];
  for (const [x, y, rx, ry, c] of rubble) cobble(p, x, y, rx, ry, c);
  // The torch driven into the face.
  torch(p, MINE.torches[1].x - FACE_X, MINE.torches[1].y);
}

/** The notch dug so far (stage 1-4): cut out of the face, so the back wall shows through. */
function notch(p: Painter, stage: number): void {
  if (!stage) return;
  const sx = STRIKE_X - FACE_X, rx = notchDepth(stage), ry = 6 + stage * 6, cy = STRIKE_Y - stage * 2;
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)));
    const x0 = edge(y), x1 = sx + half;
    if (x1 <= x0) continue;
    p.clear(x0, y, x1 - x0, 1);
    // The cut rock: a dark rim in shadow, chipped bright here and there.
    p.px(x1, y, 'ink').px(x1 + 1, y, 'charcoal').px(x1 + 2, y, 'iron');
    if ((y * 7 + stage) % 5 === 0) p.px(x1 + 1, y, 'paperShade');
  }
  if (stage > 1) nugget(p, sx + rx + 6, cy - 4);
}

/** Cracks spreading from the strike point; stage 1-3. */
function cracks(p: Painter, stage: number): void {
  const c: Colour = 'ink';
  const sx = MINE.strike.x - MINE.rock.x, sy = MINE.strike.y - MINE.rock.y;
  const lines: [number, number][][] = [
    [[sx, sy], [sx + 18, sy - 10], [sx + 30, sy - 8]],
    [[sx, sy], [sx + 14, sy + 8], [sx + 26, sy + 20]],
    [[sx + 18, sy - 10], [sx + 26, sy - 30], [sx + 44, sy - 38]],
    [[sx + 30, sy - 8], [sx + 52, sy - 2], [sx + 70, sy - 14]],
    [[sx + 26, sy + 20], [sx + 46, sy + 18], [sx + 58, sy + 30]],
    [[sx + 26, sy - 30], [sx + 30, sy - 52]],
  ];
  for (const seg of lines.slice(0, stage * 2)) {
    for (let i = 1; i < seg.length; i++) p.line(seg[i - 1][0], seg[i - 1][1], seg[i][0], seg[i][1], c, 2);
  }
}
