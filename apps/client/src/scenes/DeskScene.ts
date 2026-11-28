import Phaser from 'phaser';
import { FONT, VIEW_H, VIEW_W, WEEK_MS } from '../config';
import { paintTexture } from '../art/painter';
import { css, hex } from '../art/palette';
import { makeSprites } from '../art/sprites';
import { dateLabel, weeksInEra } from '../game/calendar';

/** Placeholder until the lobby (milestone 4) sets the real values. */
const NATION = "People's Republic of Kolmia";
const ERA_YEARS = 6;

const HUD_H = 18;
const WALL_BOTTOM = 150;

/** A minister's office: the wall, the desk and the top bar. Objects arrive in milestone 2. */
export class DeskScene extends Phaser.Scene {
  private week = 162;
  private readonly totalWeeks = weeksInEra(ERA_YEARS);
  private dateText!: Phaser.GameObjects.Text;
  private weekText!: Phaser.GameObjects.Text;

  constructor() {
    super('desk');
  }

  create(): void {
    this.paintRoom();
    this.add.image(0, 0, 'room').setOrigin(0);

    makeSprites(this);
    this.add.image(520, 200, 'telephone').setOrigin(0.5);

    this.add.rectangle(0, 0, VIEW_W, HUD_H, hex('ink')).setOrigin(0);
    this.add.text(8, 1, NATION.toUpperCase(), { fontFamily: FONT.pixel, fontSize: '10px', color: css('paper') });
    this.dateText = this.add
      .text(VIEW_W / 2, 0, '', { fontFamily: FONT.terminal, fontSize: '16px', color: css('lamp') })
      .setOrigin(0.5, 0);
    this.weekText = this.add
      .text(VIEW_W - 8, 0, '', { fontFamily: FONT.terminal, fontSize: '16px', color: css('paperShade') })
      .setOrigin(1, 0);

    this.time.addEvent({ delay: WEEK_MS, loop: true, callback: () => this.nextWeek() });
    this.refreshHud();
  }

  private nextWeek(): void {
    if (this.week < this.totalWeeks) this.week++;
    this.refreshHud();
  }

  private refreshHud(): void {
    this.dateText.setText(dateLabel(this.week));
    this.weekText.setText(`WEEK ${this.week} OF ${this.totalWeeks}`);
  }

  /** The static background: wall, wainscot, desk with wood grain, lamp light, vignette. */
  private paintRoom(): void {
    paintTexture(this, 'room', VIEW_W, VIEW_H, (p) => {
      p.rect(0, 0, VIEW_W, WALL_BOTTOM, 'wall');
      for (let x = 8; x < VIEW_W; x += 16) p.rect(x, HUD_H, 1, WALL_BOTTOM - HUD_H - 14, 'wallDark');
      p.rect(0, WALL_BOTTOM - 14, VIEW_W, 14, 'wallDark').rect(0, WALL_BOTTOM - 14, VIEW_W, 1, 'ink');

      p.rect(0, WALL_BOTTOM, VIEW_W, VIEW_H - WALL_BOTTOM, 'desk');
      p.rect(0, WALL_BOTTOM, VIEW_W, 3, 'deskDark');
      for (const y of [190, 235, 280, 325]) p.rect(0, y, VIEW_W, 1, 'deskDark');
      // Wood grain: short dark dashes from a fixed seed, so the desk looks the same every time.
      let seed = 146;
      const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
      for (let i = 0; i < 260; i++) {
        const x = Math.floor(rnd() * VIEW_W);
        const y = WALL_BOTTOM + 4 + Math.floor(rnd() * (VIEW_H - WALL_BOTTOM - 20));
        p.rect(x, y, 3 + Math.floor(rnd() * 10), 1, 'deskDark');
      }
      p.rect(0, VIEW_H - 13, VIEW_W, 13, 'deskDark').rect(0, VIEW_H - 13, VIEW_W, 1, 'ink');

      p.ditherEllipse(VIEW_W / 2, 255, 230, 95, 'goldDark', 0.35);
      p.vignette(VIEW_W, VIEW_H, 'ink');
    });
  }
}
