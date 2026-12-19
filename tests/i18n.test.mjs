import test from 'node:test';
import assert from 'node:assert/strict';
import { messages, t, direction } from '../i18n.mjs';

test('所有界面词条有中英文，动态数量可替换', () => {
  for (const [key, values] of Object.entries(messages)) {
    assert.equal(values.length, 2, key);
    assert.ok(values.every(value => typeof value === 'string' && value.length), key);
    assert.doesNotMatch(values[1], /\p{Script=Han}/u, key);
  }
  assert.equal(t('en', 'selected', { n: 3 }), '3 selected');
  assert.equal(direction('en', 'tts'), 'Multilingual TTS');
});
