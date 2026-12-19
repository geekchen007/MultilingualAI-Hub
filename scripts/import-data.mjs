import { readdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify, uniqueItems, safeUrl } from '../core.mjs';
import { mergePapers } from './history-core.mjs';
import { repositoryLink } from './paper-sources.mjs';
import { readProductBriefs } from './product-briefs.mjs';
import { readJson, writeJson } from '../storage.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.resolve(process.argv[2] || path.join(root, '../MultimodalAIHot-Hub'));

async function archives(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory() && /^\d{4}$/u.test(entry.name)) result.push(...await archives(target));
    if (entry.isFile() && /^\d{4}-\d{2}-\d{2}\.json$/u.test(entry.name)) {
      result.push({ file: path.relative(source, target).replaceAll('\\', '/'), date: entry.name.slice(0, 10), value: JSON.parse(await readFile(target, 'utf8')) });
    }
  }
  return result.sort((a, b) => b.date.localeCompare(a.date));
}

const paperArchives = await archives(path.join(source, 'daily-papers'));
const newsArchives = await archives(path.join(source, 'daily'));
const papers = [];
const news = [];
for (const archive of paperArchives) {
  for (const item of archive.value) {
    const categories = classify(`${item.title} ${item.titleZh} ${item.line}`);
    if (!categories.length || !safeUrl(item.url)) continue;
    const repository = item.metrics?.github?.repository;
    papers.push({
      id: item.id, kind: 'paper', title: item.titleZh || item.title,
      titleEn: item.title, summary: item.line || '', categories,
      date: item.date || null, dateType: item.dateType || null,
      archivedOn: archive.date, sourceFile: archive.file,
      source: 'Multimodal AI HOT', url: safeUrl(item.url),
      venue: item.venue || '', authors: item.authors || [],
      metrics: item.metrics || {},
      repository: repository || null,
      codeUrl: repository ? safeUrl(`https://github.com/${repository}`) : null,
    });
  }
}
for (const archive of newsArchives) {
  const entries = [...(archive.value.highlights || []), ...(archive.value.sections || []).flatMap(section => section.items || [])];
  for (const item of entries) {
    const categories = classify(`${item.title} ${item.summary}`);
    if (!categories.length || !safeUrl(item.sourceUrl)) continue;
    news.push({
      id: `news:${item.itemId || item.sourceUrl}`, kind: 'news', title: item.title,
      summary: item.summary || '', categories, date: archive.date,
      dateType: 'archive', archivedOn: archive.date, sourceFile: archive.file,
      source: item.sourceName || '归档来源', url: safeUrl(item.sourceUrl), authors: [],
    });
  }
}
let localData = { items: [], report: null };
try { localData = JSON.parse(await readFile(path.join(root, 'data/local-papers.json'), 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const metadata = await readJson(path.join(root, '.local/paper-metadata.json'), {});
const online = await readJson(path.join(root, 'data/online-papers.json'), { items: [] });
const selected = await readJson(path.join(root, 'data/public-selected.json'), { items: [] });
const onlineHub = await readJson(path.join(root, 'data/online-hub.json'), { entries: [] });
const projectMetadata = await readJson(path.join(root, 'data/project-metadata.json'), {});
const insights = await readJson(path.join(root, 'data/project-insights.json'), {});
const newsTranslations = await readJson(path.join(root, 'data/news-translations.json'), {});
const overseasBundle = await readJson(
  path.join(root, 'data/overseas-products.json'),
  { items: [], archivedOn: new Date().toISOString().slice(0, 10), source: 'ChatGPT 出海调研' },
);
const cloudReferences = await readJson(
  path.join(root, '.local/chatgpt-cloud-references.json'),
  { repositories: [] },
);
const onlineHubPapers = onlineHub.entries.map(item => ({
  id: item.id, kind: 'paper', title: item.titleZh || item.title, titleEn: item.title,
  summary: item.line || '', categories: classify(`${item.title} ${item.titleZh} ${item.line}`),
  date: item.date || null, dateType: item.dateType || null,
  archivedOn: onlineHub.date || new Date().toISOString().slice(0, 10), sourceFile: 'online/hub.json',
  source: 'Multimodal AI HOT', venue: item.venue || '', authors: item.authors || [],
  url: safeUrl(item.url), metrics: item.metrics || {}, collection: 'online',
  repository: item.metrics?.github?.repository || null,
  codeUrl: item.metrics?.github?.repository ? safeUrl(`https://github.com/${item.metrics.github.repository}`) : null,
})).filter(item => item.categories.length && item.url);
const localPapers = localData.items.map(item => {
  const official = metadata[item.id];
  const link = repositoryLink(official?.abstract || '');
  const excerpt = official?.abstract?.split(/\s+/u).slice(0, 20).join(' ');
  return { ...item, ...(link || {}), summaryEn: excerpt ? `${excerpt}…` : null, abstractExcerptEn: excerpt ? `${excerpt}…` : null, excerptOnly: true };
});
const curatedSelection = selected.items.filter(item => item.categories.some(id => ['llm', 'edit'].includes(id)))
  .map(item => ({ ...item, curated: true }));
const merged = mergePapers(uniqueItems([...curatedSelection, ...papers, ...onlineHubPapers, ...online.items]), localPapers);
const uniquePapers = uniqueItems(merged).map(item => {
  const github = item.repository ? projectMetadata[item.repository] || item.metrics?.github || null : null;
  const insight = item.repository ? insights[item.repository] || null : null;
  return { ...item, titleZh: /\p{Script=Han}/u.test(item.title) ? item.title : null, summaryZh: insight?.summaryZh || item.summary, summaryEn: insight?.summaryEn || item.summaryEn || github?.descriptionEn || null, github, insight };
});
const projects = uniqueItems(uniquePapers.filter(item => item.codeUrl).map(item => ({
  ...item, id: `project:${item.repository}`, kind: 'project',
  title: item.repository.split('/').at(-1), titleEn: item.repository,
  url: item.codeUrl, paperUrl: item.url, relatedTitle: item.title,
  license: item.github?.license || '未在归档中提供',
})));
const indexedProjects = uniqueItems(cloudReferences.repositories.map(reference => {
  const github = projectMetadata[reference.repository] || null;
  const categories = [...new Set([
    ...reference.categories,
    ...classify(`${reference.repository} ${github?.descriptionEn || ''}`),
  ])];
  return {
    id: `project:${reference.repository}`, kind: 'project',
    title: reference.repository.split('/').at(-1), titleEn: reference.repository,
    titleZh: null, summary: github?.descriptionEn || '',
    summaryEn: github?.descriptionEn || 'Referenced in the ChatGPT cloud research index; see the repository for current details.',
    categories, date: github?.createdAt?.slice(0, 10) || null, dateType: null,
    archivedOn: cloudReferences.generatedAt?.slice(0, 10) || new Date().toISOString().slice(0, 10),
    sourceFile: 'chatgpt-cloud/research-index-v79.json',
    source: 'ChatGPT cloud research index · public GitHub reference',
    venue: 'GitHub · ChatGPT cloud research index', authors: [], url: reference.url,
    repository: reference.repository, codeUrl: reference.url,
    codeOrigin: 'ChatGPT cloud research index', github,
    collection: 'local',
    localSourceRefs: [{ id: 'chatgpt-cloud-index-v79', type: 'chatgpt-cloud-index' }],
  };
}).filter(item => item.categories.length));
const projectByRepository = new Map();
for (const item of [...projects, ...indexedProjects]) {
  if (item.repository && !projectByRepository.has(item.repository)) {
    projectByRepository.set(item.repository, item);
  }
}
const allProjects = [...projectByRepository.values()];
const overseasSourceId = createHash('sha256')
  .update(`${overseasBundle.source}:${overseasBundle.archivedOn}`)
  .digest('hex')
  .slice(0, 16);
const overseasNews = overseasBundle.items.map(product => ({
  ...product,
  date: overseasBundle.archivedOn,
  dateType: 'research-update',
  archivedOn: overseasBundle.archivedOn,
  source: overseasBundle.source,
  sourceFile: 'local-research/overseas-products.json',
  collection: 'local',
  authors: product.authors || [],
  metadataStatus: 'verified',
  metadataUrl: product.url,
  localSourceRefs: [{ id: overseasSourceId, type: 'chatgpt-research' }],
  occurrenceCount: product.occurrenceCount || 1,
}));
const importedNews = uniqueItems([
  ...await readProductBriefs(),
  ...overseasNews,
  ...news.map(item => ({ ...item, titleZh: item.title, ...newsTranslations[item.id], collection: 'hub' })),
]);
const items = [...uniquePapers, ...allProjects, ...importedNews].map(item => {
  const inferred = classify([
    item.title,
    item.titleZh,
    item.titleEn,
    item.summary,
    item.summaryZh,
    item.summaryEn,
  ].filter(Boolean).join(' '));
  return inferred.length
    ? { ...item, categories: [...new Set([...(item.categories || []), ...inferred])] }
    : item;
});
const output = {
  source: '多语言智能先知系统 · 本地阅读与 Hub 归档', sourceUrl: 'https://mmaihot.com',
  archiveThrough: [...paperArchives, ...newsArchives].map(x => x.date).sort().at(-1),
  generatedAt: new Date().toISOString(),
  localImport: localData.report,
  note: '合并本地阅读论文与 Hub 归档；本地导入论文已核对官方元数据，Hub 条目保留其原有状态。分类由关键词生成，需结合原文判断。',
  items,
};
await writeJson(path.join(root, 'data/content.json'), output);
await copyFile(path.join(source, 'LICENSE'), path.join(root, 'data/SOURCE-LICENSE.txt'));
await copyFile(path.join(source, 'NOTICE.md'), path.join(root, 'data/SOURCE-NOTICE.md'));
console.log(`已导入 ${uniquePapers.length} 篇论文、${allProjects.length} 个项目、${importedNews.length} 条新闻（含 ${overseasNews.length} 条出海产品）。归档截至 ${output.archiveThrough}`);
