import Phaser from 'phaser';
import { MINISTRY_POSTS, SCORE_PER_WEEK_AS_COMRADE, SCORE_PER_WEEK_AS_LEADER, type Ministry } from '@cabinet/shared';
import { VIEW_H, VIEW_W } from '../config';
import { paintTexture } from '../art/painter';
import { hex } from '../art/palette';
import * as O from '../art/objects';
import { LEADER_THEME, MINISTER_THEME, type Post, type Theme } from '../art/objects';
import { shortDateLabel } from '../game/calendar';
import { game, type Role } from '../game/game';
import type { PixelText } from '../ui/pixelText';
import { briefingPanel, capitalPanel, decreePanel, drawerPanel, managementPanel, medalPanel, phonePanel, statsPanel } from '../ui/panels';
import { ReportView } from '../ui/ReportView';
import { LivingDesk } from './living';
import { seenNews, showNewspaper } from '../ui/newspaper';
import { nextSoundLevel, play, preload, soundLabel } from '../ui/sound';
import { paintWindow } from '../art/window';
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

/** The clock turns red for the last year of the era. */
const LAST_YEAR = 52;
/** Banners as the era runs out: weeks left, title, line. */
const ERA_WARNINGS: [number, string, string][] = [
  [52, 'ONE YEAR LEFT', 'The glorious era ends in a year. Make your move.'],
  [13, 'THREE MONTHS LEFT', 'Only the Swiss account counts at the end: wire your cash to Zurich in time.'],
  [4, 'THE FINAL MONTH', 'Last chance for a coup. Or to hide your money.'],
  [1, 'THE LAST WEEK', 'History is about to be written. By the winners.'],
];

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
  /** The clock in red, for the last year of the era. */
  private lateText!: PixelText;
  private coupText!: PixelText;
  private tooltip!: Phaser.GameObjects.Container;
  private toastBox!: Phaser.GameObjects.Container;
  private toastTimer?: Phaser.Time.TimerEvent;
  private overlay: Overlay | null = null;
  /** The newspaper on the desk right now. */
  private paper?: Phaser.GameObjects.Container;
  private camp?: Phaser.GameObjects.Container;
  private holiday?: Phaser.GameObjects.Container;
  private results?: Phaser.GameObjects.Container;
  private overlayBanner?: Phaser.GameObjects.Container;
  /** Live parts of desk objects, updated after every change. */
  private live: { phone?: Phaser.GameObjects.Container; reports?: Phaser.GameObjects.Container; reportBadge?: Phaser.GameObjects.Container; timer?: Phaser.GameObjects.Container; phoneBadge?: Phaser.GameObjects.Container; seal?: Phaser.GameObjects.Container; book?: Phaser.GameObjects.Container } = {};
  private refreshQueued = false;
  private window?: Phaser.GameObjects.Container;
  private living?: LivingDesk;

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
    // Opened without a room (?desk): the rules run in this tab with test players.
    if (!this.online) g.goOffline();
    this.view = g.myRole;
    this.live = {};
    this.overlay = null;
    this.camp = undefined;
    this.holiday = undefined;
    this.results = undefined;
    const leader = this.view === 'leader';
    this.paintRoom(leader ? LEADER_THEME : MINISTER_THEME);
    this.add.image(0, 0, `room-${leader ? 'leader' : 'minister'}`).setOrigin(0);

    if (leader) this.buildLeaderDesk();
    else this.buildMinisterDesk(this.view as Ministry);

    this.living = new LivingDesk(this, g, this.window!.list[0] as Phaser.GameObjects.Image, { x: this.window!.x, y: this.window!.y }, this.live.phone);
    this.add.image(0, 0, 'vignette').setOrigin(0);
    this.buildHud(leader);
    this.tooltip = this.add.container(0, 0).setDepth(100).setVisible(false);
    this.toastBox = this.add.container(VIEW_W / 2, VIEW_H - 20).setDepth(100).setVisible(false);

    for (const [key, role] of Object.entries(this.online ? {} : ROLE_KEYS)) {
      this.input.keyboard?.on(`keydown-${key}`, () => {
        if (!this.overlay && g.view.campWeeks === 0) g.becomeRole(role);
      });
    }
    this.input.keyboard?.on('keydown-ESC', () => this.overlay?.close());

    const offChange = g.onChange(() => this.queueRefresh());
    const offToast = g.onToast((m) => this.toast(m));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offChange();
      offToast();
    });
    this.refresh();
    const seenKey = `cabinet-briefed-${g.myRole}`;
    if (!sessionStorage.getItem(seenKey) && g.view.campWeeks === 0 && !g.view.over) {
      sessionStorage.setItem(seenKey, '1');
      this.time.delayedCall(500, () => this.open((close) => briefingPanel(this, g, close)));
    }
  }

  // ------------------------------------------------------------ layouts

  private buildMinisterDesk(ministry: Ministry): void {
    this.place(O.poster(this), 50, 30, 'Propaganda poster', () => this.toast('Applause is mandatory. And voluntary.'));
    this.place(O.wallChart(this, false), 172, 32, 'State of the nation', () => this.open((close) => statsPanel(this, game, close)));
    this.place(O.portrait(this, game.leaderLook), 286, 26, `Portrait of the Great Leader ${game.leaderName}`, () => this.toast(`Official mood of the people: ${game.view.official.mood}% delighted`));
    this.window = this.place(this.makeWindow(false), 494, 30, 'Window', () => this.toast('The capital sleeps. Or pretends to.'));
    this.buildSharedDesk(false);
    const manage = (p: Post) => () => this.open((close) => managementPanel(this, game, close, p));
    const briefing = () => this.open((close) => briefingPanel(this, game, close));
    const posts = MINISTRY_POSTS[ministry];
    if (posts.length === 1) {
      const post = posts[0];
      this.place(O.machine(this, post), 236, 162, POST_NAMES[post].manage, manage(post));
      this.place(O.nameplate(this, false, 'MINISTER OF', POST_NAMES[post].plate), 440, 284, 'Your sealed orders', briefing);
      return;
    }
    // A crowded desk: the second machine sits on top of the first, lower and to the right.
    const [first, second] = posts;
    this.place(O.machine(this, first), 214, 156, POST_NAMES[first].manage, manage(first));
    this.place(O.machine(this, second), 266, 214, POST_NAMES[second].manage, manage(second));
    this.place(O.nameplate(this, false, 'MINISTER OF', MERGED_PLATES[ministry] ?? ''), 440, 284, 'Your sealed orders', briefing);
  }

  private buildLeaderDesk(): void {
    this.place(O.medalBoard(this), 48, 30, 'Medal board', () => this.open((close) => medalPanel(this, game, close)));
    this.place(O.wallChart(this, true), 172, 32, 'State of the nation', () => this.open((close) => statsPanel(this, game, close)));
    this.place(O.mirror(this, game.leaderLook), 286, 24, 'Mirror', () => game.act({ t: 'mirror' }));
    this.window = this.place(this.makeWindow(true), 478, 30, 'Window', () => this.toast('The people wave. They were told to.'));
    this.buildSharedDesk(true);
    this.live.book = this.place(O.decreeBook(this), 226, 160, 'Decree book', () => this.open((close) => decreePanel(this, game, close)));
    const capital = () => this.open((close) => capitalPanel(this, game, close));
    this.live.seal = this.place(O.capitalSeal(this, game.view.capital ?? 0), 372, 282, 'Political capital', capital);
    this.add.existing(O.label(this, { x: 400, y: 337, s: 'CAPITAL', c: 'gold', align: 'center' }));
    this.place(O.nameplate(this, true, 'THE GREAT', 'LEADER'), 440, 284, 'Your sealed orders', () => this.open((close) => briefingPanel(this, game, close)));
  }

  /** Objects every desk has: reports, stamp, telephone, ledger and drawer. */
  private buildSharedDesk(leader: boolean): void {
    const reports = () => this.open((close) => new ReportView(this, game, close));
    this.live.reports = this.place(O.reportStack(this, leader), 30, 166, 'Report stack', reports);
    this.live.reportBadge = O.badge(this, 0).setPosition(132, 158);
    this.live.timer = O.timerPlate(this, ' ').setPosition(30, 312);
    this.place(O.stampAndPad(this, leader), 168, 270, 'Stamp', reports);
    this.live.phone = this.place(O.telephone(this, leader), 482, 182, 'Telephone', () => this.open((close) => phonePanel(this, game, close)));
    this.live.phoneBadge = O.badge(this, 0).setPosition(584, 176);
    this.place(O.drawer(this), 260, 347, 'Secret drawer', () => this.open((close) => drawerPanel(this, game, close)));
    this.place(O.ledger(this), 286, 328, 'Swiss account', () => this.open((close) => drawerPanel(this, game, close, 2)));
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
    if (this.overlay || game.view.campWeeks > 0 || game.view.paused || game.view.over) return;
    const overlay = make(() => {
      if (this.overlay === overlay) this.overlay = null;
      // A decrees paper may have been waiting for the desk to be clear.
      if (this.sys.isActive()) this.queueRefresh();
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
    if (this.overlay || this.camp || this.holiday || this.results) return;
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

    const v = g.view;
    this.living?.update(v);
    // Front pages one at a time, oldest first: the next comes when this one is put down.
    // A coup stops everything; the decrees paper waits until no panel is open.
    const paper = v.papers.find((p) => p.id > seenNews());
    if (paper && !this.paper?.active && (paper.kind !== 'decrees' || !this.overlay)) {
      this.overlay?.close();
      this.paper = showNewspaper(this, g, paper);
      this.paper.once(Phaser.GameObjects.Events.DESTROY, () => { if (this.sys.isActive()) this.queueRefresh(); });
    }
    const top = v.reports[0];
    setLabel(this.live.reports, 1, top ? `REPORT ${top.number}` : 'NO REPORTS');
    setBadge(this.live.reportBadge, v.reports.length);
    setLabel(this.live.timer, 1, top ? `${top.due} WEEK${top.due === 1 ? '' : 'S'} LEFT` : 'DESK IS CLEAR', 62);
    setBadge(this.live.phoneBadge, g.unreadTotal);
    setLabel(this.live.seal, 1, String(v.capital ?? 0), 28);
    // The open book shows the Leader's newest decree: one waiting to print, or the last printed.
    if (this.live.book) {
      const waiting = v.draftDecrees?.at(-1);
      const printed = v.papers.filter((p) => p.kind === 'decrees' && p.about === v.me && p.decrees?.length).at(-1)?.decrees?.at(-1);
      const latest = waiting ?? printed;
      setLabel(this.live.book, 1, latest ? 'DECREE' : 'DECREE 1', 57);
      // The page holds five lines; a longer decree ends in dots.
      const lines = latest ? wrap(`${latest}.`, 88).split('\n') : ['TUESDAY IS', 'RENAMED IN', 'HONOUR OF', 'THE GREAT', 'LEADER.'];
      if (lines.length > 5) lines.splice(4, lines.length, `${lines[4]}...`);
      setLabel(this.live.book, 2, lines.join('\n'));
    }

    if (v.over || v.campWeeks > 0 || v.paused) this.tooltip.setVisible(false);
    if (v.over) {
      this.overlay?.close();
      this.showResults();
      return;
    }
    if (v.campWeeks > 0) {
      this.overlay?.close();
      this.showCamp();
    } else if (this.camp) {
      this.camp.destroy();
      this.camp = undefined;
    }
    this.showHoliday(v.paused);
    this.eraWarnings();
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
      O.label(this, { x: VIEW_W / 2, y: 160, s: wrap(g.view.campReason, 420), c: 'paper', align: 'center' }),
      O.label(this, { x: VIEW_W / 2, y: 230, s: `BACK IN ${g.view.campWeeks} WEEK${g.view.campWeeks === 1 ? '' : 'S'}`, role: 'heading', c: 'paperShade', align: 'center' }),
    ]);
  }

  /** The host paused the clock: a banner over everything, and only the host can lift it. */
  private showHoliday(on: boolean): void {
    if (!on) {
      this.holiday?.destroy();
      this.holiday = undefined;
      return;
    }
    if (this.holiday) return;
    this.overlay?.close();
    if (!this.textures.exists('dim')) paintTexture(this, 'dim', VIEW_W, VIEW_H, (p) => p.dither(0, 0, VIEW_W, VIEW_H, 'ink'));
    const host = game.isHost();
    this.holiday = this.add.container(0, 0, [
      this.add.image(0, 0, 'dim').setOrigin(0).setInteractive(),
      this.add.rectangle(0, 140, VIEW_W, 76, hex('ink')).setOrigin(0).setStrokeStyle(1, hex('gold')),
      O.label(this, { x: VIEW_W / 2, y: 152, s: 'THE NATION IS ON HOLIDAY', size: 40, c: 'gold', align: 'center' }),
      O.label(this, { x: VIEW_W / 2, y: 196, s: host ? 'CLICK HERE TO GET BACK TO WORK' : 'WAITING FOR THE HOST', c: 'paperShade', align: 'center' }),
    ]).setDepth(95);
    if (host) {
      const z = this.add.zone(0, 140, VIEW_W, 76).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => game.act({ t: 'pause', on: false }));
      this.holiday.add(z);
    }
  }

  /** The era is over: scores, and every secret revealed. */
  private showResults(): void {
    const v = game.view;
    if (this.results || !v.scores) return;
    if (!this.textures.exists('dim')) paintTexture(this, 'dim', VIEW_W, VIEW_H, (p) => p.dither(0, 0, VIEW_W, VIEW_H, 'ink'));
    const c = this.add.container(0, 0).setDepth(96);
    c.add(this.add.rectangle(0, 0, VIEW_W, VIEW_H, hex('ink')).setOrigin(0).setInteractive());
    c.add(O.label(this, { x: VIEW_W / 2, y: 16, s: 'THE GLORIOUS ERA IS OVER', size: 40, c: 'gold', align: 'center' }));
    c.add(O.label(this, { x: 24, y: 64, s: 'FINAL SCORES', role: 'heading', c: 'paper' }));
    c.add(O.label(this, { x: 24, y: 82, s: 'NAME', c: 'stone' }));
    c.add(O.label(this, { x: 196, y: 82, s: 'SWISS', c: 'stone', align: 'right' }));
    c.add(O.label(this, { x: 262, y: 82, s: 'LEADER', c: 'stone', align: 'right' }));
    c.add(O.label(this, { x: 330, y: 82, s: 'SCORE', c: 'stone', align: 'right' }));
    v.scores.forEach((sc, i) => {
      const y = 100 + i * 18;
      const col = i === 0 ? 'gold' : sc.id === v.me ? 'paper' : 'paperShade';
      c.add(O.label(this, { x: 24, y, s: `${i + 1}. ${sc.name}${sc.id === v.me ? ' *' : ''}`, c: col }));
      c.add(O.label(this, { x: 196, y, s: sc.swiss.toLocaleString('en'), c: col, align: 'right' }));
      c.add(O.label(this, { x: 262, y, s: `${sc.weeksAsLeader} WK`, c: col, align: 'right' }));
      c.add(O.label(this, { x: 330, y, s: sc.score.toLocaleString('en'), c: col, align: 'right' }));
    });
    c.add(O.label(this, { x: 24, y: 210, s: wrap(`Score = Swiss account + ${SCORE_PER_WEEK_AS_LEADER} for every week as Great Leader + ${SCORE_PER_WEEK_AS_COMRADE} for every week as a comrade of the revolution (debts at home count against you). * = you.`, 300), c: 'stone' }));
    c.add(O.label(this, { x: 356, y: 64, s: 'SECRETS OF THE ERA', role: 'heading', c: 'paper' }));
    const secrets = v.secrets?.length ? v.secrets.slice(-12) : ['Nobody betrayed anybody. Suspicious.'];
    c.add(O.label(this, { x: 340, y: 84, s: secrets.map((t) => wrap(t, 280)).join('\n'), c: 'paperShade' }));
    // The decrees of the era (the latest few, whoever signed them).
    const decrees = (v.decreeLog ?? []).map((d) => wrap(`${game.name(d.leader)}: ${d.title}`, 300).split('\n')).flat().slice(-6);
    if (decrees.length) {
      c.add(O.label(this, { x: 24, y: 250, s: 'DECREES OF THE ERA', role: 'heading', c: 'paper' }));
      c.add(O.label(this, { x: 24, y: 268, s: decrees.join('\n'), c: 'paperShade' }));
    }
    this.results = c;
  }

  // ------------------------------------------------------------ HUD and clock

  private buildHud(leader: boolean): void {
    paintTexture(this, `hud-${leader ? 'leader' : 'minister'}`, VIEW_W, HUD_H, (p) => {
      p.rect(0, 0, VIEW_W, HUD_H, 'ink').rect(0, HUD_H - 2, VIEW_W, 1, leader ? 'goldDark' : 'charcoal').rect(0, HUD_H - 1, VIEW_W, 1, 'ink');
    });
    this.add.image(0, 0, `hud-${leader ? 'leader' : 'minister'}`).setOrigin(0);
    this.add.existing(O.label(this, { x: 8, y: 6, s: game.view.nation.toUpperCase(), c: leader ? 'gold' : 'paper' }));
    this.dateText = this.add.existing(O.label(this, { x: VIEW_W / 2 + 60, y: 6, s: ' ', c: 'paperShade', align: 'center' }));
    this.weekText = this.add.existing(O.label(this, { x: VIEW_W - 8, y: 6, s: ' ', c: leader ? 'gold' : 'paperShade', align: 'right' }));
    this.lateText = this.add.existing(O.label(this, { x: VIEW_W - 8, y: 6, s: ' ', c: 'red', align: 'right' }));
    this.coupText = this.add.existing(O.label(this, { x: 6, y: VIEW_H - 12, s: ' ', c: 'red' }));
    if (!this.online) this.add.existing(O.label(this, { x: VIEW_W - 6, y: VIEW_H - 12, s: '1-4 MINISTRY  L LEADER', c: leader ? 'goldDark' : 'stone', align: 'right' }));
    // One sound setting: 100%, 50%, off. Sounds load after the first click (browser rule).
    const sound = this.add.existing(O.label(this, { x: 150, y: VIEW_H - 12, s: soundLabel(), c: leader ? 'goldDark' : 'stone' }));
    sound.setInteractive({ useHandCursor: true }).on('pointerdown', () => sound.setText(nextSoundLevel()));
    this.input.once('pointerdown', () => preload());
    if (game.isHost()) {
      const pause = this.add.existing(O.label(this, { x: 392, y: VIEW_H - 12, s: 'PAUSE', c: leader ? 'goldDark' : 'stone' }));
      pause.setInteractive({ useHandCursor: true }).on('pointerdown', () => game.act({ t: 'pause', on: true }));
    }
  }

  /** Re-renders the date and week, keeping the date centred and the week right-aligned. */
  private refreshHud(): void {
    const g = game;
    const v = g.view;
    this.dateText.setText(shortDateLabel(v.week));
    this.dateText.x = Math.round(VIEW_W / 2 + 60 - this.dateText.width / 2);
    // In the last year the clock turns red and counts down.
    const left = v.totalWeeks - v.week;
    const late = left <= LAST_YEAR;
    const days = `${v.weeksAsLeader * 7} DAYS IN POWER`;
    this.weekText.setVisible(!late).setText(this.view === 'leader' ? days : `WEEK ${v.week} OF ${v.totalWeeks}`);
    this.weekText.x = Math.round(VIEW_W - 8 - this.weekText.width);
    this.lateText.setVisible(late).setText(`${this.view === 'leader' ? `${v.weeksAsLeader * 7} DAYS · ` : ''}${left} WEEK${left === 1 ? '' : 'S'} LEFT`);
    this.lateText.x = Math.round(VIEW_W - 8 - this.lateText.width);
    const weeks = g.coupWeeks;
    this.coupText.setText(weeks != null ? `COUP IN ${weeks} WEEK${weeks === 1 ? '' : 'S'}` : ' ');
  }

  /**
   * As the era runs out, a banner says so, once per milestone (kept per tab, so a reload
   * does not repeat it). After a reload only the latest milestone passed is shown.
   */
  private eraWarnings(): void {
    const v = game.view;
    if (v.over || this.overlayBanner) return;
    const left = v.totalWeeks - v.week;
    const due = ERA_WARNINGS.filter(([weeks]) => left <= weeks && left > 0 && v.totalWeeks > weeks);
    const unseen = due.filter(([weeks]) => !sessionStorage.getItem(`cabinet-era-${v.me}-${weeks}`));
    if (!unseen.length) return;
    for (const [weeks] of due) sessionStorage.setItem(`cabinet-era-${v.me}-${weeks}`, '1');
    const [, title, line] = unseen[unseen.length - 1];
    play('stamp');
    const banner = this.add.container(0, 0, [
      this.add.rectangle(0, 132, VIEW_W, 84, hex('ink')).setOrigin(0).setStrokeStyle(2, hex('red')),
      O.label(this, { x: VIEW_W / 2, y: 144, s: title, size: 40, c: 'red', align: 'center' }),
      O.label(this, { x: VIEW_W / 2, y: 190, s: line, c: 'paperShade', align: 'center' }),
    ]).setDepth(94).setAlpha(0);
    this.overlayBanner = banner;
    this.tweens.chain({
      targets: banner,
      tweens: [
        { alpha: 1, duration: 200 },
        { alpha: 1, duration: 2600 },
        { alpha: 0, duration: 400, onComplete: () => { banner.destroy(); this.overlayBanner = undefined; } },
      ],
    });
  }

  /** The window object: its first image is swapped as the day, weather and square change. */
  private makeWindow(leader: boolean): Phaser.GameObjects.Container {
    const v = game.view;
    const key = paintWindow(this, leader, { phase: 'night', weather: 'clear', frame: 0, ...v.square, statue: game.leaderLook });
    const c = this.add.container(0, 0, [this.add.image(0, 0, key).setOrigin(0)]);
    c.setSize(leader ? 128 : 96, 100);
    return c;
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
