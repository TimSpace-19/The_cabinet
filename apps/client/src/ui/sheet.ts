import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '../config';
import { label } from '../art/objects';
import { paintTexture } from '../art/painter';
import { hex, type Colour } from '../art/palette';
import { TEXT } from '../config';
import type { PixelText } from './pixelText';


let measurer: CanvasRenderingContext2D | undefined;

/** Width in pixels of one line of body text (Jersey 10, 20 px, +1 letter spacing). */
export function textWidth(s: string): number {
  if (!measurer) {
    measurer = document.createElement('canvas').getContext('2d')!;
    measurer.font = `${TEXT.body.size}px "${TEXT.body.family}"`;
    measurer.letterSpacing = `${TEXT.body.letterSpacing}px`;
  }
  return Math.ceil(measurer.measureText(s).width);
}

/** Splits text into lines that fit `width` pixels. */
export function wrap(text: string, width: number): string {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      if (line && textWidth(`${line} ${word}`) > width) {
        out.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    out.push(line);
  }
  return out.join('\n');
}

export interface TextOptions {
  c?: Colour;
  role?: keyof typeof TEXT;
  align?: 'left' | 'center' | 'right';
  /** Wrap to this many pixels. */
  wrap?: number;
}

export interface ButtonOptions {
  /** Second, smaller line under the title. */
  sub?: string;
  /** Shady actions are red. */
  shady?: boolean;
  /** Greyed out and not clickable. */
  disabled?: boolean;
  /** A selected tab or line stays dark. */
  selected?: boolean;
  align?: 'left' | 'center';
}

/**
 * A panel in style A: a large sheet of paper in the middle of the screen over a dimmed
 * desk. Click outside, the X or press Esc to close. `render` redraws its content, so a
 * panel shows the current game state after every change.
 */
export class Sheet {
  readonly root: Phaser.GameObjects.Container;
  readonly content: Phaser.GameObjects.Container;
  readonly x: number;
  readonly y: number;

  constructor(
    private readonly scene: Phaser.Scene,
    readonly w: number,
    readonly h: number,
    private readonly draw: (s: Sheet) => void,
    private readonly onClose: () => void,
    leader = false,
  ) {
    this.x = Math.round((VIEW_W - w) / 2);
    this.y = Math.round(22 + (VIEW_H - 22 - h) / 2);
    if (!scene.textures.exists('dim')) paintTexture(scene, 'dim', VIEW_W, VIEW_H, (p) => p.dither(0, 0, VIEW_W, VIEW_H, 'ink'));
    const key = `sheet-${w}x${h}-${leader ? 'gold' : 'plain'}`;
    if (!scene.textures.exists(key)) {
      paintTexture(scene, key, w + 3, h + 3, (p) => {
        p.panel(0, 0, w, h, 'paper', { outline: leader ? 'goldDark' : 'ink' }).grain(2, 2, w - 4, h - 4, 'paperShade', 0.03, 17);
        if (leader) p.frame(3, 3, w - 6, h - 6, 'gold');
        p.dropShadow(3, 'ink');
      });
    }
    const dim = scene.add.image(0, 0, 'dim').setOrigin(0).setInteractive();
    dim.on('pointerdown', () => this.close());
    const paper = scene.add.image(this.x, this.y, key).setOrigin(0).setInteractive();
    this.content = scene.add.container(this.x, this.y);
    this.root = scene.add.container(0, 0, [dim, paper, this.content]).setDepth(50);

    // The close button in the top right corner.
    const cx = this.x + w - 22, cy = this.y + 6;
    const close = scene.add.rectangle(cx, cy, 16, 16, hex('paper')).setOrigin(0).setStrokeStyle(1, hex('ink')).setInteractive({ useHandCursor: true });
    close.on('pointerover', () => close.setFillStyle(hex('paperShade')));
    close.on('pointerout', () => close.setFillStyle(hex('paper')));
    close.on('pointerdown', () => this.close());
    this.root.add([close, label(scene, { x: cx + 8, y: cy + 3, s: 'X', align: 'center' })]);

    this.render();
    this.root.y = 8;
    this.root.alpha = 0;
    scene.tweens.add({ targets: this.root, y: 0, alpha: 1, duration: 120, ease: 'Quad.out' });
  }

  private waitingForRelease = false;

