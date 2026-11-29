import Phaser from 'phaser';
import { CAMP_SENTENCES, type Sentence } from '@cabinet/shared';
import { VIEW_W, WEEK_MS } from '../config';
import { label } from '../art/objects';
import { MineView } from '../ui/mine';

/**
 * Test screen for the labour camp mine (open with ?mine): dig with Space or a click.
 *   H short or harsh sentence   R start again
 */

const HELP = 'H SHORT/HARSH · R AGAIN';
const REASONS: Record<Sentence, string> = {
  short: "The Leader's audit found 5 traces of corruption. A third of the cash in your safe is confiscated. Your Swiss account is safe.",
  harsh: 'The coup failed. Anna told the Leader everything. A third of the cash in your safe is confiscated. Your Swiss account is safe.',
};

export class MineTestScene extends Phaser.Scene {
  private sentence: Sentence = 'short';
  private view?: MineView;
  private ore = 0;
  private weeks = 0;
  private help?: Phaser.GameObjects.Container;

  constructor() {
    super('mine-test');
  }

  create(): void {
    const keys: Record<string, () => void> = {
      H: () => (this.sentence = this.sentence === 'short' ? 'harsh' : 'short'),
      R: () => {},
    };
    for (const [k, fn] of Object.entries(keys)) this.input.keyboard?.on(`keydown-${k}`, () => { fn(); this.start(); });
    this.time.addEvent({ delay: WEEK_MS, loop: true, callback: () => {
      if (--this.weeks <= 0) return this.free('THE GUARDS FORGOT YOU');
      this.refresh();
    } });
    this.start();
  }

  private start(): void {
    this.view?.destroy();
    this.ore = 0;
    this.weeks = CAMP_SENTENCES[this.sentence].weeks;
    this.view = new MineView(this, () => {
      if (++this.ore >= CAMP_SENTENCES[this.sentence].ore) this.free('YOU DUG YOUR WAY OUT');
      else this.refresh();
    });
    this.refresh();
    this.help?.destroy();
    this.help = this.add.container(0, 0, [
      this.add.rectangle(VIEW_W / 2, 0, 170, 16, 0x1a1719).setOrigin(0.5, 0),
      label(this, { x: VIEW_W / 2, y: 3, s: HELP, c: 'gold', align: 'center' }),
    ]).setDepth(10);
  }

  private refresh(): void {
    this.view?.update({ ore: this.ore, quota: CAMP_SENTENCES[this.sentence].ore, weeks: this.weeks, reason: REASONS[this.sentence] });
  }

  private free(why: string): void {
    this.refresh();
    const banner = this.add.container(0, 0, [
      this.add.rectangle(0, 150, VIEW_W, 44, 0x1a1719).setOrigin(0),
      label(this, { x: VIEW_W / 2, y: 158, s: why, size: 40, c: 'gold', align: 'center' }),
    ]).setDepth(20);
    this.weeks = 999;
    this.time.delayedCall(1500, () => {
      banner.destroy();
      this.start();
    });
  }
}
