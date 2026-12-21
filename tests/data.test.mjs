import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { categories, safeUrl } from '../core.mjs';

test('导入数据保留溯源、合法业务分类和唯一 ID', async () => {
  const data = JSON.parse(await readFile(new URL('../data/content.json', import.meta.url), 'utf8'));
  const ids = new Set();
  const categoryIds = categories.map(x => x.id);
  for (const item of data.items) {
    assert.ok(!ids.has(item.id), `重复 ID: ${item.id}`);
    ids.add(item.id);
    assert.ok(safeUrl(item.url));
    assert.ok(item.categories.length && item.categories.every(id => categoryIds.includes(id)));
    assert.match(item.sourceFile, /^(?:(daily|daily-papers)\/\d{4}\/\d{4}-\d{2}-\d{2}|local-history\/[a-f0-9]{16}|local-research\/(?:overseas-products|product-briefs)|chatgpt-cloud\/[a-z0-9-]+|online\/(arxiv|hub))\.json$/u);
    assert.match(item.archivedOn, /^\d{4}-\d{2}-\d{2}$/u);
    if (item.date) assert.match(item.date, /^\d{4}-\d{2}-\d{2}$/u);
    if (item.kind === 'project' && !item.sourceFile.startsWith('chatgpt-cloud/')) {
      assert.ok(item.paperUrl && item.license);
    }
    if (item.collection === 'local') {
      if (!item.sourceFile.startsWith('chatgpt-cloud/')) {
        assert.equal(item.metadataStatus, 'verified');
        assert.ok(item.metadataUrl);
      }
      assert.ok(item.localSourceRefs.every(source => /^(?:[a-f0-9]{16}|chatgpt-cloud-index-v79)$/u.test(source.id)));
    }
  }
});

test('站点公开数据不包含本地绝对路径或原始对话字段', async () => {
  const text = await readFile(new URL('../data/content.json', import.meta.url), 'utf8');
  const data = JSON.parse(text);
  const privatePath = /(?:^|["\s])[A-Z]:[\\/]|\.codex[\\/]sessions/iu;
  assert.equal(privatePath.test(text), false, '公开数据不得包含本地绝对路径');
  for (const item of data.items) {
    for (const field of ['context', 'rawText', 'messages', 'transcript', 'conversation']) {
      assert.equal(item[field], undefined);
    }
  }
});
