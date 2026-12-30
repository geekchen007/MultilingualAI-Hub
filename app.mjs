import { globalAtlas, productBriefSection } from './home-overview.mjs?v=frontier1';
import { blogCategories, blogSortLabels, filterBlogPosts, normalizeBlogSort } from './blog-index.mjs';
import { renderOmniSystem } from './omni-system.mjs';
import { paperSummary } from './paper-summary.mjs';
import { paperTrend, paperTerms, isPaperDate, matchesPaperTrend } from './paper-trends.mjs';
import { categories, collectionTime, hotScore, rankHotItems, selectItems, safeUrl, toBibtex } from './core.mjs?v=site-collection1';
import { t, direction } from './i18n.mjs?v=today-collection1';
import { icon } from './icons.mjs';
import { research, references, benchmarks, feeds, modelIndex, complementary } from './research.mjs';
import { technicalMaps } from './technical-maps.mjs';
import { subscribeToContentRevisions } from './live-client.mjs';
import { marked } from './vendor/marked.mjs';

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/gu, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
let locale = 'zh';
try { locale = localStorage.getItem('lingua-locale') === 'en' ? 'en' : 'zh'; } catch { /* Default language remains available without browser storage. */ }
let theme = 'light';
try { theme = localStorage.getItem('lingua-theme') === 'dark' ? 'dark' : 'light'; } catch { /* Light is the default without browser storage. */ }
document.documentElement.dataset.theme = theme;
const T = (key, values) => t(locale, key, values);
const D = id => direction(locale, id);
const external = (url, label, className = '') => safeUrl(url) ? `<a class="${className}" href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${label}</a>` : '';
const date = value => {
  if (!value) return T('notProvided');
  const localValue = value.length === 4
    ? `${value}-01-01T00:00:00`
    : /^\d{4}-\d{2}-\d{2}$/u.test(value) ? `${value}T00:00:00` : value;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'zh-CN', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(localValue));
};
const collectedDate = item => {
  const time = collectionTime(item, publicSite);
  return Number.isFinite(time) ? date(new Date(time).toISOString()) : '';
};
const title = item => locale === 'zh' ? item.titleZh || item.title : item.titleEn || item.title;
const summary = item => item.editorialSummary ?? (locale === 'zh' ? item.insight?.summaryZh || item.summaryZh || item.summary : item.insight?.summaryEn || item.summaryEn || item.github?.descriptionEn || T('synopsisPending'));
function renderPaperSummary(item, synopsis = paperSummary(item, locale)) {
  if (!synopsis) {
    return `<p class="item-summary">${T('synopsisPending')} ${external(item.url, T('original'))}</p>`;
  }
  const label = synopsis.excerpt ? T('abstractExcerpt')
    : synopsis.lang === 'zh-CN' && locale === 'en' ? T('paperSummaryZh')
    : synopsis.lang === 'en' && locale === 'zh' ? T('paperSummaryEn')
    : T('paperSummary');
  return `<div class="paper-summary">
    <span class="paper-summary-label">${label}</span>
    <p class="item-summary" lang="${synopsis.lang}">${esc(synopsis.text)}</p>
  </div>`;
}
const publicSite = document.documentElement.dataset.publicSite === 'true';
const collectionLabel = () => T(publicSite ? 'siteCollected' : 'collectedRange');
const viewLabel = view => T(publicSite && view === 'saved' ? 'authorRecommendations' : view);
const blogHref = publicSite ? './blog/?v=shared1' : '#blog';
const extraViews = ['trends', 'keywords'];
const moreLinks = [
  ['github', 'GitHub', 'GitHub', 'code'],
  ['subscribe', '邮件订阅', 'Email subscription', 'news'],
  ['changes', '更新日志', 'Changelog', 'sync'],
  ['thanks', '致谢', 'Acknowledgements', 'star'],
  ['feedback', '反馈', 'Feedback', 'note'],
];
const searchKeywords = [
  { zh: '多语言', en: 'multilingual' },
  { zh: 'LLM', en: 'LLM' },
  { zh: 'ASR', en: 'ASR' },
  { zh: '翻译', en: 'translation' },
  { zh: '语音', en: 'speech' },
  { zh: '全双工', en: 'full-duplex' },
];
const views = ['overview', 'news', 'insights', 'ranking', 'papers', 'projects', 'blog', ...(publicSite ? ['saved'] : [])];
const kinds = { papers: 'paper', projects: 'project', news: 'news', insights: 'news' };
const sortOrders = ['newest', 'oldest', 'added', 'addedOldest', 'title', 'stars', 'updated'];
const collectionBounds = ['collectedFrom', 'collectedThrough'];
const defaultSort = (view, category) => publicSite && view === 'overview' && category === 'all'
  ? 'added' : view === 'projects' ? 'stars' : 'newest';
const state = { view: 'overview', category: 'all', query: '', from: '', through: '', term: '', collectedFrom: '', collectedThrough: '', collection: 'all', type: 'all', sort: 'newest', codeOnly: false, unreadOnly: false, page: 1 };
const pageSize = 20;
let content = { items: [] };
let blogPosts = [];
const blogState = { query: '', category: 'all', sort: 'newest', articleId: '' };
let contentRevision = '';
let library = { version: 0, saved: [], deleted: {}, read: [], notes: {}, settings: { autoSync: true, intervalMinutes: 60 } };
let sync = { state: 'idle' };
let writable = false;
let loading = true;
let selected = new Set();
let matches = [];
let visible = [];
let busy = false;
let polling = false;
let toastTimer;
let undoIds = [];
let syncCardSignature = '';
let openItemId = null;
let pendingRender = false;
let refreshQueued = false;
let liveStatus = 'connecting';

function readRoute() {
  const [view, query = ''] = location.hash.slice(1).split('?');
  const params = new URLSearchParams(query);
  mapView = Object.hasOwn(mapViews, params.get('map')) ? params.get('map') : 'history';
  blogState.articleId = view === 'blog' ? params.get('article') || '' : '';
  const availableViews = [...views, ...extraViews, ...(publicSite ? [] : ['saved', 'trash'])];
  state.view = availableViews.includes(view) ? view : 'overview';
  state.category = categories.some(item => item.id === params.get('direction')) ? params.get('direction') : 'all';
  if (mapView === 'system' && state.category !== 'omni') mapView = 'history';
  state.query = params.get('q') || '';
  state.from = isPaperDate(params.get('from')) ? params.get('from') : '';
  state.through = isPaperDate(params.get('through')) ? params.get('through') : '';
  for (const bound of collectionBounds) {
    const value = params.get(bound);
    state[bound] = isPaperDate(value) && new Date(value).toISOString().startsWith(value) ? value : '';
  }
  state.term = Object.hasOwn(paperTerms, params.get('term')) ? params.get('term') : '';
  const routeSource = params.get('source');
  state.collection = state.view === 'insights' ? 'product'
    : state.view === 'news' && routeSource === 'product' ? 'all'
    : ['local', 'hub', 'online', 'selected', 'product'].includes(routeSource) ? routeSource : 'all';
  state.sort = sortOrders.includes(params.get('sort'))
    ? params.get('sort') : defaultSort(state.view, state.category);
  state.type = ['paper', 'project', 'news'].includes(params.get('type')) ? params.get('type') : 'all';
  state.codeOnly = params.get('code') === '1'; state.unreadOnly = params.get('unread') === '1';
  state.page = Math.max(1, Number(params.get('page')) || 1);
}
function writeRoute() {
  if (state.view === 'blog') return;
  const params = new URLSearchParams();
  if (state.category !== 'all') params.set('direction', state.category);
  if (state.view === 'overview' && state.category !== 'all' && mapView !== 'history') params.set('map', mapView);
  if (state.query) params.set('q', state.query);
  for (const filter of ['from', 'through', 'term']) {
    if (state.view === 'papers' && state[filter]) params.set(filter, state[filter]);
  }
  for (const bound of collectionBounds) {
    if (state[bound]) params.set(bound, state[bound]);
  }
  if (state.collection !== 'all' && state.view !== 'insights') params.set('source', state.collection);
  if (state.sort !== defaultSort(state.view, state.category)) params.set('sort', state.sort);
  if (state.type !== 'all') params.set('type', state.type);
  if (state.codeOnly) params.set('code', '1');
  if (state.unreadOnly) params.set('unread', '1');
  if (state.page > 1) params.set('page', state.page);
  history.replaceState(null, '', `#${state.view}${params.size ? `?${params}` : ''}`);
}
function toast(message, undo = false) {
  $('#toast').innerHTML = `${esc(message)}${undo ? `<button data-undo>${T('undo')}</button>` : ''}`;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast')?.classList.remove('visible'), undo ? 9000 : 3500);
}
async function post(url, value) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value), signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('request_failed');
  return response.json();
}
async function mutate(action, ids, value) {
  if (!writable) { toast(T('apiUnavailable')); return; }
  if (busy) return;
  busy = true;
  try {
    library = await post('/api/actions', { action, ids, value });
    if (action === 'trash') undoIds = [...ids];
    selected.clear();
    if (action === 'note') toast(T('noteSaved'));
    else {
      render();
      toast(T(action === 'trash' ? 'trashedToast' : action === 'restore' ? 'restoredToast' : action === 'read' ? 'readToast' : value ? 'savedToast' : 'unsavedToast'), action === 'trash');
      if (openItemId && action !== 'trash') showDetail(openItemId);
    }
  } catch { toast(T('requestFailed')); }
  finally { busy = false; }
}

function activeItems() { return content.items.filter(item => !library.deleted[item.id]); }
function countDirection(id) { return activeItems().filter(item => id === 'all' || item.categories.includes(id)).length; }
function collectedToday(item, day = new Date().toDateString()) {
  return new Date(collectionTime(item, true)).toDateString() === day;
}

function todayCollectionLink() {
  if (!publicSite || state.view !== 'overview' || state.category !== 'all') return '';
  const today = new Date();
  const day = new Intl.DateTimeFormat('sv-SE').format(today);
  const count = activeItems().filter(item => collectedToday(item, today.toDateString())).length;
  const params = new URLSearchParams({ collectedFrom: day, collectedThrough: day });
  return `<a class="today-collection-link" id="today-collection" href="#overview?${params}">${esc(T('todayCollectionCount', { n: count }))}</a>`;
}

function publicUpdateSummary() {
  if (!publicSite || state.view !== 'overview' || state.category !== 'all' || !content.update?.added) return '';
  const { added, projectsRefreshed } = content.update;
  const time = new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-GB', {
    dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(content.generatedAt));
  return `<p class="rail-note" id="public-update">${esc(T('publicUpdate', { time, ...added, refreshed: projectsRefreshed }))}</p>`;
}
function tags(item) { return item.categories.map(id => `<span class="category-tag" style="--category-color:${categories.find(category => category.id === id)?.color || '#2563eb'}">${esc(D(id))}</span>`).join(''); }
const disabled = () => writable ? '' : 'disabled';
const savedIds = () => publicSite ? content.pinned || [] : library.saved;

