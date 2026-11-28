import Phaser from 'phaser';
import { FONT, VIEW_H, VIEW_W, WEEK_MS } from '../config';
import { paintTexture } from '../art/painter';
import { css, hex } from '../art/palette';
import * as O from '../art/objects';
import { LEADER_THEME, MINISTER_THEME, type Post, type Theme } from '../art/objects';
import { dateLabel, weeksInEra } from '../game/calendar';

/** Placeholders until the lobby (milestone 4) and the game state (milestone 3) exist. */
const NATION = "People's Republic of Kolmia";
const ERA_YEARS = 6;
const CAPITAL = 12;

const HUD_H = 18;
const WALL_BOTTOM = 150;

/** Which desk is shown: one of the ministries, or the Great Leader's. */
export type View = Post | 'leader';

const POST_NAMES: Record<Post, { plate: string; manage: string }> = {
  army: { plate: 'ARMY', manage: 'Army management' },
  police: { plate: 'SECRET POLICE', manage: 'Secret Police management' },
  treasury: { plate: 'TREASURY', manage: 'Treasury management' },
  propaganda: { plate: 'PROPAGANDA', manage: 'Propaganda management' },
};

const VIEW_KEYS: Record<string, View> = { ONE: 'army', TWO: 'police', THREE: 'treasury', FOUR: 'propaganda', L: 'leader' };

/** An office: the wall, the desk, every object on it and the top bar. */
export class DeskScene extends Phaser.Scene {
  private view: View = 'army';
  private week = 162;
  private readonly totalWeeks = weeksInEra(ERA_YEARS);
  private dateText!: Phaser.GameObjects.Text;
  private weekText!: Phaser.GameObjects.Text;
  private tooltip!: Phaser.GameObjects.Container;
  private toastBox!: Phaser.GameObjects.Container;
  private toastTimer?: Phaser.Time.TimerEvent;

  constructor() {
    super('desk');
  }

  init(data: { view?: View; week?: number }): void {
    if (data.view) this.view = data.view;
    if (data.week) this.week = data.week;
  }

  create(): void {
    const leader = this.view === 'leader';
    const theme = leader ? LEADER_THEME : MINISTER_THEME;
    this.paintRoom(theme);
    this.add.image(0, 0, `room-${leader ? 'leader' : 'minister'}`).setOrigin(0);

    if (leader) this.buildLeaderDesk();
    else this.buildMinisterDesk(this.view as Post);

    this.add.image(0, 0, 'vignette').setOrigin(0);
    this.buildHud(leader);
    this.buildTooltipAndToast();

    for (const [key, view] of Object.entries(VIEW_KEYS)) {
      this.input.keyboard?.on(`keydown-${key}`, () => this.scene.restart({ view, week: this.week }));
    }
    this.time.addEvent({ delay: WEEK_MS, loop: true, callback: () => this.nextWeek() });
    this.refreshHud();
  }

  // ------------------------------------------------------------ layouts

  private buildMinisterDesk(post: Post): void {
    this.place(O.poster(this), 55, 31, 'Propaganda poster');
    this.place(O.wallChart(this, false), 172, 37, 'State of the nation');
    this.place(O.portrait(this), 275, 29, 'Portrait of the Great Leader');
    this.place(O.windowView(this, false), 490, 31, 'Window');
    this.buildSharedDesk(false);
    this.place(O.machine(this, post), 240, 163, POST_NAMES[post].manage);
    this.place(O.nameplate(this, false, 'MINISTER OF', POST_NAMES[post].plate), 445, 289, POST_NAMES[post].manage);
  }

