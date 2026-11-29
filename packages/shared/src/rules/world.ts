import type { LeaderLook } from '../look';
import { MINISTRY_POSTS, type EraYears, type Ministry, type Post, type Role } from '../posts';
import { DIRTY_DEALS, MANAGEMENT, ORDERS, type Order } from './actions';
import { ministryInfo } from './content';
import { CARDS, cardById, deskCards, effectLine, fillText, type Desk, type Effect, type ReportCard, type StampChoice, type TextContext } from './reports';
import type {
  Answer, ChatMessage, CoupView, GameAction, LedgerEntry, LineView, MinistryStats, News, PlayerView, Reading, Report, SeenAnswer,
} from './view';

/**
 * The whole game and its rules, with no drawing and no network: the server runs one World
 * per room (and the single-player desk runs one in the browser). Players act through
 * `act`, time passes through `tick`, and each player sees the world through `viewFor`.
 */

export const WEEKS_PER_YEAR = 52;
export const SCORE_PER_WEEK_AS_LEADER = 50;
/** Comrades of the revolution: joiners of a winning coup, paid while their Leader rules. */
export const SCORE_PER_WEEK_AS_COMRADE = 25;
/** A labour camp sentence: dig the ore to get out, or wait for the guards to forget you. */
export type Sentence = 'short' | 'harsh';
/** Ore to dig, and weeks before the guards release you anyway (a week is 5 s: 2 and 4 minutes). */
export const CAMP_SENTENCES: Record<Sentence, { ore: number; weeks: number }> = {
  short: { ore: 50, weeks: 24 },
  harsh: { ore: 80, weeks: 48 },
};
/** Pickaxe hits for one ore, and how long a swing takes (the client counts hits). */
export const HITS_PER_ORE = 4;
export const SWING_MS = 300;
/** Below this many tanks the Army brings 1 less to a coup. */
export const TANKS_NEEDED = 150;
/** A parade this ready hides coups: no "party" rumours reach the Leader. It fades every week. */
export const PARADE_HIDES = 80;
export const PARADE_FADE = 2;
/** While the official mood is this high, the Leader gets 1 extra capital every 8 weeks. It slips every week. */
export const MOOD_PAYS = 99;
export const MOOD_SLIP = 0.1;
/** The Leader's informants guess each minister's suspicion within this many points. */
export const SUSPICION_NOISE = 15;
/** THE DAILY TRUTH prints the Leader's decrees every this many weeks (half a year). */
export const DECREE_WEEKS = 26;
export const MAX_DECREES = 3;
export const DECREE_LETTERS = 40;
export const NOTHING_TO_ADD = 'THE GREAT LEADER HAS NOTHING TO ADD. ALL IS WELL.';
/** The chance that a minister gets a report about carrying out a freshly printed decree. */
const DECREE_REPORT_CHANCE = 0.4;
/** A repeated Leader order costs double if the last one was this recent (paranoia tax). */
const PARANOIA_WEEKS = 12;
const PURGE_AT = 85;
/** Calm-down actions repeated within this many weeks work half as well each time. */
export const FADE_WEEKS = 12;
/** A fallen Leader loses this share of the Swiss account (all cash in the safe is looted). */
export const LOOT_SWISS = 0.25;
/** Cash wired to Zurich loses this share to the bank's fee. Bringing money home is free. */
export const WIRE_FEE = 0.1;
/** Weeks a wire takes, either way. */
export const WIRE_WEEKS = 1;
/** Wires at least this big show up in the Treasury's bank report (sender unknown). */
export const WIRE_SEEN = 200;
/**
 * The weekly skim, straight from the state budget into the Swiss account. A minister's skim
 * leaves a trace every `traceEvery` weeks (the Leader's sours the real mood instead), and a
 * greedy one harms their ministry every 4 weeks.
 */
export const SKIM_LEVELS = [
  { name: 'OFF', perWeek: 0, traceEvery: 0 },
  { name: 'QUIET', perWeek: 15, traceEvery: 4 },
  { name: 'GREEDY', perWeek: 40, traceEvery: 2 },
] as const;
/** The Leader's FREEZE order: needs this many traces, takes this share, blocks wires this long. */
export const FREEZE_TRACES = 3;
export const FREEZE_SHARE = 0.2;
export const FREEZE_WEEKS = 12;
/**
 * Medals the Great Leader pins on ministers. A decorated minister who stays loyal adds the
 * rank's defence against every coup; one who joins a coup has it torn off in public.
 */
export const MEDAL_RANKS = [
  { name: 'BRONZE', cost: 2, defence: 1 },
  { name: 'SILVER', cost: 4, defence: 2 },
  { name: 'GOLD', cost: 7, defence: 3 },
] as const;
export const MEDAL_LETTERS = 32;
/** Names for a Leader who cannot think of one. */
export const MEDAL_NAMES = [
  'ORDER OF THE GOLDEN TURNIP', 'HERO OF THE FIVE-YEAR PLAN', 'STAR OF ETERNAL APPLAUSE', 'ORDER OF THE LOYAL MOUSTACHE',
  'MEDAL FOR NOT ASKING', 'CROSS OF THE FULL GRANARY', 'ORDER OF THE STEADY HAND', 'BADGE OF CORRECT OPINIONS',
];
/** A statement from the Swiss bank arrives this often. */
export const STATEMENT_WEEKS = 4;
export const BANK_NAME = 'BANQUE DES ALPES';

/** Final score: the Swiss account, debts at home, the weeks on the throne and as a comrade. */
export function scoreOf(p: { swiss: number; cash: number; weeksAsLeader: number; weeksAsComrade?: number }): number {
  return p.swiss + Math.min(0, p.cash) + p.weeksAsLeader * SCORE_PER_WEEK_AS_LEADER + (p.weeksAsComrade ?? 0) * SCORE_PER_WEEK_AS_COMRADE;
}

/** What the Leader's informants say about a minister: suspicion plus their hidden error. */
export function readingOf(suspicion: number, noise: number): Reading {
  const seen = suspicion + noise;
  return seen >= 70 ? 'shifty' : seen >= 40 ? 'nervous' : 'calm';
}
/** Refusing or reporting someone you owe pays them back this much. */
export const FAVOUR_PRICE = 150;
const MAX_REPORTS = 9;

export interface Seat {
  id: string;
  name: string;
  role: Role;
  look: LeaderLook;
  test: boolean;
}

export interface WorldSetup {
  nation: string;
  eraYears: EraYears;
  players: Seat[];
}

export interface PlayerState extends Seat {
  connected: boolean;
  /** Cash in the safe at home: all earnings land here, all spending comes from here (may go into debt). */
  cash: number;
  /** The Swiss account: safe from the camp, only 25% lost in a palace loot. Only this counts at the end. */
  swiss: number;
  /** Money on its way to Zurich or back home. */
  wires: Wire[];
  /** Weekly skim level (index into SKIM_LEVELS). */
  skim: number;
  /** Skimmed since the last audit: an audit or freeze that catches you takes it back from Zurich. */
  skimmed: number;
  /** Weeks the Swiss account stays frozen (no wires either way). */
  frozenWeeks: number;
  /** The medal the current Leader pinned on this minister, if any. */
  medal: Medal | null;
  traces: number;
  suspicion: number;
  campWeeks: number;
  campReason: string;
  /** Ore dug in the labour camp, and the ore that sets you free (0 outside the camp). */
  ore: number;
  quota: number;
  weeksAsLeader: number;
  /** The Leader this player helped crown by really joining their coup (paid while they rule). */
  comradeOf: string | null;
  weeksAsComrade: number;
  /** Hidden error in the Leader's reading of this minister (±SUSPICION_NOISE, redrawn every 4 weeks). */
  noise: number;
  log: LedgerEntry[];
  reports: HeldReport[];
  /** Shuffled card ids still to draw, per set of desks ('army+shared'). */
  decks: Record<string, string[]>;
  /** How often each card has been drawn this era. */
  seen: Record<string, number>;
  /** Strength added to this player's own coup by stamps (-2..+2). */
  backing: number;
  /** Follow-ups and sent cards waiting to land (when their week comes or the stack has room). */
  pending: { card: string; week: number; sender?: string }[];
  favours: Record<string, 'owes' | 'forced'>;
  files: Set<string>;
  /** The player this one (as Secret Police) listens to. */
  tapping: string | null;
}

