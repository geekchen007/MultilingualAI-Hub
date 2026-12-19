import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArxivFeed, repositoryLink, mergeDiscovered } from '../scripts/paper-sources.mjs';

test('在线论文解析保留官方题名、作者和日期，不混入无关论文', () => {
  const xml = '<feed><entry><id>http://arxiv.org/abs/2601.01234v2</id><title>Multilingual ASR &amp; Speech</title><summary>Speech recognition for multilingual audio. Code: https://github.com/lab/asr.</summary><published>2026-01-02T12:00:00Z</published><author><name>Jane Doe</name></author></entry><entry><id>http://arxiv.org/abs/2601.99999</id><title>Quantum Mechanics</title><summary>Quantum physics.</summary></entry></feed>';
  const items = parseArxivFeed(xml, '2026-12-19T00:00:00Z');
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Multilingual ASR & Speech');
  assert.equal(items[0].date, '2026-01-02');
  assert.deepEqual(items[0].authors, ['Jane Doe']);
  assert.equal(items[0].repository, 'lab/asr');
  assert.equal(repositoryLink('https://github.com/topics/asr'), null);
});

test('论文新版本更新题名并保留首次发现时间', () => {
  const items = mergeDiscovered([{ id: 'p:1', title: 'Old', addedAt: '2026-01-01' }], [{ id: 'p:1', title: 'Revised', addedAt: '2026-02-02' }]);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Revised');
  assert.equal(items[0].addedAt, '2026-01-01');
});
