import Phaser from 'phaser';
import { TEXT, TEXT_INK_TOP, TEXT_LINE } from '../config';
import { PixelText } from '../ui/pixelText';
import { paintTexture, type Painter } from './painter';
import type { Colour } from './palette';

/**
 * Every object on the desk, drawn as pixel art. Each object is one texture (its key is the
 * object's name, so a hand-drawn PNG can replace it later) plus sharp pixel-text labels.
 */

export type Post = 'army' | 'police' | 'treasury' | 'propaganda';

export interface Theme {
  leader: boolean;
  wall: Colour;
  wallLine: Colour;
  wainscot: Colour;
  desk: Colour;
  deskLine: Colour;
  edge: Colour;
}

export const MINISTER_THEME: Theme = {
  leader: false, wall: 'wall', wallLine: 'wallDark', wainscot: 'wallDark', desk: 'desk', deskLine: 'deskDark', edge: 'deskDark',
};
export const LEADER_THEME: Theme = {
  leader: true, wall: 'velvet', wallLine: 'goldDark', wainscot: 'gold', desk: 'deskDark', deskLine: 'ink', edge: 'gold',
};

export interface Label {
  x: number;
  /** Top of the capital letters (not of the font's invisible box). */
  y: number;
  s: string;
  role?: keyof typeof TEXT;
  /** Font size override; only 20 or 40 (exactly double) keep the font sharp. */
  size?: 20 | 40;
  c?: Colour;
  align?: 'left' | 'center' | 'right';
}

const SHADOW = 3;

/** Sharp text placed by the top of its capitals; `x` is the left edge, centre or right edge. */
export function label(scene: Phaser.Scene, l: Label): PixelText {
  const k = (l.size ?? 20) / 20;
  const base = TEXT[l.role ?? 'body'];
  const style = { ...base, size: base.size * k, letterSpacing: base.letterSpacing * k, colour: l.c ?? 'ink', align: l.align ?? 'left', lineGap: (TEXT_LINE - 21) * k } as const;
  const t = new PixelText(scene, 0, 0, l.s, style);
  const x = l.align === 'center' ? l.x - t.width / 2 : l.align === 'right' ? l.x - t.width : l.x;
  return t.setPosition(Math.round(x), l.y - TEXT_INK_TOP * k);
}

/** Paints one object (with a dithered shadow that follows its shape) and returns it as a container. */
function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (p: Painter) => void, labels: Label[] = []): Phaser.GameObjects.Container {
  paintTexture(scene, key, w + SHADOW, h + SHADOW, (p) => {
    draw(p);
    p.dropShadow(SHADOW, 'ink');
  });
  const c = scene.add.container(0, 0, [scene.add.image(0, 0, key).setOrigin(0)]);
  for (const l of labels) c.add(label(scene, l));
  c.setSize(w, h);
  return c;
}

/** A sheet of paper: bevelled, with faint fibres. */
function sheet(p: Painter, x: number, y: number, w: number, h: number, fill: Colour = 'paper', seed = 3): void {
  p.panel(x, y, w, h, fill).grain(x + 2, y + 2, w - 4, h - 4, 'paperShade', 0.035, seed);
}

/** A dark figure with a peaked cap and medals: the Great Leader, faceless. */
function silhouette(p: Painter, x: number, y: number, c: Colour, trim: Colour, sash: Colour): void {
  p.rect(x + 15, y, 26, 11, c).rect(x + 11, y + 9, 34, 5, c).rect(x + 25, y + 3, 6, 5, trim);
  p.ellipse(x + 28, y + 25, 12, 14, c).rect(x + 23, y + 35, 10, 6, c);
  p.rect(x + 6, y + 39, 44, 4, c).rect(x + 2, y + 42, 52, 28, c);
  for (const [mx, my] of [[12, 47], [18, 47], [12, 53], [18, 53], [42, 47]] as const) p.rect(x + mx, y + my, 4, 4, trim).px(x + mx + 3, y + my + 3, 'goldDark');
  p.rect(x + 33, y + 42, 4, 28, sash);
}

// ---------------------------------------------------------------- wall

