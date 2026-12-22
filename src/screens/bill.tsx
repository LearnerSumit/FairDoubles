import { useState } from 'preact/hooks';
import { CURRENCIES, endNow, money, shares } from '../../shared/engine';
import { change, startNew, useOrganiser } from '../store';
import { Bottom, Face, go, Sheet, whatsapp } from '../ui';
import { PrivateLink } from './backup';

export function Bill() {
  const { session: s } = useOrganiser();
  const [ending, setEnding] = useState(false);
  const rows = shares(s);
  const total = rows.reduce((a, r) => a + r.cents, 0);
  const date = new Date(s.day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const text = [`${s.sport}, ${date}. Total ${money(s.cur, total)}`, ...rows.map((r) => `${r.player.name}: ${r.player.games} ${r.player.games === 1 ? 'game' : 'games'}, ${money(s.cur, r.cents)}`)].join('\n');
  return (
    <>
      <header class="head bill-head">
        <h1>Fair split</h1>
        <p>{s.equal ? 'Everyone who played pays the same.' : s.done ? 'Everyone pays for the games they played.' : `Counts the ${s.hist.length === 1 ? '1 round' : `${s.hist.length} rounds`} finished so far.`}</p>
        <div class="cost">
          <select aria-label="Currency" value={s.cur} onChange={(e) => { const v = e.currentTarget.value; change((x) => { x.cur = v; }); }}>{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          <input aria-label="Total cost of courts and balls" inputMode="decimal" placeholder="Total cost" value={s.cost} onInput={(e) => {
            const v = e.currentTarget.value.replace(',', '.').replace(/[^0-9.]/g, '').replace(/^(\d*\.?\d{0,2}).*$/, '$1').slice(0, 9);
            e.currentTarget.value = v;
            change((x) => { x.cost = v; });
          }} />
        </div>
        <div class="toggle" role="group" aria-label="How to split">
          <button type="button" aria-pressed={!s.equal} onClick={() => change((x) => { x.equal = false; })}>By games played</button>
          <button type="button" aria-pressed={s.equal} onClick={() => change((x) => { x.equal = true; })}>Equal</button>
        </div>
      </header>
      <main class="sheet">
        {!rows.length ? <p class="empty">Finish a round to see who pays what.</p> : (
          <table>
            <thead><tr><th scope="col" class="l">Player</th><th scope="col">Games</th><th scope="col">Pays</th></tr></thead>
            <tbody>{rows.map(({ player: p, cents }) => <tr key={p.id}><td class="l"><span class="cell"><Face id={p.id} name={p.name} size={34} />{p.name}</span></td><td>{p.games}</td><td><b class="pay">{total ? money(s.cur, cents) : '–'}</b></td></tr>)}</tbody>
          </table>
        )}
        <div class="after">
          {s.done
            ? <>
              <div class="keep"><strong>Keep this group for next time</strong><p class="soft">Save this private link in your own chat. It brings your group back on any phone. Don't post it in the group.</p><PrivateLink /></div>
              <button type="button" class="link" onClick={() => { startNew(); go('setup'); }}>Start a new session</button>
            </>
            : <button type="button" class="link" onClick={() => setEnding(true)}>End the session now</button>}
        </div>
      </main>
      <Bottom screen="bill">
        {total > 0 ? <a class="big ball" href={whatsapp(text)} target="_blank" rel="noopener">Send the split on WhatsApp</a> : rows.length > 0 && <p class="soft center">Enter the total cost to see each share.</p>}
      </Bottom>
      {ending && (
        <Sheet label="End the session" onClose={() => setEnding(false)}>
          <div><h2>End the session?</h2><p class="soft">Round {s.round} counts only on courts that have a score.</p></div>
          <button type="button" class="big dark" onClick={() => { change((x) => { endNow(x); return 'Session ended.'; }, true); setEnding(false); }}>End now</button>
          <button type="button" class="link" onClick={() => setEnding(false)}>Keep playing</button>
        </Sheet>
      )}
    </>
  );
}
