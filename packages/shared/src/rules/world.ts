import type { LeaderLook } from '../look';
import { MINISTRY_POSTS, type EraYears, type Ministry, type Post, type Role } from '../posts';
import { DIRTY_DEALS, MANAGEMENT, ORDERS, type Order } from './actions';
import { REPORTS, ministryInfo } from './content';
import type {
  Answer, ChatMessage, CoupView, GameAction, LedgerEntry, LineView, MinistryStats, News, PlayerView, Report, SeenAnswer,
} from './view';

/**
 * The whole game and its rules, with no drawing and no network: the server runs one World
 * per room (and the single-player desk runs one in the browser). Players act through
 * `act`, time passes through `tick`, and each player sees the world through `viewFor`.
 */

export const WEEKS_PER_YEAR = 52;
export const SCORE_PER_WEEK_AS_LEADER = 50;
/** A repeated Leader order costs double if the last one was this recent (paranoia tax). */
const PARANOIA_WEEKS = 12;
const PURGE_AT = 85;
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
  ledger: number;
  moneyAbroad: boolean;
  traces: number;
  suspicion: number;
  campWeeks: number;
  campReason: string;
  weeksAsLeader: number;
  log: LedgerEntry[];
  reports: Report[];
  favours: Record<string, 'owes' | 'forced'>;
  files: Set<string>;
  /** The player this one (as Secret Police) listens to. */
  tapping: string | null;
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

export class World {
  nation: string;
  week = 0;
  totalWeeks: number;
  paused = false;
  over = false;
  players: PlayerState[];
  ministries: MinistryStats = {
    army: { tanks: 212, loyalty: 64, divisions: 1, parade: 40 },
    police: { files: 3, tapped: 0, arrests: 0, realMood: 41 },
    treasury: { budget: 5400, inflation: 3, printed: 0 },
    propaganda: { mood: 99.8, election: 146, headline: 'RECORD HARVEST!' },
  };
  capital = 5;
  oathWeeks = 0;
  /** Week of the last successful coup (tanks stay on the square for a while). */
  lastCoupWeek = -1;
  news: News | null = null;
  /** Week each Leader order was last given (for the paranoia tax). */
  lastOrder: Record<string, number> = {};
  lines: Line[] = [];
  coups: Coup[] = [];
  /** Things kept secret until the end of the era. */
  secrets: string[] = [];

