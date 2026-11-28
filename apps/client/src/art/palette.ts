/**
 * The one palette every sprite uses. Keeping to these 16 colours is what makes code-drawn
 * and later hand-drawn art look like the same game.
 */
export const PALETTE = {
  ink: '#1c1b19',
  charcoal: '#2a2a28',
  iron: '#3a3a36',
  wallDark: '#26302b',
  wall: '#2f3a34',
  deskDark: '#3a2e26',
  desk: '#5a4636',
  paper: '#d9cfb4',
  paperShade: '#c4b998',
  lamp: '#e8d9a0',
  red: '#a3312a',
  velvet: '#6e1a1a',
  gold: '#d4a437',
  goldDark: '#8a6514',
  olive: '#6b6b3a',
  steel: '#4c5c63',
} as const;

export type Colour = keyof typeof PALETTE;

/** Palette colour as a Phaser number (0xRRGGBB). */
export function hex(c: Colour): number {
  return parseInt(PALETTE[c].slice(1), 16);
}

/** Palette colour as a CSS string, for Phaser text. */
export function css(c: Colour): string {
  return PALETTE[c];
}
