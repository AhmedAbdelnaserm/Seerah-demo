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