  /** Messages for one player ('all' for everyone): the host shows them as toasts. */
  onNotice: (to: string, text: string) => void = () => {};
  private lastRead = new Map<string, number>();
  /** `${player}|${action}` → the week it can be used again. */
  private readyAt = new Map<string, number>();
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
      ...s, connected: true, ledger: 0, moneyAbroad: false, traces: 0, suspicion: 20, campWeeks: 0, campReason: '',
      weeksAsLeader: 0, log: [], reports: [], favours: {}, files: new Set(), tapping: null,
    }));
    for (const p of this.players) for (let i = 0; i < 3; i++) this.addReport(p, REPORTS[i], 4);
    this.lines.push({ id: 'cabinet', kind: 'cabinet', members: [], name: 'CABINET LINE', messages: [{ from: 'sys', text: `The cabinet of ${this.nation} is in session.` }] });
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i].id, b = this.players[j].id;
        this.lines.push({ id: `p:${a}:${b}`, kind: 'private', members: [a, b], name: '', messages: [] });
      }
    }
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

  money(p: PlayerState, amount: number, what?: string): void {
    p.ledger += amount;
    if (what) p.log.unshift({ week: this.week, what, amount });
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

  private addReport(p: PlayerState, card = REPORTS[Math.floor(this.rnd() * REPORTS.length)], extraWeeks = 2): void {
    if (p.reports.length >= MAX_REPORTS) return;
    const id = this.nextReportId++;
    p.reports.push({ ...card, due: card.due + extraWeeks, id, number: 4400 + id });
  }

  // ------------------------------------------------------------ the clock

  /** One game week passes. */
  tick(): void {
    if (this.paused || this.over) return;
    this.week++;
    if (this.week >= this.totalWeeks) return this.endEra();

    const leader = this.leader;
    if (leader) leader.weeksAsLeader++;
    if (this.week % 4 === 0) this.capital++;
    if (this.oathWeeks > 0) this.oathWeeks--;

    for (const p of this.players) {
      if (p.campWeeks > 0) {
        p.campWeeks--;
        if (p.campWeeks === 0) {
          p.suspicion = 30;
          p.traces = 0;
          this.notice(p, 'You are back. Your old office is waiting. Smile.');
          this.notice('all', `${p.name} is back from the labour camp.`);
        }
        continue;
      }
      for (const r of p.reports) r.due--;
      const late = p.reports.filter((r) => r.due <= 0);
      if (late.length) {
        p.reports = p.reports.filter((r) => r.due > 0);
        this.notice(p, `Report ${late[0].number} expired · the default happened`);
      }
      if ((this.week + this.players.indexOf(p)) % 4 === 0) this.addReport(p);
    }

    for (const coup of [...this.coups]) {
      if (coup.weeks == null) continue;
      coup.weeks--;
      if (coup.weeks === 2 && leader) {
        const plotter = this.player(coup.instigator)!;
        this.notice(leader, this.rnd() < 0.4 ? `Rumour: ${plotter.name} has ordered a very large cake.` : 'Rumour: someone in the cabinet is planning a party.');
      }
      if (coup.weeks <= 0) this.resolveCoup(coup);
    }

    for (const p of this.ministers()) {
      if (p.campWeeks > 0) continue;
      if (this.week % 10 === 0 && p.traces >= 4 && this.rnd() < 0.5) this.sendToCamp(p, `The state audit found ${p.traces} traces of corruption.`, 6);
      else if (p.suspicion >= PURGE_AT) this.sendToCamp(p, 'The Leader no longer trusts you. Purged.', 8);
    }
  }

  private endEra(): void {
    this.over = true;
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
        const choice = me.reports[i]?.choices[a.choice];
        if (!choice) return '';
        me.reports.splice(i, 1);
        if (choice.money) {
          this.money(me, choice.money, choice.label.toLowerCase());
          this.trace(me, 1);
        }
        if (choice.suspicion) this.suspect(me, choice.suspicion);
        const prop = this.holderOf('propaganda');
        if (prop && prop !== me) {
          if (choice.special === 'forward') this.suspect(prop, 10);
          if (choice.special === 'keep') me.files.add(prop.id);
          if (choice.special === 'burn') me.favours[prop.id] = 'owes';
        }
        return choice.effect;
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
      case 'mirror':
        if (me.role !== 'leader') return '';
        // Admiring yourself pays once a month, or the capital would be one click away.
        return this.limited(me, 'mirror', 4, () => {
          this.capital++;
          return 'You look magnificent. +1 capital';
        });
      default:
        return '';
    }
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
        this.sendToCamp(t, `The Leader's audit found ${t.traces} traces of corruption.`, 6);
        return `The audit found ${t.traces} traces. ${t.name} is on the train.`;
      }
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
      this.sendToCamp(t, 'The Great Leader has purged you.', months === 2 ? 8 : 4);
      this.notice('all', `${t.name} has left for the labour camp.`);
      return '';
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

  /** Strength of a coup and the Leader's defence (before the hidden mood bonus). */
  coupNumbers(coup: Coup): { strength: number; defence: number } {
    const plotter = this.player(coup.instigator)!;
    const joined = (id: string) => coup.answers[id] === 'join' || coup.answers[id] === 'pretend';
    let strength = plotter.role === 'leader' ? 0 : ministryInfo(plotter.role as Ministry).power;
    if (this.postsOf(plotter).includes('army')) strength += this.ministries.army.divisions;
    const loyal = this.ministers().filter((m) => m !== plotter && m.campWeeks === 0 && !joined(m.id));
    for (const m of this.ministers()) if (m !== plotter && coup.answers[m.id] === 'join' && m.campWeeks === 0) strength += ministryInfo(m.role as Ministry).power;
    return { strength, defence: 4 + loyal.length + Math.round(plotter.suspicion / 20) + (this.oathWeeks > 0 ? 2 : 0) };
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
    coup.answers[me.id] = answer;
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

  private startCountdown(me: PlayerState): string {
    const coup = this.coupOf(me);
    if (!coup || coup.weeks != null) return '';
    coup.weeks = 6;
    if (coup.lineId) this.say(coup.lineId, 'sys', 'The party starts in 6 weeks.');
    const leader = this.leader;
    if (leader) this.notice(leader, 'Rumour: someone in the cabinet is planning a party.');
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
    const mood = Math.floor(this.rnd() * 3);
    const traitor = Object.entries(coup.answers).find(([id, a]) => a === 'pretend' && this.player(id)!.campWeeks === 0);
    const joiners = Object.entries(coup.answers).filter(([, a]) => a === 'join').map(([id]) => this.player(id)!);
    const old = this.leader;
    if (!traitor && strength + mood > defence && old) {
      old.role = plotter.role;
      plotter.role = 'leader';
      plotter.tapping = null;
      old.tapping = null;
      this.capital = 5;
      this.lastOrder = {};
      this.oathWeeks = 0;
      this.ministries.propaganda.election += 40;
      this.lastCoupWeek = this.week;
      this.news = { id: (this.news?.id ?? 0) + 1, kind: 'coup', headline: `${plotter.name} IS THE NEW GREAT LEADER`, about: plotter.id };
      for (const c of this.coups.filter((x) => x.instigator === plotter.id)) this.dropCoup(c);
      this.notice('all', `Coup! ${plotter.name} is the new Great Leader. ${old.name} now runs ${ministryInfo(old.role as Ministry).name}. Election result: ${this.ministries.propaganda.election}%.`);
      this.secrets.push(`${plotter.name}'s coup succeeded: ${strength + mood} against ${defence}.`);
      return;
    }
    const why = traitor ? `${this.player(traitor[0])!.name} told the Leader everything.` : 'The palace guard held. Your tanks went home.';
    if (traitor) {
      const t = this.player(traitor[0])!;
      this.money(t, 200, 'reward for loyalty');
      this.suspect(t, -20);
    }
    for (const p of [plotter, ...joiners]) this.sendToCamp(p, `The coup failed. ${why}`, 8);
    this.news = { id: (this.news?.id ?? 0) + 1, kind: 'failed', headline: `PLOT AGAINST ${old?.name ?? 'THE LEADER'} CRUSHED`, about: plotter.id };
    this.notice('all', `A coup against ${old?.name ?? 'the Leader'} has failed. ${[plotter, ...joiners].map((p) => p.name).join(', ')} leave for the labour camp.`);
  }

  // ------------------------------------------------------------ labour camp

  sendToCamp(p: PlayerState, reason: string, weeks: number): void {
    if (p.role === 'leader') return;
    p.campWeeks = weeks;
    p.tapping = null;
    const own = this.coupOf(p);
    if (own) this.dropCoup(own);
    if (p.moneyAbroad) p.campReason = `${reason} Your money abroad is safe.`;
    else {
      const taken = Math.round(p.ledger / 3);
      this.money(p, -taken, 'confiscated');
      const leader = this.leader;
      if (leader && taken > 0) this.money(leader, taken, `confiscated from ${p.name}`);
      p.campReason = `${reason} A third of your ledger is confiscated.`;
    }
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
      coup = { id: own.id, instigator: own.instigator, answers, weeks: own.weeks, ...this.coupNumbers(own) };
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
        ...(leader || p.id === id ? { suspicion: p.suspicion } : {}),
      })),
      ledger: me.ledger,
      moneyAbroad: me.moneyAbroad,
      traces: me.traces,
      suspicion: me.suspicion,
      campWeeks: me.campWeeks,
      campReason: me.campReason,
      weeksAsLeader: me.weeksAsLeader,
      log: me.log.slice(0, 20),
      reports: me.reports,
      favours: me.favours,
      files: [...me.files],
      tapping: me.tapping,
      square: {
        queue: this.ministries.treasury.inflation >= 15,
        parade: this.ministries.army.parade >= 80,
        tanks: this.ministries.army.divisions >= 2 || (this.lastCoupWeek >= 0 && this.week - this.lastCoupWeek < 8),
      },
      lastCoupWeek: this.lastCoupWeek,
      news: this.news,
      official: { ...this.ministries.propaganda },
      ministries,
      sees,
      ...(leader ? { capital: this.capital, oathWeeks: this.oathWeeks, orderCosts: Object.fromEntries(ORDERS.map((o) => [o.name, this.orderCost(o)])) } : {}),
      lines,
      waits: this.waitsFor(me),
      coup,
      invitations: this.coups.filter((c) => c.answers[id] === 'invited').map((c) => ({ coupId: c.id, from: c.instigator, weeks: c.weeks })),
      inCoups: this.coups
        .filter((c) => c.answers[id] === 'join' || c.answers[id] === 'pretend')
        .map((c) => ({ coupId: c.id, instigator: c.instigator, weeks: c.weeks, pretending: c.answers[id] === 'pretend' })),
      ...(this.over ? {
        scores: this.players
          .map((p) => ({ id: p.id, name: p.name, ledger: p.ledger, weeksAsLeader: p.weeksAsLeader, score: p.ledger + p.weeksAsLeader * SCORE_PER_WEEK_AS_LEADER }))
          .sort((a, b) => b.score - a.score),
        secrets: this.secrets,
      } : {}),
    };
  }
}

