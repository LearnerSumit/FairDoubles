import { ranking } from '../../shared/engine';
import { useOrganiser } from '../store';
import { Bottom, Face, Head } from '../ui';

export function Ranking() {
  const { session: s } = useOrganiser();
  const order = ranking(s);
  return (
    <>
      <Head title="Ranking">Wins first, then points.</Head>
      {!order.length && <p class="empty">Finish a round to see who's on top.</p>}
      <ol class="podium">
        {[1, 0, 2].filter((i) => order[i]).map((i) => {
          const p = order[i]!;
          return <li key={p.id} class={`p${i + 1}`}><Face id={p.id} name={p.name} size={i ? 60 : 76} /><strong>{p.name}</strong><span>{p.wins} {p.wins === 1 ? 'win' : 'wins'}, {p.pts} pts</span><div class="step">{i + 1}</div></li>;
        })}
      </ol>
      <main class="sheet">
        {order.length > 3 && (
          <table>
            <thead><tr><th scope="col">#</th><th scope="col" class="l">Player</th><th scope="col">Played</th><th scope="col">Wins</th><th scope="col">Points</th></tr></thead>
            <tbody>{order.slice(3).map((p, i) => <tr key={p.id}><td class="l">{i + 4}</td><td class="l"><span class="cell"><Face id={p.id} name={p.name} size={34} />{p.name}</span></td><td>{p.games}</td><td><b>{p.wins}</b></td><td>{p.pts}</td></tr>)}</tbody>
          </table>
        )}
      </main>
      <Bottom screen="rank" />
    </>
  );
}
