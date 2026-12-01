"""Edge TTS word boundaries drop punctuation. Re-attach the original tokens (with punctuation) by index; assert they match."""
import json,re,os
A=os.path.join(os.path.dirname(__file__),'..','assets','audio'); D=os.path.join(A,'..','..','data')
P=r'[،؛.,:!؟"«»\u200f\-]'
def fix(name,text):
    j=json.load(open(f'{A}/{name}.json',encoding='utf8')); toks=[]
    for t in text.split():
        if re.fullmatch(P+'+',t) and toks: toks[-1]+=t
        else: toks.append(t)
    assert len(toks)==len(j['words']),(name,len(toks),len(j['words']))
    for t,w in zip(toks,j['words']):
        assert re.sub(P,'',t)==re.sub(P,'',w[2]),(name,t,w[2]); w[2]=t
    json.dump(j,open(f'{A}/{name}.json','w',encoding='utf8'),ensure_ascii=False); return len(toks)
print('hijra',fix('hijra',open(f'{A}/hijra.txt',encoding='utf8').read()))
for c in json.load(open(f'{D}/companions.json',encoding='utf8')):
    s=c['stands'][0]; print(s['id'],fix(s['id'],re.sub(r'[\"\u200f]','',s['text']).strip()))
