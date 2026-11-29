import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '../config';
import { label } from '../art/objects';
import { paintTexture } from '../art/painter';
import { hex, type Colour } from '../art/palette';
import { ministryInfo, type Report } from '@cabinet/shared';
import type { Game } from '../game/game';
import { wrap } from './sheet';
import { play } from './sound';

/**
 * Reports in style C: the top report rises from the stack onto the desk, and one rubber
 * stamp per choice stands beside it. Clicking a stamp brings it down on the paper: the
 * screen shakes, the ink mark lands crooked, the paper slides away and the next one rises.
 */

const PAPER_W = 290, PAPER_H = 292, PAPER_X = 34, PAPER_Y = 40;
/** Where the report sits in the stack, for the rise animation. */
const STACK_X = 30, STACK_Y = 166;
const STAMP_COLOURS: Colour[] = ['olive', 'steel', 'red'];
const BOX_Y = PAPER_H - 52;
/** Reports already read once (they no longer type out). */
const typed = new Set<number>();

export class ReportView {
  private readonly root: Phaser.GameObjects.Container;
  private paper?: Phaser.GameObjects.Container;
  private stamps?: Phaser.GameObjects.Container;
  private effectBox!: Phaser.GameObjects.Container;
  /** The report on screen, so a re-render only happens when it changed. */
  private shown?: Report | null;
  private shownDue = -1;
  private busy = false;

  constructor(private readonly scene: Phaser.Scene, private readonly g: Game, private readonly onClose: () => void) {
    // An invisible blocker: the desk stays visible, a click beside the paper closes.
    const blocker = scene.add.zone(0, 0, VIEW_W, VIEW_H).setOrigin(0).setInteractive();
    blocker.on('pointerdown', () => !this.busy && this.close());
    this.root = scene.add.container(0, 0, [blocker]).setDepth(50);
    this.effectBox = scene.add.container(346, 128);
    this.root.add(this.effectBox);
    this.showReport(true);
  }

  /** Called after every game change: redraws only if the top report or its deadline changed. */
  render(): void {
    if (this.busy) return;
    const top = this.g.view.reports[0] ?? null;
    if (top !== this.shown) this.showReport(true);
    else if (top && top.due !== this.shownDue) this.showReport(false);
  }

  close(): void {
    if (!this.root.active) return;
    this.root.destroy();
    this.onClose();
  }

  // ------------------------------------------------------------ paper

