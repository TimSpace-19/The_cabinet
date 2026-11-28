import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/vt323/400.css';
import '@fontsource/courier-prime/400.css';
import '@fontsource/courier-prime/700.css';
import '@fontsource/silkscreen/400.css';
import '@fontsource/silkscreen/700.css';
import '@fontsource/tiny5/400.css';
import '@fontsource/micro-5/400.css';
import '@fontsource/jersey-10/400.css';

/** Every pixel font family the game may use (all OFL-licensed, bundled through Fontsource). */
export const FAMILIES = ['Pixelify Sans', 'VT323', 'Silkscreen', 'Tiny5', 'Micro 5', 'Jersey 10', 'Courier Prime'] as const;

/**
 * Text is drawn onto canvases, so the fonts must be loaded before any scene creates text,
 * or it falls back to a system font.
 */
export async function loadFonts(): Promise<void> {
  const faces = FAMILIES.flatMap((f) => [`16px "${f}"`, `bold 16px "${f}"`]);
  await Promise.all(faces.map((f) => document.fonts.load(f)));
}
