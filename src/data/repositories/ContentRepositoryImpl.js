import { ContentRepository } from '../../domain/repositories/index.js';
import { Ghazwa, Saraya, Caliph, Companion, Stand, Source, Grade, NarrativeChapter, Story, SeerahChapter, SeerahEvent, AudioTrack, RoutePoint } from '../../domain/entities/index.js';

const src = (s) => (s ? new Source(s) : null);
const grade = (g) => (g ? new Grade(g) : null);

export class ContentRepositoryImpl extends ContentRepository {
  constructor(ds) { super(); this.ds = ds; }
  async getGhazawat() { return (await this.ds.json('data/ghazawat.json')).map((g) => new Ghazwa({ ...g, source: src(g.source), grade: grade(g.grade) })); }
  async getSaraya() { return (await this.ds.json('data/saraya.json')).map((g) => new Saraya({ ...g, source: src(g.source), grade: grade(g.grade) })); }
  async getCaliphs() { return (await this.ds.json('data/caliphs.json')).map((g) => new Caliph({ ...g, source: src(g.source), grade: grade(g.grade) })); }
  async getCompanions() {
    return (await this.ds.json('data/companions.json')).map((c) => new Companion({ ...c, lifeSource: src(c.lifeSource), lifeGrade: grade(c.lifeGrade),
      stands: c.stands.map((s) => new Stand({ ...s, source: src(s.source), grade: grade(s.grade) })) }));
  }
  async getSeerahChapters() {
    return (await this.ds.json('data/seerah_events.json')).map((ch) => new SeerahChapter({ ...ch,
      events: ch.events.map((e) => new SeerahEvent({ ...e, source: src(e.source), grade: grade(e.grade) })) }));
  }
  async getNarrative() { return (await this.ds.json('data/narrative.json')).map((c) => new NarrativeChapter({ ...c, source: src(c.source), grade: grade(c.grade) })); }
  async getStories() { try { return (await this.ds.json('data/stories.json')).map((s) => new Story({ ...s, sections: s.sections.map((x) => ({ ...x, grade: grade(x.grade) })), grade: grade(s.grade) })); } catch { return []; } }
  async getVideos() { try { return (await this.ds.json('data/videos.json')).map((v) => ({ ...v, source: src(v.source), grade: grade(v.grade) })); } catch { return []; } }
  getSources() { return this.ds.json('data/sources.json'); }
  async getHijraRoute() { return (await this.ds.json('data/hijra_route.json')).map((p) => new RoutePoint(p)); }
  async getAudioTrack(id) {
    try { const j = await this.ds.json(`assets/audio/${id}.json`); return new AudioTrack({ id, url: this.ds.audioUrl(id), voice: j.voice, words: j.words }); }
    catch { return null; }
  }
}
