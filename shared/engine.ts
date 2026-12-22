// Match engine: who plays, who rests, when, and who pays what.
// Pure logic, no browser or server code. Every change function edits the session
// it is given, so callers pass a copy (see `copy`).

export const SPORTS = ['Padel', 'Badminton', 'Pickleball', 'Tennis'] as const;
export type Sport = (typeof SPORTS)[number];
export const CURRENCIES = ['₹', '$', '€', '£', 'RM', 'S$', 'A$', 'R$', 'AED', 'kr'] as const;
export const MAX_NAME = 14;
export const MAX_PLAYERS = 40;
export const MAX_COURTS = 8;

export interface Player {
  id: number;
  name: string;
  /** False once they have left. */
  on: boolean;
  /** Minute of the day they must leave, or null if they stay to the end. */
  until: number | null;
  /** Sits out the next draw. */
  skip: boolean;
  /** Turns used for fairness. Late players start level with the group. */
  load: number;
  games: number;
  wins: number;
  pts: number;
  /** Rounds rested in a row. */
  sat: number;
}

export interface Match { court: number; a: number[]; b: number[]; sa: number; sb: number }

/** All times are minutes after `day` (local midnight at the organiser, epoch ms). */
export interface Session {
  sport: Sport;
  courts: number;
  players: Player[];
  nextId: number;
  round: number;
  matches: Match[];
  /** Player ids of each finished round. */
  hist: number[][];
  mates: Record<string, number>;
  foes: Record<string, number>;
  done: boolean;
  day: number;
  begin: number;
  end: number;
  len: number;
  /** Start of the current round. */
  from: number;
  /** Start of the next round. */
  now: number;
  cost: string;
  cur: string;
  equal: boolean;
}

export interface Column { ids: number[]; tone: 'past' | 'now' | 'next'; at: number }

