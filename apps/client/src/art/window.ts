import Phaser from 'phaser';
import type { LeaderLook } from '@cabinet/shared';
import { paintTexture, type Painter } from './painter';
import type { Colour } from './palette';

/**
 * The office window: the sky over the capital (dawn, day, dusk, night), the weather of the
 * season and the square below, where the world shows itself: the current Leader's statue,
 * bread queues, parades and tanks. Each different view is painted once and kept.
 */

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';
export type Weather = 'clear' | 'rain' | 'snow';

export interface WindowState {
  phase: DayPhase;
  weather: Weather;
  /** 0 or 1: rain and snow alternate between two frames. */
  frame: number;
  queue: boolean;
  parade: boolean;
  tanks: boolean;
  statue: LeaderLook;
}

export const WINDOW_W = 96;
export const WINDOW_H = 100;
const SHADOW = 3;

/** Which part of the day it is, for a fraction (0-1) of the current day. */
export function dayPhase(fraction: number): DayPhase {
  const f = ((fraction % 1) + 1) % 1;
  if (f < 0.125) return 'dawn';
  if (f < 0.5) return 'day';
  if (f < 0.625) return 'dusk';
  return 'night';
}

const SKY: Record<DayPhase, { top: Colour; band: Colour; horizon: Colour; city: Colour; ground: Colour }> = {
  dawn: { top: 'plum', band: 'rose', horizon: 'paperShade', city: 'iron', ground: 'stone' },
  day: { top: 'steel', band: 'stone', horizon: 'paperShade', city: 'iron', ground: 'stone' },
  dusk: { top: 'velvet', band: 'red', horizon: 'gold', city: 'charcoal', ground: 'iron' },
  night: { top: 'iron', band: 'steel', horizon: 'steel', city: 'charcoal', ground: 'charcoal' },
};

function key(leader: boolean, s: WindowState): string {
  const l = s.statue;
  return `window-${leader ? 'L' : 'M'}-${s.phase}-${s.weather}-${s.weather === 'clear' ? 0 : s.frame}-${+s.queue}${+s.parade}${+s.tanks}-${l.cap}-${l.uniform}`;
}

/** Paints the window for a state (once) and returns its texture key. */
export function paintWindow(scene: Phaser.Scene, leader: boolean, s: WindowState): string {
  const k = key(leader, s);
  if (scene.textures.exists(k)) return k;
  const ox = leader ? 16 : 0;
  paintTexture(scene, k, WINDOW_W + ox * 2 + SHADOW, WINDOW_H + SHADOW, (p) => {
    p.panel(ox, 0, WINDOW_W, WINDOW_H, 'charcoal');
    drawScene(p, ox + 5, 5, s);
    // Window bars and the cross bar go over the view.
    for (const bx of [26, 48, 70]) p.rect(ox + bx, 5, 3, 90, 'ink').px(ox + bx, 5, 'iron');
    p.rect(ox + 5, 48, 86, 2, 'ink');
    if (leader) {
      for (const cx of [0, WINDOW_W + 8]) {
        p.panel(cx, 0, 24, WINDOW_H, 'velvet');
        for (let fx = cx + 6; fx < cx + 22; fx += 6) p.rect(fx, 2, 1, 96, 'ink');
        p.panel(cx - 1, 58, 26, 5, 'gold');
      }
    }
    p.dropShadow(SHADOW, 'ink');
  });
  return k;
}

