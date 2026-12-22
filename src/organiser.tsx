import { useEffect, useState } from 'preact/hooks';
import { Bill } from './screens/bill';
import { Live } from './screens/live';
import { Plan } from './screens/plan';
import { Players } from './screens/players';
import { Ranking } from './screens/ranking';
import { Setup } from './screens/setup';
import { Share } from './screens/share';
import { clearNote, resume, useOrganiser } from './store';
import { type Screen, usePaint } from './ui';

const VIEWS = { setup: Setup, plan: Plan, live: Live, players: Players, rank: Ranking, bill: Bill, share: Share };

function screenNow(started: boolean): Screen {
  const h = location.hash.slice(1);
  const s = h in VIEWS ? (h as Screen) : 'setup';
  if (started) return s === 'setup' ? 'live' : s;
  return s === 'plan' ? 'plan' : 'setup';
}

export function Organiser() {
  const { session, sync } = useOrganiser();
  const [, tick] = useState(0);
  useEffect(() => {
    resume();
    const f = () => { clearNote(); tick((n) => n + 1); scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  usePaint(session.sport);
  const screen = screenNow(session.round > 0);
  const View = VIEWS[screen];
  return (
    <div class={`app s-${screen}`}>
      {sync === 'denied' && <div class="alert">This link can't change the session, so players won't see your edits.</div>}
      <View />
    </div>
  );
}
