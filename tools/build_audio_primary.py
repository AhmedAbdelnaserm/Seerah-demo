"""Audio + word timings (Edge TTS, ar-SA-HamedNeural) for the primary-source seerah events."""
import asyncio,json,re,os,edge_tts
V='ar-SA-HamedNeural'
R=os.path.join(os.path.dirname(__file__),'..'); A=f'{R}/assets/audio'
P=r'[،؛.,:!؟"«»\u200f\-]'
def tts_text(p): return re.sub(r'\s+',' ',re.sub(r'[{}"\u200f\u0640]','',p)).strip()
async def gen(name,text):
    c=edge_tts.Communicate(text,V,boundary='WordBoundary'); ev=[]
    with open(f'{A}/{name}.mp3','wb') as f:
        async for m in c.stream():
            if m['type']=='audio': f.write(m['data'])
            elif m['type']=='WordBoundary': ev.append([round(m['offset']/1e7,3),round(m['duration']/1e7,3),m['text']])
    json.dump(dict(voice=V,words=ev),open(f'{A}/{name}.json','w',encoding='utf8'),ensure_ascii=False)
def restore(name,text):
    j=json.load(open(f'{A}/{name}.json',encoding='utf8')); toks=[]
    for t in text.split():
        if re.fullmatch(P+'+',t) and toks: toks[-1]+=t
        else: toks.append(t)
    assert len(toks)==len(j['words']),(name,len(toks),len(j['words']))
    for t,w in zip(toks,j['words']):
        assert re.sub(P,'',t)==re.sub(P,'',w[2]),(name,t,w[2]); w[2]=t
    json.dump(j,open(f'{A}/{name}.json','w',encoding='utf8'),ensure_ascii=False)
async def main():
    ch=json.load(open(f'{R}/data/seerah_events.json',encoding='utf8'))
    for c in ch:
        if c['id']=='hijra': continue
        for e in c['events']:
            if os.path.exists(f"{A}/{e['id']}.json"): continue
            txt=tts_text(e['paras'][0])
            for k in range(4):
                try: await gen(e['id'],txt); restore(e['id'],txt); print('ok',e['id'],flush=True); break
                except Exception as x: print('retry',e['id'],repr(x)[:120],flush=True)
asyncio.run(main())
