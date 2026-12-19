import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { categories } from '../core.mjs';
import { research } from '../research.mjs';

test('研究导航按指定优先级排列', () => {
  assert.deepEqual(categories.map(c => c.id), ['omni','llm','asr','tts','speech','text','image']);
});

for (const { id } of categories) {
  test(id + ' 有双语演进、五大挑战、按指标排序的榜单和可编辑图', async () => {
    const { lanes, takeaway, issues, board } = research[id];
    assert.equal(issues.length, 5);
    assert.ok(issues.every(row => row.length === 4 && row.every(Boolean)));
    const works = lanes.flatMap(lane => lane.works);
    assert.ok(lanes.length >= 2 && new Set(works.map(w => w.year)).size >= 2);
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
