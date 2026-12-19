import test from 'node:test';
import assert from 'node:assert/strict';
import { subscribeToContentRevisions } from '../live-client.mjs';

class FakeEventSource {
  constructor(url) {
    this.url = url;
    this.listeners = new Map();
    this.closed = false;
  }

  addEventListener(name, listener) {
    this.listeners.set(name, listener);
  }

  emit(name, value = {}) {
    this.listeners.get(name)?.(value);
  }

  close() {
    this.closed = true;
  }
}

test('版本事件只在 revision 真正变化时触发刷新', () => {
  let source;
  let current = 'revision-a';
  const changed = [];
  const statuses = [];
  const close = subscribeToContentRevisions({
    EventSourceImpl: class extends FakeEventSource {
      constructor(url) {
        super(url);
        source = this;
      }
    },
    getRevision: () => current,
    onChange: value => {
      changed.push(value);
      current = value.revision;
    },
    onStatus: value => statuses.push(value)
  });
  assert.equal(source.url, '/api/events');
  source.emit('open');
  source.emit('revision', { data: JSON.stringify({ revision: 'revision-a', updatedAt: 'a' }) });
  source.emit('revision', { data: JSON.stringify({ revision: 'revision-b', updatedAt: 'b' }) });
  source.emit('revision', { data: JSON.stringify({ revision: 'revision-b', updatedAt: 'b' }) });
  source.emit('revision', { data: 'not-json' });
  source.emit('error');
  assert.deepEqual(changed, [{ revision: 'revision-b', updatedAt: 'b' }]);
  assert.deepEqual(statuses, ['live', 'reconnecting']);
  close();
  assert.equal(source.closed, true);
});

test('浏览器缺少 EventSource 时退化为无操作并保留轮询兜底', () => {
  const close = subscribeToContentRevisions({
    EventSourceImpl: null,
    getRevision: () => '',
    onChange() {
      throw new Error('must not fire');
    }
  });
  assert.equal(typeof close, 'function');
  assert.doesNotThrow(close);
});