  /**
   * Redraws the content. Never while the mouse button is down: replacing a button between
   * the press and the click would swallow the click, so the redraw waits for the release.
   */
  render(): void {
    if (!this.root.active) return;
    if (this.scene.input.activePointer.isDown) {
      if (!this.waitingForRelease) {
        this.waitingForRelease = true;
        this.scene.input.once(Phaser.Input.Events.POINTER_UP, () => {
          this.waitingForRelease = false;
          this.scene.time.delayedCall(0, () => this.render());
        });
      }
      return;
    }
    this.content.removeAll(true);
    this.draw(this);
  }

  close(): void {
    if (!this.root.active) return;
    this.root.destroy();
    this.onClose();
  }

  // ------------------------------------------------------------ drawing helpers (sheet coordinates)

  /** Text placed by the top of its capitals. */
  text(x: number, y: number, s: string, o: TextOptions = {}): PixelText {
    const t = label(this.scene, { x, y, s: o.wrap ? wrap(s, o.wrap) : s, c: o.c ?? 'ink', role: o.role, align: o.align });
    this.content.add(t);
    return t;
  }

  /** Height in pixels of `lines` lines of text. */
  static lines(n: number): number {
    return n * 14;
  }

  rule(y: number, x = 12, w = this.w - 24, c: Colour = 'ink'): void {
    this.content.add(this.scene.add.rectangle(x, y, w, 1, hex(c)).setOrigin(0));
  }

  box(x: number, y: number, w: number, h: number, c: Colour = 'paperShade', stroke?: Colour): Phaser.GameObjects.Rectangle {
    const r = this.scene.add.rectangle(x, y, w, h, hex(c)).setOrigin(0);
    if (stroke) r.setStrokeStyle(1, hex(stroke));
    this.content.add(r);
    return r;
  }

  /** A clickable box with a title and an optional second line. */
  button(x: number, y: number, w: number, h: number, title: string, onClick: () => void, o: ButtonOptions = {}): void {
    const ink: Colour = o.disabled ? 'stone' : o.selected ? 'paper' : o.shady ? 'red' : 'ink';
    const fill: Colour = o.selected ? 'charcoal' : 'paper';
    const r = this.scene.add.rectangle(x, y, w, h, hex(fill)).setOrigin(0).setStrokeStyle(1, hex(o.disabled ? 'stone' : o.shady ? 'red' : 'ink'));
    this.content.add(r);
    const tx = o.align === 'center' ? x + w / 2 : x + 6;
    const titleY = o.sub ? y + 4 : y + Math.round((h - 11) / 2);
    this.text(tx, titleY, title, { c: ink, align: o.align === 'center' ? 'center' : 'left' });
    if (o.sub) this.text(tx, titleY + 14, o.sub, { c: o.disabled ? 'stone' : o.selected ? 'paperShade' : 'iron', align: o.align === 'center' ? 'center' : 'left' });
    if (o.disabled) return;
    r.setInteractive({ useHandCursor: true });
    r.on('pointerover', () => !o.selected && r.setFillStyle(hex('paperShade')));
    r.on('pointerout', () => r.setFillStyle(hex(fill)));
    r.on('pointerdown', onClick);
  }

  /** A row of small boxes, each with a label above its value. */
  meters(y: number, items: [string, string][], warn: boolean[] = []): number {
    const gap = 6, x0 = 12, w = this.w - 24;
    const bw = Math.floor((w - gap * (items.length - 1)) / items.length);
    items.forEach(([k, v], i) => {
      const x = x0 + i * (bw + gap);
      this.box(x, y, bw, 34, 'paperShade', warn[i] ? 'red' : undefined);
      this.text(x + 5, y + 4, k, { c: warn[i] ? 'red' : 'iron' });
      this.text(x + 5, y + 19, v, { c: warn[i] ? 'red' : 'ink' });
    });
    return y + 34;
  }

  /** Tabs along the top; returns the y below them. */
  tabs(y: number, names: string[], current: number, onPick: (i: number) => void): number {
    let x = 12;
    names.forEach((n, i) => {
      const w = textWidth(n) + 16;
      this.button(x, y, w, 20, n, () => onPick(i), { selected: i === current, align: 'center' });
      x += w + 4;
    });
    return y + 20;
  }
}
