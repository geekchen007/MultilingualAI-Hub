import test from 'node:test';
import assert from 'node:assert/strict';
import { discoveryPaperCategories, parseArxivFeed, repositoryLink, mergeDiscovered } from '../scripts/paper-sources.mjs';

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

test('补充检索收录聚焦本站方向的论文，并过滤仅顺带提及主题的论文', () => {
  const entry = (id, title, summary) => `<entry><id>https://arxiv.org/abs/${id}v1</id>
    <title>${title}</title><summary>${summary}</summary><published>2026-12-23T09:00:00Z</published></entry>`;
  const xml = `<feed>
    ${entry('2612.39538', 'Machine Translation from Classical Chinese into Esperanto', 'We introduce a benchmark.')}
    ${entry('2612.38790', 'Text-to-Speech for Kazakh, Russian and Code-Switched Speech', 'Training a conversational model.')}
    ${entry('2612.38500', 'Text-Only Training for Streaming Omni-Modal Interaction', 'The model decides whether to reply or remain silent.')}
    ${entry('2612.40984', 'A Critic for Video Generation', 'We evaluate omni-modal video generation.')}
    ${entry('2612.41124', 'Visible-to-Infrared Image Translation', 'We translate RGB images into thermal images.')}
    ${entry('2612.39586', 'Improving Speech Recognition', 'We evaluate on English LibriSpeech.')}
  </feed>`;
  const items = parseArxivFeed(xml, '2026-12-28T00:00:00Z', {}, discoveryPaperCategories);
  assert.deepEqual(items.map(({ id, categories }) => [id, categories]), [
    ['arxiv:2612.39538', ['text']],
    ['arxiv:2612.38790', ['tts']],
    ['arxiv:2612.38500', ['omni']],
  ]);
});
