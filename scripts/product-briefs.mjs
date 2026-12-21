import { readFile } from 'node:fs/promises';

export async function readProductBriefs() {
  const raw = await readFile(new URL('../data/product-briefs.json', import.meta.url), 'utf8');
  return JSON.parse(raw).map(brief => ({
    ...brief,
    kind: 'news',
    collection: 'product',
    sourceFile: 'local-research/product-briefs.json',
    date: brief.date || brief.archivedOn,
    dateType: brief.date ? 'source-update' : 'research-update',
  }));
}
