import Phaser from 'phaser';
import { FONT } from '../config';
import { paintTexture, type Painter } from './painter';
import { css, type Colour } from './palette';

/**
 * Every object on the desk, drawn as pixel art. Each object is one texture (its key is the
 * object's name, so a hand-drawn PNG can replace it later) plus a few text labels.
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

interface Label {
  x: number;
  y: number;
  s: string;
  font?: keyof typeof FONT;
  size?: number;
  c?: Colour;
  bold?: boolean;
  /** 0 = left-aligned at x, 0.5 = centred on x. */
  ox?: number;
}

const SHADOW = 3;

/** Paints one object (with its hard dithered shadow) and returns it as a container. */
function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (p: Painter) => void, labels: Label[] = []): Phaser.GameObjects.Container {
  paintTexture(scene, key, w + SHADOW, h + SHADOW, (p) => {
    draw(p);
    p.dropShadow(SHADOW, 'ink');
  });
  const c = scene.add.container(0, 0, [scene.add.image(0, 0, key).setOrigin(0)]);
  for (const l of labels) c.add(text(scene, l));
  c.setSize(w, h);
  return c;
}

export function text(scene: Phaser.Scene, l: Label): Phaser.GameObjects.Text {
  return scene.add
    .text(l.x, l.y, l.s, {
      fontFamily: FONT[l.font ?? 'terminal'],
      fontSize: `${l.size ?? 16}px`,
      color: css(l.c ?? 'ink'),
      fontStyle: l.bold ? 'bold' : 'normal',
      lineSpacing: -4,
    })
    .setOrigin(l.ox ?? 0, 0);
}

/** A dark figure with a peaked cap and medals: the Great Leader, faceless. */
function silhouette(p: Painter, x: number, y: number, c: Colour, trim: Colour, sash: Colour): void {
  p.rect(x + 15, y, 26, 11, c).rect(x + 11, y + 9, 34, 5, c).rect(x + 25, y + 3, 6, 5, trim);
  p.ellipse(x + 28, y + 25, 12, 14, c).rect(x + 23, y + 35, 10, 6, c);
  p.rect(x + 6, y + 39, 44, 4, c).rect(x + 2, y + 42, 52, 28, c);
  for (const [mx, my] of [[12, 47], [18, 47], [12, 53], [18, 53], [42, 47]] as const) p.rect(x + mx, y + my, 4, 4, trim);
  p.rect(x + 33, y + 42, 4, 28, sash);
}

// ---------------------------------------------------------------- wall

export function poster(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'poster', 95, 102, (p) => {
    p.rect(0, 0, 95, 102, 'paper');
    for (let x = 0; x < 95; x++) p.rect(x, Math.round(74 - x * 0.42), 1, 16, 'red');
    p.frame(0, 0, 95, 102, 'ink');
  }, [
    { x: 6, y: 3, s: 'WORK.', font: 'pixel', bold: true },
    { x: 6, y: 19, s: 'OBEY.', font: 'pixel', bold: true },
    { x: 6, y: 35, s: 'APPLAUD.', font: 'pixel', bold: true },
    { x: 6, y: 88, s: 'BY ORDER', size: 12 },
  ]);
}

export function portrait(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'portrait', 90, 106, (p) => {
    p.rect(0, 0, 90, 106, 'gold').frame(0, 0, 90, 106, 'ink').frame(4, 4, 82, 98, 'goldDark');
    p.rect(9, 9, 72, 74, 'velvet');
    silhouette(p, 17, 13, 'ink', 'gold', 'red');
    p.rect(20, 87, 50, 14, 'goldDark').frame(20, 87, 50, 14, 'ink');
  }, [{ x: 45, y: 85, s: '146%', c: 'lamp', ox: 0.5 }]);
}

export function wallChart(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  const fg: Colour = leader ? 'gold' : 'ink';
  return make(scene, 'wall-chart', 90, 89, (p) => {
    p.rect(0, 0, 90, 89, leader ? 'deskDark' : 'paper').frame(0, 0, 90, 89, fg);
    if (leader) p.frame(1, 1, 88, 87, 'goldDark');
    p.rect(8, 72, 74, 1, fg);
    [10, 16, 24, 34, 46].forEach((h, i) => p.rect(11 + i * 14, 72 - h, 10, h, i === 4 ? (leader ? 'gold' : 'red') : leader ? 'goldDark' : 'paperShade'));
    const arrow: Colour = leader ? 'lamp' : 'red';
    p.line(14, 60, 78, 22, arrow, 2).line(70, 21, 79, 21, arrow, 2).line(78, 21, 78, 29, arrow, 2);
  }, [
    { x: 45, y: 1, s: 'THE NATION', size: 14, c: fg, ox: 0.5 },
    { x: 45, y: 73, s: 'ALL UP', size: 14, c: fg, ox: 0.5 },
  ]);
}

