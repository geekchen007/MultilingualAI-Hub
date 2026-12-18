import { readdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify, uniqueItems, safeUrl } from '../core.mjs';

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
const uniquePapers = uniqueItems(papers);
const projects = uniqueItems(uniquePapers.filter(item => item.codeUrl).map(item => ({
  ...item, id: `project:${item.repository}`, kind: 'project',
  title: item.repository.split('/').at(-1), titleEn: item.repository,
  url: item.codeUrl, paperUrl: item.url, relatedTitle: item.title,
  license: '未在归档中提供',
})));
const items = [...uniquePapers, ...projects, ...uniqueItems(news)];
const output = {
  source: 'Multimodal AI HOT', sourceUrl: 'https://mmaihot.com',
  archiveThrough: [...paperArchives, ...newsArchives].map(x => x.date).sort().at(-1),
  generatedAt: new Date().toISOString(),
  note: '本地归档快照，未联网核验；分类由关键词生成，需结合原文判断。',
  items,
};
await writeFile(path.join(root, 'data/content.json'), `${JSON.stringify(output, null, 2)}\n`);
await copyFile(path.join(source, 'LICENSE'), path.join(root, 'data/SOURCE-LICENSE.txt'));
await copyFile(path.join(source, 'NOTICE.md'), path.join(root, 'data/SOURCE-NOTICE.md'));
console.log(`已导入 ${uniquePapers.length} 篇论文、${projects.length} 个项目、${uniqueItems(news).length} 条动态。归档截至 ${output.archiveThrough}`);