  private buildLeaderDesk(): void {
    this.place(O.medalBoard(this), 50, 32, 'Medal board');
    this.place(O.wallChart(this, true), 172, 37, 'State of the nation');
    this.place(O.mirror(this), 275, 28, 'Mirror');
    this.place(O.windowView(this, true), 475, 31, 'Window');
    this.buildSharedDesk(true);
    this.place(O.decreeBook(this), 240, 163, 'Decree book');
    this.place(O.capitalSeal(this, CAPITAL), 384, 274, 'Political capital');
    this.add.existing(O.text(this, { x: 412, y: 324, s: 'CAPITAL', size: 14, c: 'gold', ox: 0.5 }));
    this.place(O.nameplate(this, true, 'THE GREAT', 'LEADER'), 445, 289, 'Nameplate');
  }

  /** Objects every desk has: reports, stamp, telephone, ledger and drawer. */
  private buildSharedDesk(leader: boolean): void {
    this.place(O.reportStack(this, leader), 35, 172, 'Report stack');
    O.badge(this, 7).setPosition(140, 165);
    this.add.rectangle(35, 312, 122, 14, hex('ink')).setOrigin(0);
    this.add.existing(O.text(this, { x: 96, y: 311, s: 'EXPIRES: 3 WEEKS', size: 14, c: 'red', ox: 0.5 }));
    this.place(O.stampAndPad(this, leader), 172, 262, 'Stamp');
    this.place(O.telephone(this, leader), 475, 186, 'Telephone');
    O.badge(this, 2).setPosition(578, 180);
    if (!leader) this.paintCoffeeRing();
    this.place(O.drawer(this), 258, 347, 'Secret drawer');
    this.place(O.ledger(this), 288, 331, 'Secret drawer');
  }

  // ------------------------------------------------------------ interaction

