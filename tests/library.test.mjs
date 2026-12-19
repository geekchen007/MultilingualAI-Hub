import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { LibraryStore } from '../library-store.mjs';

test('收藏、回收站、已读及笔记持久化；恢复不会丢失笔记', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'lingua-store-'));
  try {
    const store = new LibraryStore(directory);
    await store.apply({ action: 'save', ids: ['paper:a'], value: true });
    await store.apply({ action: 'note', ids: ['paper:a'], value: 'Read the latency experiment.' });
    await store.apply({ action: 'read', ids: ['paper:a'], value: true });
    await store.apply({ action: 'trash', ids: ['paper:a'] });
    const reloaded = new LibraryStore(directory);
    const state = await reloaded.read();
    assert.ok(state.deleted['paper:a']);
    assert.ok(state.saved.includes('paper:a'));
    assert.equal(state.notes['paper:a'], 'Read the latency experiment.');
    await reloaded.apply({ action: 'restore', ids: ['paper:a'] });
    assert.equal((await reloaded.read()).deleted['paper:a'], undefined);
    assert.equal((await reloaded.read()).notes['paper:a'], state.notes['paper:a']);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('并发更新不覆盖其他条目；拒绝无效动作与设置', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'lingua-store-'));
  try {
    const store = new LibraryStore(directory);
    await Promise.all(Array.from({ length: 12 }, (_, i) => store.apply({ action: 'save', ids: [`p:${i}`], value: true })));
    assert.equal((await store.read()).saved.length, 12);
    await assert.rejects(store.apply({ action: 'erase-all' }));
    await assert.rejects(store.apply({ action: 'settings', value: { intervalMinutes: 0 } }));
    await store.apply({ action: 'settings', value: { autoSync: false, intervalMinutes: 120 } });
    assert.equal((await store.read()).settings.intervalMinutes, 120);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
