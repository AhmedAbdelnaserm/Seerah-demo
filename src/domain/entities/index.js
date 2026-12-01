// Domain entities: plain immutable-ish value objects. No framework, no I/O.
export const GradeLevel = Object.freeze({ SAHIH: 'sahih', HASAN: 'hasan', DAIF: 'daif', UNVERIFIED: 'unverified' });

export class Source {
  constructor({ sourceId, title, url = null, reference = null, number = null, verifyUrl = null, edition = null }) {
    Object.assign(this, { sourceId, title, url, reference, number, verifyUrl, edition });
    Object.freeze(this);
  }
}
export class Grade {
  constructor({ level, label, basis }) { Object.assign(this, { level, label, basis }); Object.freeze(this); }
  get isVerified() { return this.level !== GradeLevel.UNVERIFIED; }
}
export class Ghazwa {
  constructor(p) { Object.assign(this, p); Object.freeze(this); }
  get isBattle() { return this.kind === 'غزوة'; }
}
export class Saraya { constructor(p) { Object.assign(this, p); Object.freeze(this); } }
export class Caliph { constructor(p) { Object.assign(this, p); Object.freeze(this); } }
export class Stand { constructor(p) { Object.assign(this, p); Object.freeze(this); } }
export class Companion {
  constructor(p) { Object.assign(this, p); Object.freeze(this); }
  get primaryStand() { return this.stands[0] ?? null; }
}
export class SeerahChapter { constructor(p) { Object.assign(this, p); Object.freeze(this); } }
export class NarrativeChapter {
  constructor(p) { Object.assign(this, p); Object.freeze(this); }
  get words() { return this.paras.join(' ').split(/\s+/).length; }
}
export class Story {
  constructor(p) { Object.assign(this, p); Object.freeze(this); }
  get words() { return this.sections.map((s) => s.text).join(' ').split(/\s+/).length; }
}
export class SeerahEvent { constructor(p) { Object.assign(this, p); Object.freeze(this); } }
export class AudioTrack {
  /** words: [[startSec, durSec, text], ...] */
  constructor({ id, url, voice, words }) { Object.assign(this, { id, url, voice, words }); Object.freeze(this); }
  wordIndexAt(t) {
    let lo = 0, hi = this.words.length - 1, ans = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (this.words[m][0] <= t) { ans = m; lo = m + 1; } else hi = m - 1; }
    return ans;
  }
}
export class Bookmark { constructor({ kind, id, title, at = 0 }) { Object.assign(this, { kind, id, title, at }); Object.freeze(this); } }
export class ReadingProgress { constructor({ kind, id, title, positionSec = 0, at = 0, route = null }) { Object.assign(this, { kind, id, title, positionSec, at, route }); Object.freeze(this); } }
export class QuizQuestion { constructor({ id, prompt, options, answerIndex, source }) { Object.assign(this, { id, prompt, options, answerIndex, source }); Object.freeze(this); } }
export class SearchHit { constructor({ kind, id, title, snippet, route }) { Object.assign(this, { kind, id, title, snippet, route }); Object.freeze(this); } }
export class RoutePoint { constructor(p) { Object.assign(this, p); Object.freeze(this); } }
export class Settings { constructor({ theme = 'auto', lang = 'ar', fontScale = 1 } = {}) { Object.assign(this, { theme, lang, fontScale }); Object.freeze(this); } }
