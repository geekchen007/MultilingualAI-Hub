import assert from 'node:assert/strict';
import test from 'node:test';
import { readSaved, writeSaved } from '../browser-saved.mjs';

test('browser favorites persist, deduplicate and can be removed', () => {
  const storage = new Map([['lingua-saved-v1', '["paper:a",null,"paper:a"]']]);
  const browser = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
  assert.deepEqual(readSaved(browser), ['paper:a']);
  assert.deepEqual(writeSaved(browser, ['paper:a', 'news:b'], true), ['paper:a', 'news:b']);
  assert.deepEqual(writeSaved(browser, ['paper:a'], false), ['news:b']);
  assert.deepEqual(readSaved(browser), ['news:b']);
  storage.set('lingua-saved-v1', '{broken');
  assert.deepEqual(readSaved(browser), []);
});
