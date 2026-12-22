import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createAdminServer } from '../public-admin-server.mjs';

test('the Render service can start before OAuth is configured without enabling login or writes', async t => {
  const app = createAdminServer({ origin: 'https://example.onrender.com', allowUnconfigured: true });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => app.close());
  const endpoint = `http://127.0.0.1:${app.address().port}`;
  assert.equal((await fetch(endpoint)).status, 200);
  for (const path of ['/login', '/oauth/callback', '/api/items']) {
    assert.equal((await fetch(`${endpoint}${path}`, { redirect: 'manual' })).status, 503);
  }
  assert.equal((await fetch(`${endpoint}/api/items`, { method: 'POST' })).status, 503);
});

test('administrator writes require the repository owner, a session, and a same-origin request', async t => {
  const item = { id: 'paper:example', kind: 'paper', title: 'Original', url: 'https://example.org/paper' };
  let userId = 9;
  const writes = [];
  const json = payload => Response.json(payload);
  const upstream = async (url, options) => {
    const address = new URL(url);
    if (address.pathname === '/login/oauth/access_token') return json({ access_token: 'test-token', expires_in: 300 });
    if (address.pathname === '/user') return json({ id: userId });
    if (address.pathname.endsWith('/data/content.json')) return json({ items: [item] });
    assert.match(address.pathname, /\/contents\/data\/public-editorial\.json$/);
    if (options.method === 'PUT') {
      writes.push(JSON.parse(options.body));
      return json({ commit: { sha: 'verified-commit' } });
    }
    return json({ sha: 'prior-sha', content: 'W10=' });
  };
  const app = createAdminServer({ origin: 'http://127.0.0.1', clientId: 'example', clientSecret: 'example', ownerId: 7, request: upstream });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => app.close());
  const endpoint = `http://127.0.0.1:${app.address().port}`;
  const action = { action: 'edit', id: item.id, fields: { title: 'Corrected' } };
  const submit = (cookie, origin) => fetch(`${endpoint}/api/items`, {
    method: 'POST', headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(action),
  });
  const login = async () => {
    const start = await fetch(`${endpoint}/login`, { redirect: 'manual' });
    const cookie = start.headers.get('set-cookie').split(';')[0];
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    return fetch(`${endpoint}/oauth/callback?code=test&state=${state}`, { redirect: 'manual', headers: { Cookie: cookie } });
  };
  assert.equal((await submit('', 'http://127.0.0.1')).status, 401);
  assert.equal((await login()).status, 403);
  userId = 7;
  const callback = await login();
  assert.equal(callback.status, 303);
  const session = callback.headers.getSetCookie().find(value => value.startsWith('admin_session=')).split(';')[0];
  assert.equal((await submit(session, 'https://example.com')).status, 403);
  assert.equal(writes.length, 0);
  assert.equal((await submit(session, 'http://127.0.0.1')).status, 200);
  assert.equal(writes[0].sha, 'prior-sha');
  assert.equal(JSON.parse(Buffer.from(writes[0].content, 'base64'))[0].fields.title, 'Corrected');
});