export const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export function midnight(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function newSession(ms: number, cur: string = '$'): Session {
  const day = midnight(ms);
  const begin = Math.ceil((ms - day) / 60000 / 15) * 15;
  return {
    sport: 'Padel', courts: 1, players: [], nextId: 1, round: 0, matches: [], hist: [], mates: {}, foes: {}, done: false,
    day, begin, end: begin + 120, len: 15, from: begin, now: begin, cost: '', cur, equal: false,
  };
}

export function clock(m: number): string {
  const t = ((Math.round(m) % 1440) + 1440) % 1440;
  const h = Math.floor(t / 60);
  return `${h % 12 || 12}:${String(t % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

const pair = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
export const find = (s: Session, id: number) => s.players.find((p) => p.id === id);
export const nameOf = (s: Session, id: number) => find(s, id)?.name ?? '';
export const busy = (s: Session) => s.matches.flatMap((m) => [...m.a, ...m.b]);
export const matchOf = (s: Session, id: number) => s.matches.find((m) => m.a.includes(id) || m.b.includes(id));
/** Full rounds that still fit after the current one. */
export const roundsLeft = (s: Session) => Math.max(0, Math.floor((s.end - s.now) / s.len));

function roundsFor(s: Session, p: Player): number {
  const n = roundsLeft(s);
  return p.until === null ? n : Math.min(n, Math.max(0, Math.floor((p.until - s.now) / s.len)));
}

// ---------- Players ----------

export const cleanName = (n: string) => n.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim();

/** Adds a player. Returns a message when something needs saying, or ''. */
export function addPlayer(s: Session, raw: string): string {
  const name = cleanName(raw);
  if (!name) return '';
  if (s.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return `${name} is already on the list.`;
  if (s.players.length >= MAX_PLAYERS) return `The list is full at ${MAX_PLAYERS} players.`;
  const p: Player = { id: s.nextId++, name, on: true, until: null, skip: false, load: 0, games: 0, wins: 0, pts: 0, sat: 0 };
  s.players.push(p);
  return s.round ? rejoin(s, p.id) : '';
}

/** Brings a late or returning player in, level with whoever has played least. */
export function rejoin(s: Session, id: number): string {
  const p = find(s, id);
  if (!p) return '';
  const others = s.players.filter((x) => x.on && x.id !== id).map((x) => x.load);
  p.load = Math.max(p.load, others.length ? Math.min(...others) : 0);
  p.on = true;
  p.skip = false;
  p.sat = 0;
  if (p.until !== null && p.until < s.now + s.len) p.until = null;
  return s.done ? `${p.name} is back.` : `${p.name} is in from the next round.`;
}

/** Takes someone out of the current round, for one round (skip) or for good. */
export function takeOut(s: Session, id: number, skip: boolean): string {
  const p = find(s, id);
  if (!p) return '';
  const what = skip ? ' skips. ' : ' left. ';
  const m = matchOf(s, id);
  if (!skip) p.on = false;
  if (!m) {
    if (!skip) return `${p.name} left. The plan is updated.`;
    p.skip = !p.skip;
    return p.name + (p.skip ? ' will skip the next round.' : ' can play the next round.');
  }
  const playing = busy(s);
  const sub = s.players
    .filter((x) => x.on && x.id !== id && !x.skip && !playing.includes(x.id))
    .sort((a, b) => a.load - b.load || b.sat - a.sat)[0];
  if (sub) {
    const swap = (t: number[]) => t.map((x) => (x === id ? sub.id : x));
    m.a = swap(m.a);
    m.b = swap(m.b);
    return `${p.name}${what}${sub.name} is on court ${m.court}.`;
  }
  s.matches = s.matches.filter((x) => x !== m);
  return `${p.name}${what}Not enough players for court ${m.court}.`;
}

/** Moves a player's leaving time by 15 minutes. */
export function moveLeaving(s: Session, id: number, dir: 1 | -1): void {
  const p = find(s, id);
  if (!p) return;
  if (dir < 0) p.until = Math.max(s.now + s.len, (p.until ?? s.end) - 15);
  else if (p.until !== null) p.until = p.until + 15 >= s.end ? null : p.until + 15;
}

// ---------- Time ----------

export function moveBegin(s: Session, d: number): void {
  if (s.round) return;
  const to = Math.min(1425, Math.max(0, s.begin + d));
  const by = to - s.begin;
  s.begin = s.from = s.now = to;
  s.end += by;
  s.players.forEach((p) => { if (p.until !== null) p.until += by; });
}

export function moveEnd(s: Session, d: number): void {
  const min = s.round ? s.now : s.begin + s.len;
  s.end = Math.min(s.begin + 720, Math.max(min, s.end + d));
  s.players.forEach((p) => { if (p.until !== null && p.until >= s.end) p.until = null; });
}

export function moveLen(s: Session, d: number): void {
  s.len = Math.min(60, Math.max(5, s.len + d));
  if (!s.round) s.end = Math.max(s.end, s.begin + s.len);
}

/**
 * If the real clock is behind the plan, move the plan to the real time.
 * Only when it is a believable delay and at least one round still fits.
 * Returns the minutes moved.
 */
export function catchUp(s: Session, ms: number): number {
  const real = Math.ceil((ms - s.day) / 60000);
  const by = real - s.now;
  if (by < 2 || by > 60 || s.end - real < s.len) return 0;
  s.now = real;
  return by;
}

// ---------- Rounds ----------

/** Chooses who plays the next round, so games come out level by the end. */
function pick(s: Session): { n: number; ids: number[]; note: string } {
  const over = roundsLeft(s) === 0;
  const gone: string[] = [];
  s.players.forEach((p) => {
    if (p.on && p.until !== null && p.until < s.now + s.len) { p.on = false; gone.push(p.name); }
  });
  const act = s.players.filter((p) => p.on);
  const can = act.filter((p) => !p.skip);
  const n = Math.min(s.courts, Math.floor(can.length / 4));
  const room = new Map(act.map((p) => [p.id, Math.max(0, (over ? 1 : roundsFor(s, p)) - (p.skip ? 1 : 0))]));
  const roomOf = (p: Player) => room.get(p.id) ?? 0;

  // Places still to fill before the court time ends.
  let spots = 0;
  for (let k = 0; k < Math.max(1, roundsLeft(s)); k++) {
    const here = act.filter((p) => (p.skip ? k > 0 && roomOf(p) >= k : roomOf(p) > k)).length;
    spots += 4 * Math.min(s.courts, Math.floor(here / 4));
  }
  // Find the level everyone can reach if those places are shared evenly.
  let lo = 0;
  let hi = 200;
  const need = (p: Player, level: number) => Math.min(roomOf(p), Math.max(0, level - p.load));
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (act.reduce((sum, p) => sum + need(p, mid), 0) < spots) lo = mid; else hi = mid;
  }
  // Least slack first: people who must play now to reach their share.
  const slack = (p: Player) => roomOf(p) - need(p, hi) - p.sat * 1.5;
  const ids = can.slice().sort((a, b) => slack(a) - slack(b) || a.load - b.load || a.id - b.id).slice(0, n * 4).map((p) => p.id);
  return { n, ids, note: gone.length ? `${gone.join(' and ')} had to go. This round is set without them.` : '' };
}

/** Sets up the next round. `quick` skips the search for fresh partners (used for forecasts). */
export function draw(s: Session, quick = false): string {
  const { n, ids, note } = pick(s);
  s.players.forEach((p) => { p.skip = false; });
  let seed = 7 + s.round * 13;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  let best = ids;
  let low = Infinity;
  for (let t = 0; t < (quick ? 0 : 400) && low > 0; t++) {
    const x = ids.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [x[i], x[j]] = [x[j]!, x[i]!];
    }
    let c = 0;
    for (let i = 0; i < x.length; i += 4) {
      const [a, b, d, e] = x.slice(i, i + 4) as [number, number, number, number];
      const mates = (p: number, q: number) => (s.mates[pair(p, q)] ?? 0) ** 2;
      const foes = (p: number, q: number) => (s.foes[pair(p, q)] ?? 0) ** 2;
      c += 9 * (mates(a, b) + mates(d, e)) + foes(a, d) + foes(a, e) + foes(b, d) + foes(b, e);
    }
    if (c < low) { low = c; best = x; }
  }
  s.matches = Array.from({ length: n }, (_, i) => ({
    court: i + 1, a: best.slice(i * 4, i * 4 + 2), b: best.slice(i * 4 + 2, i * 4 + 4), sa: 0, sb: 0,
  }));
  s.round += 1;
  s.from = s.now;
  s.now += s.len;
  s.done = false;
  return note;
}

/** Records the current round as played. */
export function commit(s: Session): void {
  const add = (o: Record<string, number>, a: number, b: number) => { const k = pair(a, b); o[k] = (o[k] ?? 0) + 1; };
  const played = busy(s);
  s.matches.forEach((m) => {
    add(s.mates, m.a[0]!, m.a[1]!);
    add(s.mates, m.b[0]!, m.b[1]!);
    m.a.forEach((x) => m.b.forEach((y) => add(s.foes, x, y)));
    ([[m.a, m.sa, m.sb], [m.b, m.sb, m.sa]] as const).forEach(([team, us, them]) => team.forEach((id) => {
      const p = find(s, id);
      if (!p) return;
      p.load += 1; p.games += 1; p.pts += us; p.sat = 0;
      if (us > them) p.wins += 1;
    }));
  });
  s.players.forEach((p) => { if (p.on && !played.includes(p.id)) p.sat += 1; });
  if (played.length) s.hist.push(played);
}

/** Finished, or its court time ended hours ago. */
export const isOver = (s: Session, ms: number) => s.done || ms > s.day + (s.end + 180) * 60000;

export function startPlay(s: Session, ms: number): string {
  s.day = midnight(ms);
  const by = catchUp(s, ms);
  const note = draw(s);
  return note || (by ? `Starting ${by} min after the plan, so the plan is updated.` : '');
}

/** Finishes this round and sets the next, or ends the session when time is up. */
export function nextRound(s: Session, ms: number): string {
  if (s.done) return draw(s) || 'One more round.';
  const last = s.round;
  commit(s);
  if (roundsLeft(s) === 0) { finish(s); return `Round ${last} saved.`; }
  const by = catchUp(s, ms);
  const note = draw(s);
  return note || (by ? `Running ${by} min late. The plan is updated.` : `Round ${last} saved.`);
}

function finish(s: Session): void { s.matches = []; s.done = true; }

/** Ends early. The round in progress counts only on courts that have a score. */
export function endNow(s: Session): void {
  s.matches = s.matches.filter((m) => m.sa + m.sb > 0);
  if (s.matches.length) commit(s);
  finish(s);
}

/** Every round from first to last: played, being played, and planned. */
export function forecast(s: Session): Column[] {
  const x = copy(s);
  const cols: Column[] = x.hist.map((ids) => ({ ids, tone: 'past', at: 0 }));
  if (x.matches.length) { cols.push({ ids: busy(x), tone: 'now', at: x.from }); commit(x); }
  if (!s.done) {
    for (let k = 0; k < 150 && roundsLeft(x) > 0; k++) {
      draw(x, true);
      if (!x.matches.length) break;
      cols.push({ ids: busy(x), tone: 'next', at: x.from });
      commit(x);
    }
  }
  return cols;
}

/** The next round as it will be drawn if nothing changes, or null if there is none. */
export function peekNext(s: Session): Session | null {
  if (s.done || roundsLeft(s) === 0) return null;
  const x = copy(s);
  commit(x);
  draw(x);
  return x;
}

// ---------- Results ----------

export const ranking = (s: Session) =>
  s.players.filter((p) => p.games).sort((a, b) => b.wins - a.wins || b.pts - a.pts || a.games - b.games || a.id - b.id);

/** Splits the cost to the last cent. Largest remainders get the spare cents. */
export function shares(s: Session): { player: Player; cents: number }[] {
  const who = s.players.filter((p) => p.games);
  const weight = (p: Player) => (s.equal ? 1 : p.games);
  const total = Math.round((parseFloat(s.cost) || 0) * 100);
  const sum = who.reduce((a, p) => a + weight(p), 0) || 1;
  const rows = who.map((player) => {
    const exact = (total * weight(player)) / sum;
    return { player, cents: Math.floor(exact), rest: exact % 1 };
  });
  let spare = total - rows.reduce((a, r) => a + r.cents, 0);
  if (rows.length) {
    rows.slice().sort((a, b) => b.rest - a.rest || a.player.id - b.player.id).forEach((r) => { if (spare > 0) { r.cents += 1; spare -= 1; } });
  }
  return rows.sort((a, b) => b.cents - a.cents || a.player.id - b.player.id).map(({ player, cents }) => ({ player, cents }));
}

export const money = (cur: string, cents: number) =>
  cur + (/^[a-z]{2,}$/i.test(cur) ? ' ' : '') + (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------- Safety ----------

/** Checks that data from storage or the network has the shape the screens rely on. */
export function isSession(v: unknown): v is Session {
  if (!v || typeof v !== 'object') return false;
  const s = v as Session;
  const num = (...x: unknown[]) => x.every((n) => typeof n === 'number' && Number.isFinite(n));
  const ids = (x: unknown, size?: number) => Array.isArray(x) && (size === undefined || x.length === size) && x.every((n) => num(n));
  const counts = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x) && Object.values(x).every((n) => num(n));
  return SPORTS.includes(s.sport)
    && num(s.courts, s.nextId, s.round, s.day, s.begin, s.end, s.len, s.from, s.now)
    && s.courts >= 1 && s.courts <= MAX_COURTS && s.len >= 5 && s.len <= 60 && s.end - s.now <= 1440 && s.round >= 0
    && typeof s.done === 'boolean' && typeof s.equal === 'boolean'
    && typeof s.cost === 'string' && s.cost.length <= 10 && typeof s.cur === 'string' && s.cur.length <= 4
    && Array.isArray(s.players) && s.players.length <= MAX_PLAYERS
    && s.players.every((p) => p && num(p.id, p.load, p.games, p.wins, p.pts, p.sat) && typeof p.name === 'string' && p.name.length > 0 && p.name.length <= MAX_NAME
      && typeof p.on === 'boolean' && typeof p.skip === 'boolean' && (p.until === null || num(p.until)))
    && new Set(s.players.map((p) => p.id)).size === s.players.length
    && Array.isArray(s.matches) && s.matches.length <= MAX_COURTS && s.matches.every((m) => m && num(m.court, m.sa, m.sb) && ids(m.a, 2) && ids(m.b, 2))
    && Array.isArray(s.hist) && s.hist.length <= 300 && s.hist.every((h) => ids(h))
    && counts(s.mates) && counts(s.foes);
}
