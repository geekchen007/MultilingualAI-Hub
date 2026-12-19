import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ContentStore } from '../content-store.mjs';
import { writeJson } from '../storage.mjs';

test('ContentStore 用文件内容哈希生成版本并能发现未改 generatedAt 的替换', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'lingua-content-'));
  const file = path.join(directory, 'content.json');
  try {
    await writeJson(file, {
      generatedAt: '2026-01-01T00:00:00.000Z',
      items: [{ id: 'archive:a', title: '第一版' }]
    });
    const store = new ContentStore(file);
    const before = await store.readSnapshot();
    assert.match(before.revision, /^[a-f0-9]{16}$/u);
    await writeJson(file, {
      generatedAt: '2026-01-01T00:00:00.000Z',
      items: [{ id: 'archive:a', title: '第二版' }]
    });
    const after = await store.revision();
    assert.notEqual(after.revision, before.revision);
    const snapshot = await store.readSnapshot();
    assert.equal(snapshot.data.items[0].title, '第二版');
    assert.equal(snapshot.data.generatedAt, '2026-01-01T00:00:00.000Z');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('ContentStore 拒绝损坏或缺少 items 的归档文件', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'lingua-content-'));
  const file = path.join(directory, 'content.json');
  try {
    await writeFile(file, '{"items":', 'utf8');
    await assert.rejects(new ContentStore(file).readSnapshot(), error => error.code === 'invalid_content');
    await writeFile(file, '{"generatedAt":"2026-01-01"}', 'utf8');
    await assert.rejects(new ContentStore(file).readSnapshot(), error => error.code === 'invalid_content');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
