import { Client, type Room } from '@colyseus/sdk';
import { ROOM_NAME, SERVER_PORT, type EraYears, type GameAction, type LeaderLook, type PlayerView, type RoomView } from '@cabinet/shared';
import { game } from './game/game';

/**
 * The browser's connection to the Cabinet server: create or join a room, send the lobby
 * messages and hear every change of the room. The reconnection token is kept per browser
 * tab, so reloading the page puts you back in your seat.
 */

const TOKEN_KEY = 'cabinet-seat';

function serverUrl(): string {
  const env = import.meta.env.VITE_SERVER_URL as string | undefined;
  if (env) return env;
  const ws = location.protocol === 'https:' ? 'wss' : 'ws';
  // In development Vite serves the page and the server has its own port; online the server
  // sends out the page itself, so it is at the page's own address.
  if (import.meta.env.DEV) return `${ws}://${location.hostname}:${SERVER_PORT}`;
  return `${ws}://${location.host}`;
}

class Connection {
  room?: Room;
  view?: RoomView;
  private client = new Client(serverUrl());
  private listeners = new Set<(view: RoomView) => void>();
  private leaveListeners = new Set<() => void>();

  /** Your seat's id (the same after a reconnect). */
  get myId(): string {
    return this.room?.sessionId ?? '';
  }

  onView(fn: (view: RoomView) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onLost(fn: () => void): () => void {
    this.leaveListeners.add(fn);
    return () => this.leaveListeners.delete(fn);
  }

  async create(name: string): Promise<void> {
    this.attach(await this.client.create(ROOM_NAME, { name }));
  }

  async join(code: string, name: string): Promise<void> {
    this.attach(await this.client.joinById(code.toUpperCase(), { name }));
  }

  /** Back into the seat this tab had before a reload; false if there is none any more. */
  async resume(): Promise<boolean> {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) return false;
    try {
      this.attach(await this.client.reconnect(token));
      return true;
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
      return false;
    }
  }

  async leave(): Promise<void> {
    sessionStorage.removeItem(TOKEN_KEY);
    await this.room?.leave();
    this.room = undefined;
    this.view = undefined;
  }

  setNation(nation: string): void {
    this.room?.send('setNation', nation);
  }

  setEra(years: EraYears): void {
    this.room?.send('setEra', years);
  }

  setLook(look: LeaderLook): void {
    this.room?.send('setLook', look);
  }

  draw(): void {
    this.room?.send('draw');
  }

  addTestPlayers(): void {
    this.room?.send('addTestPlayers');
  }

  act(action: GameAction): void {
    this.room?.send('act', action);
  }

  /** Whether you are the room's host (who may pause the clock). */
  isHost(): boolean {
    return !!this.view?.players.find((p) => p.id === this.myId)?.host;
  }

  private attach(room: Room): void {
    this.room = room;
    sessionStorage.setItem(TOKEN_KEY, room.reconnectionToken);
    room.onMessage('room', (view: RoomView) => {
      this.view = view;
      // The token changes after an automatic reconnect; keep the newest one.
      sessionStorage.setItem(TOKEN_KEY, room.reconnectionToken);
      for (const fn of this.listeners) fn(view);
    });
    room.onMessage('you', () => {});
    // From the draw on: your own view of the game, and things to tell you.
    room.onMessage('game', (view: PlayerView) => game.setView(view));
    room.onMessage('notice', (text: string) => game.toast(text));
    room.onLeave(() => {
      if (this.room !== room) return;
      this.room = undefined;
      for (const fn of this.leaveListeners) fn();
    });
  }
}

export const net = new Connection();