export function poster(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'poster', 104, 108, (p) => {
    sheet(p, 0, 0, 104, 108, 'paper', 11);
    for (let x = 1; x < 103; x++) p.rect(x, Math.round(90 - x * 0.3), 1, 12, 'red').px(x, Math.round(90 - x * 0.3) + 11, 'velvet');
    p.frame(0, 0, 104, 108, 'ink');
    p.px(3, 3, 'stone').px(100, 3, 'stone');
  }, [
    { x: 8, y: 7, s: 'WORK.', size: 40 },
    { x: 8, y: 32, s: 'OBEY.', size: 40 },
    { x: 8, y: 58, s: 'APPLAUD.', role: 'heading' },
    { x: 8, y: 92, s: 'BY ORDER', c: 'iron' },
  ]);
}

export function portrait(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'portrait', 92, 110, (p) => {
    p.panel(0, 0, 92, 110, 'gold').panel(5, 5, 82, 100, 'goldDark', { bevel: false });
    p.rect(9, 9, 74, 74, 'velvet').hatch(9, 9, 74, 74, 'ink', 6);
    silhouette(p, 18, 13, 'ink', 'gold', 'red');
    p.panel(18, 89, 56, 16, 'goldDark');
  }, [{ x: 46, y: 92, s: '146%', c: 'paper', align: 'center' }]);
}

export function wallChart(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  const fg: Colour = leader ? 'gold' : 'ink';
  return make(scene, 'wall-chart', 96, 100, (p) => {
    if (leader) p.panel(0, 0, 96, 100, 'deskDark', { outline: 'gold' }).frame(2, 2, 92, 96, 'goldDark');
    else sheet(p, 0, 0, 96, 100, 'paper', 5);
    p.rect(8, 80, 80, 1, fg).rect(8, 22, 1, 58, fg);
    [10, 16, 24, 34, 46].forEach((h, i) => {
      const x = 13 + i * 15;
      p.panel(x, 80 - h, 11, h, i === 4 ? (leader ? 'gold' : 'red') : leader ? 'goldDark' : 'stone');
    });
    const arrow: Colour = leader ? 'paper' : 'red';
    p.line(15, 66, 80, 26, arrow, 2).line(72, 25, 81, 25, arrow, 2).line(80, 25, 80, 33, arrow, 2);
  }, [
    { x: 48, y: 6, s: 'THE NATION', c: fg, align: 'center' },
    { x: 48, y: 85, s: 'ALL UP', c: fg, align: 'center' },
  ]);
}

export function windowView(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  const ox = leader ? 16 : 0;
  return make(scene, 'window', 96 + ox * 2, 100, (p) => {
    p.panel(ox, 0, 96, 100, 'charcoal');
    p.rect(ox + 5, 5, 86, 90, 'steel').dither(ox + 5, 5, 86, 30, 'iron').hatch(ox + 5, 35, 86, 15, 'iron', 3);
    p.disc(ox + 66, 22, 7, 'paper').disc(ox + 68, 20, 5, 'paperShade');
    for (const [sx, sy] of [[ox + 16, 14], [ox + 38, 30], [ox + 82, 48], [ox + 12, 60], [ox + 54, 12]] as const) p.px(sx, sy, 'paper');
    // Rooftops of the capital under the night sky.
    p.rect(ox + 5, 74, 86, 21, 'charcoal').rect(ox + 14, 66, 16, 8, 'charcoal').rect(ox + 50, 62, 12, 12, 'charcoal').rect(ox + 54, 56, 4, 6, 'charcoal');
    for (const [wx, wy] of [[ox + 18, 70], [ox + 24, 80], [ox + 56, 68], [ox + 70, 82]] as const) p.px(wx, wy, 'gold');
    for (const bx of [26, 48, 70]) p.rect(ox + bx, 5, 3, 90, 'ink').px(ox + bx, 5, 'iron');
    p.rect(ox + 5, 48, 86, 2, 'ink');
    if (leader) {
      for (const cx of [0, 104]) {
        p.panel(cx, -0, 24, 100, 'velvet');
        for (let fx = cx + 6; fx < cx + 22; fx += 6) p.rect(fx, 2, 1, 96, 'ink');
        p.panel(cx - 1, 58, 26, 5, 'gold');
      }
    }
  });
}

// ---------------------------------------------------------------- desk, shared

export function reportStack(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  return make(scene, 'report-stack', 124, 140, (p) => {
    for (let i = 4; i >= 1; i--) sheet(p, i * 3, i * 3, 112, 128, i % 2 ? 'paperShade' : 'paper', i);
    sheet(p, 0, 0, 112, 128, 'paper', 9);
    p.rect(8, 22, 96, 1, 'ink');
    for (let i = 0; i < 6; i++) p.rect(8, 46 + i * 9, i === 5 ? 56 : 96, 2, 'paperShade');
    p.frame(32, 102, 76, 20, 'red').frame(33, 103, 74, 18, 'red');
  }, [
    { x: 8, y: 7, s: 'REPORT 4471' },
    { x: 8, y: 29, s: leader ? 'TO: LEADER' : 'TO: MINISTER', c: 'iron' },
    { x: 70, y: 107, s: 'URGENT', role: 'heading', c: 'red', align: 'center' },
  ]);
}

