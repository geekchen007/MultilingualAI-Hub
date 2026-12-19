import { historyCategories } from './history-core.mjs';

export const decodeText = value => value.replace(/<[^>]*>/gu, ' ').replace(/&amp;/gu, '&').replace(/&lt;/gu, '<').replace(/&gt;/gu, '>').replace(/&quot;/gu, '"').replace(/&apos;|&#39;/gu, "'").replace(/\s+/gu, ' ').trim();

export function repositoryLink(text) {
  const match = text.match(/https?:\/\/(?:www\.)?github\.com\/([\w.-]+\/[\w.-]+)/iu);
  if (!match) return null;
  const repository = match[1].replace(/[.,]+$/u, '').replace(/\.git$/u, '');
  if (/^(?:features|topics|orgs|settings|login|search)\//iu.test(repository)) return null;
  return { repository, codeUrl: `https://github.com/${repository}`, codeOrigin: 'author-abstract' };
}

export function parseArxivFeed(xml, now = new Date().toISOString(), curatedCategories = {}) {
  const output = [];
  for (const match of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gu)) {
    const entry = match[1];
    const field = name => decodeText(entry.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'u'))?.[1] || '');
    const rawId = field('id').match(/\/abs\/(\d{4}\.\d{4,5})(?:v\d+)?$/u)?.[1];
    if (!rawId) continue;
    const title = field('title');
    const abstract = field('summary');
    const categories = curatedCategories[rawId] || historyCategories(`${title} ${abstract}`);
    if (!categories.length) continue;
    const excerpt = abstract.split(/\s+/u).slice(0, 20).join(' ');
    output.push({
      id: `arxiv:${rawId}`, kind: 'paper', title, titleEn: title,
      summary: '新近收录论文，英文摘要节选见详情；具体结论与实验设置请查阅原文。',
      summaryEn: `${excerpt}${abstract.split(/\s+/u).length > 20 ? '…' : ''}`,
      abstractExcerptEn: `${excerpt}…`, excerptOnly: true,
      authors: [...entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/gu)].map(author => decodeText(author[1])),
      categories, date: field('published').slice(0, 10), dateType: 'publication',
      archivedOn: now.slice(0, 10), addedAt: now, sourceFile: 'online/arxiv.json',
      url: `https://arxiv.org/abs/${rawId}`, source: 'arXiv', venue: `arXiv ${rawId}`,
      collection: 'online', metadataStatus: 'verified', metadataUrl: `https://arxiv.org/abs/${rawId}`, verifiedAt: now,
      ...(repositoryLink(abstract) || {}),
    });
  }
  return output;
}

export function mergeDiscovered(previous, incoming) {
  const items = new Map(previous.map(item => [item.id, item]));
  for (const item of incoming) items.set(item.id, { ...items.get(item.id), ...item, addedAt: items.get(item.id)?.addedAt || item.addedAt });
  return [...items.values()];
}
