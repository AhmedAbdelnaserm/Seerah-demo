// Composition root: the only place where layers are wired together.
import { JsonContentDataSource } from '../data/datasources/JsonContentDataSource.js';
import { LocalStorageDataSource } from '../data/datasources/LocalStorageDataSource.js';
import { ContentRepositoryImpl } from '../data/repositories/ContentRepositoryImpl.js';
import { UserDataRepositoryImpl } from '../data/repositories/UserDataRepositoryImpl.js';
import * as UC from '../domain/usecases/index.js';

export function buildContainer({ base = './', storage } = {}) {
  const content = new ContentRepositoryImpl(new JsonContentDataSource(base));
  const user = new UserDataRepositoryImpl(new LocalStorageDataSource(storage));
  return {
    getGhazawat: new UC.GetGhazawat(content), getSaraya: new UC.GetSaraya(content), getCaliphs: new UC.GetCaliphs(content),
    getCompanions: new UC.GetCompanions(content), getCompanion: new UC.GetCompanion(content), getSeerahChapters: new UC.GetSeerahChapters(content), getNarrative: new UC.GetNarrative(content), getStories: new UC.GetStories(content), getStory: new UC.GetStory(content), getVideos: new UC.GetVideos(content),
    getSources: new UC.GetSources(content), getHijraRoute: new UC.GetHijraRoute(content), getAudioTrack: new UC.GetAudioTrack(content),
    getTimeline: new UC.GetTimeline(content), getTodayMoment: new UC.GetTodayMoment(content), searchContent: new UC.SearchContent(content),
    generateQuiz: new UC.GenerateQuiz(content),
    listBookmarks: new UC.ListBookmarks(user), toggleBookmark: new UC.ToggleBookmark(user), isBookmarked: new UC.IsBookmarked(user),
    saveProgress: new UC.SaveReadingProgress(user), getProgress: new UC.GetReadingProgress(user),
    getSettings: new UC.GetSettings(user), updateSettings: new UC.UpdateSettings(user),
  };
}