export interface Medal {
  name: string;
  /** Index into MEDAL_RANKS. */
  rank: number;
  week: number;
}

export interface Wire {
  amount: number;
  to: 'swiss' | 'cash';
  /** The week it arrives. */
  week: number;
}

/** A report on a player's stack: the card and how long it has left. */
export interface HeldReport {
  id: number;
  number: number;
  card: string;
  due: number;
  /** Player id of whoever sent it from another desk. */
  sender?: string;
  /** The decree a decree card is about. */
  decree?: string;
}

interface Line {
  id: string;
  kind: 'cabinet' | 'private' | 'group';
  /** Player ids; empty for the cabinet line (everyone). */
  members: string[];
  name: string;
  messages: ChatMessage[];
}

interface Coup {
  id: string;
  instigator: string;
  answers: Record<string, Answer>;
  weeks: number | null;
  lineId: string | null;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The posts a card is about (its placeholders and who its stamps aim at). */
const aboutPosts = (c: ReportCard): (Post | 'leader')[] => [
  ...[...`${c.body} ${c.note ?? ''}`.matchAll(/\{(army|police|treasury|propaganda)\}/g)].map((m) => m[1] as Post),
  ...c.choices.flatMap((ch) => (ch.effects.on ? [ch.effects.on.post] : [])),
];

export class World {
  nation: string;
  week = 0;
  totalWeeks: number;
  paused = false;
  over = false;
  players: PlayerState[];
  ministries: MinistryStats = {
    army: { tanks: 212, loyalty: 64, divisions: 1, parade: 40 },
    police: { files: 3, realMood: 41 },
    treasury: { budget: 5400, inflation: 3, leak: 0 },
    propaganda: { mood: 99.8, election: 146, headline: 'RECORD HARVEST!' },
  };
  capital = 5;
  oathWeeks = 0;
  /** The Leader's extra coup defence from stamps (0..2). */
  guard = 0;
  /** Week of the last successful coup (tanks stay on the square for a while). */
  lastCoupWeek = -1;
  /** The latest front pages, oldest first (at most 3). */
  papers: News[] = [];
  /** The Leader's decrees for the next paper. Text only: they change no rule. */
  draftDecrees: string[] = [];
  decreeLog: { leader: string; title: string; week: number }[] = [];
  /** The latest decrees paper ministers may still react to, and how each did (true: applaud). */
  private votePaper: number | null = null;
  private votes: Record<string, boolean> = {};
  /** Week each Leader order was last given (for the paranoia tax). */
  lastOrder: Record<string, number> = {};
  lines: Line[] = [];
  coups: Coup[] = [];
  /** Big wires the central bank noticed, newest first (the Treasury sees them, not who sent them). */
  bankWires: { week: number; amount: number; to: 'swiss' | 'cash' }[] = [];
  /** Things kept secret until the end of the era. */
  secrets: string[] = [];

  /** Messages for one player ('all' for everyone): the host shows them as toasts. */
  onNotice: (to: string, text: string) => void = () => {};
  private lastRead = new Map<string, number>();
  /** `${player}|${action}` → the week it can be used again. */
  private readyAt = new Map<string, number>();
  /** `${player}|${action}` → weeks a fading action was used. */
  private usedAt = new Map<string, number[]>();
  private refused = false;

  /** An action that could not be done: its message is shown, but it does not use up its turn. */
  refuse(message: string): string {
    this.refused = true;
    return message;
  }

  /** Weeks left before a player may repeat an action (0 = ready). */
  waitFor(id: string, key: string): number {
    return Math.max(0, (this.readyAt.get(`${id}|${key}`) ?? 0) - this.week);
  }

  /** Runs an action unless it is still waiting; a done action waits `weeks` before the next. */
  private limited(me: PlayerState, key: string, weeks: number, run: () => string): string {
    const left = this.waitFor(me.id, key);
    if (left > 0) return `Not so fast. Again in ${left} week${left === 1 ? '' : 's'}.`;
    this.refused = false;
    const said = run();
    if (!this.refused) this.readyAt.set(`${me.id}|${key}`, this.week + weeks);
    return said;
  }
  private nextReportId = 1;
  private nextCoupId = 1;

