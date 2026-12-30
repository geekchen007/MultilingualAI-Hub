import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Marked, Renderer } from '../vendor/marked.mjs';
import { blogSortLabels, sortBlogPosts } from '../blog-index.mjs';
import { safeUrl } from '../core.mjs';
import { subpageHeader } from '../subpage-header.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('.local/public-site/blog/', root);
const digestDirectory = new URL('data/builder-digests/', root);
const editions = {
  'field-notes-01': '模型选型要同时看语言覆盖、流式延迟和实际语音质量。本文把模型路线、数据集、评测指标与历史榜单放在同一框架中比较。',
  'field-notes-03': '把译文放回图片时，译得准、字形正确和版面协调是三个不同的目标。本文沿文字编码、位置控制、训练数据和后训练四条路线展开。',
  'field-notes-05': '本文对照几组公开消融实验，讨论数据筛选、翻译偏好优化和语言族适配。各论文的分数依赖各自的测试集和评分协议。',
  'field-notes-06': '从平行语料清洗到后训练，数据配比应随训练阶段调整。本文整理公开数据、模型配方和不同阶段的工程取舍。',
  'field-notes-07': '通用多语言模型与翻译专用模型的训练目标不同。本文对照 Qwen 与 Seed，讨论词表、语料、容量分配和逐语言评测。',
};
const shelves = [
  { id: 'translation', title: '文本翻译与多语言模型', posts: ['field-notes-05', 'field-notes-06', 'field-notes-07'] },
  { id: 'speech', title: '语音智能', posts: ['field-notes-01'] },
  { id: 'vision', title: '图像文字与翻译', posts: ['field-notes-03'] },
];
const escape = input => String(input ?? '').replace(/[&<>"']/gu,
  character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

function prepareBody(markdown) {
  return markdown.replace(/\r\n/gu, '\n')
    .replace(/^# .*\n/gu, '')
    .replace(/^## (?:目录|附：配套文件)\n[\s\S]*?(?=^## |$(?![\s\S]))/gmu, '')
    .replace(/^>.*姊妹篇.*\n/gmu, '')
    .replace(/^.*见配套文件.*\n/gmu, '')
    .replace(/\s*本地原文：[^`\n]*`[^`\n]+`[。；]?/gu, '')
    .replace(/（本目录 `ref-[^\n]+?原文）/gu, '')
    .replace(/基于 `ref-[^`]+` /gu, '基于公开的 ')
    .replace(/\*\*本地论文（`ref-[^`]+`）\*\*/gu, '**公开论文**')
    .replace(/- `ref-[^`]*?\/([^`]+?)`[^\n]*?(\d{4}\.\d{4,5}(?:v\d+)?)[^\n]*/gu,
      (_, name, id) => `- [${name.replace(/\.pdf$/u, '').split('_')[0]}](https://arxiv.org/abs/${id})`)
    .replace(/^[^\n]*WebSearch[^\n]*$/gmu, '> 数据来源：arXiv、Hugging Face、GitHub 与 ISCA 的公开资料。')
    .replace(/^> 榜单为.*$/gmu, '> 榜单为 2026 年 7 月 11 日的历史快照。')
    .replace('## 5. 开源项目与实时榜单', '## 5. 开源项目与历史榜单')
    .replace(/^---\s*$(?=\n+## )/gmu, '')
    .trim();
}

function renderArticleBody(body) {
  const sections = [];
  const renderer = {
    heading({ tokens, depth }) {
      const level = Math.max(2, depth);
      const title = this.parser.parseInline(tokens);
      if (level !== 2) return `<h${level}>${title}</h${level}>`;
      const id = `section-${sections.length + 1}`;
      sections.push({ id, title });
      return `<h2 id="${id}">${title}</h2>`;
    },
    html({ text }) {
      return /^<br\s*\/?>$/iu.test(text.trim()) ? '<br>' : escape(text);
    },
    link({ href, tokens }) {
      const url = safeUrl(href);
      const label = this.parser.parseInline(tokens);
      return url ? `<a href="${escape(url)}" rel="noreferrer">${label}</a>` : label;
    },
    image({ text }) { return escape(text); },
    table(token) {
      const table = Renderer.prototype.table.call(this, token);
      return `<div class="article-table" tabindex="0" role="region" aria-label="文章表格">${table}</div>`;
    },
  };
  const html = new Marked({ renderer, gfm: true }).parse(body);
  return { html, sections };
}

function renderShelf({ id, title, posts }, entries, level = 2) {
  const postsInShelf = posts.map(postId => entries.get(postId));
  const rows = sortBlogPosts(postsInShelf, { sort: 'newest' }).map(post => {
    const published = post.publishedAt ? escape(post.publishedAt.slice(0, 10)) : '';
    return `<li data-post-id="${escape(post.id)}" data-title-zh="${escape(post.titleZh)}" data-published-at="${published}"><article class="blog-index-card">
      <h${level + 1}><a href="./${escape(post.id)}.html?v=shared1">${escape(post.titleZh)} <span aria-hidden="true">↗</span></a></h${level + 1}>
      <p class="blog-index-description">${escape(post.summaryZh)}</p>
      <ul class="blog-row-meta" aria-label="文章信息">
        ${post.topics.map(topic => `<li>${escape(topic)}</li>`).join('')}
        ${published ? `<li class="blog-date">${published}</li>` : ''}
        <li class="blog-duration">约 ${Math.ceil(post.wordCount / 400)} 分钟</li>
      </ul>
    </article></li>`;
  }).join('\n');
  return `<section class="blog-shelf blog-shelf-${id}" id="${id}" aria-labelledby="${id}-heading">
    <div class="blog-shelf-heading">
      <h${level} id="${id}-heading">${title}</h${level}><span>${posts.length} 篇</span>
    </div>
    <ul class="blog-index-list">${rows}</ul>
  </section>`;
}

async function readDigestPosts() {
  const entries = await readdir(digestDirectory, { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  return Promise.all(entries.filter(entry => entry.isFile() && /^\d{4}-\d{2}-\d{2}\.md$/u.test(entry.name)).map(async ({ name }) => {
    const publishedAt = name.slice(0, -3);
    const markdown = (await readFile(new URL(name, digestDirectory), 'utf8')).trim();
    const titleZh = markdown.match(/^# (AI Builder 日报[^\r\n]*)/u)?.[1];
    const body = titleZh ? markdown.slice(titleZh.length + 2).trim() : '';
    if (!body) throw new Error(`Invalid AI Builder digest: ${name}`);
    const summaryZh = body.match(/^\*\*(.+?)\*\*[ \t]*$/mu)?.[1] || 'AI 从业者动态与播客摘要';
    return {
      id: `builder-daily-${publishedAt}`, publishedAt, body, titleZh,
      titleEn: `AI Builder Daily · ${publishedAt}`, summaryZh, summaryEn: 'AI builder updates and podcast highlights',
      categoryZh: 'AI Builder 日报', categoryEn: 'AI Builder Daily', topics: [],
    };
  }));
}

export async function exportPublicBlog() {
  const input = JSON.parse(await readFile(new URL('data/blog-posts.json', root), 'utf8'));
  const posts = input.posts.filter(post => Object.hasOwn(editions, post.id));
  if (posts.length !== Object.keys(editions).length) throw new Error('Public blog editions are incomplete.');
  const digests = await readDigestPosts();
  const dailyShelf = { id: 'builder-daily', title: 'AI Builder 日报', posts: digests.map(post => post.id) };
  await mkdir(output, { recursive: true });
  await copyFile(new URL('public-blog.css', root), new URL('article.css', output));
  const published = await Promise.all([...posts, ...digests].map(async post => {
    const body = Object.hasOwn(editions, post.id) ? prepareBody(post.body) : post.body;
    const wordCount = [...body.replace(/\s/gu, '')].length;
    const { html, sections } = renderArticleBody(body);
    const page = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(post.summaryZh)}">
  <title>${escape(post.titleZh)} · 多语言前沿洞察</title>
  <link rel="icon" href="../favicon.svg?v=owl1" type="image/svg+xml" sizes="any">
  <script src="../subpage-theme.js?v=shared1"></script>
  <link rel="stylesheet" href="../styles.css">
  <link rel="stylesheet" href="../observatory.css?v=atlas-theme1">
  <link rel="stylesheet" href="../site-palette.css?v=ui4">
  <link rel="stylesheet" href="../atmosphere.css?v=omni-system1">
  <link rel="stylesheet" href="../subpage.css?v=shared1">
  <link rel="stylesheet" href="./article.css?v=shared1">
  <link rel="stylesheet" href="../reading.css">
<link rel="stylesheet" href="../mobile.css?v=1">
<script type="module" src="../mobile.mjs?v=1"></script>
</head>
<body>
  <a class="skip" href="#article-body">跳至正文</a>
  ${subpageHeader({ base: '../', active: 'blog' })}
  <main class="article-frame">
    <header class="article-hero" id="top">
      <p class="article-meta"><span>${escape(post.categoryZh)}</span><span>中文 · 约 ${Math.ceil(wordCount / 400)} 分钟</span></p>
      <h1>${escape(post.titleZh)}</h1>
      <p class="article-alternate" lang="en">${escape(post.titleEn)}</p>
      ${editions[post.id] ? `<p class="article-lead">${escape(editions[post.id])}</p>` : ''}
      ${post.topics.length ? `<ul class="article-topics">${post.topics.map(topic => `<li>${escape(topic)}</li>`).join('')}</ul>` : ''}
    </header>
    <nav class="article-toc" aria-label="文章目录">
      <p>文章目录</p>
      <ol>${sections.map(({ id, title }) => `<li><a href="#${id}">${title.replace(/<[^>]+>/gu, '')}</a></li>`).join('')}</ol>
    </nav>
    <article class="article-body" id="article-body">${html}</article>
    <footer class="article-footer"><a href="./?v=shared1">← 返回技术博客</a><a href="#top">回到开头 ↑</a></footer>
  </main>
</body>
</html>
`;
    const filename = `${post.id}.html`;
    await writeFile(fileURLToPath(new URL(filename, output)), page);
    const { id, titleZh, titleEn, summaryZh, summaryEn, categoryZh, categoryEn, topics, publishedAt } = post;
    return { id, titleZh, titleEn, summaryZh, summaryEn, categoryZh, categoryEn, topics, publishedAt, wordCount,
      languageLabel: '中文原文 · Chinese original', page: `./blog/${filename}?v=shared1` };
  }));
  const publishedById = new Map(published.map(post => [post.id, post]));
  const index = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="多语言语音、机器翻译与多模态智能的技术综述与专题文章。">
  <title>技术博客 · 多语言前沿洞察</title>
  <link rel="icon" href="../favicon.svg?v=owl1" type="image/svg+xml" sizes="any">
  <script src="../subpage-theme.js?v=shared1"></script>
  <link rel="stylesheet" href="../styles.css">
  <link rel="stylesheet" href="../observatory.css?v=atlas-theme1">
  <link rel="stylesheet" href="../site-palette.css?v=ui4">
  <link rel="stylesheet" href="../atmosphere.css?v=omni-system1">
  <link rel="stylesheet" href="../subpage.css?v=shared1">
  <link rel="stylesheet" href="./article.css?v=blog-columns1">
  <link rel="stylesheet" href="../reading.css">
  <script type="module" src="../public-blog-client.mjs?v=shared1"></script>
<link rel="stylesheet" href="../mobile.css?v=1">
<script type="module" src="../mobile.mjs?v=1"></script>
</head>
<body>
  ${subpageHeader({ base: '../', active: 'blog' })}
  <main class="blog-index">
    <header class="blog-index-head">
      <div>
        <h1>技术博客</h1>
        <p>多语言智能的技术综述与专题研究</p>
      </div>
      <nav class="blog-index-topics" aria-label="浏览栏目">
        <a href="#builder-daily">AI Builder 日报</a>
        <a href="#other-articles">其他技术文章</a>
      </nav>
    </header>
    <div class="blog-index-toolbar">
      <span>共 ${published.length} 篇文章</span>
      <label for="blog-sort">排序</label>
      <select id="blog-sort">
        ${Object.entries(blogSortLabels.zh).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}
      </select>
    </div>
    <div class="blog-index-layout">
      ${renderShelf(dailyShelf, publishedById)}
      <section class="blog-other-articles" id="other-articles" aria-labelledby="other-articles-heading">
        <div class="blog-shelf-heading">
          <h2 id="other-articles-heading">其他技术文章</h2><span>${posts.length} 篇</span>
        </div>
        ${shelves.map(shelf => renderShelf(shelf, publishedById, 3)).join('\n')}
      </section>
    </div>
  </main>
</body>
</html>
`;
  await writeFile(new URL('index.html', output), index);
  return published;
}