export function windowView(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  const ox = leader ? 15 : 0;
  return make(scene, 'window', 95 + ox * 2, 98, (p) => {
    p.rect(ox, 0, 95, 98, 'ink').rect(ox + 5, 5, 85, 88, 'steel');
    p.disc(ox + 64, 22, 7, 'lamp');
    for (const [sx, sy] of [[ox + 16, 14], [ox + 38, 30], [ox + 80, 46], [ox + 12, 60]] as const) p.px(sx, sy, 'lamp');
    for (const bx of [24, 46, 68]) p.rect(ox + bx, 5, 3, 88, 'ink');
    if (leader) {
      for (const cx of [0, 103]) p.rect(cx, 0, 22, 98, 'velvet').frame(cx, 0, 22, 98, 'ink').rect(cx, 56, 22, 4, 'gold');
    }
  });
}

// ---------------------------------------------------------------- desk, shared

export function reportStack(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  return make(scene, 'report-stack', 122, 136, (p) => {
    for (let i = 4; i >= 1; i--) p.rect(i * 3, i * 3, 110, 124, i % 2 ? 'paperShade' : 'paper').frame(i * 3, i * 3, 110, 124, 'ink');
    p.rect(0, 0, 110, 124, 'paper').frame(0, 0, 110, 124, 'ink');
    for (let i = 0; i < 7; i++) p.rect(8, 38 + i * 9, i === 6 ? 55 : 93, 2, 'paperShade');
    p.frame(56, 100, 46, 16, 'red').frame(57, 101, 44, 14, 'red');
  }, [
    { x: 8, y: 3, s: 'REPORT 4471' },
    { x: 8, y: 18, s: leader ? 'TO: THE LEADER' : 'TO: THE MINISTER', size: 12 },
    { x: 79, y: 100, s: 'URGENT', size: 14, c: 'red', ox: 0.5 },
  ]);
}

export function stampAndPad(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  const handle: Colour = leader ? 'gold' : 'velvet';
  return make(scene, 'stamp', 105, 72, (p) => {
    p.rect(0, 36, 60, 34, 'ink').rect(5, 41, 50, 24, 'red');
    p.rect(66, 34, 34, 16, 'deskDark').frame(66, 34, 34, 16, 'ink');
    p.rect(76, 12, 14, 24, handle).frame(76, 12, 14, 24, 'ink');
    p.ellipse(83, 8, 11, 7, handle).ring(83, 8, 11, 7, 'ink');
  });
}

export function telephone(scene: Phaser.Scene, leader: boolean): Phaser.GameObjects.Container {
  const body: Colour = leader ? 'gold' : 'charcoal';
  const part: Colour = leader ? 'goldDark' : 'iron';
  return make(scene, leader ? 'telephone-gold' : 'telephone', 112, 82, (p) => {
    p.rect(0, 30, 112, 52, body).frame(0, 30, 112, 52, 'ink');
    p.rect(22, 12, 68, 14, part).frame(22, 12, 68, 14, 'ink');
    p.rect(2, 5, 27, 27, part).frame(2, 5, 27, 27, 'ink');
    p.rect(83, 5, 27, 27, part).frame(83, 5, 27, 27, 'ink');
    p.disc(56, 56, 20, part).ring(56, 56, 20, 20, 'ink');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      p.disc(56 + Math.cos(a) * 13, 56 + Math.sin(a) * 13, 2, leader ? 'lamp' : 'paperShade');
    }
    p.disc(56, 56, 4, 'red').disc(96, 46, 3, 'red');
  });
}

export function nameplate(scene: Phaser.Scene, leader: boolean, small: string, big: string): Phaser.GameObjects.Container {
  return make(scene, 'nameplate', 150, 30, (p) => {
    p.rect(0, 0, 150, 30, leader ? 'gold' : 'goldDark').frame(0, 0, 150, 30, 'ink');
    p.frame(2, 2, 146, 26, leader ? 'goldDark' : 'gold');
  }, [
    { x: 75, y: 2, s: small, size: 12, c: leader ? 'ink' : 'lamp', ox: 0.5 },
    { x: 75, y: 12, s: big, c: leader ? 'ink' : 'lamp', ox: 0.5 },
  ]);
}

export function ledger(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'ledger', 64, 18, (p) => {
    p.rect(0, 0, 64, 18, 'velvet').frame(0, 0, 64, 18, 'ink').rect(56, 0, 3, 18, 'red');
  }, [{ x: 30, y: 1, s: 'LEDGER', c: 'paper', ox: 0.5 }]);
}

