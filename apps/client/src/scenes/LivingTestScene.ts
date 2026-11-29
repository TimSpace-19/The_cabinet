import Phaser from 'phaser';
import { VIEW_W } from '../config';
import { label } from '../art/objects';
import { hex } from '../art/palette';
import { dayPhase } from '../art/window';
import { WEEKS_PER_MONTH, shortDateLabel } from '../game/calendar';
import { game } from '../game/game';

/**
 * Test screen for the living desk (open with ?living): the single-player desk with keys
 * that change the world, so every window and desk reaction can be seen without playing.
 *   T time of day   M next month (season, weather)   Q square   R riches   U suspicion
 *   C coup countdown   P traces   L Leader's desk (and back with 1)
 */

const HELP = 'T TIME  M MONTH  Q SQUARE  V BIG WINDOW  R RICH  U SUSP  C COUP  P TRACES  L/1';

export class LivingTestScene extends Phaser.Scene {
  private info?: Phaser.GameObjects.Container;
  private squareStep = 0;
  private big = false;

  constructor() {
    super('living-test');
  }

  create(): void {
    game.frozen = true;
    this.scene.get('desk').events.on(Phaser.Scenes.Events.CREATE, () => this.scene.bringToTop());
    this.scene.launch('desk');
    const keys: Record<string, () => void> = {
      T: () => this.world(() => {
        const phases = ['dawn', 'day', 'dusk', 'night'] as const;
        game.devPhase = phases[(phases.indexOf(game.devPhase ?? 'night') + 1) % 4];
      }),
      M: () => this.world((w) => (w.week += Math.round(WEEKS_PER_MONTH))),
      Q: () => this.world((w) => {
        this.squareStep = (this.squareStep + 1) % 5;
        const m = w.ministries;
        m.treasury.inflation = this.squareStep === 1 || this.squareStep === 4 ? 20 : 3;
        m.army.parade = this.squareStep === 2 || this.squareStep === 4 ? 90 : 40;
        m.army.divisions = this.squareStep === 3 || this.squareStep === 4 ? 3 : 1;
      }),
      R: () => this.world((w) => {
        const me = w.player('you')!;
        me.cash = 0;
        me.swiss = me.swiss >= 3000 ? 0 : me.swiss >= 1000 ? 3200 : 1200;
      }),
      U: () => this.world((w) => {
        const me = w.player('you')!;
        me.suspicion = me.suspicion >= 60 ? 20 : 70;
      }),
      C: () => this.world((w) => {
        const coup = w.coups.find((c) => c.instigator === 'you');
        if (coup) w.act('you', { t: 'callOff' });
        else {
          w.act('you', { t: 'invite', target: 'max' });
          w.act('you', { t: 'countdown' });
        }
      }),
      P: () => this.world((w) => {
        const me = w.player('you')!;
        me.traces = me.traces >= 7 ? 0 : me.traces >= 4 ? 8 : 5;
      }),
    };
    keys.V = () => (this.big = !this.big);
    for (const [k, fn] of Object.entries(keys)) this.input.keyboard?.on(`keydown-${k}`, fn);
    this.time.addEvent({ delay: 250, loop: true, callback: () => this.showInfo() });
  }

  /** Changes the single-player world (its clock is frozen so the test holds still) and redraws. */
  private world(change: (w: NonNullable<typeof game.devWorld>) => void): void {
    const w = game.devWorld;
    if (!w) return;
    game.frozen = true;
    change(w);
    game.setView(w.viewFor('you'));
  }

  private showInfo(): void {
    const v = game.ready ? game.view : undefined;
    if (!v) return;
    this.info?.destroy();
    const phase = game.devPhase ?? dayPhase(v.week / WEEKS_PER_MONTH);
    const sq = [v.square.queue ? 'QUEUE' : '', v.square.parade ? 'PARADE' : '', v.square.tanks ? 'TANKS' : ''].filter(Boolean).join('+') || 'EMPTY';
    const state = `${shortDateLabel(v.week)} · ${phase.toUpperCase()} · SQUARE ${sq} · WEALTH ${v.wealth} · SUSP ${v.suspicion}% · TRACES ${v.traces}${game.coupWeeks != null ? ' · COUP' : ''}`;
    this.info = this.add.container(0, 0, [
      this.add.rectangle(0, 0, VIEW_W, 30, hex('ink')).setOrigin(0).setAlpha(0.92),
      label(this, { x: 6, y: 4, s: HELP, c: 'gold' }),
      label(this, { x: 6, y: 17, s: state, c: 'paperShade' }),
    ]);
    // The window three times larger, to judge the pixels.
    const desk = this.scene.get('desk') as unknown as { window?: Phaser.GameObjects.Container };
    const img = desk.window?.list[0] as Phaser.GameObjects.Image | undefined;
    if (this.big && img) {
      const w = img.width * 3, h = img.height * 3;
      this.info.add(this.add.rectangle(VIEW_W / 2 - w / 2 - 4, 34, w + 8, h + 8, hex('ink')).setOrigin(0));
      this.info.add(this.add.image(VIEW_W / 2 - w / 2, 38, img.texture.key).setOrigin(0).setScale(3));
    }
  }
}
