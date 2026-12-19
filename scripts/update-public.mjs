import { readFile } from 'node:fs/promises';
import { safeUrl, uniqueItems } from '../core.mjs';
import { parseArxivFeed } from './paper-sources.mjs';
import { writePublicSnapshot } from './public-snapshot.mjs';

const archive = new URL('../.local/public-site/data/content.json', import.meta.url);
const curatedFile = new URL('../data/public-selected.json', import.meta.url);
const archiveUrl = process.env.PUBLIC_ARCHIVE_URL
  || 'https://geekchen007.github.io/MultilingualAI-Hub/data/content.json';
const now = new Date().toISOString();
const headers = { 'User-Agent': 'Multilingual-Intelligence-Foresight-System' };

async function request(url, requestHeaders = headers) {
  const response = await fetch(url, { headers: requestHeaders, signal: AbortSignal.timeout(18000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${new URL(url).hostname}`);
  return response;
}

const [base, curated, current] = await Promise.all([
  readFile(archive, 'utf8').then(JSON.parse),
  readFile(curatedFile, 'utf8').then(JSON.parse),
  request(archiveUrl).then(response => response.json()),
]);
if (!Array.isArray(current.items) || !current.items.length) {
  throw new Error('Current public snapshot is incomplete. Keeping the deployed site.');
}

let discovered = [];
let arxivOk = false;
try {
  const query = '(all:multilingual AND (all:"speech recognition" OR all:"text-to-speech" OR all:"machine translation" OR all:"large language model" OR all:LLM)) OR all:"full-duplex" OR all:"simultaneous speech translation" OR all:"in-image machine translation" OR all:"scene text editing" OR all:"multilingual image editing" OR all:"text-centric image editing" OR all:"multi-turn image editing"';
  const params = new URLSearchParams({
    search_query: query, sortBy: 'submittedDate', sortOrder: 'descending', max_results: '60',
  });
  const response = await request(`https://export.arxiv.org/api/query?${params}`);
  const xml = await response.text();
  if (!xml.includes('<feed') || !xml.includes('<entry>') || xml.includes('http://arxiv.org/api/errors')) {
    throw new Error('Unexpected arXiv feed');
  }
  discovered = parseArxivFeed(xml, now).filter(item => item.date <= now.slice(0, 10));
  arxivOk = true;
} catch (error) {
  console.warn(`arXiv: ${error.message}`);
}

const carried = [...current.items, ...base.items].filter(item =>
  ['online', 'hub'].includes(item.collection) && safeUrl(item.url));
const papers = uniqueItems([
  ...curated.items.map(item => ({ ...item, curated: true })),
  ...carried.filter(item => item.kind === 'paper'),
  ...discovered,
]);
const projects = new Map();
for (const item of carried.filter(item => item.kind === 'project')) {
  if (item.repository) {
    const key = item.repository.toLowerCase();
    if (!projects.has(key)) projects.set(key, item);
  }
}
for (const paper of papers) {
  if (!paper.repository || !/^[\w.-]+\/[\w.-]+$/u.test(paper.repository)) continue;
  const key = paper.repository.toLowerCase();
  const prior = projects.get(key);
  const { repository, codeUrl, categories, authors, summary, summaryZh, summaryEn } = paper;
  if (prior) {
    prior.categories = [...new Set([...prior.categories, ...categories])];
    continue;
  }
  projects.set(key, {
    id: `project:${repository}`, kind: 'project', title: repository.split('/')[1],
    titleEn: repository, repository, url: codeUrl, codeUrl, paperUrl: paper.url,
    collection: 'online', categories, authors, summary, summaryZh, summaryEn,
    addedAt: now, venue: 'GitHub',
  });
}

const pending = [...projects.values()].filter(item => /^[\w.-]+\/[\w.-]+$/u.test(item.repository))
  .sort((a, b) => (Date.parse(a.github?.observedAt) || 0) - (Date.parse(b.github?.observedAt) || 0))
  .slice(0, 32);
const githubHeaders = { ...headers, Accept: 'application/vnd.github+json' };
if (process.env.PUBLIC_GITHUB_TOKEN) githubHeaders.Authorization = `Bearer ${process.env.PUBLIC_GITHUB_TOKEN}`;
let updated = 0;
for (let offset = 0; offset < pending.length; offset += 6) {
  await Promise.all(pending.slice(offset, offset + 6).map(async project => {
    try {
      const response = await request(`https://api.github.com/repos/${project.repository}`, githubHeaders);
      const repo = await response.json();
      if (repo.private !== false || !Number.isInteger(repo.stargazers_count)) return;
      project.github = {
        stars: repo.stargazers_count, forks: repo.forks_count, openIssues: repo.open_issues_count,
        archived: repo.archived, pushedAt: repo.pushed_at, observedAt: now,
        ownerName: project.github?.ownerName || repo.owner?.login,
        license: repo.license?.spdx_id === 'NOASSERTION' ? null : repo.license?.spdx_id,
      };
      updated++;
    } catch (error) {
      console.warn(`GitHub ${project.repository}: ${error.message}`);
    }
  }));
}
const knownProjects = [...projects.values()].filter(item => item.github || carried.some(previous => previous.id === item.id));
const metrics = new Map(knownProjects.map(item => [item.repository.toLowerCase(), item.github]));
for (const paper of papers) {
  const github = metrics.get(paper.repository?.toLowerCase());
  if (github) paper.github = github;
}
const news = uniqueItems([
  ...base.items.filter(item => item.kind === 'news' && item.collection === 'product' && safeUrl(item.url)),
  ...carried.filter(item => item.kind === 'news'),
]);
await writePublicSnapshot({
  ...base, generatedAt: now,
  update: { arxivSucceeded: arxivOk, projectsRefreshed: updated },
  items: [...papers, ...knownProjects, ...news],
});
console.log(`Selected: ${curated.items.length}; arXiv candidates: ${discovered.length}; GitHub metrics refreshed: ${updated}; total: ${papers.length + knownProjects.length + news.length}`);
if (!arxivOk && !updated) throw new Error('Both public sources failed. Keeping the deployed site.');