export function drawer(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const c = make(scene, 'drawer', 124, 13, (p) => {
    p.rect(0, 0, 124, 13, 'deskDark').frame(0, 0, 124, 13, 'ink').rect(47, 5, 30, 3, 'goldDark');
  });
  return c;
}

/** A small round counter, e.g. waiting reports or missed calls. */
export function badge(scene: Phaser.Scene, n: number): Phaser.GameObjects.Container {
  if (!scene.textures.exists('badge')) paintTexture(scene, 'badge', 19, 19, (p) => p.disc(9, 9, 9, 'ink').disc(9, 9, 8, 'red'));
  const c = scene.add.container(0, 0, [scene.add.image(0, 0, 'badge').setOrigin(0)]);
  c.add(text(scene, { x: 10, y: 1, s: String(n), c: 'paper', ox: 0.5 }));
  return c;
}

// ---------------------------------------------------------------- ministry machines (200 × 107)

export function machine(scene: Phaser.Scene, post: Post): Phaser.GameObjects.Container {
  return MACHINES[post](scene);
}

const MACHINES: Record<Post, (scene: Phaser.Scene) => Phaser.GameObjects.Container> = {
  army: (scene) =>
    make(scene, 'machine-army', 200, 107, (p) => {
      p.rect(0, 0, 200, 107, 'paperShade').frame(0, 0, 200, 107, 'ink');
      p.ellipse(45, 42, 32, 18, 'olive').ellipse(142, 40, 36, 20, 'olive').ellipse(105, 82, 40, 14, 'olive');
      p.rect(1, 58, 64, 5, 'steel').rect(60, 63, 65, 5, 'steel').rect(120, 68, 79, 5, 'steel');
      for (let x = 4; x < 196; x += 13) p.rect(x, 30, 7, 2, 'red');
      const tank = (x: number, y: number) => {
        p.rect(x - 1, y + 8, 25, 4, 'ink');
        p.rect(x, y, 23, 9, 'olive').frame(x, y, 23, 9, 'ink');
        p.rect(x + 6, y - 5, 10, 6, 'olive').frame(x + 6, y - 5, 10, 6, 'ink');
        p.rect(x + 15, y - 3, 12, 2, 'ink');
      };
      tank(30, 76); tank(100, 44); tank(152, 84);
      for (const [x, y] of [[80, 20], [168, 56], [28, 48]] as const) p.disc(x, y, 3, 'ink').disc(x, y, 2, 'red');
    }, [{ x: 6, y: 1, s: 'OPERATIONAL MAP', size: 14 }]),

  police: (scene) =>
    make(scene, 'machine-police', 200, 107, (p) => {
      p.rect(8, 22, 184, 85, 'iron').frame(8, 22, 184, 85, 'ink');
      for (const cx of [54, 146]) {
        p.disc(cx, 56, 27, 'charcoal').ring(cx, 56, 27, 27, 'ink');
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          p.disc(cx + Math.cos(a) * 16, 56 + Math.sin(a) * 16, 4, 'iron');
        }
        p.disc(cx, 56, 6, 'paperShade');
      }
      p.rect(54, 83, 92, 2, 'deskDark');
      p.rect(75, 88, 50, 13, 'lamp').frame(75, 88, 50, 13, 'ink').line(100, 99, 108, 90, 'red');
      p.disc(20, 97, 3, 'red');
      p.ring(100, 26, 30, 24, 'ink', 3, true);
      p.rect(64, 18, 12, 20, 'ink').rect(124, 18, 12, 20, 'ink');
      p.rect(150, 0, 48, 16, 'goldDark').frame(150, 0, 48, 16, 'ink');
    }, [
      { x: 26, y: 90, s: 'REC', size: 14, c: 'red' },
      { x: 174, y: 0, s: 'FILES', size: 14, ox: 0.5 },
    ]),

  treasury: (scene) =>
    make(scene, 'machine-treasury', 200, 107, (p) => {
      p.rect(8, 38, 130, 69, 'olive').frame(8, 38, 130, 69, 'ink');
      for (const cx of [40, 96]) p.disc(cx, 32, 22, 'iron').ring(cx, 32, 22, 22, 'ink').disc(cx, 32, 6, 'paperShade');
      p.rect(134, 16, 5, 52, 'ink').disc(136, 13, 6, 'red').ring(136, 13, 6, 6, 'ink');
      p.rect(28, 80, 88, 16, 'charcoal').frame(28, 80, 88, 16, 'ink');
      const note = (x: number, y: number) => p.rect(x, y, 48, 24, 'paperShade').frame(x, y, 48, 24, 'ink').rect(x + 4, y + 4, 40, 16, 'olive').disc(x + 24, y + 12, 5, 'paperShade');
      for (let i = 3; i >= 0; i--) note(148 + i * 2, 68 - i * 5);
      note(150, 10);
    }, [{ x: 72, y: 80, s: 'STATE MINT', size: 14, c: 'paperShade', ox: 0.5 }]),

  propaganda: (scene) =>
    make(scene, 'machine-propaganda', 200, 107, (p) => {
      p.rect(56, 0, 88, 48, 'paper').frame(56, 0, 88, 48, 'ink');
      p.rect(28, 42, 144, 12, 'charcoal').frame(28, 42, 144, 12, 'ink');
      p.disc(26, 48, 6, 'iron').ring(26, 48, 6, 6, 'ink').disc(174, 48, 6, 'iron').ring(174, 48, 6, 6, 'ink');
      p.rect(18, 52, 164, 55, 'iron').frame(18, 52, 164, 55, 'ink');
      for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) p.disc(36 + c * 16 + (r % 2) * 6, 63 + r * 11, 4, 'ink').disc(36 + c * 16 + (r % 2) * 6, 63 + r * 11, 3, 'paperShade');
      p.rect(65, 96, 70, 6, 'paperShade').frame(65, 96, 70, 6, 'ink');
    }, [
      { x: 100, y: 4, s: 'RECORD', font: 'pixel', bold: true, ox: 0.5 },
      { x: 100, y: 20, s: 'HARVEST!', font: 'pixel', bold: true, ox: 0.5 },
    ]),
};

