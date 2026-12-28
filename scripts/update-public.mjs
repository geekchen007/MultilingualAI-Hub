import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { classify, safeUrl, uniqueItems } from '../core.mjs';
import { discoveryPaperCategories, parseArxivFeed } from './paper-sources.mjs';
import { writePublicSnapshot } from './public-snapshot.mjs';
import { readPublicPins } from './public-pins.mjs';
import { applyEditorial, readEditorial } from './public-editorial.mjs';
import { collectProjectSearch, newsFeeds, parseNewsFeed, recordSiteCollection, selectNewItems } from './public-sources.mjs';

const archive = new URL('../.local/public-site/data/content.json', import.meta.url);
const curatedFile = new URL('../data/public-selected.json', import.meta.url);
// Legacy batch timestamps matched to successful public deployments.
const historicalPublications = JSON.parse(
  await readFile(new URL('../data/public-collection-dates.json', import.meta.url), 'utf8'),
);
const archiveUrl = process.env.PUBLIC_ARCHIVE_URL
  || 'https://geekchen007.github.io/MultilingualAI-Hub/data/content.json';
const now = new Date().toISOString();
const headers = { 'User-Agent': 'Multilingual-Intelligence-Foresight-System' };
const githubHeaders = { ...headers, Accept: 'application/vnd.github+json' };
if (process.env.PUBLIC_GITHUB_TOKEN) githubHeaders.Authorization = `Bearer ${process.env.PUBLIC_GITHUB_TOKEN}`;

async function request(url, requestHeaders = headers) {
  const response = await fetch(url, { headers: requestHeaders, signal: AbortSignal.timeout(18000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${new URL(url).hostname}`);
  return response;
}

async function collect(label, load) {
  try {
    return await load();
  } catch (error) {
    console.warn(`${label}: ${error.message}`);
    return [];
  }
}

const [base, curated, current] = await Promise.all([
  readFile(archive, 'utf8').then(JSON.parse),
  readFile(curatedFile, 'utf8').then(JSON.parse),
  request(archiveUrl).then(response => response.json()),
]);
if (!Array.isArray(current.items) || (!current.items.length && current.source !== 'Multilingual Frontier Insights')) {
  throw new Error('Current public snapshot is incomplete. Keeping the deployed site.');
}
const deletions = (await readEditorial()).filter(entry => entry.hidden);
const visibleCandidates = items => applyEditorial(items, deletions);

const external = Promise.all([
  Promise.all(newsFeeds.map(([source, url]) => collect(source, async () => {
    const xml = await (await request(url)).text();
    if (!xml.includes('<rss')) throw new Error('Unexpected RSS feed');
    return parseNewsFeed(xml, source, now);
  }))),
  Promise.all(['"speech recognition"', '"text-to-speech"', '"machine translation"'].map(topic =>
    collectProjectSearch(page => collect(`GitHub search ${topic}, page ${page}`, async () => {
      const recent = new Date(Date.parse(now) - 90 * 86400000).toISOString().slice(0, 10);
      const params = new URLSearchParams({
        q: `multilingual ${topic} in:name,description,topics is:public archived:false fork:false stars:>=5 pushed:>=${recent}`,
        sort: 'updated', per_page: '20', page: String(page),
      });
      return (await request(`https://api.github.com/search/repositories?${params}`, githubHeaders)).json();
    })))),
]);

const carried = visibleCandidates([...current.items, ...base.items]).filter(item =>
  ['online', 'hub'].includes(item.collection) && safeUrl(item.url));
const priorPapers = uniqueItems([
  ...visibleCandidates(curated.items).map(item => ({ ...item, curated: true })),
  ...carried.filter(item => item.kind === 'paper'),
]);
let arxivOk = false;
async function findPapers(label, query, maxResults, categoryForPaper) {
  return collect(label, async () => {
    const params = new URLSearchParams({
      search_query: query, sortBy: 'submittedDate', sortOrder: 'descending', max_results: String(maxResults),
    });
    const xml = await (await request(`https://export.arxiv.org/api/query?${params}`)).text();
    if (!/<feed\b/u.test(xml) || xml.includes('http://arxiv.org/api/errors')) {
      throw new Error('Unexpected arXiv feed');
    }
    arxivOk = true;
    const candidates = parseArxivFeed(xml, now, {}, categoryForPaper)
      .filter(item => item.date && item.date <= now.slice(0, 10));
    console.log(`${label}: ${candidates.length} classified candidates`);
    return visibleCandidates(candidates);
  });
}

