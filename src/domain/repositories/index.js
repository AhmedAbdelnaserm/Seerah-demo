// Repository contracts (ports). Implementations live in the data layer.
const notImpl = (n) => { throw new Error(`${n} not implemented`); };
export class ContentRepository {
  async getGhazawat() { return notImpl('getGhazawat'); }
  async getSaraya() { return notImpl('getSaraya'); }
  async getCaliphs() { return notImpl('getCaliphs'); }
  async getCompanions() { return notImpl('getCompanions'); }
  async getSeerahChapters() { return notImpl('getSeerahChapters'); }
  async getNarrative() { return notImpl('getNarrative'); }
  async getStories() { return notImpl('getStories'); }
  async getVideos() { return notImpl('getVideos'); }
  async getSources() { return notImpl('getSources'); }
  async getHijraRoute() { return notImpl('getHijraRoute'); }
  async getAudioTrack(id) { return notImpl('getAudioTrack'); }
}
export class UserDataRepository {
  getBookmarks() { return notImpl('getBookmarks'); }
  saveBookmarks(list) { return notImpl('saveBookmarks'); }
  getProgress() { return notImpl('getProgress'); }
  saveProgress(p) { return notImpl('saveProgress'); }
  getSettings() { return notImpl('getSettings'); }
  saveSettings(s) { return notImpl('saveSettings'); }
}
