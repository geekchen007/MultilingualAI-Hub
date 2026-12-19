import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { categories } from '../core.mjs';
import { technicalMaps } from '../technical-maps.mjs';

test('八个研究方向都有完整的双语技术地图', () => {
  assert.deepEqual(Object.keys(technicalMaps).sort(), categories.map(item => item.id).sort());
  for (const map of Object.values(technicalMaps)) {
    assert.equal(map.title.length, 2);
    assert.equal(map.summary.length, 2);
    assert.equal(map.stages.length, 4);
    assert.equal(map.checks.length, 3);
    for (const stage of map.stages) {
      assert.equal(stage.label.length, 2);
      assert.equal(stage.nodes.length, 4);
      assert.ok(stage.nodes.every(node => node.length === 2 && node.every(Boolean)));
    }
    assert.ok(map.checks.every(check => check.length === 2 && check.every(Boolean)));
  }
});

test('每份可编辑 Excalidraw 技术地图都有效且使用统一字体', async () => {
  for (const id of Object.keys(technicalMaps)) {
    const file = new URL(`../docs/technical-maps/${id}.excalidraw`, import.meta.url);
    const diagram = JSON.parse(await readFile(file, 'utf8'));
    assert.equal(diagram.type, 'excalidraw');
    assert.equal(diagram.version, 2);
    if (id === 'edit') {
      for (const ref of technicalMaps.edit.routes) {
        assert.ok(diagram.elements.some(el => el.link === 'https://arxiv.org/abs/' + ref));
      }
    } else assert.equal(diagram.elements.length, 61);
    assert.ok(diagram.elements.every(element => element.fontFamily === undefined || element.fontFamily === 5));
    assert.ok(diagram.elements.every(element => element.id && element.isDeleted === false));
  }
});
