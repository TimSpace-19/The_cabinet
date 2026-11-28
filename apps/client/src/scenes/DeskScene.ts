import Phaser from 'phaser';
import { VIEW_H, VIEW_W, WEEK_MS } from '../config';
import { paintTexture } from '../art/painter';
import { hex } from '../art/palette';
import * as O from '../art/objects';
import { LEADER_THEME, MINISTER_THEME, type Post, type Theme } from '../art/objects';
import { shortDateLabel, weeksInEra } from '../game/calendar';
import type { PixelText } from '../ui/pixelText';

/** Placeholders until the lobby (milestone 4) and the game state (milestone 3) exist. */
const NATION = "People's Republic of Kolmia";
const ERA_YEARS = 6;
const CAPITAL = 12;

const HUD_H = 22;
const WALL_BOTTOM = 150;

/** Which desk is shown: one of the ministries, or the Great Leader's. */
export type View = Post | 'leader';

const POST_NAMES: Record<Post, { plate: string; manage: string }> = {
  army: { plate: 'THE ARMY', manage: 'Army management' },
  police: { plate: 'SECRET POLICE', manage: 'Secret Police management' },
  treasury: { plate: 'THE TREASURY', manage: 'Treasury management' },
  propaganda: { plate: 'PROPAGANDA', manage: 'Propaganda management' },
};

const VIEW_KEYS: Record<string, View> = { ONE: 'army', TWO: 'police', THREE: 'treasury', FOUR: 'propaganda', L: 'leader' };

/** An office: the wall, the desk, every object on it and the top bar. */
export class DeskScene extends Phaser.Scene {
  private view: View = 'army';
  private week = 162;
  private readonly totalWeeks = weeksInEra(ERA_YEARS);
  private dateText!: PixelText;
  private weekText!: PixelText;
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
    this.paintRoom(leader ? LEADER_THEME : MINISTER_THEME);
    this.add.image(0, 0, `room-${leader ? 'leader' : 'minister'}`).setOrigin(0);

    if (leader) this.buildLeaderDesk();
    else this.buildMinisterDesk(this.view as Post);

    this.add.image(0, 0, 'vignette').setOrigin(0);
    this.buildHud(leader);
    this.tooltip = this.add.container(0, 0).setDepth(100).setVisible(false);
    this.toastBox = this.add.container(VIEW_W / 2, VIEW_H - 40).setDepth(100).setVisible(false);