// ---------------------------------------------------------------- the Great Leader only

export function mirror(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'mirror', 90, 108, (p) => {
    p.ellipse(45, 52, 44, 52, 'gold').ring(45, 52, 44, 52, 'ink').ring(45, 52, 39, 47, 'goldDark', 2);
    p.ellipse(45, 52, 35, 43, 'steel').ellipse(45, 50, 30, 38, 'paperShade');
    silhouette(p, 17, 20, 'steel', 'gold', 'velvet');
    p.rect(14, 93, 62, 14, 'goldDark').frame(14, 93, 62, 14, 'ink');
  }, [{ x: 45, y: 93, s: 'MOST BELOVED', size: 12, c: 'lamp', ox: 0.5 }]);
}

export function medalBoard(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'medals', 105, 98, (p) => {
    p.rect(0, 0, 105, 98, 'deskDark').frame(0, 0, 105, 98, 'gold').frame(1, 1, 103, 96, 'gold').frame(3, 3, 99, 92, 'goldDark');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      const x = 16 + c * 18, y = 12 + r * 22;
      p.rect(x - 2, y, 5, 7, 'red').disc(x, y + 11, 5, 'goldDark').disc(x, y + 11, 4, 'gold');
    }
  }, [{ x: 52, y: 78, s: '40 MEDALS', size: 14, c: 'gold', ox: 0.5 }]);
}

export function decreeBook(scene: Phaser.Scene): Phaser.GameObjects.Container {
  return make(scene, 'decree-book', 200, 103, (p) => {
    p.rect(0, 0, 200, 103, 'velvet').frame(0, 0, 200, 103, 'gold').frame(1, 1, 198, 101, 'gold');
    p.rect(6, 5, 92, 93, 'paper').frame(6, 5, 92, 93, 'goldDark');
    p.rect(102, 5, 92, 93, 'paper').frame(102, 5, 92, 93, 'goldDark');
    p.rect(98, 4, 4, 95, 'goldDark');
    p.rect(108, 74, 78, 1, 'ink');
    p.line(118, 90, 184, 62, 'ink', 4).line(119, 90, 183, 63, 'gold', 2);
  }, [
    { x: 12, y: 7, s: 'DECREE NO. 1' },
    { x: 12, y: 27, s: 'TUESDAY IS\nRENAMED IN\nHONOUR OF THE\nGREAT LEADER.', size: 14 },
    { x: 108, y: 56, s: 'SIGNED:', size: 14 },
  ]);
}

export function capitalSeal(scene: Phaser.Scene, capital: number): Phaser.GameObjects.Container {
  return make(scene, 'capital-seal', 56, 50, (p) => {
    p.disc(28, 25, 24, 'ink').disc(28, 25, 23, 'red').ring(28, 25, 18, 18, 'velvet', 2);
  }, [{ x: 28, y: 13, s: String(capital), size: 24, c: 'lamp', ox: 0.5 }]);
}
