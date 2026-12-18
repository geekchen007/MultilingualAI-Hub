import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { categories, uniqueItems } from '../core.mjs';
import { historyCategories } from './history-core.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const input = JSON.parse(await readFile(path.join(root, '.local/history-candidates.json'), 'utf8'));
const metadata = JSON.parse(await readFile(path.join(root, '.local/paper-metadata.json'), 'utf8'));
const items = [];
const unresolved = [];
const unrelated = [];
for (const candidate of input.candidates) {
  const official = metadata[candidate.id];
  if (!official?.title) {
    unresolved.push({ id: candidate.id, url: candidate.url, localTitle: candidate.title, inferredCategories: candidate.categories, reason: official?.error || '未获得元数据' });
    continue;
  }
  // Only official paper text establishes relevance; nearby chat may discuss unrelated work.
  const directions = historyCategories(`${official.title} ${official.abstract || ''}`);
  if (!directions.length) { unrelated.push({ id: candidate.id, title: official.title }); continue; }
  const names = categories.filter(category => directions.includes(category.id)).map(category => category.name);
  const types = [...new Set(candidate.sources.map(source => source.type))];
  const sourceName = types.includes('chatgpt-export') ? 'ChatGPT 导出 / 本地阅读记录' : types.includes('codex') ? 'Codex / 本地阅读记录' : '本地论文笔记';
  items.push({
    id: candidate.id, kind: 'paper', title: official.title, titleEn: official.title,
    summary: `涉及${names.join('、')}方向。题名与作者已从 ${official.provider} 核对；方法、实验与结论请阅读原文。`,
    categories: directions, date: official.date || null, publicationYear: official.publicationYear || official.date?.slice(0, 4) || null,
    dateType: official.date ? 'publication' : null,
    archivedOn: candidate.lastSeen || new Date().toISOString().slice(0, 10),
    sourceFile: `local-history/${candidate.sources[0].id}.json`,
    source: sourceName, collection: 'local', url: candidate.url,
    venue: `${official.provider} · 本地阅读`, authors: official.authors || [],
    metadataStatus: 'verified', metadataUrl: official.metadataUrl, verifiedAt: official.checkedAt,
    localSourceRefs: candidate.sources, occurrenceCount: candidate.occurrences,
    codeUrl: null, repository: null,
  });
}
const papers = uniqueItems(items);
const report = {
  generatedAt: new Date().toISOString(), scanned: input.stats,
  uniqueReferences: input.candidates.length, importedPapers: papers.length,
  duplicateTitles: items.length - papers.length,
  unresolvedMetadata: unresolved.length, excludedUnrelated: unrelated.length,
  categories: Object.fromEntries(categories.map(category => [category.name, papers.filter(item => item.categories.includes(category.id)).length])),
  coverage: '覆盖本地 Codex 会话与配置的笔记目录；未访问 ChatGPT 云端完整历史。',
};
await writeFile(path.join(root, 'data/local-papers.json'), JSON.stringify({ generatedAt: report.generatedAt, report, items: papers }, null, 2));
await writeFile(path.join(root, '.local/history-review.json'), JSON.stringify({ report, unresolved, unrelated }, null, 2));
await writeFile(path.join(root, 'docs/history-import-report.md'), `# 本地阅读论文导入报告\n\n更新时间：${report.generatedAt}\n\n${report.coverage}\n\n- 扫描 Codex 会话：${input.stats.sessionFiles} 份。\n- 扫描笔记：${input.stats.noteFiles} 份。\n- 可见消息：${input.stats.visibleMessages} 条，仅处理用户与助手可见文字。\n- 提取唯一论文入口：${report.uniqueReferences} 个。\n- 题名与元数据核对后导入：${papers.length} 篇。\n- 待核对元数据：${unresolved.length} 个，记录在私有的 .local/history-review.json。\n- 官方题名与摘要不匹配六类方向：${unrelated.length} 个，不导入网站。\n- 同名论文去重：${report.duplicateTitles} 个。\n- 无法解析的会话行或文件：${input.stats.errors} 处，其余内容继续扫描。\n\n## 分类统计\n\n${Object.entries(report.categories).map(([name, count]) => `- ${name}：${count} 篇。`).join('\n')}\n\n## 数据边界\n\n元数据核对仅确认题名、作者、来源与日期，不代表论文结论已经验证。分类由官方题名和摘要推断；不使用无关聊天作为论文摘要。页面不包含原始聊天、推理内容、工具输出或本地完整路径。来源编号映射只保存在未公开的 .local/history-provenance.json 中。\n\n若需追加 ChatGPT 导出，将 conversations.json 的路径添加到 .local/history-config.json 的 chatgptExports 数组，再运行 npm run import:history。\n`);
console.log(JSON.stringify(report, null, 2));
