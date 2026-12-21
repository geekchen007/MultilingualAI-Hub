import { communityData } from './scripts/community-data.mjs';
import { categories } from './core.mjs';
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LibraryStore } from './library-store.mjs';
import { SyncManager } from './sync-manager.mjs';
import { readJson } from './storage.mjs';
import { ContentStore } from './content-store.mjs';

const root = fileURLToPath(new URL('./', import.meta.url));
const directory = process.env.LINGUA_STATE_DIR || path.join(root, '.local');
const port = Number(process.env.PORT || 4173);
const store = new LibraryStore(directory);
const contentFile = process.env.LINGUA_CONTENT_FILE || path.join(root, 'data/content.json');
const contentStore = new ContentStore(contentFile);
let localCommunity;
let lastContentRevision = '';
const sync = new SyncManager(directory, progress => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, ['scripts/sync-worker.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let buffer = '';
  let result;
  let errors = '';
  const timeout = setTimeout(() => child.kill(), 180000);
  child.stdout.on('data', chunk => {
    buffer += chunk;
    const lines = buffer.split('\n'); buffer = lines.pop();
    for (const line of lines) {
      try { const message = JSON.parse(line); if (message.phase) progress(message.phase); if (message.result) result = message.result; }
      catch { /* The importer also emits human-readable progress lines. */ }
    }
  });
  child.stderr.on('data', chunk => { errors = (errors + chunk).slice(-12000); });
  child.once('error', error => { clearTimeout(timeout); reject(error); });
  child.once('close', async code => {
    clearTimeout(timeout);
    if (code === 0 && result) resolve(result);
    else {
      if (errors) await writeFile(path.join(directory, 'sync-last-error.log'), errors).catch(() => {});
      reject(new Error('sync_worker_failed'));
    }
  });
}));
await sync.init();
try { lastContentRevision = (await contentStore.revision()).revision; }
catch { /* The content error is reported when a client requests content. */ }
const mime = { '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
const publicFiles = new Set(['index.html', 'blog-index.mjs', 'public-blog-client.mjs', 'community.html', 'community.css', 'community.mjs', 'site-palette.css', 'reading.css', 'home-overview.mjs', 'omni-system.mjs', 'paper-summary.mjs', 'subpage.css', 'subpage-header.mjs', 'subpage-theme.js', 'paper-trends.mjs', 'data/community.json', 'styles.css', 'observatory.css', 'atmosphere.css', 'app.mjs', 'core.mjs', 'i18n.mjs', 'icons.mjs', 'technical-maps.mjs', 'research.mjs', 'data/leaderboards.json', 'docs/technical-maps/edit.excalidraw', ...categories.map(({ id }) => `docs/technical-maps/${id}-timeline.excalidraw`), 'live-client.mjs', 'favicon.svg', 'data/content.json', 'data/blog-posts.json', 'vendor/marked.mjs', 'data/SOURCE-LICENSE.txt', 'data/SOURCE-NOTICE.md']);
const headers = {
  'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
};
const json = (response, status, value) => { response.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8' }); response.end(JSON.stringify(value)); };
async function body(request) {
  let text = '';
  for await (const chunk of request) { text += chunk; if (Buffer.byteLength(text) > 65536) throw new Error('body_too_large'); }
  return JSON.parse(text);
}
const eventClients = new Set();
const legacyErrorCodes = new Set(['invalid_action', 'invalid_ids', 'invalid_note', 'invalid_value', 'invalid_settings', 'body_too_large']);

function sendRevision(response, snapshot) {
  response.write(`event: revision\ndata: ${JSON.stringify({ revision: snapshot.revision, updatedAt: snapshot.updatedAt })}\n\n`);
}

function broadcastRevision(snapshot) {
  for (const client of eventClients) {
    try { sendRevision(client, snapshot); }
    catch { eventClients.delete(client); }
  }
}

async function openEventStream(request, response) {
  const snapshot = await contentStore.revision();
  response.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
    'X-Content-Type-Options': 'nosniff'
  });
  response.flushHeaders();
  sendRevision(response, snapshot);
  eventClients.add(response);
  request.on('close', () => eventClients.delete(response));
}