    for (const [key, view] of Object.entries(VIEW_KEYS)) {
      this.input.keyboard?.on(`keydown-${key}`, () => this.scene.restart({ view, week: this.week }));
    }
    this.time.addEvent({ delay: WEEK_MS, loop: true, callback: () => this.nextWeek() });
    this.refreshHud();
  }

  // ------------------------------------------------------------ layouts

  private buildMinisterDesk(post: Post): void {
    this.place(O.poster(this), 50, 30, 'Propaganda poster');
    this.place(O.wallChart(this, false), 172, 32, 'State of the nation');
    this.place(O.portrait(this), 286, 26, 'Portrait of the Great Leader');
    this.place(O.windowView(this, false), 494, 30, 'Window');
    this.buildSharedDesk(false);
    this.place(O.machine(this, post), 236, 162, POST_NAMES[post].manage);
    this.place(O.nameplate(this, false, 'MINISTER OF', POST_NAMES[post].plate), 440, 284, POST_NAMES[post].manage);
  }

  private buildLeaderDesk(): void {
    this.place(O.medalBoard(this), 48, 30, 'Medal board');
    this.place(O.wallChart(this, true), 172, 32, 'State of the nation');
    this.place(O.mirror(this), 286, 24, 'Mirror');
    this.place(O.windowView(this, true), 478, 30, 'Window');
    this.buildSharedDesk(true);
    this.place(O.decreeBook(this), 226, 160, 'Decree book');
    this.place(O.capitalSeal(this, CAPITAL), 372, 282, 'Political capital');
    this.add.existing(O.label(this, { x: 400, y: 337, s: 'CAPITAL', c: 'gold', align: 'center' }));
    this.place(O.nameplate(this, true, 'THE GREAT', 'LEADER'), 440, 284, 'Nameplate');
  }

  /** Objects every desk has: reports, stamp, telephone, ledger and drawer. */
  private buildSharedDesk(leader: boolean): void {
    this.place(O.reportStack(this, leader), 30, 166, 'Report stack');
    O.badge(this, 7).setPosition(132, 158);
    O.timerPlate(this, '3 WEEKS LEFT').setPosition(30, 312);
    this.place(O.stampAndPad(this, leader), 168, 270, 'Stamp');
    this.place(O.telephone(this, leader), 482, 182, 'Telephone');
    O.badge(this, 2).setPosition(584, 176);
    if (!leader) this.paintCoffeeRing();
    this.place(O.drawer(this), 260, 347, 'Secret drawer');
    this.place(O.ledger(this), 286, 328, 'Secret drawer');
  }

  // ------------------------------------------------------------ interaction

  /**
   * Puts an object on the desk and makes it clickable: on hover it lifts one pixel and
   * shows its name; a click squashes it briefly. What each click opens comes in milestone 3.
   */
  private place(obj: Phaser.GameObjects.Container, x: number, y: number, name: string): void {
    obj.setPosition(x, y);
    const zone = this.add.zone(x, y, obj.width, obj.height).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => {
      obj.y = y - 1;
      this.showTooltip(name, x + obj.width / 2, y);
    });
    zone.on('pointerout', () => {
      obj.y = y;
      this.tooltip.setVisible(false);
    });
    zone.on('pointerdown', () => {
      this.tweens.add({ targets: obj, scaleY: 0.96, y: y + obj.height * 0.04, duration: 60, yoyo: true });
      this.toast(`${name}: opens in milestone 3`);
    });
  }

  /** A text in a dark box with a light border; used by the tooltip and the toast. */
  private fillBox(box: Phaser.GameObjects.Container, message: string): number {
    box.removeAll(true);
    const t = O.label(this, { x: 0, y: 4, s: message, c: 'paper', align: 'center' });
    const w = Math.ceil(t.width) + 12;
    const bg = this.add.rectangle(0, 0, w, 19, hex('ink')).setOrigin(0.5, 0).setStrokeStyle(1, hex('paperShade'));
    box.add([bg, t]);
    return w;
  }

  private showTooltip(name: string, cx: number, top: number): void {
    const w = this.fillBox(this.tooltip, name.toUpperCase());
    const x = Phaser.Math.Clamp(cx, w / 2 + 2, VIEW_W - w / 2 - 2);
    this.tooltip.setPosition(Math.round(x), Math.max(HUD_H + 2, top - 21)).setVisible(true);
  }

  private toast(message: string): void {
    this.fillBox(this.toastBox, message);
    this.toastBox.setVisible(true);
    this.toastTimer?.remove();
    this.toastTimer = this.time.delayedCall(2200, () => this.toastBox.setVisible(false));
  }

  // ------------------------------------------------------------ HUD and clock

  private buildHud(leader: boolean): void {
    paintTexture(this, 'hud', VIEW_W, HUD_H, (p) => {
      p.rect(0, 0, VIEW_W, HUD_H, 'ink').rect(0, HUD_H - 2, VIEW_W, 1, leader ? 'goldDark' : 'charcoal').rect(0, HUD_H - 1, VIEW_W, 1, 'ink');
    });
    this.add.image(0, 0, 'hud').setOrigin(0);
    this.add.existing(O.label(this, { x: 8, y: 6, s: NATION.toUpperCase(), c: leader ? 'gold' : 'paper' }));
    this.dateText = this.add.existing(O.label(this, { x: VIEW_W / 2 + 60, y: 6, s: ' ', c: 'paperShade', align: 'center' }));
    this.weekText = this.add.existing(O.label(this, { x: VIEW_W - 8, y: 6, s: ' ', c: leader ? 'gold' : 'paperShade', align: 'right' }));
    this.add.existing(O.label(this, { x: VIEW_W - 6, y: VIEW_H - 12, s: '1-4 MINISTRY  L LEADER', c: leader ? 'goldDark' : 'stone', align: 'right' }));
  }

  private nextWeek(): void {
    if (this.week < this.totalWeeks) this.week++;
    this.refreshHud();
  }

  /** Re-renders the date and week, keeping the date centred and the week right-aligned. */
  private refreshHud(): void {
    this.dateText.setText(shortDateLabel(this.week));
    this.dateText.x = Math.round(VIEW_W / 2 + 60 - this.dateText.width / 2);
    this.weekText.setText(this.view === 'leader' ? '212 DAYS IN POWER' : `WEEK ${this.week} OF ${this.totalWeeks}`);
    this.weekText.x = Math.round(VIEW_W - 8 - this.weekText.width);
  }

  // ------------------------------------------------------------ static background

  /** Wall, wainscot, desk with wood grain and lamp light; the vignette is a separate overlay. */
  private paintRoom(t: Theme): void {
    const key = `room-${t.leader ? 'leader' : 'minister'}`;
    paintTexture(this, key, VIEW_W, VIEW_H, (p) => {
      p.rect(0, 0, VIEW_W, WALL_BOTTOM, t.wall);
      for (let x = 8; x < VIEW_W; x += 16) p.rect(x, HUD_H, 1, WALL_BOTTOM - HUD_H - 14, t.wallLine);
      p.dither(0, HUD_H, VIEW_W, 6, t.wallLine);
      p.grain(0, HUD_H, VIEW_W, WALL_BOTTOM - HUD_H - 14, t.wallLine, 0.01, 2);
      p.rect(0, WALL_BOTTOM - 14, VIEW_W, 14, t.wainscot).rect(0, WALL_BOTTOM - 14, VIEW_W, 1, 'ink');
      p.rect(0, WALL_BOTTOM - 13, VIEW_W, 1, t.leader ? 'paper' : 'wall');
      if (t.leader) p.rect(0, WALL_BOTTOM - 9, VIEW_W, 1, 'goldDark');

      p.rect(0, WALL_BOTTOM, VIEW_W, VIEW_H - WALL_BOTTOM, t.desk);
      p.rect(0, WALL_BOTTOM, VIEW_W, 3, t.edge).rect(0, WALL_BOTTOM + 3, VIEW_W, 1, 'ink');
      if (t.leader) p.rect(0, WALL_BOTTOM, VIEW_W, 1, 'paper');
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
      p.ditherEllipse(VIEW_W / 2, 255, 230, 95, 'goldDark', 1);
    });
    if (!this.textures.exists('vignette')) paintTexture(this, 'vignette', VIEW_W, VIEW_H, (p) => p.vignette(VIEW_W, VIEW_H, 'ink'));
  }

  private paintCoffeeRing(): void {
    paintTexture(this, 'coffee-ring', 34, 22, (p) => p.ring(17, 11, 16, 10, 'deskDark', 2));
    this.add.image(400, 302, 'coffee-ring').setOrigin(0);
  }
}
