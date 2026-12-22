const key = 'lingua-saved-v1';

export function readSaved(storage) {
  try {
    const ids = JSON.parse(storage.getItem(key) || '[]');
    return Array.isArray(ids) ? [...new Set(ids.filter(id => typeof id === 'string' && id))] : [];
  } catch {
    return [];
  }
}

export function writeSaved(storage, ids, value) {
  const saved = new Set(readSaved(storage));
  for (const id of ids) {
    if (value) saved.add(id);
    else saved.delete(id);
  }
  const result = [...saved];
  storage.setItem(key, JSON.stringify(result));
  return result;
}
