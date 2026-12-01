"""Independent check: re-download each cited hadith from its verifyUrl and confirm the app text is a verbatim substring (ignoring tashkeel/quotes)."""
import json,re,urllib.request,os,time
D=os.path.join(os.path.dirname(__file__),'..','data')
norm=lambda s: re.sub(r'[\u064B-\u0652\u0670\u0640\u200f"\s]','',s)
bad=0
items=[s for c in json.load(open(f'{D}/companions.json',encoding='utf8')) for s in c['stands']]
for ch in json.load(open(f'{D}/seerah_events.json',encoding='utf8')):
    for e in ch['events']:
        if e['source'].get('verifyUrl'): items.append({'id':e['id'],'source':e['source'],'text':' '.join(e['paras'])})
if True:
    for s in items:
        for k in range(5):
            try: j=json.load(urllib.request.urlopen(urllib.request.Request(s['source']['verifyUrl'],headers={'User-Agent':'Mozilla/5.0'}),timeout=30)); break
            except Exception as e: time.sleep(3*(k+1))
        else: raise SystemExit('cannot fetch '+s['source']['verifyUrl'])
        h=j['hadiths'][0]; ok=h['hadithnumber']==s['source']['number'] and norm(s['text']) in norm(h['text'])
        print('OK ' if ok else 'BAD',s['id'],s['source']['title'],s['source']['number']); bad+=not ok
print('all verbatim' if not bad else f'{bad} MISMATCH'); raise SystemExit(bad)
