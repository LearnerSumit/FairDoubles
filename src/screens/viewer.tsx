import { useEffect, useMemo, useState } from 'preact/hooks';
import { KEEP_DAYS, KEY, type Shared } from '../../shared/api';
import { clock, find, forecast, isOver, matchOf, money, nameOf, peekNext, shares, type Session } from '../../shared/engine';
import { SITE_NAME } from '../config';
import { type LiveStatus, watch } from '../live';
import { bringGroup, iAm, keyFor, lastGroup, openAsOrganiser, restoreGroup, saveKey, startNew, whoAmI } from '../store';
import { Token, usePaint } from '../ui';

/** Where one player is in a given round. */
function spot(s: Session, id: number) {
  const p = find(s, id);
  const m = matchOf(s, id);
  if (p && !p.on && !m) return { title: 'Not playing', line: 'Ask the organiser to add you back.' };
  if (!m) return { title: 'Resting', line: 'Take a break and grab some water.' };
  const mine = m.a.includes(id) ? m.a : m.b;
  const them = mine === m.a ? m.b : m.a;
  return { title: `Court ${m.court}`, line: `With ${nameOf(s, mine.find((x) => x !== id)!)}, against ${nameOf(s, them[0]!)} and ${nameOf(s, them[1]!)}`, them, mine: [id, mine.find((x) => x !== id)!] };
}

const MadeWith = () => <a class="made" href="/">Made with <b>{SITE_NAME}</b><span>Plan your own games, free</span></a>;

export function Viewer({ id }: { id: string }) {
  const [data, setData] = useState<Shared | null>(null);
  const [status, setStatus] = useState<LiveStatus>(id ? 'connecting' : 'missing');
  const [me, setMe] = useState<string | null>(() => whoAmI(id));
  const [welcome, setWelcome] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    // A private organiser link carries the key after "#", which never reaches the server.
    const given = location.hash.match(/^#k=(.+)$/)?.[1];
    const key = given && KEY.test(given) ? given : null;
    if (key) { saveKey(id, key); history.replaceState(null, '', location.pathname); }
    let moved = false;
    return watch(id, (d) => {
      if (key && !moved) { moved = true; restoreGroup(id, key, d); if (isOver(d.session, Date.now())) setWelcome(key); else { openAsOrganiser(id, key, d); location.assign('/#live'); return; } }
      setData(d);
    }, setStatus);
  }, [id]);

  // The private link opened on top of this page only changes the part after "#".
  useEffect(() => {
    const f = () => { if (location.hash.startsWith('#k=')) location.reload(); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);

  const s = data?.session;
  usePaint(s?.sport ?? 'Padel');
  const next = useMemo(() => (s ? peekNext(s) : null), [s]);
  const total = useMemo(() => {
    const mine = s?.players.find((p) => p.name === me);
    return s && mine ? forecast(s).filter((c) => c.ids.includes(mine.id)).length : 0;
  }, [s, me]);

  if (status === 'missing' || !s) {
    return (
      <div class="app viewer">
        <header class="head"><h1>{status === 'missing' ? 'This link has ended' : 'Finding your court'}</h1><p role="status">{status === 'missing' ? `Links stop working ${KEEP_DAYS} days after the last game. Ask your organiser for a new one.` : status === 'lost' ? 'No connection yet. Trying again…' : 'One moment…'}</p></header>
        <main class="sheet gap">{status === 'missing' && <MadeWith />}</main>
      </div>
    );
  }

  if (welcome) {
    const names = s.players.map((p) => p.name);
    return (
      <div class="app viewer">
        <header class="head"><h1>Welcome back</h1><p>Your group is here: {names.length} players.</p></header>
        <main class="sheet gap">
          <ul class="people">{s.players.map((p) => <li key={p.id}><Token p={p} size={58} /></li>)}</ul>
          <div class="adders">
            <button type="button" class="big ball" onClick={() => { startNew(); restoreGroup(id, welcome, data); const g = lastGroup(); if (g) bringGroup(g); location.assign('/'); }}>Play again with this group</button>
            <button type="button" class="mid" onClick={() => { openAsOrganiser(id, welcome, data); location.assign('/#bill'); }}>Open the last session</button>
          </div>
        </main>
      </div>
    );
  }

  const player = s.players.find((p) => p.name === me);
  const pick = (v: string) => { iAm(id, v); setMe(v); };
  const key = keyFor(id);
  const back = key && <button type="button" class="link" onClick={() => { openAsOrganiser(id, key, data); location.assign('/#live'); }}>Back to organiser view</button>;
  const lost = status === 'lost' && <div class="alert" role="status">Connection lost. This may be out of date.</div>;

  if (!player) {
    return (
      <div class="app viewer">
        {lost}
        <header class="head"><h1>Who are you?</h1><p>Tap your name to see your court.</p></header>
        <main class="sheet gap">
          <ul class="people">{s.players.map((p) => <li key={p.id}><button type="button" onClick={() => pick(p.name)}><Token p={p} size={58} /></button></li>)}</ul>
          <MadeWith />{back}
        </main>
      </div>
    );
  }

  const now = s.done ? { title: 'Time is up', line: 'Good games, everyone.' } : spot(s, player.id);
  const then = next && player.on ? spot(next, player.id) : null;
  const share = shares(s).find((r) => r.player.id === player.id);
  const token = (pid: number) => <Token key={pid} p={{ id: pid, name: nameOf(s, pid) }} size={66} you={pid === player.id} />;
  return (
    <div class="app viewer">
      {lost}
      <header class="head me-head">
        <div class="me-top">
          <div aria-live="polite"><p>{s.done ? s.sport : `Round ${s.round}, now`}</p><h1>{now.title}</h1></div>
          <select aria-label="You are" value={player.name} onChange={(e) => pick(e.currentTarget.value)}>{s.players.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}</select>
        </div>
        <p class="me-line">{now.line}</p>
        {'them' in now && now.them && <div class="court mine"><div class="half">{now.them.map(token)}</div><div class="half">{now.mine.map(token)}</div></div>}
      </header>
      <main class="sheet gap">
        {s.done ? (
          <div class="next"><b>{player.games} {player.games === 1 ? 'game' : 'games'}, {player.wins} won</b>{share && share.cents > 0 && <span>Your share of the cost is <strong>{money(s.cur, share.cents)}</strong></span>}</div>
        ) : (
          <div class="next">
            {then ? <><span class="soft">Next round, {clock(s.now)}</span><b>{then.title}</b><span>{then.line}</span></> : <b>{next ? 'See you next time' : 'This is the last round'}</b>}
            <strong>{total} {total === 1 ? 'game' : 'games'} {player.on ? 'planned for you today' : 'played today'}</strong>
          </div>
        )}
        <div class="push" /><MadeWith />{back}
      </main>
    </div>
  );
}
