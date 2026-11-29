import type { Colour } from './palette';

/**
 * The game's icon (browser tab, home screen, search results), 32×32 pixels in palette
 * colours. It only needs `rect`, so the same drawing runs in the game (Painter) and in
 * scripts/icons.ts, which writes the PNG files into public/.
 */
export interface Pen {
  rect(x: number, y: number, w: number, h: number, c: Colour): unknown;
}

export const ICON_SIZE = 32;

/** The red rubber stamp from the lobby, over its own red ink mark. */
function stamp(p: Pen): void {
  // Ink mark on the paper below.
  p.rect(3, 26, 26, 5, 'ink');
  p.rect(4, 27, 24, 3, 'red');
  // Knob.
  p.rect(10, 1, 12, 8, 'ink');
  p.rect(11, 2, 10, 6, 'velvet');
  p.rect(12, 2, 7, 2, 'red');
  // Stem.
  p.rect(13, 9, 6, 8, 'ink');
  p.rect(14, 9, 4, 8, 'velvet');
  p.rect(14, 9, 1, 8, 'red');
  // Base and rubber.
  p.rect(5, 16, 22, 6, 'ink');
  p.rect(6, 17, 20, 4, 'iron');
  p.rect(6, 17, 20, 1, 'stone');
  p.rect(6, 21, 20, 3, 'ink');
  p.rect(7, 22, 18, 1, 'charcoal');
}

/** Paints the icon at 1× (32×32). Chosen on a test screen on 29 Nov: the rubber stamp. */
export const drawIcon = stamp;
