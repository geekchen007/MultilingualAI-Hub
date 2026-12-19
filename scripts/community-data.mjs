import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';

export async function communityData(root) {
  const log = execFileSync('git', ['log', '-25', '--format=%H%x09%as%x09%s', 'HEAD'], {
    cwd: root, encoding: 'utf8',
  }).trim();
  const changes = log.split('\n').filter(Boolean).map(line => line.split('\t'));
  const visitors = {};
  let visitorsAvailable = false;
  try {
    const url = new URL('https://api.github.com/search/issues');
    url.searchParams.set('q', 'repo:geekchen007/MultilingualAI-Hub is:issue "[Visitor]" in:title');
    url.searchParams.set('per_page', '100');
    const token = process.env.PUBLIC_GITHUB_TOKEN;
    const headers = token ? { Authorization: 'Bearer ' + token } : {};
    const seen = new Set();
    let visitorCount = 0;
    const signal = AbortSignal.timeout(5000);
    for (let page = 1; page <= 10; page++) {
      url.searchParams.set('page', String(page));
      const response = await fetch(url, { headers, signal });
      if (!response.ok) throw new Error('GitHub HTTP ' + response.status);
      const result = await response.json();
      if (result.incomplete_results || result.total_count > 1000) throw new Error('Incomplete visitor census');
      for (const issue of result.items) {
        const code = /^\[Visitor\] (AF|AS|EU|NA|SA|OC)$/u.exec(issue.title)?.[1];
        const user = issue.user?.id;
        if (!code || !user || seen.has(user)) continue;
        seen.add(user);
        visitors[code] = (visitors[code] || 0) + 1;
        visitorCount++;
      }
      if (result.items.length < 100) break;
    }
    visitorsAvailable = true;
    console.log('Public visitor check-ins:', visitorCount);
  } catch (error) {
    console.warn('Visitor data unavailable:', error.message);
  }
  return { changes, visitors, visitorsAvailable };
}

export async function writeCommunityData(output, root) {
  await writeFile(output, JSON.stringify(await communityData(root)) + '\n');
}