const server = http.createServer(async (request, response) => {
  try {
    const host = new URL(`http://${request.headers.host || 'localhost'}`);
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(host.hostname)) { json(response, 403, { error: 'invalid_host' }); return; }
    const url = new URL(request.url, host);
    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'GET' && url.pathname === '/api/events') {
        await openEventStream(request, response); return;
      }
      if (request.method === 'GET' && url.pathname === '/api/library') {
        const snapshot = await contentStore.readSnapshot();
        json(response, 200, {
          content: snapshot.data,
          contentRevision: snapshot.revision,
          contentUpdatedAt: snapshot.updatedAt,
          library: await store.read(),
          sync: sync.status,
          version: '1.1'
        }); return;
      }
      if (request.method === 'GET' && url.pathname === '/api/sync') { json(response, 200, sync.status); return; }
      if (request.method !== 'POST') { json(response, 405, { error: 'method_not_allowed' }); return; }
      if (request.headers.origin && request.headers.origin !== host.origin) { json(response, 403, { error: 'invalid_origin' }); return; }
      if (!(request.headers['content-type'] || '').startsWith('application/json')) { json(response, 415, { error: 'json_required' }); return; }
      const operation = await body(request);
      if (url.pathname === '/api/sync') { sync.start().catch(() => {}); json(response, 202, sync.status); return; }
      if (url.pathname === '/api/actions') {
        if (operation.action !== 'settings') {
          const data = await readJson(path.join(root, 'data/content.json'), { items: [] });
          const current = await store.read();
          const ids = new Set([...data.items.map(item => item.id), ...Object.keys(current.deleted)]);
          if (!Array.isArray(operation.ids) || operation.ids.some(id => !ids.has(id))) { json(response, 400, { error: 'unknown_item' }); return; }
        }
        json(response, 200, await store.apply(operation)); return;
      }
      json(response, 404, { error: 'not_found' }); return;
    }
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { Allow: 'GET, HEAD' }); response.end(); return; }
    if (['/archive', '/archive/'].includes(url.pathname)) {
      const snapshot = await contentStore.readSnapshot();
      response.writeHead(200, {
        ...headers,
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'inline; filename="multilingual-foresight-archive.json"'
      });
      response.end(request.method === 'HEAD' ? undefined : `${JSON.stringify(snapshot.data, null, 2)}\n`);
      return;
    }
    const relative = decodeURIComponent(url.pathname).replace(/^\//u, '') || 'index.html';
    if (relative === 'data/community.json') {
      localCommunity ??= communityData(root);
      const data = await localCommunity;
      response.writeHead(200, { 'Content-Type': mime['.json'] });
      response.end(JSON.stringify(data));
      return;
    }
    if (!publicFiles.has(relative)) { response.writeHead(404); response.end('Not found'); return; }
    const bytes = await readFile(path.join(root, relative));
    response.writeHead(200, { ...headers, 'Content-Type': mime[path.extname(relative)] || 'application/octet-stream' });
    response.end(request.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    if (response.headersSent) {
      response.end();
      return;
    }
    const knownCode = error.code === 'invalid_content' ? error.code : legacyErrorCodes.has(error.message) ? error.message : null;
    const status = error.code === 'ENOENT' ? 404 : 400;
    json(response, status, {
      error: error instanceof SyntaxError ? 'invalid_json' : knownCode || 'request_failed'
    });
  }
});

const contentWatcher = setInterval(async () => {
  try {
    const current = await contentStore.revision();
    if (current.revision !== lastContentRevision) {
      lastContentRevision = current.revision;
      broadcastRevision(current);
    }
  } catch { /* Temporary partial/absent files are retried on the next signature check. */ }
}, 250);
contentWatcher.unref();
const eventHeartbeat = setInterval(() => {
  for (const client of eventClients) {
    try { client.write(': ping\n\n'); }
    catch { eventClients.delete(client); }
  }
}, 15000);
eventHeartbeat.unref();

let checking = false;
async function checkSchedule() {
  if (checking || sync.pending) return;
  checking = true;
  try {
    const { settings } = await store.read();
    const last = Date.parse(sync.status.finishedAt || sync.status.lastSuccessAt || 0) || 0;
    if (settings.autoSync && Date.now() - last >= settings.intervalMinutes * 60000) sync.start().catch(() => {});
  } finally { checking = false; }
}
let timer;
let initial;
if (process.env.LINGUA_SYNC_DISABLED !== '1') {
  timer = setInterval(() => checkSchedule().catch(() => {}), 30000); timer.unref();
  initial = setTimeout(() => checkSchedule().catch(() => {}), 10000); initial.unref();
}
server.on('close', () => {
  clearInterval(timer);
  clearTimeout(initial);
  clearInterval(contentWatcher);
  clearInterval(eventHeartbeat);
  for (const client of eventClients) client.end();
  eventClients.clear();
});
server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? `Port ${port} is in use. Set PORT=4174 or stop the previous server.` : error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`多语言前沿洞察 · Multilingual Frontier Insights\nLocal: http://127.0.0.1:${server.address().port}\nCtrl+C to stop. Automatic sync runs while this server is open.`));
