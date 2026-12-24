import { ZONES, buildAdminView } from './public-admin-sections.mjs';

const $ = id => document.getElementById(id);
const types = { paper: '论文', project: '项目', news: '新闻' };
const zoneLabels = Object.fromEntries(ZONES.map(zone => [zone.id, zone.label]));
const PAGE_SIZE = 30;
const savedMessage = '已保存，更新会在网站发布完成后对所有访客生效。';

let items = [];
let pinned = [];
let editing;
let originalFields;
let activeZone = 'all';
let query = '';
let view = buildAdminView([], [], '');
const limits = new Map();

async function api(path, data) {
  const response = await fetch(path, data ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  } : {});
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.message), { status: response.status });
  return result;
}

function button(label, action, id, className = '') {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = label;
  control.dataset.action = action;
  control.dataset.id = id;
  if (className) control.className = className;
  return control;
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url : null;
  } catch { return null; }
}

function summaryOf(item) {
  return String(item.editorialSummary ?? (item.summaryZh || item.summaryEn || item.summary || '')).trim();
}

function renderRow(item, { showKind, rank }) {
  const row = document.createElement('li');
  row.className = 'item';

  const main = document.createElement('div');
  main.className = 'item-main';
  const heading = document.createElement('div');
  heading.className = 'item-heading';
  const title = document.createElement('strong');
  title.textContent = item.titleZh || item.title;
  heading.append(title);
  if (rank !== undefined) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = `推荐 #${rank + 1}`;
    heading.append(badge);
  } else if (view.pinRank.has(item.id)) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = '已推荐';
    heading.append(badge);
  }
  main.append(heading);

  const summary = summaryOf(item);
  if (summary) {
    const description = document.createElement('p');
    description.className = 'item-summary';
    description.textContent = summary;
    main.append(description);
  }

  const meta = document.createElement('div');
  meta.className = 'item-meta';
  if (showKind) {
    const kind = document.createElement('span');
    kind.textContent = types[item.kind] || item.kind;
    meta.append(kind);
  }
  if (item.date) {
    const date = document.createElement('span');
    date.textContent = item.date;
    meta.append(date);
  }
  const id = document.createElement('span');
  id.className = 'item-id';
  id.textContent = item.id;
  meta.append(id);
  const link = safeUrl(item.url);
  if (link) {
    const anchor = document.createElement('a');
    anchor.href = link.href;
    anchor.target = '_blank';
    anchor.rel = 'noopener';
    anchor.textContent = '打开原文';
    meta.append(anchor);
  }
  main.append(meta);

  const actions = document.createElement('div');
  actions.className = 'item-actions';
  const actionsFor = item.id;
  actions.append(button('编辑', 'edit', actionsFor));
  const pinnedIndex = view.pinRank.get(actionsFor);
  if (pinnedIndex !== undefined) {
    if (pinnedIndex > 0) actions.append(button('移到首位', 'pin', actionsFor));
    actions.append(button('取消推荐', 'unpin', actionsFor));
  } else {
    actions.append(button('推荐置顶', 'pin', actionsFor));
  }
  actions.append(button('删除', 'delete', actionsFor, 'danger'));
  row.append(main, actions);
  return row;
}

function renderZone(key, list) {
  const zone = document.createElement('section');
  zone.className = 'zone';
  zone.dataset.zone = key;

  const header = document.createElement('header');
  header.className = 'zone-head';
  const heading = document.createElement('h2');
  heading.textContent = zoneLabels[key];
  const count = document.createElement('span');
  count.className = 'zone-count';
  count.textContent = String(list.length);
  heading.append(count);
  header.append(heading);

  const total = view.totals[key];
  if (view.query) {
    const note = document.createElement('span');
    note.className = 'zone-meta';
    note.textContent = `匹配 ${list.length} / 共 ${total} 条`;
    header.append(note);
  }
  zone.append(header);

  if (key === 'pinned' && activeZone === 'all') {
    const note = document.createElement('p');
    note.className = 'zone-note';
    note.textContent = '推荐条目同时保留在各自分区；排在前面的会优先展示在公开站。';
    zone.append(note);
  }

  if (!list.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = key === 'pinned' && !view.query
      ? '还没有推荐内容。可在其他分区点击「推荐置顶」。'
      : '没有匹配的公开条目。';
    zone.append(empty);
    return zone;
  }

  const limit = limits.get(key) ?? PAGE_SIZE;
  const listElement = document.createElement('ul');
  listElement.className = 'item-list';
  list.forEach((item, index) => {
    if (index >= limit) return;
    listElement.append(renderRow(item, {
      showKind: key === 'pinned' || activeZone === 'all',
      rank: key === 'pinned' ? index : undefined,
    }));
  });
  zone.append(listElement);

  if (list.length > limit) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'more';
    more.dataset.action = 'more';
    more.dataset.zone = key;
    const remaining = list.length - limit;
    more.textContent = `再显示 ${Math.min(PAGE_SIZE, remaining)} 条（剩余 ${remaining} 条）`;
    zone.append(more);
  }
  return zone;
}