function pinnedRecommendations() {
  const byId = new Map(activeItems().map(item => [item.id, item]));
  const items = (content.pinned || []).map(id => byId.get(id)).filter(Boolean);
  if (!items.length) return '';
  return `<section class="daily-signals" id="pinned-recommendations" aria-labelledby="pinned-title">
    <header class="daily-signals-head"><h2 id="pinned-title">${T('authorRecommendations')}</h2></header>
    <ol>${items.map(item => `<li><button type="button" data-detail="${esc(item.id)}">
      <span class="daily-copy"><strong>${esc(title(item))}</strong><small>${esc(kindLabel(item))}</small></span>
    </button></li>`).join('')}</ol>
  </section>`;
}

function dailySignals() {
  const items = rankHotItems(activeItems().filter(item => item.kind !== 'project')).slice(0, 5);
  if (!items.length) return '';
  const liveText = publicSite ? (locale === 'zh' ? '公开归档' : 'PUBLIC ARCHIVE') : liveStatus === 'live'
    ? (locale === 'zh' ? '实时归档同步' : 'LIVE ARCHIVE SYNC')
    : liveStatus === 'reconnecting'
      ? (locale === 'zh' ? '正在重连归档' : 'RECONNECTING')
      : (locale === 'zh' ? '正在连接归档' : 'CONNECTING');
  const rows = items.map((item, index) => `<li>
    <button type="button" data-detail="${esc(item.id)}">
      <span class="daily-rank">${String(index + 1).padStart(2, '0')}</span>
      <span class="daily-copy"><strong>${esc(title(item))}</strong><small>${esc(item.venue || T(item.collection || 'hub'))} · ${item.date ? date(item.date) : T('dateUnknown')}</small></span>
      <svg class="daily-spark" viewBox="0 0 64 24" aria-hidden="true"><path d="${index % 2 ? 'M1 17 C12 4 18 21 28 12 S47 3 63 9' : 'M1 14 C13 19 17 3 29 10 S45 18 63 4'}"/></svg>
    </button>
  </li>`).join('');
  return `<section class="daily-signals">
    <header class="daily-signals-head"><div><span class="eyebrow">DAILY SIGNALS</span><h2>${locale === 'zh' ? '今天值得关注的 5 条信号' : 'Five signals worth watching today'}</h2></div>
      <div class="daily-signals-tools"><span class="live-refresh ${liveStatus}" id="live-refresh"><i></i><span>${liveText}</span></span><a href="#ranking">${locale === 'zh' ? '完整热点榜' : 'Full hot list'} ↗</a></div></header>
    <ol>${rows}</ol>
  </section>`;
}

function rankingOverview() {
  const items = rankHotItems(activeItems());
  const top = items.slice(0, 3);
  const podium = top.map(item => `<button type="button" data-detail="${esc(item.id)}" class="ranking-lead rank-${item.rank}">
    <span class="ranking-lead-rank">#${item.rank}</span><span class="ranking-lead-copy"><strong>${esc(title(item))}</strong><small>${esc(kindLabel(item))} · ${item.score} ${locale === 'zh' ? '热度' : 'score'}</small></span><span class="ranking-lead-arrow">↗</span>
  </button>`).join('');
  return `<section class="ranking-overview">
    <div class="ranking-overview-copy"><span class="eyebrow">MULTILINGUAL FRONTIER INSIGHTS · HOT INDEX</span><h2>${locale === 'zh' ? '完整热点榜' : 'Full hot list'}</h2><p>${locale === 'zh' ? '综合新鲜度、方向交叉度、证据出现次数与代码关注度生成，不使用外部热度或人工刷榜。' : 'Ranked from freshness, cross-direction reach, evidence frequency, and code attention—without external popularity signals.'}</p>
      <div class="ranking-formula"><span>${locale === 'zh' ? '新鲜度' : 'FRESHNESS'}</span><span>${locale === 'zh' ? '方向交叉' : 'CROSS-DIRECTION'}</span><span>${locale === 'zh' ? '证据频次' : 'EVIDENCE'}</span><span>GitHub Stars</span></div></div>
    <div class="ranking-podium">${podium}</div>
  </section>`;
}

function kindLabel(item) {
  return locale === 'en' ? item.kind : ({ paper: '论文', project: '项目', news: '新闻' })[item.kind] || item.kind;
}

const mapViews = {
  history: ['技术演进', 'Evolution'],
  architecture: ['架构概览', 'Architecture'],
  system: ['系统方案', 'System design'],
  challenges: ['五大挑战', 'Five challenges'],
  scores: ['评测与榜单', 'Benchmarks']
};
let mapView = 'history';

function rankingTable(rows, metric, lang) {
  const labels = lang ? ['Model', 'Rank'] : ['模型', '名次'];
  return `<table class="review-board"><thead><tr><th>${labels[1]}</th><th>${labels[0]}</th><th>${esc(metric)}</th></tr></thead>
    <tbody>${rows.map(([model, value]) => `<tr><td>${rows.findIndex(row => row[1] === value) + 1}</td><th scope="row">${esc(model)}</th><td>${esc(value)}</td></tr>`).join('')}</tbody></table>`;
}

function paperRanking(board, lang) {
  const source = `https://arxiv.org/html/${board.id}v1#S${board.section}.T${board.table}`;
  const stamp = '20' + board.id.slice(0, 2) + '-' + board.id.slice(2, 4);
  return `<section class="rank-group"><div class="review-foot"><span>${lang ? 'Paper snapshot' : '论文快照'} · ${stamp}</span>
    ${external(source, (lang ? 'Source table ' : '查看原表 ') + board.table + ' ↗')}</div>
    <h3 class="review-title">${esc(board.name)}</h3><p class="review-copy">${esc(board.scope[lang])}</p>
    ${rankingTable(board.scores, board.metric, lang)}</section>`;
}

let snapshots = {};
function feedRanking(id, lang) {
  const snapshot = snapshots[id];
  if (!snapshot || !feeds[id]) return '';
  const [name, metric, url, zh, en, languages] = feeds[id];
  const when = new Date(snapshot.at).toISOString().slice(0, 16).replace('T', ' ');
  return `<section class="rank-group"><div class="review-foot"><span>${lang ? 'Last fetched' : '最近抓取'} · ${when} UTC</span>
    ${external(url, 'Hugging Face ↗')}</div>
    <h3 class="review-title">${esc(name)}</h3>
    <p class="review-copy">${esc(lang ? en : zh)}${languages ? '<br>' + languages : ''}</p>
    ${rankingTable(snapshot.rows, metric, lang)}</section>`;
}

function benchmarkSection(id, lang) {
  const links = benchmarks[id] || [];
  return `<div class="benchmark-head"><h3 class="review-title">${lang ? 'Leaderboards & evaluation suites' : '动态榜单与评测项目'}</h3>
    ${external(modelIndex, (lang ? 'Artificial Analysis · All models' : 'Artificial Analysis · 模型总榜') + ' ↗')}</div>
    <div class="benchmark-links">${links.map(item => external(item.url,
      `<strong>${esc(item.name)} ↗</strong><span>${esc(item.scope[lang])}</span>`)).join('')}</div>
    <p class="benchmark-hint">${lang ? 'Open each source for the latest results. Tables below use separate test protocols.' : '点击上方来源查看最新结果。下方各表的测试条件不同，请在同一张表内比较。'}</p>
    <div data-feed="${id}">${feedRanking(id, lang)}</div>
    ${[research[id].board, complementary[id]].filter(Boolean).map(board => paperRanking(board, lang)).join('')}`;
}

function challengeSection(issues, lang) {
  return `<p class="review-copy">${lang
    ? 'Five issues selected by the editors, in no particular order. Each note summarizes the cited study. The authors did not rank this list.'
    : '这五项由本站根据下列研究选编，序号仅方便查阅。每条附第一作者或团队及论文原文，文献作者未对这五项统一排名。'}</p>
    <ol class="review-issues">${issues.map(({ref, title, detail}, i) => {
      const paper = references[ref];
      return `<li><b>0${i+1}</b><strong>${esc(title[lang])}</strong><span>${esc(detail[lang])}
        ${external('https://arxiv.org/abs/' + ref, `<strong>${esc(paper.author)} · ${paper.date.slice(0,4)}</strong> ${esc(paper.title)} ↗`, 'paper-credit')}</span></li>`;
    }).join('')}</ol>`;
}

function editRoutes(map, lang) {
  const works = research.edit.lanes.flatMap(l => l.works);
  return `<div class="review-foot"><span>${lang ? 'Follow one route per row' : '每行是一条可独立采用的编辑路线'}</span>
    <a href="./docs/technical-maps/edit.excalidraw" download>${lang ? 'Download architecture' : '下载可编辑架构图'} ↓</a></div>
    <div class="edit-routes">${map.routes.map((ref, i) => `<div class="edit-route">${map.stages.map((stage, j) =>
      `<div><small>${esc(stage.label[lang])}</small><strong>${esc(stage.nodes[i][lang])}</strong>
      ${j === 2 ? external('https://arxiv.org/abs/' + ref, esc(works.find(w => w.id === ref).name) + ' ↗') : ''}</div>`
    ).join('')}</div>`).join('')}</div>`;
}

function frontierNotes(lang) {
  const notes = [
    ['2603.11593','Hui Zhang · WeChat AI / Fudan / SYSU','WeEdit 把字形条件和强化学习串起来，同时优化指令、文字清晰度和背景。','WeEdit combines glyph supervision with rewards for instruction following, text clarity and preservation.'],
    ['2605.08163','Liwei Cheng & Zirui Song · HIT / Alibaba','MultiTextEdit 在相同底图上更换语言。论文中 12 个系统的非英语均分均低于英语，检查文字细节比看整图相似度更有用。','MultiTextEdit varies language on matched images. All 12 systems scored lower outside English. Inspect scripts alongside image similarity.'],
    ['2610.23751','Houyuan Chen & Fanzhou Wang · SenseTime / HKUST','MTEdit 在训练数据构造时联合生成连续修改轨迹，减少逐轮生成带来的偏差。它研究多轮一致性，未证明所有文字都能准确生成。','MTEdit builds training trajectories jointly to reduce accumulated drift. It tests sequential editing, not every script.'],
    ['2612.18943','Shengming Yin · Qwen-Image','Qwen-Image-2.1 将多图编辑与透明图生成整合到同一框架。它是通用编辑方向的新工作，未参加前述 5 月的多语评测。','Qwen-Image-2.1 unifies multi-image editing and transparent output. This December release was outside the May multilingual comparison.'],
    ['2612.14437','Xingyuan Li · Zhejiang University','多张参考图连续改稿时，按需检索历史视觉信息来维持身份。迁移到多语言海报后，仍需逐语种复测。','Cross-turn retrieval helps preserve identity across references. Multilingual posters still require script-specific validation.']
  ];
  return `<details class="edit-frontier" open><summary>${lang ? '2026 research · Authors, teams and evidence' : '2026 前沿研究 · 作者、团队与证据'}</summary>
    <div>${notes.map(([id,who,zh,en])=>`<article>${external('https://arxiv.org/abs/'+id, references[id].date + ' · ' + esc(who) + ' ↗')}<p>${esc(lang ? en : zh)}</p></article>`).join('')}</div></details>`;
}


