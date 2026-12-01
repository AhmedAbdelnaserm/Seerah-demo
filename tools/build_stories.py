"""Build data/stories.json: a coherent, sourced story for every companion, caliph, ghazwa and sariyya.

Source: Arabic Wikipedia plaintext extracts (secondary source). Each story keeps its section
headings so the page reads as a narrative, and is graded "unverified" (needs sheikh review).
Entities with no usable article are marked thin=True and say so, instead of inventing text.
Raw extracts are cached under tools/raw/stories/ so re-runs are cheap and auditable.
"""
import json, os, re, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'tools', 'raw', 'stories')
API = 'https://ar.wikipedia.org/w/api.php'
UA = {'User-Agent': 'SeerahApp/1.0 (educational, contact: user)'}
SKIP = ('مصادر', 'مراجع', 'وصلات', 'انظر أيضًا', 'هوامش', 'ملاحظات', 'معرض', 'قائمة', 'المزيد', 'صور', 'فيديو', 'مخطوطات')


def api(params):
    u = API + '?' + urllib.parse.urlencode({**params, 'format': 'json'})
    last = None
    for attempt in range(3):
        try:
            time.sleep(0.4)
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=45) as r:
                return json.load(r)
        except Exception as e:
            last = e
            time.sleep(2 * (attempt + 1))
    raise last


def extract(title):
    key = re.sub(r'[^\w\u0600-\u06FF]+', '_', title)
    p = os.path.join(RAW, key + '.txt')
    if os.path.exists(p) and os.path.getsize(p) > 0:
        return open(p, encoding='utf8').read()
    j = api({'action': 'query', 'prop': 'extracts', 'explaintext': 1, 'titles': title, 'redirects': 1})
    pages = j.get('query', {}).get('pages', {})
    txt = ''
    for pg in pages.values():
        txt = pg.get('extract', '') or ''
    os.makedirs(RAW, exist_ok=True)
    open(p, 'w', encoding='utf8').write(txt)
    return txt


def search_title(q):
    try:
        j = api({'action': 'query', 'list': 'search', 'srsearch': q, 'srlimit': 3})
        hits = j.get('query', {}).get('search', [])
    except Exception:
        return None
    for h in hits:
        t = h['title']
        if 'غزوة' in t or 'سرية' in t or 'صلح' in t or 'فتح' in t or len(q.split()) <= 3:
            return t
    return hits[0]['title'] if hits else None


def clean(s):
    s = s.replace('\u200f', '').replace('\u200e', '')
    s = re.sub(r'\[[^\]]{0,30}\]', '', s)
    s = re.sub(r'[۝۞۩]', '', s)
    s = re.sub(r'\(\s*\)', '', s)
    s = re.sub(r'[ \t]+', ' ', s)
    s = re.sub(r'\n{3,}', '\n\n', s)
    return s.strip()


def split_sections(txt):
    parts = re.split(r'\n(={2,4})\s*([^=\n]+?)\s*\1\n', txt)
    out = [('', parts[0])]
    for i in range(1, len(parts), 3):
        out.append((parts[i + 1].strip(), parts[i + 2]))
    return out


def build_sections(txt, max_sections=7, max_chars=2600):
    secs = split_sections(clean(txt))
    picked = []
    total = 0
    for i, (h, body) in enumerate(secs):
        if h and any(k in h for k in SKIP):
            continue
        paras = [clean(p) for p in body.split('\n') if len(clean(p)) > 60]
        if not paras:
            continue
        keep = []
        for p in paras:
            if total + len(p) > max_chars and picked:
                break
            keep.append(p)
            total += len(p)
        if keep:
            picked.append({'h': h or 'نظرة عامة', 'paras': keep})
        if len(picked) >= max_sections:
            break
    return picked


def story(kind, eid, title, wiki_titles, fallback_note=None):
    txt = ''
    used = None
    for t in wiki_titles:
        txt = extract(t)
        if len(txt) > 500:
            used = t
            break
    if not used:
        alt = search_title(wiki_titles[0])
        if alt:
            txt = extract(alt)
            if len(txt) > 500:
                used = alt
    secs = build_sections(txt) if used else []
    thin = not secs
    return {
        'kind': kind,
        'id': eid,
        'title': title,
        'sections': secs,
        'thin': thin,
        'thinNote': (None if not thin else (fallback_note or 'لا يوجد لدينا نص مفصّل موثوق لهذا العنصر بعد. المعروض هنا هو البيانات الأساسية فقط (التاريخ والمكان والقائد)، ولم نُكمل القصة حتى لا نكتب شيئًا بلا مصدر.')),
        'source': {'title': f'ويكيبيديا العربية: «{used}»' if used else 'لا يوجد مصدر مفصّل', 'url': ('https://ar.wikipedia.org/wiki/' + urllib.parse.quote(used.replace(' ', '_'))) if used else ''},
        'grade': {'level': 'unverified', 'label': 'غير مُراجَع', 'basis': 'نص منقول من مقال ويكيبيديا العربية (مصدر ثانوي)، ويحتاج مراجعة الشيخ قبل النشر.'},
    }


def main():
    comps = json.load(open(os.path.join(ROOT, 'data/companions.json'), encoding='utf8'))
    caliphs = json.load(open(os.path.join(ROOT, 'data/caliphs.json'), encoding='utf8'))
    gh = json.load(open(os.path.join(ROOT, 'data/ghazawat.json'), encoding='utf8'))
    sr = json.load(open(os.path.join(ROOT, 'data/saraya.json'), encoding='utf8'))

    out = []
    for c in comps:
        out.append(story('companion', c['id'], c['name'], [c['name']]))
    for k in caliphs:
        out.append(story('caliph', k['id'], k['name'], [k['name']]))
    for g in gh:
        base = re.sub(r'\s*\([^)]*\)\s*', ' ', g['name']).strip()
        alts = [base, base.replace('غزوة ', 'غزوة '), g['name']]
        if g['id'] == 'gz-05':
            alts = ['غزوة بدر']
        if g['id'] == 'gz-25':
            alts = ['فتح مكة']
        if g['id'] == 'gz-21':
            alts = ['صلح الحديبية']
        if g['id'] == 'gz-17':
            alts = ['غزوة الخندق']
        if g['id'] == 'gz-23':
            alts = ['غزوة خيبر']
        out.append(story('ghazwa', g['id'], g['name'], alts))
    for s in sr:
        base = s['name']
        alts = [base, base.replace('سرية ', 'سرية ')]
        if s['id'] == 'sr-05':
            alts = ['سرية القردة']
        out.append(story('saraya', s['id'], s['name'], alts,
                         fallback_note='هذه سرية صغيرة لم نجد لها مقالًا مفصّلًا في ويكيبيديا العربية. المعروض هو البيانات الأساسية فقط، ولم نكتب قصتها حتى لا نأتي بشيء بلا مصدر.'))

    json.dump(out, open(os.path.join(ROOT, 'data/stories.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    thin = [s for s in out if s['thin']]
    print(json.dumps({'total': len(out), 'with_story': len(out) - len(thin), 'thin': len(thin),
                      'chars': sum(len(' '.join(p for sec in s['sections'] for p in sec['paras'])) for s in out),
                      'thin_ids': [s['kind'] + ':' + s['id'] for s in thin]}, ensure_ascii=False))


if __name__ == '__main__':
    main()
