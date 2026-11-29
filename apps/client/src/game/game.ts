import {
  DEFAULT_LOOK, MINISTRY_POSTS, NATIONS, WEEK_MS, World, botsAct, randomLook,
  type GameAction, type LeaderLook, type MinistryStats, type Ministry, type OtherPlayer, type PlayerView, type Post, type Report, type Role,
} from '@cabinet/shared';

/**
 * Your view of the game, as the server (or the local single-player world) sends it, plus
 * the way back: `act` passes what you do at the desk to whoever runs the rules. The desk
 * and its panels only read from here.
 */

export type { Role };

type Listener = () => void;

/** Where actions go: the server in a room game, a World in this tab for ?desk. */
interface Driver {
  act(a: GameAction): void;
}

export class Game {
  view!: PlayerView;
  private driver: Driver | null = null;
  private listeners = new Set<Listener>();
  private toastListeners = new Set<(message: string) => void>();
  /** The single-player world (only for ?desk). */
  private local?: World;
  /** Development only: stops the single-player clock so a test screen holds still. */
  frozen = false;
  /** Development only: a test screen can force the time of day in the window. */
  devPhase: 'dawn' | 'day' | 'dusk' | 'night' | null = null;

  // ------------------------------------------------------------ events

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
    if (message) for (const fn of this.toastListeners) fn(message);
  }

  /** Whether you may pause the clock: the room's host (always you on the single-player desk). */
  isHost: () => boolean = () => true;

  get ready(): boolean {
    return !!this.view;
  }

  /** A new view arrived. */
  setView(view: PlayerView): void {
    this.view = view;
    this.changed();
  }

  // ------------------------------------------------------------ connecting

  /** Room game: actions go to the server, views come back through `setView`. */
  goOnline(send: (a: GameAction) => void): void {
    this.local = undefined;
    this.driver = { act: send };
  }

  /** Single-player desk (?desk): you are the Army; four test players fill the cabinet. */
  goOffline(): void {
    if (this.local) return;
    const names = ['YOU', 'MAX', 'ANNA', 'LEV', 'IVO'];
    const roles: Role[] = ['army', 'police', 'treasury', 'propaganda', 'leader'];
    const world = new World({
      nation: NATIONS[0],
      eraYears: 6,
      players: names.map((name, i) => ({ id: name.toLowerCase(), name, role: roles[i], look: i === 0 ? DEFAULT_LOOK : randomLook(), test: i > 0 })),
    });
    world.hostId = 'you';
    world.onNotice = (to, text) => {
      if (to === 'all' || to === 'you') this.toast(text);
    };
    this.local = world;
    this.driver = {
      act: (a) => {
        world.act('you', a);
        this.setView(world.viewFor('you'));
      },
    };
    setInterval(() => {
      if (this.frozen) return;
      world.tick();
      botsAct(world);
      this.setView(world.viewFor('you'));
    }, WEEK_MS);
    this.setView(world.viewFor('you'));
  }

  /** Development keys on the single-player desk: take another post; whoever held it gets yours. */
  becomeRole(role: Role): void {
    const w = this.local;
    if (!w) return;
    const me = w.player('you')!;
    const holder = w.players.find((p) => p !== me && p.role === role);
    if (!holder) return;
    [holder.role, me.role] = [me.role, role];
    this.setView(w.viewFor('you'));
  }

  /** Development only: the single-player world, for test screens. */
  get devWorld(): World | undefined {
    return this.local;
  }

  act(a: GameAction): void {
    this.driver?.act(a);
  }

  // ------------------------------------------------------------ reading the view

  get me(): string {
    return this.view.me;
  }

  get myName(): string {
    return this.name(this.me);
  }

  name(id: string): string {
    return this.view.players.find((p) => p.id === id)?.name ?? '???';
  }

  player(id: string): OtherPlayer | undefined {
    return this.view.players.find((p) => p.id === id);
  }

  get myRole(): Role {
    return this.player(this.me)!.role;
  }

  get isLeader(): boolean {
    return this.myRole === 'leader';
  }

  /** Your ministry, or the Army as a stand-in while you rule. */
  get myMinistry(): Ministry {
    return this.isLeader ? 'army' : (this.myRole as Ministry);
  }

  get myPosts(): Post[] {
    return this.isLeader ? [] : MINISTRY_POSTS[this.myMinistry];
  }

  /** Whether your post lets you see a classified number. */
  sees(post: Post): boolean {
    return this.view.sees.includes(post);
  }

  stats<P extends Post>(post: P): MinistryStats[P] | undefined {
    return this.view.ministries[post] as MinistryStats[P] | undefined;
  }

  get leader(): OtherPlayer | undefined {
    return this.view.players.find((p) => p.role === 'leader');
  }

  get leaderName(): string {
    return this.leader?.name ?? '???';
  }

  get leaderLook(): LeaderLook {
    return this.leader?.look ?? DEFAULT_LOOK;
  }

  /** Every minister but you (the targets of deals, invitations and orders). */
  get otherMinisters(): OtherPlayer[] {
    return this.view.players.filter((p) => p.id !== this.me && p.role !== 'leader');
  }

  get unreadTotal(): number {
    return this.view.lines.reduce((sum, l) => sum + l.unread, 0) + this.view.invitations.length;
  }

  /** Weeks until the coup you are in (yours, or one you joined), if a countdown runs. */
  get coupWeeks(): number | null {
    if (this.view.coup?.weeks != null) return this.view.coup.weeks;
    const joined = this.view.inCoups.find((c) => c.weeks != null);
    return joined ? joined.weeks : null;
  }

  // ------------------------------------------------------------ actions with a little local polish

  /** Stamps a report; it leaves your desk at once, the server confirms a moment later. */
  stamp(report: Report, choice: number): void {
    this.view.reports = this.view.reports.filter((r) => r !== report);
    this.act({ t: 'stamp', reportId: report.id, choice });
  }
}

/** The one game of this browser tab. */
export const game = new Game();
