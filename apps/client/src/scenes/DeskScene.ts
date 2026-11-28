import Phaser from 'phaser';
import { MINISTRY_POSTS, type Ministry } from '@cabinet/shared';
import { VIEW_H, VIEW_W, WEEK_MS } from '../config';
import { paintTexture } from '../art/painter';
import { hex } from '../art/palette';
import * as O from '../art/objects';
import { LEADER_THEME, MINISTER_THEME, type Post, type Theme } from '../art/objects';
import { shortDateLabel } from '../game/calendar';
import { game, type Role } from '../game/game';
import type { PixelText } from '../ui/pixelText';
import { capitalPanel, drawerPanel, managementPanel, phonePanel, statsPanel } from '../ui/panels';
import { ReportView } from '../ui/ReportView';
import { wrap } from '../ui/sheet';

const HUD_H = 22;
const WALL_BOTTOM = 150;

/** Which desk is shown: one of the ministries, or the Great Leader's. */
export type View = Role;

const POST_NAMES: Record<Post, { plate: string; manage: string }> = {
  army: { plate: 'THE ARMY', manage: 'Army management' },
  police: { plate: 'SECRET POLICE', manage: 'Secret Police management' },
  treasury: { plate: 'THE TREASURY', manage: 'Treasury management' },
  propaganda: { plate: 'PROPAGANDA', manage: 'Propaganda management' },
};

/** Merged ministries (3-4 players) share one crowded desk with both machines. */
const MERGED_PLATES: Partial<Record<Ministry, string>> = { force: 'FORCE', wealth: 'WEALTH' };

/** Development keys, single player only: take another post (1-4) or become the Great Leader (L). */
const ROLE_KEYS: Record<string, Role> = { ONE: 'army', TWO: 'police', THREE: 'treasury', FOUR: 'propaganda', L: 'leader' };

/** Anything open over the desk: a panel (style A) or the report view (style C). */
interface Overlay {
  render(): void;
  close(): void;
}

/** An office: the wall, the desk, every object on it and the top bar. */
export class DeskScene extends Phaser.Scene {
  private view: View = 'army';
  private dateText!: PixelText;
  private weekText!: PixelText;
  private coupText!: PixelText;
  private tooltip!: Phaser.GameObjects.Container;
  private toastBox!: Phaser.GameObjects.Container;
  private toastTimer?: Phaser.Time.TimerEvent;
  private overlay: Overlay | null = null;
  private camp?: Phaser.GameObjects.Container;
  /** Live parts of desk objects, updated after every change. */
  private live: { reports?: Phaser.GameObjects.Container; reportBadge?: Phaser.GameObjects.Container; timer?: Phaser.GameObjects.Container; phoneBadge?: Phaser.GameObjects.Container; seal?: Phaser.GameObjects.Container } = {};
  private refreshQueued = false;

  /** True when the desk belongs to a room game (the development keys are off then). */
  private online = false;

  constructor() {
    super('desk');
  }

  init(data?: { online?: boolean }): void {
    if (data?.online !== undefined) this.online = data.online;
  }

