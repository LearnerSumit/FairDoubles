import { useMemo, useState } from 'preact/hooks';
import { clock, forecast, moveBegin, moveEnd, moveLeaving, moveLen, startPlay } from '../../shared/engine';
import { Line } from '../icons';
import { change, saveGroup, useOrganiser } from '../store';
import { Bottom, Face, go, Round } from '../ui';

export function Plan() {
  const { session: s } = useOrganiser();
  const [picked, setPicked] = useState(0);
  const cols = useMemo(() => forecast(s), [s]);
  const count = (id: number) => cols.filter((c) => c.ids.includes(id)).length;
  const started = s.round > 0;
  const all = s.players.filter((p) => p.on && p.until === null).map((p) => count(p.id));
  const low = Math.min(...all);
  const high = Math.max(...all);
  const games = (n: number) => (n === 1 ? 'game' : 'games');
  const title = !cols.length ? 'Not enough time' : !all.length ? 'Your plan' : low === high ? `${low} ${games(low)} each` : `${low} ${high - low > 1 ? 'to' : 'or'} ${high} games each`;
  const sel = s.done ? undefined : s.players.find((p) => p.id === picked && p.on);
  const every = Math.max(1, Math.ceil(cols.length / 5));

  const tile = (label: string, value: string, move: (d: 1 | -1) => void, locked = false) => (
    <div class={`tile${locked ? ' locked' : ''}`} role="group" aria-label={label}>
      <div>{label}</div><strong>{value}</strong>
      <div class="pair"><Round tone="glass" sign="−" label={`${label}, less`} disabled={locked} onClick={() => move(-1)} /><Round tone="glass" sign="+" label={`${label}, more`} disabled={locked} onClick={() => move(1)} /></div>
    </div>
  );
  return (
    <>
      <header class="head plan-head">
        <h1>{title}</h1><p>{cols.length === 1 ? '1 round' : `${cols.length} rounds`} before the court time ends</p>
        <div class="tiles">
          {tile('Start', clock(s.begin), (d) => change((x) => moveBegin(x, d * 15)), started)}
          {tile('Court ends', clock(s.end), (d) => change((x) => moveEnd(x, d * 15)), s.done)}
          {tile('One match', `${s.len} min`, (d) => change((x) => moveLen(x, d * 5)), s.done)}
        </div>
      </header>
      <main class="sheet">
        <div class="picked" aria-live="polite">
          {sel ? (
            <div class="pickbar">
              <div><strong>{sel.name}</strong><div>{sel.until === null ? 'Stays till the end' : `Leaves at ${clock(sel.until)}`}</div></div>
              <div class="pair"><Round sign="−" label={`${sel.name} leaves earlier`} onClick={() => change((x) => moveLeaving(x, sel.id, -1))} /><Round sign="+" label={`${sel.name} leaves later`} disabled={sel.until === null} onClick={() => change((x) => moveLeaving(x, sel.id, 1))} /></div>
            </div>
          ) : !s.done && <p class="soft">Someone leaving early? Tap their name.</p>}
        </div>
        <div class="line ticks" aria-hidden="true"><span class="who" /><span class="cells">{cols.map((_, i) => <span key={i}>{i % every === 0 && (i === 0 || i < cols.length - 1) ? `R${i + 1}` : ''}</span>)}</span><span class="n">Games</span></div>
        <div class="lines">
          {s.players.filter((p) => p.on || p.games).map((p) => (
            <button key={p.id} type="button" class="line" aria-pressed={sel?.id === p.id} aria-label={`${p.name}, ${count(p.id)} ${games(count(p.id))}${p.until !== null ? `, leaves at ${clock(p.until)}` : ''}`} onClick={() => setPicked(p.id === picked ? 0 : p.id)}>
              <span class="who"><Face id={p.id} name={p.name} size={32} /><span>{p.name}</span></span>
              <span class={`cells${cols.length > 16 ? ' tight' : ''}`} aria-hidden="true">
                {cols.map((c, i) => {
                  const plays = c.ids.includes(p.id);
                  const away = !plays && c.tone !== 'past' && (!p.on || (p.until !== null && c.at + s.len > p.until));
                  return <i key={i} class={plays ? c.tone : away ? 'away' : 'rest'} />;
                })}
              </span>
              <span class="n">{count(p.id)}</span>
            </button>
          ))}
        </div>
      </main>
      <Bottom screen="plan">
        {!started ? (
          <div class="side">
            <button type="button" class="disc" aria-label="Back to players" onClick={() => go('setup')}><Line name="back" size={24} /></button>
            <button type="button" class="big dark" disabled={!cols.length} onClick={() => { saveGroup(); change((x) => startPlay(x, Date.now())); go('live'); }}>Start round 1<Line name="arrow" size={24} /></button>
          </div>
        ) : !s.done && <button type="button" class="mid" onClick={() => change((x) => { x.now += 5; return 'Five minutes lost. The plan is updated.'; }, true)}>We're running 5 minutes late</button>}
      </Bottom>
    </>
  );
}
