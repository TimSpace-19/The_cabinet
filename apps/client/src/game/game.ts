import type { Post } from '../art/objects';
import { NATIONS, PARTY_LINE, POSTS, REPORTS, startingLines, type PhoneLine, type ReportCard, type StampChoice } from './content';
import { weeksInEra } from './calendar';

/**
 * The whole single-player game state and its rules, with no drawing. Milestone 5 moves
 * these rules to the server; the desk only reads the state and calls the methods here.
 */

export type Role = Post | 'leader';
/** How another minister answered your coup invitation. */
export type Answer = 'thinking' | 'joins' | 'traitor' | 'refused';

export interface Report extends ReportCard {
  number: number;
}

export interface Coup {
  answers: Record<string, Answer>;
  /** Weeks until it happens; null while still being planned. */
  weeks: number | null;
}

export interface LedgerEntry {
  week: number;
  what: string;
  amount: number;
}

export const PLAYERS = ['You', 'Max', 'Anna', 'Lev', 'Ivo'] as const;
export type Player = (typeof PLAYERS)[number];
export type Minister = Exclude<Player, 'You'>;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

type Listener = () => void;

export class Game {
  nation = NATIONS[0];
  week = 162;
  readonly totalWeeks = weeksInEra(6);
  capital = 12;
  ledger = 1240;
  /** Money moved abroad is safe from confiscation. */
  moneyAbroad = false;
  traces = 2;
  suspicion = 20;
  daysInPower = 212;
  /** Weeks left in the labour camp; 0 = free. */
  campWeeks = 0;
  campReason = '';

  roles: Record<Player, Role> = { You: 'army', Max: 'police', Anna: 'treasury', Lev: 'propaganda', Ivo: 'leader' };
  /** true = owes you a favour; 'forced' = blackmailed. */
  favours: Partial<Record<Player, true | 'forced'>> = {};
  files: Partial<Record<Player, true>> = {};
  coup: Coup | null = null;
  /** Leader orders used before: the next one costs double (paranoia tax). */
  usedOrders = new Set<string>();

  ministries = {
    army: { tanks: 212, loyalty: 64, divisions: 1, parade: 40 },
    police: { files: 3, tapped: 0, arrests: 0, realMood: 41 },
    treasury: { budget: 5400, inflation: 3, printed: 0 },
    propaganda: { mood: 99.8, election: 146, headline: 'RECORD HARVEST!' },
  };

  reports: Report[] = REPORTS.map((r, i) => ({ ...r, number: 4471 + i }));
  lines: PhoneLine[] = startingLines();
  /** Unread messages per phone line. */
  unread: number[] = [0, 2, 1, 0];
  log: LedgerEntry[] = [
    { week: 158, what: 'Gift from a grateful contractor', amount: 860 },
    { week: 151, what: 'Tank sold for scrap', amount: 80 },
    { week: 140, what: 'Parade budget "rounding"', amount: 300 },
  ];

  private listeners = new Set<Listener>();
  private toastListeners = new Set<(message: string) => void>();
  private timer?: ReturnType<typeof setInterval>;

  // ------------------------------------------------------------ events