function reviewSection(id, lang) {
  const { takeaway, lanes, issues } = research[id];
  const years = [...new Set(lanes.flatMap(lane => lane.works.map(w => w.year)))].sort();
  const label = (zh, en) => lang ? en : zh;
  const panel = key => `data-panel="${key}" ${mapView === key ? '' : 'hidden'}`;
  const tabs = Object.entries(mapViews).filter(([key]) => key !== 'system' || id === 'omni').map(([key, names]) =>
    `<button data-map-view="${key}" aria-pressed="${mapView === key}">${names[lang]}</button>`).join('');
  const rows = lanes.map(lane => `<tr><th scope="row">${esc(lane.label[lang])}</th>${years.map(year => {
    const works = lane.works.filter(w => w.year === year);
    return `<td>${works.map(w => external('https://arxiv.org/abs/' + w.id,
      `<strong>${esc(w.name)} ↗</strong><span>${esc(w.path[lang])}</span><small>${esc(references[w.id].author)} · ${references[w.id].date.slice(0,7)}</small>`, 'milestone')).join('') || '·'}</td>`;
  }).join('')}</tr>`).join('');
  return `<div class="review-nav" role="group" aria-label="${label('地图视图','Map views')}">${tabs}</div>
    <div ${panel('history')}>
      <p class="review-copy">${esc(takeaway[lang])}</p>
      <div class="review-count">2022 – 2026　·　${lanes.flatMap(lane => lane.works).length} ${label('项代表工作','selected works')}　·　${lanes.length} ${label('条技术路线','research tracks')}</div>
      <div class="matrix-scroll" tabindex="0" role="region" aria-label="${label('代表工作时间轴','Research timeline')}">
        <table class="matrix" style="--years:${years.length}">
          <thead><tr><th scope="col">${label('技术路线','Paradigm')}</th>${years.map(y => `<th scope="col">${y}</th>`).join('')}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      ${id === 'edit' ? frontierNotes(lang) : ''}
      <div class="review-foot">${label('年份按预印本首次发布计算，点击工作名称查看原文。','Years mark first preprints. Select a work to read the paper.')}
      <a href="./docs/technical-maps/${id}-timeline.excalidraw" download>${label('下载可编辑图','Download diagram')} ↓</a></div>
    </div>
    <div ${panel('challenges')}>
      ${challengeSection(issues, lang)}
    </div>
    ${id === 'omni' ? `<div ${panel('system')}>${renderOmniSystem(lang)}</div>` : ''}
    <div ${panel('scores')}>
      ${benchmarkSection(id, lang)}
    </div>`;
}

function technicalMapSection(categoryId) {
  const map = technicalMaps[categoryId];
  const category = categories.find(item => item.id === categoryId);
  if (!map || !category) return '';
  const language = locale === 'en' ? 1 : 0;
  const stages = map.stages.map((stage, index) => `<article class="map-stage" style="--stage-index:${index}">
    <div class="map-stage-head"><span>${String(index + 1).padStart(2, '0')}</span><h3>${esc(stage.label[language])}</h3></div>
    <div class="map-nodes">${stage.nodes.map(node => `<div class="map-node"><i aria-hidden="true"></i><span>${esc(node[language])}</span></div>`).join('')}</div>
  </article>`).join('');
  const checks = map.checks.map(check => `<li>${esc(check[language])}</li>`).join('');
  return `<section class="technology-map" style="--map-color:${category.color}">
    <header class="technology-map-head">
      <div><span class="technology-map-kicker"><i aria-hidden="true"></i>TECHNOLOGY LANDSCAPE · ${esc(category.short)}</span>
        <h2>${locale === 'zh' ? '技术地图概览' : 'Technology landscape'} <span>${esc(D(category.id))}</span></h2>
        <p>${esc(map.summary[language])}</p></div>
      <div class="technology-map-count"><b>${countDirection(category.id)}</b><span>${locale === 'zh' ? '当前资料信号' : 'active signals'}</span></div>
    </header>
    ${reviewSection(categoryId, language)}
    <div data-panel="architecture" ${mapView === "architecture" ? "" : "hidden"}>
    ${map.routes ? editRoutes(map, language) : `<div class="technology-map-flow">${stages}</div>`}
    <div class="technology-map-notes">
      <div class="map-notes-head">${icon('book')}<span>${locale === 'zh' ? '选型与验证关注' : 'SELECTION & VALIDATION'}</span></div>
      <ol>${checks}</ol>
    </div>
    </div>
  </section>`;
}

function inlineMarkdown(value) {
  let html = esc(value);
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gu, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  html = html.replace(/`([^`]+)`/gu, '<code>$1</code>');
  html = html.replace(/\*\*([^*]+)\*\*/gu, '<strong>$1</strong>');
  return html.replace(/\*([^*]+)\*/gu, '<em>$1</em>');
}

function renderMarkdown(markdown) {
  const template = document.createElement('template');
  template.innerHTML = marked.parse(markdown.replace(/^# .+\n/u, ''), { gfm: true, breaks: false });
  const allowed = new Set(['P', 'BR', 'HR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'STRONG', 'EM', 'DEL', 'A', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD']);
  for (const element of [...template.content.querySelectorAll('*')]) {
    if (!allowed.has(element.tagName)) { element.replaceWith(document.createTextNode(element.textContent)); continue; }
    const url = element.tagName === 'A' ? safeUrl(element.getAttribute('href')) : null;
    const listStart = element.tagName === 'OL' ? element.getAttribute('start') : null;
    for (const attribute of [...element.attributes]) element.removeAttribute(attribute.name);
    if (listStart && /^-?\d+$/u.test(listStart)) element.setAttribute('start', listStart);
    if (url) {
      element.setAttribute('href', url);
      element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    } else if (element.tagName === 'A') {
      element.replaceWith(...element.childNodes);
    }
  }
  for (const table of template.content.querySelectorAll('table')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'blog-table-wrap';
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', locale === 'zh' ? '文章表格' : 'Article table');
    table.before(wrapper);
    wrapper.append(table);
  }
  const sections = [...template.content.querySelectorAll('h2')].map((heading, index) => {
    heading.id = `blog-section-${index + 1}`;
    heading.tabIndex = -1;
    return { id: heading.id, title: heading.textContent };
  });
  for (const rule of template.content.querySelectorAll('hr')) {
    if (rule.nextElementSibling?.matches('h2, h3')) rule.remove();
  }
  return { html: template.innerHTML, sections };
}

function renderBlog() {
  const article = blogPosts.find(post => post.id === blogState.articleId && post.body);
  if (article) return renderBlogArticle(article);
  const posts = filterBlogPosts(blogPosts, { ...blogState, locale });
  const categoriesInPosts = blogCategories(blogPosts, locale);
  const sortOptions = Object.entries(blogSortLabels[locale])
    .map(([value, label]) => `<option value="${value}" ${blogState.sort === value ? 'selected' : ''}>${label}</option>`)
    .join('');
  const blogDate = post => post.publishedAt ? `<span>${esc(date(post.publishedAt))}</span>` : '';
  const cards = posts.map(post => {
    const href = post.page || `#blog?article=${encodeURIComponent(post.id)}`;
    return `<article class="item-card blog-card"><div class="blog-card-top"><span>${esc(locale === 'zh' ? post.categoryZh : post.categoryEn)}</span><span>${esc(post.languageLabel)}</span></div><h3 class="item-title"><a href="${esc(href)}">${esc(locale === 'zh' ? post.titleZh : post.titleEn)}</a></h3><p>${esc(locale === 'zh' ? post.summaryZh : post.summaryEn)}</p><div class="blog-topics">${post.topics.map(topic => `<span>${esc(topic)}</span>`).join('')}</div><div class="blog-card-foot">${blogDate(post)}<span>${Math.max(1, Math.ceil(post.wordCount / 400))} ${locale === 'zh' ? '分钟阅读' : 'min read'}</span><span>${post.wordCount.toLocaleString(locale)} ${locale === 'zh' ? '字' : 'chars'}</span><a href="${esc(href)}">${locale === 'zh' ? '阅读全文' : 'Read article'} <span aria-hidden="true">→</span></a></div></article>`;
  }).join('');
  const empty = `<div class="blog-empty"><h3>${locale === 'zh' ? '没有匹配的专题' : 'No matching articles'}</h3><p>${locale === 'zh' ? '换一个关键词，或切换到全部专题。' : 'Try another keyword or select all topics.'}</p></div>`;
  return `<section class="blog-landing" id="blog-content" tabindex="-1" aria-label="${T('blog')}">
    <div class="blog-tools"><label class="blog-search"><span aria-hidden="true">⌕</span><input id="blog-search" type="search" placeholder="${locale === 'zh' ? '搜索专题、技术或关键词' : 'Search topics and keywords'}" value="${esc(blogState.query)}"></label><select id="blog-category" aria-label="${locale === 'zh' ? '文章类别' : 'Article category'}"><option value="all">${locale === 'zh' ? '全部专题' : 'All topics'}</option>${categoriesInPosts.map(category => `<option value="${esc(category)}" ${blogState.category === category ? 'selected' : ''}>${esc(category)}</option>`).join('')}</select><select id="blog-sort" aria-label="${locale === 'zh' ? '排序方式' : 'Sort by'}">${sortOptions}</select><span><b id="blog-count">${posts.length}</b> ${locale === 'zh' ? '篇文章' : 'articles'}</span></div>
    <div class="blog-grid" id="blog-grid">${cards || empty}</div>
    <p class="blog-provenance">${locale === 'zh' ? '正文为中文，英文界面提供英文标题和导读。' : 'Full articles are in Chinese, with English titles and summaries.'}</p>
  </section>`;
}

function updateBlogResults() {
  const template = document.createElement('template');
  template.innerHTML = renderBlog();
  const grid = template.content.querySelector('#blog-grid');
  const count = template.content.querySelector('#blog-count');
  if ($('#blog-grid') && grid) $('#blog-grid').innerHTML = grid.innerHTML;
  if ($('#blog-count') && count) $('#blog-count').textContent = count.textContent;
}

