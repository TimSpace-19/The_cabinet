import Phaser from 'phaser';
import { NOTHING_TO_ADD, type News } from '@cabinet/shared';
import { VIEW_W } from '../config';
import { label } from '../art/objects';
import { game } from '../game/game';
import { showNewspaper } from '../ui/newspaper';

/**
 * Test screen for the decrees paper (open with ?decrees): the Leader's desk with keys
 * that print the decrees paper with any number of decrees.
 *   Q E R one, two or three decrees   N nothing to add   W longest titles (40 letters)
 * (Not 1-4: those switch the desk.)
 */

const HELP = 'Q E R: 1 2 3 DECREES · N NONE · W LONG TITLES';
const SHORT = ['ALL MOUSTACHES ARE NOW MANDATORY', 'TUESDAY IS CANCELLED', 'RAIN IS FORBIDDEN ON PARADE DAYS'];
const LONG = ['EVERY CITIZEN MUST APPLAUD FOR TEN HOURS', 'THE MOON IS NOW PROPERTY OF THE STATE OK', 'BREAD QUEUES SHALL FORM IN ALPHABET ORDER'];

export class DecreesTestScene extends Phaser.Scene {
  private count = 3;
  private long = false;
  private paper?: Phaser.GameObjects.Container;
  private id = 1000;

  constructor() {
    super('decrees-test');
  }

  create(): void {
    game.frozen = true;
    // No sealed orders over the paper.
    for (const r of ['leader', 'army', 'police', 'treasury', 'propaganda']) sessionStorage.setItem(`cabinet-briefed-${r}`, '1');
    this.scene.get('desk').events.on(Phaser.Scenes.Events.CREATE, () => {
      this.scene.bringToTop();
      this.time.delayedCall(300, () => this.print());
    });
    this.scene.launch('desk');
    const keys: Record<string, () => void> = {
      Q: () => (this.count = 1), E: () => (this.count = 2), R: () => (this.count = 3), N: () => (this.count = 0),
      W: () => (this.long = !this.long),
    };
    for (const [k, fn] of Object.entries(keys)) this.input.keyboard?.on(`keydown-${k}`, () => { fn(); this.print(); });
    this.add.existing(label(this, { x: VIEW_W / 2, y: 346, s: HELP, c: 'gold', align: 'center' }));
  }

  private print(): void {
    const desk = this.scene.get('desk');
    if (!game.ready) {
      this.time.delayedCall(200, () => this.print());
      return;
    }
    const w = game.devWorld;
    if (w && w.player('you')?.role !== 'leader') {
      // The paper shows the Leader's own face: make "you" the Leader.
      const leader = w.leader;
      if (leader) [leader.role, w.player('you')!.role] = [w.player('you')!.role, 'leader'];
      game.setView(w.viewFor('you'));
    }
    const list = (this.long ? LONG : SHORT).slice(0, this.count);
    const news: News = { id: ++this.id, kind: 'decrees', headline: list.length ? 'NEW DECREES' : NOTHING_TO_ADD, about: game.me, decrees: list };
    this.paper?.destroy();
    this.paper = showNewspaper(desk, game, news, true);
  }
}
