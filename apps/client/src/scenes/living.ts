import Phaser from 'phaser';
import { WEEK_MS, type PlayerView } from '@cabinet/shared';
import { VIEW_H, VIEW_W } from '../config';
import { paintTexture } from '../art/painter';
import { hex } from '../art/palette';
import { dayPhase, paintWindow, type Weather, type WindowState } from '../art/window';
import { WEEKS_PER_MONTH, monthOf } from '../game/calendar';
import type { Game } from '../game/game';
import { play } from '../ui/sound';

/**
 * The desk reflecting the game: the window (time of day, season, weather, the square), and
 * the desk itself reacting to you: riches, suspicion, a coup you are in, traces.
 */

const RICH = 1000;
const VERY_RICH = 3000;
const SUSPECTED = 60;
const MESSY = 4;
const VERY_MESSY = 7;

/** Where the extra objects go on each desk. */
const SPOTS = {
  minister: { pen: [298, 286], cigar: [440, 244], cup: [398, 290] },
  leader: { pen: [292, 292], cigar: [450, 250], cup: null },
} as const;

/** Seasons by month: snow in winter, rain often in autumn, sometimes in spring. */
function weatherFor(week: number): Weather {
  const m = monthOf(week);
  const roll = (week * 7919) % 3;
  if (m === 11 || m <= 1) return 'snow';
  if (m >= 8 && m <= 10) return roll < 2 ? 'rain' : 'clear';
  if (m >= 2 && m <= 4) return roll === 0 ? 'rain' : 'clear';
  return 'clear';
}

export class LivingDesk {
  private readonly leader: boolean;
  private windowKey = '';
  private frame = 0;
  private weekStarted = 0;
  private lastWeek = -1;
  private pen: Phaser.GameObjects.Image;
  private cigar: Phaser.GameObjects.Image;
  private cup?: Phaser.GameObjects.Container;
  private ripple?: Phaser.Tweens.Tween;
  private rippleRing?: Phaser.GameObjects.Image;
  private shadow: Phaser.GameObjects.Image;
  private flicker: Phaser.GameObjects.Rectangle;
  private papers: Phaser.GameObjects.Image[] = [];
  private suspected = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly g: Game,
    private readonly windowImage: Phaser.GameObjects.Image,
    windowPos: { x: number; y: number },
    private readonly phone: Phaser.GameObjects.Container | undefined,
  ) {
    this.leader = g.isLeader;
    const spots = this.leader ? SPOTS.leader : SPOTS.minister;
    paintArt(scene);
    this.pen = scene.add.image(spots.pen[0], spots.pen[1], 'gold-pen').setOrigin(0).setVisible(false);
    this.cigar = scene.add.image(spots.cigar[0], spots.cigar[1], 'cigar-box').setOrigin(0).setVisible(false);
    if (spots.cup) {
      this.cup = scene.add.container(spots.cup[0], spots.cup[1], [scene.add.image(0, 0, 'coffee-cup').setOrigin(0)]);
      this.rippleRing = scene.add.image(13, 6, 'coffee-ripple').setVisible(false);
      this.cup.add(this.rippleRing);
    }
    // A watcher outside the window, only when the Leader suspects you.
    this.shadow = scene.add.image(windowPos.x + (this.leader ? 22 : 6), windowPos.y + 46, 'window-shadow').setOrigin(0).setVisible(false);
    // The lamp flickers over everything but the panels (depth 40 < 50).
    this.flicker = scene.add.rectangle(0, 0, VIEW_W, VIEW_H, hex('ink')).setOrigin(0).setAlpha(0).setDepth(40);
    const spill = [[150, 336, -0.12], [196, 340, 0.08], [520, 338, 0.1], [566, 334, -0.06]] as const;
    this.papers = spill.map(([x, y, r]) => scene.add.image(x, y, 'spilled-paper').setOrigin(0).setRotation(r).setVisible(false));

    // Time of day and rain move on their own between the weekly updates.
    scene.time.addEvent({ delay: 400, loop: true, callback: () => { this.frame ^= 1; this.refreshWindow(); } });
    scene.time.addEvent({ delay: 2400, loop: true, callback: () => this.ringPhone() });
    this.scheduleFlicker();
  }

  private knownReports: Set<number> | null = null;

  /** A new report arrives: a sheet slides in from the left onto the stack. */
  private slideReports(v: PlayerView): void {
    const ids = new Set(v.reports.map((r) => r.id));
    const fresh = this.knownReports ? v.reports.filter((r) => !this.knownReports!.has(r.id)) : [];
    this.knownReports = ids;
    if (!fresh.length) return;
    play('paper');
    const sheet = this.scene.add.image(-60, 150, 'spilled-paper').setOrigin(0).setRotation(-0.3).setDepth(30);
    this.scene.tweens.add({
      targets: sheet, x: 46, y: 190, rotation: 0.02, duration: 380, ease: 'Quad.out',
      onComplete: () => this.scene.tweens.add({ targets: sheet, alpha: 0, duration: 200, onComplete: () => sheet.destroy() }),
    });
  }

  private lastUnread = -1;
  private lastClicks = -1;

  /** The phone rings when something new arrives; a tapped line clicks. */
  private phoneSounds(v: PlayerView): void {
    const unread = this.g.unreadTotal;
    const clicks = v.lines.reduce((n, l) => n + l.messages.filter((m) => m.from === 'sys' && m.text.includes('click')).length, 0);
    if (this.lastUnread >= 0 && unread > this.lastUnread) play('phone-ring');
    if (this.lastClicks >= 0 && clicks > this.lastClicks) play('line-click', 0.3);
    this.lastUnread = unread;
    this.lastClicks = clicks;
  }

  /** Called after every change of the game view. */
  update(v: PlayerView): void {
    this.slideReports(v);
    this.phoneSounds(v);
    if (v.week !== this.lastWeek) {
      this.lastWeek = v.week;
      this.weekStarted = this.scene.time.now;
    }
    this.pen.setVisible(v.ledger >= RICH);
    this.cigar.setVisible(v.ledger >= VERY_RICH);
    this.suspected = !this.leader && v.suspicion >= SUSPECTED && v.campWeeks === 0;
    this.shadow.setVisible(this.suspected);
    this.papers.forEach((p, i) => p.setVisible(v.traces >= (i < 2 ? MESSY : VERY_MESSY)));
    this.setRipple(this.g.coupWeeks != null);
    this.refreshWindow();
  }

  private refreshWindow(): void {
    const v = this.g.view;
    if (!v) return;
    // Between ticks the day keeps moving, so dawn and dusk glide instead of jumping weekly.
    const sinceTick = v.paused || this.g.frozen ? 0 : Math.min(1, (this.scene.time.now - this.weekStarted) / WEEK_MS);
    const state: WindowState = {
      phase: this.g.devPhase ?? dayPhase((v.week + sinceTick) / WEEKS_PER_MONTH),
      weather: weatherFor(v.week),
      frame: this.frame,
      ...v.square,
      statue: this.g.leaderLook,
    };
    const key = paintWindow(this.scene, this.leader, state);
    if (key !== this.windowKey) {
      this.windowKey = key;
      this.windowImage.setTexture(key);
    }
  }

  /** Coffee trembles while a coup you are in counts down. */
  private setRipple(on: boolean): void {
    if (!this.rippleRing) return;
    if (on && !this.ripple) {
      this.rippleRing.setVisible(true);
      this.ripple = this.scene.tweens.add({ targets: this.rippleRing, scale: { from: 0.4, to: 1 }, alpha: { from: 1, to: 0 }, duration: 700, repeat: -1 });
    } else if (!on && this.ripple) {
      this.ripple.stop();
      this.ripple = undefined;
      this.rippleRing.setVisible(false);
    }
  }

  /** Unread messages make the telephone rattle now and then. */
  private ringPhone(): void {
    if (!this.phone || !this.g.view || this.g.unreadTotal === 0) return;
    const x = this.phone.x;
    this.scene.tweens.add({ targets: this.phone, x: x + 1, duration: 40, yoyo: true, repeat: 5, onComplete: () => (this.phone!.x = x) });
  }

  /** Under suspicion the lamp stutters at random moments. */
  private scheduleFlicker(): void {
    this.scene.time.delayedCall(Phaser.Math.Between(250, 1600), () => {
      if (this.suspected) {
        this.flicker.setAlpha(Phaser.Math.FloatBetween(0.15, 0.35));
        this.scene.time.delayedCall(Phaser.Math.Between(50, 140), () => this.flicker.setAlpha(0));
      }
      this.scheduleFlicker();
    });
  }
}

