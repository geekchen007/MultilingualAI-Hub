import test from 'node:test';
import assert from 'node:assert/strict';
import { hotScore, rankHotItems } from '../core.mjs';

const now = Date.parse('2026-12-19T00:00:00.000Z');

test('综合热度奖励新鲜内容并区分交叉方向与证据出现次数', () => {
  const base = {
    id: 'paper:a',
    kind: 'paper',
    date: '2026-12-18',
    categories: ['asr'],
    occurrenceCount: 1
  };
  const recent = hotScore(base, now);
  const older = hotScore({ ...base, id: 'paper:old', date: '2026-10-01' }, now);
  const crossDirection = hotScore({ ...base, id: 'paper:cross', categories: ['asr', 'speech', 'omni'] }, now);
  const repeated = hotScore({ ...base, id: 'paper:repeat', occurrenceCount: 8 }, now);
  assert.ok(recent > older);
  assert.ok(crossDirection > recent);
  assert.ok(repeated > recent);
});

test('项目热度考虑 GitHub Stars，缺失日期也不会产生非法分数', () => {
  const project = {
    id: 'repo:a/b',
    kind: 'project',
    categories: ['omni'],
    github: { stars: 100 }
  };
  const popular = { ...project, id: 'repo:c/d', github: { stars: 50000 } };
  assert.ok(hotScore(popular, now) > hotScore(project, now));
  assert.ok(Number.isFinite(hotScore({ id: 'paper:undated', categories: ['text'] }, now)));
});

test('完整热度榜按分数降序并保持同分输入顺序', () => {
  const items = [
    { id: 'old', date: '2025-01-01', categories: ['text'], occurrenceCount: 1 },
    { id: 'hot', date: '2026-12-18', categories: ['asr', 'omni'], occurrenceCount: 4 },
    { id: 'middle', date: '2026-11-01', categories: ['tts'], occurrenceCount: 1 }
  ];
  const ranked = rankHotItems(items, now);
  assert.deepEqual(ranked.map(item => item.id), ['hot', 'middle', 'old']);
  assert.deepEqual(ranked.map(item => item.rank), [1, 2, 3]);
  assert.ok(ranked.every(item => Number.isInteger(item.score)));
});
