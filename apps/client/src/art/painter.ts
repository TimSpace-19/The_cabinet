import Phaser from 'phaser';
import { PALETTE, RAMP, type Colour } from './palette';

/**
 * Draws pixel art into a canvas texture with whole-pixel coordinates only.
 * Every sprite in the game is made through this, so swapping one for a hand-drawn PNG
 * later only means loading an image under the same texture key.
 */
export class Painter {
  constructor(private readonly ctx: CanvasRenderingContext2D) {
    ctx.imageSmoothingEnabled = false;
  }

  rect(x: number, y: number, w: number, h: number, c: Colour): this {
    this.ctx.fillStyle = PALETTE[c];
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    return this;
  }

  px(x: number, y: number, c: Colour): this {
    return this.rect(x, y, 1, 1, c);
  }

  /** Makes pixels transparent again (e.g. to round off corners). */
  clear(x: number, y: number, w: number, h: number): this {
    this.ctx.clearRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    return this;
  }

  /**
   * The basic building block of every object: a filled box with a 1-pixel ink outline and
   * bevelled inner edges, light on the top and left (facing the lamp), dark on the bottom
   * and right. `round` cuts the four outer corner pixels.
   */
  panel(x: number, y: number, w: number, h: number, fill: Colour, o: { outline?: Colour | null; bevel?: boolean; round?: boolean } = {}): this {
    const { light, dark } = RAMP[fill];
    this.rect(x, y, w, h, fill);
    if (o.bevel !== false && w > 3 && h > 3) {
      this.rect(x + 1, y + h - 2, w - 2, 1, dark).rect(x + w - 2, y + 1, 1, h - 2, dark);
      this.rect(x + 1, y + 1, w - 2, 1, light).rect(x + 1, y + 1, 1, h - 3, light);
    }
    if (o.outline !== null) this.frame(x, y, w, h, o.outline ?? 'ink');
    if (o.round) this.clear(x, y, 1, 1).clear(x + w - 1, y, 1, 1).clear(x, y + h - 1, 1, 1).clear(x + w - 1, y + h - 1, 1, 1);
    return this;
  }

  /** Sparse specks (paper fibres, dust, wood pores) from a fixed seed, so they never flicker. */
  grain(x: number, y: number, w: number, h: number, c: Colour, density = 0.04, seed = 7): this {
    let s = seed;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    const n = Math.round(w * h * density);
    for (let i = 0; i < n; i++) this.px(x + Math.floor(rnd() * w), y + Math.floor(rnd() * h), c);
    return this;
  }

  /** Diagonal hatching every `step` pixels, like the security pattern on official forms. */
  hatch(x: number, y: number, w: number, h: number, c: Colour, step = 4): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i + j) % step === 0) this.px(x + i, y + j, c);
    return this;
  }

  /** Rectangle outline, 1 pixel thick. */
  frame(x: number, y: number, w: number, h: number, c: Colour): this {
    return this.rect(x, y, w, 1, c).rect(x, y + h - 1, w, 1, c).rect(x, y, 1, h, c).rect(x + w - 1, y, 1, h, c);
  }

  /**
   * Hard pixel shadow that follows the shape already drawn: every visible pixel casts a
   * dithered shadow `d` pixels down and right, onto empty space only.
   */
  dropShadow(d: number, c: Colour): this {
    const { width, height } = this.ctx.canvas;
    const alpha = this.ctx.getImageData(0, 0, width, height).data;
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && alpha[(y * width + x) * 4 + 3] > 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if ((x + y) % 2 === 0 && !solid(x, y) && solid(x - d, y - d)) this.px(x, y, c);
      }
    }
    return this;
  }

  /** Checkerboard fill: half the pixels, for hard pixel-art shadows and textures. */
  dither(x: number, y: number, w: number, h: number, c: Colour): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i + j) % 2 === 0) this.px(x + i, y + j, c);
    return this;
  }

  /** Filled ellipse. */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: Colour): this {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      const t = 1 - ((y - cy) / ry) ** 2;
      if (t < 0) continue;
      const half = Math.round(rx * Math.sqrt(t));
      this.rect(Math.round(cx) - half, y, half * 2 + 1, 1, c);
    }
    return this;
  }

  disc(cx: number, cy: number, r: number, c: Colour): this {
    return this.ellipse(cx, cy, r, r, c);
  }

  /** Ellipse outline `thick` pixels wide; `onlyTop` keeps the upper half (headphone band). */
  ring(cx: number, cy: number, rx: number, ry: number, c: Colour, thick = 1, onlyTop = false): this {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      if (onlyTop && y > cy) break;
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const outer = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
        const inner = ((x - cx) / (rx - thick)) ** 2 + ((y - cy) / (ry - thick)) ** 2 <= 1;
        if (outer && !inner) this.px(x, y, c);
      }
    }
    return this;
  }

  /** Straight line (Bresenham), `thick` pixels wide. */
  line(x0: number, y0: number, x1: number, y1: number, c: Colour, thick = 1): this {
    let x = Math.round(x0), y = Math.round(y0);
    const ex = Math.round(x1), ey = Math.round(y1);
    const dx = Math.abs(ex - x), dy = -Math.abs(ey - y);
    const sx = x < ex ? 1 : -1, sy = y < ey ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.rect(x, y, thick, thick, c);
      if (x === ex && y === ey) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
    return this;
  }

  /**
   * Checkerboard dither inside an ellipse: the pixel-art way to draw soft light or shadow
   * without gradients. Inside `core` (0..1 of the radius) every fourth pixel is set;
   * outside it thins to every eighth pixel towards the edge.
   */
  ditherEllipse(cx: number, cy: number, rx: number, ry: number, c: Colour, core = 0.5): this {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d > 1) continue;
        const keep = d < core ? x % 2 === 0 && y % 2 === 0 : x % 4 === (y % 4 === 0 ? 0 : 2) && y % 2 === 0;
        if (keep) this.px(x, y, c);
      }
    }
    return this;
  }

  /** Darkens the edges of the view with a dither that gets denser towards the corners. */
  vignette(w: number, h: number, c: Colour): this {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2));
        if (d < 1.0) continue;
        const on =
          d > 1.3 ? (x + y) % 2 === 0 || y % 2 === 0 : d > 1.15 ? (x + y) % 2 === 0 : x % 2 === 0 && y % 2 === 0;
        if (on) this.px(x, y, c);
      }
    }
    return this;
  }
}

/** Creates (or replaces) a texture of the given size and paints it. */
export function paintTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: (p: Painter) => void): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) throw new Error(`Could not create texture ${key}`);
  draw(new Painter(tex.getContext()));
  tex.refresh();
}

/**
 * Builds a sprite from rows of characters: each character is one pixel, looked up in `key`;
 * '.' (or any character not in `key`) is transparent. Good for small, detailed sprites.
 */
export function spriteFromRows(scene: Phaser.Scene, name: string, rows: readonly string[], key: Record<string, Colour>): void {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  paintTexture(scene, name, w, h, (p) => {
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        const c = key[ch];
        if (c) p.px(x, y, c);
      });
    });
  });
}
