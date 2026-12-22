// Checks the live-sharing server. Start `npm run dev` first, then: node test/api.mjs
import assert from 'node:assert/strict';

const base = process.argv[2] ?? 'http://localhost:5178';
const rand = (n, a) => Array.from({ length: n }, () => a[Math.floor(Math.random() * a.length)]).join('');
const id = rand(10, 'abcdefghjkmnpqrstuvwxyz23456789');
const key = rand(32, 'ABCDEFabcdef0123456789');
const session = { sport: 'Padel', courts: 1, players: [1, 2, 3, 4].map((i) => ({ id: i, name: `P${i}`, on: true, until: null, skip: false, load: 0, games: 0, wins: 0, pts: 0, sat: 0 })), nextId: 5, round: 1, matches: [{ court: 1, a: [1, 2], b: [3, 4], sa: 0, sb: 0 }], hist: [], mates: {}, foes: {}, done: false, day: 0, begin: 0, end: 120, len: 15, from: 0, now: 15, cost: '', cur: '$', equal: false };
const put = (b, k = key, to = id) => fetch(`${base}/api/g/${to}`, { method: 'PUT', headers: { Authorization: `Bearer ${k}` }, body: typeof b === 'string' ? b : JSON.stringify(b) });
// Settles on the server's own answer, a session or a close, so a slow line cannot change the result.
const watch = (to) => new Promise((ok, fail) => {
  const ws = new WebSocket(`${base.replace('http', 'ws')}/api/g/${to}/live`); const got = []; const wait = [];
  const late = setTimeout(() => { ws.close(); fail(new Error('no answer in 10 s')); }, 10000);
  const next = () => (got.length ? Promise.resolve(got.shift()) : new Promise((r, no) => { wait.push(r); setTimeout(() => no(new Error('no live message')), 4000); }));
  ws.onmessage = (e) => { clearTimeout(late); const w = wait.shift(); w ? w(e.data) : got.push(e.data); ok({ ws, next }); };
  ws.onclose = (e) => { clearTimeout(late); ok({ code: e.code }); };
});
const test = async (name, fn) => { await fn(); console.log('ok  ', name); };

await test('an unknown link says so', async () => assert.equal((await watch(rand(10, 'abc'))).code, 4404));
await test('the first save claims the link', async () => assert.deepEqual(await (await put({ base: 0, writer: 'a', session })).json(), { rev: 1 }));
await test('a viewer gets the session and every change', async () => {
  const v = await watch(id);
  const first = JSON.parse(await v.next());
  assert.equal(first.rev, 1);
  assert.ok(!JSON.stringify(first).includes(key), 'the edit key must never reach viewers');
  await put({ base: 1, writer: 'a', session: { ...session, round: 2 } });
  assert.equal(JSON.parse(await v.next()).session.round, 2);
  v.ws.send('ping'); assert.equal(await v.next(), 'pong');
  v.ws.close();
});
await test('nobody can edit without the key', async () => {
  assert.equal((await put({ base: 2, writer: 'x', session }, 'B'.repeat(32))).status, 403);
  assert.equal((await put({ base: 2, writer: 'x', session }, '')).status, 401);
});
await test('an old copy never overwrites a newer one', async () => {
  const r = await put({ base: 1, writer: 'b', session }); assert.equal(r.status, 409); assert.equal((await r.json()).rev, 2);
});
await test('bad data is refused', async () => {
  assert.equal((await put('{nope')).status, 400);
  assert.equal((await put({ base: 2, writer: 'a', session: { ...session, players: 'x' } })).status, 400);
  assert.equal((await put('x'.repeat(100_001))).status, 413);
  assert.equal((await put({ base: 0, writer: 'a', session }, key, 'BAD')).status, 404);
});
await test('shared links have their own preview and stay out of search', async () => {
  const html = await (await fetch(`${base}/g/${id}`)).text();
  assert.match(html, /Which court are you\?/); assert.match(html, /noindex/); assert.match(html, /content="http[^"]+\/preview\.png"/);
});
console.log('All good.');
process.exit(0);
