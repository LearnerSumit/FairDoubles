import { useState } from 'preact/hooks';
import { addPlayer, MAX_COURTS, MAX_NAME, SPORTS } from '../../shared/engine';
import { readNames } from '../../shared/names';
import { SITE_NAME } from '../config';
import { Line, SportIcon } from '../icons';
import { bringGroup, change, lastGroup, saveGroup, useOrganiser } from '../store';
import { Bottom, go, initials, Round, Sheet, Token } from '../ui';

export function NameForm({ label }: { label: string }) {
  const [name, setName] = useState('');
  return (
    <form class="add" onSubmit={(e) => {
      e.preventDefault();
      if (!name.trim()) return;
      let problem = '';
      change((s) => { const before = s.players.length; const note = addPlayer(s, name); if (s.players.length === before) problem = note; return note; });
      if (!problem) setName('');
    }}>
      <input aria-label={label} placeholder={label} value={name} maxLength={MAX_NAME} autocomplete="off" autocapitalize="words" enterkeyhint="done" onInput={(e) => setName(e.currentTarget.value)} />
      <button type="submit">Add</button>
    </form>
  );
}

function PasteList({ onClose }: { onClose: () => void }) {
  const { session } = useOrganiser();
  const [text, setText] = useState('');
  const found = readNames(text).filter((n) => !session.players.some((p) => p.name.toLowerCase() === n.toLowerCase()));
  return (
    <Sheet label="Paste a WhatsApp list" onClose={onClose}>
      <div><h2>Paste your list</h2><p class="soft">Copy the message from WhatsApp. We'll find the names.</p></div>
      <textarea aria-label="WhatsApp message" value={text} placeholder={'1. Amit\n2. Ravi\n3. Neha'} onInput={(e) => setText(e.currentTarget.value)} />
      <div class="chips" aria-live="polite">
        {found.map((n) => <span key={n} class="chip">{n}</span>)}
        {text.trim() && !found.length && <span class="soft">No new names found in this text.</span>}
      </div>
      <button type="button" class="big dark" disabled={!found.length} onClick={() => { change((s) => found.map((n) => addPlayer(s, n)).find((m) => m.includes('full'))); onClose(); }}>
        {found.length ? `Add ${found.length} ${found.length === 1 ? 'player' : 'players'}` : 'No names yet'}
      </button>
      <button type="button" class="link" onClick={onClose}>Cancel</button>
    </Sheet>
  );
}

export function Setup() {
  const { session: s } = useOrganiser();
  const [pasting, setPasting] = useState(false);
  const last = s.players.length ? null : lastGroup();
  const count = s.players.length;
  const need = 4 - count;
  const playing = Math.min(s.courts, Math.floor(count / 4)) * 4;
  return (
    <>
      <header class="hero">
        <svg class="hero-court" aria-hidden="true" viewBox="0 0 390 260" preserveAspectRatio="xMaxYMin slice" fill="none"><path d="M232 -10L420 40L330 270L96 200Z" fill="var(--court)" /><path d="M232 -10L420 40L330 270L96 200ZM164 95L375 155M326 18L213 235" stroke="#fff" stroke-opacity=".35" stroke-width="3" /></svg>
        <div class="hero-icon"><SportIcon sport={s.sport} size={132} /></div>
        <div class="hero-text"><div class="brand">{SITE_NAME}</div><h1>Who's playing?</h1><p>Equal games for everyone, in the court time you have.</p></div>
        <div class="sports" role="group" aria-label="Sport">
          {SPORTS.map((name) => (
            <button key={name} type="button" aria-pressed={name === s.sport} onClick={() => change((x) => { x.sport = name; })}><SportIcon sport={name} size={38} />{name}</button>
          ))}
        </div>
      </header>
      <main class="sheet gap">
        <div class="courts-row">
          <div><strong>Courts</strong><div class="soft">{need > 0 ? 'At least 4 players' : count === playing ? 'Everyone plays every round' : `${playing} play, ${count - playing} rest each round`}</div></div>
          <div class="stepper">
            <Round label="Fewer courts" sign="−" disabled={s.courts <= 1} onClick={() => change((x) => { x.courts = Math.max(1, x.courts - 1); })} />
            <output aria-label="Number of courts">{s.courts}</output>
            <Round label="More courts" sign="+" disabled={s.courts >= MAX_COURTS} onClick={() => change((x) => { x.courts = Math.min(MAX_COURTS, x.courts + 1); })} />
          </div>
        </div>
        {last && (
          <button type="button" class="again" onClick={() => bringGroup(last)}>
            <span class="again-top"><span><b>Same group as last time?</b><span>{last.names.length} players, ready in one tap</span></span><Line name="arrow" size={24} /></span>
            <span class="again-faces" aria-hidden="true">{last.names.slice(0, 5).map((n) => <span key={n}>{initials(n)}</span>)}{last.names.length > 5 && <b>+{last.names.length - 5}</b>}</span>
          </button>
        )}
        <div class="adders">
          <NameForm label="Add a player" />
          <button type="button" class="mid" onClick={() => setPasting(true)}><Line name="paste" />Paste a WhatsApp list</button>
        </div>
        <ul class="people" aria-label="Players">
          {s.players.map((p) => (
            <li key={p.id}><button type="button" aria-label={`Remove ${p.name}`} onClick={() => change((x) => { x.players = x.players.filter((q) => q.id !== p.id); return `${p.name} removed.`; }, true)}>
              <Token p={p} size={58} /><span class="x" aria-hidden="true"><Line name="close" size={12} /></span>
            </button></li>
          ))}
        </ul>
        {!count && <p class="soft foot">Free, no sign-up. <a href="/privacy">Privacy</a></p>}
      </main>
      <Bottom screen="setup">
        <button type="button" class="big dark" disabled={need > 0} onClick={() => { saveGroup(); go('plan'); }}>{need > 0 ? `Add ${need} more to start` : 'Plan the time'}<Line name="arrow" size={24} /></button>
      </Bottom>
      {pasting && <PasteList onClose={() => setPasting(false)} />}
    </>
  );
}
