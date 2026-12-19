export function subscribeToContentRevisions({
  EventSourceImpl = globalThis.EventSource,
  url = '/api/events',
  getRevision,
  onChange,
  onStatus
} = {}) {
  if (typeof EventSourceImpl !== 'function') return () => {};
  const source = new EventSourceImpl(url);
  const handleRevision = event => {
    try {
      const value = JSON.parse(event.data);
      if (!value || typeof value.revision !== 'string' || value.revision === getRevision()) return;
      onChange(value);
    } catch { /* Ignore malformed or foreign events and keep the stream connected. */ }
  };
  source.addEventListener('revision', handleRevision);
  source.addEventListener('open', () => onStatus?.('live'));
  source.addEventListener('error', () => onStatus?.('reconnecting'));
  return () => source.close();
}
