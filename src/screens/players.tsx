import { useState } from 'preact/hooks';
import { clock, matchOf, rejoin } from '../../shared/engine';
import { change, useOrganiser } from '../store';
import { Bottom, Face, Head } from '../ui';
import { PlayerSheet } from './live';
import { NameForm } from './setup';

export function Players() {
  const { session: s } = useOrganiser();
  const [asked, setAsked] = useState(0);
  return (
    <>
      <Head title="Late or leaving?">Change it here. Every phone updates.</Head>
      <main class="sheet gap">
        <NameForm label="Add a late player" />
        <ul class="roster">
          {s.players.map((p) => {
            const m = matchOf(s, p.id);
            const where = !p.on ? 'Left' : m ? `Court ${m.court}` : s.done ? 'Finished' : p.skip ? 'Skips next round' : 'Resting';
            return (
              <li key={p.id} class={p.on ? '' : 'off'}>
                <Face id={p.id} name={p.name} size={48} />
                <div class="grow"><strong>{p.name}</strong><div class="soft"><i class={!p.on ? 'gone' : m ? 'busy' : 'idle'} />{where}{p.on && p.until !== null && `, leaves ${clock(p.until)}`}</div></div>
                <button type="button" class={p.on ? 'small' : 'small dark'} aria-label={`${p.on ? 'Change' : 'Bring back'} ${p.name}`} onClick={() => (p.on ? setAsked(p.id) : change((x) => rejoin(x, p.id)))}>{p.on ? 'Change' : 'Back'}</button>
              </li>
            );
          })}
        </ul>
      </main>
      <Bottom screen="players" />
      {asked > 0 && <PlayerSheet id={asked} onClose={() => setAsked(0)} />}
    </>
  );
}
