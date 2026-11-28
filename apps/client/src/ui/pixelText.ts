import Phaser from 'phaser';
import { PALETTE, type Colour } from '../art/palette';

export interface PixelTextStyle {
  family: string;
  /** Font size in game pixels. Pixel fonts are sharp only at the size they were drawn for (or multiples). */
  size: number;
  colour: Colour;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  /** Extra pixels between lines. */
  lineGap?: number;
  /** Extra whole pixels between letters (0 = the font's own spacing). */
  letterSpacing?: number;
  /** Alpha (0-255) above which a pixel counts as ink. */
  threshold?: number;
}

let counter = 0;

/**
 * Sharp pixel text. The browser always smooths font edges; this draws the text on a canvas
 * and then snaps every pixel to fully inked or fully empty, in one palette colour. With a
 * pixel font at its design size the result is exactly the font's pixels, with no blur.
 */
export class PixelText extends Phaser.GameObjects.Image {
  private readonly key: string;
  private content = '';

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, private readonly style: PixelTextStyle) {
    const key = `pixel-text-${counter++}`;
    scene.textures.createCanvas(key, 1, 1);
    super(scene, x, y, key);
    this.key = key;
    this.setOrigin(0, 0);
    this.setText(text);
    this.once(Phaser.GameObjects.Events.DESTROY, () => scene.textures.remove(key));
  }

  setText(text: string): this {
    if (text === this.content && this.width > 1) return this;
    this.content = text;
    const { family, size, bold, align = 'left', lineGap = 0, letterSpacing = 0, threshold = 128 } = this.style;
    const font = `${bold ? 'bold ' : ''}${size}px "${family}"`;
    const spacing = `${Math.round(letterSpacing)}px`;

    const measure = document.createElement('canvas').getContext('2d')!;
    measure.font = font;
    measure.letterSpacing = spacing;
    const lines = text.split('\n');
    const metrics = measure.measureText('ÀgjpqyÉ|');
    const ascent = Math.ceil(metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent);
    const descent = Math.ceil(metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent);
    const lineH = ascent + descent + lineGap;
    const widths = lines.map((l) => Math.ceil(measure.measureText(l).width));
    const w = Math.max(1, ...widths);
    const h = Math.max(1, lineH * lines.length - lineGap);

    const tex = this.scene.textures.get(this.key) as Phaser.Textures.CanvasTexture;
    tex.setSize(w, h);
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, w, h);
    ctx.font = font;
    ctx.letterSpacing = spacing;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#000';
    lines.forEach((line, i) => {
      const x = align === 'center' ? Math.round((w - widths[i]) / 2) : align === 'right' ? w - widths[i] : 0;
      ctx.fillText(line, x, i * lineH + ascent);
    });

    const img = ctx.getImageData(0, 0, w, h);
    const [r, g, b] = rgb(PALETTE[this.style.colour]);
    for (let i = 0; i < img.data.length; i += 4) {
      const on = img.data[i + 3] >= threshold;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = on ? 255 : 0;
    }
    ctx.putImageData(img, 0, 0);
    tex.refresh();
    this.setSize(w, h);
    this.setTexture(this.key);
    return this;
  }
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Adds sharp pixel text to the scene. */
export function pixelText(scene: Phaser.Scene, x: number, y: number, text: string, style: PixelTextStyle): PixelText {
  return scene.add.existing(new PixelText(scene, x, y, text, style));
}
