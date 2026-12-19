import { classify } from '../core.mjs';

export function paperIdentity(value) {
  let url;
  try { url = new URL(value.replace(/[†].*$/u, '').replace(/&amp;/gu, '&')); } catch { return null; }
  if (!['https:', 'http:'].includes(url.protocol)) return null;
  const host = url.hostname.replace(/^www\./u, '').toLowerCase();
  if (host === 'doi.org' && /^\/10\.48550\/arxiv\.\d{4}\.\d{4,5}(?:v\d+)?\/?$/iu.test(url.pathname)) {
    return paperIdentity(`https://arxiv.org/abs/${url.pathname.split('.').slice(-2).join('.')}`);
  }
  if (host === 'doi.org' && /^\/10\.18653\/v1\/[\w.-]+\/?$/iu.test(url.pathname)) {
    return paperIdentity(`https://aclanthology.org/${url.pathname.split('/').filter(Boolean).at(-1)}/`);
  }
  const match = url.pathname.match(/\/(?:abs|pdf|html|papers)\/((?:\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7}))(?:v\d+)?(?:\.pdf)?\/?$/iu);
  if (['arxiv.org', 'export.arxiv.org', 'huggingface.co', 'alphaxiv.org'].includes(host) && match) {
    return { id: `arxiv:${match[1]}`, url: `https://arxiv.org/abs/${match[1]}`, provider: 'arXiv' };
  }
  if (host === 'aclanthology.org' && /^\/[A-Za-z0-9][A-Za-z0-9._-]+(?:\.pdf)?\/?$/u.test(url.pathname)) {
    const id = url.pathname.replace(/^\//u, '').replace(/\/$/u, '').replace(/\.pdf$/u, '');
    if (!/\d/u.test(id)) return null;
    return { id: `acl:${id.toLowerCase()}`, url: `https://aclanthology.org/${id}/`, provider: 'ACL Anthology' };
  }
  if (host === 'openreview.net' && ['/forum', '/pdf'].includes(url.pathname) && /^[\w-]+$/u.test(url.searchParams.get('id') || '')) {
    const id = url.searchParams.get('id');
    return { id: `openreview:${id}`, url: `https://openreview.net/forum?id=${id}`, provider: 'OpenReview' };
  }
  if (host === 'doi.org' && /^\/10\.\d{4,9}\/.+/u.test(url.pathname)) {
    return { id: `doi:${url.pathname.slice(1).toLowerCase()}`, url: `https://doi.org${url.pathname}`, provider: 'DOI' };
  }
  if (host === 'isca-archive.org' && /^\/[\w-]+\/[\w.-]+\.(?:html|pdf)$/u.test(url.pathname)) {
    const clean = url.pathname.replace(/\.pdf$/u, '.html');
    return { id: `isca:${clean}`, url: `https://www.isca-archive.org${clean}`, provider: 'ISCA Archive' };
  }
  if (host === 'proceedings.mlr.press' && /^\/v\d+\/[\w.-]+\.(?:html|pdf)$/u.test(url.pathname)) {
    const clean = url.pathname.replace(/\.pdf$/u, '.html');
    return { id: `pmlr:${clean}`, url: `https://proceedings.mlr.press${clean}`, provider: 'PMLR' };
  }
  return null;
}

export function visibleMessage(record) {
  const payload = record.payload;
  if (record.type !== 'response_item' || payload?.type !== 'message'
      || !['assistant', 'user'].includes(payload.role)
      || ['analysis', 'summary'].includes(payload.channel)) return '';
  return (payload.content || []).filter(item => ['input_text', 'output_text', 'text'].includes(item.type)).map(item => item.text || '').join('\n');
}

