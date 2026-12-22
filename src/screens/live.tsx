import { useState } from 'preact/hooks';
import { busy, clock, find, nextRound, roundsLeft, takeOut, type Match, type Session } from '../../shared/engine';
import { Line, SportIcon } from '../icons';
import { change, useOrganiser } from '../store';
import { Bottom, Face, go, Round, Sheet, Token } from '../ui';

/** Skip or leave, for one player. */
export function PlayerSheet({ id, onClose }: { id: number; onClose: () => void }) {
  const { session: s } = useOrganiser();
  const p = find(s, id);
  if (!p) return null;
  const on = busy(s);
  const playing = on.includes(id);
  const spare = s.players.some((x) => x.on && !x.skip && !on.includes(x.id));
  const out = (skip: boolean) => { change((x) => takeOut(x, id, skip), true); onClose(); };
  return (
    <Sheet label={`Change ${p.name}`} onClose={onClose}>
      <div class="sheet-who"><Face id={p.id} name={p.name} size={60} /><div><h2>{p.name}</h2><div class="soft">{!playing ? (s.done ? 'The session is finished.' : 'Resting right now.') : spare ? 'Someone resting steps in.' : 'Nobody is resting, so this court will stop.'}</div></div></div>
      {!s.done && <button type="button" class="big ball" onClick={() => out(true)}>{playing ? 'Skip this round' : p.skip ? 'Play the next round' : 'Skip the next round'}</button>}
      <button type="button" class="big pale" onClick={() => out(false)}>Leaving for today</button>
      <button type="button" class="link" onClick={onClose}>Cancel</button>
    </Sheet>
  );
}

function Court({ s, m, i, ask }: { s: Session; m: Match; i: number; ask: (id: number) => void }) {
  const set = (k: 'sa' | 'sb', v: number) => change((x) => { x.matches[i]![k] = Math.min(99, Math.max(0, v || 0)); });
  const team = (ids: number[]) => (
    <div class="team">{ids.map((id) => { const p = find(s, id)!; return <button key={id} type="button" aria-label={`${p.name}: skip or leave`} onClick={() => ask(id)}><Token p={p} size={52} /></button>; })}</div>
  );
  const score = (k: 'sa' | 'sb', ids: number[]) => {
    const names = ids.map((id) => find(s, id)?.name).join(' and ');
    return (
      <div class="score">
        <Round tone="shade" sign="−" label={`${names}, one point less`} onClick={() => set(k, m[k] - 1)} />
        <input inputMode="numeric" aria-label={`Points for ${names}`} value={m[k]} onFocus={(e) => e.currentTarget.select()} onInput={(e) => set(k, parseInt(e.currentTarget.value.replace(/\D/g, '').slice(-2), 10))} />
        <Round tone="white" sign="+" label={`${names}, one point more`} onClick={() => set(k, m[k] + 1)} />
      </div>
    );
  };
  return (
    <section aria-label={`Court ${m.court}`}>
      <h2>Court {m.court}</h2>
      <div class="court"><div class="half">{team(m.a)}{score('sa', m.a)}</div><div class="half">{score('sb', m.b)}{team(m.b)}</div></div>
    </section>
  );
}

export function Live() {
  const { session: s, note } = useOrganiser();
  const [asked, setAsked] = useState(0);
  const left = roundsLeft(s);
  const on = busy(s);
  const rest = s.players.filter((p) => p.on && !on.includes(p.id));
  return (
    <>
      <header class="live-head">
        <div><h1>{s.done ? 'Time is up' : `Round ${s.round}`}</h1><p>{s.done ? 'Good games, everyone.' : `Until ${clock(s.from + s.len)}, ${left ? `${left} ${left === 1 ? 'round' : 'rounds'} left` : 'last round'}`}</p></div>
        <div class="live-side"><SportIcon sport={s.sport} size={38} /><button type="button" class="pill" onClick={() => go('share')}>Share</button></div>
      </header>
      <main class="live">
        {s.matches.length > 0 && <div class="courts">{s.matches.map((m, i) => <Court key={m.court} s={s} m={m} i={i} ask={setAsked} />)}</div>}
        {!s.done && !s.matches.length && <p class="empty">Not enough players for a match. Add someone on the Players tab, or go to the next round.</p>}
        <div class="sheet resting">
          <div class="rest-row"><strong>{s.done ? 'Players' : 'Resting'}</strong><div class="rest-list">
            {rest.map((p) => <button key={p.id} type="button" class="chip" aria-label={`${p.name}: skip or leave`} onClick={() => setAsked(p.id)}><Face id={p.id} name={p.name} size={36} />{p.name}{p.skip && <span class="soft">skips next</span>}</button>)}
            {!rest.length && <span class="soft">Nobody, everyone is playing</span>}
          </div></div>
          {!note && !s.done && <p class="soft">Someone tired? Tap a player to skip a round.</p>}
        </div>
      </main>
      <Bottom screen="live">
        <button type="button" class="big ball" onClick={() => {
          let done = false;
          change((x) => { const n = nextRound(x, Date.now()); done = x.done; return n; }, true);
          if (done) go('bill'); else scrollTo(0, 0);
        }}>{s.done ? 'Play one more' : left ? 'Next round' : 'Finish and split cost'}<Line name="arrow" size={24} /></button>
      </Bottom>
      {asked > 0 && <PlayerSheet id={asked} onClose={() => setAsked(0)} />}
    </>
  );
}
