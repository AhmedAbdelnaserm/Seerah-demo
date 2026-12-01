import { UserDataRepository } from '../../domain/repositories/index.js';
import { Bookmark, ReadingProgress, Settings } from '../../domain/entities/index.js';

export class UserDataRepositoryImpl extends UserDataRepository {
  constructor(store) { super(); this.store = store; }
  async getBookmarks() { return this.store.read('bookmarks', []).map((b) => new Bookmark(b)); }
  async saveBookmarks(list) { this.store.write('bookmarks', list); }
  async getProgress() { const p = this.store.read('progress', null); return p ? new ReadingProgress(p) : null; }
  async saveProgress(p) { this.store.write('progress', p); }
  async getSettings() { return new Settings(this.store.read('settings', {})); }
  async saveSettings(s) { this.store.write('settings', { ...s }); }
}
