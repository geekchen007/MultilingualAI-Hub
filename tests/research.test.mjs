import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { categories } from '../core.mjs';
import { research, benchmarks, feeds, references, complementary } from '../research.mjs';

test('研究导航按指定优先级排列', () => {
  assert.deepEqual(categories.map(c => c.id), ['omni','llm','asr','tts','speech','text','image','edit']);
});

for (const { id } of categories) {
  test(id + ' 有双语演进、五大挑战、按指标排序的榜单和可编辑图', async () => {
    const { lanes, takeaway, issues, board } = research[id];
    assert.equal(issues.length, 5);
    assert.equal(new Set(issues.map(issue => issue.ref)).size, 5);
    for (const {ref, title, detail} of issues) {
      const paper = references[ref];
      assert.ok(paper?.author && paper.title && paper.date);
      assert.ok([title, detail].every(pair => pair.length === 2 && pair.every(Boolean)));
    }
    assert.ok(benchmarks[id].length >= 2);
    assert.ok(benchmarks[id].some(b => new URL(b.url).hostname === 'artificialanalysis.ai'));
    assert.ok(feeds[id] || complementary[id]);
    const works = lanes.flatMap(lane => lane.works);
    assert.equal(lanes.length, id === 'edit' ? 4 : 3);
    assert.ok(works.length >= 10);
    assert.equal(new Set(works.map(w => w.id)).size, works.length);
    assert.deepEqual([...new Set(works.map(w => w.year))].sort(), [2022,2023,2024,2025,2026]);
    assert.ok(works.every(w => references[w.id]?.date.startsWith(String(w.year))));
    for (const pair of [takeaway, board.scope, ...lanes.map(l => l.label), ...works.map(w => w.path)]) {
      assert.ok(pair.length === 2 && pair.every(Boolean));
    }
    assert.ok(board.section && board.table && board.scores.length >= 2);
    assert.match(board.metric, /[↑↓]$/u);
    const scores = board.scores.map(([,score]) => Number(score));
    assert.ok(scores.every(Number.isFinite));
    assert.deepEqual(scores, [...scores].sort((a,b) => board.metric.endsWith('↑') ? b-a : a-b));
    const url = new URL('../docs/technical-maps/' + id + '-timeline.excalidraw', import.meta.url);
    const diagram = JSON.parse(await readFile(url, 'utf8'));
    for (const w of works) {
      assert.ok(diagram.elements.some(el => el.text === w.name && el.link === 'https://arxiv.org/abs/' + w.id));
    }
  });
}

test('站内同步榜单带抓取时间且按各自指标排序', async () => {
  const url = new URL('../data/leaderboards.json', import.meta.url);
  const data = JSON.parse(await readFile(url, 'utf8'));
  for (const [id, [, metric]] of Object.entries(feeds)) {
    const { at, rows } = data[id];
    assert.ok(Number.isFinite(Date.parse(at)));
    assert.ok(rows.length >= 3 && rows.length <= 10);
    const scores = rows.map(([, score]) => score);
    assert.ok(scores.every(Number.isFinite));
    assert.deepEqual(scores, [...scores].sort((a,b) => metric.endsWith('↓') ? a-b : b-a));
  }
});
