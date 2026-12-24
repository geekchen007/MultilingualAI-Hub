import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAdminView, matchesQuery } from '../public-admin-sections.mjs';

const items = [
  { id: 'arxiv:1', kind: 'paper', title: 'Paper One', titleZh: '论文一', url: 'https://arxiv.org/abs/1' },
  { id: 'project:a/b', kind: 'project', title: 'Project One', titleEn: 'Project One EN', url: 'https://github.com/a/b' },
  { id: 'news:1', kind: 'news', title: 'News One', titleZh: '新闻一', url: 'https://example.org/news' },
  { id: 'arxiv:2', kind: 'paper', title: 'Paper Two', titleZh: '论文二', url: 'https://arxiv.org/abs/2' },
];

test('groups public items into zones with pinned order and overview totals', () => {
  const view = buildAdminView(items, ['arxiv:2', 'news:1'], '');
  assert.deepEqual(view.totals, { all: 4, paper: 2, project: 1, news: 1, pinned: 2 });
  assert.equal(view.pinnedCount, 2);
  assert.deepEqual(view.zones.pinned.map(item => item.id), ['arxiv:2', 'news:1']);
  assert.deepEqual(view.zones.paper.map(item => item.id), ['arxiv:1', 'arxiv:2']);
  assert.deepEqual(view.zones.project.map(item => item.id), ['project:a/b']);
  assert.deepEqual(view.zones.news.map(item => item.id), ['news:1']);
  assert.equal(view.pinRank.get('arxiv:2'), 0);
  assert.equal(view.pinRank.get('news:1'), 1);
  assert.equal(view.matchingCount, 4);
});

test('search matches titles, IDs, and links across every zone', () => {
  assert.equal(matchesQuery(items[0], '论文一'), true);
  assert.equal(matchesQuery(items[1], 'project one en'), true);
  assert.equal(matchesQuery(items[2], 'news:1'), true);
  assert.equal(matchesQuery(items[3], 'abs/2'), true);
  assert.equal(matchesQuery(items[3], 'missing'), false);

  const view = buildAdminView(items, ['arxiv:2', 'news:1'], 'arxiv');
  assert.equal(view.matchingCount, 2);
  assert.deepEqual(view.zones.paper.map(item => item.id), ['arxiv:1', 'arxiv:2']);
  assert.deepEqual(view.zones.pinned.map(item => item.id), ['arxiv:2']);
  assert.equal(view.zones.project.length, 0);
  assert.equal(view.zones.news.length, 0);
});

test('pins pointing at missing items are ignored', () => {
  const view = buildAdminView(items, ['missing:1', 'news:1'], '');
  assert.equal(view.pinnedCount, 1);
  assert.deepEqual(view.zones.pinned.map(item => item.id), ['news:1']);
  assert.equal(view.totals.pinned, 1);
});
