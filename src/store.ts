import { useEffect, useState } from 'preact/hooks';
import { ID, KEY, type Save, type Shared } from '../shared/api';
import { addPlayer, copy, isOver, isSession, MAX_COURTS, newSession, SPORTS, type Session, type Sport } from '../shared/engine';
import { watch } from './live';

// The organiser's phone owns the session. It works with no signal and sends
// changes to the server, for the players' phones, whenever it can.

export type SyncStatus = 'local' | 'saving' | 'saved' | 'offline' | 'denied';
/** The last group, with its link. The link stays the same every week. */
export interface Group { names: string[]; sport: Sport; courts: number; len: number; cur: string; id: string; key: string; rev: number }

interface Active { id: string; key: string; rev: number; dirty: boolean; at: number; session: Session; /** A new session that will take over its group's old link. */ replacing: boolean }
export interface State extends Active { note: string; undo: Session | null; sync: SyncStatus }

const FRESH_FOR = 12 * 3600_000;

// ---------- Phone storage ----------

function read<T>(name: string, ok: (v: any) => boolean): T | null {
  try { const v = JSON.parse(localStorage.getItem(name) ?? 'null'); return v && ok(v) ? (v as T) : null; } catch { return null; }
}
function write(name: string, v: unknown): void {
  try { localStorage.setItem(name, JSON.stringify(v)); } catch { /* private mode or full: keep going in memory */ }
}
const isMap = (v: any) => typeof v === 'object' && !Array.isArray(v);

/** Adds to a small stored map and forgets the oldest entries. */
function remember(name: string, id: string, value: string | number): void {
  const all = Object.entries(read<Record<string, string | number>>(name, isMap) ?? {}).filter(([k]) => k !== id);
  write(name, Object.fromEntries([...all, [id, value]].slice(-30)));
}
export const keyFor = (id: string) => {
  const k = read<Record<string, string>>('dm.keys', isMap)?.[id];
  return typeof k === 'string' && KEY.test(k) ? k : null;
};
export const saveKey = (id: string, key: string) => remember('dm.keys', id, key);
// Kept by name, because a player's number can change from week to week.
export const whoAmI = (id: string) => read<Record<string, string>>('dm.me', isMap)?.[id] ?? null;
export const iAm = (id: string, name: string) => remember('dm.me', id, name);

export const lastGroup = () => read<Group>('dm.group', (g) =>
  Array.isArray(g.names) && g.names.length > 0 && g.names.every((n: unknown) => typeof n === 'string') && SPORTS.includes(g.sport)
  && Number.isInteger(g.courts) && Number.isInteger(g.len) && typeof g.cur === 'string' && ID.test(g.id) && KEY.test(g.key) && Number.isInteger(g.rev));
const keepGroup = ({ session: s, id, key, rev }: Pick<Active, 'session' | 'id' | 'key' | 'rev'>) => write('dm.group', { id, key, rev, names: s.players.map((p) => p.name), sport: s.sport, courts: s.courts, len: s.len, cur: s.cur } satisfies Group);

// ---------- State ----------

