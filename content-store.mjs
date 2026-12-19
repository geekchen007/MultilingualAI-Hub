import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';

export class ContentStore {
  constructor(file) {
    this.file = file;
    this.cache = null;
  }

  async readSnapshot() {
    const [bytes, info] = await Promise.all([readFile(this.file), stat(this.file)]);
    let data;
    try {
      data = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/u, ''));
    } catch {
      const error = new Error('Content file is not valid JSON.');
      error.code = 'invalid_content';
      throw error;
    }
    if (!data || !Array.isArray(data.items)) {
      const error = new Error('Content file must contain an items array.');
      error.code = 'invalid_content';
      throw error;
    }
    const revision = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    this.cache = {
      signature: `${info.mtimeMs}:${info.size}`,
      revision,
      updatedAt: info.mtime.toISOString()
    };
    return { data, revision, updatedAt: this.cache.updatedAt };
  }

  async revision() {
    const info = await stat(this.file);
    const signature = `${info.mtimeMs}:${info.size}`;
    if (this.cache?.signature === signature) {
      return { revision: this.cache.revision, updatedAt: this.cache.updatedAt };
    }
    const snapshot = await this.readSnapshot();
    return { revision: snapshot.revision, updatedAt: snapshot.updatedAt };
  }
}
