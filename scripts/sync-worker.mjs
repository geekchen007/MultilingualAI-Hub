import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readJson, writeJson } from '../storage.mjs';
import { parseArxivFeed, mergeDiscovered } from './paper-sources.mjs';
import { uniqueItems, classify } from '../core.mjs';
import { enrichProjects } from './enrich-projects.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const progress = phase => console.log(JSON.stringify({ phase }));
const before = await readJson(path.join(root, 'data/content.json'), { items: [] });
const warnings = [];
const fetchText = async url => {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Multilingual-Foresight-System/1.1' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
};
progress('discover');
let sourceSuccess = 0;
try {
  const query = '(all:"multilingual" AND (all:"speech" OR all:"translation" OR all:"large language model" OR all:LLM)) OR all:"full-duplex" OR all:"text-to-speech" OR all:"document translation" OR all:"scene text editing" OR all:"multilingual image editing" OR all:"text-centric image editing" OR all:"multi-turn image editing"';
  const xml = await fetchText(`https://export.arxiv.org/api/query?search_query=${encodeURIComponent(query)}&sortBy=submittedDate&sortOrder=descending&max_results=40`);
  if (!xml.includes('<feed')) throw new Error('invalid_feed');
  const items = parseArxivFeed(xml);
  const file = path.join(root, 'data/online-papers.json');
  const old = await readJson(file, { items: [] });
  await writeJson(file, { fetchedAt: new Date().toISOString(), items: uniqueItems(mergeDiscovered(old.items, items)) });
  sourceSuccess++;
} catch (error) { warnings.push({ source: 'arxiv', message: error.message }); }

try {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const payload = JSON.parse(await fetchText(`https://mmaihot.com/api/research/daily/${day}`));
  if (!Array.isArray(payload.entries)) throw new Error('invalid_hub_payload');
  const entries = payload.entries.filter(item => classify(`${item.title} ${item.titleZh} ${item.line}`).length);
  const file = path.join(root, 'data/online-hub.json');
  const old = await readJson(file, { entries: [] });
  await writeJson(file, { fetchedAt: new Date().toISOString(), date: payload.date || day, entries: uniqueItems([...old.entries, ...entries]) });
  sourceSuccess++;
} catch (error) { warnings.push({ source: 'hub', message: error.message }); }

progress('import');
await import(`./import-data.mjs?stage=discover-${Date.now()}`);
progress('metrics');
const enriched = await enrichProjects();
warnings.push(...enriched.warnings);
progress('import');
await import(`./import-data.mjs?stage=final-${Date.now()}`);
const after = await readJson(path.join(root, 'data/content.json'), { items: [] });
const ids = new Set(before.items.map(item => item.id));
const result = { added: after.items.filter(item => !ids.has(item.id)).length, updated: enriched.updated, sourcesSucceeded: sourceSuccess, warnings };
if (sourceSuccess === 0 && enriched.updated === 0) throw new Error('all_sources_unavailable');
console.log(JSON.stringify({ result }));
