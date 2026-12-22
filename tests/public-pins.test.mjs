import assert from 'node:assert/strict';
import test from 'node:test';
import { changePins } from '../scripts/public-pins.mjs';

const items = [
  { id: 'paper:a', url: 'https://example.com/a' },
  { id: 'project:b', url: 'https://example.com/b' },
];

test('public pins can be selected by URL, reordered and removed without duplicates', () => {
  const first = changePins([], items, 'pin', 'https://example.com/a/#details');
  assert.deepEqual(first, ['paper:a']);
  const second = changePins(first, items, 'pin', 'project:b');
  assert.deepEqual(second, ['project:b', 'paper:a']);
  assert.deepEqual(changePins(second, items, 'pin', 'paper:a'), ['paper:a', 'project:b']);
  assert.deepEqual(changePins(second, [], 'unpin', 'project:b'), ['paper:a']);
  assert.throws(() => changePins(first, items, 'pin', 'https://example.com/c'), /public archive/u);
  assert.throws(() => changePins(first, items, 'replace', 'paper:a'), /Unknown action/u);
});
