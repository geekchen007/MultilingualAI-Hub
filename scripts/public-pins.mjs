import { readFile, writeFile } from 'node:fs/promises';
import { safeUrl } from '../core.mjs';

const pinFile = new URL('../data/public-pins.json', import.meta.url);

export async function readPublicPins() {
  const pins = JSON.parse(await readFile(pinFile, 'utf8'));
  if (!Array.isArray(pins) || pins.some(id => typeof id !== 'string' || !id.trim())) {
    throw new Error('Public pins must be an array of item IDs');
  }
  return [...new Set(pins)];
}

function normalizedUrl(value) {
  return safeUrl(value).split('#')[0].replace(/\/$/u, '');
}

export function changePins(pins, items, action, target) {
  if (action !== 'pin' && action !== 'unpin') throw new Error('Unknown action');
  const input = target.trim();
  const url = normalizedUrl(input);
  const matches = items.filter(item => item.id === input || (url && normalizedUrl(item.url) === url));
  if (matches.length > 1) throw new Error('This link matches multiple items. Use the archive item ID.');
  const id = matches[0]?.id || (action === 'unpin' && pins.includes(input) ? input : '');
  if (!id) throw new Error('Item is missing from the public archive');
  const rest = pins.filter(pin => pin !== id);
  return action === 'pin' ? [id, ...rest] : rest;
}

export async function readPublishedArchive() {
  const url = process.env.PUBLIC_ARCHIVE_URL
    || 'https://geekchen007.github.io/MultilingualAI-Hub/data/content.json';
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(18000) });
  if (!response.ok) throw new Error(`Public archive returned HTTP ${response.status}`);
  const snapshot = await response.json();
  if (!Array.isArray(snapshot.items) || (!snapshot.items.length && snapshot.source !== 'Multilingual Frontier Insights')) {
    throw new Error('Public archive is invalid');
  }
  return snapshot;
}

if (import.meta.main) {
  const snapshot = await readPublishedArchive();
  const pins = changePins(await readPublicPins(), snapshot.items, process.env.PIN_ACTION, process.env.PIN_TARGET || '');
  await writeFile(pinFile, JSON.stringify(pins, null, 2) + '\n');
}