const paperLimit = 4;
const query = '(all:multilingual AND (all:"speech recognition" OR all:"text-to-speech" OR all:"machine translation" OR all:"large language model" OR all:LLM)) OR all:"full-duplex" OR all:"simultaneous speech translation" OR all:"in-image machine translation" OR all:"scene text editing" OR all:"multilingual image editing" OR all:"text-centric image editing" OR all:"multi-turn image editing"';
const discovered = await findPapers('arXiv keyword search', query, 60);
let newPapers = selectNewItems(priorPapers, discovered, paperLimit);
if (newPapers.length < paperLimit) {
  const discoveryQuery = '(cat:cs.CL OR cat:cs.SD OR cat:eess.AS OR cat:cs.CV) AND (all:multilingual OR all:"cross-lingual" OR all:"speech recognition" OR all:"text-to-speech" OR all:"speech synthesis" OR all:"voice cloning" OR all:"machine translation" OR all:"speech translation" OR all:"image translation" OR all:"text editing" OR all:"full-duplex" OR all:"omni-modal")';
  await delay(3000);
  const supplemental = await findPapers('arXiv subject search', discoveryQuery, 100, discoveryPaperCategories);
  newPapers = selectNewItems(priorPapers, [...discovered, ...supplemental], paperLimit);
}
const papers = [...priorPapers, ...newPapers];
const projects = new Map();
for (const item of carried.filter(item => item.kind === 'project')) {
  if (item.repository) {
    const key = item.repository.toLowerCase();
    if (!projects.has(key)) projects.set(key, item);
  }
}
const existingProjectKeys = new Set(projects.keys());
const [newsResults, searchResults] = await external;
for (const repo of searchResults.flat()) {
  if (repo.private !== false || !/^[\w.-]+\/[\w.-]+$/u.test(repo.full_name || '')) continue;
  const repository = repo.full_name;
  const key = repository.toLowerCase();
  const summaryEn = typeof repo.description === 'string' ? repo.description : '';
  const categories = classify(`${repository.replace(/[-_]/gu, ' ')} ${summaryEn} ${(repo.topics || []).join(' ').replace(/-/gu, ' ')}`);
  if (projects.has(key) || !categories.length) continue;
  const url = `https://github.com/${repository}`;
  projects.set(key, {
    id: `project:${repository}`, kind: 'project', title: repository.split('/')[1],
    titleEn: repository, repository, url, codeUrl: url, categories, summaryEn,
    collection: 'online', addedAt: now, date: repo.created_at?.slice(0, 10), venue: 'GitHub',
  });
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

const newProjectKeys = visibleCandidates([...projects.values()].filter(item => !existingProjectKeys.has(item.repository.toLowerCase())))
  .slice(0, 3).map(item => item.repository.toLowerCase());
for (const key of projects.keys()) {
  if (!existingProjectKeys.has(key) && !newProjectKeys.includes(key)) projects.delete(key);
}
const pending = [...projects.values()].filter(item => /^[\w.-]+\/[\w.-]+$/u.test(item.repository))
  .sort((a, b) => (Date.parse(a.github?.observedAt) || 0) - (Date.parse(b.github?.observedAt) || 0))
  .slice(0, 32);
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
const priorNews = uniqueItems([
  ...base.items.filter(item => item.kind === 'news' && item.collection === 'product' && safeUrl(item.url)),
  ...carried.filter(item => item.kind === 'news'),
]);
const newNews = selectNewItems(priorNews, visibleCandidates(newsResults.flat()).sort((a, b) => b.date.localeCompare(a.date)), 3);
const news = [...priorNews, ...newNews];
const items = [...papers, ...knownProjects, ...news];
const itemIds = new Set(items.map(item => item.id));
const pins = new Set(await readPublicPins());
items.push(...current.items.filter(item => pins.has(item.id) && !itemIds.has(item.id) && safeUrl(item.url)));
const added = {
  papers: newPapers.length,
  projects: knownProjects.filter(item => !existingProjectKeys.has(item.repository.toLowerCase())).length,
  news: newNews.length,
};
if (!arxivOk && !updated && !newNews.length) throw new Error('Public sources failed. Keeping the deployed site.');
await writePublicSnapshot({
  ...base, generatedAt: now,
  update: { arxivSucceeded: arxivOk, projectsRefreshed: updated, added },
  items: recordSiteCollection(items, current.items, historicalPublications, now),
});
console.log(`Selected: ${curated.items.length}; GitHub metrics refreshed: ${updated}; total: ${papers.length + knownProjects.length + news.length}`);
console.log(`New items: ${added.papers} papers, ${added.projects} projects, ${added.news} news`);
