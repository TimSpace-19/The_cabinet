import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '../config';
import { hex } from '../art/palette';
import { pixelText } from '../ui/pixelText';

/**
 * Candidate fonts, sizes and letter spacings, labelled so the user can pick by label.
 * Open with ?fonts. Labels keep their first numbers; "8+3" is #8 with 3 extra pixels
 * between letters.
 */
const CANDIDATES: { label: string; family: string; size: number; spacing?: number }[] = [
  { label: '8+1', family: 'Jersey 10', size: 20, spacing: 1 },
  { label: '8+2', family: 'Jersey 10', size: 20, spacing: 2 },
  { label: '8+3', family: 'Jersey 10', size: 20, spacing: 3 },
  { label: '8+4', family: 'Jersey 10', size: 20, spacing: 4 },
  { label: '8', family: 'Jersey 10', size: 20 },
  { label: '1', family: 'Silkscreen', size: 8 },
  { label: '2', family: 'Silkscreen', size: 16 },
  { label: '4+2', family: 'Tiny5', size: 16, spacing: 2 },
  { label: '6', family: 'Micro 5', size: 20 },
  { label: '6+2', family: 'Micro 5', size: 20, spacing: 2 },
  { label: '10', family: 'Pixelify Sans', size: 16 },
  { label: '11', family: 'VT323', size: 16 },
  { label: '12', family: 'VT323', size: 20 },
];

export class FontTestScene extends Phaser.Scene {
  constructor() {
    super('font-test');
  }

  create(): void {
    if (new URLSearchParams(location.search).get('fonts') === 'doc') {
      this.documentPreview();
      return;
    }
    this.add.rectangle(0, 0, VIEW_W / 2, VIEW_H, hex('paper')).setOrigin(0);
    this.add.rectangle(VIEW_W / 2, 0, VIEW_W / 2, VIEW_H, hex('ink')).setOrigin(0);
    let y = 3;
    for (const { label, family, size, spacing = 0 } of CANDIDATES) {
      const style = { family, size, letterSpacing: spacing };
      pixelText(this, 4, y, `${label.padEnd(3, ' ')} Tuesday is renamed. 146%`, { ...style, colour: 'ink' });
      pixelText(this, VIEW_W / 2 + 4, y, `${label.padEnd(3, ' ')} REPORT 4471 · WEEK 162`, { ...style, colour: 'paper' });
      y += Math.max(12, Math.round(size * 1.3));
    }
  }

  /** ?fonts=doc: the same report twice, body in 8+1; heading and stamp in 8+3 (left) and 10+1 (right). */
  private documentPreview(): void {
    this.add.rectangle(0, 0, VIEW_W, VIEW_H, hex('desk')).setOrigin(0);
    const body =
      'The village of Kolm refuses\nto pay the grain tax. The\nvillagers say there is no\ngrain. Our statistics say\nthere is a record harvest.';
    const headings = [
      { label: 'HEADINGS 8+3', family: 'Jersey 10', size: 20, letterSpacing: 3 },
      { label: 'HEADINGS 10+1', family: 'Pixelify Sans', size: 16, letterSpacing: 1 },
    ];
    headings.forEach((head, i) => {
      const x = 14 + i * 316;
      const w = 298;
      this.add.rectangle(x + 4, 18, w, 330, hex('ink')).setOrigin(0).setAlpha(0.5);
      this.add.rectangle(x, 14, w, 330, hex('paper')).setOrigin(0).setStrokeStyle(1, hex('ink'));
      const doc = { family: 'Jersey 10', size: 20, letterSpacing: 1 };
      pixelText(this, x + 12, 22, 'REPORT 4471', { ...head, colour: 'ink' });
      pixelText(this, x + w - 12, 24, head.label, { family: 'Silkscreen', size: 8, colour: 'red' }).setOrigin(1, 0);
      pixelText(this, x + 12, 46, 'From: Governor of Kolm\nTo: Minister of the Army', { ...doc, colour: 'iron' });
      this.add.rectangle(x + 12, 92, w - 24, 1, hex('ink')).setOrigin(0);
      pixelText(this, x + 12, 100, body, { ...doc, colour: 'ink' });
      pixelText(this, x + 12, 222, 'A clerk offers to "lose"\nthe file for 80.', { ...doc, colour: 'red' });
      this.add.rectangle(x + 150, 290, 130, 36, 0, 0).setOrigin(0).setStrokeStyle(2, hex('red')).setAngle(-6);
      pixelText(this, x + 162, 297, 'APPROVED', { ...head, colour: 'red' }).setAngle(-6);
    });
  }
}
