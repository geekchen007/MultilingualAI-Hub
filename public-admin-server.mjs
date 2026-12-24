import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { applyEditorial, changeEditorial } from './scripts/public-editorial.mjs';
import { changePins } from './scripts/public-pins.mjs';

const repo = 'geekchen007/MultilingualAI-Hub';
const archiveUrl = 'https://geekchen007.github.io/MultilingualAI-Hub/data/content.json';
const files = new Map([
  ['/', ['public-admin.html', 'text/html']],
  ['/admin.mjs', ['public-admin-client.mjs', 'application/javascript']],
  ['/public-admin-sections.mjs', ['public-admin-sections.mjs', 'application/javascript']],
  ['/admin.css', ['public-admin.css', 'text/css']],
]);
const nonce = () => randomBytes(32).toString('base64url');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readAction(request) {
  if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    throw new HttpError(415, '需要 JSON 请求');
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > 16_384) throw new HttpError(413, '提交内容过长');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (value && typeof value.id === 'string' && typeof value.action === 'string') return value;
  } catch { /* Invalid JSON is rejected below. */ }
  throw new HttpError(400, '缺少有效的操作或条目 ID');
}

export function createAdminServer({ origin, clientId, clientSecret, allowUnconfigured = false, ownerId = 9989714, request = fetch }) {
  const base = new URL(origin);
  const secure = base.protocol === 'https:';
  if (base.href !== `${base.origin}/` || base.username || base.password
    || (!secure && !(base.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(base.hostname)))) {
    throw new Error('ADMIN_ORIGIN must be an HTTPS origin or a loopback preview origin');
  }
  const configured = Boolean(clientId && clientSecret);
  if (!configured && !allowUnconfigured) throw new Error('Configure the GitHub App client ID and secret');

  const callback = new URL('/oauth/callback', base).href;
  const cookieName = name => `${secure ? '__Host-' : ''}admin_${name}`;
  const cookie = (name, value, seconds) => `${cookieName(name)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure ? '; Secure' : ''}`;
  const sessions = new Map(); // shortcut: single-instance sessions, use a shared store for multiple instances

  async function remote(url, options = {}) {
    const response = await request(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(15_000) });
    if (!response.ok) {
      const status = [401, 403, 409, 422].includes(response.status) ? response.status : 502;
      throw new HttpError(status, status === 409 || status === 422 ? '保存冲突，请刷新后重试' : `GitHub 或公开归档请求失败（${response.status}）`);
    }
    return response.json();
  }

  const github = (path, token, method = 'GET', payload) => remote(`https://api.github.com${path}`, {
    method,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, ...(payload ? { 'Content-Type': 'application/json' } : {}) },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });
  const filePath = name => `/repos/${repo}/contents/data/${name}`;
  async function readConfig(name, token) {
    const file = await github(`${filePath(name)}?ref=main`, token);
    const entries = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
    if (!Array.isArray(entries)) throw new HttpError(502, '公开站配置格式无效');
    return { ...file, entries };
  }

  return createServer(async (incoming, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'");
    const send = (status, value) => response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(value));
    const redirect = location => response.writeHead(303, { Location: location }).end();
    const cookies = new Map((incoming.headers.cookie || '').split(';').map(pair => pair.trim().split('=', 2)));
    const method = incoming.method;

    try {
      const url = new URL(incoming.url, base);
      if (method === 'GET' && files.has(url.pathname)) {
        const [name, type] = files.get(url.pathname);
        const body = await readFile(new URL(name, import.meta.url));
        return response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` }).end(body);
      }
      if (!configured) throw new HttpError(503, '管理员登录尚在配置中');
      if (method === 'GET' && url.pathname === '/login') {
        const state = nonce();
        const verifier = nonce();
        const params = new URLSearchParams({
          client_id: clientId, redirect_uri: callback, state,
          code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
        });
        response.setHeader('Set-Cookie', cookie('oauth', `${state}.${verifier}`, 600));
        return redirect(`https://github.com/login/oauth/authorize?${params}`);
      }
      if (method === 'GET' && url.pathname === '/oauth/callback') {
        const [state, verifier] = (cookies.get(cookieName('oauth')) || '').split('.');
        response.setHeader('Set-Cookie', cookie('oauth', '', 0));
        const code = url.searchParams.get('code');
        if (!code || !state || !verifier || state !== url.searchParams.get('state')) {
          throw new HttpError(400, '登录已过期，请返回管理页重试');
        }
        const token = await remote('https://github.com/login/oauth/access_token', {
          method: 'POST', headers: { Accept: 'application/json' },
          body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, code,
            redirect_uri: callback, code_verifier: verifier, repository_id: '1502157631' }),
        });
        if (!token.access_token) throw new HttpError(401, 'GitHub 登录失败');
        const user = await github('/user', token.access_token);
        if (user.id !== ownerId) throw new HttpError(403, '只有仓库所有者可以管理站点');

        for (const [id, session] of sessions) if (session.expires <= Date.now()) sessions.delete(id);
        if (sessions.size >= 32) sessions.delete(sessions.keys().next().value);
        const id = nonce();
        const seconds = Math.min(Number(token.expires_in) || 3600, 3600);
        sessions.set(id, { token: token.access_token, expires: Date.now() + seconds * 1000 });
        response.setHeader('Set-Cookie', [cookie('oauth', '', 0), cookie('session', id, seconds)]);
        return redirect('/');
      }

      if (!['/api/items', '/api/logout'].includes(url.pathname)) throw new HttpError(404, '找不到页面');
      const sessionId = cookies.get(cookieName('session'));
      const session = sessions.get(sessionId);
      if (!session || session.expires <= Date.now()) {
        sessions.delete(sessionId);
        throw new HttpError(401, '请用管理员账号登录');
      }
      if (method === 'POST' && incoming.headers.origin !== base.origin) throw new HttpError(403, '请求来源无效');
      if (url.pathname === '/api/logout' && method === 'POST') {
        sessions.delete(sessionId);
        response.setHeader('Set-Cookie', cookie('session', '', 0));
        return send(200, {});
      }
      if (url.pathname !== '/api/items' || !['GET', 'POST'].includes(method)) throw new HttpError(405, '操作方式无效');
      const { token } = session;
      const snapshot = await remote(archiveUrl, { cache: 'no-store' });
      if (method === 'GET') {
        const [editorial, pins] = await Promise.all([readConfig('public-editorial.json', token), readConfig('public-pins.json', token)]);
        return send(200, { items: applyEditorial(snapshot.items, editorial.entries), pinned: pins.entries });
      }

      const { action, id, fields } = await readAction(incoming);
      const item = snapshot.items.find(entry => entry.id === id);
      if (!item) throw new HttpError(404, '找不到公开条目');
      if (!['pin', 'unpin', 'edit', 'delete'].includes(action)) throw new HttpError(400, '未知操作');
      const pinAction = action === 'pin' || action === 'unpin';
      const name = pinAction ? 'public-pins.json' : 'public-editorial.json';
      const current = await readConfig(name, token);
      let next;
      try {
        next = pinAction ? changePins(current.entries, snapshot.items, action, id) : changeEditorial(current.entries, item, action, fields);
      } catch (error) {
        throw new HttpError(400, error.message);
      }
      if (JSON.stringify(next) === JSON.stringify(current.entries)) return send(200, {});
      await github(filePath(name), token, 'PUT', {
        message: `Update public archive (${action})`, branch: 'main', sha: current.sha,
        content: Buffer.from(`${JSON.stringify(next, null, 2)}\n`).toString('base64'),
      });
      return send(200, {});
    } catch (error) {
      if (error instanceof HttpError) return send(error.status, { message: error.message });
      return send(502, { message: '暂时无法访问管理服务，请稍后重试' });
    }
  });
}

if (import.meta.main) {
  const server = createAdminServer({
    origin: process.env.ADMIN_ORIGIN || process.env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:4174',
    allowUnconfigured: process.env.RENDER === 'true' && Boolean(process.env.RENDER_EXTERNAL_URL),
    clientId: process.env.ADMIN_GITHUB_CLIENT_ID, clientSecret: process.env.ADMIN_GITHUB_CLIENT_SECRET,
  });
  server.listen(Number(process.env.PORT || 4174), '0.0.0.0');
}
