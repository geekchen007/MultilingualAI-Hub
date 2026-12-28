export const categories = [
  { id: 'omni', short: 'OMNI', name: '流式全双工 OMNI', description: '边听边说，探索实时交互、打断与多模态对话。', color: '#7957c7' },
  { id: 'llm', short: 'LLM', name: '多语言 LLM', description: '跟踪多语基座、训练语料、跨语迁移与分语言评测。', color: '#6d56b3' },
  { id: 'asr', short: 'ASR', name: '多语言 ASR', description: '从声音到文字，关注多语言、方言与语码切换。', color: '#2563eb' },
  { id: 'tts', short: 'TTS', name: '多语言 TTS', description: '从文字到声音，关注多语言语音合成、音色控制与语音克隆。', color: '#147d9c' },
  { id: 'speech', short: 'S2T / S2S', name: 'live translate', description: '跨语言听懂与表达，关注同传、延迟与语音生成。', color: '#168c87' },
  { id: 'text', short: 'MT', name: '文本翻译', description: '连接不同语言，跟踪机器翻译与跨语言理解。', color: '#c17a24' },
  { id: 'image', short: 'OCR / MT', name: '图像翻译', description: '理解画面里的语言，关注文字识别与版面还原。', color: '#c45b82' },
  { id: 'edit', short: 'EDIT', name: '多语言图像编辑', description: '用文字、蒙版与字形控制修改局部画面，保持身份、背景与版面一致。', color: '#b4538f' },
];

export function classify(text) {
  const rules = [
    ['asr', /\basr\b|speech recognition|语音识别|语码切换|code.switching/iu],
    ['tts', /\btts\b|text[\s-]+to[\s-]+speech|speech synthesis|voice clon(?:ing|e)|语音合成|声音合成|语音克隆|声音克隆/iu],
    ['omni', /full.duplex|全双工|流式.{0,8}(?:omni|全模态)|实时语音智能体/iu],
    ['speech', /speech.to.speech translation|speech translation|语音翻译|同声传译|同传|simultaneous translation/iu],
    ['text', /machine translation|text translation|文本翻译|机器翻译|翻译大模型|qwen.?mt/iu],
    ['image', /image translation|图像翻译|图片翻译|视觉翻译|文档翻译|document translation/iu],
    ['edit', /image[\s-]+edit(?:ing)?|inpaint(?:ing)?|scene[\s-]+text[\s-]+edit(?:ing)?|visual[\s-]+text[\s-]+edit(?:ing)?|text[\s-]+in[\s-]+image[\s-]+edit(?:ing)?|glyph.{0,60}edit(?:ing)?|图像编辑|图片编辑|图像修复|视觉编辑|场景文字编辑|局部编辑|修图/iu],
    ['llm', /(?:multilingual|cross.lingual)\s+(?:large\s+)?(?:language models?|llms?)\b|多语言(?:基座|大模型|语言模型|\s*LLMs?)|\b(?:LLMs?|large language models?)\b.{0,32}\bmultilinguality\b/iu],
  ];
  return rules.filter(([, rule]) => rule.test(text)).map(([id]) => id);
}

export function uniqueItems(items) {
  const seen = new Set();
  const titles = new Set();
  return items.filter(item => {
    const key = item.url || item.id;
    const title = (item.titleEn || item.title || '').normalize('NFKC')
      .replace(/\\tau/gu, 'τ').replace(/\$/gu, '')
      .trim().toLowerCase().replace(/\s+/gu, ' ');
    if (seen.has(key) || (title && titles.has(title))) return false;
    seen.add(key);
    if (title) titles.add(title);
    return true;
  });
}

function localDateTime(value) {
  return Date.parse(/^\d{4}-\d{2}-\d{2}$/u.test(value) ? `${value}T00:00:00` : value);
}

export function collectionTime(item, publicSite = false) {
  if (publicSite) return localDateTime(item.siteAddedAt);
  const added = localDateTime(item.addedAt);
  return Number.isFinite(added) ? added : localDateTime(item.archivedOn);
}