function renderZones() {
  const keys = activeZone === 'all' ? ['pinned', 'paper', 'project', 'news'] : [activeZone];
  const sections = [];
  for (const key of keys) {
    const list = view.zones[key];
    if (activeZone === 'all') {
      if (key === 'pinned' && !view.pinnedCount) continue;
      if (view.query && !list.length) continue;
    }
    sections.push(renderZone(key, list));
  }
  if (!sections.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = '没有匹配的公开条目。';
    $('zones').replaceChildren(empty);
    return;
  }
  $('zones').replaceChildren(...sections);
}

function updateOverview() {
  for (const control of $('overview').querySelectorAll('[data-zone]')) {
    const zone = control.dataset.zone;
    control.setAttribute('aria-pressed', String(zone === activeZone));
    control.querySelector('.stat-value').textContent = String(view.totals[zone]);
  }
}

function updateNote() {
  $('result-note').textContent = view.query
    ? `关键词“${view.query}”匹配 ${view.matchingCount} 条 · 共 ${view.totals.all} 条`
    : `共 ${view.totals.all} 条公开内容 · ${view.pinnedCount} 条KUN推荐`;
}

function render() {
  view = buildAdminView(items, pinned, query);
  updateOverview();
  updateNote();
  renderZones();
}

async function refresh(message) {
  try {
    const state = await api('/api/items');
    items = state.items;
    pinned = state.pinned || [];
    $('login').hidden = true;
    $('workspace').hidden = $('logout').hidden = false;
    $('status').textContent = message || `共有 ${items.length} 条公开内容`;
    render();
  } catch (error) {
    $('login').hidden = error.status !== 401;
    $('workspace').hidden = $('logout').hidden = true;
    $('status').textContent = error.message;
  }
}

$('search').addEventListener('input', event => {
  query = event.target.value;
  limits.clear();
  render();
});
$('overview').addEventListener('click', event => {
  const control = event.target.closest('[data-zone]');
  if (!control) return;
  activeZone = control.dataset.zone;
  limits.clear();
  render();
});
$('cancel').addEventListener('click', () => $('editor').close());
$('logout').addEventListener('click', async () => {
  try { await api('/api/logout', {}); await refresh(); }
  catch (error) { $('status').textContent = error.message; }
});
$('zones').addEventListener('click', async event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, id } = control.dataset;
  if (action === 'more') {
    const zone = control.dataset.zone;
    limits.set(zone, (limits.get(zone) ?? PAGE_SIZE) + PAGE_SIZE);
    renderZones();
    return;
  }
  const item = items.find(entry => entry.id === id);
  if (!item) return;
  if (action === 'edit') {
    editing = id;
    const fields = $('edit-form').elements;
    fields.title.value = item.titleZh || item.title;
    fields.summary.value = summaryOf(item);
    fields.date.value = item.date || '';
    fields.url.value = item.url;
    originalFields = Object.fromEntries(new FormData($('edit-form')));
    $('edit-error').textContent = '';
    $('editor-title').textContent = `编辑${types[item.kind] || ''}条目`;
    $('editor').showModal();
    return;
  }
  if (action === 'delete' && !confirm(`从公开站删除「${item.titleZh || item.title}」？后续采集也会跳过这个条目。`)) return;
  control.disabled = true;
  try { await api('/api/items', { action, id }); await refresh(savedMessage); }
  catch (error) { $('status').textContent = error.message; }
  finally { control.disabled = false; }
});

$('edit-form').addEventListener('submit', async event => {
  event.preventDefault();
  const control = event.submitter;
  const fields = Object.fromEntries([...new FormData(event.target)]
    .filter(([name, value]) => value !== originalFields[name]));
  if (!Object.keys(fields).length) { $('editor').close(); return; }
  control.disabled = true;
  $('edit-error').textContent = '';
  try {
    await api('/api/items', { action: 'edit', id: editing, fields });
    $('editor').close();
    await refresh(savedMessage);
  } catch (error) { $('edit-error').textContent = error.message; }
  finally { control.disabled = false; }
});

await refresh();
