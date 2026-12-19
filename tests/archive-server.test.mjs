import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

class SseReader {
  constructor(reader) {
    this.reader = reader;
    this.decoder = new TextDecoder();
    this.buffer = '';
    this.events = [];
  }

  async next() {
    while (!this.events.length) {
      const { value, done } = await this.reader.read();
      if (done) throw new Error('SSE connection closed');
      this.buffer += this.decoder.decode(value, { stream: true }).replace(/\r\n/gu, '\n');
      let boundary = this.buffer.indexOf('\n\n');
      while (boundary >= 0) {
        const block = this.buffer.slice(0, boundary);
        this.buffer = this.buffer.slice(boundary + 2);
        const event = block.split('\n').find(line => line.startsWith('event:'))?.slice(6).trim();
        const data = block.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n');
        if (event && data) this.events.push({ event, data });
        boundary = this.buffer.indexOf('\n\n');
      }
    }
    return this.events.shift();
  }
}

async function startServer(contentFile, stateDirectory) {
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: new URL('../', import.meta.url),
    env: {
      ...process.env,
      PORT: '0',
      LINGUA_STATE_DIR: stateDirectory,
      LINGUA_CONTENT_FILE: contentFile,
      LINGUA_SYNC_DISABLED: '1'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const origin = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('服务启动超时')), 5000);
    let log = '';
    child.stdout.on('data', chunk => {
      log += chunk;
      const match = log.match(/http:\/\/127\.0\.0\.1:\d+/u);
      if (match) {
        clearTimeout(timeout);
        resolve(match[0]);
      }
    });
    child.once('error', error => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once('exit', code => {
      clearTimeout(timeout);
      reject(new Error(`服务提前退出 ${code}`));
    });
  });
  return {
    origin,
    async stop() {
      const closed = once(child, 'exit');
      child.kill();
      await closed;
    }
  };
}

test('archive 链接提供唯一内容快照，外部替换后前台立即收到新版本', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'lingua-archive-'));
  const contentFile = path.join(directory, 'content.json');
  const archive = {
    source: 'archive-fixture',
    generatedAt: '2026-01-01T00:00:00.000Z',
    items: [{
      id: 'admin:archive-item',
      kind: 'news',
      title: '归档初始标题',
      categories: ['asr'],
      url: 'https://example.com/archive'
    }]
  };
  await writeFile(contentFile, `${JSON.stringify(archive, null, 2)}\n`, 'utf8');
  const server = await startServer(contentFile, path.join(directory, 'state'));
  const controller = new AbortController();
  try {
    const response = await fetch(`${server.origin}/archive`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^application\/json/u);
    assert.match(response.headers.get('content-disposition'), /multilingual-foresight-archive\.json/u);
    assert.deepEqual(await response.json(), archive);

    const initial = await (await fetch(`${server.origin}/api/library`)).json();
    const stream = await fetch(`${server.origin}/api/events`, { signal: controller.signal });
    const events = new SseReader(stream.body.getReader());
    const first = JSON.parse((await events.next()).data);
    assert.equal(first.revision, initial.contentRevision);

    const changed = structuredClone(archive);
    changed.items[0].title = '归档替换后的标题';
    await writeFile(contentFile, `${JSON.stringify(changed, null, 2)}\n`, 'utf8');
    const next = await Promise.race([
      events.next().then(event => JSON.parse(event.data)),
      new Promise((_, reject) => setTimeout(() => reject(new Error('等待归档变化超时')), 4000))
    ]);
    assert.notEqual(next.revision, initial.contentRevision);
    const publicSnapshot = await (await fetch(`${server.origin}/api/library`)).json();
    assert.equal(publicSnapshot.contentRevision, next.revision);
    assert.equal(publicSnapshot.content.items[0].title, '归档替换后的标题');
    assert.equal(publicSnapshot.content.generatedAt, archive.generatedAt);
    assert.equal((await (await fetch(`${server.origin}/archive`)).json()).items[0].title, '归档替换后的标题');
  } finally {
    controller.abort();
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  }
});
