import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/vt323/400.css';
import '@fontsource/courier-prime/400.css';
import '@fontsource/courier-prime/700.css';

/**
 * Phaser draws text onto a canvas once, so the fonts must be loaded before any scene
 * creates text, or it falls back to a system font.
 */
export async function loadFonts(): Promise<void> {
  const faces = [
    '16px "Pixelify Sans"',
    'bold 16px "Pixelify Sans"',
    '16px "VT323"',
    '16px "Courier Prime"',
    'bold 16px "Courier Prime"',
  ];
  await Promise.all(faces.map((f) => document.fonts.load(f)));
}
