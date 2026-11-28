import { Room, matchMaker, type Client } from '@colyseus/core';
import {
  CODE_LENGTH, CODE_LETTERS, DEFAULT_LOOK, ERA_YEARS, MAX_PLAYERS, MIN_PLAYERS, NATIONS, RECONNECT_SECONDS, WEEK_MS,
  World, botsAct, cleanLook, cleanName, cleanNation, ministriesFor, randomLook,
  type EraYears, type GameAction, type JoinOptions, type PlayerInfo, type RoomView,
} from '@cabinet/shared';

/** Names for development test players, used in this order. */
const TEST_NAMES = ['MAX', 'ANNA', 'LEV', 'IVO', 'NINA', 'OSKAR'];

const devMode = process.env.NODE_ENV !== 'production';

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function freeCode(): Promise<string> {
  for (let tries = 0; tries < 50; tries++) {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) code += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
    if ((await matchMaker.query({ roomId: code })).length === 0) return code;
  }
  throw new Error('No free room code');
}

/**
 * One game: players gather in the lobby, the host sets the nation and the length, the
 * Great Leader is drawn and the ministries are handed out. Every change is sent to every
 * player as one `room` message (a handful of players, so no need for delta updates).
 */
export class CabinetRoom extends Room {
  maxClients = MAX_PLAYERS;

  private view: RoomView = { code: '', phase: 'lobby', nation: NATIONS[0], eraYears: 6, players: [], drawId: 0 };
  /** The game itself, from the draw on. The room only passes actions in and views out. */
  private world: World | null = null;

  async onCreate(): Promise<void> {
    this.roomId = await freeCode();
    this.view.code = this.roomId;

    this.onMessage('setNation', (client, raw: unknown) => {
      const nation = cleanNation(raw);
      if (this.isHost(client) && this.view.phase === 'lobby' && nation) this.update(() => (this.view.nation = nation));
    });
    this.onMessage('setEra', (client, raw: unknown) => {
      if (this.isHost(client) && this.view.phase === 'lobby' && ERA_YEARS.includes(raw as EraYears)) this.update(() => (this.view.eraYears = raw as EraYears));
    });
    this.onMessage('setLook', (client, raw: unknown) => {
      const look = cleanLook(raw);
      const me = this.player(client.sessionId);
      if (me && look) this.update(() => (me.look = look));
    });
    this.onMessage('draw', (client) => {
      if (this.isHost(client) && this.view.phase === 'lobby' && this.view.players.length >= MIN_PLAYERS) this.update(() => this.draw());
    });
    this.onMessage('act', (client, action: GameAction) => {
      if (!this.world || !action || typeof action !== 'object' || typeof action.t !== 'string') return;
      this.world.act(client.sessionId, action);
      this.sendGame();
    });
    this.onMessage('addTestPlayers', (client) => {
      if (!devMode || !this.isHost(client) || this.view.phase !== 'lobby') return;
      this.update(() => {
        const taken = new Set(this.view.players.map((p) => p.name));
        for (const name of TEST_NAMES) {
          if (this.view.players.length >= MAX_PLAYERS) break;
          if (taken.has(name)) continue;
          this.view.players.push({ id: `test-${name}`, name, host: false, connected: true, test: true, look: randomLook(), role: null });
        }
      });
      this.lockIfFull();
    });
  }

  /** Refuses players once the room is full or the Leader has been drawn. */
  onAuth(_client: Client, options: JoinOptions): JoinOptions {
    if (this.view.phase !== 'lobby') throw new Error('This cabinet has already been formed.');
    if (this.view.players.length >= MAX_PLAYERS) throw new Error('This cabinet is full.');
    return options;
  }

  onJoin(client: Client, options: JoinOptions): void {
    // Two players with the same name would be confusing in chat and coups: number them.
    let name = cleanName(options?.name);
    const names = new Set(this.view.players.map((p) => p.name));
    for (let n = 2; names.has(name); n++) name = `${cleanName(options?.name).slice(0, 10)} ${n}`;
    this.update(() => {
      this.view.players.push({ id: client.sessionId, name, host: !this.view.players.some((p) => p.host), connected: true, test: false, look: { ...DEFAULT_LOOK }, role: null });
    });
    client.send('you', client.sessionId);
    this.lockIfFull();
  }

  /** A dropped connection keeps its seat for a while, so a page reload does not lose it. */
  async onDrop(client: Client): Promise<void> {
    const me = this.player(client.sessionId);
    if (me) this.update(() => (me.connected = false));
    this.setConnected(client.sessionId, false);
    this.allowReconnection(client, RECONNECT_SECONDS);
  }

  onReconnect(client: Client): void {
    const me = this.player(client.sessionId);
    if (me) this.update(() => (me.connected = true));
    client.send('you', client.sessionId);
    this.setConnected(client.sessionId, true);
  }

  /** Gone for good: in the lobby the seat frees up; after the draw it stays, empty. */
  async onLeave(client: Client): Promise<void> {
    this.update(() => {
      const me = this.player(client.sessionId);
      if (!me) return;
      me.connected = false;
      if (this.view.phase === 'lobby') this.view.players = this.view.players.filter((p) => p !== me);
      if (me.host || !this.view.players.some((p) => p.host)) {
        me.host = false;
        const next = this.view.players.find((p) => !p.test && p.connected);
        if (next) next.host = true;
      }
    });
    if (this.view.phase === 'lobby' && this.view.players.length < MAX_PLAYERS) await this.unlock();
  }

  // ------------------------------------------------------------ helpers

  private player(id: string): PlayerInfo | undefined {
    return this.view.players.find((p) => p.id === id);
  }

  private isHost(client: Client): boolean {
    return !!this.player(client.sessionId)?.host;
  }

  private lockIfFull(): void {
    if (this.view.players.length >= MAX_PLAYERS) void this.lock();
  }

  /** Runs a change and sends the new room to everyone. */
  private update(change: () => void): void {
    change();
    this.broadcast('room', this.view);
    this.sendGame();
  }

  private setConnected(id: string, on: boolean): void {
    const p = this.world?.player(id);
    if (p) p.connected = on;
    this.sendGame();
  }

  /** Each player gets their own view of the game: their secrets and nobody else's. */
  private sendGame(): void {
    if (!this.world) return;
    this.world.hostId = this.view.players.find((p) => p.host)?.id ?? null;
    for (const client of this.clients) {
      if (this.world.player(client.sessionId)) client.send('game', this.world.viewFor(client.sessionId));
    }
  }

  /** Starts the game: one World for the room, a week every WEEK_MS. */
  private startWorld(): void {
    const world = new World({
      nation: this.view.nation,
      eraYears: this.view.eraYears,
      players: this.view.players.map((p) => ({ id: p.id, name: p.name, role: p.role!, look: p.look, test: p.test })),
    });
    world.onNotice = (to, text) => {
      if (to === 'all') this.broadcast('notice', text);
      else this.clients.find((c) => c.sessionId === to)?.send('notice', text);
    };
    this.world = world;
    this.clock.setInterval(() => {
      world.tick();
      botsAct(world);
      this.sendGame();
    }, WEEK_MS);
  }

  /** Draws the Great Leader at random and hands out the ministries. */
  private draw(): void {
    const players = shuffle(this.view.players);
    const ministries = shuffle(ministriesFor(players.length));
    players[0].role = 'leader';
    players.slice(1).forEach((p, i) => (p.role = ministries[i]));
    this.view.phase = 'office';
    this.view.drawId++;
    void this.lock();
    this.startWorld();
  }
}