  create(): void {
    const g = game;
    this.view = g.myRole;
    this.live = {};
    this.overlay = null;
    this.camp = undefined;
    const leader = this.view === 'leader';
    this.paintRoom(leader ? LEADER_THEME : MINISTER_THEME);
    this.add.image(0, 0, `room-${leader ? 'leader' : 'minister'}`).setOrigin(0);

    if (leader) this.buildLeaderDesk();
    else this.buildMinisterDesk(this.view as Ministry);

    this.add.image(0, 0, 'vignette').setOrigin(0);
    this.buildHud(leader);
    this.tooltip = this.add.container(0, 0).setDepth(100).setVisible(false);
    this.toastBox = this.add.container(VIEW_W / 2, VIEW_H - 20).setDepth(100).setVisible(false);

    for (const [key, role] of Object.entries(this.online ? {} : ROLE_KEYS)) {
      this.input.keyboard?.on(`keydown-${key}`, () => {
        if (!this.overlay && g.campWeeks === 0) g.becomeRole(role);
      });
    }
    this.input.keyboard?.on('keydown-ESC', () => this.overlay?.close());

    const offChange = g.onChange(() => this.queueRefresh());
    const offToast = g.onToast((m) => this.toast(m));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offChange();
      offToast();
    });
    g.start(WEEK_MS);
    this.refresh();
  }

  // ------------------------------------------------------------ layouts

  private buildMinisterDesk(ministry: Ministry): void {
    this.place(O.poster(this), 50, 30, 'Propaganda poster', () => this.toast('Applause is mandatory. And voluntary.'));
    this.place(O.wallChart(this, false), 172, 32, 'State of the nation', () => this.open((close) => statsPanel(this, game, close)));
    this.place(O.portrait(this, game.leaderLook), 286, 26, `Portrait of the Great Leader ${game.leaderName}`, () => this.toast(`Official mood of the people: ${game.ministries.propaganda.mood}% delighted`));
    this.place(O.windowView(this, false), 494, 30, 'Window', () => this.toast('The capital sleeps. Or pretends to.'));
    this.buildSharedDesk(false);
    const manage = (p: Post) => () => this.open((close) => managementPanel(this, game, close, p));
    const posts = MINISTRY_POSTS[ministry];
    if (posts.length === 1) {
      const post = posts[0];
      this.place(O.machine(this, post), 236, 162, POST_NAMES[post].manage, manage(post));
      this.place(O.nameplate(this, false, 'MINISTER OF', POST_NAMES[post].plate), 440, 284, POST_NAMES[post].manage, manage(post));
      return;
    }
    // A crowded desk: the second machine sits on top of the first, lower and to the right.
    const [first, second] = posts;
    this.place(O.machine(this, first), 214, 156, POST_NAMES[first].manage, manage(first));
    this.place(O.machine(this, second), 266, 214, POST_NAMES[second].manage, manage(second));
    this.place(O.nameplate(this, false, 'MINISTER OF', MERGED_PLATES[ministry] ?? ''), 440, 284, 'Nameplate', () => this.toast('Two ministries, one desk, one salary.'));
  }

  private buildLeaderDesk(): void {
    this.place(O.medalBoard(this), 48, 30, 'Medal board', () => this.toast('Medal 41 is being made: for wearing 40 medals'));
    this.place(O.wallChart(this, true), 172, 32, 'State of the nation', () => this.open((close) => statsPanel(this, game, close)));
    this.place(O.mirror(this, game.leaderLook), 286, 24, 'Mirror', () => game.admireMirror());
    this.place(O.windowView(this, true), 478, 30, 'Window', () => this.toast('The people wave. They were told to.'));
    this.buildSharedDesk(true);
    this.place(O.decreeBook(this), 226, 160, 'Decree book', () => this.toast('Decrees come in a later update'));
    const capital = () => this.open((close) => capitalPanel(this, game, close));
    this.live.seal = this.place(O.capitalSeal(this, game.capital), 372, 282, 'Political capital', capital);
    this.add.existing(O.label(this, { x: 400, y: 337, s: 'CAPITAL', c: 'gold', align: 'center' }));
    this.place(O.nameplate(this, true, 'THE GREAT', 'LEADER'), 440, 284, 'Nameplate', () => this.toast('There is only one. You.'));
  }

  /** Objects every desk has: reports, stamp, telephone, ledger and drawer. */
  private buildSharedDesk(leader: boolean): void {
    const reports = () => this.open((close) => new ReportView(this, game, close));
    this.live.reports = this.place(O.reportStack(this, leader), 30, 166, 'Report stack', reports);
    this.live.reportBadge = O.badge(this, 0).setPosition(132, 158);
    this.live.timer = O.timerPlate(this, ' ').setPosition(30, 312);
    this.place(O.stampAndPad(this, leader), 168, 270, 'Stamp', reports);
    this.place(O.telephone(this, leader), 482, 182, 'Telephone', () => this.open((close) => phonePanel(this, game, close)));
    this.live.phoneBadge = O.badge(this, 0).setPosition(584, 176);
    if (!leader) this.paintCoffeeRing();
    this.place(O.drawer(this), 260, 347, 'Secret drawer', () => this.open((close) => drawerPanel(this, game, close)));
    this.place(O.ledger(this), 286, 328, 'Secret ledger', () => this.open((close) => drawerPanel(this, game, close, 2)));
  }

  // ------------------------------------------------------------ interaction

  /**
   * Puts an object on the desk and makes it clickable: on hover it lifts one pixel and
   * shows its name; a click squashes it briefly and runs `onClick`.
   */
  private place(obj: Phaser.GameObjects.Container, x: number, y: number, name: string, onClick: () => void): Phaser.GameObjects.Container {
    obj.setPosition(x, y);
    const zone = this.add.zone(x, y, obj.width, obj.height).setOrigin(0).setInteractive({ useHandCursor: true });
    obj.setData('zone', zone);
    zone.on('pointerover', () => {
      obj.y = y - 1;
      this.showTooltip(name, x + obj.width / 2, y);
    });
    zone.on('pointerout', () => {
      obj.y = y;
      this.tooltip.setVisible(false);
    });
    zone.on('pointerdown', () => {
      this.tooltip.setVisible(false);
      obj.y = y;
      this.tweens.add({ targets: obj, scaleY: 0.96, y: y + obj.height * 0.04, duration: 60, yoyo: true });
      onClick();
    });
    return obj;
  }

  /** Opens a panel or the report view; only one is open at a time. */
  private open(make: (close: () => void) => Overlay): void {
    if (this.overlay || game.campWeeks > 0) return;
    const overlay = make(() => {
      if (this.overlay === overlay) this.overlay = null;
    });
    this.overlay = overlay;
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
    if (this.overlay) return;
    const w = this.fillBox(this.tooltip, name.toUpperCase());
    const x = Phaser.Math.Clamp(cx, w / 2 + 2, VIEW_W - w / 2 - 2);
    this.tooltip.setPosition(Math.round(x), Math.max(HUD_H + 2, top - 21)).setVisible(true);
  }

  private toast(message: string): void {
    if (!this.toastBox?.active) return;
    this.fillBox(this.toastBox, message);
    this.toastBox.setVisible(true);
    this.toastTimer?.remove();
    this.toastTimer = this.time.delayedCall(2600, () => this.toastBox.setVisible(false));
  }

  // ------------------------------------------------------------ live state

  /** Game changes can come in the middle of a click; redraw once, on the next frame. */
  private queueRefresh(): void {
    if (this.refreshQueued) return;
    this.refreshQueued = true;
    this.time.delayedCall(0, () => {
      this.refreshQueued = false;
      this.refresh();
    });
  }

  private refresh(): void {
    const g = game;
    if (g.myRole !== this.view) {
      this.scene.restart();
      return;
    }
    this.refreshHud();

    const top = g.reports[0];
    setLabel(this.live.reports, 1, top ? `REPORT ${top.number}` : 'NO REPORTS');
    setBadge(this.live.reportBadge, g.reports.length);
    setLabel(this.live.timer, 1, top ? `${top.due} WEEK${top.due === 1 ? '' : 'S'} LEFT` : 'DESK IS CLEAR', 62);
    setBadge(this.live.phoneBadge, g.unread.reduce((a, b) => a + b, 0));
    setLabel(this.live.seal, 1, String(g.capital), 28);

    if (g.campWeeks > 0) {
      this.overlay?.close();
      this.showCamp();
    } else if (this.camp) {
      this.camp.destroy();
      this.camp = undefined;
    }
    this.overlay?.render();
  }

  /** The labour camp covers the whole desk until the sentence is over. */
  private showCamp(): void {
    const g = game;
    if (!this.camp) {
      this.camp = this.add.container(0, 0).setDepth(90);
      this.camp.add(this.add.rectangle(0, 0, VIEW_W, VIEW_H, hex('ink')).setOrigin(0).setInteractive());
    }
    while (this.camp.length > 1) this.camp.removeAt(1, true);
    this.camp.add([
      O.label(this, { x: VIEW_W / 2, y: 110, s: 'LABOUR CAMP', size: 40, c: 'red', align: 'center' }),
      O.label(this, { x: VIEW_W / 2, y: 160, s: wrap(g.campReason, 420), c: 'paper', align: 'center' }),
      O.label(this, { x: VIEW_W / 2, y: 230, s: `BACK IN ${g.campWeeks} WEEK${g.campWeeks === 1 ? '' : 'S'}`, role: 'heading', c: 'paperShade', align: 'center' }),
    ]);
  }

  // ------------------------------------------------------------ HUD and clock

  private buildHud(leader: boolean): void {
    paintTexture(this, `hud-${leader ? 'leader' : 'minister'}`, VIEW_W, HUD_H, (p) => {
      p.rect(0, 0, VIEW_W, HUD_H, 'ink').rect(0, HUD_H - 2, VIEW_W, 1, leader ? 'goldDark' : 'charcoal').rect(0, HUD_H - 1, VIEW_W, 1, 'ink');
    });
    this.add.image(0, 0, `hud-${leader ? 'leader' : 'minister'}`).setOrigin(0);
    this.add.existing(O.label(this, { x: 8, y: 6, s: game.nation.toUpperCase(), c: leader ? 'gold' : 'paper' }));
    this.dateText = this.add.existing(O.label(this, { x: VIEW_W / 2 + 60, y: 6, s: ' ', c: 'paperShade', align: 'center' }));
    this.weekText = this.add.existing(O.label(this, { x: VIEW_W - 8, y: 6, s: ' ', c: leader ? 'gold' : 'paperShade', align: 'right' }));
    this.coupText = this.add.existing(O.label(this, { x: 6, y: VIEW_H - 12, s: ' ', c: 'red' }));
    if (!this.online) this.add.existing(O.label(this, { x: VIEW_W - 6, y: VIEW_H - 12, s: '1-4 MINISTRY  L LEADER', c: leader ? 'goldDark' : 'stone', align: 'right' }));
  }

  /** Re-renders the date and week, keeping the date centred and the week right-aligned. */
  private refreshHud(): void {
    const g = game;
    this.dateText.setText(shortDateLabel(g.week));
    this.dateText.x = Math.round(VIEW_W / 2 + 60 - this.dateText.width / 2);
    this.weekText.setText(this.view === 'leader' ? `${g.daysInPower} DAYS IN POWER` : `WEEK ${g.week} OF ${g.totalWeeks}`);
    this.weekText.x = Math.round(VIEW_W - 8 - this.weekText.width);
    this.coupText.setText(g.coup?.weeks != null ? `COUP IN ${g.coup.weeks} WEEK${g.coup.weeks === 1 ? '' : 'S'}` : ' ');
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

/** Replaces the text of a container's label, keeping it centred on `cx` if given. */
function setLabel(c: Phaser.GameObjects.Container | undefined, index: number, text: string, cx?: number): void {
  const t = c?.list[index] as PixelText | undefined;
  if (!t) return;
  t.setText(text);
  if (cx !== undefined) t.x = Math.round(cx - t.width / 2);
}

/** Shows a number on a badge, or hides the badge at zero. */
function setBadge(c: Phaser.GameObjects.Container | undefined, n: number): void {
  if (!c) return;
  c.setVisible(n > 0);
  setLabel(c, 1, String(n), 11);
}
