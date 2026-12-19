import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const bundle = JSON.parse(await readFile(new URL('../data/overseas-products.json', import.meta.url), 'utf8'));
const content = JSON.parse(await readFile(new URL('../data/content.json', import.meta.url), 'utf8'));
const ids = new Set(content.items.map(item => item.id));
const allowedCategories = new Set(['asr', 'tts', 'omni', 'speech', 'text', 'image', 'edit', 'llm']);

test('出海产品归档包含 12 个可公开核验的产品且不包含原始聊天字段', () => {
  assert.equal(bundle.items.length, 12);
  assert.equal(new Set(bundle.items.map(item => item.id)).size, 12);
  for (const item of bundle.items) {
    assert.ok(item.id.startsWith('overseas:'));
    assert.equal(item.kind, 'news');
    assert.match(item.url, /^https:\/\//u);
    assert.ok(item.title.length > 8);
    assert.ok(item.summaryZh.length > 30);
    assert.ok(item.categories.length > 0);
    assert.ok(item.categories.every(category => allowedCategories.has(category)));
    const serialized = JSON.stringify(item);
    assert.doesNotMatch(serialized, /conversations\.json|reasoning|function_call|\\.codex|C:\\\\Users/iu);
  }
});

test('所有出海调研产品已合并进站点内容归档', () => {
  for (const item of bundle.items) {
    assert.ok(ids.has(item.id), `${item.id} is missing from content.json`);
  }
  const imported = content.items.filter(item => item.id.startsWith('overseas:'));
  assert.equal(imported.length, 12);
  assert.ok(imported.every(item => item.collection === 'local' && item.dateType === 'research-update'));
});
