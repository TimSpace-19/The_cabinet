import Phaser from 'phaser';
import {
  CODE_LENGTH, CODE_LETTERS, DEFAULT_LOOK, ERA_YEARS, LOOK_PARTS, MAX_PLAYERS, MIN_PLAYERS, MINISTRY_NAMES, NATIONS,
  randomLook, type LeaderLook, type PlayerInfo, type RoomView,
} from '@cabinet/shared';
import { VIEW_H, VIEW_W } from '../config';
import { label, type Label } from '../art/objects';
import { paintTexture } from '../art/painter';
import { hex, type Colour } from '../art/palette';
import { FIGURE_H, FIGURE_W, drawLeader } from '../art/leader';
import { game } from '../game/game';
import { net } from '../net';
import { wrap } from '../ui/sheet';

/**
 * The lobby, drawn as official forms on a desk (style A, chosen on the test screen):
 * 146-A to apply (your name, a room code), 146-B to form the cabinet (nation, length,
 * members, the draw) and 146-C for your official portrait.
 */

type Screen = 'apply' | 'room' | 'portrait' | 'rules';
type Field = 'name' | 'code' | 'nation' | null;

const FORM_X = 40, FORM_Y = 14, FORM_W = 400, FORM_H = 322;
const SIDE_X = 468, SIDE_W = 148;
const NAME_KEY = 'cabinet-name';

const ERA_LABELS: Record<number, string> = { 3: '3 YEARS', 6: '6 YEARS', 10: '10 YEARS' };
const ROLE_LABELS = (role: PlayerInfo['role']) => (role === 'leader' ? 'GREAT LEADER' : role ? MINISTRY_NAMES[role].toUpperCase() : '');

export class LobbyScene extends Phaser.Scene {
  private screen: Screen = 'apply';
  private layer?: Phaser.GameObjects.Container;
  private field: Field = 'name';
  private name = localStorage.getItem(NAME_KEY) ?? '';
  private code = (new URLSearchParams(location.search).get('room') ?? '').toUpperCase().slice(0, CODE_LENGTH);
  private nationDraft = '';
  private error = '';
  private busy = false;
  private look: LeaderLook = { ...DEFAULT_LOOK };
  private toastText = '';
  private toastTimer?: Phaser.Time.TimerEvent;
  private cursorOn = true;
  /** The draw animation: which member row is lit, and the draw it belongs to. */
  private drawing: { id: number; lit: number; done: boolean } | null = null;
  /** Whether this tab saw the room before the draw (otherwise it skips the animation). */
  private sawLobby = false;
  private entering = false;

  constructor() {
    super('lobby');
  }

