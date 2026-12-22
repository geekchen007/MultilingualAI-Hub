import { readFile } from 'node:fs/promises';
import { safeUrl } from '../core.mjs';
import { paperIdentity } from './history-core.mjs';

const editableFields = new Map([['title', 500], ['summary', 4000], ['date', 10], ['url', 2048]]);

function sourceKey(item) {
  const source = item.editorialSourceUrl || item.url;
  if (item.kind === 'paper') {
    const paper = paperIdentity(source);
    if (paper) return `paper:${paper.id}`;
  }
  if (item.kind === 'project' && item.repository) return `project:${item.repository.toLowerCase()}`;
  const url = safeUrl(source);
  return url ? `${item.kind}:${url.split('#')[0].replace(/\/$/u, '')}` : '';
}

function validateFields(fields) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new Error('Invalid editorial fields');
  const updates = [];
  for (const [key, value] of Object.entries(fields)) {
    if (!editableFields.has(key)) throw new Error(`Unsupported field: ${key}`);
    if (typeof value !== 'string' || value.length > editableFields.get(key)) throw new Error(`Invalid ${key}`);
    const text = value.trim();
    if (key === 'title' && !text) throw new Error('Title is required');
    if (key === 'url' && !safeUrl(text)) throw new Error('An HTTP or HTTPS link is required');
    if (key === 'date' && text) {
      const parsed = new Date(text);
      if (!/^\d{4}-\d{2}-\d{2}$/u.test(text) || !Number.isFinite(parsed.valueOf())
        || parsed.toISOString().slice(0, 10) !== text) throw new Error('Invalid publication date');
    }
    updates.push([key, text]);
  }
  return Object.fromEntries(updates);
}

export async function readEditorial() {
  const entries = JSON.parse(await readFile(new URL('../data/public-editorial.json', import.meta.url), 'utf8'));
  if (!Array.isArray(entries)) throw new Error('Editorial decisions must be an array');
  for (const entry of entries) {
    if (typeof entry.id !== 'string' || typeof entry.source !== 'string' || typeof entry.hidden !== 'boolean') {
      throw new Error('Invalid editorial decision');
    }
    validateFields(entry.fields);
  }
  return entries;
}

export function changeEditorial(entries, item, action, fields = {}) {
  if (!['paper', 'project', 'news'].includes(item?.kind) || typeof item.id !== 'string') {
    throw new Error('Only public papers, projects, and news can be edited');
  }
  if (!['edit', 'delete'].includes(action)) throw new Error('Unknown editorial action');
  const source = sourceKey(item);
  const sameItem = entry => entry.id === item.id || (source && entry.source === source);
  const previous = entries.find(sameItem);
  const updated = {
    id: previous?.id || item.id,
    source,
    hidden: action === 'delete' || Boolean(previous?.hidden),
    fields: { ...previous?.fields, ...(action === 'edit' ? validateFields(fields) : {}) },
  };
  return [...entries.filter(entry => !sameItem(entry)), updated];
}

export function applyEditorial(items, entries) {
  if (!entries.length) return items;
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const bySource = new Map(entries.filter(entry => entry.source).map(entry => [entry.source, entry]));
  return items.flatMap(item => {
    const entry = byId.get(item.id) || bySource.get(sourceKey(item));
    if (!entry) return [item];
    if (entry.hidden) return [];
    const { title, summary, date, url } = entry.fields;
    return [{
      ...item,
      ...(title === undefined ? {} : { title, titleZh: title, titleEn: title }),
      ...(summary === undefined ? {} : { editorialSummary: summary }),
      ...(date === undefined ? {} : { date }),
      ...(url === undefined ? {} : {
        url, editorialSourceUrl: item.editorialSourceUrl || item.url,
        ...(item.paperUrl === item.url ? { paperUrl: url } : {}),
        ...(item.codeUrl === item.url ? { codeUrl: url } : {}),
      }),
    }];
  });
}
