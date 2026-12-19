import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeJson } from '../storage.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundleFile = path.join(root, 'data/overseas-products.json');
const contentFile = path.join(root, 'data/content.json');
const [bundle, content] = await Promise.all([
  readFile(bundleFile, 'utf8').then(JSON.parse),
  readFile(contentFile, 'utf8').then(JSON.parse)
]);

if (!Array.isArray(bundle.items) || !bundle.items.length) {
  throw new Error('overseas-products.json must contain at least one product.');
}

const timestamp = new Date().toISOString();
const researchSourceId = createHash('sha256').update(`${bundle.source}:${bundle.archivedOn}`).digest('hex').slice(0, 16);
const incomingIds = new Set(bundle.items.map(item => item.id));
if (incomingIds.size !== bundle.items.length) {
  throw new Error('overseas-products.json contains duplicate IDs.');
}

let added = 0;
let updated = 0;
const merged = new Map(content.items.map(item => [item.id, item]));
for (const product of bundle.items) {
  if (!product.id?.startsWith('overseas:') || product.kind !== 'news') {
    throw new Error(`Invalid overseas product: ${product.id || 'missing id'}`);
  }
  if (!/^https:\/\//u.test(product.url || '')) {
    throw new Error(`Public HTTPS source is required: ${product.id}`);
  }
  const existing = merged.get(product.id);
  if (existing) updated++;
  else added++;
  merged.set(product.id, {
    ...existing,
    ...product,
    date: bundle.archivedOn,
    dateType: 'research-update',
    archivedOn: bundle.archivedOn,
    addedAt: existing?.addedAt || timestamp,
    updatedAt: timestamp,
    source: bundle.source,
    sourceFile: 'local-research/overseas-products.json',
    collection: 'local',
    authors: product.authors || [],
    metadataStatus: 'verified',
    metadataUrl: product.url,
    localSourceRefs: [{ id: researchSourceId, type: 'chatgpt-research' }],
    occurrenceCount: product.occurrenceCount || 1
  });
}

const imported = bundle.items.map(product => merged.get(product.id));
const remaining = content.items.filter(item => !incomingIds.has(item.id));
content.items = [...imported, ...remaining];
content.generatedAt = timestamp;
await writeJson(contentFile, content);
console.log(JSON.stringify({ added, updated, overseasProducts: imported.length, totalItems: content.items.length }));
