import Phaser from 'phaser';
import { HITS_PER_ORE, SWING_MS } from '@cabinet/shared';
import { VIEW_H, VIEW_W } from '../config';
import { label } from '../art/objects';
import { HOLLOW_STAGES, MINE, notchDepth, paintMine } from '../art/mine';
import { hex } from '../art/palette';
import type { PixelText } from './pixelText';
import { wrap } from './sheet';
import { play } from './sound';

/** The foreman on the loudspeaker. */
const FOREMAN = [
  'THE QUOTA LOVES YOU',
  'ORE IS FREEDOM',
  'DIG FASTER. THE NATION IS WATCHING',
  'EVERY ORE IS A SMILE FOR THE LEADER',
  'REST IS A BOURGEOIS INVENTION',
  'YOUR PICKAXE HAS BEEN PROMOTED',
  'THE MINE HAS NEVER BEEN HAPPIER',
  'SING WHILE YOU DIG. NOT THAT SONG',
  'THIS ROCK WAS ALSO DISLOYAL',
];

export interface MineState {
  ore: number;
  quota: number;
  /** Weeks until the guards let you go anyway. */
  weeks: number;
  reason: string;
}

/**
 * The labour camp as a mine: Space or a click swings the pickaxe; every HITS_PER_ORE hits
 * break one ore loose and call `onOre` (the desk sends it to the server). A swing takes
 * SWING_MS, so hammering faster does not help; holding Space does not repeat.
 */