export function selectItems(items, options = {}) {
  const words = (options.query || '').trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  const from = options.collectedFrom ? localDateTime(options.collectedFrom) : -Infinity;
  const through = options.collectedThrough ? Date.parse(`${options.collectedThrough}T23:59:59.999`) : Infinity;
  const result = items.filter(item => {
    if (options.collectedFrom || options.collectedThrough) {
      const collected = collectionTime(item, options.publicSite);
      if (!(collected >= from && collected <= through)) return false;
    }
    const summary = item.editorialSummary ?? `${item.summary || ''} ${item.summaryEn || ''} ${item.summaryZh || ''}`;
    const text = `${item.title} ${item.titleEn || ''} ${item.titleZh || ''} ${summary} ${(item.authors || []).join(' ')} ${item.repository || ''} ${item.github?.ownerName || ''} ${(item.insight?.affiliations || []).map(value => `${value.zh} ${value.en}`).join(' ')}`.toLocaleLowerCase();
    return (!options.kind || item.kind === options.kind)
      && (!options.category || options.category === 'all' || item.categories.includes(options.category))
      && (!options.collection || options.collection === 'all'
        || (options.collection === 'selected' ? item.curated === true : item.collection === options.collection))
      && (!options.codeOnly || Boolean(item.codeUrl))
      && (!options.savedOnly || (options.saved || []).includes(item.id))
      && words.every(word => text.includes(word));
  });
  return result.sort((a, b) => {
    if (options.sort === 'title') return (a.titleEn || a.title).localeCompare(b.titleEn || b.title, options.locale || 'zh');
    if (options.sort === 'stars') {
      const aStars = a.github?.stars;
      const bStars = b.github?.stars;
      return (bStars ?? -1) - (aStars ?? -1);
    }
    if (options.sort === 'added' || options.sort === 'addedOldest') {
      const dateA = collectionTime(a, options.publicSite);
      const dateB = collectionTime(b, options.publicSite);
      if (!Number.isFinite(dateA)) return Number.isFinite(dateB) ? 1 : 0;
      if (!Number.isFinite(dateB)) return -1;
      return options.sort === 'addedOldest' ? dateA - dateB : dateB - dateA;
    }
    const dateA = options.sort === 'updated' ? a.github?.pushedAt || '' : a.date || a.publicationYear || '';
    const dateB = options.sort === 'updated' ? b.github?.pushedAt || '' : b.date || b.publicationYear || '';
    if (!dateA || !dateB) return dateA ? -1 : dateB ? 1 : 0;
    return options.sort === 'oldest' ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA);
  });
}

export function hotScore(item, now = Date.now()) {
  const dateValue = item.date || (item.publicationYear ? `${item.publicationYear}-01-01` : item.archivedOn);
  const timestamp = dateValue ? Date.parse(dateValue.length === 10 ? `${dateValue}T00:00:00.000Z` : dateValue) : Number.NaN;
  const ageDays = Number.isFinite(timestamp) ? Math.max(0, (now - timestamp) / 86400000) : 400;
  const recency = Math.max(0, 100 - ageDays * 0.22);
  const directions = Math.min(30, Math.max(1, item.categories?.length || 1) * 6);
  const occurrences = Math.min(28, Math.log2(Math.max(0, item.occurrenceCount || 0) + 1) * 5);
  const sources = Math.min(12, (item.localSourceRefs?.length || 0) * 2);
  const community = item.github?.stars != null
    ? Math.min(34, Math.log10(Math.max(0, item.github.stars) + 1) * 6)
    : 0;
  const verified = item.metadataStatus === 'verified' ? 6 : item.insight ? 4 : 0;
  return Math.round(recency + directions + occurrences + sources + community + verified);
}

export function rankHotItems(items, now = Date.now()) {
  return items
    .map((item, index) => ({ item, index, score: hotScore(item, now) }))
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map(({ item, score }, index) => ({ ...item, rank: index + 1, score }));
}

export function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

export function toBibtex(item) {
  const escape = value => String(value).replace(/\\/gu, '\\textbackslash{}').replace(/[{}]/gu, '\\$&').replace(/[%&#_]/gu, '\\$&');
  const key = item.id.replace(/[^a-zA-Z0-9]/gu, '').slice(0, 45) || 'reference';
  const fields = [`  title = {${escape(item.titleEn || item.title)}}`];
  if (item.authors?.length) fields.push(`  author = {${item.authors.map(escape).join(' and ')}}`);
  if (item.date || item.publicationYear) fields.push(`  year = {${item.date?.slice(0, 4) || item.publicationYear}}`);
  if (item.url) fields.push(`  url = {${escape(item.url)}}`);
  return `@misc{${key},\n${fields.join(',\n')}\n}`;
}
