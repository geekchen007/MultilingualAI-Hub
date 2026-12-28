import { classify, safeUrl, uniqueItems } from '../core.mjs';
import { decodeText } from './paper-sources.mjs';

export const newsFeeds = [
  ['OpenAI', 'https://openai.com/news/rss.xml'],
  ['Google Research', 'https://research.google/blog/rss/'],
  ['Hugging Face', 'https://huggingface.co/blog/feed.xml'],
];

export async function collectProjectSearch(loadPage) {
  const { items = [], total_count } = await loadPage(1);
  if (total_count > items.length) {
    const { items: next = [] } = await loadPage(2);
    return [...items, ...next];
  }
  return items;
}

export function parseNewsFeed(xml, source, now) {
  // shortcut: RSS item fields only, use an XML parser when adding Atom sources
  const items = [];
  for (const [, entry] of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gu)) {
    const field = name => decodeText((entry.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'u'))?.[1] || '')
      .replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/u, '$1'));
    const link = safeUrl(field('link'));
    const title = field('title');
    const description = field('description');
    const publishedAt = Date.parse(field('pubDate'));
    const categories = classify(`${title} ${description}`);
    if (!link.startsWith('https:') || !title || !categories.length
      || !Number.isFinite(publishedAt) || publishedAt > Date.parse(now)) continue;
    const url = link.split('#')[0];
    const words = description.split(/\s+/u);
    const summaryEn = words.length > 20 ? `${words.slice(0, 20).join(' ')}…` : description;
    items.push({
      id: `news:${url}`, kind: 'news', collection: 'online', title, titleEn: title,
      url, source, venue: source, categories, summaryEn, addedAt: now,
      date: new Date(publishedAt).toISOString().slice(0, 10),
    });
  }
  return items;
}

export function selectNewItems(existing, candidates, limit) {
  const prior = uniqueItems(existing);
  const ids = new Set(existing.map(item => item.id));
  return uniqueItems([...prior, ...candidates.filter(item => !ids.has(item.id))])
    .slice(prior.length, prior.length + limit);
}

export function recordSiteCollection(items, previousItems, historicalPublications, now) {
  const previousDates = new Map(previousItems.map(item => [
    item.id, item.siteAddedAt ?? historicalPublications[item.addedAt] ?? null,
  ]));
  return items.map(item => ({
    ...item,
    siteAddedAt: previousDates.has(item.id) ? previousDates.get(item.id) : now,
  }));
}