/** The extra desk objects, painted once. */
function paintArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('gold-pen')) return;
  paintTexture(scene, 'gold-pen', 40, 12, (p) => {
    p.line(2, 10, 34, 2, 'ink', 4).line(3, 9, 33, 2, 'gold', 2).px(5, 8, 'paper');
    p.rect(30, 1, 6, 3, 'goldDark').px(36, 1, 'ink');
    p.dropShadow(2, 'ink');
  });
  paintTexture(scene, 'cigar-box', 34, 22, (p) => {
    p.panel(0, 4, 30, 16, 'deskDark').panel(2, 2, 26, 6, 'velvet').rect(10, 3, 10, 3, 'gold');
    p.rect(4, 0, 20, 3, 'olive').px(24, 1, 'red');
    p.dropShadow(2, 'ink');
  });
  paintTexture(scene, 'coffee-cup', 30, 22, (p) => {
    p.ellipse(13, 13, 13, 8, 'paper').ring(13, 13, 13, 8, 'ink');
    p.ellipse(13, 7, 12, 5, 'paperShade').ring(13, 7, 12, 5, 'ink').ellipse(13, 7, 10, 3, 'deskDark');
    p.ring(26, 11, 3, 4, 'paper', 2);
    p.dropShadow(2, 'ink');
  });
  paintTexture(scene, 'coffee-ripple', 20, 6, (p) => p.ring(10, 3, 9, 2, 'desk'));
  paintTexture(scene, 'window-shadow', 26, 46, (p) => {
    p.rect(6, 0, 14, 7, 'ink').rect(2, 6, 22, 3, 'ink').ellipse(13, 15, 6, 7, 'ink').rect(0, 22, 26, 24, 'ink');
  });
  paintTexture(scene, 'spilled-paper', 44, 30, (p) => {
    p.panel(0, 0, 40, 26, 'paper').grain(2, 2, 36, 22, 'paperShade', 0.04, 5);
    for (let i = 0; i < 4; i++) p.rect(5, 6 + i * 5, i === 3 ? 18 : 30, 1, 'paperShade');
    p.dropShadow(2, 'ink');
  });
}