function renderBlogArticle(post) {
  const heading = locale === 'zh' ? post.titleZh : post.titleEn;
  const summaryText = locale === 'zh' ? post.summaryZh : post.summaryEn;
  const sourceName = post.source.split('/').at(-1);
  const { html, sections } = renderMarkdown(post.body);
  const contentsLabel = locale === 'zh' ? '文章目录' : 'Contents';
  return `<section class="blog-landing blog-reader-page" id="blog-content" tabindex="-1">
    <a class="blog-back" href="#blog">← ${locale === 'zh' ? '返回技术博客' : 'Back to the technical blog'}</a>
    <div class="blog-reading-layout">
      <article class="blog-paper" aria-labelledby="blog-article-title">
        <header class="blog-paper-head">
          <div class="blog-article-meta"><span>${esc(locale === 'zh' ? post.categoryZh : post.categoryEn)}</span><span>${esc(post.languageLabel)}</span><span>${Math.max(1, Math.ceil(post.wordCount / 400))} ${locale === 'zh' ? '分钟阅读' : 'min read'}</span></div>
          <h1 id="blog-article-title">${esc(heading)}</h1>
          <p>${esc(summaryText)}</p>
        </header>
        <div class="blog-article-body" lang="zh-CN">${html}</div>
        <div class="blog-article-source">${locale === 'zh' ? '原始文件' : 'Source file'} · ${esc(sourceName)}</div>
      </article>
      ${sections.length ? `<nav class="blog-toc" aria-label="${contentsLabel}">
        <details ${matchMedia('(min-width: 1101px)').matches ? 'open' : ''}><summary>${contentsLabel}</summary><ol lang="zh-CN">
        ${sections.map(section => `<li><button type="button" data-blog-section="${section.id}">${esc(section.title)}</button></li>`).join('')}
        </ol></details>
      </nav>` : ''}
    </div>
  </section>`;
}

let trendDays = 90;
function paperTrendSection() {
  const result = paperTrend(activeItems(), categories, trendDays);
  const keywords = state.view === 'keywords';
  if (!result) return '';
  const zh = locale === 'zh';
  const max = Math.max(1, ...result.directions.flatMap(row => [row.current, row.previous]));
  const paperLink = (key, value) => '#papers?' + new URLSearchParams({
    from: result.from, through: result.through, [key]: value,
  });
  return `<section class="paper-trends" id="paper-analysis" tabindex="-1">
    <div class="trend-heading"><div><h1>${keywords ? (zh ? '论文热词云' : 'Paper keyword cloud') : (zh ? '论文往哪走' : 'Where research is heading')}</h1>
    <p>${result.from} – ${result.through} · ${zh ? '近' : 'Last '}${trendDays}${zh ? ' 天' : ' days'} · ${result.recent} ${zh ? '篇论文' : 'papers'}</p></div>
    <label>${zh ? '时间范围' : 'Date range'} <select id="trend-days">${[30,90,180].map(days =>
      `<option value="${days}" ${trendDays === days ? 'selected' : ''}>${days} ${zh ? '天' : 'days'}</option>`).join('')}</select></label></div>
    <div class="trend-panels">
      ${!keywords ? `
      <div class="trend-direction">
        <p class="trend-legend">${zh ? '本期 / 前一期（同等天数）' : 'Current / preceding period (same length)'}</p>
        ${result.directions.map(({id,color,current,previous}) => `<a href="${paperLink('direction',id)}" class="trend-row" style="--direction-ink:${color}" aria-label="${esc(D(id))}: ${current} / ${previous}">
          <strong>${esc(D(id))}</strong><div class="trend-bars"><i style="width:${current/max*100}%"></i><i style="width:${previous/max*100}%"></i></div><span>${current} / ${previous}</span></a>`).join('')}
      </div>
      ` : `<div class="trend-terms">
        <div class="trend-cloud">${result.terms.map(({id,count}) => `<a href="${paperLink('term',id)}" style="--term-size:${(0.85 + 1.2*Math.sqrt(count/result.terms[0].count)).toFixed(2)}rem">
          ${esc(paperTerms[id][zh ? 0 : 1])} <small>${count}</small></a>`).join('') || (zh ? '本期暂无匹配热词' : 'No tracked terms in this period')}</div>
      </div>`}
    </div>
    <p class="trend-note">${zh ? '时间范围截至站内最新论文日期，按发布日期或 arXiv 公告日期计。论文可归入多个方向。热词统计匹配中英文标题的论文数。' : 'Periods end on the latest paper date in the archive and use publication or arXiv announcement dates. A paper may belong to multiple areas. Keywords count matches in Chinese and English titles.'}</p>
  </section>`;
}

