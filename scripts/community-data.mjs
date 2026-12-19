import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';

export async function communityData(root) {
  const log = execFileSync('git', ['log', '-25', '--format=%H%x09%as%x09%s', 'HEAD'], {
    cwd: root, encoding: 'utf8',
  }).trim();
  const changes = log.split('\n').filter(Boolean).map(line => line.split('\t'));
  return { changes };
}

export async function writeCommunityData(output, root) {
  await writeFile(output, JSON.stringify(await communityData(root)) + '\n');
}