export function historyCategories(text) {
  const result = new Set(classify(text));
  if (/\bwhisper\b|\bfleurs\b|\bcommon voice\b/iu.test(text)) result.add('asr');
  if (/\bmoshi\b|\bsalmonn.omni\b|\badaptduplex\b|\bminicpm.o\b|\bgander\b|\brealtime.venus\b/iu.test(text)) result.add('omni');
  if (/omni.modal|omni[\s-]*(?:model|interaction)|全模态|real.time (?:spoken|voice) (?:dialogue|conversation)/iu.test(text)) result.add('omni');
  if (/speech[\s-]+to[\s-]+(?:speech|text) translation|simultaneous speech translation/iu.test(text)) result.add('speech');
  if (/\bf5.tts\b|\bcosyvoice\b|\bxtts\b|\bvoxcpm\b|\bspark.tts\b/iu.test(text)) result.add('tts');
  if (/\bseamlessm4t\b|\bseamlessstreaming\b|\bsimulst\b|\bsimul.slt\b|\btranslatotron\b/iu.test(text)) result.add('speech');
  if (/\bnllb\b|\bmadlad.400\b|\btowerinstruct\b/iu.test(text)) result.add('text');
  if (result.has('image') && !/image|visual|\bocr\b|layout|\bpdf\b|scene.text|图像|图片|视觉|版面|文字识别/iu.test(text)) result.delete('image');
  if (/image.to.image|unpaired image|cycle.?gan/iu.test(text)
      && !/\bocr\b|scene.text|multilingual|language translation|image.text translation|文字翻译/iu.test(text)) result.delete('image');
  return [...result];
}

function cleanTitle(value) {
  const title = value.replace(/^[\s#*\d.[\]—–-]+/u, '').replace(/[*`]/gu, '').trim();
  if (title.length < 12 || title.length > 350 || /^(?:https?:|arxiv[:：\s]|abs[:\s]|PDF\b|原文|论文链接|查看|点击|Paper\s*$|Source\s*$|链接)/iu.test(title)) return '';
  return title;
}

export function extractReferences(text, hint = '') {
  const result = [];
  const urlPattern = /https?:\/\/[^\s\\<>"'\]\[)）}，。；|`†]+/gu;
  for (const match of text.matchAll(urlPattern)) {
    const identity = paperIdentity(match[0].replace(/[.,;:]+$/u, ''));
    if (!identity) continue;
    const index = match.index;
    const before = text.slice(Math.max(0, index - 400), index);
    const label = before.match(/\[([^\]\n]+)\]\(\s*$/u)?.[1];
    let title = label ? cleanTitle(label) : '';
    if (!title) {
      const bold = [...before.matchAll(/\*\*([^*\n]{12,300})\*\*/gu)].at(-1);
      if (bold && before.length - bold.index - bold[0].length < 120) title = cleanTitle(bold[1]);
    }
    const lineStart = text.lastIndexOf('\n', index) + 1;
    const lineEnd = text.indexOf('\n', index);
    const line = text.slice(lineStart, lineEnd < 0 ? text.length : lineEnd);
    const nearby = text.slice(Math.max(0, lineStart - 180), Math.min(text.length, (lineEnd < 0 ? text.length : lineEnd) + 180));
    let categories = historyCategories(`${title} ${line}`);
    if (!categories.length) categories = historyCategories(nearby);
    if (!categories.length && text.length < 1500) categories = historyCategories(text);
    if (!categories.length) categories = historyCategories(hint);
    result.push({ ...identity, title, categories });
  }
  return result;
}

export function mergePapers(archived, local) {
  const result = archived.map(item => ({ ...item, collection: item.collection || 'hub' }));
  const index = new Map(result.map((item, position) => [paperIdentity(item.url)?.id || item.id, position]));
  for (const item of local) {
    const key = paperIdentity(item.url)?.id || item.id;
    if (!index.has(key)) { index.set(key, result.length); result.push(item); continue; }
    const position = index.get(key);
    const original = result[position];
    result[position] = {
      ...original, ...item, id: original.id, codeUrl: original.codeUrl || item.codeUrl,
      repository: original.repository || item.repository,
      categories: [...new Set([...item.categories, ...original.categories])],
      source: '本地阅读记录 + Multimodal AI HOT', sourceFile: original.sourceFile,
      archiveSource: original.source,
    };
  }
  return result;
}
