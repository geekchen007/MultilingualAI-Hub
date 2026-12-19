import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson, writeJson } from '../storage.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

export async function enrichProjects({ force = false, fetcher = fetch } = {}) {
  const data = await readJson(path.join(root, 'data/content.json'), { items: [] });
  const file = path.join(root, 'data/project-metadata.json');
  const cache = await readJson(file, {});
  const repositories = [...new Set(data.items.map(item => item.repository).filter(repo => /^[\w.-]+\/[\w.-]+$/u.test(repo)))];
  const warnings = [];
  let updated = 0;
  const ownerCache = new Map();
  const pending = repositories.filter(repository => force || !cache[repository]?.observedAt || Date.now() - Date.parse(cache[repository].observedAt) >= 6 * 3600000);
  for (const repository of pending.slice(0, 20)) {
    const previous = cache[repository];
    if (!force && previous?.observedAt && Date.now() - Date.parse(previous.observedAt) < 6 * 3600000) continue;
    try {
      const response = await fetcher(`https://api.github.com/repos/${repository}`, { signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Multilingual-Foresight-System', Accept: 'application/vnd.github+json' } });
      if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`);
      const value = await response.json();
      const observedAt = new Date().toISOString();
      const observations = [...(previous?.observations || []), { at: observedAt, stars: value.stargazers_count }].slice(-60);
      const baseline = observations.filter(item => Date.parse(item.at) <= Date.now() - 7 * 86400000).at(-1);
      let ownerName = previous?.ownerName || value.owner?.login;
      let ownerProfileSource = previous?.ownerProfileSource || null;
      if (value.owner?.login && !ownerCache.has(value.owner.login)) {
        try {
          const profile = await fetcher(`https://api.github.com/users/${value.owner.login}`, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'Multilingual-Foresight-System' } });
          if (profile.ok) {
            const owner = await profile.json();
            ownerCache.set(value.owner.login, owner.name || owner.login);
            ownerProfileSource = value.owner.html_url;
          }
        } catch { /* Repository metrics remain useful if the owner profile is unavailable. */ }
      }
      ownerName = ownerCache.get(value.owner?.login) || ownerName;
      cache[repository] = {
        stars: value.stargazers_count, forks: value.forks_count,
        openIssues: value.open_issues_count, archived: value.archived,
        pushedAt: value.pushed_at, createdAt: value.created_at,
        license: value.license?.spdx_id === 'NOASSERTION' ? null : value.license?.spdx_id || null,
        licenseUrl: value.license ? `${value.html_url}/blob/${value.default_branch}/LICENSE` : null,
        descriptionEn: value.description || null, language: value.language || null,
        owner: value.owner?.login, ownerName, ownerType: value.owner?.type,
        ownerUrl: value.owner?.html_url, ownerProfileSource,
        homepage: value.homepage || null, observedAt, observations,
        stars7d: baseline ? value.stargazers_count - baseline.stars : null,
        sourceUrl: `https://api.github.com/repos/${repository}`,
      };
      updated++;
      await writeJson(file, cache);
    } catch (error) { warnings.push({ source: 'github', repository, message: error.message }); }
  }
  return { updated, warnings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await enrichProjects({ force: process.argv.includes('--force') })));
}
