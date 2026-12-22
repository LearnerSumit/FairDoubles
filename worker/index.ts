import { DurableObject } from 'cloudflare:workers';
import { ID, KEEP_DAYS, KEY, type Save, type Shared } from '../shared/api';
import { isSession } from '../shared/engine';
import { SITE_NAME } from '../src/config';

interface Env {
  ASSETS: Fetcher;
  GAMES: DurableObjectNamespace<Game>;
  WRITES: RateLimit;
}

const MAX_BYTES = 100_000;
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

async function hash(key: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** One session: keeps the latest copy and sends every change to the phones watching it. */
export class Game extends DurableObject<Env> {
  async save(keyHash: string, save: Save): Promise<{ status: number; body: Shared | { rev: number } | { error: string } }> {
    const owner = await this.ctx.storage.get<string>('owner');
    if (owner && owner !== keyHash) return { status: 403, body: { error: 'wrong key' } };
    const old = await this.ctx.storage.get<Shared>('shared');
    // Someone else saved since this copy was made: hand back the newer one.
    if (old && old.rev !== save.base) return { status: 409, body: old };
    const next: Shared = { rev: save.base + 1, writer: save.writer, session: save.session };
    await this.ctx.storage.put({ owner: keyHash, shared: next });
    await this.ctx.storage.setAlarm(Date.now() + KEEP_DAYS * 86_400_000);
    const text = JSON.stringify(next);
    for (const ws of this.ctx.getWebSockets()) { try { ws.send(text); } catch { /* already closed */ } }
    return { status: 200, body: { rev: next.rev } };
  }

  /** Live connection for one phone. */
  async fetch(): Promise<Response> {
    const shared = await this.ctx.storage.get<Shared>('shared');
    const { 0: client, 1: server } = new WebSocketPair();
    if (!shared) {
      server.accept();
      server.close(4404, 'no such session');
      return new Response(null, { status: 101, webSocket: client });
    }
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.ctx.acceptWebSocket(server);
    server.send(JSON.stringify(shared));
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(): void { /* viewers have nothing to say */ }
  webSocketClose(ws: WebSocket): void { try { ws.close(); } catch { /* already closed */ } }

  async alarm(): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) ws.close(4404, 'expired');
    await this.ctx.storage.deleteAll();
  }
}

async function save(req: Request, env: Env, id: string): Promise<Response> {
  const { success } = await env.WRITES.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'local' });
  if (!success) return json({ error: 'slow down' }, 429);
  const key = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  if (!KEY.test(key)) return json({ error: 'missing key' }, 401);
  if (Number(req.headers.get('Content-Length') ?? 0) > MAX_BYTES) return json({ error: 'too big' }, 413);
  const text = await req.text();
  if (text.length > MAX_BYTES) return json({ error: 'too big' }, 413);
  let body: Save;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad data' }, 400); }
  if (!body || !Number.isInteger(body.base) || body.base < 0 || typeof body.writer !== 'string' || body.writer.length > 40 || !isSession(body.session)) {
    return json({ error: 'bad data' }, 400);
  }
  const out = await env.GAMES.get(env.GAMES.idFromName(id)).save(await hash(key), { base: body.base, writer: body.writer, session: body.session });
  return json(out.body, out.status);
}

/** Shared links get their own preview card in WhatsApp and stay out of search engines. */
async function sharedPage(req: Request, env: Env, url: URL): Promise<Response> {
  const page = await env.ASSETS.fetch(new Request(new URL('/', url), { headers: req.headers }));
  if (page.status !== 200) return page;
  const set = (value: string) => ({ element(el: Element) { el.setAttribute('content', value); } });
  const out = new HTMLRewriter()
    .on('meta[property="og:title"]', set('The games are on. Which court are you?'))
    .on('meta[property="og:description"]', set(`Your court, your partner and your next game, live. ${SITE_NAME}.`))
    .on('meta[property="og:image"]', set(new URL('/preview.png', url).href))
    .on('head', { element(el) { el.append('<meta name="robots" content="noindex">', { html: true }); } })
    .transform(page);
  const res = new Response(out.body, out);
  res.headers.set('Cache-Control', 'no-cache');
  res.headers.delete('ETag');
  res.headers.set('Referrer-Policy', 'no-referrer');
  return res;
}

export default {
  async fetch(req, env): Promise<Response> {
    const url = new URL(req.url);
    const api = url.pathname.match(/^\/api\/g\/([^/]+)(\/live)?$/);
    if (api) {
      const id = api[1]!;
      if (!ID.test(id)) return json({ error: 'not found' }, 404);
      if (api[2]) {
        if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'expected a live connection' }, 426);
        return env.GAMES.get(env.GAMES.idFromName(id)).fetch(req);
      }
      return req.method === 'PUT' ? save(req, env, id) : json({ error: 'not allowed' }, 405);
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return sharedPage(req, env, url);
  },
} satisfies ExportedHandler<Env>;