/** The small black plate under the report stack that shows the next deadline. */
export function timerPlate(scene: Phaser.Scene, text: string): Phaser.GameObjects.Container {
  return make(scene, 'timer-plate', 124, 18, (p) => p.panel(0, 0, 124, 18, 'charcoal'), [
    { x: 62, y: 4, s: text, c: 'red', align: 'center' },
  ]);
}

export function stampAndPad(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  const handle: Colour = leader ? 'gold' : 'velvet';
  return make(scene, 'stamp', 108, 74, (p) => {
    p.panel(0, 36, 62, 36, 'charcoal', { round: true }).panel(6, 42, 50, 24, 'red', { outline: 'velvet' });
    p.hatch(8, 44, 46, 20, 'velvet', 3);
    p.panel(66, 34, 38, 18, 'deskDark');
    p.panel(78, 12, 14, 24, handle);
    p.ellipse(85, 8, 11, 7, handle).ring(85, 8, 11, 7, 'ink').rect(80, 5, 4, 2, leader ? 'paper' : 'red');
  });
}

export function telephone(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  const body: Colour = leader ? 'gold' : 'charcoal';
  const part: Colour = leader ? 'goldDark' : 'iron';
  return make(scene, leader ? 'telephone-gold' : 'telephone', 114, 84, (p) => {
    p.panel(0, 30, 114, 54, body, { round: true });
    p.rect(4, 78, 106, 2, leader ? 'goldDark' : 'ink');
    p.panel(22, 12, 70, 14, part, { round: true });
    p.panel(2, 4, 28, 28, part, { round: true }).rect(8, 10, 16, 3, leader ? 'gold' : 'stone');
    p.panel(84, 4, 28, 28, part, { round: true }).rect(90, 10, 16, 3, leader ? 'gold' : 'stone');
    p.disc(57, 57, 21, 'ink').disc(57, 57, 20, part).disc(57, 57, 13, leader ? 'gold' : 'charcoal');
    for (let i = 0; i < 9; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      p.disc(57 + Math.cos(a) * 15, 57 + Math.sin(a) * 15, 2, leader ? 'paper' : 'paperShade');
    }
    p.disc(57, 57, 5, 'ink').disc(57, 57, 4, 'red').px(56, 55, 'rose');
    p.disc(99, 46, 3, 'ink').disc(99, 46, 2, 'red');
  });
}

export function nameplate(scene: Phaser.Scene, leader: boolean, small: string, big: string): Phaser.GameObjects.Container {
  const fill: Colour = leader ? 'gold' : 'goldDark';
  const ink: Colour = leader ? 'ink' : 'paper';
  return make(scene, 'nameplate', 168, 36, (p) => {
    p.panel(0, 0, 168, 36, fill).frame(3, 3, 162, 30, leader ? 'goldDark' : 'gold');
    for (const [sx, sy] of [[6, 6], [161, 6], [6, 29], [161, 29]] as const) p.px(sx, sy, leader ? 'paper' : 'gold');
  }, [
    { x: 84, y: 6, s: small, c: ink, align: 'center' },
    { x: 84, y: 20, s: big, c: ink, align: 'center' },
  ]);
}

export function ledger(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'ledger', 70, 20, (p) => {
    p.panel(0, 0, 70, 20, 'velvet').rect(60, 1, 3, 18, 'red').px(61, 19, 'red');
  }, [{ x: 31, y: 5, s: 'LEDGER', c: 'paper', align: 'center' }]);
}

export function drawer(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'drawer', 124, 13, (p) => {
    p.panel(0, 0, 124, 13, 'deskDark').panel(46, 4, 32, 5, 'goldDark');
  });
}

/** A small round counter, e.g. waiting reports or missed calls. */
export function badge(scene: Phaser.Scene, n: number): Phaser.GameObjects.Container {
  if (!scene.textures.exists('badge')) {
    paintTexture(scene, 'badge', 21, 21, (p) => p.disc(10, 10, 10, 'ink').disc(10, 10, 9, 'red').disc(10, 10, 9, 'red').px(6, 5, 'rose').px(7, 4, 'rose'));
  }
  const c = scene.add.container(0, 0, [scene.add.image(0, 0, 'badge').setOrigin(0)]);
  c.add(label(scene, { x: 11, y: 5, s: String(n), c: 'paper', align: 'center' }));
  return c;
}