  /** Called after every change; returns a function that stops listening. */
  onChange(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onToast(fn: (message: string) => void): () => void {
    this.toastListeners.add(fn);
    return () => this.toastListeners.delete(fn);
  }

  changed(): void {
    for (const fn of this.listeners) fn();
  }

  toast(message: string): void {
    for (const fn of this.toastListeners) fn(message);
  }

  // ------------------------------------------------------------ who is who

  get myRole(): Role {
    return this.roles.You;
  }

  get isLeader(): boolean {
    return this.roles.You === 'leader';
  }

  /** Your ministry, or the Army as a stand-in while you rule. */
  get myPost(): Post {
    return this.isLeader ? 'army' : (this.roles.You as Post);
  }

  get leaderName(): Player {
    return PLAYERS.find((p) => this.roles[p] === 'leader')!;
  }

  /** The other ministers (not you, not the Leader). */
  get otherMinisters(): { name: Minister; post: Post }[] {
    return PLAYERS.filter((p): p is Minister => p !== 'You' && this.roles[p] !== 'leader').map((name) => ({ name, post: this.roles[name] as Post }));
  }

  /** Development switch (keys 1-4 and L): take another post; whoever held it gets yours. */
  becomeRole(role: Role): void {
    const holder = PLAYERS.find((p) => p !== 'You' && this.roles[p] === role);
    if (holder) this.roles[holder] = this.roles.You;
    this.roles.You = role;
    if (!PLAYERS.some((p) => this.roles[p] === 'leader')) this.roles.Ivo = 'leader';
    this.coup = null;
    this.changed();
  }

  // ------------------------------------------------------------ small helpers for rules

  money(amount: number, what?: string): void {
    this.ledger += amount;
    if (what) this.log.unshift({ week: this.week, what, amount });
  }

  trace(n: number): void {
    this.traces = clamp(this.traces + n, 0, 10);
  }

  suspect(n: number): void {
    this.suspicion = clamp(this.suspicion + n, 0, 100);
  }

  say(line: number, who: string, text: string): void {
    this.lines[line].messages.push({ who, text });
    if (who !== 'You' && who !== 'sys') this.unread[line]++;
  }

  // ------------------------------------------------------------ clock

  /** Starts the clock: one game week every `weekMs` milliseconds. */
  start(weekMs: number): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.nextWeek(), weekMs);
  }

  stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  nextWeek(): void {
    if (this.week >= this.totalWeeks) return;
    this.week++;
    if (this.isLeader) this.daysInPower += 7;

    if (this.campWeeks > 0) {
      this.campWeeks--;
      if (this.campWeeks === 0) {
        this.suspicion = 30;
        this.traces = 0;
        this.toast('You are back. Your old office is waiting. Smile.');
      }
      this.changed();
      return;
    }

    for (const r of this.reports) r.due--;
    const late = this.reports.filter((r) => r.due <= 0);
    if (late.length) {
      this.reports = this.reports.filter((r) => r.due > 0);
      this.toast(`Report ${late[0].number} expired · the default happened`);
    }
    if (this.week % 4 === 0) {
      this.capital++;
      if (this.reports.length < 9) {
        const card = pick(REPORTS);
        this.reports.push({ ...card, due: card.due + 2, number: 4470 + this.week });
      }
    }
    if (this.coup?.weeks != null) {
      this.coup.weeks--;
      if (this.coup.weeks <= 0) {
        this.resolveCoup();
        this.changed();
        return;
      }
    }
    if (!this.isLeader) {
      if (this.week % 10 === 0 && this.traces >= 4 && Math.random() < 0.5) this.sendToCamp(`The Leader's audit found ${this.traces} traces of corruption.`, 6);
      else if (this.suspicion >= 85) this.sendToCamp('The Leader no longer trusts you. Purged.', 8);
    }
    this.changed();
  }

  // ------------------------------------------------------------ reports

  /** Stamps the top report. Returns the effect text. */
  stamp(choice: StampChoice): string {
    const report = this.reports.shift();
    if (!report) return '';
    if (choice.money) {
      this.money(choice.money, choice.label.toLowerCase());
      this.trace(1);
    }
    if (choice.suspicion) this.suspect(choice.suspicion);
    this.changed();
    return choice.effect;
  }

  // ------------------------------------------------------------ phone

  send(line: number, text: string): void {
    this.lines[line].messages.push({ who: 'You', text });
    if (Math.random() < 0.4) this.lines[line].messages.push({ who: 'sys', text: '· click · the line crackles ·' });
    this.changed();
  }

  // ------------------------------------------------------------ coup

  /** Your coup strength and the Leader's defence (before the hidden mood bonus). */
  coupNumbers(): { strength: number; defence: number } {
    const answers = this.coup?.answers ?? {};
    const joined = (p: string) => answers[p] === 'joins' || answers[p] === 'traitor';
    let strength = this.isLeader ? 0 : POSTS[this.myPost].power;
    if (this.myRole === 'army') strength += this.ministries.army.divisions;
    for (const m of this.otherMinisters) if (joined(m.name)) strength += POSTS[m.post].power;
    const loyal = this.otherMinisters.filter((m) => !joined(m.name)).length;
    return { strength, defence: 4 + loyal + Math.round(this.suspicion / 20) };
  }

  invite(name: Minister): void {
    this.coup ??= { answers: {}, weeks: null };
    this.coup.answers[name] = 'thinking';
    this.say(PARTY_LINE, 'You', `${name}, you are invited to a birthday party.`);
    this.changed();
    setTimeout(() => {
      if (!this.coup || this.coup.answers[name] !== 'thinking') return;
      const favour = this.favours[name];
      const r = Math.random();
      let answer: Answer;
      if (favour === 'forced') answer = 'joins';
      else if (r < (favour ? 0.85 : 0.5)) answer = r < 0.12 ? 'traitor' : 'joins';
      else answer = 'refused';
      this.coup.answers[name] = answer;
      this.say(PARTY_LINE, name, answer === 'refused' ? 'I am busy that day. Very busy.' : 'I will bring the cake.');
      this.toast(answer === 'refused' ? `${name} refused` : `${name} joins the party`);
      this.changed();
    }, 1400);
  }

  startCountdown(): void {
    this.coup ??= { answers: {}, weeks: null };
    this.coup.weeks = 6;
    this.say(PARTY_LINE, 'You', 'The party starts in 6 weeks. Bring presents.');
    this.toast('The countdown has started. Act normal');
    this.changed();
  }

  callOff(): void {
    if (this.coup) this.coup.weeks = null;
    this.toast('The party is postponed');
    this.changed();
  }

  private resolveCoup(): void {
    const { strength, defence } = this.coupNumbers();
    const mood = Math.floor(Math.random() * 3);
    const traitor = Object.entries(this.coup!.answers).find(([, a]) => a === 'traitor');
    this.coup = null;
    if (!traitor && strength + mood > defence) {
      const old = this.leaderName;
      this.roles[old] = this.roles.You;
      this.roles.You = 'leader';
      this.daysInPower = 0;
      this.ministries.propaganda.election += 40;
      this.toast(`The palace is yours. Your election result: ${this.ministries.propaganda.election}%`);
    } else {
      this.sendToCamp(traitor ? `${traitor[0]} told the Leader everything.` : 'The palace guard held. Your tanks went home.', 8);
    }
  }

  // ------------------------------------------------------------ labour camp

  sendToCamp(reason: string, weeks: number): void {
    this.campWeeks = weeks;
    this.coup = null;
    if (this.moneyAbroad) this.campReason = `${reason} Your money abroad is safe.`;
    else {
      const taken = Math.round(this.ledger / 3);
      this.money(-taken, 'confiscated');
      this.campReason = `${reason} A third of your ledger is confiscated.`;
    }
  }

  // ------------------------------------------------------------ the Great Leader

  orderCost(name: string, base: number): number {
    return this.usedOrders.has(name) ? base * 2 : base;
  }

  admireMirror(): void {
    this.capital++;
    this.toast('You look magnificent. +1 capital');
    this.changed();
  }
}

/** The one game of this browser tab (single player until milestone 4). */
export const game = new Game();
