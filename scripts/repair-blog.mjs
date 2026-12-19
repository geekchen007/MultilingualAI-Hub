import { readFile, writeFile } from 'node:fs/promises';

let app = await readFile('app.mjs', 'utf8');
const start = app.indexOf('function renderMarkdown(markdown) {');
const end = app.indexOf('\nfunction renderBlog()', start);
app = app.slice(0, start) + `function renderMarkdown(markdown) {
  const template = document.createElement('template');
  template.innerHTML = marked.parse(markdown.replace(/^# .+\\n/u, ''), { gfm: true, breaks: false });
  const allowed = new Set(['P', 'BR', 'HR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'STRONG', 'EM', 'DEL', 'A', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD']);
  for (const element of [...template.content.querySelectorAll('*')]) {
    if (!allowed.has(element.tagName)) { element.replaceWith(document.createTextNode(element.textContent)); continue; }
    const url = element.tagName === 'A' ? safeUrl(element.getAttribute('href')) : null;
    for (const attribute of [...element.attributes]) element.removeAttribute(attribute.name);
    if (url) { element.setAttribute('href', url); element.setAttribute('target', '_blank'); element.setAttribute('rel', 'noopener noreferrer'); }
  }
  return template.innerHTML;
}
` + app.slice(end);
app = app.replace("function dialog(html) { $('#dialog-content').innerHTML = html;", "function dialog(html) { $('#detail-dialog').classList.remove('blog-reader'); $('#dialog-content').innerHTML = html;");
const before = "<footer class=\"blog-article-source\"";
// Apply the reader class after the article dialog is populated.
const showStart = app.indexOf('function showBlog(id)');
const showEnd = app.indexOf('\nfunction render()', showStart);
let show = app.slice(showStart, showEnd);
show = show.replace(/\n\}\s*$/u, "\n  $('#detail-dialog').classList.add('blog-reader');\n  $('#detail-dialog').scrollTop = 0;\n}\n");
app = app.slice(0, showStart) + show + app.slice(showEnd);
await writeFile('app.mjs', app);
let server = await readFile('server.mjs', 'utf8');
server = server.replace("'data/blog-posts.json',", "'data/blog-posts.json', 'vendor/marked.mjs',");
await writeFile('server.mjs', server);
for (const file of ['core.mjs', 'technical-maps.mjs']) {
  let text = await readFile(file, 'utf8');
  text = text.replaceAll('多语言语音翻译技术地图', 'live translate 技术地图').replaceAll('Speech translation technology map', 'live translate technology map').replace("name: '多语言语音翻译'", "name: 'live translate'");
  await writeFile(file, text);
}
const archive = JSON.parse(await readFile('data/blog-posts.json', 'utf8'));
archive.posts = archive.posts.filter(post => !['field-notes-02', 'field-notes-04'].includes(post.id));
for (const post of archive.posts) {
  post.body = post.body.replace(/\n## 目录\n[\s\S]*?(?=\n## (?!目录))/u, '\n');
  post.body = post.body.replace(/\n## 附：配套文件\n[\s\S]*?(?=\n## |$)/u, '\n');
  post.wordCount = [...post.body.replace(/\s/gu, '')].length;
}
await writeFile('data/blog-posts.json', JSON.stringify(archive, null, 2) + '\n');
let importer = await readFile('scripts/import-blog.mjs', 'utf8');
importer = importer.replace('if (!file) continue;', "if (!file || [1, 3].includes(index)) continue;");
await writeFile('scripts/import-blog.mjs', importer);