// ---------------------------------------------------------------- ministry machines (200 × 107)

export function machine(scene: Phaser.Scene, post: Post): Phaser.GameObjects.Container {
  return MACHINES[post](scene);
}

const MACHINES: Record<Post, (scene: Phaser.Scene) => Phaser.GameObjects.Container> = {
  army: (scene) =>
    make(scene, 'machine-army', 200, 110, (p) => {
      sheet(p, 0, 0, 200, 110, 'paperShade', 21);
      p.rect(6, 22, 188, 1, 'ink');
      for (const [x, y, rx, ry] of [[45, 50, 32, 16], [142, 46, 36, 18], [105, 88, 40, 13]] as const) p.ellipse(x, y, rx, ry, 'olive').hatch(x - rx, y - ry, rx * 2, ry * 2, 'paperShade', 6).ring(x, y, rx, ry, 'wallDark');
      p.ellipse(45, 50, 32, 16, 'olive').ring(45, 50, 32, 16, 'wallDark');
      p.rect(1, 64, 64, 5, 'steel').rect(60, 69, 65, 5, 'steel').rect(120, 74, 79, 5, 'steel');
      for (let x = 4; x < 196; x += 13) p.rect(x, 34, 7, 2, 'red');
      const tank = (x: number, y: number) => {
        p.panel(x - 1, y + 8, 26, 5, 'ink', { bevel: false });
        p.panel(x, y, 24, 10, 'olive');
        p.panel(x + 6, y - 5, 11, 7, 'olive');
        p.rect(x + 16, y - 3, 12, 2, 'ink');
      };
      tank(30, 84); tank(100, 50); tank(150, 90);
      for (const [x, y] of [[80, 28], [168, 60], [26, 56]] as const) p.disc(x, y, 3, 'ink').disc(x, y, 2, 'red');
    }, [{ x: 8, y: 6, s: 'OPERATIONAL MAP' }]),

  police: (scene) =>
    make(scene, 'machine-police', 200, 110, (p) => {
      p.panel(8, 24, 184, 86, 'iron', { round: true });
      for (const cx of [54, 146]) {
        p.disc(cx, 58, 28, 'ink').disc(cx, 58, 27, 'charcoal');
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          p.disc(cx + Math.cos(a) * 16, 58 + Math.sin(a) * 16, 5, 'ink').disc(cx + Math.cos(a) * 16, 58 + Math.sin(a) * 16, 4, 'iron');
        }
        p.disc(cx, 58, 6, 'ink').disc(cx, 58, 5, 'paperShade');
      }
      p.rect(54, 86, 92, 2, 'deskDark');
      p.panel(74, 90, 52, 16, 'paperShade').line(100, 103, 109, 93, 'red');
      p.disc(20, 98, 3, 'ink').disc(20, 98, 2, 'red');
      p.ring(100, 28, 31, 26, 'ink', 3, true);
      p.panel(63, 18, 13, 22, 'charcoal', { round: true }).panel(124, 18, 13, 22, 'charcoal', { round: true });
      p.panel(144, 0, 56, 18, 'goldDark');
    }, [
      { x: 27, y: 93, s: 'REC', c: 'red' },
      { x: 172, y: 4, s: 'FILES', c: 'paper', align: 'center' },
    ]),

  treasury: (scene) =>
    make(scene, 'machine-treasury', 200, 110, (p) => {
      p.panel(8, 40, 130, 70, 'olive');
      p.hatch(10, 42, 126, 66, 'wallDark', 5);
      for (const cx of [40, 96]) p.disc(cx, 34, 23, 'ink').disc(cx, 34, 22, 'iron').disc(cx, 34, 18, 'charcoal').disc(cx, 34, 6, 'ink').disc(cx, 34, 5, 'paperShade');
      p.panel(133, 16, 6, 54, 'charcoal').disc(136, 13, 7, 'ink').disc(136, 13, 6, 'red').px(134, 11, 'rose');
      p.panel(24, 80, 96, 20, 'charcoal');
      const note = (x: number, y: number) => p.panel(x, y, 48, 24, 'paperShade').panel(x + 4, y + 4, 40, 16, 'olive', { outline: 'wallDark' }).disc(x + 24, y + 12, 5, 'paperShade');
      for (let i = 3; i >= 0; i--) note(146 + i * 2, 72 - i * 5);
      note(148, 10);
    }, [{ x: 72, y: 85, s: 'STATE MINT', c: 'paperShade', align: 'center' }]),

  propaganda: (scene) =>
    make(scene, 'machine-propaganda', 200, 110, (p) => {
      sheet(p, 46, 0, 108, 50, 'paper', 31);
      p.panel(26, 44, 148, 13, 'charcoal');
      p.disc(24, 50, 7, 'ink').disc(24, 50, 6, 'iron').disc(176, 50, 7, 'ink').disc(176, 50, 6, 'iron');
      p.panel(16, 54, 168, 56, 'iron', { round: true });
      for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) {
        const kx = 36 + c * 16 + (r % 2) * 6, ky = 66 + r * 11;
        p.disc(kx, ky, 4, 'ink').disc(kx, ky, 3, 'paperShade').px(kx - 1, ky - 1, 'paper');
      }
      p.panel(64, 98, 72, 7, 'paperShade');
    }, [
      { x: 100, y: 8, s: 'RECORD', role: 'heading', align: 'center' },
      { x: 100, y: 23, s: 'HARVEST!', role: 'heading', c: 'red', align: 'center' },
    ]),
};

