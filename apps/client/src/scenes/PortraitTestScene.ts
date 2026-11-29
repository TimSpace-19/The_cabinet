import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '../config';
import { label } from '../art/objects';
import { paintTexture } from '../art/painter';
import { SKINS, CAPS, FACES, FIGURE_H, FIGURE_W, GLASSES, HAIRS, MEDALS, SASHES, UNIFORMS, drawLeader, type LeaderLook } from '../art/leader';

/**
 * Test screen for the Leader portrait (open with ?portraits): ten finished Leaders in golden
 * frames, the first again at 2×, and the list of every part. R shows ten new random Leaders.
 */

const CURATED: LeaderLook[] = [
  { skin: 'light', cap: 'peaked', hair: 'short', face: 'brush', glasses: 'none', uniform: 'ink', sash: 'red', medals: 'few' },
  { skin: 'dark', cap: 'crown', hair: 'bald', face: 'beard', glasses: 'none', uniform: 'velvet', sash: 'gold', medals: 'absurd' },
  { skin: 'medium', cap: 'beret', hair: 'short', face: 'beard', glasses: 'aviator', uniform: 'olive', sash: 'none', medals: 'none' },
  { skin: 'brown', cap: 'plume', hair: 'slick', face: 'handlebar', glasses: 'none', uniform: 'paper', sash: 'red', medals: 'many' },
  { skin: 'light', cap: 'none', hair: 'pompadour', face: 'thin', glasses: 'round', uniform: 'steel', sash: 'gold', medals: 'few' },
  { skin: 'shadow', cap: 'peaked', hair: 'bald', face: 'none', glasses: 'aviator', uniform: 'olive', sash: 'steel', medals: 'many' },
  { skin: 'medium', cap: 'none', hair: 'slick', face: 'brush', glasses: 'none', uniform: 'paper', sash: 'red', medals: 'absurd' },
  { skin: 'dark', cap: 'crown', hair: 'pompadour', face: 'handlebar', glasses: 'round', uniform: 'ink', sash: 'gold', medals: 'many' },
  { skin: 'brown', cap: 'beret', hair: 'bald', face: 'thin', glasses: 'none', uniform: 'velvet', sash: 'none', medals: 'few' },
  { skin: 'light', cap: 'none', hair: 'bald', face: 'none', glasses: 'none', uniform: 'steel', sash: 'none', medals: 'none' },
];

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const randomLook = (): LeaderLook => ({
  skin: pick(SKINS), cap: pick(CAPS), hair: pick(HAIRS), face: pick(FACES), glasses: pick(GLASSES), uniform: pick(UNIFORMS), sash: pick(SASHES), medals: pick(MEDALS),
});

export class PortraitTestScene extends Phaser.Scene {
  private layer?: Phaser.GameObjects.Container;
  private round = 0;

  constructor() {
    super('portrait-test');
  }

  create(): void {
    this.input.keyboard?.on('keydown-R', () => this.show(Array.from({ length: 10 }, randomLook)));
    this.show(CURATED);
  }

  private show(looks: LeaderLook[]): void {
    this.layer?.destroy();
    this.layer = this.add.container(0, 0);
    const r = this.round++;
    paintTexture(this, `pt-bg-${r}`, VIEW_W, VIEW_H, (p) => {
      p.rect(0, 0, VIEW_W, VIEW_H, 'velvet');
      for (let x = 10; x < VIEW_W; x += 20) p.rect(x, 0, 1, VIEW_H, 'ink');
      // The large one.
      p.panel(12, 22, FIGURE_W * 2 + 24, FIGURE_H * 2 + 24, 'gold').rect(20, 30, FIGURE_W * 2 + 8, FIGURE_H * 2 + 8, 'velvet').hatch(20, 30, FIGURE_W * 2 + 8, FIGURE_H * 2 + 8, 'ink', 8);
      // Ten small ones.
      looks.forEach((_, i) => {
        const x = 172 + (i % 5) * 92, y = 12 + Math.floor(i / 5) * 100;
        p.panel(x, y, 72, 92, 'gold').rect(x + 5, y + 5, 62, 82, 'velvet').hatch(x + 5, y + 5, 62, 82, 'ink', 6);
        drawLeader(p, x + 8, y + 12, looks[i]);
      });
      p.rect(0, 210, VIEW_W, VIEW_H - 210, 'ink').rect(0, 210, VIEW_W, 1, 'gold');
    });
    this.layer.add(this.add.image(0, 0, `pt-bg-${r}`).setOrigin(0));
    paintTexture(this, `pt-big-${r}`, FIGURE_W, FIGURE_H, (p) => drawLeader(p, 0, 0, looks[0]));
    this.layer.add(this.add.image(24, 34, `pt-big-${r}`).setOrigin(0).setScale(2));

    const rows: [string, readonly string[]][] = [
      ['CAP', CAPS], ['HAIR', HAIRS], ['MOUSTACHE / BEARD', FACES], ['GLASSES', GLASSES],
      ['UNIFORM', UNIFORMS], ['SASH', SASHES], ['MEDALS', MEDALS],
    ];
    rows.forEach(([name, options], i) => {
      const x = 12, y = 220 + i * 17;
      this.layer!.add(label(this, { x, y, s: name, c: 'gold' }));
      this.layer!.add(label(this, { x: x + 170, y, s: options.join(' · ').toUpperCase(), c: 'paperShade' }));
    });
    this.layer.add(label(this, { x: VIEW_W - 8, y: VIEW_H - 14, s: 'R: TEN RANDOM LEADERS', c: 'stone', align: 'right' }));
  }
}