/** The view through the glass: 86 × 90 pixels from (x, y). */
function drawScene(p: Painter, x: number, y: number, s: WindowState): void {
  const c = SKY[s.phase];
  const W = 86;
  // Sky in bands, dithered where they meet.
  p.rect(x, y, W, 24, c.top).rect(x, y + 24, W, 18, c.band).rect(x, y + 42, W, 18, c.horizon);
  p.dither(x, y + 20, W, 6, c.band).dither(x, y + 38, W, 6, c.horizon);
  if (s.phase === 'night') {
    p.dither(x, y, W, 24, 'charcoal');
    for (const [sx, sy] of [[11, 9], [33, 25], [77, 43], [7, 40], [49, 7], [62, 31]] as const) p.px(x + sx, y + sy, 'paper');
    p.disc(x + 61, y + 17, 7, 'paper').disc(x + 63, y + 15, 5, 'paperShade');
  } else if (s.phase === 'day' && s.weather === 'clear') {
    p.disc(x + 62, y + 15, 7, 'paper').ring(x + 62, y + 15, 9, 9, 'paperShade');
  } else if (s.phase === 'dawn') {
    p.disc(x + 14, y + 52, 8, 'gold').disc(x + 14, y + 52, 6, 'paper');
  } else if (s.phase === 'dusk') {
    p.disc(x + 70, y + 50, 8, 'gold').disc(x + 70, y + 50, 5, 'paperShade');
  }
  if (s.weather !== 'clear') p.dither(x, y, W, 40, s.phase === 'night' ? 'charcoal' : 'stone');

  // The skyline: blocks, a ministry tower, lit windows at night.
  p.rect(x, y + 56, W, 16, c.city);
  for (const [bx, bw, bh] of [[0, 14, 10], [16, 10, 18], [30, 18, 12], [52, 8, 24], [64, 20, 14]] as const) p.rect(x + bx, y + 56 - bh, bw, bh, c.city);
  p.rect(x + 55, y + 26, 2, 6, c.city);
  if (s.phase === 'night' || s.phase === 'dusk') {
    for (const [wx, wy] of [[3, 50], [19, 44], [22, 52], [35, 48], [54, 38], [57, 46], [68, 46], [76, 50]] as const) p.px(x + wx, y + wy, 'gold');
  }

  // The square.
  const gy = y + 72;
  p.rect(x, gy, W, 18, c.ground);
  p.hatch(x, gy + 2, W, 16, s.phase === 'night' ? 'ink' : 'iron', 5);
  if (s.weather === 'snow') p.dither(x, gy, W, 18, 'paper').rect(x, gy, W, 2, 'paper');

  statue(p, x + 39, gy - 14, s.statue, s.phase === 'night' ? 'iron' : 'stone');

  if (s.queue) {
    // The bread queue: a door and a line of people.
    p.rect(x + 2, gy - 6, 8, 8, 'deskDark').rect(x + 4, gy - 4, 4, 6, 'gold');
    for (let i = 0; i < 6; i++) person(p, x + 12 + i * 4, gy + 6, i % 3 === 0 ? 'plum' : 'ink');
  }
  if (s.parade) {
    for (let i = 0; i < 4; i++) {
      p.rect(x + 56 + i * 7, gy - 4, 1, 8, 'ink').rect(x + 57 + i * 7, gy - 4, 4, 3, 'red');
      person(p, x + 56 + i * 7, gy + 10, 'olive');
    }
  }
  if (s.tanks) {
    for (const tx of [6, 60]) {
      p.rect(x + tx, gy + 10, 14, 4, 'olive').rect(x + tx + 4, gy + 7, 6, 3, 'olive').rect(x + tx + 10, gy + 8, 6, 1, 'ink');
      p.rect(x + tx, gy + 14, 14, 1, 'ink');
    }
  }

  // Rain falls in diagonal streaks, snow in flakes; two frames make them move.
  if (s.weather === 'rain') {
    for (let i = 0; i < 26; i++) {
      const rx = (i * 37 + s.frame * 5) % W;
      const ry = (i * 23 + s.frame * 7) % 84;
      p.px(x + rx, y + ry, 'paperShade').px(x + rx - 1, y + ry + 1, 'paperShade').px(x + rx - 2, y + ry + 2, 'stone');
    }
  } else if (s.weather === 'snow') {
    for (let i = 0; i < 22; i++) {
      const sx = (i * 41 + s.frame * 3) % W;
      const sy = (i * 29 + s.frame * 4) % 84;
      p.px(x + sx, y + sy, 'paper');
    }
  }
}

/** A tiny figure on the square: 2 × 5 pixels. */
function person(p: Painter, x: number, y: number, c: Colour): void {
  p.px(x, y - 5, c).rect(x - 1, y - 4, 3, 4, c);
}

/** The Leader's statue on its plinth, about 10 × 20 pixels, with the cap the Leader chose. */
function statue(p: Painter, x: number, y: number, look: LeaderLook, c: Colour): void {
  p.rect(x - 2, y + 10, 12, 6, 'iron').rect(x - 3, y + 15, 14, 2, 'charcoal');
  p.disc(x + 4, y - 4, 2, c).rect(x + 1, y - 1, 7, 11, c).rect(x - 1, y, 2, 5, c).rect(x + 8, y - 6, 2, 8, c);
  if (look.cap === 'peaked') p.rect(x + 1, y - 7, 6, 2, c).rect(x, y - 5, 8, 1, 'ink');
  if (look.cap === 'crown') p.rect(x + 2, y - 8, 5, 2, 'gold').px(x + 2, y - 9, 'gold').px(x + 6, y - 9, 'gold');
  if (look.cap === 'beret') p.rect(x + 1, y - 7, 6, 2, c);
  if (look.cap === 'plume') p.rect(x, y - 7, 9, 2, c).px(x + 7, y - 9, 'red').px(x + 8, y - 10, 'red');
  if (look.face === 'beard') p.rect(x + 3, y - 2, 3, 2, c);
}
