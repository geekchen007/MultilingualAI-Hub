const $ = id => document.getElementById(id);
const types = { paper: '论文', project: '项目', news: '新闻' };
let items = [];
let pinned = new Set();
let editing;
let originalFields;

async function api(path, data) {
  const response = await fetch(path, data ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  } : {});
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.message), { status: response.status });
  return result;
}

function button(label, action, id) {
  const control = document.createElement('button');
  control.textContent = label;
  control.dataset.action = action;
  control.dataset.id = id;
  return control;
}

function renderItems() {
  const kind = $('kind').value;
  const query = $('search').value.trim().toLowerCase();
  const rows = items.filter(item => (!kind || item.kind === kind)
    && `${item.title} ${item.titleZh || ''} ${item.titleEn || ''} ${item.url} ${item.id}`.toLowerCase().includes(query));
  $('items').replaceChildren(...rows.map(item => {
    const row = document.createElement('li');
    const text = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = item.titleZh || item.title;
    const details = document.createElement('small');
    details.textContent = [types[item.kind], item.date, pinned.has(item.id) && '已推荐', item.url].filter(Boolean).join(' · ');
    text.append(title, details);
    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.append(button('编辑', 'edit', item.id), button('删除', 'delete', item.id), button('推荐置顶', 'pin', item.id));
    if (pinned.has(item.id)) actions.append(button('取消推荐', 'unpin', item.id));
    row.append(text, actions);
    return row;
  }));
  if (!rows.length) {
    const empty = document.createElement('li');
    empty.textContent = '没有匹配的公开条目。';
    $('items').append(empty);
  }
}

async function refresh(message) {
  try {
    const state = await api('/api/items');
    items = state.items;
    pinned = new Set(state.pinned);
    $('login').hidden = true;
    $('workspace').hidden = $('logout').hidden = false;
    $('status').textContent = message || `共有 ${items.length} 条公开内容`;
    renderItems();
  } catch (error) {
    $('login').hidden = error.status !== 401;
    $('workspace').hidden = $('logout').hidden = true;
    $('status').textContent = error.message;
  }
}

const savedMessage = '已保存，更新会在网站发布完成后对所有访客生效。';
$('search').addEventListener('input', renderItems);
$('kind').addEventListener('change', renderItems);
$('cancel').addEventListener('click', () => $('editor').close());
$('logout').addEventListener('click', async () => {
  try { await api('/api/logout', {}); await refresh(); }
  catch (error) { $('status').textContent = error.message; }
});
$('items').addEventListener('click', async event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, id } = control.dataset;
  const item = items.find(entry => entry.id === id);
  if (!item) return;
  if (action === 'edit') {
    editing = id;
    const fields = $('edit-form').elements;
    fields.title.value = item.titleZh || item.title;
    fields.summary.value = item.editorialSummary ?? (item.summaryZh || item.summaryEn || item.summary || '');
    fields.date.value = item.date || '';
    fields.url.value = item.url;
    originalFields = Object.fromEntries(new FormData($('edit-form')));
    $('edit-error').textContent = '';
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
