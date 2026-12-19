import path from 'node:path';
import { readJson, writeJson } from './storage.mjs';

const defaults = { version: 0, saved: [], deleted: {}, read: [], notes: {}, settings: { autoSync: true, intervalMinutes: 60 } };

export class LibraryStore {
  constructor(directory) { this.file = path.join(directory, 'library-state.json'); this.queue = Promise.resolve(); }
  async read() { await this.queue; return readJson(this.file, defaults); }
  apply(operation) {
    const task = this.queue.then(async () => {
      const state = await readJson(this.file, defaults);
      const { action, value } = operation;
      if (!['save', 'trash', 'restore', 'note', 'read', 'settings'].includes(action)) throw new Error('invalid_action');
      if (action === 'settings') {
        if (!value || (value.autoSync !== undefined && typeof value.autoSync !== 'boolean')
            || (value.intervalMinutes !== undefined && (!Number.isInteger(value.intervalMinutes) || value.intervalMinutes < 15 || value.intervalMinutes > 1440))) throw new Error('invalid_settings');
        state.settings = { ...state.settings, ...Object.fromEntries(Object.entries(value).filter(([key]) => ['autoSync', 'intervalMinutes'].includes(key))) };
      } else {
        const ids = operation.ids;
        if (!Array.isArray(ids) || !ids.length || ids.length > 100 || ids.some(id => typeof id !== 'string' || id.length > 512 || ['__proto__', 'constructor', 'prototype'].includes(id))) throw new Error('invalid_ids');
        if (['save', 'read'].includes(action) && typeof value !== 'boolean') throw new Error('invalid_value');
        if (action === 'note' && (typeof value !== 'string' || value.length > 4000 || ids.length !== 1)) throw new Error('invalid_note');
        for (const id of new Set(ids)) {
          if (action === 'save' || action === 'read') {
            const field = action === 'save' ? 'saved' : 'read';
            state[field] = value ? [...new Set([...state[field], id])] : state[field].filter(item => item !== id);
          }
          if (action === 'trash') state.deleted[id] = new Date().toISOString();
          if (action === 'restore') delete state.deleted[id];
          if (action === 'note') state.notes[id] = value;
        }
      }
      state.version++;
      state.updatedAt = new Date().toISOString();
      await writeJson(this.file, state);
      return state;
    });
    this.queue = task.catch(() => {});
    return task;
  }
}
