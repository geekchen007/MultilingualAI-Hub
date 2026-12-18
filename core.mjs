export const categories = [
  { id: 'asr', short: 'ASR', name: '多语言 ASR', description: '从声音到文字，关注多语言、方言与语码切换。', color: '#2563eb' },
  { id: 'tts', short: 'TTS', name: '多语言 TTS', description: '从文字到声音，关注多语言语音合成、音色控制与语音克隆。', color: '#147d9c' },
  { id: 'omni', short: 'OMNI', name: '流式全双工 OMNI', description: '边听边说，探索实时交互、打断与多模态对话。', color: '#7957c7' },
  { id: 'speech', short: 'S2T / S2S', name: '多语言语音翻译', description: '跨语言听懂与表达，关注同传、延迟与语音生成。', color: '#168c87' },
  { id: 'text', short: 'MT', name: '文本翻译', description: '连接不同语言，跟踪机器翻译与跨语言理解。', color: '#c17a24' },
  { id: 'image', short: 'OCR / MT', name: '图像翻译', description: '理解画面里的语言，关注文字识别与版面还原。', color: '#c45b82' },
];

export function classify(text) {
  const rules = [
    ['asr', /\basr\b|speech recognition|语音识别|语码切换|code.switching/iu],
    ['tts', /\btts\b|text[\s-]+to[\s-]+speech|speech synthesis|voice clon(?:ing|e)|语音合成|声音合成|语音克隆|声音克隆/iu],
    ['omni', /full.duplex|全双工|流式.{0,8}(?:omni|全模态)|实时语音智能体/iu],
    ['speech', /speech.to.speech translation|speech translation|语音翻译|同声传译|同传|simultaneous translation/iu],
    ['text', /machine translation|text translation|文本翻译|机器翻译|翻译大模型|qwen.?mt/iu],
    ['image', /image translation|图像翻译|图片翻译|视觉翻译|文档翻译|document translation/iu],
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

export function selectItems(items, options = {}) {
  const words = (options.query || '').trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  const result = items.filter(item => {
    const text = `${item.title} ${item.titleEn || ''} ${item.summary || ''} ${(item.authors || []).join(' ')} ${item.repository || ''}`.toLocaleLowerCase();
    return (!options.kind || item.kind === options.kind)
      && (!options.category || options.category === 'all' || item.categories.includes(options.category))
      && (!options.collection || options.collection === 'all' || item.collection === options.collection)
      && (!options.codeOnly || Boolean(item.codeUrl))
      && (!options.savedOnly || (options.saved || []).includes(item.id))
      && words.every(word => text.includes(word));
  });
  return result.sort((a, b) => {
    if (options.sort === 'title') return a.title.localeCompare(b.title, 'zh');
    const dateA = a.date || '';
    const dateB = b.date || '';
    if (!dateA || !dateB) return dateA ? -1 : dateB ? 1 : 0;
    return options.sort === 'oldest' ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA);
  });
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