  /**
   * Puts an object on the desk and makes it clickable: on hover it lifts one pixel and
   * shows its name; a click squashes it briefly. What each click opens comes in milestone 3.
   */
  private place(obj: Phaser.GameObjects.Container, x: number, y: number, label: string): void {
    obj.setPosition(x, y);
    const zone = this.add.zone(x, y, obj.width, obj.height).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => {
      obj.y = y - 1;
      this.showTooltip(label, x + obj.width / 2, y);
    });
    zone.on('pointerout', () => {
      obj.y = y;
      this.tooltip.setVisible(false);
    });
    zone.on('pointerdown', () => {
      this.tweens.add({ targets: obj, scaleY: 0.96, y: y + obj.height * 0.04, duration: 60, yoyo: true });
      this.toast(`${label}: opens in the next milestone`);
    });
  }

  private buildTooltipAndToast(): void {
    this.tooltip = this.add.container(0, 0).setDepth(100).setVisible(false);
    this.toastBox = this.add.container(VIEW_W / 2, VIEW_H - 34).setDepth(100).setVisible(false);
  }

  private showTooltip(label: string, cx: number, top: number): void {
    this.tooltip.removeAll(true);
    const t = O.text(this, { x: 0, y: 0, s: label.toUpperCase(), c: 'paper', ox: 0.5 });
    const w = Math.ceil(t.width) + 10;
    const bg = this.add.rectangle(0, 0, w, 16, hex('ink')).setOrigin(0.5, 0).setStrokeStyle(1, hex('paperShade'));
    this.tooltip.add([bg, t]);
    const x = Phaser.Math.Clamp(cx, w / 2 + 2, VIEW_W - w / 2 - 2);
    this.tooltip.setPosition(Math.round(x), Math.max(HUD_H + 2, top - 18)).setVisible(true);
  }

  private toast(message: string): void {
    this.toastBox.removeAll(true);
    const t = O.text(this, { x: 0, y: 0, s: message, c: 'paper', ox: 0.5 });
    const bg = this.add.rectangle(0, -1, Math.ceil(t.width) + 14, 18, hex('ink')).setOrigin(0.5, 0).setStrokeStyle(1, hex('paperShade'));
    this.toastBox.add([bg, t]).setVisible(true);
    this.toastTimer?.remove();
    this.toastTimer = this.time.delayedCall(2200, () => this.toastBox.setVisible(false));
  }

  // ------------------------------------------------------------ HUD and clock

  private buildHud(leader: boolean): void {
    this.add.rectangle(0, 0, VIEW_W, HUD_H, hex('ink')).setOrigin(0);
    this.add.text(8, 3, NATION.toUpperCase(), { fontFamily: FONT.pixel, fontSize: '10px', color: css(leader ? 'gold' : 'paper') });
    this.dateText = this.add.text(VIEW_W / 2, 0, '', { fontFamily: FONT.terminal, fontSize: '16px', color: css('lamp') }).setOrigin(0.5, 0);
    this.weekText = this.add.text(VIEW_W - 8, 0, '', { fontFamily: FONT.terminal, fontSize: '16px', color: css(leader ? 'gold' : 'paperShade') }).setOrigin(1, 0);
    this.add.text(VIEW_W - 6, VIEW_H - 12, '1-4 MINISTRY  L LEADER', { fontFamily: FONT.terminal, fontSize: '12px', color: css('paperShade') }).setOrigin(1, 0).setAlpha(0.7);
  }

  private nextWeek(): void {
    if (this.week < this.totalWeeks) this.week++;
    this.refreshHud();
  }

  private refreshHud(): void {
    this.dateText.setText(dateLabel(this.week));
    this.weekText.setText(this.view === 'leader' ? 'IN POWER: 212 DAYS' : `WEEK ${this.week} OF ${this.totalWeeks}`);
  }

  // ------------------------------------------------------------ static background

  /** Wall, wainscot, desk with wood grain and lamp light; the vignette is a separate overlay. */
  private paintRoom(t: Theme): void {
    const key = `room-${t.leader ? 'leader' : 'minister'}`;
    paintTexture(this, key, VIEW_W, VIEW_H, (p) => {
      p.rect(0, 0, VIEW_W, WALL_BOTTOM, t.wall);
      for (let x = 8; x < VIEW_W; x += 16) p.rect(x, HUD_H, 1, WALL_BOTTOM - HUD_H - 14, t.wallLine);
      p.rect(0, WALL_BOTTOM - 14, VIEW_W, 14, t.wainscot).rect(0, WALL_BOTTOM - 14, VIEW_W, 1, 'ink');
      if (t.leader) p.rect(0, WALL_BOTTOM - 9, VIEW_W, 1, 'goldDark');

      p.rect(0, WALL_BOTTOM, VIEW_W, VIEW_H - WALL_BOTTOM, t.desk);
      p.rect(0, WALL_BOTTOM, VIEW_W, 3, t.edge).rect(0, WALL_BOTTOM + 3, VIEW_W, 1, 'ink');
      for (const y of [190, 235, 280, 325]) p.rect(0, y, VIEW_W, 1, t.deskLine);
      // Wood grain from a fixed seed, so the desk looks the same every time.
      let seed = 146;
      const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
      for (let i = 0; i < 260; i++) {
        const x = Math.floor(rnd() * VIEW_W);
        const y = WALL_BOTTOM + 5 + Math.floor(rnd() * (VIEW_H - WALL_BOTTOM - 22));
        p.rect(x, y, 3 + Math.floor(rnd() * 10), 1, t.deskLine);
      }
      p.rect(0, VIEW_H - 13, VIEW_W, 13, t.leader ? 'gold' : 'deskDark').rect(0, VIEW_H - 13, VIEW_W, 1, 'ink');
      p.ditherEllipse(VIEW_W / 2, 255, 230, 95, 'goldDark', 0.35);
    });
    if (!this.textures.exists('vignette')) paintTexture(this, 'vignette', VIEW_W, VIEW_H, (p) => p.vignette(VIEW_W, VIEW_H, 'ink'));
  }

  private paintCoffeeRing(): void {
    paintTexture(this, 'coffee-ring', 34, 22, (p) => p.ring(17, 11, 16, 10, 'deskDark', 2));
    this.add.image(405, 300, 'coffee-ring').setOrigin(0);
  }
}
