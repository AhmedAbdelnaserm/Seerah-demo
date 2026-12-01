# Architecture (Clean Architecture, vanilla JS ES modules, no build step)

```
src/
  domain/                 <- pure, no I/O, no DOM (tested in Node)
    entities/             Ghazwa, Companion, Stand, Grade, Source, AudioTrack, Bookmark, ReadingProgress, QuizQuestion, Settings...
    repositories/         ContentRepository, UserDataRepository  (contracts / ports)
    usecases/             GetGhazawat, GetCompanion(s), SearchContent, ToggleBookmark, SaveReadingProgress,
                          GenerateQuiz, GetTodayMoment, GetTimeline, GetHijraRoute, Get/UpdateSettings ...
  data/                   <- implements the contracts
    datasources/          JsonContentDataSource (fetch data/*.json, assets/audio/*), LocalStorageDataSource
    repositories/         ContentRepositoryImpl (JSON -> entities), UserDataRepositoryImpl
  core/di.js              composition root (the only place layers meet)
  presentation/           <- UI only; talks to use cases, never to data sources
    app.js (router, theme, nav) | views/ | components/ (AudioPlayer, RouteMap, util) | i18n/ (ar, en)
data/*.json               all content (ghazawat, saraya, caliphs, companions, seerah_events, hijra_route, sources)
assets/audio/*.mp3|json   narration + word timings (Edge TTS, ar-SA-HamedNeural)
tests/                    domain.test.mjs (node:test), e2e/e2e.mjs (puppeteer + real Chrome)
tools/                    content/audio/service-worker generators and the verbatim verifier
```
Dependency rule: presentation -> domain <- data. A unit test fails the build if domain imports data/presentation/DOM.
Each content item carries `source` (+ verify link) and `grade` (sahih | unverified). The UI always shows both.
English: UI strings live in `presentation/i18n/en.js`; content is Arabic only so far. Add `data/<lang>/` and a language-aware ContentRepositoryImpl to translate content.

## Next step: Flutter
Flutter was not available in this environment, so the web build is the tested deliverable. The structure maps 1:1:
domain/ -> `lib/domain` (entities, repository interfaces, use cases), data/ -> `lib/data` (same JSON files as assets, `just_audio` for playback, `shared_preferences` for bookmarks/progress),
presentation/ -> `lib/presentation` (Riverpod or Bloc, `go_router`, RTL via `Directionality`, themes dark/light). Reuse data/*.json and assets/audio unchanged.
Suggested order: 1) port entities + use cases and re-use the test cases, 2) JSON repositories, 3) screens (home, list/detail, reader with word highlight from the timing JSON), 4) audio, 5) offline + store release.


## Videos (presentation of narrative)
- `data/videos.json` is content: id, title, chapterId, era, duration, src, poster, source, grade, note. `ContentRepositoryImpl.getVideos()` maps it through the `Source`/`Grade` entities, same as every other content type; `GetVideos` is the use case, wired in `di.js`.
- `src/presentation/views/videos.js` renders the list (`#/videos`) and a player page (`#/videos/<id>`) with the native `<video>` element, poster, source line, grade badge and a link to the full chapter. The service worker caches the mp4 on first play only.
- Videos are generated, not hand-edited: `tools/video/scene.html` is a deterministic scene (`window.renderAt(t)` sets the whole frame from the time alone), `tools/video/render.mjs` screenshots it frame by frame with puppeteer and muxes the chapter's existing Hamed audio with ffmpeg. Narration and word timings come from the same `assets/audio/<chapter>.json` used by the reader, so highlight and speech stay in sync.
- Nothing in a video depicts the Prophet or the companions: only a schematic map, calligraphy and typography.
