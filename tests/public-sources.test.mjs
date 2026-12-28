import assert from 'node:assert/strict';
import test from 'node:test';
import { collectProjectSearch, parseNewsFeed, recordSiteCollection, selectNewItems } from '../scripts/public-sources.mjs';

test('RSS keeps relevant, dated news and rejects unsafe links', () => {
  const item = (title, url, date) => `<item><title>${title}</title><link>${url}</link>
    <description><![CDATA[<p>A public release.</p>]]></description><pubDate>${date}</pubDate></item>`;
  const date = 'Mon, 21 Dec 2026 14:00:00 GMT';
  const xml = `<rss><channel>
    ${item('<![CDATA[New multilingual text-to-speech model]]>', 'https://example.org/new#notes', date)}
    ${item('New text-to-speech model', 'javascript:alert(1)', date)}
    ${item('New text-to-speech model', 'https://example.org/future', 'Thu, 31 Dec 2026 00:00:00 GMT')}
    ${item('Unrelated release', 'https://example.org/unrelated', date)}
  </channel></rss>`;
  const news = parseNewsFeed(xml, 'Official News', '2026-12-22T00:00:00Z');
  assert.equal(news.length, 1);
  assert.equal(news[0].url, 'https://example.org/new');
  assert.equal(news[0].summaryEn, 'A public release.');
  assert.deepEqual(news[0].categories, ['tts']);
});

test('existing items and duplicates do not consume the collection limit', () => {
  const items = Array.from({ length: 6 }, (_, id) => ({ id, title: `Item ${id}` }));
  assert.deepEqual(selectNewItems(items.slice(0, 2), [items[0], items[2], items[2], ...items.slice(3)], 3),
    items.slice(2, 5));
});

test('GitHub searches include page two when page one is full of archived projects', async () => {
  const archived = Array.from({ length: 20 }, (_, id) => ({ id, title: `Project ${id}` }));
  const discovered = { id: 20, title: 'Unseen project' };
  const pages = [];
  const results = await collectProjectSearch(async page => {
    pages.push(page);
    return { total_count: 67, items: page === 1 ? archived : [discovered] };
  });
  assert.deepEqual(pages, [1, 2]);
  assert.deepEqual(selectNewItems(archived, results, 3), [discovered]);
});

test('GitHub searches skip an unnecessary page and preserve page one on page two failure', async () => {
  const items = [{ id: 1 }];
  const single = await collectProjectSearch(async page => {
    assert.equal(page, 1);
    return { total_count: 1, items };
  });
  const partial = await collectProjectSearch(async page => page === 1 ? { total_count: 30, items } : []);
  assert.deepEqual(single, items);
  assert.deepEqual(partial, items);
});

test('first public inclusion survives later builds and historical dates need publication evidence', () => {
  const first = '2026-12-24T09:00:00Z';
  const next = '2026-12-25T09:00:00Z';
  const imported = '2026-12-01T00:00:00Z';
  const previous = [
    { id: 'existing', siteAddedAt: first },
    { id: 'verified', addedAt: imported },
    { id: 'legacy', archivedOn: '2026-11-01' },
  ];
  const items = [...previous.map(({ id }) => ({ id, addedAt: next })), { id: 'new', addedAt: imported }];
  const dates = recordSiteCollection(items, previous, { [imported]: first }, next)
    .map(item => item.siteAddedAt);
  assert.deepEqual(dates, [first, first, null, next]);
});