function sidebarExtras() {
  const zh = locale === 'zh';
  const researchLinks = [
    ['trends', '论文往哪走', 'Research trends', 'hot'],
    ['keywords', '论文热词云', 'Paper keyword cloud', 'search'],
  ];
  return `<div class="sidebar-divider"></div>
    <nav class="sidebar-extras" aria-label="${zh ? '论文分析' : 'Paper analysis'}">
      <h2>${zh ? '论文分析' : 'Paper analysis'}</h2>
      ${researchLinks.map(([id, titleZh, titleEn, glyph]) =>
        `<a href="#${id}" ${state.view === id ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${zh ? titleZh : titleEn}</span></a>`).join('')}
    </nav>
    <nav class="sidebar-extras" aria-label="${zh ? '更多功能' : 'More features'}">
      <h2>${zh ? '更多功能' : 'More features'}</h2>
      ${moreLinks.map(([id, titleZh, titleEn, glyph]) => {
        const href = id === 'github' ? 'https://github.com/geekchen007/MultilingualAI-Hub' : './community.html?lang=' + locale + '&v=shared1#' + id;
        return `<a href="${href}">${icon(glyph)}<span>${zh ? titleZh : titleEn}</span></a>`;
      }).join('')}
    </nav>`;
}

const publicHome = 'https://geekchen007.github.io/MultilingualAI-Hub/';
let pageViewRequest;

async function recordPageView() {
  try {
    const params = new URLSearchParams({ url: publicHome, output: 'json' });
    const response = await fetch(`https://hitscounter.dev/api/hit?${params}`, {
      cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const { total_hits: total } = await response.json();
    return Number.isSafeInteger(total) && total >= 0 ? total : null;
  } catch { return null; }
}

async function showPageViews() {
  const counter = $('#sidebar-visitor-count');
  if (!counter || !publicSite || new URL('./', location.href).href !== publicHome) return;
  pageViewRequest ??= recordPageView();
  const total = await pageViewRequest;
  if (total !== null && counter.isConnected) {
    counter.textContent = total.toLocaleString(locale === 'zh' ? 'zh-CN' : 'en');
  }
}

function render() {
  const analysisView = extraViews.includes(state.view);
  document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
  document.title = `${T('brand')} · ${T('title')}`;
  const headingKey = ({ overview: 'headline', papers: 'papersTitle', projects: 'projectsTitle', news: 'newsTitle', insights: 'insightsTitle', ranking: 'rankingTitle', blog: 'blogTitle', saved: publicSite ? 'authorRecommendations' : 'savedTitle', trash: 'trashTitle' })[state.view];
  const total = activeItems().length;
  $('#app').innerHTML = `
    <a class="skip-link" href="${analysisView ? '#paper-analysis' : '#results'}">${T('skip')}</a>
    <header class="header"><a class="brand" href="#overview"><span class="brand-mark">MFI</span><span>${T('brand')}${locale === 'zh' ? '<span class="brand-en">MULTILINGUAL FRONTIER INSIGHTS</span>' : ''}</span></a>
      <nav class="top-nav" aria-label="${T('research')}">${views.map(view => `<a href="${view === 'blog' ? blogHref : `#${view}`}" ${state.view === view ? 'class="active" aria-current="page"' : ''}>${viewLabel(view)}</a>`).join('')}</nav>
      <form class="command-trigger" id="header-search-form" role="search"><button type="submit" aria-label="${T('searchLabel')}">${icon('search')}</button><input id="header-search" type="search" aria-label="${T('searchLabel')}" placeholder="${T('searchLabel')}" value="${esc(state.view === 'blog' ? blogState.query : state.query)}"><kbd aria-hidden="true">/</kbd></form>
      <div class="header-end"><button class="theme-toggle" type="button" data-theme-toggle aria-label="${theme === 'light' ? (locale === 'zh' ? '切换到暗色主题' : 'Switch to dark theme') : (locale === 'zh' ? '切换到浅色主题' : 'Switch to light theme')}">${icon(theme === 'light' ? 'moon' : 'sun')}<span>${theme === 'light' ? (locale === 'zh' ? '暗色' : 'Dark') : (locale === 'zh' ? '浅色' : 'Light')}</span></button><label class="sr-only" for="language">${T('language')}</label><select id="language" class="language-select"><option value="zh" ${locale === 'zh' ? 'selected' : ''}>中文</option><option value="en" ${locale === 'en' ? 'selected' : ''}>English</option></select><button class="icon-button menu-toggle" id="menu-toggle" aria-label="${T('menu')}" aria-expanded="false">${icon('menu')}</button></div>
    </header>
      <div class="layout"><aside class="sidebar" id="sidebar"><div class="sidebar-label">${T('research')}<span>RESEARCH</span></div><nav aria-label="${T('research')}">${[{ id: 'all', color: '#3ed8c4' }, ...categories].map(category => `<button class="category-button ${state.category === category.id ? 'active' : ''}" data-category="${category.id}" aria-pressed="${state.category === category.id}" title="${category.id === 'all' ? T('allDirections') : D(category.id)}"><span class="category-icon" style="--category-color:${category.color}">${icon(category.id === 'all' ? 'grid' : category.id)}</span><span>${category.id === 'all' ? T('allDirections') : D(category.id)}</span><span class="nav-count">${countDirection(category.id)}</span></button>`).join('')}</nav>
      <div class="sidebar-divider"></div><a class="saved-nav ${state.view === 'news' ? 'active' : ''}" href="#news">${icon('news')}<span>${T('news')}</span><span>${activeItems().filter(item => item.kind === 'news' && item.collection !== 'product').length}</span></a><a class="saved-nav ${state.view === 'insights' ? 'active' : ''}" href="#insights">${icon('news')}<span>${T('insights')}</span><span>${activeItems().filter(item => item.collection === 'product').length}</span></a><a class="saved-nav ranking-nav ${state.view === 'ranking' ? 'active' : ''}" href="#ranking">${icon('hot')}<span>${T('ranking')}</span><span>${activeItems().length}</span></a><a class="saved-nav ${state.view === 'blog' ? 'active' : ''}" href="${blogHref}">${icon('book')}<span>${T('blog')}</span><span>${blogPosts.length}</span></a>${(publicSite ? ['saved'] : ['saved', 'trash']).map(view => `<a class="saved-nav ${state.view === view ? 'active' : ''}" href="#${view}" title="${viewLabel(view)}">${icon(view === 'saved' ? 'save' : 'trash')}<span>${viewLabel(view)}</span><span>${view === 'saved' ? activeItems().filter(item => savedIds().includes(item.id)).length : content.items.filter(item => library.deleted[item.id]).length}</span></a>`).join('')}
      ${sidebarExtras()}
      <section class="sidebar-sync" id="sync-card"></section>
      ${publicSite && blogPosts.some(post => post.categoryEn === 'AI Builder Daily') ? `<a class="saved-nav" href="./blog/#builder-daily">${icon('news')}<span>${locale === 'zh' ? 'AI Builder 日报' : 'AI Builder Daily'}</span></a>` : ''}
      ${publicSite ? `<div class="visitor-widget"><span class="visitor-widget-icon">${icon('globe')}</span><strong>${locale === 'zh' ? '累计浏览次数' : 'Total page views'}</strong><b id="sidebar-visitor-count" aria-live="polite">—</b></div>` : ''}
      <div class="sidebar-bottom"><a class="text-button" href="/archive" target="_blank" rel="noopener">${locale === 'zh' ? '内容归档' : 'Content archive'}</a> · <button class="text-button" data-about>${T('about')}</button><br>v1.1 · ${T('persisted')}</div>
    </aside><main>
      ${!writable && !loading ? `<div class="service-banner">${T('apiUnavailable')}</div>` : ''}
      ${analysisView || !publicSite && state.view === 'blog' && blogState.articleId ? '' : `<div class="page-heading"><div><div class="eyebrow">MULTILINGUAL FRONTIER INSIGHTS · GLOBAL SIGNALS</div><h1>${state.category === 'all' ? T(headingKey) : esc(D(state.category))}</h1><p>${T(state.view === 'blog' ? 'blogSubhead' : state.view === 'insights' ? 'insightsSubhead' : 'subhead')}</p>${todayCollectionLink()}</div><span class="snapshot">${T('snapshot')}<b>${date(content.generatedAt)}</b>${T('localPapers', { n: content.localImport?.importedPapers || 0 })}</span></div>`}
      ${publicSite && state.view === 'saved' && content.adminUrl ? external(content.adminUrl, T('adminLogin'), 'text-button') : ''}
      ${state.view === 'overview' && state.category === 'all' ? pinnedRecommendations() : ''}
      ${state.view === 'overview' && state.category === 'all' ? globalAtlas(activeItems(), locale) : ''}
      ${state.view === 'overview' && state.category === 'all' ? productBriefSection(activeItems(), locale) : ''}
      ${state.view === 'overview' && state.category === 'all' ? dailySignals() : ''}
      ${state.view === 'blog' ? renderBlog() : ''}
      ${state.view === 'overview' ? `<section class="direction-grid" aria-label="${T('research')}">${categories.map(category => `<button class="direction-card ${state.category === category.id ? 'active' : ''}" data-category="${category.id}" style="--category-color:${category.color}" aria-pressed="${state.category === category.id}"><div class="direction-top">${icon(category.id)}<span class="direction-code">${category.short}</span></div><h3>${D(category.id)}</h3><p><b>${countDirection(category.id)}</b><span>${T('total')}</span></p><span class="direction-map-label">${locale === 'zh' ? '地图 →' : 'MAP →'}</span></button>`).join('')}</section>` : ''}
      ${analysisView ? paperTrendSection() : ''}
      ${state.view === 'overview' && state.category !== 'all' ? technicalMapSection(state.category) : ''}
      ${state.view === 'ranking' ? rankingOverview() : ''}
      <div class="content-layout" ${state.view === 'blog' || analysisView ? 'hidden' : ''}><section class="content-section" id="results" tabindex="-1"><div class="section-heading"><div><span class="section-mark"></span><h2>${viewLabel(state.view === 'overview' ? 'library' : state.view)}</h2><span id="result-count" class="count"></span></div><button class="text-button" id="export-button">${T('export')}</button></div>
        ${publicUpdateSummary()}
        <div class="search-box">${icon('search')}<input id="search" type="search" placeholder="${T('search')}" aria-label="${T('searchLabel')}" value="${esc(state.query)}"><kbd>/</kbd></div>
        <div class="search-keywords" role="group" aria-label="${locale === 'zh' ? '常用关键词' : 'Popular keywords'}"><span class="search-keywords-label">${locale === 'zh' ? '常用关键词' : 'Popular'}</span>${searchKeywords.map(keyword => `<button type="button" class="search-keyword" data-search-keyword="${esc(keyword[locale])}">${esc(keyword[locale])}</button>`).join('')}</div>
        <div class="filter-bar"><div class="type-tabs" ${kinds[state.view] ? 'hidden' : ''}>${['all', 'paper', 'project', 'news'].map(kind => `<button class="type-tab ${state.type === kind ? 'active' : ''}" data-type="${kind}" aria-pressed="${state.type === kind}">${T(kind)}</button>`).join('')}</div><div class="sort-options"><select id="collection" aria-label="${T('source')}" ${state.view === 'insights' ? 'disabled' : ''}>${(state.view === 'insights' ? ['product'] : state.view === 'news' ? ['all', ...(publicSite ? [] : ['local']), 'hub', 'online'] : publicSite ? ['all', 'selected', 'hub', 'online'] : ['all', 'local', 'hub', 'online']).map(source => `<option value="${source}" ${state.collection === source ? 'selected' : ''}>${T(source === 'all' ? 'allSources' : source === 'selected' ? 'selectedPapers' : source)}</option>`).join('')}</select><label class="code-check"><input id="code-only" type="checkbox" ${state.codeOnly ? 'checked' : ''}>${T('codeOnly')}</label><label class="code-check"><input id="unread-only" type="checkbox" ${state.unreadOnly ? 'checked' : ''}>${T('unreadOnly')}</label><select id="sort" aria-label="${T('sort')}" ${publicSite && state.view === 'saved' ? 'hidden' : ''} ${state.view === 'ranking' ? 'disabled' : ''}>${sortOrders.map(sort => `<option value="${sort}" ${state.sort === sort ? 'selected' : ''}>${T(sort === 'title' ? 'alphabetical' : sort)}</option>`).join('')}</select></div></div>
        <div class="collection-range" role="group" aria-label="${collectionLabel()}">
          <span>${collectionLabel()}</span>
          <label>${T('collectedFrom')} <input id="collected-from" type="date" value="${state.collectedFrom}"></label>
          <label>${T('collectedThrough')} <input id="collected-through" type="date" value="${state.collectedThrough}"></label>
          <button type="button" class="text-button" id="clear-collected">${T('clearCollected')}</button>
        </div>
        <p class="rail-note" id="collected-range-error" role="status" hidden>${T('collectedRangeError')}</p>
        <div id="active-filter"></div><div class="batch-bar" id="batch-bar"></div><div class="item-list" id="item-list" aria-live="polite"></div><div class="pagination" id="pagination"></div>
      </section><aside class="right-rail"><section class="rail-card"><div class="rail-heading"><h2>${T('research')}</h2><span>${T('total')} ${total}</span></div>${categories.map(category => `<div class="coverage-row"><div class="coverage-label"><span>${D(category.id)}</span><strong>${countDirection(category.id)}</strong></div><div class="coverage-bar" style="--category-color:${category.color}"><i style="width:${countDirection(category.id) / Math.max(1, ...categories.map(item => countDirection(item.id))) * 100}%"></i></div></div>`).join('')}<p class="rail-note">${T('statsHint')}</p></section>
        <section class="rail-card reading-card"><div class="rail-heading"><h2>${T(publicSite ? 'authorRecommendations' : 'readingTitle')}</h2>${icon('book')}</div>${publicSite ? '' : `<p>${T('readingCopy')}</p>`}<a class="secondary-button" href="#saved">${viewLabel('saved')}<span>${savedIds().length}</span></a>${publicSite ? '' : `<small>${T('persisted')}</small>`}</section><section class="source-note"><h3>${T('sourceTitle')}</h3><p>${T('sourceCopy')}</p><button class="text-button" data-about>${T('about')}</button></section>
      </aside></div><footer>${T('brand')} · MULTILINGUAL FRONTIER INSIGHTS<span>${T('footer')}</span></footer>
    </main></div><dialog id="detail-dialog" aria-labelledby="dialog-title"><div class="dialog-top"><span class="eyebrow">${locale === 'zh' ? 'INTELLIGENCE DOSSIER · 情报档案' : 'INTELLIGENCE DOSSIER'}</span><button class="icon-button" data-close aria-label="${T('close')}">${icon('close')}</button></div><div id="dialog-content"></div></dialog><div id="toast" class="toast" role="status"></div>`;
  showPageViews(); syncCardSignature = ''; renderSync(); renderResults();
}

function card(item, position = 0, featured = false) {
  const saved = library.saved.includes(item.id);
  const read = library.read.includes(item.id);
  const rank = Number(item.rank) || 0;
  const project = item.kind === 'project';
  const product = item.collection === 'product';
  const github = item.github;
  const signalColor = categories.find(category => item.categories.includes(category.id))?.color || '#3ed8c4';
  const metric = github?.stars != null ? `<span class="star-metric">${icon('star')} ${Number(github.stars).toLocaleString(locale)}</span>` : '';
  const names = item.authors?.length ? `${esc(item.authors.slice(0, 3).join(', '))}${item.authors.length > 3 ? ` +${item.authors.length - 3}` : ''}` : T('notProvided');
  const affiliation = item.insight?.affiliations?.map(value => esc(locale === 'zh' ? value.zh : value.en)).join(' · ');
  const collected = collectedDate(item);
  const todayBadge = publicSite && collectedToday(item) ? `<span class="today-badge">${T('collectedToday')}</span>` : '';
  return `<article class="item-card ${featured ? 'is-featured' : ''} ${rank ? `is-ranked rank-${Math.min(rank, 10)}` : ''} ${read ? 'is-read' : ''}" style="--signal-color:${signalColor};--card-order:${Math.min(position, 8)}"><span class="card-beam" aria-hidden="true"></span>${publicSite ? '' : `<div class="card-controls"><input class="select-item" type="checkbox" data-select="${esc(item.id)}" ${selected.has(item.id) ? 'checked' : ''} aria-label="${esc(T('selectItem') + ': ' + title(item))}"><button class="icon-button save-button ${saved ? 'saved' : ''}" data-save="${esc(item.id)}" ${disabled()} aria-label="${esc((saved ? T('unsave') : T('save')) + ': ' + title(item))}" aria-pressed="${saved}">${icon('save')}</button></div>`}
    <div class="item-meta">${rank ? `<span class="ranking-position">#${rank}</span>` : ''}${todayBadge || (featured ? `<span class="lead-signal"><i aria-hidden="true"></i>${locale === 'zh' ? '重点信号' : 'LEAD SIGNAL'}</span>` : '')}<span class="kind-label">${T(product ? 'product' : item.kind)}</span>${item.collection === 'local' ? `<span class="metadata-tag">${T('local')}</span>` : ''}${read ? `<span class="read-state">${T('read')}</span>` : ''}${tags(item)}${rank ? `<span class="hot-score"><b>${item.score}</b>${locale === 'zh' ? '热度' : 'score'}</span>` : ''}<span class="item-date">${product ? T(item.dateType === 'research-update' ? 'researchDate' : 'sourceDate') + ' ' : ''}${item.date ? date(item.date) : item.publicationYear ? T('yearOnly', { year: item.publicationYear }) : T('dateUnknown')}</span></div>
    <h3 class="item-title">${external(item.url, esc(project ? item.repository : title(item)))}</h3>
    ${collected || publicSite ? `<p class="item-date">${collectionLabel()} ${collected || T('unknown')}</p>` : ''}
    ${item.kind === 'paper' ? renderPaperSummary(item) : `<p class="item-summary">${esc(summary(item) || T('synopsisPending'))}</p>`}
    <p class="card-authors"><span>${item.kind === 'news' ? (locale === 'zh' ? '发布 / 调研来源' : 'Publisher / research source') : T('authors')}</span> ${item.kind === 'news' ? esc(item.venue || item.source || T('notProvided')) : names}</p>
    ${project ? `<div class="project-facts">${metric}<span>${T('owner')}: ${external(github?.ownerUrl || `https://github.com/${item.repository.split('/')[0]}`, esc(github?.ownerName || item.repository.split('/')[0]))}</span><span>${T('license')}: ${esc(github?.license || (item.license && item.license !== '未在归档中提供' ? item.license : T('unknown')))}</span>${github?.archived ? `<span>${T('archivedRepo')}</span>` : ''}</div><p class="card-team">${T('affiliations')}: ${affiliation || T('unknown')}</p>${github?.observedAt ? `<p class="metric-date">${T('observed')}: ${date(github.observedAt)} · ${T('repositoryActivity')}: ${date(github.pushedAt)}</p>` : ''}` : metric}
    <div class="item-bottom"><span class="item-source">${esc(item.venue?.replace(' · 本地阅读', locale === 'en' ? ' · Local reading' : ' · 本地阅读') || T(item.collection || 'hub'))}</span><div class="item-actions"><button data-detail="${esc(item.id)}">${T('details')}</button>${item.kind === 'paper' ? `<button data-cite="${esc(item.id)}">${T('citation')}</button>` : ''}${state.view === 'trash' ? `<button data-restore="${esc(item.id)}" ${disabled()}>${T('restore')}</button>` : `<button data-read="${esc(item.id)}" ${disabled()}>${read ? T('markUnread') : T('markRead')}</button><button data-trash="${esc(item.id)}" ${disabled()}>${T('batchTrash')}</button>`}</div></div></article>`;
}

function renderResults() {
  const visibleBase = content.items.filter(item => state.view === 'trash' ? Boolean(library.deleted[item.id]) : !library.deleted[item.id]);
  const base = state.view === 'insights'
    ? visibleBase.filter(item => item.collection === 'product')
    : state.view === 'news'
      ? visibleBase.filter(item => item.kind === 'news' && item.collection !== 'product')
      : visibleBase;
  const unread = state.unreadOnly ? base.filter(item => !library.read.includes(item.id)) : base;
  const trendFiltered = state.view === 'papers' && (state.term || state.from || state.through)
    ? unread.filter(item => matchesPaperTrend(item, state)) : unread;
  const selected = selectItems(trendFiltered, { ...state, locale, publicSite, kind: kinds[state.view] || (state.type !== 'all' ? state.type : undefined), savedOnly: state.view === 'saved', saved: savedIds() });
  if (publicSite && state.view === 'saved') {
    const order = new Map(savedIds().map((id, index) => [id, index]));
    matches = selected.sort((a, b) => order.get(a.id) - order.get(b.id));
  } else matches = state.view === 'ranking' ? rankHotItems(selected) : selected;
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  state.page = Math.min(state.page, pages);
  visible = matches.slice((state.page - 1) * pageSize, state.page * pageSize);
  $('#result-count').textContent = matches.length;
  $('#export-button').disabled = !matches.length;
  const invalidRange = Boolean(state.collectedFrom && state.collectedThrough && state.collectedFrom > state.collectedThrough);
  $('#collected-range-error').hidden = !invalidRange;
  $('#collected-from').setAttribute('aria-invalid', String(invalidRange));
  $('#collected-through').setAttribute('aria-invalid', String(invalidRange));
  $('#clear-collected').disabled = !state.collectedFrom && !state.collectedThrough;
  const trendFilter = state.view === 'papers'
    ? [state.term ? paperTerms[state.term][locale === 'en' ? 1 : 0] : '', state.from, state.through].filter(Boolean).join(' · ')
    : '';
  const collectionDates = [state.collectedFrom, state.collectedThrough].filter(Boolean).join(' ? ');
  const filterLabel = collectionDates ? `${collectionLabel()} ${collectionDates}` : trendFilter || (state.collection === 'product' ? T('product') : state.category === 'all' ? T('results') : D(state.category));
  $('#active-filter').innerHTML = collectionDates || trendFilter || state.category !== 'all' || state.query || state.collection !== 'all' || state.unreadOnly || state.codeOnly ? `<div class="filter-chip">${esc(filterLabel)}<button data-reset aria-label="${T('clearFilters')}">${icon('close')}</button></div>` : '';
  if (!visible.length) $('#item-list').innerHTML = `<div class="empty-state">${icon(state.view === 'trash' ? 'trash' : 'search')}<h3>${T(state.view === 'trash' ? 'emptyTrash' : state.view === 'saved' ? (publicSite ? 'emptyRecommendations' : 'emptySaved') : 'empty')}</h3><p>${T(state.view === 'trash' ? 'trashHelp' : state.view === 'saved' && !publicSite ? 'savedHelp' : 'emptyHelp')}</p><button data-reset>${T('clearFilters')}</button></div>`;
  else {
    const leadIndex = state.view === 'overview' && state.category === 'all' && state.type === 'all' && !state.query ? 0 : -1;
    $('#item-list').innerHTML = visible.map((item, index) => card(item, index, index === leadIndex)).join('');
  }
  $('#pagination').innerHTML = matches.length > pageSize ? `<button class="secondary-button" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''}>${T('previous')}</button><span>${T('page', { page: state.page, total: pages })}</span><button class="secondary-button" data-page="${state.page + 1}" ${state.page === pages ? 'disabled' : ''}>${T('next')}</button>` : '';
  renderBatch(); writeRoute();
}

function renderBatch() {
  $('#batch-bar').innerHTML = !publicSite && visible.length ? `<label><input id="select-page" type="checkbox" ${visible.every(item => selected.has(item.id)) ? 'checked' : ''}>${T('selectAll')}</label><span>${T('selected', { n: selected.size })}</span>${selected.size ? `${state.view === 'trash' ? `<button data-batch="restore" ${disabled()}>${T('restore')}</button>` : `<button data-batch="save" ${disabled()}>${T('batchSave')}</button><button data-batch="read" ${disabled()}>${T('batchRead')}</button><button data-batch="trash" ${disabled()}>${T('batchTrash')}</button>`}<button data-clear-selection>${T('clear')}</button>` : ''}` : '';
}

function renderSync() {
  if (!$('#sync-card')) return;
  const signature = JSON.stringify([sync, library.settings, locale, writable]);
  if (signature === syncCardSignature) return;
  syncCardSignature = signature;
  const statusKey = sync.state === 'running' ? 'syncRunning' : sync.state === 'error' ? 'syncError' : sync.state === 'interrupted' ? 'syncInterrupted' : sync.state === 'success' ? sync.result?.warnings?.length ? 'syncWarning' : 'syncSuccess' : 'syncIdle';
  $('#sync-card').innerHTML = `<div class="sync-heading">${icon('sync')}<strong>${T('syncTitle')}</strong></div><p class="sync-status" role="status">${T(statusKey)}</p>${sync.state === 'running' ? `<progress aria-label="${T('syncRunning')}"></progress><p>${T(sync.phase || 'discover')}</p>` : ''}<p class="sync-time">${T('lastSync')}: ${sync.lastSuccessAt ? date(sync.lastSuccessAt) : T('never')}</p>${sync.result && sync.state !== 'running' ? `<p>${T('syncResult', sync.result)}</p>` : ''}<button class="primary-button" id="sync-now" ${!writable || sync.state === 'running' ? 'disabled' : ''}>${T(sync.state === 'error' ? 'retry' : 'sync')}</button><button class="text-button sync-details" data-sync-details>${T('syncDetails')}</button><label class="auto-check"><input id="auto-sync" type="checkbox" ${library.settings.autoSync ? 'checked' : ''} ${disabled()}>${T('automatic')}</label><select id="sync-interval" aria-label="${T('interval')}" ${disabled()}>${[15, 30, 60, 120, 360].map(n => `<option value="${n}" ${library.settings.intervalMinutes === n ? 'selected' : ''}>${T('minutes', { n })}</option>`).join('')}</select><p class="sync-footnote">${T('serverRequired')}</p>`;
}

function dialog(html) { $('#dialog-content').innerHTML = html; if (!$('#detail-dialog').open) $('#detail-dialog').showModal(); }
function showDetail(id) {
  const item = content.items.find(item => item.id === id);
  if (!item) return;
  openItemId = id;
  if (item.collection === 'product') {
    const notes = item.productNotes?.[locale];
    dialog(`${tags(item)}<h2 class="dialog-title" id="dialog-title">${esc(title(item))}</h2>
      <p class="dialog-summary">${esc(summary(item))}</p>
      ${notes ? `<div class="insight-box"><h3>${T('productTakeaway')}</h3><p>${esc(notes)}</p></div>` : ''}
      <dl class="dialog-fields"><dt>${T('researchDate')}</dt><dd>${date(item.archivedOn)}</dd>
      ${publicSite ? `<dt>${collectionLabel()}</dt><dd>${collectedDate(item) || T('unknown')}</dd>` : ''}
      ${item.dateType === 'source-update' ? `<dt>${T('sourceDate')}</dt><dd>${date(item.date)}</dd>` : ''}</dl>
      <div class="dialog-actions">${external(item.url, T('original'), 'primary-button')}</div>`);
    return;
  }
  const github = item.github || {};
  const insight = item.insight;
  const affiliation = insight?.affiliations?.map(value => external(value.sourceUrl, esc(locale === 'zh' ? value.zh : value.en))).join('<br>');
  const field = (name, value) => `<dt>${T(name)}</dt><dd>${value || T('notProvided')}</dd>`;
  const synopsis = item.kind === 'paper' ? paperSummary(item, locale) : null;
  dialog(`${tags(item)}<h2 class="dialog-title" id="dialog-title">${esc(title(item))}</h2>${locale === 'zh' && item.titleZh && item.titleEn ? `<p class="original-title">${esc(item.titleEn)}</p>` : ''}
    ${item.kind === 'paper' ? renderPaperSummary(item, synopsis) : `<p class="dialog-summary">${esc(summary(item) || T('synopsisPending'))}</p>`}
    ${insight ? `<div class="insight-box"><h3>${T('evidence')}</h3><p>${esc(locale === 'zh' ? insight.evidenceZh : insight.evidenceEn)}</p><h3>${T('constraints')}</h3><p>${esc(locale === 'zh' ? insight.constraintsZh : insight.constraintsEn)}</p>${external(insight.sourceUrl, T('evidenceSource'))}<small>${T('reported')}</small></div>` : ''}
    ${item.abstractExcerptEn && !synopsis?.excerpt ? `<blockquote class="abstract-excerpt"><span>${T('abstractExcerpt')}</span><p lang="en">${esc(item.abstractExcerptEn)}</p></blockquote>` : ''}
    <dl class="dialog-fields">${field('authors', esc(item.authors?.join(', ') || T('unknown')))}${field('affiliations', affiliation || T('unknown'))}${item.repository ? field('owner', external(github.ownerUrl || `https://github.com/${item.repository.split('/')[0]}`, esc(github.ownerName || item.repository.split('/')[0])) + `<small class="field-note">${T('ownerHint')}</small>`) : ''}${field('published', item.date ? date(item.date) : item.publicationYear ? T('yearOnly', { year: item.publicationYear }) : T('dateUnknown'))}${field(publicSite ? 'siteCollected' : 'collected', collectedDate(item) || T('unknown'))}
    ${item.repository ? `${field('repositoryActivity', date(github.pushedAt))}${field('stars', github.stars != null ? Number(github.stars).toLocaleString(locale) : T('unknown'))}${field('sevenDays', github.stars7d != null ? String(github.stars7d) : T('noBaseline'))}${field('forks', github.forks != null ? String(github.forks) : T('unknown'))}${field('issues', github.openIssues != null ? String(github.openIssues) : T('unknown'))}${field('license', esc(github.license || T('unknown')))}${field('observed', date(github.observedAt))}${field('metadataSource', external(github.sourceUrl, 'GitHub API'))}` : ''}
    ${field('sourceRef', esc(item.collection === 'local' ? item.localSourceRefs?.map(source => source.id).join(', ') || T('local') : item.sourceFile))}${field('metadataSource', item.metadataStatus === 'verified' ? external(item.metadataUrl, T('verified')) : T('archiveStatus'))}</dl><p class="field-note">${T('metadataHint')}</p>
    <div class="dialog-actions">${external(item.paperUrl || (item.kind === 'paper' ? item.url : null), T('paperLink'), 'primary-button')}${external(item.codeUrl || (item.kind === 'project' ? item.url : null), T('repository'), 'secondary-button')}${item.kind === 'news' ? external(item.url, T('original'), 'primary-button') : ''}${item.kind === 'paper' ? `<button class="secondary-button" data-cite="${esc(id)}">BibTeX</button>` : ''}</div>
    <div class="note-editor"><label for="reading-note">${T('notes')}</label><textarea id="reading-note" maxlength="4000" placeholder="${T('notePlaceholder')}" ${disabled()}>${esc(library.notes[id] || '')}</textarea><button class="primary-button" data-save-note="${esc(id)}" ${disabled()}>${T('saveNote')}</button></div>`);
}

function about() {
  openItemId = null;
  dialog(`<h2 class="dialog-title" id="dialog-title">${T('about')}</h2><div class="about-copy"><p>${T('aboutCopy')}</p><p>${T('privacyCopy')}</p><p>${T('licenseCopy')}</p>${external('/data/SOURCE-LICENSE.txt', T('sourceLicense'))} · ${external('/data/SOURCE-NOTICE.md', T('sourceNotice'))}<p>${T('localPapers', { n: content.localImport?.importedPapers || 0 })}</p></div>`);
}
function showSyncDetails() {
  openItemId = null;
  dialog(`<h2 class="dialog-title" id="dialog-title">${T('syncDetails')}</h2><div class="about-copy"><p>${T('serverRequired')}</p><p>${T('lastSync')}: ${sync.lastSuccessAt ? date(sync.lastSuccessAt) : T('never')}</p>${sync.result ? `<p>${T('syncResult', sync.result)}</p>` : ''}${sync.result?.warnings?.length ? `<p>${T('warningCount', { n: sync.result.warnings.length })}</p><ul>${sync.result.warnings.map(item => `<li>${esc(item.repository || item.source)} · ${esc(item.message)}</li>`).join('')}</ul>` : ''}${sync.error ? `<p>${T('syncError')} · ${esc(sync.error)}</p>` : ''}</div>`);
}

function download(text, name, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function cite(id) {
  const item = content.items.find(item => item.id === id);
  if (!item) return;
  try { await navigator.clipboard.writeText(toBibtex(item)); toast(T('citationCopied')); }
  catch { download(toBibtex(item), 'citation.bib', 'text/plain'); toast(T('citationDownloaded')); }
}
function filterChanged() { state.page = 1; selected.clear(); renderResults(); }

document.addEventListener('input', event => {
  const input = event.target;
  const top = $('#header-search');
  if (!top || !['header-search', 'search', 'blog-search'].includes(input.id)) return;
  const search = $(state.view === 'blog' ? '#blog-search' : '#search');
  if (!search || extraViews.includes(state.view)) return;
  top.value = search.value = input.value;
  if (state.view === 'blog') { blogState.query = input.value; updateBlogResults(); }
  else { state.query = input.value; filterChanged(); }
});

document.addEventListener('submit', event => {
  if (event.target.id !== 'header-search-form') return;
  event.preventDefault();
  const query = $('#header-search').value.trim();
  if (extraViews.includes(state.view) || (state.view === 'blog' && !$('#blog-search'))) {
    const params = new URLSearchParams(query ? { q: query } : {});
    history.replaceState(null, '', `#overview${params.size ? `?${params}` : ''}`);
    readRoute();
    selected.clear();
    render();
  } else {
    $('#header-search').dispatchEvent(new Event('input', { bubbles: true }));
  }
  const results = $(state.view === 'blog' ? '#blog-content' : '#results');
  results.focus({ preventScroll: true });
  results.scrollIntoView({ block: 'start' });
});
document.addEventListener('change', async event => {
  if (event.target.id === 'trend-days') {
    trendDays = Number(event.target.value);
    $('.paper-trends').outerHTML = paperTrendSection();
    $('#trend-days').focus({ preventScroll: true });
    return;
  }
  const target = event.target;
  if (target.id === 'language') {
    locale = target.value === 'en' ? 'en' : 'zh';
    blogState.category = 'all';
    try { localStorage.setItem('lingua-locale', locale); } catch { /* The active language still changes. */ }
    render(); return;
  }
  const filters = { collection: 'collection', sort: 'sort', 'code-only': 'codeOnly', 'unread-only': 'unreadOnly', 'collected-from': 'collectedFrom', 'collected-through': 'collectedThrough' };
  if (filters[target.id]) { state[filters[target.id]] = target.type === 'checkbox' ? target.checked : target.value; filterChanged(); return; }
  if (target.id === 'blog-category') { blogState.category = target.value; updateBlogResults(); return; }
  if (target.id === 'blog-sort') { blogState.sort = normalizeBlogSort(target.value); updateBlogResults(); return; }
  if (target.dataset.select) {
    if (target.checked && selected.size >= 100) { target.checked = false; toast(T('selectionLimit')); return; }
    target.checked ? selected.add(target.dataset.select) : selected.delete(target.dataset.select); renderBatch(); return;
  }
  if (target.id === 'select-page') {
    for (const item of visible) { if (target.checked && selected.size < 100) selected.add(item.id); else if (!target.checked) selected.delete(item.id); }
    renderResults(); return;
  }
  if (['auto-sync', 'sync-interval'].includes(target.id)) {
    try {
      library = await post('/api/actions', { action: 'settings', value: target.id === 'auto-sync' ? { autoSync: target.checked } : { intervalMinutes: Number(target.value) } });
      renderSync(); toast(T('settingsSaved'));
    } catch { syncCardSignature = ''; renderSync(); toast(T('requestFailed')); }
  }
});

document.addEventListener('click', async event => {
  const target = event.target.closest('button, a');
  if (!target || target.disabled) return;
  if (target.dataset.mapView) {
    mapView = target.dataset.mapView;
    const map = target.closest('.technology-map');
    for (const button of map.querySelectorAll('[data-map-view]')) {
      button.setAttribute('aria-pressed', String(button === target));
    }
    for (const panel of map.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== mapView;
    writeRoute();
    return;
  }
  if (target.dataset.blogSection) {
    const heading = document.getElementById(target.dataset.blogSection);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
    return;
  }
  if (target.dataset.searchKeyword) {
    const search = $('#search');
    search.value = target.dataset.searchKeyword;
    search.dispatchEvent(new Event('input', { bubbles: true }));
    search.focus({ preventScroll: true });
    return;
  }
  if (target.matches('a[href="#paper-analysis"]')) {
    event.preventDefault();
    $('#paper-analysis')?.focus();
    return;
  }
  if (target.matches('a[href="#results"]')) {
    event.preventDefault();
    $(state.view === 'blog' ? '#blog-content' : '#results')?.focus();
    return;
  }
  if (target.hasAttribute('data-theme-toggle')) {
    applyTheme(theme === 'light' ? 'dark' : 'light');
    try { localStorage.setItem('lingua-theme', theme); } catch { /* The active theme still changes. */ }
    return;
  }
  if (target.dataset.category) {
    const category = target.dataset.category;
    const route = category === 'all' ? '#overview' : `#overview?direction=${category}`;
    if (location.hash !== route) history.pushState(null, '', route);
    readRoute();
    selected.clear();
    render();
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    requestAnimationFrame(() => {
      if (category === 'all') window.scrollTo({ top: 0, behavior });
      else $('.technology-map')?.scrollIntoView({ block: 'start', behavior });
    });
    return;
  }
  if (target.dataset.type) { state.type = target.dataset.type; filterChanged(); return; }
  if (target.dataset.detail) { showDetail(target.dataset.detail); return; }
  if (target.dataset.cite) { await cite(target.dataset.cite); return; }
  if (target.dataset.save) { await mutate('save', [target.dataset.save], !library.saved.includes(target.dataset.save)); return; }
  if (target.dataset.read) { await mutate('read', [target.dataset.read], !library.read.includes(target.dataset.read)); return; }
  if (target.dataset.trash) { await mutate('trash', [target.dataset.trash]); return; }
  if (target.dataset.restore) { await mutate('restore', [target.dataset.restore]); return; }
  if (target.dataset.batch) { await mutate(target.dataset.batch, [...selected], true); return; }
  if (target.hasAttribute('data-undo')) { await mutate('restore', undoIds); undoIds = []; return; }
  if (target.hasAttribute('data-clear-selection')) { selected.clear(); renderResults(); return; }
  if (target.dataset.saveNote) { await mutate('note', [target.dataset.saveNote], $('#reading-note').value); return; }
  if (target.hasAttribute('data-close')) { $('#detail-dialog').close(); openItemId = null; return; }
  if (target.hasAttribute('data-about')) { about(); return; }
  if (target.hasAttribute('data-sync-details')) { showSyncDetails(); return; }
  if (target.id === 'clear-collected') {
    state.collectedFrom = $('#collected-from').value = '';
    state.collectedThrough = $('#collected-through').value = '';
    $('#collected-from').focus();
    filterChanged();
    return;
  }
  if (target.hasAttribute('data-reset')) {
    Object.assign(state, { category: 'all', query: '', from: '', through: '', term: '', collectedFrom: '', collectedThrough: '', collection: 'all', type: 'all', sort: defaultSort(state.view, 'all'), codeOnly: false, unreadOnly: false, page: 1 });
    selected.clear(); render(); writeRoute(); return;
  }
  if (target.dataset.page) { state.page = Number(target.dataset.page); renderResults(); $('#results').scrollIntoView({ block: 'start' }); return; }
  if (target.id === 'menu-toggle') { const open = $('#sidebar').classList.toggle('open'); target.setAttribute('aria-expanded', String(open)); return; }
  if (target.id === 'export-button') {
    download(JSON.stringify({ source: content.source, exportedAt: new Date().toISOString(), items: matches }, null, 2), `multilingual-foresight-${state.view}.json`, 'application/json'); toast(T('exported', { n: matches.length })); return;
  }
  if (target.id === 'sync-now') {
    try { sync = await post('/api/sync', {}); renderSync(); } catch { toast(T('requestFailed')); }
  }
});
document.addEventListener('keydown', event => {
  const search = $('#header-search');
  if (search && event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !$('#detail-dialog')?.open) { event.preventDefault(); search.focus(); }
  if (event.key === 'Escape') { $('#sidebar')?.classList.remove('open'); $('#menu-toggle')?.setAttribute('aria-expanded', 'false'); openItemId = null; }
});
function applyTheme(nextTheme) {
  theme = nextTheme;
  document.documentElement.dataset.theme = theme;
  const toggle = $('[data-theme-toggle]');
  if (toggle) {
    const light = theme === 'light';
    const label = light ? (locale === 'zh' ? '暗色' : 'Dark') : (locale === 'zh' ? '浅色' : 'Light');
    toggle.innerHTML = `${icon(light ? 'moon' : 'sun')}<span>${label}</span>`;
    toggle.setAttribute('aria-label', light
      ? (locale === 'zh' ? '切换到暗色主题' : 'Switch to dark theme')
      : (locale === 'zh' ? '切换到浅色主题' : 'Switch to light theme'));
  }
  atmosphereThemeChanged();
}

function syncStoredTheme() {
  try {
    const stored = localStorage.getItem('lingua-theme') === 'dark' ? 'dark' : 'light';
    if (stored !== theme) applyTheme(stored);
  } catch { /* Keep the active theme when browser storage is unavailable. */ }
}

window.addEventListener('pageshow', syncStoredTheme);
window.addEventListener('storage', event => {
  if (event.key === 'lingua-theme' || event.key === null) syncStoredTheme();
});

function focusCollectionResults() {
  const results = $('#results');
  if (!results || results.closest('[hidden]')) return;
  results.focus({ preventScroll: true });
  results.scrollIntoView({ block: 'start' });
}

window.addEventListener('hashchange', () => {
  if (location.hash === '#results') return;
  const wasBlog = state.view === 'blog';
  readRoute();
  selected.clear();
  if (loading) return;
  render();
  if (state.collectedFrom || state.collectedThrough) focusCollectionResults();
  else if (state.view === 'papers' && (state.term || state.from)) $('#results')?.scrollIntoView();
  if (wasBlog || state.view === 'blog') {
    $('#blog-content')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
});

async function refresh(initial = false) {
  if (polling) {
    refreshQueued = true;
    return;
  }
  polling = true;
  try {
    const response = await fetch('/api/library', { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('api_unavailable');
    const payload = await response.json();
    if (!Array.isArray(payload.content?.items) || !payload.library) throw new Error('invalid_library');
    const nextRevision = typeof payload.contentRevision === 'string' ? payload.contentRevision : contentRevision;
    const changed = content.generatedAt !== payload.content.generatedAt
      || contentRevision !== nextRevision
      || library.version !== payload.library.version;
    contentRevision = nextRevision;
    document.documentElement.dataset.contentRevision = contentRevision;
    content = payload.content; library = payload.library; sync = payload.sync; writable = true; loading = false;
    if (changed && $('#detail-dialog')?.open) pendingRender = true;
    if (initial || ((changed || pendingRender) && !$('#detail-dialog')?.open)) { pendingRender = false; render(); if (!initial) toast(T('libraryChanged')); }
    else renderSync();
    if (initial) {
      try {
        if (!localStorage.getItem('lingua-saved-migrated')) {
          const ids = JSON.parse(localStorage.getItem('lingua-saved-v1') || '[]').filter(id => content.items.some(item => item.id === id));
          for (let offset = 0; offset < ids.length; offset += 100) library = await post('/api/actions', { action: 'save', ids: ids.slice(offset, offset + 100), value: true });
          localStorage.setItem('lingua-saved-migrated', '1');
          if (ids.length) render();
        }
      } catch { /* Existing browser-only saved data is retained if migration cannot finish. */ }
    }
  } catch {
    if (initial) {
      try { content = await fetchArchive('/data/content.json'); loading = false; render(); }
      catch { showStartupError(); }
    }
  } finally {
    polling = false;
    if (refreshQueued) {
      refreshQueued = false;
      refresh();
    }
  }
}

async function fetchArchive(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('archive_unavailable');
  const archive = await response.json();
  if (!Array.isArray(archive.items)) throw new Error('invalid_archive');
  return archive;
}

function showStartupError() {
  const preview = $('.startup-preview');
  preview?.setAttribute('aria-busy', 'false');
  const message = $('.startup-content[aria-hidden]') || $('#app');
  message.removeAttribute('aria-hidden');
  message.innerHTML = `<div class="startup-error" role="alert"><p>${T('startupError')}</p><button type="button" class="secondary-button" id="startup-retry">${T('retry')}</button></div>`;
  $('#startup-retry').addEventListener('click', () => location.reload());
}

function updateLiveRefresh() {
  const element = $('#live-refresh');
  if (!element) return;
  element.className = `live-refresh ${liveStatus}`;
  element.querySelector('span').textContent = liveStatus === 'live'
    ? (locale === 'zh' ? '实时归档同步' : 'LIVE ARCHIVE SYNC')
    : liveStatus === 'reconnecting'
      ? (locale === 'zh' ? '正在重连归档' : 'RECONNECTING')
      : (locale === 'zh' ? '正在连接归档' : 'CONNECTING');
}

let atmosphereNodes = [];
let atmospherePointer = null;
const reducedAtmosphereMotion = matchMedia('(prefers-reduced-motion: reduce)');

function paintAtmosphere() {
  const canvas = $('#atmosphere-canvas');
  if (!canvas) return;
  const context = atmospherePointer || (atmospherePointer = canvas.getContext('2d'));
  if (!context) return;
  const light = document.documentElement.dataset.theme === 'light';
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (let first = 0; first < atmosphereNodes.length; first++) {
    const a = atmosphereNodes[first];
    for (let second = first + 1; second < atmosphereNodes.length; second++) {
      const b = atmosphereNodes[second];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance > 148) continue;
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.strokeStyle = light ? `rgba(92, 139, 223, ${(1 - distance / 148) * 0.13})` : `rgba(62, 216, 196, ${(1 - distance / 148) * 0.09})`;
      context.lineWidth = 1;
      context.stroke();
    }
  }
  for (const node of atmosphereNodes) {
    context.beginPath();
    context.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    context.fillStyle = light
      ? `rgba(87, 134, 224, ${node.alpha})`
      : `rgba(62, 216, 196, ${node.alpha * 0.8})`;
    context.fill();
  }
}

function resizeAtmosphere() {
  const canvas = $('#atmosphere-canvas');
  if (!canvas) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const width = innerWidth;
  const height = innerHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  atmospherePointer = canvas.getContext('2d');
  atmospherePointer.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.max(26, Math.min(68, Math.round((width * height) / 21000)));
  atmosphereNodes = Array.from({ length: count }, (_, index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: ((index % 3) - 1 || 0.35) * (0.07 + Math.random() * 0.06),
    vy: ((index % 2) - 0.5 || 0.3) * (0.06 + Math.random() * 0.05),
    radius: 1.1 + Math.random() * 1.8,
    alpha: 0.16 + Math.random() * 0.28
  }));
  paintAtmosphere();
}

function atmosphereThemeChanged() {
  paintAtmosphere();
}

function initAtmosphere() {
  const canvas = $('#atmosphere-canvas');
  if (!canvas) return;
  resizeAtmosphere();
  window.addEventListener('resize', () => {
    resizeAtmosphere();
  });
  if (reducedAtmosphereMotion.matches) return;
  let previous = performance.now();
  const animate = now => {
    const scale = Math.min(32, now - previous) / 16.67;
    previous = now;
    for (const node of atmosphereNodes) {
      node.x += node.vx * scale;
      node.y += node.vy * scale;
      if (node.x < -4) node.x = innerWidth + 4;
      if (node.x > innerWidth + 4) node.x = -4;
      if (node.y < -4) node.y = innerHeight + 4;
      if (node.y > innerHeight + 4) node.y = -4;
    }
    paintAtmosphere();
    requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);
  document.addEventListener('pointermove', event => {
    const orbit = $('#orbit-instrument');
    if (!orbit) return;
    const rect = orbit.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
    const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
    orbit.style.setProperty('--tilt-y', `${(x * 4.2).toFixed(2)}deg`);
    orbit.style.setProperty('--tilt-x', `${(-y * 3.6).toFixed(2)}deg`);
  }, { passive: true });
}

document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
const startupBrand = $('#startup-brand');
if (startupBrand) startupBrand.textContent = T('brand');
initAtmosphere();
fetch('./data/leaderboards.json', { cache: 'no-cache' })
  .then(response => response.ok ? response.json() : {})
  .then(data => {
    snapshots = data;
    const region = $('[data-feed]');
    if (region) region.innerHTML = feedRanking(region.dataset.feed, locale === 'en' ? 1 : 0);
  })
  .catch(() => { /* Source links and paper tables remain usable offline. */ });
readRoute();
if (publicSite) {
  try {
    const embedded = $('#public-snapshot');
    content = embedded ? JSON.parse(embedded.textContent) : await fetchArchive('./data/content.json');
    blogPosts = content.blogPosts || [];
    loading = false;
    render();
  } catch {
    showStartupError();
  }
} else {
  try {
    const response = await fetch('/data/blog-posts.json', { signal: AbortSignal.timeout(4000) });
    if (response.ok) blogPosts = (await response.json()).posts || [];
  } catch { /* The blog remains available with an empty state if its archive is offline. */ }
  await refresh(true);
  const closeLiveRevisions = subscribeToContentRevisions({
    getRevision: () => contentRevision,
    onChange: () => refresh(),
    onStatus: status => {
      liveStatus = status;
      updateLiveRefresh();
    }
  });
  window.addEventListener('beforeunload', closeLiveRevisions, { once: true });
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);
  setInterval(async () => {
    if (!writable || sync.state !== 'running' || document.hidden) return;
    try { const previous = sync.state; const response = await fetch('/api/sync'); if (!response.ok) return; sync = await response.json(); renderSync(); if (previous === 'running' && sync.state !== 'running') await refresh(); } catch { /* The next poll retries without losing current content. */ }
  }, 2000);
}

if (state.collectedFrom || state.collectedThrough) {
  requestAnimationFrame(focusCollectionResults);
} else if (state.view === 'overview' && state.category !== 'all') {
  requestAnimationFrame(() => $('.technology-map')?.scrollIntoView({ block: 'start' }));
}
