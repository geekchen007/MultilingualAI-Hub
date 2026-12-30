import { writeCommunityData } from './community-data.mjs';
import { categories } from '../core.mjs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { safeUrl } from '../core.mjs';
import { writePublicSnapshot } from './public-snapshot.mjs';
import { exportPublicBlog } from './public-blog.mjs';
import { readProductBriefs } from './product-briefs.mjs';
import { readPublishedArchive } from './public-pins.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, '.local/public-site');
const content = JSON.parse(await readFile(path.join(root, 'data/content.json'), 'utf8'));
const fields = [
  'id', 'kind', 'title', 'titleZh', 'titleEn', 'summary', 'summaryZh', 'summaryEn', 'abstractExcerptEn', 'excerptOnly',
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
  'home-overview.mjs', 'omni-system.mjs', 'paper-summary.mjs', 'reading.css',
  'mobile.css', 'mobile.mjs', 'blog-index.mjs', 'public-blog-client.mjs',
  'community.html', 'community.css', 'community.mjs', 'site-palette.css', 'subpage.css', 'subpage-header.mjs', 'subpage-theme.js', 'paper-trends.mjs', 'styles.css', 'observatory.css', 'atmosphere.css', 'app.mjs', 'core.mjs',
  'i18n.mjs', 'icons.mjs', 'technical-maps.mjs', 'research.mjs', 'data/leaderboards.json', 'docs/technical-maps/edit.excalidraw', ...categories.map(({ id }) => `docs/technical-maps/${id}-timeline.excalidraw`), 'live-client.mjs', 'favicon.svg',
  'vendor/marked.mjs', 'data/SOURCE-LICENSE.txt', 'data/SOURCE-NOTICE.md',
];
await Promise.all(['data', 'vendor', 'docs/technical-maps'].map(folder => mkdir(path.join(output, folder), { recursive: true })));
const blogPosts = await exportPublicBlog();
const productBriefs = await readProductBriefs();
const snapshot = process.env.PUBLIC_EDITORIAL_ONLY === 'true' ? { ...await readPublishedArchive(), blogPosts } : {
  source: 'Multilingual Frontier Insights', generatedAt: content.generatedAt,
  items: [...items, ...productBriefs], blogPosts,
};
await Promise.all([
  ...assets.map(file => copyFile(path.join(root, file), path.join(output, file))),
  writePublicSnapshot(snapshot),
  writeCommunityData(path.join(output, 'data/community.json'), root),
  writeFile(path.join(output, '.nojekyll'), ''),
]);
console.log(`Public preview: ${output} (${items.length} entries)`);