  constructor(setup: WorldSetup, private readonly rnd: () => number = Math.random) {
    this.nation = setup.nation;
    this.totalWeeks = setup.eraYears * WEEKS_PER_YEAR;
    this.players = setup.players.map((s) => ({
      ...s, connected: true, cash: 0, swiss: 0, wires: [], skim: 0, skimmed: 0, frozenWeeks: 0, medal: null, traces: 0, suspicion: 20, campWeeks: 0, campReason: '', ore: 0, quota: 0,
      weeksAsLeader: 0, comradeOf: null, weeksAsComrade: 0, noise: 0, log: [], reports: [], decks: {}, seen: {}, backing: 0, pending: [], favours: {}, files: new Set(), tapping: null,
    }));
    for (const p of this.players) p.noise = this.drawNoise();
    for (const p of this.players) for (let i = 0; i < 3; i++) this.addReport(p, this.draw(p), 4);
    this.lines.push({ id: 'cabinet', kind: 'cabinet', members: [], name: 'CABINET LINE', messages: [{ from: 'sys', text: `The cabinet of ${this.nation} is in session.` }] });
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i].id, b = this.players[j].id;
        this.lines.push({ id: `p:${a}:${b}`, kind: 'private', members: [a, b], name: '', messages: [] });
      }
    }
  }

  /** A fresh error for the Leader's reading of one minister. */
  private drawNoise(): number {
    return Math.round((this.rnd() * 2 - 1) * SUSPICION_NOISE);
  }

  // ------------------------------------------------------------ who is who

  player(id: string | undefined): PlayerState | undefined {
    return this.players.find((p) => p.id === id);
  }

  get leader(): PlayerState | undefined {
    return this.players.find((p) => p.role === 'leader');
  }

  ministers(): PlayerState[] {
    return this.players.filter((p) => p.role !== 'leader');
  }

  postsOf(p: PlayerState): Post[] {
    return p.role === 'leader' ? [] : MINISTRY_POSTS[p.role as Ministry];
  }

  /** The minister who runs a post (or undefined if nobody does, e.g. the Leader's old one). */
  holderOf(post: Post): PlayerState | undefined {
    return this.players.find((p) => this.postsOf(p).includes(post));
  }

  // ------------------------------------------------------------ small helpers for rules

  /** Cash in or out of the safe at home. Spending may leave a debt; debts count against the score. */
  money(p: PlayerState, amount: number, what?: string): void {
    p.cash += amount;
    if (what) p.log.unshift({ week: this.week, what, amount });
  }

  /** Money straight into (or out of) the Swiss account. */
  swissMoney(p: PlayerState, amount: number, what: string): void {
    p.swiss = Math.max(0, p.swiss + amount);
    p.log.unshift({ week: this.week, what, amount, swiss: true });
  }

  /** Cash a camp or a palace loot can take (never a debt). */
  home(p: PlayerState): number {
    return Math.max(0, p.cash);
  }

  /** Everything a player owns, wherever it is (for the riches on the desk). */
  wealth(p: PlayerState): number {
    return p.cash + p.swiss + p.wires.reduce((sum, w) => sum + w.amount, 0);
  }

  /** Sends cash to Zurich (all of it, minus the fee) or brings Swiss money home. Arrives in WIRE_WEEKS. */
  wire(me: PlayerState, to: 'swiss' | 'cash', amount: number): string {
    if (me.frozenWeeks > 0) return this.refuse(`Your Swiss account is frozen for ${me.frozenWeeks} more weeks`);
    const from = to === 'swiss' ? this.home(me) : me.swiss;
    amount = Math.min(Math.floor(amount), from);
    if (amount <= 0) return this.refuse(to === 'swiss' ? 'No cash in the safe to send' : 'Your Swiss account is empty');
    let arrives = amount;
    if (to === 'swiss') {
      const fee = Math.round(amount * WIRE_FEE);
      arrives = amount - fee;
      this.money(me, -amount, 'wired to Zurich');
      if (fee) me.log[0].what = `wired to Zurich (fee ${fee})`;
    } else {
      this.swissMoney(me, -amount, 'brought home');
    }
    me.wires.push({ amount: arrives, to, week: this.week + WIRE_WEEKS });
    if (amount >= WIRE_SEEN) this.bankReport(me, amount, to);
    return to === 'swiss'
      ? `${arrives} leave in a diplomatic bag. Zurich next week`
      : `${arrives} are on their way home in a suitcase. Next week`;
  }

  /** The central bank notices big wires: the Treasury sees them (sender unknown), a police tap sees who. */
  private bankReport(sender: PlayerState, amount: number, to: 'swiss' | 'cash'): void {
    const where = to === 'swiss' ? 'to Zurich' : 'from Zurich';
    this.bankWires.unshift({ week: this.week, amount, to });
    if (this.bankWires.length > 12) this.bankWires.pop();
    const treasury = this.holderOf('treasury');
    if (treasury && treasury !== sender && treasury.campWeeks === 0) this.notice(treasury, `The central bank reports a wire of ${amount} ${where}. Sender unknown.`);
    for (const p of this.players) {
      if (p.tapping === sender.id) this.notice(p, `Your tap: ${sender.name} arranged a wire of ${amount} ${where}.`);
    }
  }

  /** Wires that arrive this week, statements, and the weekly skim. */
  private bank(p: PlayerState): void {
    for (const w of p.wires.filter((x) => x.week <= this.week)) {
      p.wires.splice(p.wires.indexOf(w), 1);
      if (w.to === 'swiss') this.swissMoney(p, w.amount, 'arrived in Zurich');
      else this.money(p, w.amount, 'suitcase from Zurich');
    }
    if (p.frozenWeeks > 0 && --p.frozenWeeks === 0) this.notice(p, `${BANK_NAME}: your account is open again.`);
    const level = SKIM_LEVELS[p.skim] ?? SKIM_LEVELS[0];
    if (level.perWeek > 0 && p.campWeeks === 0) {
      const treasury = this.ministries.treasury;
      const take = Math.min(level.perWeek, Math.max(0, treasury.budget));
      if (take > 0) {
        treasury.budget -= take;
        treasury.leak += take;
        p.swiss += take;
        if (p.role !== 'leader') p.skimmed += take;
      }
      if (this.week % level.traceEvery === 0) {
        if (p.role === 'leader') this.ministries.police.realMood = clamp(this.ministries.police.realMood - 1, 0, 100);
        else this.trace(p, 1);
      }
      if (level.name === 'GREEDY' && this.week % 4 === 0) this.greedHarms(p);
    }
    if (this.week % STATEMENT_WEEKS === 0 && (p.swiss > 0 || p.skim > 0)) {
      this.notice(p, `Your statement from ${BANK_NAME}: ${p.swiss.toLocaleString('en')}${p.frozenWeeks ? ' (frozen)' : ''}.`);
    }
  }

  /**
   * Caught by an audit or a freeze: everything skimmed since the last audit goes back out of
   * the Swiss account (as much as is left) into the Leader's.
   */
  private clawBack(t: PlayerState, leader: PlayerState): number {
    const back = Math.min(t.skimmed, t.swiss);
    t.skimmed = 0;
    if (back > 0) {
      this.swissMoney(t, -back, 'skim found by the auditors');
      this.swissMoney(leader, back, `skim taken back from ${t.name}`);
      this.secrets.push(`The auditors took back ${back.toLocaleString('en')} that ${t.name} had skimmed.`);
    }
    return back;
  }

  /** A greedy skim shows in the ministry it comes from. */
  private greedHarms(p: PlayerState): void {
    const m = this.ministries;
    const posts = this.postsOf(p);
    if (posts.includes('army')) m.army.loyalty = clamp(m.army.loyalty - 3, 0, 100);
    if (posts.includes('police')) m.police.realMood = clamp(m.police.realMood - 2, 0, 100);
    if (posts.includes('treasury')) m.treasury.inflation += 1;
    if (posts.includes('propaganda')) m.propaganda.mood = Math.round((m.propaganda.mood - 0.5) * 10) / 10;
  }

  /**
   * A calm-down action's effect: halved for every earlier use within FADE_WEEKS
   * (6, 3, 2, 1, 0), so cleaning up is not a free routine.
   */
  fading(me: PlayerState, key: string, base: number): number {
    const k = `${me.id}|${key}`;
    const recent = (this.usedAt.get(k) ?? []).filter((wk) => this.week - wk < FADE_WEEKS);
    recent.push(this.week);
    this.usedAt.set(k, recent);
    return Math.round(base / 2 ** (recent.length - 1));
  }

  trace(p: PlayerState, n: number): void {
    p.traces = clamp(p.traces + n, 0, 10);
  }

  suspect(p: PlayerState, n: number): void {
    if (p.role === 'leader') return;
    p.suspicion = clamp(p.suspicion + n, 0, 100);
  }

  notice(to: PlayerState | 'all', text: string): void {
    this.onNotice(to === 'all' ? 'all' : to.id, text);
  }

  /** Writes a line on a phone line. Taps make the speakers hear a click now and then. */
  say(lineId: string, from: string, text: string): void {
    const line = this.lines.find((l) => l.id === lineId);
    if (!line) return;
    line.messages.push({ from, text: text.slice(0, 160) });
    if (line.messages.length > 80) line.messages.shift();
    if (from !== 'sys' && line.kind !== 'cabinet' && this.isTapped(line) && this.rnd() < 0.3) {
      line.messages.push({ from: 'sys', text: '· click · the line crackles ·' });
    }
  }

  private isTapped(line: Line): boolean {
    return this.players.some((p) => p.tapping && line.members.includes(p.tapping) && !line.members.includes(p.id));
  }

  // ------------------------------------------------------------ reports

  /** The decks a player draws from: their posts (or the Leader's desk) and the shared one. */
  desksOf(p: PlayerState): Desk[] {
    return [...(p.role === 'leader' ? ['leader' as const] : this.postsOf(p)), 'shared'];
  }

  /**
   * The next card for a player. Each set of desks has its own shuffled deck; a new deck puts
   * the cards seen least often first, so no card comes back before the others have.
   */
  draw(p: PlayerState): string {
    const desks = this.desksOf(p);
    const key = desks.join('+');
    let deck = p.decks[key];
    if (!deck?.length) {
      const own: (Post | 'leader')[] = this.postsOf(p);
      const pool = desks.flatMap((d) => deskCards(d)).filter((c) => c.desk !== 'shared' || !aboutPosts(c).some((x) => own.includes(x)));
      const order = new Map(pool.map((c) => [c.id, (p.seen[c.id] ?? 0) + this.rnd()]));
      deck = p.decks[key] = pool.map((c) => c.id).sort((a, b) => order.get(b)! - order.get(a)!);
    }
    // A deck kept from an earlier post may hold shared cards seen since on another desk:
    // take the least-seen card left (the shuffled order breaks ties).
    let pick = deck.length - 1;
    for (let i = deck.length - 2; i >= 0; i--) if ((p.seen[deck[i]] ?? 0) < (p.seen[deck[pick]] ?? 0)) pick = i;
    const [id] = deck.splice(pick, 1);
    p.seen[id] = (p.seen[id] ?? 0) + 1;
    return id;
  }

  /** Puts a card on a player's stack; false when the stack is full. */
  private addReport(p: PlayerState, card: string, extraWeeks = 2, sender?: string, decree?: string): boolean {
    if (p.reports.length >= MAX_REPORTS) return false;
    const id = this.nextReportId++;
    p.reports.push({ id, number: 4400 + id, card, due: cardById(card).due + extraWeeks, ...(sender ? { sender } : {}), ...(decree ? { decree } : {}) });
    return true;
  }

  /** Test screens only: puts a given card on top of a player's stack. */
  devPutReport(playerId: string, card: string, sender?: string): void {
    const p = this.player(playerId);
    if (!p) return;
    this.addReport(p, card, 0, sender);
    p.reports.unshift(p.reports.pop()!);
  }

  /** Whether a card sent to that desk would arrive: someone else, not in the camp, holds it. */
  sendable(me: PlayerState, to: Post | 'leader'): boolean {
    const holder = to === 'leader' ? this.leader : this.holderOf(to);
    return !!holder && holder !== me && holder.campWeeks === 0;
  }

  private textFor(me: PlayerState, held: HeldReport): TextContext {
    const holders: TextContext['holders'] = {};
    for (const post of ['army', 'police', 'treasury', 'propaganda'] as const) {
      const h = this.holderOf(post);
      if (h) holders[post] = { id: h.id, name: h.name };
    }
    const leader = this.leader;
    return {
      nation: this.nation,
      reader: me.id,
      leader: leader && { id: leader.id, name: leader.name },
      holders,
      sender: this.player(held.sender)?.name,
      decree: held.decree,
      sees: this.seesOf(me),
      sendable: (to) => this.sendable(me, to),
    };
  }

  private seesOf(me: PlayerState): Post[] {
    return me.role === 'leader' ? ['army', 'treasury', 'police'] : this.postsOf(me);
  }

  private reportView(me: PlayerState, held: HeldReport): Report {
    const card = cardById(held.card);
    const ctx = this.textFor(me, held);
    return {
      id: held.id,
      number: held.number,
      from: fillText(card.from, ctx),
      due: held.due,
      body: fillText(card.body, ctx),
      ...(card.note ? { note: fillText(card.note, ctx) } : {}),
      choices: card.choices.map((c) => ({ label: c.label, effect: effectLine(c, ctx), shady: (c.effects.money ?? 0) > 0 })),
      ...(ctx.sender ? { sender: ctx.sender } : {}),
    };
  }

  /** Lands the follow-ups and sent cards whose week has come, while the stack has room. */
  private deliver(p: PlayerState): void {
    for (const item of p.pending.filter((x) => x.week <= this.week)) {
      if (!this.addReport(p, item.card, 2, item.sender)) break;
      p.pending.splice(p.pending.indexOf(item), 1);
      const from = this.player(item.sender);
      if (from) this.notice(p, `A request from ${from.name} is on your desk.`);
    }
  }

  /** Does what a stamp says; returns its effect line (said before anything changes). */
  private applyChoice(me: PlayerState, held: HeldReport, choice: StampChoice): string {
    const said = effectLine(choice, this.textFor(me, held));
    this.applyEffect(me, held, choice.effects, choice.label.toLowerCase());
    return said;
  }

  private applyEffect(me: PlayerState, held: HeldReport, e: Effect, what: string): void {
    if (e.money) {
      this.money(me, e.money, what);
      if (e.money > 0) this.trace(me, 1);
    }
    if (e.suspicion) this.suspect(me, e.suspicion);
    if (e.traces) this.trace(me, e.traces);
    if (e.backing) me.backing = clamp(me.backing + e.backing, -2, 2);
    if (e.guard && me.role === 'leader') this.guard = clamp(this.guard + e.guard, 0, 2);
    const m = this.ministries;
    for (const [key, n] of Object.entries(e.nation ?? {})) {
      if (key === 'tanks') m.army.tanks = Math.max(0, m.army.tanks + n!);
      if (key === 'loyalty') m.army.loyalty = clamp(m.army.loyalty + n!, 0, 100);
      if (key === 'parade') m.army.parade = clamp(m.army.parade + n!, 0, 100);
      if (key === 'inflation') m.treasury.inflation = Math.max(0, m.treasury.inflation + n!);
      if (key === 'budget') m.treasury.budget = Math.max(0, m.treasury.budget + n!);
      if (key === 'realMood') m.police.realMood = clamp(m.police.realMood + n!, 0, 100);
    }
    if (e.on) {
      const target = e.on.post === 'leader' ? this.leader : this.holderOf(e.on.post);
      if (target && target !== me) {
        if (e.on.suspicion) this.suspect(target, e.on.suspicion);
        if (e.on.file) me.files.add(target.id);
        if (e.on.owes) me.favours[target.id] = 'owes';
      }
    }
    if (e.followup) me.pending.push({ card: e.followup.card, week: this.week + e.followup.weeks });
    if (e.send && this.sendable(me, e.send.to)) {
      const to = (e.send.to === 'leader' ? this.leader : this.holderOf(e.send.to))!;
      to.pending.push({ card: e.send.card, week: this.week, sender: me.id });
      this.deliver(to);
    }
    const sender = this.player(held.sender);
    if (e.share && sender && sender !== me) {
      this.money(sender, e.share, `share from ${me.name}`);
      this.trace(sender, 1);
      this.notice(sender, `${me.name} did as you asked. +${e.share}`);
    }
  }

  // ------------------------------------------------------------ the clock

  /** One game week passes. */
  tick(): void {
    if (this.paused || this.over) return;
    this.week++;
    if (this.week >= this.totalWeeks) return this.endEra();

    const leader = this.leader;
    if (leader) {
      leader.weeksAsLeader++;
      for (const p of this.players) if (p.comradeOf === leader.id && p.campWeeks === 0) p.weeksAsComrade++;
    }
    if (this.week % 4 === 0) {
      this.capital++;
      // The informants' guesses drift.
      for (const p of this.players) p.noise = this.drawNoise();
      // Bread queues sour the real mood.
      const police = this.ministries.police;
      if (this.ministries.treasury.inflation >= 15) police.realMood = clamp(police.realMood - 2, 0, 100);
    }
    if (this.oathWeeks > 0) this.oathWeeks--;
    // A cheering nation pays the Leader in capital; the cheering and the parade both fade.
    const m = this.ministries;
    if (this.week % 8 === 0 && m.propaganda.mood >= MOOD_PAYS) this.capital++;
    m.propaganda.mood = Math.max(0, Math.round((m.propaganda.mood - MOOD_SLIP) * 10) / 10);
    m.army.parade = Math.max(0, m.army.parade - PARADE_FADE);

    this.ministries.treasury.leak = 0;
    for (const p of this.players) {
      this.bank(p);
      if (p.campWeeks > 0) {
        if (--p.campWeeks === 0) this.release(p, false);
        continue;
      }
      for (const r of p.reports) r.due--;
      const late = p.reports.filter((r) => r.due <= 0);
      p.reports = p.reports.filter((r) => r.due > 0);
      for (const r of late) {
        const card = cardById(r.card);
        const said = this.applyChoice(p, r, card.choices[card.otherwise]);
        this.notice(p, `Report ${r.number} expired · you did nothing · ${said}`);
      }
      this.deliver(p);
      if ((this.week + this.players.indexOf(p)) % 4 === 0) this.addReport(p, this.draw(p));
    }

    for (const coup of [...this.coups]) {
      if (coup.weeks == null) continue;
      coup.weeks--;
      if (coup.weeks === 2 && leader && !this.paradeHides()) {
        const plotter = this.player(coup.instigator)!;
        this.notice(leader, this.rnd() < 0.4 ? `Rumour: ${plotter.name} has ordered a very large cake.` : 'Rumour: someone in the cabinet is planning a party.');
      }
      if (coup.weeks <= 0) this.resolveCoup(coup);
    }

    // After the coups, so a new Leader's name is on the decrees paper.
    const ruler = this.leader;
    if (this.week % DECREE_WEEKS === 0 && ruler) {
      const decrees = this.draftDecrees;
      this.draftDecrees = [];
      for (const title of decrees) this.decreeLog.push({ leader: ruler.id, title, week: this.week });
      const said = Object.values(this.votes);
      const applause = said.length ? { applause: { applaud: said.filter((v) => v).length, grumble: said.filter((v) => !v).length } } : {};
      this.print({ kind: 'decrees', headline: decrees.length ? 'NEW DECREES' : NOTHING_TO_ADD, about: ruler.id, decrees, ...applause });
      this.votes = {};
      this.votePaper = decrees.length ? this.papers.at(-1)!.id : null;
      if (decrees.length) this.decreeReports(decrees);
    }

    for (const p of this.ministers()) {
      if (p.campWeeks > 0) continue;
      if (this.week % 10 === 0 && p.traces >= 4 && this.rnd() < 0.5) this.sendToCamp(p, `The state audit found ${p.traces} traces of corruption.`, 'short');
      else if (p.suspicion >= PURGE_AT) this.sendToCamp(p, 'The Leader no longer trusts you. Purged.', 'harsh');
    }
  }

  private endEra(): void {
    this.over = true;
    // Money still on the way lands before the count.
    for (const p of this.players) {
      for (const w of p.wires) {
        if (w.to === 'swiss') p.swiss += w.amount;
        else p.cash += w.amount;
      }
      p.wires = [];
    }
    this.paused = false;
    for (const c of this.coups) if (c.weeks != null) this.secrets.push(`${this.player(c.instigator)?.name} was ${c.weeks} weeks away from a coup.`);
    this.notice('all', 'The glorious era is over.');
  }

  // ------------------------------------------------------------ actions

  /** Runs one player's action. Bad or impossible actions only produce a message. */
  act(id: string, a: GameAction): void {
    const me = this.player(id);
    if (!me || this.over) return;
    if (a.t === 'read') return this.markRead(me, a.line);
    if (a.t === 'pause') return this.setPaused(me, a.on);
    if (this.paused) return this.notice(me, 'The nation is on holiday.');
    if (a.t === 'dig') return this.dig(me);
    if (me.campWeeks > 0) return this.notice(me, 'You are in the labour camp.');
    const said = this.run(me, a);
    if (said) this.notice(me, said);
  }

  /** Whoever hosts the room may pause; the host decides who that is. */
  hostId: string | null = null;

  private setPaused(me: PlayerState, on: boolean): void {
    if (me.id !== this.hostId) return;
    this.paused = on;
    this.notice('all', on ? 'The nation is on holiday.' : 'The holiday is over. Back to work.');
  }

  private run(me: PlayerState, a: GameAction): string {
    switch (a.t) {
      case 'stamp': {
        const i = me.reports.findIndex((r) => r.id === a.reportId);
        const held = me.reports[i];
        const choice = held && cardById(held.card).choices[a.choice];
        if (!choice) return '';
        me.reports.splice(i, 1);
        return this.applyChoice(me, held, choice);
      }
      case 'manage': {
        if (!this.postsOf(me).includes(a.post)) return '';
        const action = MANAGEMENT[a.post].actions[a.index];
        if (!action) return '';
        const target = this.player(a.target);
        if (action.target && (!target || target === me)) return '';
        return this.limited(me, `manage:${a.post}:${a.index}`, action.wait ?? 1, () => action.run(this, me, target));
      }
      case 'deal': {
        const deal = DIRTY_DEALS[a.index];
        if (!deal) return '';
        const target = this.player(a.target);
        if (deal.target && (!target || target === me)) return '';
        return this.limited(me, `deal:${a.index}`, deal.wait ?? 1, () => deal.run(this, me, target));
      }
      case 'order':
        return this.order(me, a.name, this.player(a.target), this.player(a.target2), a.months ?? 1);
      case 'say': {
        const line = this.lines.find((l) => l.id === a.line);
        const text = a.text.trim();
        if (!line || !text || (line.kind !== 'cabinet' && !line.members.includes(me.id))) return '';
        this.say(line.id, me.id, text);
        this.markRead(me, line.id);
        return '';
      }
      case 'invite':
        return this.invite(me, this.player(a.target));
      case 'answer':
        return this.answer(me, a.coupId, a.answer);
      case 'countdown':
        return this.startCountdown(me);
      case 'callOff': {
        const coup = this.coupOf(me);
        if (!coup || coup.weeks == null) return '';
        coup.weeks = null;
        if (coup.lineId) this.say(coup.lineId, 'sys', 'The party is postponed.');
        return 'The party is postponed';
      }
      case 'wire':
        // One wire a week: the bank does not like busy customers.
        return this.limited(me, 'wire', 1, () => this.wire(me, a.to, a.to === 'swiss' ? this.home(me) : a.amount ?? me.swiss));
      case 'skim': {
        if (!SKIM_LEVELS[a.level] || me.skim === a.level) return '';
        me.skim = a.level;
        return a.level === 0 ? 'The skim stops. The budget breathes again' : `Skim set to ${SKIM_LEVELS[a.level].name}: +${SKIM_LEVELS[a.level].perWeek} a week to Zurich`;
      }
      case 'medal':
        return this.award(me, this.player(a.target), a.rank, a.name);
      case 'mirror':
        if (me.role !== 'leader') return '';
        // Admiring yourself pays once a month, or the capital would be one click away.
        return this.limited(me, 'mirror', 4, () => {
          this.capital++;
          return 'You look magnificent. +1 capital';
        });
      case 'decree': {
        if (me.role !== 'leader') return '';
        const title = a.title.trim().slice(0, DECREE_LETTERS).trim().toUpperCase();
        if (!title) return '';
        this.draftDecrees.push(title);
        while (this.draftDecrees.length > MAX_DECREES) this.draftDecrees.shift();
        return 'Decree signed. It goes to print at the end of the half year';
      }
      case 'react': {
        if (!this.canReact(me)) return '';
        this.votes[me.id] = a.applaud;
        const leader = this.leader;
        if (leader) this.notice(leader, a.applaud ? `${me.name} applauds your decrees.` : `${me.name} grumbles about your decrees.`);
        return a.applaud ? 'You applaud. Loudly' : 'You grumble. Quietly. Somebody heard';
      }
      case 'undecree':
        if (me.role !== 'leader' || !this.draftDecrees[a.index]) return '';
        this.draftDecrees.splice(a.index, 1);
        return 'Decree crossed out';
      default:
        return '';
    }
  }

  /** Whether a minister may still applaud or grumble at the latest decrees. */
  canReact(p: PlayerState): boolean {
    return p.role !== 'leader' && this.votePaper !== null && !(p.id in this.votes);
  }

  /** Some ministers must carry out one of the decrees just printed: a card from their own desk. */
  private decreeReports(decrees: string[]): void {
    for (const p of this.ministers()) {
      if (p.campWeeks > 0 || this.rnd() >= DECREE_REPORT_CHANCE) continue;
      const posts = this.postsOf(p);
      const cards = CARDS.filter((c) => c.only === 'decree' && posts.includes(c.desk as Post));
      if (!cards.length) continue;
      const card = cards[Math.floor(this.rnd() * cards.length)];
      const decree = decrees[Math.floor(this.rnd() * decrees.length)];
      if (this.addReport(p, card.id, 2, undefined, decree)) this.notice(p, 'The new decrees have reached your ministry.');
    }
  }

  /** Puts a new front page on every desk (the newest three are kept). */
  private print(paper: Omit<News, 'id'>): void {
    this.papers.push({ id: (this.papers.at(-1)?.id ?? 0) + 1, ...paper });
    if (this.papers.length > 3) this.papers.shift();
  }

  private markRead(me: PlayerState, lineId: string): void {
    const total = lineId === 'tap' ? this.tapMessages(me).length : this.lines.find((l) => l.id === lineId)?.messages.length ?? 0;
    this.lastRead.set(`${me.id}|${lineId}`, total);
  }

  // ------------------------------------------------------------ the Great Leader

  orderCost(o: Order): number {
    const last = this.lastOrder[o.name];
    return last !== undefined && this.week - last < PARANOIA_WEEKS ? o.cost * 2 : o.cost;
  }

  private order(me: PlayerState, name: string, target?: PlayerState, target2?: PlayerState, months: 1 | 2 = 1): string {
    if (me.role !== 'leader') return '';
    const o = ORDERS.find((x) => x.name === name);
    if (!o) return '';
    const cost = this.orderCost(o) + (o.name === 'PURGE' && months === 2 ? 3 : 0);
    if (this.capital < cost) return 'Not enough political capital';
    const valid = (p?: PlayerState) => p && p.role !== 'leader' && p.campWeeks === 0;
    if (o.target && !valid(target)) return 'Choose a minister first';
    if (o.name === 'RESHUFFLE' && (!valid(target2) || target === target2)) return 'Choose two ministers';
    this.capital -= cost;
    this.lastOrder[o.name] = this.week;

    if (o.name === 'AUDIT A MINISTER') {
      const t = target!;
      this.notice(t, 'Auditors went through your drawers today.');
      if (t.traces >= 4) {
        const back = this.clawBack(t, me);
        this.sendToCamp(t, `The Leader's audit found ${t.traces} traces of corruption.${back ? ` And your skim: ${back.toLocaleString('en')} taken back from Zurich.` : ''}`, 'short');
        if (back) t.campReason = t.campReason.replace('Your Swiss account is safe.', 'The rest of your Swiss account is safe.');
        return `The audit found ${t.traces} traces. ${t.name} is on the train.${back ? ` +${back.toLocaleString('en')} skim taken back to your Swiss account` : ''}`;
      }
      t.skimmed = 0;
      return `${t.name}: ${t.traces} traces. Clean, for now.`;
    }
    if (o.name === 'RESHUFFLE') {
      const a = target!, b = target2!;
      [a.role, b.role] = [b.role, a.role];
      a.tapping = b.tapping = null;
      this.notice('all', `Reshuffle: ${a.name} and ${b.name} swap ministries.`);
      return '';
    }
    if (o.name === 'PURGE') {
      const t = target!;
      this.sendToCamp(t, 'The Great Leader has purged you.', months === 2 ? 'harsh' : 'short');
      this.notice('all', `${t.name} has left for the labour camp.`);
      return '';
    }
    if (o.name === 'FREEZE AN ACCOUNT') {
      const t = target!;
      if (t.traces < FREEZE_TRACES) {
        this.notice(t, `${BANK_NAME} writes: the Great Leader asked about your account. We said nothing. Yet.`);
        return `${BANK_NAME} regrets: ${t.name} has only ${t.traces} traces. No grounds`;
      }
      const back = this.clawBack(t, me);
      const seized = back + Math.round(t.swiss * FREEZE_SHARE);
      if (seized - back) {
        this.swissMoney(t, -(seized - back), 'frozen and "reviewed"');
        this.swissMoney(me, seized - back, `seized from ${t.name}`);
      }
      t.frozenWeeks = FREEZE_WEEKS;
      this.notice(t, `${BANK_NAME}: your account is frozen for ${FREEZE_WEEKS} weeks.${seized ? ` ${seized} went to the Great Leader.` : ''}`);
      this.secrets.push(`${me.name} froze the Swiss account of ${t.name}${seized ? ` and took ${seized}` : ''}.`);
      return `${t.name}'s account is frozen.${seized ? ` +${seized} to your Swiss account` : ' It was empty'}`;
    }
    if (o.name === 'LOYALTY OATH') {
      this.oathWeeks = 8;
      this.notice('all', 'Everyone swears eternal loyalty. Nobody means it.');
      return '';
    }
    return '';
  }

  // ------------------------------------------------------------ coups

  /** A coup ends (resolved, or its plotter is gone): its party line goes with it. */
  private dropCoup(coup: Coup): void {
    this.coups = this.coups.filter((c) => c !== coup);
    if (coup.lineId) this.lines = this.lines.filter((l) => l.id !== coup.lineId);
  }

  coupOf(p: PlayerState): Coup | undefined {
    return this.coups.find((c) => c.instigator === p.id);
  }

  /** A minister's coup power: their ministry's, and the Army's follows the officers' loyalty. */
  powerOf(p: PlayerState): number {
    if (p.role === 'leader') return 0;
    let power = ministryInfo(p.role as Ministry).power;
    if (this.postsOf(p).includes('army')) power += this.armyLoyaltyBonus() - (this.ministries.army.tanks < TANKS_NEEDED ? 1 : 0);
    return power;
  }

  /** The Leader's legitimacy: +1 defence for every full 100% of election result above 100, at most +2. */
  legitimacy(): number {
    return Math.min(2, Math.max(0, Math.floor((this.ministries.propaganda.election - 100) / 100)));
  }

  /** A big enough parade drowns out the rumours of a coup. */
  paradeHides(): boolean {
    return this.ministries.army.parade >= PARADE_HIDES;
  }

  /** -1 under 40% officers' loyalty, +1 at 80% or more. */
  armyLoyaltyBonus(): number {
    const loyalty = this.ministries.army.loyalty;
    return loyalty < 40 ? -1 : loyalty >= 80 ? 1 : 0;
  }

  /** The hidden bonus the real mood gives a coup: unhappy people help. */
  moodBonus(): number {
    const mood = this.ministries.police.realMood;
    return mood <= 30 ? 2 : mood <= 55 ? 1 : 0;
  }

  /**
   * Strength of a coup and the Leader's defence (before the hidden mood bonus). `asSeen`
   * counts pretenders like joiners, as the plotter believes them.
   */
  coupNumbers(coup: Coup, asSeen = false): { strength: number; defence: number } {
    const plotter = this.player(coup.instigator)!;
    const joined = (id: string) => coup.answers[id] === 'join' || coup.answers[id] === 'pretend';
    let strength = this.powerOf(plotter);
    if (this.postsOf(plotter).includes('army')) strength += this.ministries.army.divisions;
    strength += plotter.backing;
    const loyal = this.ministers().filter((m) => m !== plotter && m.campWeeks === 0 && !joined(m.id));
    const counts = (id: string) => coup.answers[id] === 'join' || (asSeen && coup.answers[id] === 'pretend');
    for (const m of this.ministers()) if (m !== plotter && counts(m.id) && m.campWeeks === 0) strength += this.powerOf(m);
    const medals = loyal.reduce((sum, m) => sum + (m.medal ? MEDAL_RANKS[m.medal.rank].defence : 0), 0);
    // Pretenders bring their ministry to the Leader's side on the day (the plotter does not know).
    const turned = asSeen ? 0 : this.ministers().filter((m) => m !== plotter && coup.answers[m.id] === 'pretend' && m.campWeeks === 0).reduce((sum, m) => sum + this.powerOf(m), 0);
    return { strength, defence: 4 + loyal.length + medals + turned + this.legitimacy() + Math.round(plotter.suspicion / 20) + (this.oathWeeks > 0 ? 2 : 0) + this.guard };
  }

  private invite(me: PlayerState, target?: PlayerState): string {
    if (me.role === 'leader' || !target || target === me || target.role === 'leader') return '';
    let coup = this.coupOf(me);
    if (coup?.answers[target.id]) return '';
    if (!coup) {
      coup = { id: `c${this.nextCoupId++}`, instigator: me.id, answers: {}, weeks: null, lineId: null };
      this.coups.push(coup);
    }
    coup.answers[target.id] = 'invited';
    this.notice(target, `${me.name} invites you to a birthday party. Answer on the phone.`);
    return `${target.name} is invited`;
  }

  private answer(me: PlayerState, coupId: string, answer: 'join' | 'refuse' | 'pretend' | 'report'): string {
    const coup = this.coups.find((c) => c.id === coupId);
    if (!coup || coup.answers[me.id] !== 'invited') return '';
    const plotter = this.player(coup.instigator)!;
    const favour = plotter.favours[me.id];
    if (favour === 'forced' && (answer === 'refuse' || answer === 'report')) return this.refuseFavour(plotter);
    coup.answers[me.id] = answer;
    // Any answer settles the favour; saying no to someone you owe costs you.
    delete plotter.favours[me.id];
    if (favour === 'owes' && (answer === 'refuse' || answer === 'report')) {
      const paid = Math.min(FAVOUR_PRICE, this.home(me));
      this.money(me, -paid, `favour repaid to ${plotter.name}`);
      this.money(plotter, paid, `${me.name} repaid a favour`);
      this.notice(plotter, `${me.name} owed you and said no: +${paid}`);
    }
    if (answer === 'join' || answer === 'pretend') {
      if (!coup.lineId) {
        coup.lineId = `g:${coup.id}`;
        this.lines.push({ id: coup.lineId, kind: 'group', members: [plotter.id], name: `"BIRTHDAY PARTY"`, messages: [{ from: 'sys', text: `${plotter.name}'s party. Bring presents.` }] });
      }
      this.lines.find((l) => l.id === coup.lineId)!.members.push(me.id);
      this.say(coup.lineId, me.id, 'I will bring the cake.');
      this.notice(plotter, `${me.name} joins the party`);
      if (answer === 'pretend') this.secrets.push(`${me.name} only pretended to join ${plotter.name}'s coup.`);
      return answer === 'join' ? 'You are in. Act normal.' : 'You smile and say yes. You will not be there.';
    }
    this.notice(plotter, `${me.name} refused`);
    if (answer === 'report') {
      const leader = this.leader;
      if (leader) this.notice(leader, `${me.name} reports: ${plotter.name} is planning a coup.`);
      this.money(me, 200, 'reward for loyalty');
      this.suspect(me, -20);
      this.secrets.push(`${me.name} reported ${plotter.name}'s coup to the Leader.`);
      return 'The Leader thanks you. +200';
    }
    return 'You are busy that day. Very busy.';
  }

  private refuseFavour(plotter: PlayerState): string {
    return `${plotter.name} has your file. You cannot say no`;
  }

  private startCountdown(me: PlayerState): string {
    const coup = this.coupOf(me);
    if (!coup || coup.weeks != null) return '';
    coup.weeks = 6;
    if (coup.lineId) this.say(coup.lineId, 'sys', 'The party starts in 6 weeks.');
    const leader = this.leader;
    if (leader && !this.paradeHides()) this.notice(leader, 'Rumour: someone in the cabinet is planning a party.');
    return 'The countdown has started. Act normal';
  }

  /** Called by the "tip off the Great Leader" dirty deal: tells on every plot you know about. */
  tipOff(me: PlayerState): string[] {
    const told: string[] = [];
    for (const c of this.coups) {
      if (c.instigator === me.id || !c.answers[me.id] || c.answers[me.id] === 'refuse') continue;
      const plotter = this.player(c.instigator)!;
      const names = Object.entries(c.answers).filter(([, a]) => a === 'join').map(([id]) => this.player(id)!.name);
      told.push(`${plotter.name}${names.length ? ` with ${names.join(', ')}` : ''}`);
      this.secrets.push(`${me.name} tipped off the Leader about ${plotter.name}'s coup.`);
    }
    return told;
  }

  private resolveCoup(coup: Coup): void {
    this.dropCoup(coup);
    const plotter = this.player(coup.instigator)!;
    if (plotter.campWeeks > 0 || plotter.role === 'leader') return;
    const { strength, defence } = this.coupNumbers(coup);
    // Whatever happens, the regiments and guards that were won over go back to barracks.
    for (const p of this.players) p.backing = 0;
    this.guard = 0;
    const mood = this.moodBonus();
    const traitors = Object.entries(coup.answers).filter(([id, a]) => a === 'pretend' && this.player(id)!.campWeeks === 0).map(([id]) => this.player(id)!);
    const joiners = Object.entries(coup.answers).filter(([, a]) => a === 'join').map(([id]) => this.player(id)!);
    const old = this.leader;
    for (const j of joiners) if (j.medal) this.loseMedal(j, `${j.name} tore off the ${this.medalTitle(j.medal)} to join the coup.`);
    if (strength + mood > defence && old) {
      // The new regime does not honour the old one's medals, nor the old comrades.
      for (const p of this.players) {
        p.medal = null;
        p.comradeOf = null;
      }
      for (const j of joiners) if (j.campWeeks === 0) j.comradeOf = plotter.id;
      this.loot(old, plotter, joiners.filter((j) => j.campWeeks === 0 && j.role !== 'leader'));
      old.role = plotter.role;
      plotter.role = 'leader';
      plotter.tapping = null;
      old.tapping = null;
      this.capital = 5;
      this.lastOrder = {};
      this.oathWeeks = 0;
      // The new Leader's first election: legitimacy starts from nothing.
      this.ministries.propaganda.election = 100;
      this.lastCoupWeek = this.week;
      this.draftDecrees = [];
      this.print({ kind: 'coup', headline: `${plotter.name} IS THE NEW GREAT LEADER`, about: plotter.id });
      for (const c of this.coups.filter((x) => x.instigator === plotter.id)) this.dropCoup(c);
      this.notice('all', `Coup! ${plotter.name} is the new Great Leader. ${old.name} now runs ${ministryInfo(old.role as Ministry).name}. Election result: ${this.ministries.propaganda.election}%.`);
      this.secrets.push(`${plotter.name}'s coup succeeded: ${strength + mood} against ${defence}.`);
      if (traitors.length) this.notice(plotter, `Only pretended to join your coup: ${traitors.map((t) => t.name).join(', ')}. Remember them.`);
      return;
    }
    const why = traitors.length ? `${traitors.map((t) => t.name).join(' and ')} told the Leader everything.` : 'The palace guard held. Your tanks went home.';
    for (const t of traitors) {
      this.money(t, 200, 'reward for loyalty');
      this.suspect(t, -20);
    }
    for (const p of [plotter, ...joiners]) this.sendToCamp(p, `The coup failed. ${why}`, 'harsh');
    this.print({ kind: 'failed', headline: `PLOT AGAINST ${old?.name ?? 'THE LEADER'} CRUSHED`, about: plotter.id });
    this.notice('all', `A coup against ${old?.name ?? 'the Leader'} has failed. ${[plotter, ...joiners].map((p) => p.name).join(', ')} leave for the labour camp.`);
  }

  /** The palace is looted: all the fallen Leader's cash in the safe and 25% of the Swiss account. */
  private loot(old: PlayerState, plotter: PlayerState, joiners: PlayerState[]): void {
    const lostSwiss = Math.round(old.swiss * LOOT_SWISS);
    const lostCash = this.home(old);
    const total = lostCash + lostSwiss;
    if (total <= 0) return;
    if (lostCash) this.money(old, -lostCash, 'the palace safe is looted');
    if (lostSwiss) this.swissMoney(old, -lostSwiss, 'the Swiss pay the new regime');
    old.skim = 0;
    const takers = joiners.length ? joiners : [plotter];
    const each = Math.floor(total / takers.length);
    for (const t of takers) {
      this.money(t, each, 'loot from the palace');
      this.notice(t, `Your share of the palace: +${each}`);
    }
    this.notice(old, `The palace is looted. You lose ${total}.`);
    this.secrets.push(`The palace of ${old.name} was looted: ${total}.`);
  }

  // ------------------------------------------------------------ medals

  medalTitle(m: Medal): string {
    return `${MEDAL_RANKS[m.rank].name} ${m.name}`;
  }

  /** The Leader pins a medal on a minister: capital for the rank, announced to everyone. */
  private award(me: PlayerState, target: PlayerState | undefined, rank: number, name: string): string {
    if (me.role !== 'leader') return '';
    const r = MEDAL_RANKS[rank];
    if (!r) return '';
    if (!target || target.role === 'leader' || target.campWeeks > 0) return 'Choose a minister first';
    if (this.capital < r.cost) return 'Not enough political capital';
    const title = name.trim().slice(0, MEDAL_LETTERS).trim().toUpperCase() || MEDAL_NAMES[Math.floor(this.rnd() * MEDAL_NAMES.length)];
    if (target.medal && target.medal.rank > rank) return `${target.name} already wears a ${MEDAL_RANKS[target.medal.rank].name} medal. A smaller one would be an insult`;
    this.capital -= r.cost;
    target.medal = { name: title, rank, week: this.week };
    const said = `${target.name} receives the ${r.name} ${title}`;
    this.say('cabinet', 'sys', `${said}. Applause.`);
    this.notice(target, `The Great Leader pins the ${r.name} ${title} on your chest. Wear it with loyalty.`);
    this.notice('all', `${said}.`);
    return '';
  }

  /** A medal comes off: announced to everyone, kept for the history of the era. */
  private loseMedal(p: PlayerState, why: string): void {
    p.medal = null;
    this.notice('all', why);
    this.secrets.push(why);
  }

  // ------------------------------------------------------------ labour camp

  /** Off to the mine: dig the sentence's ore, or wait `weeks` for the guards (tests pass fewer). */
  sendToCamp(p: PlayerState, reason: string, sentence: Sentence, weeks = CAMP_SENTENCES[sentence].weeks): void {
    if (p.role === 'leader') return;
    p.campWeeks = weeks;
    p.ore = 0;
    p.quota = CAMP_SENTENCES[sentence].ore;
    p.tapping = null;
    p.backing = 0;
    const own = this.coupOf(p);
    if (own) this.dropCoup(own);
    const taken = Math.round(this.home(p) / 3);
    if (taken > 0) {
      this.money(p, -taken, 'confiscated');
      const leader = this.leader;
      if (leader) this.money(leader, taken, `confiscated from ${p.name}`);
    }
    p.skim = 0;
    if (p.medal) this.loseMedal(p, `${p.name}'s ${this.medalTitle(p.medal)} was stripped at the camp gate.`);
    p.campReason = `${reason} A third of the cash in your safe is confiscated.${p.swiss > 0 ? ' Your Swiss account is safe.' : ''}`;
  }

  /** One ore from the camp mine; the last one of the quota sets you free at once. */
  private dig(p: PlayerState): void {
    if (p.campWeeks === 0) return;
    if (++p.ore >= p.quota) this.release(p, true);
  }

  /** Out of the camp, by digging or because the guards forgot you. */
  private release(p: PlayerState, dug: boolean): void {
    p.campWeeks = 0;
    p.ore = 0;
    p.quota = 0;
    p.suspicion = 30;
    p.traces = 0;
    p.noise = this.drawNoise();
    this.notice(p, dug ? 'You dug your way out. Your old office is waiting. Smile.' : 'The guards forgot you were there. Your old office is waiting. Smile.');
    this.notice('all', `${p.name} is back from the labour camp.`);
  }

  // ------------------------------------------------------------ what each player sees

  /** Weeks left for every limited action of this player (only those still waiting). */
  private waitsFor(me: PlayerState): Record<string, number> {
    const out: Record<string, number> = {};
    const prefix = `${me.id}|`;
    for (const [k, week] of this.readyAt) {
      if (k.startsWith(prefix) && week > this.week) out[k.slice(prefix.length)] = week - this.week;
    }
    return out;
  }

  private tapMessages(me: PlayerState): ChatMessage[] {
    if (!me.tapping) return [];
    const out: ChatMessage[] = [];
    for (const l of this.lines) {
      if (l.kind === 'cabinet' || !l.members.includes(me.tapping) || l.members.includes(me.id)) continue;
      for (const m of l.messages) if (m.from !== 'sys') out.push(m);
    }
    return out.slice(-60);
  }

  viewFor(id: string): PlayerView {
    const me = this.player(id)!;
    const leader = me.role === 'leader';
    const posts = this.postsOf(me);
    const sees: Post[] = leader ? ['army', 'treasury', 'police'] : posts;
    const ministries: Partial<MinistryStats> = {};
    for (const p of sees) (ministries as Record<string, unknown>)[p] = { ...this.ministries[p] };
    if (posts.includes('propaganda')) ministries.propaganda = { ...this.ministries.propaganda };

    const unread = (lineId: string, total: number) => Math.max(0, total - (this.lastRead.get(`${id}|${lineId}`) ?? 0));
    const lines: LineView[] = [];
    for (const l of this.lines) {
      if (l.kind !== 'cabinet' && !l.members.includes(id)) continue;
      const other = l.kind === 'private' ? this.player(l.members.find((m) => m !== id)) : undefined;
      const coup = l.kind === 'group' ? this.coups.find((c) => c.lineId === l.id) : undefined;
      const name = l.kind === 'private' ? other!.name : l.kind === 'group' ? `${l.name}${coup ? ` · ${this.player(coup.instigator)!.name}` : ''}` : l.name;
      lines.push({ id: l.id, name, kind: l.kind, messages: l.messages, unread: unread(l.id, l.messages.length), readOnly: false });
    }
    if (me.tapping) {
      const msgs = this.tapMessages(me);
      lines.push({ id: 'tap', name: `TAPPED: ${this.player(me.tapping)?.name}`, kind: 'tap', messages: msgs, unread: unread('tap', msgs.length), readOnly: true });
    }

    const own = this.coupOf(me);
    let coup: CoupView | null = null;
    if (own) {
      const answers: Record<string, SeenAnswer> = {};
      for (const [pid, a] of Object.entries(own.answers)) answers[pid] = a === 'invited' ? 'invited' : a === 'join' || a === 'pretend' ? 'joins' : 'refused';
      coup = { id: own.id, instigator: own.instigator, answers, weeks: own.weeks, ...this.coupNumbers(own, true) };
    }

    return {
      me: id,
      nation: this.nation,
      week: this.week,
      totalWeeks: this.totalWeeks,
      paused: this.paused,
      over: this.over,
      players: this.players.map((p) => ({
        id: p.id, name: p.name, role: p.role, look: p.look, connected: p.connected, test: p.test, inCamp: p.campWeeks > 0,
        ...(p.id === id ? { suspicion: p.suspicion } : {}),
        ...(leader && p.role !== 'leader' ? { reading: readingOf(p.suspicion, p.noise) } : {}),
      })),
      cash: me.cash,
      swiss: me.swiss,
      wires: me.wires.map((w) => ({ ...w })),
      skim: me.skim,
      skimmed: me.skimmed,
      frozenWeeks: me.frozenWeeks,
      medals: this.players.filter((p) => p.medal).map((p) => ({ to: p.id, ...p.medal! })),
      wealth: this.wealth(me),
      ...(posts.includes('treasury') ? { bankWires: this.bankWires.map((w) => ({ ...w })) } : {}),
      traces: me.traces,
      suspicion: me.suspicion,
      campWeeks: me.campWeeks,
      campReason: me.campReason,
      ore: me.ore,
      quota: me.quota,
      weeksAsLeader: me.weeksAsLeader,
      weeksAsComrade: me.weeksAsComrade,
      log: me.log.slice(0, 20),
      reports: me.reports.map((r) => this.reportView(me, r)),
      backing: me.backing,
      ...(leader ? {} : { canReact: this.canReact(me) }),
      favours: me.favours,
      files: [...me.files],
      tapping: me.tapping,
      square: {
        queue: this.ministries.treasury.inflation >= 15,
        parade: this.ministries.army.parade >= 80,
        tanks: this.ministries.army.divisions >= 2 || (this.lastCoupWeek >= 0 && this.week - this.lastCoupWeek < 8),
      },
      lastCoupWeek: this.lastCoupWeek,
      papers: [...this.papers],
      official: { ...this.ministries.propaganda },
      ministries,
      sees,
      ...(leader ? { capital: this.capital, guard: this.guard, oathWeeks: this.oathWeeks, draftDecrees: [...this.draftDecrees], orderCosts: Object.fromEntries(ORDERS.map((o) => [o.name, this.orderCost(o)])) } : {}),
      lines,
      waits: this.waitsFor(me),
      coup,
      invitations: this.coups.filter((c) => c.answers[id] === 'invited').map((c) => {
        const favour = this.player(c.instigator)?.favours[id];
        return { coupId: c.id, from: c.instigator, weeks: c.weeks, ...(favour ? { favour } : {}) };
      }),
      inCoups: this.coups
        .filter((c) => c.answers[id] === 'join' || c.answers[id] === 'pretend')
        .map((c) => ({ coupId: c.id, instigator: c.instigator, weeks: c.weeks, pretending: c.answers[id] === 'pretend' })),
      ...(this.over ? {
        scores: this.players
          .map((p) => ({ id: p.id, name: p.name, swiss: p.swiss, cash: p.cash, weeksAsLeader: p.weeksAsLeader, weeksAsComrade: p.weeksAsComrade, score: scoreOf(p) }))
          .sort((a, b) => b.score - a.score),
        secrets: this.secrets,
        decreeLog: this.decreeLog,
      } : {}),
    };
  }
}