  private showReport(rise: boolean): void {
    const r = this.g.view.reports[0] ?? null;
    this.shown = r;
    this.shownDue = r?.due ?? -1;
    this.paper?.destroy();
    this.stamps?.destroy();

    if (!this.scene.textures.exists('report-paper')) {
      paintTexture(this.scene, 'report-paper', PAPER_W + 3, PAPER_H + 3, (p) => {
        p.panel(0, 0, PAPER_W, PAPER_H, 'paper').grain(2, 2, PAPER_W - 4, PAPER_H - 4, 'paperShade', 0.035, 13);
        p.rect(12, 26, PAPER_W - 24, 1, 'ink').rect(12, 28, PAPER_W - 24, 1, 'ink');
        p.dropShadow(3, 'ink');
      });
      paintTexture(this.scene, 'stamp-box', PAPER_W - 24, 42, (p) => {
        for (let x = 0; x < PAPER_W - 24; x += 4) p.rect(x, 0, 2, 1, 'stone').rect(x, 41, 2, 1, 'stone');
        for (let y = 0; y < 42; y += 4) p.rect(0, y, 1, 2, 'stone').rect(PAPER_W - 25, y, 1, 2, 'stone');
      });
    }
    const paper = this.scene.add.container(PAPER_X, PAPER_Y, [this.scene.add.image(0, 0, 'report-paper').setOrigin(0)]);
    // The paper itself catches clicks, so clicking it does not close the view.
    paper.add(this.scene.add.zone(0, 0, PAPER_W, PAPER_H).setOrigin(0).setInteractive());
    const add = (x: number, y: number, s: string, c: Colour = 'ink', o: { role?: 'heading'; align?: 'left' | 'right' | 'center' } = {}) => {
      const t = label(this.scene, { x, y, s, c, ...o });
      paper.add(t);
      return t;
    };

    if (!r) {
      add(12, 8, 'THE DESK IS CLEAR', 'ink', { role: 'heading' });
      add(12, 36, wrap('For now. New reports arrive every few weeks.', PAPER_W - 24), 'iron');
    } else {
      add(12, 8, `REPORT ${r.number}`, 'ink', { role: 'heading' });
      add(PAPER_W - 12, 8, `${r.due} WEEK${r.due === 1 ? '' : 'S'} LEFT`, r.due <= 1 ? 'red' : 'iron', { align: 'right' });
      const to = this.g.isLeader ? 'the Great Leader' : ministryInfo(this.g.myMinistry).title;
      const meta = add(12, 36, wrap(`${this.g.view.nation}\nFrom: ${r.from}\nTo: ${to}`, PAPER_W - 24), 'iron');
      const body = add(12, Math.round(36 + meta.height + 4), wrap(r.body, PAPER_W - 24));
      // The first time a report is read, its text comes off the typewriter letter by letter.
      if (!typed.has(r.id)) {
        typed.add(r.id);
        const full = wrap(r.body, PAPER_W - 24);
        let n = 0;
        play('typewriter');
        body.setText(' ');
        const timer = this.scene.time.addEvent({
          delay: 14, repeat: full.length - 1, callback: () => {
            if (!body.active) return timer.remove();
            n++;
            body.setText(full.slice(0, n) || ' ');
          },
        });
      }
      if (r.note) add(12, Math.round(body.y + body.height + 10), wrap(r.note, PAPER_W - 24), 'plum');
      paper.add(this.scene.add.image(12, BOX_Y, 'stamp-box').setOrigin(0));
      add(PAPER_W / 2, BOX_Y + 15, 'DECISION', 'paperShade', { role: 'heading', align: 'center' });
    }
    this.root.add(paper);
    this.paper = paper;
    if (rise) {
      paper.setScale(0.4).setPosition(STACK_X, STACK_Y);
      this.scene.tweens.add({ targets: paper, x: PAPER_X, y: PAPER_Y, scale: 1, duration: 200, ease: 'Quad.out' });
    }
    this.buildStamps(r);
  }

  // ------------------------------------------------------------ stamps