function random(size: number, letters: string): string {
  return [...crypto.getRandomValues(new Uint8Array(size))].map((b) => letters[b % letters.length]).join('');
}
const makeId = () => random(10, 'abcdefghjkmnpqrstuvwxyz23456789a'); // 32 letters, so no bias
const makeKey = () => random(32, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_');

function homeCurrency(): string {
  const region = navigator.language.split('-').pop()?.toUpperCase() ?? '';
  const by: Record<string, string> = { IN: '₹', GB: '£', MY: 'RM', SG: 'S$', AU: 'A$', BR: 'R$', AE: 'AED', SE: 'kr', DK: 'kr', NO: 'kr' };
  return by[region] ?? (['DE', 'FR', 'ES', 'IT', 'NL', 'BE', 'PT', 'AT', 'IE', 'FI', 'GR'].includes(region) ? '€' : '$');
}

const blank = (): State => {
  const g = lastGroup();
  const session = newSession(Date.now(), g?.cur ?? homeCurrency());
  if (g) session.sport = g.sport;
  return { id: makeId(), key: makeKey(), rev: 0, dirty: false, at: Date.now(), session, note: '', undo: null, sync: 'local', replacing: false };
};

function load(): State {
  const a = read<Active>('dm.active', (v) => ID.test(v.id) && KEY.test(v.key) && Number.isInteger(v.rev) && isSession(v.session));
  if (!a || Date.now() - a.at > FRESH_FOR || (!a.session.round && !a.session.players.length)) {
    if (a?.session.round) keepGroup(a);
    return blank();
  }
  return { ...a, replacing: a.replacing === true, note: '', undo: null, sync: a.session.round ? 'saving' : 'local' };
}

let state: State = load();
const listeners = new Set<() => void>();
function set(patch: Partial<State>): void {
  state = { ...state, ...patch };
  const { id, key, rev, dirty, at, session, replacing } = state;
  write('dm.active', { id, key, rev, dirty, at, session, replacing });
  listeners.forEach((f) => f());
}

export function useOrganiser(): State {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  return state;
}

/** Runs a change on a copy of the session. The change may return a message to show. */
export function change(fn: (s: Session) => string | void, undoable = false): void {
  const before = state.session;
  const session = copy(before);
  const note = fn(session) ?? '';
  set({ session, note, undo: undoable ? before : null, at: Date.now(), dirty: true });
  if (session.round) sendSoon();
}
export function undo(): void {
  if (!state.undo) return;
  set({ session: state.undo, undo: null, note: '', at: Date.now(), dirty: true });
  sendSoon();
}
export const clearNote = () => { if (state.note || state.undo) set({ note: '', undo: null }); };

export const saveGroup = () => keepGroup(state);

/** Fills a new session with the last group, on the group's own link. */
export function bringGroup(g: Group): void {
  change((x) => {
    g.names.forEach((n) => addPlayer(x, n));
    x.sport = g.sport; x.cur = g.cur;
    x.courts = Math.min(MAX_COURTS, Math.max(1, g.courts));
    x.len = Math.min(60, Math.max(5, g.len));
  });
  set({ id: g.id, key: g.key, rev: g.rev, replacing: true });
}

/** A private link brings its group back, even on a phone that remembers nothing. */
export function restoreGroup(id: string, key: string, shared: Shared): void {
  saveKey(id, key);
  keepGroup({ id, key, rev: shared.rev, session: shared.session });
}

export function startNew(): void {
  if (state.session.players.length) saveGroup(); // so late joiners are in next week's group
  stop?.(); stop = null;
  clearTimeout(timer); due = 0;
  state = blank();
  set({});
}

/** Makes this phone the organiser of an existing session. */
export function openAsOrganiser(id: string, key: string, shared: Shared): void {
  saveKey(id, key);
  if (state.id !== id) {
    clearTimeout(timer); due = 0;
    set({ id, key, rev: shared.rev, session: shared.session, dirty: false, replacing: false, at: Date.now(), note: '', undo: null, sync: 'saved' });
  }
  follow();
}

// ---------- Sync ----------

// One per tab, so two open tabs never mistake each other's changes for their own.
const writer = (() => {
  try { const w = sessionStorage.getItem('dm.tab') ?? random(12, 'abcdefghijklmnopqrstuvwxyz012345'); sessionStorage.setItem('dm.tab', w); return w; } catch { return random(12, 'abcdefghijklmnopqrstuvwxyz012345'); }
})();

let timer = 0;
let due = 0; // when the waiting save will run, 0 if none
let sending = false;
let fails = 0;
let stop: (() => void) | null = null;

function sendSoon(wait = 500): void {
  if (state.sync === 'denied') return;
  if (state.sync !== 'offline') set({ sync: 'saving' });
  // Keep an earlier save, so steady tapping cannot hold back the players' updates.
  const at = Date.now() + wait;
  if (due && due <= at) return;
  clearTimeout(timer);
  due = at;
  timer = window.setTimeout(() => { due = 0; void send(); }, wait);
}

function adopt(d: Shared, note: string): void {
  if (!isSession(d.session)) return;
  set({ rev: d.rev, session: d.session, dirty: false, replacing: false, undo: null, note, sync: 'saved', at: Date.now() });
}

async function send(): Promise<void> {
  if (sending) { sendSoon(300); return; }
  if (!state.session.round || !state.dirty) return;
  sending = true;
  const { id, key, rev, session } = state;
  try {
    const res = await fetch(`/api/g/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ base: rev, writer, session } satisfies Save),
      signal: AbortSignal.timeout(12000),
    });
    if (state.id !== id) return; // a new session was started meanwhile
    if (res.ok) {
      const done = (await res.json()) as { rev: number };
      fails = 0;
      const more = state.session !== session;
      set({ rev: done.rev, replacing: false, dirty: more, sync: more ? 'saving' : 'saved' });
      saveKey(id, key);
      follow();
      if (more) sendSoon(100);
    } else if (res.status === 409) {
      const theirs = (await res.json()) as Shared;
      // Our own save got through but its answer was lost: carry on from it.
      // Or last week's session is still on this group's link: replace it, unless it is being played now.
      if (theirs.writer === writer || (state.replacing && isOver(theirs.session, Date.now()))) { set({ rev: theirs.rev }); sendSoon(0); } else adopt(theirs, 'Another phone changed this session. Showing the latest.');
    } else if (res.status === 401 || res.status === 403) {
      // A new session on a group link we cannot change gets a link of its own.
      if (state.replacing) { set({ id: makeId(), key: makeKey(), rev: 0, replacing: false }); saveGroup(); sendSoon(0); } else set({ sync: 'denied' });
    } else {
      throw new Error(String(res.status));
    }
  } catch {
    if (state.id !== id) return;
    set({ sync: 'offline' });
    sendSoon(Math.min(30000, 2000 * 2 ** fails++));
  } finally {
    sending = false;
  }
}

/** Listens for changes made by the same organiser on another phone. */
function follow(): void {
  if (stop) return;
  const { id } = state;
  stop = watch(id, (d) => {
    if (state.id === id && d.rev > state.rev && d.writer !== writer && !state.dirty) adopt(d, '');
  }, (s) => { if (s === 'missing') stop = null; });
}

/** Call once when the organiser's screens open. */
export function resume(): void {
  if (!state.session.round) return;
  if (state.dirty) sendSoon(0); else { set({ sync: 'saved' }); follow(); }
}
window.addEventListener('online', () => { if (state.dirty && state.session.round) { fails = 0; sendSoon(0); } });
