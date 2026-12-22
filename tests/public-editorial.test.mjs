import assert from 'node:assert/strict';
import test from 'node:test';
import { applyEditorial, changeEditorial } from '../scripts/public-editorial.mjs';
import { selectItems } from '../core.mjs';
import { paperSummary } from '../paper-summary.mjs';

const paper = { id: 'paper:a', kind: 'paper', url: 'https://arxiv.org/abs/2612.32416', title: 'Original' };
const mirror = { ...paper, id: 'other:a', url: 'https://arxiv.org/pdf/2612.32416v2', title: 'Reimported' };

test('editorial changes survive fresh source records and suppress a deleted paper across reimports', () => {
  const edited = changeEditorial([], paper, 'edit', { title: ' Corrected ', summary: 'Updated description' });
  const first = applyEditorial([paper], edited)[0];
  assert.equal(first.title, 'Corrected');
  assert.equal(first.titleEn, 'Corrected');
  assert.equal(first.editorialSummary, 'Updated description');
  assert.equal(paperSummary(first, 'en').text, 'Updated description');
  assert.deepEqual(selectItems([first], { query: 'Updated description' }), [first]);
  assert.equal(applyEditorial([mirror], edited)[0].title, 'Corrected');
  const removed = changeEditorial(edited, first, 'delete');
  assert.deepEqual(applyEditorial([paper, mirror], removed), []);
});

test('editorial writes reject changes to source IDs, unsafe links and invalid dates', () => {
  assert.throws(() => changeEditorial([], paper, 'edit', { id: 'other:a' }), /Unsupported field/u);
  assert.throws(() => changeEditorial([], paper, 'edit', { url: 'javascript:alert(1)' }), /HTTP/u);
  assert.throws(() => changeEditorial([], paper, 'edit', { date: '2026-02-31' }), /date/u);
});
