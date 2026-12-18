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
    assert.match(item.sourceFile, /^(daily|daily-papers)\/\d{4}\/\d{4}-\d{2}-\d{2}\.json$/u);
    assert.match(item.archivedOn, /^\d{4}-\d{2}-\d{2}$/u);
    if (item.date) assert.match(item.date, /^\d{4}-\d{2}-\d{2}$/u);
    if (item.kind === 'project') assert.ok(item.paperUrl && item.license);
  }
});
