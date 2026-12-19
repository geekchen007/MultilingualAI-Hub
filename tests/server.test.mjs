import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

test('服务器提供页面和数据，限制非公开路径与写入请求', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'lingua-api-'));
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: new URL('../', import.meta.url), env: { ...process.env, PORT: '0', LINGUA_STATE_DIR: directory, LINGUA_SYNC_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    const origin = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('服务启动超时')), 5000);
      let log = '';
      child.stdout.on('data', chunk => {
        log += chunk;
        const match = log.match(/http:\/\/127\.0\.0\.1:\d+/u);
        if (match) { clearTimeout(timeout); resolve(match[0]); }
      });
      child.once('error', error => { clearTimeout(timeout); reject(error); });
      child.once('exit', code => { clearTimeout(timeout); reject(new Error(`服务提前退出 ${code}`)); });
    });
    const page = await fetch(origin);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Multilingual Intelligence Foresight System/u);
    const data = await fetch(`${origin}/data/content.json`);
    assert.ok(Array.isArray((await data.json()).items));
    assert.equal((await fetch(`${origin}/package.json`)).status, 404);
    assert.equal((await fetch(`${origin}/.local/history-provenance.json`)).status, 404);
    assert.equal((await fetch(`${origin}/%2e%2e%2fREADME.md`)).status, 404);
    assert.equal((await fetch(origin, { method: 'POST' })).status, 405);
    const initial = await (await fetch(`${origin}/api/library`)).json();
    assert.equal(initial.version, '1.1');
    const id = initial.content.items[0].id;
    const update = value => fetch(`${origin}/api/actions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
    assert.equal((await update({ action: 'trash', ids: [id] })).status, 200);
    const deleted = await (await fetch(`${origin}/api/library`)).json();
    assert.ok(deleted.library.deleted[id]);
    assert.ok(deleted.content.items.some(item => item.id === id), 'soft deletion preserves original source data');
    await update({ action: 'note', ids: [id], value: 'My research note' });
    await update({ action: 'restore', ids: [id] });
    const restored = await (await fetch(`${origin}/api/library`)).json();
    assert.equal(restored.library.deleted[id], undefined);
    assert.equal(restored.library.notes[id], 'My research note');
    assert.equal((await update({ action: 'trash', ids: ['unknown-id'] })).status, 400);
    assert.equal((await fetch(`${origin}/api/actions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://example.com' }, body: '{}' })).status, 403);
    assert.equal((await fetch(`${origin}/api/actions`, { method: 'POST', body: '{}' })).status, 415);
    assert.equal((await fetch(`${origin}/i18n.mjs`)).status, 200);
    assert.equal((await fetch(`${origin}/observatory.css`)).status, 200);
    assert.equal((await fetch(`${origin}/atmosphere.css`)).status, 200);
    assert.equal((await fetch(`${origin}/technical-maps.mjs`)).status, 200);
    assert.equal((await fetch(`${origin}/live-client.mjs`)).status, 200);
  } finally {
    const closed = once(child, 'exit');
    child.kill();
    await closed;
    await rm(directory, { recursive: true, force: true });
  }
});

