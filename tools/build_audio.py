"""Generate audio + word timings with Edge TTS (free), voice ar-SA-HamedNeural."""
import asyncio,json,re,os,edge_tts
V='ar-SA-HamedNeural'
A=os.path.join(os.path.dirname(__file__),'..','assets','audio')
async def gen(name,text):
    c=edge_tts.Communicate(text,V,boundary='WordBoundary'); ev=[]
    with open(f'{A}/{name}.mp3','wb') as f:
        async for m in c.stream():
            if m['type']=='audio': f.write(m['data'])
            elif m['type']=='WordBoundary': ev.append([round(m['offset']/1e7,3),round(m['duration']/1e7,3),m['text']])
    json.dump(dict(voice=V,words=ev),open(f'{A}/{name}.json','w',encoding='utf8'),ensure_ascii=False)
    return len(ev)
async def main():
    t=(open('/tmp/p1.txt',encoding='utf8').read().strip()+' '+open('/tmp/p2.txt',encoding='utf8').read().strip())
    open(f'{A}/hijra.txt','w',encoding='utf8').write(t)
    print('hijra',await gen('hijra',t))
    comp=json.load(open(os.path.join(A,'..','..','data','companions.json'),encoding='utf8'))
    for c in comp:
        s=c['stands'][0]; txt=re.sub(r'[\"\u200f]','',s['text']).strip()
        for k in range(3):
            try: print(s['id'],await gen(s['id'],txt)); break
            except Exception as e: print('retry',s['id'],e)
asyncio.run(main())
