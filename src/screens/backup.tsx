import { useState } from 'preact/hooks';
import { useOrganiser } from '../store';

/** Copies the private link, which edits this session and brings the group back later. */
export function PrivateLink() {
  const { id, key, rev } = useOrganiser();
  const [state, setState] = useState<'' | 'done' | 'manual'>('');
  const url = `${location.origin}/g/${id}#k=${key}`;
  return (
    <>
      <button type="button" class="mid" disabled={!rev} onClick={async () => { try { await navigator.clipboard.writeText(url); setState('done'); } catch { setState('manual'); } }}>{state === 'done' ? 'Private link copied' : 'Copy private link'}</button>
      {state === 'manual' && <input class="manual" readOnly aria-label="Private link to copy" value={url} onFocus={(e) => e.currentTarget.select()} />}
    </>
  );
}
