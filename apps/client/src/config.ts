/** The game is drawn at this size and scaled up with sharp pixels. */
export const VIEW_W = 640;
export const VIEW_H = 360;

/** Real milliseconds per game week. */
export const WEEK_MS = 5000;

/** Fonts (bundled with @fontsource, so the game works offline). */
export const FONT = {
  /** Headings, labels and buttons. */
  pixel: '"Pixelify Sans", monospace',
  /** Numbers, clocks, the HUD. */
  terminal: '"VT323", monospace',
  /** Documents and reports. */
  typewriter: '"Courier Prime", monospace',
} as const;
