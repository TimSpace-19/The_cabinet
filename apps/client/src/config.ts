/** The game is drawn at this size and scaled up with sharp pixels. */
export const VIEW_W = 640;
export const VIEW_H = 360;

/** Real milliseconds per game week. */
export const WEEK_MS = 5000;

/**
 * The chosen text styles (picked on the font test screen, ?fonts). One pixel font, Jersey 10,
 * at 20 px: body and labels with 1 extra pixel between letters, headings and stamp marks
 * with 3. Use these with `pixelText` (src/ui/pixelText.ts) so text stays sharp.
 */
export const TEXT = {
  body: { family: 'Jersey 10', size: 20, letterSpacing: 1 },
  label: { family: 'Jersey 10', size: 20, letterSpacing: 1 },
  heading: { family: 'Jersey 10', size: 20, letterSpacing: 3 },
} as const;

/**
 * Measured metrics of the TEXT font, used to place text by its letters rather than by the
 * font's invisible box: capitals start INK_TOP pixels below the text image's top and are
 * CAP pixels tall; stacked lines sit LINE pixels apart.
 */
export const TEXT_INK_TOP = 5;
export const TEXT_CAP = 11;
export const TEXT_LINE = 14;
