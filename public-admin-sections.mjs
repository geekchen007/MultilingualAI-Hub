export const ZONES = [
  { id: 'all', label: '全部内容' },
  { id: 'paper', label: '论文' },
  { id: 'project', label: '项目' },
  { id: 'news', label: '新闻' },
  { id: 'pinned', label: 'KUN推荐' },
];

export function matchesQuery(item, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [item.title, item.titleZh, item.titleEn, item.url, item.id]
    .filter(Boolean).join(' ').toLowerCase().includes(needle);
}

function countKind(items, kind) {
  return items.filter(item => item.kind === kind).length;
}

export function buildAdminView(items, pinned, query = '') {
  const byId = new Map(items.map(item => [item.id, item]));
  const orderedPins = pinned.filter(id => byId.has(id));
  const pinRank = new Map(orderedPins.map((id, index) => [id, index]));
  const matching = items.filter(item => matchesQuery(item, query));
  const pinnedItems = orderedPins.map(id => byId.get(id));
  return {
    query: query.trim(),
    matchingCount: matching.length,
    pinRank,
    pinnedCount: orderedPins.length,
    zones: {
      pinned: pinnedItems.filter(item => matchesQuery(item, query)),
      paper: matching.filter(item => item.kind === 'paper'),
      project: matching.filter(item => item.kind === 'project'),
      news: matching.filter(item => item.kind === 'news'),
    },
    totals: {
      all: items.length,
      paper: countKind(items, 'paper'),
      project: countKind(items, 'project'),
      news: countKind(items, 'news'),
      pinned: orderedPins.length,
    },
  };
}
