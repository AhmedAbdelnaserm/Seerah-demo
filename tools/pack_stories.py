"""Merge tools/stories_src/*.json -> data/stories.json, adding grade + section ids. Lint tashkeel."""
import json,glob,re,os,sys
R=os.path.join(os.path.dirname(__file__),'..')
D=re.compile('[\u064B-\u0652\u0670]'); AR=re.compile('[\u0621-\u064A]')
GR={'level':'unverified','label':'غير مراجع','basis':'مصدر تراثي مفتوح، بانتظار مراجعة الشيخ'}
out=[];bad=0
for f in sorted(glob.glob(f'{R}/tools/stories_src/*.json')):
    s=json.load(open(f,encoding='utf8'))
    for i,sec in enumerate(s['sections']):
        sec['id']=f"{s['id']}-{i+1}"; sec['grade']=GR
        for w in re.sub(r'[«»﴿﴾،؛:.؟()\u200f]',' ',sec['text']).split():
            core=re.sub('[ﷺ]','',w)
            if AR.search(core) and len(AR.findall(core))>=2 and not D.search(core):
                bad+=1; print('NO-TASHKEEL',sec['id'],w)
    s['grade']=GR; out.append(s)
json.dump(out,open(f'{R}/data/stories.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print('stories',len(out),'sections',sum(len(s['sections']) for s in out),'undiacritized words',bad)
