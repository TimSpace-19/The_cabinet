/**
 * The one palette every sprite uses: muted bureaucracy, with red and gold kept strong for
 * the regime. Keeping to these 22 colours is what makes code-drawn and later hand-drawn
 * art look like the same game.
 */
export const PALETTE = {
  // Bureaucracy: outlines, walls, machines
  ink: '#1a1719',
  charcoal: '#2b2729',
  iron: '#4a4448',
  stone: '#6d6668',
  wallDark: '#3b403c',
  wall: '#4c524c',
  // Wood and paper
  deskDark: '#3b3130',
  desk: '#5c4f48',
  paperShade: '#bfb3a0',
  paper: '#e0d6c2',
  // Document colours
  rose: '#b08a8e',
  plum: '#6e5a6b',
  steel: '#5f6f74',
  olive: '#6f6e4b',
  // Regime accents
  red: '#a33a32',
  velvet: '#5e2128',
  gold: '#c9a24a',
  goldDark: '#7d6230',
  // Skin colours for the Leader's portrait (chosen on a test screen, 29 Nov)
  skinLight: '#c9a68a',
  skinMid: '#a77b5e',
  skinBrown: '#7a543f',
  skinDark: '#4f3529',
} as const;

export type Colour = keyof typeof PALETTE;

/** Palette colour as a Phaser number (0xRRGGBB). */
export function hex(c: Colour): number {
  return parseInt(PALETTE[c].slice(1), 16);
}

/** Palette colour as a CSS string. */
export function css(c: Colour): string {
  return PALETTE[c];
}

/**
 * The lighter and darker neighbour of each colour, for bevelled edges: the light side
 * faces the lamp (top and left), the dark side is in shadow (bottom and right).
 */
export const RAMP: Record<Colour, { light: Colour; dark: Colour }> = {
  ink: { light: 'charcoal', dark: 'ink' },
  charcoal: { light: 'iron', dark: 'ink' },
  iron: { light: 'stone', dark: 'charcoal' },
  stone: { light: 'paperShade', dark: 'iron' },
  wallDark: { light: 'wall', dark: 'charcoal' },
  wall: { light: 'stone', dark: 'wallDark' },
  deskDark: { light: 'desk', dark: 'ink' },
  desk: { light: 'stone', dark: 'deskDark' },
  paperShade: { light: 'paper', dark: 'stone' },
  paper: { light: 'paper', dark: 'paperShade' },
  rose: { light: 'paper', dark: 'plum' },
  plum: { light: 'rose', dark: 'charcoal' },
  steel: { light: 'stone', dark: 'iron' },
  olive: { light: 'paperShade', dark: 'wallDark' },
  red: { light: 'rose', dark: 'velvet' },
  velvet: { light: 'red', dark: 'ink' },
  gold: { light: 'paper', dark: 'goldDark' },
  goldDark: { light: 'gold', dark: 'deskDark' },
  skinLight: { light: 'paperShade', dark: 'skinMid' },
  skinMid: { light: 'skinLight', dark: 'skinBrown' },
  skinBrown: { light: 'skinMid', dark: 'skinDark' },
  skinDark: { light: 'skinBrown', dark: 'ink' },
};