  create(): void {
    this.paintBackground();
    const offView = net.onView((v) => this.onView(v));
    const offLost = net.onLost(() => {
      this.screen = 'apply';
      this.error = 'The connection to the cabinet was lost.';
      this.render();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offView();
      offLost();
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.time.addEvent({ delay: 450, loop: true, callback: () => { this.cursorOn = !this.cursorOn; if (this.field) this.render(); } });

    // A reload during a game puts the player back in the seat.
    this.busy = true;
    void net.resume().then((ok) => {
      this.busy = false;
      if (!ok) this.render();
    });
    this.render();
  }

  // ------------------------------------------------------------ server updates

  private onView(v: RoomView): void {
    const me = v.players.find((p) => p.id === net.myId);
    if (!me) return;
    if (v.phase === 'office') {
      if (this.drawing?.id === v.drawId) return this.render();
      // Watched the lobby until now: play the draw. Back after a reload: straight to the desk.
      if (this.sawLobby) return this.startDrawAnimation(v);
      return this.enterOffice();
    }
    if (this.screen === 'apply') {
      this.screen = 'room';
      this.look = me.look;
      this.field = null;
    }
    this.sawLobby = true;
    this.render();
  }

  private startDrawAnimation(v: RoomView): void {
    const winner = v.players.findIndex((p) => p.role === 'leader');
    const n = v.players.length;
    const steps = 3 * n + winner + 1;
    this.drawing = { id: v.drawId, lit: 0, done: false };
    this.screen = 'room';
    let i = 0;
    const tick = () => {
      if (!this.drawing) return;
      this.drawing.lit = i % n;
      this.render();
      if (i < steps - 1) {
        i++;
        this.time.delayedCall(70 + i * 9, tick);
      } else {
        this.drawing.done = true;
        this.cameras.main.shake(120, 0.006);
        this.render();
      }
    };
    tick();
  }

  /** Hands over to the game the server runs, and opens your desk once your first view arrives. */
  private enterOffice(): void {
    if (this.entering) return;
    this.entering = true;
    game.goOnline((a) => net.act(a));
    game.isHost = () => net.isHost();
    const open = () => {
      this.scene.start('desk', { online: true });
    };
    if (game.ready) return open();
    const off = game.onChange(() => {
      off();
      open();
    });
  }

  // ------------------------------------------------------------ keyboard

  private onKey(e: KeyboardEvent): void {
    if (e.key === 'Tab' && this.screen === 'apply') {
      e.preventDefault();
      this.field = this.field === 'name' ? 'code' : 'name';
      return this.render();
    }
    if (e.key === 'Enter') {
      if (this.screen === 'apply') this.submitApplication();
      else if (this.field === 'nation') this.commitNation();
      return;
    }
    if (!this.field) return;
    if (e.key === 'Escape') {
      this.field = null;
      return this.render();
    }
    const value = this.field === 'name' ? this.name : this.field === 'code' ? this.code : this.nationDraft;
    let next = value;
    if (e.key === 'Backspace') next = value.slice(0, -1);
    else if (e.key.length === 1) next = value + e.key;
    else return;
    if (this.field === 'name') this.name = next.slice(0, 12);
    else if (this.field === 'code') this.code = next.toUpperCase().split('').filter((c) => CODE_LETTERS.includes(c)).join('').slice(0, CODE_LENGTH);
    else this.nationDraft = next.slice(0, 40);
    this.render();
  }

  private submitApplication(): void {
    if (this.busy) return;
    const name = this.name.trim();
    if (!name) {
      this.error = 'Write your name first.';
      this.field = 'name';
      return this.render();
    }
    localStorage.setItem(NAME_KEY, name);
    this.busy = true;
    this.error = '';
    this.render();
    const joining = this.code.length === CODE_LENGTH;
    (joining ? net.join(this.code, name) : net.create(name))
      .catch((err: Error) => {
        this.error = joining ? `Cabinet ${this.code}: ${err.message || 'not found.'}` : `The server did not answer. Is it running?`;
      })
      .finally(() => {
        this.busy = false;
        this.render();
      });
  }

  private commitNation(): void {
    if (this.nationDraft.trim().length >= 3) net.setNation(this.nationDraft.trim());
    this.field = null;
    this.render();
  }

  // ------------------------------------------------------------ drawing helpers

  private text(l: Label): Phaser.GameObjects.Image {
    const t = label(this, l);
    this.layer!.add(t);
    return t;
  }

  private rect(x: number, y: number, w: number, h: number, c: Colour, stroke?: Colour): Phaser.GameObjects.Rectangle {
    const r = this.add.rectangle(x, y, w, h, hex(c)).setOrigin(0);
    if (stroke) r.setStrokeStyle(1, hex(stroke));
    this.layer!.add(r);
    return r;
  }

  private click(x: number, y: number, w: number, h: number, onClick: () => void): void {
    const z = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerdown', onClick);
    this.layer!.add(z);
  }

  /** A paper tag on the right of the desk: the buttons of the lobby. */
  private tag(y: number, h: number, text: string, onClick: (() => void) | null, c: Colour = 'ink'): void {
    const fill: Colour = onClick ? 'paper' : 'paperShade';
    const r = this.rect(SIDE_X, y, SIDE_W, h, fill, 'ink');
    this.text({ x: SIDE_X + SIDE_W / 2, y: y + Math.round((h - (text.includes('\n') ? 25 : 11)) / 2), s: text, c: onClick ? c : 'stone', align: 'center' });
    if (!onClick) return;
    r.setInteractive({ useHandCursor: true });
    r.on('pointerover', () => r.setFillStyle(hex('paperShade')));
    r.on('pointerout', () => r.setFillStyle(hex(fill)));
    r.on('pointerdown', onClick);
  }

  private toast(message: string): void {
    this.toastText = message;
    this.toastTimer?.remove();
    this.toastTimer = this.time.delayedCall(2400, () => {
      this.toastText = '';
      this.render();
    });
    this.render();
  }

  private caret(field: Field): string {
    return this.field === field && this.cursorOn ? '_' : '';
  }

  // ------------------------------------------------------------ screens

  private render(): void {
    this.layer?.destroy();
    this.layer = this.add.container(0, 0);
    this.layer.add(this.add.image(FORM_X, FORM_Y, 'lobby-form').setOrigin(0));
    if (this.screen === 'apply') this.applyForm();
    else if (this.screen === 'portrait') this.portraitForm();
    else if (this.screen === 'rules') this.rulesForm();
    else this.roomForm();
    if (this.toastText) {
      const t = label(this, { x: VIEW_W / 2, y: VIEW_H - 16, s: this.toastText, c: 'paper', align: 'center' });
      this.rect(Math.round(t.x - 6), VIEW_H - 21, Math.ceil(t.width) + 12, 19, 'ink', 'paperShade');
      this.layer.add(t);
    }
  }

  private header(form: string, title: string, right?: string): void {
    this.text({ x: 52, y: 22, s: form, role: 'heading' });
    this.text({ x: 160, y: 22, s: title, c: 'iron' });
    if (right) {
      this.rect(362, 20, 66, 18, 'paper', 'red');
      this.text({ x: 395, y: 24, s: right, role: 'heading', c: 'red', align: 'center' });
    }
  }

  /** A form field: a label, a line, and the text on it; clicking puts the cursor there. */
  private fieldLine(y: number, caption: string, value: string, field: Field, editable: boolean, placeholder = ''): void {
    this.text({ x: 52, y, s: caption, c: 'iron' });
    this.rect(52, y + 38, 376, 1, this.field === field ? 'red' : 'stone');
    const shown = value || (this.field === field ? '' : placeholder);
    this.text({ x: 56, y: y + 22, s: shown.toUpperCase() + this.caret(field), c: value ? 'ink' : 'stone' });
    if (editable) this.click(52, y + 16, 376, 24, () => { this.field = field; if (field === 'nation') this.nationDraft = net.view?.nation ?? ''; this.render(); });
  }

  private applyForm(): void {
    this.header('FORM 146-A', 'APPLICATION FOR A POST');
    this.fieldLine(54, '1. YOUR NAME', this.name, 'name', true, 'CLICK TO WRITE');
    this.fieldLine(112, '2. TO JOIN A CABINET: ITS ROOM CODE', this.code, 'code', true, 'LEAVE EMPTY TO FOUND A NEW ONE');
    this.text({ x: 52, y: 178, s: wrap('Leave the code empty to found a new cabinet, then send its code or invite link to your friends. Voice chat runs on Discord.', 376), c: 'iron' });
    this.text({ x: 52, y: 236, s: 'TAB: NEXT FIELD   ENTER: SUBMIT', c: 'stone' });
    if (this.error) this.text({ x: 52, y: 262, s: wrap(this.error, 376), c: 'red' });
    this.text({ x: 240, y: 312, s: 'TO BE FILLED IN BY THE APPLICANT', c: 'stone', align: 'center' });
    const joining = this.code.length === CODE_LENGTH;
    this.stampArt();
    this.tag(196, 46, this.busy ? 'PLEASE WAIT...' : joining ? `JOIN CABINET\n${this.code}` : 'FOUND A NEW\nCABINET', this.busy ? null : () => this.submitApplication(), 'red');
    this.tag(250, 28, 'HOW TO PLAY', () => { this.screen = 'rules'; this.field = null; this.render(); });
  }

  /** Form 146-0: the whole game on one page, for new players. */
  private rulesForm(): void {
    this.header('FORM 146-0', 'RULES OF THE STATE');
    const rules: [string, string][] = [
      ['THE CABINET', '3-5 friends: one Great Leader, the rest run ministries. Talk on Discord, plot on the phone.'],
      ['THE GOAL', 'Score = your Swiss account + 50 for every week you rule. Get rich, or take the throne.'],
      ['THE COUP', "Invite ministers, count down 6 weeks. Win: joiners loot the Leader and earn 25 a week. Pretenders fight for the Leader."],
      ['THE DANGER', 'Shady deals leave traces: audits mean the labour camp. Too much suspicion and you are purged.'],
      ['THE TIME', 'A week every 5 seconds. Stamp reports before they expire. The era lasts 3, 6 or 10 years.'],
    ];
    let y = 52;
    for (const [head, body] of rules) {
      this.text({ x: 52, y, s: head, role: 'heading', c: 'red' });
      const t = this.text({ x: 52, y: y + 13, s: wrap(body, 376) });
      y += 13 + Math.round(t.height) + 3;
    }
    this.stampArt();
    this.tag(196, 46, 'BACK TO THE\nAPPLICATION', () => { this.screen = net.room ? 'room' : 'apply'; this.render(); }, 'red');
  }

  private roomForm(): void {
    const v = net.view;
    if (!v) return;
    const me = v.players.find((p) => p.id === net.myId);
    const host = !!me?.host && v.phase === 'lobby';
    this.header('FORM 146-B', 'A NEW CABINET', v.code);

    // 1. The nation.
    const nation = this.field === 'nation' ? this.nationDraft : v.nation;
    this.fieldLine(54, '1. NAME OF THE NATION', nation, 'nation', host);
    if (host) {
      this.text({ x: 428, y: 54, s: 'SUGGEST >', c: 'red', align: 'right' });
      this.click(350, 50, 80, 16, () => {
        const i = NATIONS.indexOf(v.nation);
        net.setNation(NATIONS[(i + 1) % NATIONS.length]);
        this.field = null;
      });
    }

    // 2. The length.
    this.text({ x: 52, y: 104, s: '2. LENGTH OF THE GLORIOUS ERA', c: 'iron' });
    ERA_YEARS.forEach((years, i) => {
      const x = 52 + i * 126;
      this.rect(x, 131, 12, 12, 'paper', 'ink');
      if (v.eraYears === years) this.text({ x: x + 2, y: 132, s: 'X', c: 'red' });
      this.text({ x: x + 18, y: 133, s: ERA_LABELS[years], c: v.eraYears === years ? 'ink' : 'iron' });
      if (host) this.click(x, 128, 120, 18, () => net.setEra(years));
    });

    // 3. The members.
    this.text({ x: 52, y: 160, s: `3. MEMBERS OF THE CABINET  (${v.players.length} OF ${MAX_PLAYERS})`, c: 'iron' });
    for (let i = 0; i < MAX_PLAYERS; i++) {
      const p = v.players[i];
      const y = 184 + i * 24;
      this.rect(80, y + 12, 268, 1, 'stone');
      this.text({ x: 56, y, s: `${i + 1}.`, c: 'iron' });
      if (!p) continue;
      const lit = this.drawing && this.drawing.lit === i;
      if (lit) this.rect(78, y - 5, 274, 20, this.drawing!.done ? 'red' : 'rose');
      this.text({ x: 84, y, s: p.name, role: 'heading', c: lit && this.drawing!.done ? 'paper' : 'ink' });
      const drawn = this.drawing?.done && p.role;
      const note = drawn ? ROLE_LABELS(p.role) : [p.id === net.myId ? 'YOU' : '', p.host ? 'HOST' : '', p.test ? 'TEST' : '', p.connected ? '' : 'AWAY'].filter(Boolean).join(' · ') || 'SIGNED';
      this.text({ x: 348, y, s: note, c: lit && this.drawing!.done ? 'paper' : p.host || drawn ? 'red' : 'stone', align: 'right' });
    }
    this.text({ x: 240, y: 312, s: host ? 'TO BE FILLED IN BY THE HOST ONLY' : 'ONLY THE HOST MAY CHANGE THIS FORM', c: 'stone', align: 'center' });

    // The desk on the right: the stamp and the paper tags.
    this.stampArt();
    if (this.drawing?.done) this.tag(196, 46, 'ENTER YOUR\nOFFICE', () => this.enterOffice(), 'red');
    else if (this.drawing) this.tag(196, 46, 'DRAWING...', null);
    else if (host && v.players.length >= MIN_PLAYERS) this.tag(196, 46, 'DRAW THE\nGREAT LEADER', () => net.draw(), 'red');
    else if (host) this.tag(196, 46, `NEED ${MIN_PLAYERS - v.players.length} MORE\nMEMBER${MIN_PLAYERS - v.players.length === 1 ? '' : 'S'}`, null);
    else this.tag(196, 46, 'WAITING FOR\nTHE HOST', null);
    if (!this.drawing) {
      this.tag(250, 28, 'YOUR PORTRAIT', () => { this.screen = 'portrait'; this.field = null; this.render(); });
      this.tag(284, 28, 'COPY INVITE LINK', () => this.copyInvite(v.code));
      if (import.meta.env.DEV && host && v.players.length < MAX_PLAYERS) this.tag(318, 22, 'ADD TEST PLAYERS', () => net.addTestPlayers(), 'steel');
    }
  }

  private copyInvite(code: string): void {
    const link = `${location.origin}${location.pathname}?room=${code}`;
    navigator.clipboard?.writeText(link).then(() => this.toast(`INVITE LINK COPIED: ${link}`), () => this.toast(`ROOM CODE: ${code}`));
  }

  private portraitForm(): void {
    this.header('FORM 146-C', 'OFFICIAL PORTRAIT');
    // The preview, twice the size, in a golden frame.
    const key = `portrait-preview-${JSON.stringify(this.look)}`;
    if (!this.textures.exists(key)) paintTexture(this, key, FIGURE_W, FIGURE_H, (p) => drawLeader(p, 0, 0, this.look));
    this.rect(52, 54, FIGURE_W * 2 + 20, FIGURE_H * 2 + 20, 'gold', 'ink');
    this.rect(58, 60, FIGURE_W * 2 + 8, FIGURE_H * 2 + 8, 'velvet');
    this.layer!.add(this.add.image(62, 64, key).setOrigin(0).setScale(2));
    this.text({ x: 52 + FIGURE_W + 10, y: 240, s: 'YOUR FACE, IF\nYOU EVER RULE', c: 'iron', align: 'center' });

    // One row per part: < option >.
    LOOK_PARTS.forEach((part, i) => {
      const y = 58 + i * 24;
      const options = part.options as readonly string[];
      const current = this.look[part.key];
      const idx = options.indexOf(current);
      this.text({ x: 200, y, s: part.label, c: 'iron' });
      this.rect(290, y - 5, 138, 21, 'paperShade');
      this.text({ x: 359, y, s: current.toUpperCase(), align: 'center' });
      this.text({ x: 296, y, s: '<', c: 'red' });
      this.text({ x: 422, y, s: '>', c: 'red', align: 'right' });
      const set = (d: number) => {
        this.look = { ...this.look, [part.key]: options[(idx + d + options.length) % options.length] };
        net.setLook(this.look);
        this.render();
      };
      this.click(290, y - 5, 40, 21, () => set(-1));
      this.click(388, y - 5, 40, 21, () => set(1));
    });
    this.text({ x: 200, y: 250, s: wrap('This face hangs on every wall, in every office and in the mirror while you are the Great Leader.', 228), c: 'stone' });

    this.stampArt();
    this.tag(196, 46, 'BACK TO THE\nCABINET', () => { this.screen = 'room'; this.render(); }, 'red');
    this.tag(250, 28, 'RANDOM FACE', () => {
      this.look = randomLook();
      net.setLook(this.look);
      this.render();
    });
  }

  // ------------------------------------------------------------ static art

  private stampArt(): void {
    this.layer!.add(this.add.image(SIDE_X, 76, 'lobby-stamp').setOrigin(0));
  }

  private paintBackground(): void {
    paintTexture(this, 'lobby-desk', VIEW_W, VIEW_H, (p) => {
      p.rect(0, 0, VIEW_W, VIEW_H, 'desk');
      let seed = 7;
      const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
      for (let i = 0; i < 300; i++) p.rect(Math.floor(rnd() * VIEW_W), Math.floor(rnd() * VIEW_H), 3 + Math.floor(rnd() * 10), 1, 'deskDark');
      p.ditherEllipse(260, 180, 300, 190, 'goldDark', 1);
    });
    this.add.image(0, 0, 'lobby-desk').setOrigin(0);
    paintTexture(this, 'lobby-form', FORM_W + 3, FORM_H + 3, (p) => {
      p.panel(0, 0, FORM_W, FORM_H, 'paper').grain(2, 2, FORM_W - 4, FORM_H - 4, 'paperShade', 0.03, 9);
      p.rect(12, 28, FORM_W - 24, 1, 'ink').rect(12, 30, FORM_W - 24, 1, 'ink');
      p.hatch(12, 292, FORM_W - 24, 22, 'paperShade', 4);
      p.dropShadow(3, 'ink');
    });
    paintTexture(this, 'lobby-stamp', SIDE_W, 112, (p) => {
      p.panel(18, 74, 112, 22, 'charcoal').panel(14, 94, 120, 16, 'iron');
      p.panel(62, 16, 24, 60, 'velvet').ellipse(74, 12, 22, 11, 'velvet').ring(74, 12, 22, 11, 'ink');
    });
  }
}
