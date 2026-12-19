import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { safeUrl } from '../core.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, '.local/public-site');
const content = JSON.parse(await readFile(path.join(root, 'data/content.json'), 'utf8'));
const fields = [
  'id', 'kind', 'title', 'titleZh', 'titleEn', 'summary', 'summaryZh', 'summaryEn',
  'categories', 'authors', 'date', 'dateType', 'archivedOn', 'addedAt', 'collection',
  'venue', 'repository', 'license', 'metadataStatus',
];
const links = ['url', 'paperUrl', 'codeUrl', 'metadataUrl'];
const items = content.items
  .filter(item => ['hub', 'online'].includes(item.collection) && safeUrl(item.url))
  .map(item => {
    const entry = Object.fromEntries(fields.map(key => [key, item[key]]));
    for (const key of links) {
      const url = safeUrl(item[key]);
      if (url) entry[key] = url;
    }
    if (item.github) {
      const metrics = ['stars', 'forks', 'openIssues', 'observedAt', 'pushedAt', 'license', 'ownerName', 'archived'];
      entry.github = Object.fromEntries(metrics.map(key => [key, item.github[key]]));
    }
    return entry;
  });

const assets = [
  'styles.css', 'observatory.css', 'atmosphere.css', 'app.mjs', 'core.mjs',
  'i18n.mjs', 'icons.mjs', 'technical-maps.mjs', 'live-client.mjs', 'favicon.svg',
  'vendor/marked.mjs', 'data/SOURCE-LICENSE.txt', 'data/SOURCE-NOTICE.md',
];
await Promise.all(['data', 'vendor'].map(folder => mkdir(path.join(output, folder), { recursive: true })));
const page = await readFile(path.join(root, 'index.html'), 'utf8');
const snapshot = { source: 'Multilingual Intelligence Foresight System', generatedAt: content.generatedAt, items };
await Promise.all([
  ...assets.map(file => copyFile(path.join(root, file), path.join(output, file))),
  writeFile(path.join(output, 'index.html'), page.replace('<html ', '<html data-public-site="true" '), 'utf8'),
  writeFile(path.join(output, 'data/content.json'), JSON.stringify(snapshot, null, 2) + '\n', 'utf8'),
  writeFile(path.join(output, '.nojekyll'), ''),
]);
console.log(`Public preview: ${output} (${items.length} entries)`);
