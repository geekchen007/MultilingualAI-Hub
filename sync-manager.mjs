import path from 'node:path';
import { readJson, writeJson } from './storage.mjs';

export class SyncManager {
  constructor(directory, runner) {
    this.file = path.join(directory, 'sync-status.json');
    this.runner = runner;
    this.status = { state: 'idle', phase: 'idle', lastSuccessAt: null, finishedAt: null, error: null, result: null };
    this.pending = null;
  }
  async init() {
    this.status = await readJson(this.file, this.status);
    if (this.status.state === 'running') this.status = { ...this.status, state: 'interrupted', phase: 'idle' };
  }
  start() {
    if (this.pending) return this.pending;
    this.status = { ...this.status, state: 'running', phase: 'discover', startedAt: new Date().toISOString(), error: null };
    this.pending = (async () => {
      try {
        const result = await this.runner(phase => { this.status.phase = phase; });
        this.status = { ...this.status, state: 'success', phase: 'done', result, lastSuccessAt: new Date().toISOString() };
      } catch (error) {
        this.status = { ...this.status, state: 'error', phase: 'idle', error: error.message.slice(0, 300) };
      } finally {
        this.status.finishedAt = new Date().toISOString();
        try { await writeJson(this.file, this.status); }
        finally { this.pending = null; }
      }
      return this.status;
    })();
    return this.pending;
  }
}
