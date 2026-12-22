import type { Shared } from '../shared/api';
import { isSession } from '../shared/engine';

export type LiveStatus = 'connecting' | 'live' | 'lost' | 'missing';

/** Keeps a live connection to one session and reconnects by itself. Returns a stop function. */
export function watch(id: string, onData: (s: Shared) => void, onStatus: (s: LiveStatus) => void): () => void {
  let ws: WebSocket | null = null;
  let stopped = false;
  let tries = 0;
  let retry = 0;
  let beat = 0;
  let answer = 0;

  const drop = () => {
    clearInterval(beat); clearTimeout(answer); clearTimeout(retry);
    if (ws) { ws.onopen = ws.onmessage = ws.onclose = null; try { ws.close(); } catch { /* not open yet */ } }
    ws = null;
  };
  const again = () => {
    drop();
    if (stopped) return;
    onStatus('lost');
    retry = window.setTimeout(open, Math.min(15000, 700 * 2 ** tries++) * (0.7 + Math.random() * 0.6));
  };
  const check = () => {
    if (ws?.readyState !== WebSocket.OPEN) return;
    ws.send('ping');
    clearTimeout(answer);
    answer = window.setTimeout(again, 8000);
  };
  const open = () => {
    drop();
    if (stopped) return;
    const url = new URL(`/api/g/${id}/live`, location.href);
    url.protocol = url.protocol.replace('http', 'ws');
    ws = new WebSocket(url);
    ws.onopen = () => { beat = window.setInterval(check, 25000); };
    ws.onmessage = (e) => {
      if (e.data === 'pong') { clearTimeout(answer); return; }
      try {
        const data = JSON.parse(e.data as string) as Shared;
        if (!isSession(data.session)) return;
        tries = 0;
        onStatus('live');
        onData(data);
      } catch { /* ignore anything unreadable */ }
    };
    ws.onclose = (e) => {
      if (e.code === 4404) { stopped = true; drop(); onStatus('missing'); } else again();
    };
  };
  // Phones freeze pages in the background, so check the line when the page comes back.
  const wake = () => {
    if (document.visibilityState !== 'visible' || stopped) return;
    if (ws?.readyState === WebSocket.OPEN) check(); else { tries = 0; open(); }
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  onStatus('connecting');
  open();
  return () => {
    stopped = true;
    drop();
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('online', wake);
  };
}
