import { describe, expect, it } from 'vitest';
import * as E from '../shared/engine';
import { readNames } from '../shared/names';

const T0 = new Date(2026, 11, 22, 19, 0).getTime();
const at = (min: number) => T0 + min * 60000;
function make(players: number, courts: number, hours = 2): E.Session {
  const s = E.newSession(T0);
  s.courts = courts; s.end = s.begin + hours * 60;
  for (let i = 1; i <= players; i++) E.addPlayer(s, `P${i}`);
  return s;
}
function play(s: E.Session) {
  E.startPlay(s, T0);
  for (let i = 0; i < 100 && !s.done; i++) E.nextRound(s, T0);
  return s;
}
const spread = (s: E.Session) => { const g = s.players.filter((p) => p.on && p.until === null).map((p) => p.games); return Math.max(...g) - Math.min(...g); };

describe('fair rounds', () => {
  it('keeps games within one for any group that stays to the end', () => {
    const bad: string[] = [];
    for (let p = 4; p <= 26; p++) for (let c = 1; c <= 5; c++) for (const h of [1, 2, 3]) {
      if (spread(play(make(p, c, h))) > 1) bad.push(`${p} players, ${c} courts, ${h} h`);
    }
    expect(bad).toEqual([]);
  });
  it('plays exactly what the plan showed', () => {
    const s = make(10, 2);
    E.find(s, 2)!.until = s.begin + 60;
    const cols = E.forecast(s);
    const planned = s.players.map((p) => cols.filter((c) => c.ids.includes(p.id)).length);
    play(s);
    expect(s.players.map((p) => p.games)).toEqual(planned);
    expect(planned[1]).toBe(4); // leaves after 4 rounds and plays them all
  });
  it('mixes partners', () => {
    const s = play(make(10, 2));
    expect(Math.max(...Object.values(s.mates))).toBeLessThanOrEqual(2);
  });
  it('shows the real next round', () => {
    const s = make(11, 2); E.startPlay(s, T0);
    const next = E.peekNext(s)!; E.nextRound(s, T0);
    expect(s.matches).toEqual(next.matches);
  });
  it('never puts anyone on two courts or on court after leaving', () => {
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 400; t++) {
      const s = make(4 + Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 3));
      E.startPlay(s, T0);
      for (let i = 0; i < 30 && !s.done; i++) {
        const id = 1 + Math.floor(rnd() * s.players.length), p = E.find(s, id)!, r = rnd();
        if (r < 0.2 && p.on) { E.takeOut(s, id, true); }
        else if (r < 0.3 && p.on) { E.takeOut(s, id, false); expect(E.busy(s)).not.toContain(id); }
        else if (r < 0.4 && !p.on) E.rejoin(s, id);
        else if (r < 0.45) E.addPlayer(s, `Late${i}`);
        else if (r < 0.5) E.moveLeaving(s, id, -1);
        else if (r < 0.55) E.moveEnd(s, rnd() < 0.5 ? 15 : -15);
        const b = E.busy(s);
        expect(new Set(b).size).toBe(b.length);
        b.forEach((x) => expect(E.find(s, x)!.on).toBe(true));
        expect(E.isSession(JSON.parse(JSON.stringify(s)))).toBe(true);
        E.nextRound(s, T0);
      }
    }
  });
});

describe('skip and leave', () => {
  it('swaps in a resting player, and the skipper stays in the session', () => {
    const s = make(10, 2); E.startPlay(s, T0);
    const id = s.matches[0]!.a[0]!;
    expect(E.takeOut(s, id, true)).toContain('skips');
    expect(E.busy(s)).not.toContain(id);
    expect(E.busy(s)).toHaveLength(8);
    expect(E.find(s, id)!.on).toBe(true);
  });
  it('keeps a resting player out of the next round when asked', () => {
    const s = make(10, 2); E.startPlay(s, T0);
    const id = s.players.find((p) => !E.busy(s).includes(p.id))!.id;
    E.takeOut(s, id, true); E.nextRound(s, T0);
    expect(E.busy(s)).not.toContain(id);
  });
  it('closes the court when nobody can step in', () => {
    const s = make(4, 1); E.startPlay(s, T0);
    expect(E.takeOut(s, 1, false)).toContain('Not enough');
    expect(s.matches).toHaveLength(0);
  });
});

describe('time', () => {
  it('moves the plan when the real clock is behind it', () => {
    const s = make(8, 2); E.startPlay(s, at(0));
    expect(E.nextRound(s, at(22))).toBe('Running 7 min late. The plan is updated.');
    expect(s.from).toBe(s.begin + 22);
  });
  it('ignores a clock that is early or far off', () => {
    const s = make(8, 2); E.startPlay(s, at(-300));
    expect(s.from).toBe(s.begin);
    E.nextRound(s, at(500));
    expect(s.from).toBe(s.begin + 15);
  });
  it('works past midnight', () => {
    const s = E.newSession(new Date(2026, 11, 22, 23, 20).getTime());
    expect(E.clock(s.begin)).toBe('11:30 PM');
    expect(E.clock(s.end)).toBe('1:30 AM');
    expect(E.roundsLeft(s)).toBe(8);
  });
  it('counts only scored courts when ended early', () => {
    const s = make(8, 2); E.startPlay(s, T0); s.matches[0]!.sa = 6; E.endNow(s);
    expect(s.done).toBe(true);
    expect(s.players.filter((p) => p.games).length).toBe(4);
  });
});

describe('cost', () => {
  it('always adds up to the total', () => {
    for (const cost of ['1200', '100', '99.99', '0.07', '1']) for (const equal of [true, false]) for (const n of [5, 7, 10, 13]) {
      const s = play(make(n, 2)); s.cost = cost; s.equal = equal;
      expect(E.shares(s).reduce((a, r) => a + r.cents, 0)).toBe(Math.round(parseFloat(cost) * 100));
    }
  });
  it('has nothing to split before a round is finished', () => {
    const s = make(8, 2); s.cost = '500'; expect(E.shares(s)).toEqual([]);
  });
});

describe('pasted lists', () => {
  it.each([
    ['Padel tonight, who is in?\n1. Amit\n2. Ravi ✅\n3. Neha - 10 min late\n4. Sam +1\n5. Karan\n6. Priya out', ['Amit', 'Ravi', 'Neha', 'Sam', 'Sam guest', 'Karan']],
    ['Amit, Ravi, Neha', ['Amit', 'Ravi', 'Neha']],
    ['*Sunday 7pm*\n• राहुल\n- José\n3) Anna Maria (late)\n4. Bob ❌\n5.', ['राहुल', 'José', 'Anna Maria']],
    ['[22/12/26, 7:01:10 PM] Amit K: in\n[22/12/26, 7:02 PM] Neha: sorry not today\n[22/12/26, 7:03 PM] Ravi: me too', ['Amit K', 'Ravi']],
  ])('reads %j', (text, names) => expect(readNames(text)).toEqual(names));
});

describe('data check', () => {
  it('rejects broken data', () => {
    const s = play(make(8, 2));
    expect(E.isSession(s)).toBe(true);
    for (const bad of [null, {}, { ...s, sport: 'Golf' }, { ...s, len: 0 }, { ...s, players: [{}] }, { ...s, matches: [{ a: [1] }] }, { ...s, end: 1e9 }]) expect(E.isSession(bad)).toBe(false);
  });
});