export class MineView {
  readonly root: Phaser.GameObjects.Container;
  private readonly keys: ReturnType<typeof paintMine>;
  private readonly worker: Phaser.GameObjects.Image;
  private readonly rock: Phaser.GameObjects.Image;
  private readonly crack: Phaser.GameObjects.Image;
  private readonly count: PixelText;
  private readonly guards: PixelText;
  private readonly reason: PixelText;
  private readonly foreman: PixelText;
  private readonly pile: Phaser.GameObjects.Image[] = [];
  /** Dark plate behind the foreman's line, so it reads on the cobbles. */
  private readonly plate: Phaser.GameObjects.Rectangle;
  /** Where each changing text is anchored, so it stays centred or right-aligned. */
  private readonly anchors = new Map<PixelText, { x: number; align: 'left' | 'center' | 'right' }>();
  private hits = 0;
  /** How deep the notch is: the strike point and the worker move in by this much. */
  private depth = 0;
  private shaking?: Phaser.Time.TimerEvent;
  private ore = 0;
  private quota = 1;
  private busy = false;
  private line = 0;
  /** The browser's own key event: Phaser's key queue can drop a press whose key-up comes in the same frame. */
  /** Off while the nation is on holiday: the server would not count the ore. */
  enabled = true;
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.code !== 'Space') return;
    e.preventDefault();
    if (!e.repeat) this.hit();
  };

  constructor(private readonly scene: Phaser.Scene, private readonly onOre: () => void) {
    this.keys = paintMine(scene);
    this.root = scene.add.container(0, 0);
    this.root.add(scene.add.image(0, 0, this.keys.bg).setOrigin(0));
    this.rock = scene.add.image(MINE.rock.x, MINE.rock.y, this.keys.rocks[0]).setOrigin(0);
    this.crack = scene.add.image(MINE.rock.x, MINE.rock.y, this.keys.cracks[0]).setOrigin(0).setVisible(false);
    this.worker = scene.add.image(MINE.worker.x, MINE.worker.y, this.keys.up).setOrigin(0);
    this.root.add([this.rock, this.crack, this.worker]);
    // Torch flames flicker between two frames.
    const flames = MINE.torches.map((t) => scene.add.image(t.x, t.y + 2, this.keys.flames[0]).setOrigin(0.5, 1));
    this.root.add(flames);
    const flicker = scene.time.addEvent({ delay: 140, loop: true, callback: () => {
      for (const f of flames) if (Math.random() < 0.6) f.setTexture(this.keys.flames[Math.random() < 0.5 ? 0 : 1]);
    } });
    this.root.once(Phaser.GameObjects.Events.DESTROY, () => flicker.remove());
    this.plate = scene.add.rectangle(0, 0, 1, 1, hex('ink'), 0.75).setOrigin(0);
    this.root.add(this.plate);

    const t = (l: Parameters<typeof label>[1]) => {
      const text = label(scene, l);
      this.anchors.set(text, { x: l.x, align: l.align ?? 'left' });
      this.root.add(text);
      return text;
    };
    t({ x: 24, y: 14, s: 'LABOUR CAMP · MINE No. 1620', role: 'heading', c: 'rose' });
    t({ x: 141, y: 74, s: 'QUOTA', role: 'heading', c: 'paper', align: 'center' });
    this.count = t({ x: 141, y: 94, s: '0 / 50', size: 40, c: 'gold', align: 'center' });
    this.foreman = t({ x: 590, y: 114, s: '', c: 'paperShade', align: 'right' });
    this.guards = t({ x: 616, y: 14, s: '', c: 'paperShade', align: 'right' });
    t({ x: 141, y: 132, s: 'SPACE OR CLICK: DIG', c: 'paper', align: 'center' });
    this.reason = t({ x: 12, y: MINE.band + 8, s: '', c: 'paperShade' });
    this.say();

    // Clicks anywhere dig (and keep the desk below from getting them).
    const zone = scene.add.zone(0, 0, VIEW_W, VIEW_H).setOrigin(0).setInteractive();
    zone.on('pointerdown', () => this.hit());
    this.root.add(zone);
    window.addEventListener('keydown', this.onKey);
    this.root.once(Phaser.GameObjects.Events.DESTROY, () => window.removeEventListener('keydown', this.onKey));
  }

  /** The server's numbers. Ore already dug here but not yet counted there is kept. */
  update(s: MineState): void {
    this.ore = Math.max(this.ore, s.ore);
    this.quota = s.quota || this.quota;
    this.setCount();
    this.align(this.guards, `THE GUARDS FORGET YOU IN ${s.weeks} WEEK${s.weeks === 1 ? '' : 'S'}`);
    this.reason.setText(wrap(s.reason, VIEW_W - 24));
  }

  destroy(): void {
    this.root.destroy();
  }

  private get strikeX(): number {
    return MINE.strike.x + this.depth;
  }

  private hit(): void {
    if (!this.enabled || this.busy || this.ore >= this.quota) return;
    this.busy = true;
    play('stamp');
    this.worker.setTexture(this.keys.down);
    this.shake();
    this.chips();
    this.scene.time.delayedCall(SWING_MS / 2, () => this.worker.setTexture(this.keys.up));
    this.scene.time.delayedCall(SWING_MS, () => (this.busy = false));
    if (++this.hits < HITS_PER_ORE) {
      this.crack.setTexture(this.keys.cracks[Math.min(this.hits, 3) - 1]).setVisible(true);
      return;
    }
    this.hits = 0;
    this.crack.setVisible(false);
    this.ore++;
    this.setCount();
    this.fly();
    if (this.ore % 5 === 0) this.say();
    this.onOre();
  }

  /** The face trembles under the blow and settles back exactly where it belongs. */
  private shake(): void {
    this.shaking?.remove(false);
    this.rock.x = MINE.rock.x + 2;
    this.crack.x = MINE.rock.x + this.depth + 2;
    this.shaking = this.scene.time.delayedCall(60, () => {
      this.rock.x = MINE.rock.x;
      this.crack.x = MINE.rock.x + this.depth;
    });
  }

  /** Three chips of stone jump off the rock. */
  private chips(): void {
    for (let i = 0; i < 3; i++) {
      const c = this.scene.add.rectangle(this.strikeX, MINE.strike.y, 2, 2, hex('stone')).setOrigin(0);
      this.root.add(c);
      this.scene.tweens.add({
        targets: c, x: this.strikeX - 6 - Math.random() * 18, y: MINE.strike.y - 10 + Math.random() * 30,
        alpha: 0, duration: 260, ease: 'Quad.easeOut', onComplete: () => c.destroy(),
      });
    }
  }

  /** A lump of ore arcs into the cart. */
  private fly(): void {
    const lump = this.scene.add.image(this.strikeX, MINE.strike.y - 4, this.keys.lump).setOrigin(0.5);
    this.root.add(lump);
    const tx = MINE.cart.x + 10 + Math.random() * (MINE.cart.w - 20);
    const ty = MINE.cart.y - 3 - Math.min(10, Math.floor(this.pile.length / 8)) * 2;
    const top = Math.min(MINE.strike.y, ty) - 50;
    this.scene.tweens.add({ targets: lump, x: tx, duration: 420 });
    this.scene.tweens.add({
      targets: lump, y: top, duration: 210, ease: 'Quad.easeOut',
      onComplete: () => this.scene.tweens.add({
        targets: lump, y: ty, duration: 210, ease: 'Quad.easeIn',
        onComplete: () => {
          this.pile.push(lump);
          if (this.pile.length > 60) this.pile.shift()!.destroy();
        },
      }),
    });
  }

  private say(): void {
    const s = FOREMAN[this.line++ % FOREMAN.length];
    this.align(this.foreman, `"${s}"`);
    this.plate.setPosition(this.foreman.x - 5, this.foreman.y - 1).setSize(this.foreman.width + 10, this.foreman.height + 2);
  }

  private setCount(): void {
    this.align(this.count, `${Math.min(this.ore, this.quota)} / ${this.quota}`);
    // The notch in the face deepens as the quota fills; new cracks start at its bottom.
    const stage = Math.min(HOLLOW_STAGES, Math.floor((this.ore / this.quota) * (HOLLOW_STAGES + 1)));
    this.rock.setTexture(this.keys.rocks[stage]);
    // The prisoner steps into the notch to keep reaching the rock.
    this.depth = notchDepth(stage);
    this.crack.x = MINE.rock.x + this.depth;
    this.worker.x = MINE.worker.x + this.depth;
  }

  /** Changes a text and keeps it centred or right-aligned where it was placed. */
  private align(t: PixelText, s: string): void {
    const a = this.anchors.get(t)!;
    t.setText(s);
    t.x = Math.round(a.align === 'center' ? a.x - t.width / 2 : a.align === 'right' ? a.x - t.width : a.x);
  }
}
