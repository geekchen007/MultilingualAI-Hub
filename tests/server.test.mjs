import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

test('服务器提供页面和数据，限制非公开路径与写入请求', async () => {
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: new URL('../', import.meta.url), env: { ...process.env, PORT: '0' },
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
    assert.match(await page.text(), /LinguaScope/u);
    const data = await fetch(`${origin}/data/content.json`);
    assert.ok(Array.isArray((await data.json()).items));
    assert.equal((await fetch(`${origin}/package.json`)).status, 404);
    assert.equal((await fetch(`${origin}/.local/history-provenance.json`)).status, 404);
    assert.equal((await fetch(`${origin}/%2e%2e%2fREADME.md`)).status, 404);
    assert.equal((await fetch(origin, { method: 'POST' })).status, 405);
  } finally {
    const closed = once(child, 'exit');
    child.kill();
    await closed;
  }
});

