import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, selectItems, uniqueItems, toBibtex, safeUrl } from '../core.mjs';

test('八类业务可独立分类，避免普通图像生成进入图像翻译或图像编辑', () => {
  assert.deepEqual(classify('Multilingual speech recognition ASR'), ['asr']);
  assert.deepEqual(classify('全双工流式 Omni 对话'), ['omni']);
  assert.deepEqual(classify('端到端语音翻译'), ['speech']);
  assert.deepEqual(classify('Neural machine translation'), ['text']);
  assert.deepEqual(classify('OCR image translation'), ['image']);
  assert.deepEqual(classify('multilingual image editing with scene text control'), ['edit']);
  assert.deepEqual(classify('局部修图与图像修复'), ['edit']);
  assert.deepEqual(classify('image generation'), []);
});

test('多语言 TTS 支持中英文任务名称且不误匹配普通语音识别', () => {
  for (const text of ['Multilingual TTS', 'Text-to-speech synthesis', 'text to speech', '多语言语音合成', '语音克隆']) {
    assert.deepEqual(classify(text), ['tts']);
  }
  assert.deepEqual(classify('speech recognition'), ['asr']);
  assert.deepEqual(classify('全双工模型配合流式 TTS'), ['tts', 'omni']);
});

test('分类、关键词、收藏和代码过滤可组合，未知日期排后', () => {
  const items = [
    { id: 'a', title: 'Whisper ASR', categories: ['asr'], date: null },
    { id: 'b', title: 'Whisper multilingual', categories: ['asr'], date: '2026-12-01', codeUrl: 'https://github.com/a/b' },
    { id: 'c', title: 'Translation', categories: ['text'], date: '2026-12-18' },
  ];
  assert.deepEqual(selectItems(items, { category: 'asr' }).map(x => x.id), ['b', 'a']);
  assert.deepEqual(selectItems(items, { category: 'asr', query: 'WHISPER multilingual', codeOnly: true, savedOnly: true, saved: ['b'] }).map(x => x.id), ['b']);
  assert.equal(selectItems(items, { query: '不存在' }).length, 0);
});

test('相同来源链接跨日去重', () => {
  assert.equal(uniqueItems([{ id: 'a', url: 'https://x/a' }, { id: 'b', url: 'https://x/a' }]).length, 1);
});

test('相同论文标题的不同来源入口去重', () => {
  const items = [
    { id: 'a', titleEn: '$\\tau$-Voice: A Benchmark', url: 'https://x/a' },
    { id: 'b', titleEn: '$τ$-Voice: A Benchmark', url: 'https://y/b' },
  ];
  assert.equal(uniqueItems(items).length, 1);
});

test('引用保留真实年份并转义花括号，拒绝可执行协议', () => {
  const bib = toBibtex({ id: 'x', title: 'Test {AI}', date: null, authors: ['A B'], url: 'https://x/a' });
  assert.match(bib, /\\\{AI\\\}/);
  assert.doesNotMatch(bib, /year/);
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('https://arxiv.org/abs/123'), 'https://arxiv.org/abs/123');
});

test('按本地阅读来源筛选，只有年份的引用不虚构月日', () => {
  assert.equal(selectItems([{ title: 'a', collection: 'hub' }, { title: 'b', collection: 'local' }], { collection: 'local' }).length, 1);
  assert.match(toBibtex({ id: 'acl:x', title: 'Title', publicationYear: '2024' }), /year = \{2024\}/u);
});

test('Stars 排序区分 0 与未知，按团队名称搜索，支持只有年份的排序', () => {
  const items = [
    { id: 'a', title: 'A', github: { stars: 0, ownerName: 'Lab Zero' }, date: '2024-01-01' },
    { id: 'b', title: 'B', github: { stars: 100 }, publicationYear: '2025' },
    { id: 'c', title: 'C', date: null },
  ];
  assert.deepEqual(selectItems(items, { sort: 'stars' }).map(item => item.id), ['b', 'a', 'c']);
  assert.deepEqual(selectItems(items, { sort: 'newest' }).map(item => item.id), ['b', 'a', 'c']);
  assert.equal(selectItems(items, { query: 'Lab Zero' }).length, 1);
});

test('收录日期范围包含首尾当天，并可独立于发表日期筛选和排序', () => {
  const start = new Date(2026, 11, 25).toISOString();
  const end = new Date(2026, 11, 25, 23, 59, 59, 999).toISOString();
  const items = [
    { id: 'late', title: 'Project', kind: 'project', date: '2026-01-01', addedAt: end },
    { id: 'early', title: 'Paper', kind: 'paper', date: '2026-12-24', addedAt: start },
    { id: 'legacy', title: 'News', kind: 'news', archivedOn: '2026-12-24' },
    { id: 'unknown', title: 'Undated', date: '2026-12-27', addedAt: 'invalid' },
  ];
  const ids = options => selectItems(items, options).map(item => item.id);
  const range = { collectedFrom: '2026-12-25', collectedThrough: '2026-12-25' };
  assert.deepEqual(ids({ ...range, sort: 'added' }), ['late', 'early']);
  assert.deepEqual(ids({ ...range, sort: 'newest' }), ['early', 'late']);
  assert.deepEqual(ids({ ...range, kind: 'project' }), ['late']);
  assert.deepEqual(ids({ collectedThrough: '2026-12-24' }), ['legacy']);
  assert.deepEqual(ids({ collectedFrom: '2026-12-25' }), ['early', 'late']);
  assert.deepEqual(ids({ sort: 'addedOldest' }), ['legacy', 'early', 'late', 'unknown']);
  assert.deepEqual(ids({ collectedFrom: '2026-12-26', collectedThrough: '2026-12-25' }), []);
});

test('公开站按网站收录时间筛选排序，来源日期相同的旧条目不占位', () => {
  const addedAt = new Date(2026, 11, 25, 12).toISOString();
  const siteAddedAt = new Date(2026, 11, 26, 12).toISOString();
  const items = [
    { title: 'Legacy', addedAt, archivedOn: '2026-12-26', siteAddedAt: null },
    { title: 'Published', addedAt, siteAddedAt },
  ];
  assert.deepEqual(selectItems(items, { publicSite: true, collectedThrough: '2026-12-25' }), []);
  assert.deepEqual(selectItems(items, { publicSite: true, collectedFrom: '2026-12-26' }), [items[1]]);
  assert.deepEqual(selectItems(items, { publicSite: true, sort: 'addedOldest' }), items.toReversed());
});
