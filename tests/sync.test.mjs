import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { SyncManager } from '../sync-manager.mjs';

test('重复触发同步只执行一次；失败保留最近成功时间并可重试', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'lingua-sync-'));
  let runs = 0;
  let fail = false;
  try {
    const manager = new SyncManager(directory, async progress => {
      runs++;
      progress('discover');
      await new Promise(resolve => setTimeout(resolve, 25));
      if (fail) throw new Error('network unavailable');
      return { added: 2, updated: 3, warnings: [] };
    });
    const first = manager.start();
    assert.equal(manager.start(), first);
    await first;
    assert.equal(runs, 1);
    const previous = manager.status.lastSuccessAt;
    fail = true;
    await manager.start();
    assert.equal(manager.status.state, 'error');
    assert.equal(manager.status.lastSuccessAt, previous);
    fail = false;
    await manager.start();
    assert.equal(manager.status.state, 'success');
  } finally { await rm(directory, { recursive: true, force: true }); }
});
