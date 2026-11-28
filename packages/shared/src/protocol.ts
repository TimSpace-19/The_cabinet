import type { LeaderLook } from './look';
import type { EraYears, Role } from './posts';
import type { GameAction, PlayerView } from './rules/view';

/** What travels between the browser and the server while players gather in a room. */

/** The Colyseus room type every game uses. */
export const ROOM_NAME = 'cabinet';
export const SERVER_PORT = 2567;
/** Seconds a player who lost the connection keeps their seat. */
export const RECONNECT_SECONDS = 60;
/** Real milliseconds per game week. */
export const WEEK_MS = 5000;

export type Phase = 'lobby' | 'office';

export interface PlayerInfo {
  id: string;
  name: string;
  host: boolean;
  connected: boolean;
  /** A development-only stand-in, not a real person. */
  test: boolean;
  look: LeaderLook;
  /** Null until the Great Leader is drawn. */
  role: Role | null;
}

/** The room as every player sees it. Milestone 5 adds per-player secrets. */
export interface RoomView {
  code: string;
  phase: Phase;
  nation: string;
  eraYears: EraYears;
  players: PlayerInfo[];
  /** Changes on every draw, so clients play the draw animation once per draw. */
  drawId: number;
}

/** Options the browser sends when it creates or joins a room. */
export interface JoinOptions {
  name: string;
}

/** Messages from the browser to the server. */
export interface ClientMessages {
  setNation: string;
  setEra: number;
  setLook: LeaderLook;
  draw: null;
  /** Development only: fill empty seats with test players. */
  addTestPlayers: null;
  /** Anything done at the desk (see GameAction). */
  act: GameAction;
}

/** Messages from the server to the browser. */
export interface ServerMessages {
  room: RoomView;
  /** Your view of the game, after every change. */
  game: PlayerView;
  /** Something to tell you (a toast). */
  notice: string;
}

/** Room codes avoid letters that are easy to confuse (I, O) and vowels (no rude words). */
export const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
export const CODE_LENGTH = 4;

export function cleanName(raw: unknown, fallback = 'MINISTER'): string {
  const s = typeof raw === 'string' ? raw.replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 12) : '';
  return (s || fallback).toUpperCase();
}

export function cleanNation(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.replace(/[^\p{L}\p{N} .,'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return s.length >= 3 ? s : null;
}
