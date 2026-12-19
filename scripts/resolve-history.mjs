import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const privateDirectory = path.join(root, '.local');
const candidatesFile = path.join(privateDirectory, 'history-candidates.json');
const candidateData = JSON.parse(await readFile(candidatesFile, 'utf8'));
const candidates = candidateData.candidates;
let cloudReferences = [];
try {
  cloudReferences = JSON.parse(
    await readFile(path.join(privateDirectory, 'chatgpt-cloud-references.json'), 'utf8'),
  ).arxiv || [];
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const knownIds = new Set(candidates.map(item => item.id));
for (const reference of cloudReferences) {
  const existing = candidates.find(item => item.id === reference.id);
  if (existing) {
    existing.sources ||= [];
    if (!existing.sources.some(source => source.type === 'chatgpt-cloud-index')) {
      existing.sources.push({ id: 'chatgpt-cloud-index-v79', type: 'chatgpt-cloud-index' });
    }
    existing.categories = [...new Set([...(existing.categories || []), ...reference.categories])];
    continue;
  }
  candidates.push({
    ...reference,
    provider: 'arXiv',
    title: null,
    occurrences: 1,
    lastSeen: '2026-12-19',
    sources: [{ id: 'chatgpt-cloud-index-v79', type: 'chatgpt-cloud-index' }],
  });
  knownIds.add(reference.id);
}
await writeFile(candidatesFile, JSON.stringify({ ...candidateData, candidates }, null, 2));
const cacheFile = path.join(privateDirectory, 'paper-metadata.json');
let cache = {};
try { cache = JSON.parse(await readFile(cacheFile, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const decode = value => value.replace(/&amp;/gu, '&').replace(/&lt;/gu, '<').replace(/&gt;/gu, '>').replace(/&quot;/gu, '"').replace(/&#39;|&apos;/gu, "'").replace(/&#(\d+);/gu, (_, code) => String.fromCodePoint(Number(code))).replace(/&#x([0-9a-f]+);/giu, (_, code) => String.fromCodePoint(parseInt(code, 16))).replace(/\s+/gu, ' ').trim();
const strip = value => decode(value.replace(/<[^>]+>/gu, ' '));
async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Multilingual-Foresight-System/1.0 (local bibliography import)' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}
const retryErrors = process.argv.includes('--retry-errors');
const pendingArxiv = candidates.filter(item => item.provider === 'arXiv' && (!cache[item.id] || (retryErrors && cache[item.id].error)));
const arxivBatchSize = 10;
for (let offset = 0; offset < pendingArxiv.length; offset += arxivBatchSize) {
  const batch = pendingArxiv.slice(offset, offset + arxivBatchSize);
  try {
    const url = `https://export.arxiv.org/api/query?id_list=${batch.map(item => item.id.slice(6)).join(',')}&max_results=35`;
    const xml = await get(url);
    for (const entry of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gu)) {
      const value = entry[1];
      const rawId = value.match(/<id>([^<]+)<\/id>/u)?.[1] || '';
      const id = rawId.match(/\/abs\/(.+?)(?:v\d+)?$/u)?.[1];
      if (!id || !batch.some(item => item.id === `arxiv:${id}`)) continue;
      const field = name => strip(value.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'u'))?.[1] || '');
      cache[`arxiv:${id}`] = {
        title: field('title'), abstract: field('summary'), date: field('published').slice(0, 10),
        authors: [...value.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/gu)].map(match => strip(match[1])),
        provider: 'arXiv', metadataUrl: `https://arxiv.org/abs/${id}`, checkedAt: new Date().toISOString(),
      };
    }
    for (const item of batch) if (!cache[item.id]) cache[item.id] = { error: 'API 未返回此论文', checkedAt: new Date().toISOString() };
  } catch (error) {
    // Keep failed batches retryable; never replace a valid metadata record.
    console.log(`arXiv 批次 ${offset + 1} 获取失败：${error.message}`);
  }
  await writeFile(cacheFile, JSON.stringify(cache, null, 2));
  console.log(`arXiv 元数据 ${Math.min(offset + 35, pendingArxiv.length)}/${pendingArxiv.length}，累计有效 ${Object.values(cache).filter(item => item.title).length}。`);
  if (offset + arxivBatchSize < pendingArxiv.length) await new Promise(resolve => setTimeout(resolve, 3100));
}

const pendingPages = candidates.filter(item => {
  if (cache[item.id]?.title) return false;
  if (item.provider === 'arXiv') return !cache[item.id]?.error || retryErrors;
  return !cache[item.id] || cache[item.id].error === '未找到论文题名元数据' || (retryErrors && cache[item.id].error);
});
async function page(item) {
  try {
    if (item.provider === 'OpenReview') {
      const payload = JSON.parse(await get(`https://api2.openreview.net/notes?id=${encodeURIComponent(item.id.slice(11))}`));
      const note = payload.notes?.[0];
      if (!note) throw new Error('OpenReview 未返回此论文');
      const value = name => note.content?.[name]?.value ?? note.content?.[name];
      if (!value('title')) throw new Error('未找到论文题名元数据');
      cache[item.id] = { title: value('title'), authors: value('authors') || [], abstract: value('abstract') || '', date: null, provider: item.provider, metadataUrl: item.url, checkedAt: new Date().toISOString() };
      return;
    }
    if (item.provider === 'DOI') {
      const payload = JSON.parse(await get(`https://api.crossref.org/works/${encodeURIComponent(item.id.slice(4))}`));
      const record = payload.message;
      if (!record?.title?.[0]) throw new Error('Crossref 未返回论文题名');
      const parts = record.published?.['date-parts']?.[0] || [];
      cache[item.id] = { title: record.title[0], authors: (record.author || []).map(author => [author.given, author.family].filter(Boolean).join(' ')), abstract: strip(record.abstract || ''), date: parts.length === 3 ? parts.map((value, index) => index ? String(value).padStart(2, '0') : value).join('-') : null, publicationYear: parts[0] ? String(parts[0]) : null, provider: 'Crossref', metadataUrl: item.url, checkedAt: new Date().toISOString() };
      return;
    }
    const html = await get(item.url);
    const tags = [...html.matchAll(/<meta\s+[^>]*>/giu)].map(match => {
      const attrs = {};
      for (const attribute of match[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gu)) {
        attrs[attribute[1].toLowerCase()] = decode(attribute[2] ?? attribute[3] ?? attribute[4]);
      }
      return attrs;
    });
    const values = name => tags.filter(tag => (tag.name || tag.property || '').toLowerCase() === name).map(tag => tag.content).filter(Boolean);
    const title = values('citation_title')[0] || values('dc.title')[0];
    if (!title) throw new Error('未找到论文题名元数据');
    const rawDate = values('citation_date')[0] || values('citation_publication_date')[0] || '';
    const date = rawDate.replaceAll('/', '-');
    const abstract = html.match(/<div[^>]+(?:class|id)=["'][^"']*abstract[^"']*["'][^>]*>([\s\S]*?)<\/div>/iu)?.[1] || values('description')[0] || '';
    cache[item.id] = {
      title, authors: values('citation_author'), date: /^\d{4}-\d{2}-\d{2}$/u.test(date) ? date : null,
      publicationYear: /^\d{4}/u.exec(date)?.[0] || null, abstract: strip(abstract), provider: item.provider,
      metadataUrl: item.url, checkedAt: new Date().toISOString(),
    };
  } catch (error) { cache[item.id] = { error: error.message, checkedAt: new Date().toISOString() }; }
}
for (let offset = 0; offset < pendingPages.length; offset += 3) {
  await Promise.all(pendingPages.slice(offset, offset + 3).map(page));
  await writeFile(cacheFile, JSON.stringify(cache, null, 2));
  console.log(`其他论文元数据 ${Math.min(offset + 3, pendingPages.length)}/${pendingPages.length}。`);
}
console.log(JSON.stringify({ candidates: candidates.length, verifiedMetadata: Object.values(cache).filter(item => item.title).length, failedMetadata: Object.values(cache).filter(item => item.error).length }));
