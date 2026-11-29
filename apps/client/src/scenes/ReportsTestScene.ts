import Phaser from 'phaser';
import { CARDS, type ReportCard } from '@cabinet/shared';
import { VIEW_W } from '../config';
import { label } from '../art/objects';
import { hex } from '../art/palette';
import { game } from '../game/game';

/**
 * Test screen for report cards (open with ?reports): the single-player desk, with keys that
 * put any card on top of your stack, so every card can be read on the real paper. Open the
 * stack once; N and B then page through the cards, D changes the deck.
 *   N next card   B previous card   D next deck   L Leader's desk (and back with 1)
 */

const HELP = 'CLICK THE STACK · N NEXT  B BACK  D DECK  L/1 DESK';
const GROUPS: { name: string; cards: ReportCard[] }[] = [
  ...(['army', 'police', 'treasury', 'propaganda', 'leader', 'shared'] as const).map((d) => ({
    name: d.toUpperCase(),
    cards: CARDS.filter((c) => c.desk === d && (!c.only || c.only === 'drawn')),
  })),
  { name: 'FOLLOW-UPS AND SENT', cards: CARDS.filter((c) => c.only === 'followup' || c.only === 'sent') },
  { name: 'DECREES', cards: CARDS.filter((c) => c.only === 'decree') },
];

export class ReportsTestScene extends Phaser.Scene {
  private info?: Phaser.GameObjects.Container;
  private group = 0;
  private index = 0;

  constructor() {
    super('reports-test');
  }

  create(): void {
    game.frozen = true;
    this.scene.get('desk').events.on(Phaser.Scenes.Events.CREATE, () => {
      this.scene.bringToTop();
      this.put();
    });
    this.scene.launch('desk');
    const keys: Record<string, () => void> = {
      N: () => this.step(1),
      B: () => this.step(-1),
      D: () => {
        this.group = (this.group + 1) % GROUPS.length;
        this.index = 0;
        this.put();
      },
    };
    for (const [k, fn] of Object.entries(keys)) this.input.keyboard?.on(`keydown-${k}`, fn);
    this.showInfo();
  }

  private step(by: number): void {
    const n = GROUPS[this.group].cards.length;
    if (!n) return;
    this.index = (this.index + by + n) % n;
    this.put();
  }

  /** Puts the chosen card on top of your stack (a sent card comes from MAX). */
  private put(): void {
    const w = game.devWorld;
    const card = GROUPS[this.group].cards[this.index];
    if (!w || !card) return this.showInfo();
    // Only the card being read is on the stack, so the next one cannot rise by mistake.
    w.player('you')!.reports = [];
    w.devPutReport('you', card.id, card.only === 'sent' ? 'max' : undefined);
    game.setView(w.viewFor('you'));
    this.showInfo();
  }

  private showInfo(): void {
    this.info?.destroy();
    const g = GROUPS[this.group];
    const card = g.cards[this.index];
    const state = `${g.name} ${g.cards.length ? this.index + 1 : 0} / ${g.cards.length}${card ? ` · ${card.id}` : ' · NO CARDS YET'}`;
    this.info = this.add.container(0, 0, [
      this.add.rectangle(0, 0, VIEW_W, 30, hex('ink')).setOrigin(0).setAlpha(0.92),
      label(this, { x: 6, y: 4, s: HELP, c: 'gold' }),
      label(this, { x: 6, y: 17, s: state, c: 'paperShade' }),
    ]).setDepth(200);
  }
}
