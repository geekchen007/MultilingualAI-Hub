import { createReadStream } from 'node:fs';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { createZstdDecompress } from 'node:zlib';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { extractReferences, visibleMessage } from './history-core.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const configFile = path.join(root, '.local/history-config.json');
const defaults = {
  sessionRoots: [path.join(os.homedir(), '.codex/sessions'), path.join(os.homedir(), '.codex/archived_sessions')],
  noteRoots: [path.join(os.homedir(), 'Documents/Obsidian Vault'), path.join(os.homedir(), '.codex/sessions'), path.join(os.homedir(), '.codex/.chatgpt-projects')],
  chatgptExports: [],
};
await mkdir(path.join(root, '.local'), { recursive: true });
let config;
try { config = JSON.parse((await readFile(configFile, 'utf8')).replace(/^\uFEFF/u, '')); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  config = defaults;
  await writeFile(configFile, JSON.stringify(config, null, 2));
}
const candidates = new Map();
const provenance = {};
const stats = { sessionFiles: 0, noteFiles: 0, chatgptConversations: 0, visibleMessages: 0, errors: 0, excludedCurrentProject: 0 };
const errors = [];
const hash = value => createHash('sha256').update(value).digest('hex').slice(0, 16);

async function* files(directory, pattern) {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { errors.push({ directory, error: error.code }); return; }
  for (const entry of entries) {
    if (entry.name.startsWith('.') || ['node_modules', 'Excalidraw'].includes(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* files(target, pattern);
    else if (pattern.test(entry.name)) yield target;
  }
}

function add(text, location, sourceType, timestamp, hint = '') {
  const references = extractReferences(text, hint);
  for (const reference of references) {
    const sourceId = hash(location.file);
    provenance[sourceId] ||= { file: location.file, sourceType };
    const date = /^\d{4}-\d{2}-\d{2}/u.exec(timestamp || '')?.[0] || null;
    let item = candidates.get(reference.id);
    if (!item) {
      item = { ...reference, categories: [], sources: [], lastSeen: date, occurrences: 0 };
      candidates.set(reference.id, item);
    }
    if (reference.title && (!item.title || reference.title.length > item.title.length)) item.title = reference.title;
    item.categories = [...new Set([...item.categories, ...reference.categories])];
    if (!item.sources.some(source => source.id === sourceId)) item.sources.push({ id: sourceId, type: sourceType });
    if (date && (!item.lastSeen || date > item.lastSeen)) item.lastSeen = date;
    item.occurrences++;
  }
}

for (const directory of config.sessionRoots) {
  for await (const file of files(directory, /\.jsonl(?:\.zst)?$/u)) {
    stats.sessionFiles++;
    try {
      const input = createReadStream(file);
      const stream = file.endsWith('.zst') ? input.pipe(createZstdDecompress()) : input;
      const reader = createInterface({ input: stream, crlfDelay: Infinity });
      let exclude = false;
      let number = 0;
      for await (const line of reader) {
        number++;
        if (!line.trim()) continue;
        let record;
        try { record = JSON.parse(line); } catch { stats.errors++; errors.push({ file, line: number, error: 'INVALID_JSON' }); continue; }
        if (record.type === 'session_meta' && record.payload?.cwd) {
          exclude = path.resolve(record.payload.cwd).toLowerCase() === path.resolve(root).toLowerCase();
          if (exclude) stats.excludedCurrentProject++;
        }
        if (exclude) continue;
        const text = visibleMessage(record);
        if (!text) continue;
        stats.visibleMessages++;
        add(text, { file, line: number }, 'codex', record.timestamp);
      }
    } catch (error) { stats.errors++; errors.push({ file, error: error.code || error.message }); }
    if (stats.sessionFiles % 150 === 0) console.log(`已扫描 ${stats.sessionFiles} 份会话，发现 ${candidates.size} 个唯一论文入口。`);
  }
}
for (const directory of config.noteRoots) {
  for await (const file of files(directory, /\.md$/u)) {
    stats.noteFiles++;
    try {
      const text = await readFile(file, 'utf8');
      // Filenames are used only to infer direction, never copied to public data.
      add(text, { file }, 'note', /\d{4}-\d{2}-\d{2}/u.exec(path.basename(file))?.[0], path.relative(directory, file));
    } catch (error) { stats.errors++; errors.push({ file, error: error.code }); }
  }
}
for (const file of config.chatgptExports || []) {
  const conversations = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/u, ''));
  if (!Array.isArray(conversations)) throw new Error('ChatGPT 导出必须是 conversations.json 数组。');
  for (const conversation of conversations) {
    stats.chatgptConversations++;
    for (const node of Object.values(conversation.mapping || {})) {
      const message = node.message;
      if (!['user', 'assistant'].includes(message?.author?.role)) continue;
      const text = (message.content?.parts || []).filter(part => typeof part === 'string').join('\n');
      const date = message.create_time ? new Date(message.create_time * 1000).toISOString() : null;
      add(text, { file: `${file}#${conversation.id}` }, 'chatgpt-export', date);
    }
  }
}
const output = [...candidates.values()];
await writeFile(path.join(root, '.local/history-candidates.json'), JSON.stringify({ generatedAt: new Date().toISOString(), stats, candidates: output }, null, 2));
await writeFile(path.join(root, '.local/history-provenance.json'), JSON.stringify({ provenance, errors }, null, 2));
console.log(JSON.stringify({ ...stats, uniquePaperLinks: output.length, categorized: output.filter(item => item.categories.length).length, titled: output.filter(item => item.title).length, missingRoots: errors.filter(item => item.directory).length }, null, 2));
