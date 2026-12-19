import { readFile, writeFile } from 'node:fs/promises';

const template = new URL('../index.html', import.meta.url);
const output = new URL('../.local/public-site/', import.meta.url);
const escape = value => String(value ?? '').replace(/[&<>"']/gu,
  char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export async function writePublicSnapshot(snapshot) {
  const source = await readFile(template, 'utf8');
  const recent = snapshot.items.filter(item => item.kind === 'paper')
    .sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5);
  const firstView = `<main class="startup-content startup-research">
    <h1>全球多语言智能研究</h1>
    <h2>近期论文</h2>
    <ul>${recent.map(item => `<li><article class="item-card">
      <h3 class="item-title"><a href="#papers?q=${escape(encodeURIComponent(item.titleEn || item.title))}">${escape(item.titleZh || item.title)}</a></h3>
      <p class="item-summary">${escape(item.summaryZh || item.summary || item.summaryEn)}</p>
    </article></li>`).join('')}</ul>
  </main>`;
  const embedded = JSON.stringify(snapshot).replaceAll('<', '\\u003c');
  const page = source.replace('<html ', '<html data-public-site="true" ')
    .replace('class="startup-preview" aria-busy="true"', 'class="startup-preview"')
    .replace('<header class="header startup-header">', '<header class="header startup-header"><a class="startup-blog-link" href="./blog/?v=ui3">技术博客</a>')
    .replace('<!-- public-first-view -->', () => firstView)
    .replace('</body>', () => `<script type="application/json" id="public-snapshot">${embedded}</script>\n  </body>`);
  await Promise.all([
    writeFile(new URL('index.html', output), page),
    writeFile(new URL('data/content.json', output), JSON.stringify(snapshot, null, 2) + '\n'),
  ]);
}