  private buildStamps(r: Report | null): void {
    this.showEffect(r ? 'CHOOSE A STAMP' : 'CLICK BESIDE THE PAPER TO CLOSE', 'paperShade');
    this.stamps = this.scene.add.container(0, 0);
    this.root.add(this.stamps);
    if (!r) return;
    r.choices.forEach((choice, i) => {
      const sx = 350 + i * 94, sy = 168;
      const key = `stamp-${STAMP_COLOURS[i]}`;
      if (!this.scene.textures.exists(key)) {
        paintTexture(this.scene, key, 88 + 3, 98 + 3, (p) => {
          p.ellipse(44, 12, 14, 10, STAMP_COLOURS[i]).ring(44, 12, 14, 10, 'ink').px(38, 7, 'paper');
          p.panel(37, 20, 14, 46, STAMP_COLOURS[i]);
          p.panel(12, 64, 64, 22, 'charcoal').panel(8, 84, 72, 14, 'iron');
          p.dropShadow(3, 'ink');
        });
      }
      // The name tag stays on the desk; only the stamp moves.
      const words = choice.label.split(' ');
      const half = Math.ceil(words.length / 2);
      const text = words.length > 1 ? `${words.slice(0, half).join(' ')}\n${words.slice(half).join(' ')}` : choice.label;
      const shady = !!choice.money;
      const tag = this.scene.add.container(sx, sy + 102, [
        this.scene.add.rectangle(0, 0, 88, 38, hex('paper')).setOrigin(0).setStrokeStyle(1, hex('ink')),
        label(this.scene, { x: 44, y: 6, s: text, c: shady ? 'red' : 'ink', align: 'center' }),
      ]);
      const stamp = this.scene.add.container(sx, sy, [this.scene.add.image(0, 0, key).setOrigin(0)]);
      this.stamps!.add([tag, stamp]);
      const zone = this.scene.add.zone(sx, sy, 88, 140).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => {
        if (this.busy) return;
        stamp.y = sy - 3;
        this.showEffect(choice.effect.toUpperCase(), shady ? 'rose' : 'paper');
      });
      zone.on('pointerout', () => {
        if (this.busy) return;
        stamp.y = sy;
        this.showEffect('CHOOSE A STAMP', 'paperShade');
      });
      zone.on('pointerdown', () => this.stampDown(stamp, sx, sy, r, i));
      this.stamps!.add(zone);
    });
  }

  /** The dark box above the stamps that says what a stamp will do. */
  private showEffect(text: string, c: Colour): void {
    this.effectBox.removeAll(true);
    const t = label(this.scene, { x: 4, y: 0, s: wrap(text, 272), c });
    const h = Math.round(t.height) + 8;
    this.effectBox.add([this.scene.add.rectangle(-2, -4, 288, h, hex('ink')).setOrigin(0).setStrokeStyle(1, hex('iron')), t]);
    t.y = -4 + Math.round((h - t.height) / 2);
  }

  private stampDown(stamp: Phaser.GameObjects.Container, sx: number, sy: number, r: Report, i: number): void {
    if (this.busy || !this.paper) return;
    this.busy = true;
    const choice = r.choices[i];
    const paper = this.paper;
    // Where the mark lands, in screen coordinates: inside the dashed box, a little off-centre.
    const mx = PAPER_X + PAPER_W / 2 + Phaser.Math.Between(-30, 30);
    const my = PAPER_Y + BOX_Y + 21 + Phaser.Math.Between(-3, 3);
    // The stamp lifts, flies over the paper and comes down.
    this.scene.tweens.chain({
      targets: stamp,
      tweens: [
        { y: sy - 16, duration: 90, ease: 'Quad.out' },
        { x: mx - 44, y: my - 130, duration: 170, ease: 'Quad.inOut' },
        {
          // The rubber face (98 px down the sprite) meets the paper at my.
          y: my - 98, duration: 70, ease: 'Quad.in',
          onComplete: () => {
            this.scene.cameras.main.shake(90, 0.006);
            play('stamp');
            this.inkMark(paper, choice.label, mx - PAPER_X, my - PAPER_Y);
          },
        },
        { y: my - 130, duration: 120, ease: 'Quad.out' },
        { x: sx, y: sy, duration: 200, ease: 'Quad.inOut' },
      ],
    });
    this.scene.time.delayedCall(700, () => {
      this.g.stamp(r, i);
      play('paper');
      this.scene.tweens.add({
        targets: paper, x: -PAPER_W - 10, angle: -6, duration: 260, ease: 'Quad.in',
        onComplete: () => {
          this.busy = false;
          if (this.root.active) this.showReport(true);
        },
      });
    });
  }

  /** A red ink frame with the choice in it, slightly crooked. */
  private inkMark(paper: Phaser.GameObjects.Container, text: string, x: number, y: number): void {
    const t = label(this.scene, { x: 0, y: 0, s: text, role: 'heading', c: 'red' });
    const w = Math.ceil(t.width) + 18;
    const key = `ink-mark-${w}`;
    if (!this.scene.textures.exists(key)) paintTexture(this.scene, key, w, 26, (p) => p.frame(0, 0, w, 26, 'red').frame(1, 1, w - 2, 24, 'red'));
    t.setPosition(Math.round(-t.width / 2), -6);
    const mark = this.scene.add.container(x, y, [this.scene.add.image(-w / 2, -13, key).setOrigin(0), t]);
    mark.rotation = Phaser.Math.FloatBetween(-0.12, 0.1);
    paper.add(mark);
  }
}
