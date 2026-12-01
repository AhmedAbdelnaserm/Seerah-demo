"""Audio + word timings (Edge TTS, ar-SA-HamedNeural) for the primary-source seerah events."""
import asyncio,json,re,os,edge_tts
V='ar-SA-HamedNeural'
SH=tuple(map(int,os.environ['SHARD'].split('/'))) if os.environ.get('SHARD') else None
R=os.path.join(os.path.dirname(__file__),'..'); A=f'{R}/assets/audio'
P=r'[،؛.,:!؟"«»()\[\]/\u200f\-–—]'
def tts_text(p): return re.sub(r'\s+',' ',re.sub(r'[{}"\u200f\u0640]','',p)).strip()
async def gen(name,text):
    c=edge_tts.Communicate(text,V,boundary='WordBoundary'); ev=[]
    with open(f'{A}/{name}.mp3','wb') as f:
        async for m in c.stream():
            if m['type']=='audio': f.write(m['data'])
            elif m['type']=='WordBoundary': ev.append([round(m['offset']/1e7,3),round(m['duration']/1e7,3),m['text']])
    json.dump(dict(voice=V,words=ev),open(f'{A}/{name}.json','w',encoding='utf8'),ensure_ascii=False)
PN=lambda x: re.sub(r'\s','',re.sub(P,'',x))
def restore(name,text):
    """Align original tokens (with punctuation) to TTS word boundaries; merge when TTS split/merged a token."""
    j=json.load(open(f'{A}/{name}.json',encoding='utf8')); toks=[]
    for t in text.split():
        if re.fullmatch(P+'+',t) and toks: toks[-1]+=t
        elif re.fullmatch(P+'+',t): toks.append(t)
        else: toks.append(t)
    W=j['words']; out=[]; i=k=0; carry=[]
    while i<len(toks) and k<len(W):
        a,b=PN(toks[i]),PN(W[k][2])
        if a!=b and re.search(r'\d',a) and not a.startswith(b) and not b.startswith(a): carry.append(toks[i]); i+=1; continue   # TTS emits no boundary for digits
        if carry and (a==b or a.startswith(b) or b.startswith(a)) and out is not None:
            toks[i]=' '.join(carry)+' '+toks[i]; carry=[]
        if a==b: out.append([W[k][0],W[k][1],toks[i]]); i+=1; k+=1; continue
        if a.startswith(b) and b:           # TTS split one token: merge words
            st,du,acc=W[k][0],W[k][1],b; k+=1
            while acc!=a and k<len(W) and a.startswith(acc+PN(W[k][2])): acc+=PN(W[k][2]); du=W[k][0]+W[k][1]-st; k+=1
            out.append([st,du,toks[i]]); i+=1; continue
        if b.startswith(a) and a:           # TTS merged tokens: join originals
            acc=a; txt=toks[i]; i+=1
            while acc!=b and i<len(toks) and b.startswith(acc+PN(toks[i])): acc+=PN(toks[i]); txt+=' '+toks[i]; i+=1
            out.append([W[k][0],W[k][1],txt]); k+=1; continue
        if not a: i+=1; continue
        if not b: k+=1; continue
        print('WARN unaligned',name,toks[i],W[k][2]); return False
    if carry and out: out[-1][2]+=' '+' '.join(carry)
    if i<len(toks) or k<len(W): print('WARN leftover',name,len(toks)-i,len(W)-k)
    j['words']=out; json.dump(j,open(f'{A}/{name}.json','w',encoding='utf8'),ensure_ascii=False); return True
async def main():
    ch=json.load(open(f'{R}/data/seerah_events.json',encoding='utf8'))
    nar=json.load(open(f'{R}/data/narrative.json',encoding='utf8'))
    for c in [{'id':'narrative','events':[{'id':n['id'],'paras':[' '.join(n['paras'])]} for n in nar]}]+[c for c in ch if c['id']!='hijra']:
        for e in c['events']:
            if SH and sum(map(ord,e['id']))%SH[1]!=SH[0]: continue
            if os.path.exists(f"{A}/{e['id']}.json"): continue
            txt=tts_text(e['paras'][0])
            for k in range(4):
                try: await gen(e['id'],txt); restore(e['id'],txt); print('ok',e['id'],flush=True); break
                except Exception as x: print('retry',e['id'],repr(x)[:120],flush=True)
asyncio.run(main())
