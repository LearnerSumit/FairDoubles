import { useState } from 'preact/hooks';
import { SportIcon } from '../icons';
import { useOrganiser } from '../store';
import { Bottom, Head, whatsapp } from '../ui';
import { PrivateLink } from './backup';

export function Share() {
  const { session: s, id, sync, rev } = useOrganiser();
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState('');
  const url = `${location.origin}/g/${id}`;
  const copyText = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setManual(''); setCopied(true); } catch { setCopied(false); setManual(text); }
  };
  const state = sync === 'offline' ? (rev ? 'No internet. Players see your last update until you are back online.' : 'No internet. The link starts working when you are back online.')
    : rev ? 'The link is live. It updates by itself.' : 'Getting the link ready…';
  return (
    <>
      <Head title="One link for everyone">Each player sees their own court.</Head>
      <div class="card-wrap">
        <div class="card">
          <div class="card-court"><span>{s.done ? 'Full time' : `Round ${s.round}`}</span></div>
          <div class="card-text"><SportIcon sport={s.sport} size={52} /><div><strong>{s.sport} is on. Which court are you?</strong><div class="url">{url.replace(/^https?:\/\//, '')}</div></div></div>
        </div>
        <p role="status">{state}</p>
      </div>
      <main class="sheet gap slim">
        <a class="big dark" href={whatsapp(`${s.sport} is on. Which court are you?\n${url}`)} target="_blank" rel="noopener">Send on WhatsApp</a>
        <button type="button" class="mid" onClick={() => copyText(url)}>{copied ? 'Link copied' : 'Copy link'}</button>
        {manual && <input class="manual" readOnly aria-label="Link to copy" value={manual} onFocus={(e) => e.currentTarget.select()} />}
        <a class="link" href={`/g/${id}`}>See what players see</a>
        <details>
          <summary>Back up or use another phone</summary>
          <p class="soft">This private link can change everything and brings your group back next time. Keep it in your own chat, or send it to someone who helps you organise.</p>
          <PrivateLink />
        </details>
      </main>
      <Bottom screen="share" />
    </>
  );
}
