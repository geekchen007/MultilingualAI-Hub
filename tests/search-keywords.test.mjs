import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
const css = readFileSync(new URL('../observatory.css', import.meta.url), 'utf8');

test('主搜索框提供中英文可点击关键词并复用搜索筛选', () => {
  const definitions = app.match(/const searchKeywords = \[[\s\S]*?\n\];/)?.[0] || '';
  for (const keyword of ['多语言', 'multilingual', 'LLM', 'ASR', '翻译', 'translation', '语音', 'speech', '全双工', 'full-duplex']) {
    assert.match(definitions, new RegExp(keyword.replace('-', '\\-')), keyword);
  }
  assert.match(app, /<div class="search-box">[\s\S]*?<\/div>\s*<div class="search-keywords"/);
  assert.match(app, /target\.dataset\.searchKeyword/);
  assert.match(app, /search\.dispatchEvent\(new Event\('input', \{ bubbles: true \}\)\)/);
  assert.match(css, /\.search-keywords\s*\{/);
  assert.match(css, /\.search-keyword\s*\{/);
});