// ---------------------------------------------------------------- the Great Leader only

export function mirror(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'mirror', 92, 112, (p) => {
    p.ellipse(46, 52, 45, 52, 'ink').ellipse(46, 52, 44, 51, 'gold').ring(46, 52, 39, 46, 'goldDark', 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      p.disc(46 + Math.cos(a) * 41, 52 + Math.sin(a) * 48, 2, 'paper');
    }
    p.ellipse(46, 52, 35, 42, 'steel').ellipse(46, 50, 30, 37, 'paperShade').hatch(16, 14, 60, 76, 'paper', 7);
    silhouette(p, 18, 20, 'stone', 'gold', 'velvet');
    p.panel(14, 94, 64, 17, 'goldDark');
  }, [{ x: 46, y: 97, s: 'BELOVED', c: 'paper', align: 'center' }]);
}

export function medalBoard(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'medals', 106, 100, (p) => {
    p.panel(0, 0, 106, 100, 'deskDark', { outline: 'gold' }).frame(2, 2, 102, 96, 'goldDark');
    p.hatch(4, 4, 98, 92, 'ink', 4);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      const x = 17 + c * 18, y = 9 + r * 22;
      p.rect(x - 2, y, 5, 7, 'red').px(x, y, 'velvet').disc(x, y + 11, 5, 'goldDark').disc(x, y + 11, 4, 'gold').px(x - 1, y + 9, 'paper');
    }
  }, [{ x: 53, y: 82, s: '40 MEDALS', c: 'gold', align: 'center' }]);
}

export function decreeBook(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'decree-book', 220, 112, (p) => {
    p.panel(0, 0, 220, 112, 'velvet', { outline: 'gold' }).frame(1, 1, 218, 110, 'goldDark');
    sheet(p, 6, 5, 103, 102, 'paper', 41);
    sheet(p, 111, 5, 103, 102, 'paper', 43);
    p.rect(108, 4, 4, 104, 'goldDark').rect(109, 4, 1, 104, 'gold');
    p.rect(118, 86, 86, 1, 'ink');
    p.line(128, 100, 202, 70, 'ink', 4).line(129, 100, 201, 71, 'gold', 2).px(130, 99, 'paper');
  }, [
    { x: 57, y: 11, s: 'DECREE 1', role: 'heading', align: 'center' },
    { x: 13, y: 30, s: 'TUESDAY IS\nRENAMED IN\nHONOUR OF\nTHE GREAT\nLEADER.' },
    { x: 118, y: 70, s: 'SIGNED:' },
  ]);
}

export function capitalSeal(scene: Phaser.Scene, capital: number): Phaser.GameObjects.Container {
  return make(scene, 'capital-seal', 56, 52, (p) => {
    p.disc(28, 26, 25, 'ink').disc(28, 26, 24, 'red').ring(28, 26, 19, 19, 'velvet', 2);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      p.px(Math.round(28 + Math.cos(a) * 22), Math.round(26 + Math.sin(a) * 22), 'velvet');
    }
    p.px(16, 12, 'rose').px(17, 11, 'rose');
  }, [{ x: 28, y: 20, s: String(capital), c: 'paper', align: 'center' }]);
}
