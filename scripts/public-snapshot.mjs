import { readFile, writeFile } from 'node:fs/promises';
import { categories } from '../core.mjs';
import { icon } from '../icons.mjs';
import { t, direction } from '../i18n.mjs';
import { globalAtlas, productBriefSection } from '../home-overview.mjs';
import { readPublicPins } from './public-pins.mjs';
import { applyEditorial, readEditorial } from './public-editorial.mjs';

const template = new URL('../index.html', import.meta.url);
const output = new URL('../.local/public-site/', import.meta.url);
const escape = value => String(value ?? '').replace(/[&<>"']/gu,
  char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function safeAdminUrl(value) {
  if (!value) return undefined;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.href !== `${url.origin}/`) throw new Error('PUBLIC_ADMIN_URL must be an HTTPS origin');
  return url.href;
}

export async function writePublicSnapshot(snapshot) {
  snapshot = { ...snapshot, items: applyEditorial(snapshot.items, await readEditorial()) };
  const itemIds = new Set(snapshot.items.map(item => item.id));
  const adminUrl = safeAdminUrl(process.env.PUBLIC_ADMIN_URL);
  snapshot = { ...snapshot, adminUrl, pinned: (await readPublicPins()).filter(id => itemIds.has(id)) };
  const source = await readFile(template, 'utf8');
  const nav = ['overview', 'news', 'insights', 'ranking', 'papers', 'projects', 'blog', 'saved'].map(view =>
    `<a href="${view === 'blog' ? './blog/?v=shared1' : `#${view}`}"${view === 'overview' ? ' class="active" aria-current="page"' : ''}>${t('zh', view === 'saved' ? 'authorRecommendations' : view)}</a>`).join('');
  const directions = categories.map(({ id, color }) => `<a class="category-button" href="#overview?direction=${id}">
    <span class="category-icon" style="--category-color:${color}">${icon(id)}</span>
    <span>${escape(direction('zh', id))}</span>
    <span class="nav-count">${snapshot.items.filter(item => item.categories.includes(id)).length}</span>
  </a>`).join('');
  const firstView = `<div class="layout startup-layout">
    <aside class="sidebar">
      <div class="sidebar-label">${t('zh', 'research')}<span>RESEARCH</span></div>
      <nav aria-label="${t('zh', 'research')}">
        <a class="category-button active" href="#overview">${icon('grid')}<span>${t('zh', 'allDirections')}</span><span class="nav-count">${snapshot.items.length}</span></a>
        ${directions}
      </nav>
    </aside>
    <main>
      <div class="page-heading"><div><div class="eyebrow">MULTILINGUAL FRONTIER INSIGHTS · GLOBAL SIGNALS</div>
        <h1>${t('zh', 'headline')}</h1><p>${t('zh', 'subhead')}</p>
      </div></div>
      ${globalAtlas(snapshot.items, 'zh', '#papers')}
      ${productBriefSection(snapshot.items, 'zh')}
    </main>
  </div>`;
  const embedded = JSON.stringify(snapshot).replaceAll('<', '\\u003c');
  const page = source.replace('<html ', '<html data-public-site="true" ')
    .replace('class="startup-preview" aria-busy="true"', 'class="startup-preview"')
    .replace('</header>', `<nav class="top-nav" aria-label="${t('zh', 'research')}">${nav}</nav></header>`)
    .replace('<!-- public-first-view -->', () => firstView)
    .replace('</body>', () => `<script type="application/json" id="public-snapshot">${embedded}</script>\n  </body>`);
  await Promise.all([
    writeFile(new URL('index.html', output), page),
    writeFile(new URL('data/content.json', output), JSON.stringify(snapshot, null, 2) + '\n'),
  ]);
}
