"""Build data/*.json from cited sources. Nothing is typed by hand except short
developer titles (flagged) and name spellings. Run: python3 tools/build_data.py"""
import re,json,html,os
OUT=os.path.join(os.path.dirname(__file__),'..','data')
SRC='/tmp'  # raw page dumps (ar.wikipedia) + /tmp/h hadith-api editions
def strip(s): return re.sub(r'[\u064B-\u0652\u0670\u0640]','',s)
def norm(s): return re.sub('[أإآٱ]','ا',strip(s)).replace('ى','ي')
def clean(s): return re.sub(r'\s+',' ',re.sub(r'\[\[?\d*\]?\]\([^)]*\)|!\[[^\]]*\]\([^)]*\)|\[\d+\]','',s)).strip()
WIKI={'id':'wikipedia-ar','name':'ويكيبيديا العربية','type':'secondary','license':'CC BY-SA 4.0'}
GZ_URL='https://ar.wikipedia.org/wiki/غزوات_الرسول_محمد'
def pj(name,obj): json.dump(obj,open(os.path.join(OUT,name),'w',encoding='utf8'),ensure_ascii=False,indent=1)
UNV=dict(level='unverified',label='غير مراجع على مصدر أصلي',basis='منقول من مصدر ثانوي (ويكيبيديا)')

# ---- ghazawat
gz=[]
for l in open(f'{SRC}/gz.txt',encoding='utf8'):
    if re.match(r'^\| \d+ \|',l):
        c=[clean(x) for x in l.strip().strip('|').split('|')]
        if len(c)>=8:
            m=re.search(r'(\d+)\s*هـ',c[2]); 
            kind='حدث' if c[1].startswith(('صلح','فتح')) else 'غزوة'
            gz.append(dict(id=f'gz-{int(c[0]):02d}',order=int(c[0]),name=c[1],kind=kind,dateText=c[2],yearHijri=int(m[1]) if m else None,place=c[3],muslims=c[4] or None,opponents=c[5] or None,background=c[6] or None,outcome=c[7],
              source=dict(sourceId='wikipedia-ar',title='غزوات الرسول محمد',url=GZ_URL),grade=UNV))
pj('ghazawat.json',gz)

# ---- saraya
sr_lines=open(f'{SRC}/sr.txt',encoding='utf8').read().split('\n')
SR_URL='https://ar.wikipedia.org/wiki/قائمة_سرايا_الرسول_محمد'
details={}
for l in sr_lines:
    m=re.match(r'^\d\. (سرية [^ ]+(?: [^ ]+)?) حدثت في السنة ([^ ]+)',clean(l))
    if re.match(r'^\d\. سرية',l):
        t=clean(l); y=re.search(r'السنة (الأولى|الثانية)',t); 
        ld=re.search(r'(?:على رأسها|بقيادة) (.+?)[\.،]',t)
        details[t.split(' ')[2]+' '+t.split(' ')[3] if False else t]= (y[1] if y else None, ld[1] if ld else None)
sr=[]
for l in sr_lines:
    if re.match(r'^\| \d+ \|',l):
        c=[clean(x) for x in l.strip().strip('|').split('|')]
        sr.append(dict(id=f'sr-{int(c[0]):02d}',order=int(c[0]),name=c[1],note=None,source=dict(sourceId='wikipedia-ar',title='قائمة سرايا الرسول محمد',url=SR_URL),grade=UNV))
# 4 detailed entries stated on the page
extra={1:('السنة الأولى للهجرة','حمزة بن عبد المطلب','سرية سيف البحر'),2:('السنة الأولى للهجرة','عبيدة بن الحارث بن عبد المطلب','سرية رابغ'),3:('السنة الأولى للهجرة','سعد بن أبي وقاص','سرية الخرار'),4:('السنة الثانية للهجرة','عبد الله بن جحش الأسدي','سرية نخلة')}
for s in sr:
    if s['order'] in extra:
        y,l,alt=extra[s['order']]; s['yearText']=y; s['leader']=l; s['alsoKnownAs']=alt
pj('saraya.json',sr)

# ---- caliphs
KH_URL='https://ar.wikipedia.org/wiki/الخلفاء_الراشدون'
cal=[]
names={'أبو بكر الصديق':'abu-bakr','عمر بن الخطاب':'umar','عثمان بن عفان':'uthman','علي بن أبي طالب':'ali'}
for l in open(f'{SRC}/kh.txt',encoding='utf8'):
    m=re.match(r'^\| (أبو بكر الصديق|عمر بن الخطاب|عثمان بن عفان|علي بن أبي طالب) \| ([^|]+) \| ([^|]+) \|',l)
    if m: cal.append(dict(id=names[m[1]],order=len(cal)+1,name=m[1],caliphate=m[2].strip(),life=m[3].strip(),source=dict(sourceId='wikipedia-ar',title='الخلفاء الراشدون',url=KH_URL),grade=UNV))
pj('caliphs.json',cal)

# ---- companions (sourced hadith from Sahih al-Bukhari / Sahih Muslim via hadith-api)
B={h['hadithnumber']:h for h in json.load(open('/tmp/h/ara-bukhari.json',encoding='utf8'))['hadiths']}
M={h['hadithnumber']:h for h in json.load(open('/tmp/h/ara-muslim.json',encoding='utf8'))['hadiths']}
def extract(text,frm,to=None):
    s=norm(text); i=s.index(norm(frm)); j=len(s) if to is None else s.index(norm(to),i)+len(norm(to))
    # map stripped idx -> original idx
    idx=[k for k,ch in enumerate(text) if not re.match(r'[\u064B-\u0652\u0670\u0640]',ch)]
    end=idx[j-1]+1 if j<=len(idx) else len(text)
    while end<len(text) and re.match(r'[\u064B-\u0652\u0670]',text[end]): end+=1
    return text[idx[i]:end].replace('\u200f','').strip(' ‏"')
TEN_URL='https://ar.wikipedia.org/wiki/العشرة_المبشرون_بالجنة'
ten_rows=[]
for l in open(f'{SRC}/ten.txt',encoding='utf8'):
    if l.startswith('| ') and re.search(r'\(.*هـ',l):
        c=[clean(x) for x in l.strip().strip('|').split('|')]
        if len(c)>=5: ten_rows.append(dict(raw=c[1],life=c[2],burial=c[3]))
def life_for(key):
    for r in ten_rows:
        if strip(key) in strip(r['raw']): return r
    return None
C=[ # id,name,ten,key for life,tag,title,collection,num,from,to
('abu-bakr','أبو بكر الصديق',True,'أبو بكر','الصحبة والثقة بالله','مع النبي في الغار','bukhari',3653,'قلت للنبي',None),
('umar','عمر بن الخطاب',True,'عمر','الغيرة والمكانة','غَيرة عمر وقصره في الجنة','bukhari',3680,'بينا نحن عند رسول الله',None),
('uthman','عثمان بن عفان',True,'عثمان','الحياء','الحياء: رجل تستحيي منه الملائكة','muslim',6209,'كان رسول الله صلى الله عليه وسلم مضطجعا',None),
('ali','علي بن أبي طالب',True,'علي','الشجاعة والدعوة بالحسنى','الراية يوم خيبر ووصية الدعوة قبل القتال','bukhari',2942,'سمع النبي',None),
('talha','طلحة بن عبيد الله',True,'طلحة','الثبات','الثبات مع النبي في القتال','bukhari',3722,'لم يبق مع النبي','طلحة وسعد'),
('zubayr','الزبير بن العوام',True,'الزبير','المبادرة والفداء','المبادرة بمهمة الخندق: حواريّ النبي','bukhari',2846,'قال قال النبي',None),
('abd-al-rahman','عبد الرحمن بن عوف',True,'عبد الر','التعفف والعمل','التعفف والسعي في السوق','bukhari',3780,'لما قدموا المدينة',None),
('saad','سعد بن أبي وقاص',True,'سعد بن','الفداء والرماية','«ارم فداك أبي وأمي»','bukhari',2905,'ما رأيت النبي','وأمي'),
('abu-ubayda','أبو عبيدة بن الجراح',True,'أبو عبيدة','الأمانة','أمين هذه الأمة','bukhari',3744,'ان رسول الله',None),
('said-bin-zayd','سعيد بن زيد',True,'سعيد','الورع في الحقوق','التحذير من أخذ الحق بغير وجه','bukhari',3198,'انه خاصمته','سبع ارضين'),
('musab','مصعب بن عمير',False,None,'التضحية والهجرة لله','هجرة لله وقلة المتاع عند الاستشهاد','bukhari',1276,'هاجرنا مع النبي',None),
('bilal','بلال بن رباح',False,None,'الثبات ومكانته','«أبو بكر سيدنا وأعتق سيدنا» (بلال)','bukhari',3754,'كان عمر يقول','بلالا'),
]
COL={'bukhari':('صحيح البخاري',B,'ara-bukhari'),'muslim':('صحيح مسلم',M,'ara-muslim')}
comp=[]
for cid,name,ten,key,tag,title,col,num,frm,to in C:
    cname,src,ed=COL[col]; h=src[num]
    text=extract(h['text'],frm,to)
    assert strip(text) in strip(h['text']).replace('\u200f',''), cid
    lf=life_for(key) if key else None
    comp.append(dict(id=cid,name=name,tenPromised=ten,
      life=lf['life'] if lf else None,burial=lf['burial'] if lf else None,
      lifeSource=dict(sourceId='wikipedia-ar',title='العشرة المبشرون بالجنة',url=TEN_URL) if lf else None,
      lifeGrade=UNV if lf else None,
      stands=[dict(id=f'{cid}-1',tag=tag,title=title,titleNote='عنوان تلخيصي من المطوّر، يراجعه المتخصص',
        text=text,
        source=dict(sourceId=col,title=cname,reference=f"كتاب {h['reference']['book']}، حديث {h['reference']['hadith']} (داخل الكتاب)",number=num,
                    verifyUrl=f'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/{ed}/{num}.json',
                    edition='hadith-api (fawazahmed0)، طبعة عربية مشكولة'),
        grade=dict(level='sahih',label='صحيح',basis=f'مروي في {cname} (الكتاب من الصحيحين). التصنيف حسب الكتاب، لم يُراجع حكم كل حديث على حدة'))]))
pj('companions.json',comp)

# ---- sources registry
pj('sources.json',[
 dict(id='wikipedia-ar',name='ويكيبيديا العربية',type='secondary',license='CC BY-SA 4.0',url='https://ar.wikipedia.org',note='مصدر ثانوي. يحتاج مراجعة على كتب السيرة والحديث قبل النشر.'),
 dict(id='bukhari',name='صحيح البخاري',type='primary',license='نص تراثي. النسخة الإلكترونية من مشروع hadith-api (راجع ترخيص المشروع قبل النشر)',url='https://github.com/fawazahmed0/hadith-api'),
 dict(id='muslim',name='صحيح مسلم',type='primary',license='نص تراثي. النسخة الإلكترونية من مشروع hadith-api (راجع ترخيص المشروع قبل النشر)',url='https://github.com/fawazahmed0/hadith-api'),
 dict(id='osm',name='OpenStreetMap / Wikipedia (إحداثيات)',type='data',license='ODbL / CC BY-SA',url='https://www.openstreetmap.org/copyright')])

# ---- seerah chapters from Hijra article (secondary)
HJ_URL='https://ar.wikipedia.org/wiki/الهجرة_النبوية'
lines=open(f'{SRC}/hj.txt',encoding='utf8').read().split('\n')
ev=[];cur=None
for n,l in enumerate(lines[11:166],start=12):
    if l.startswith('## ') or l.startswith('### ') or l.startswith('#### '):
        cur=dict(id=f'hj-{len(ev)+1:02d}',order=len(ev)+1,title=l.lstrip('# ').strip(),level=len(l)-len(l.lstrip('#')),paras=[]);ev.append(cur)
    elif cur is not None and l.strip() and not l.startswith(('|','!','- ','* ')):
        t=clean(l)
        if len(t)>40: cur['paras'].append(t)
ev=[e for e in ev if e['paras']]
for i,e in enumerate(ev,1): e['order']=i; e['id']=f'hj-{i:02d}'; e['source']=dict(sourceId='wikipedia-ar',title='الهجرة النبوية',url=HJ_URL); e['grade']=UNV
pj('seerah_events.json',[dict(id='hijra',title='الهجرة النبوية',summary='من العقبة إلى وصول المدينة',events=ev,
   intro=dict(text=open('/tmp/hijra.txt',encoding='utf8').read().split('\n')[0]))])
print('gz',len(gz),'sr',len(sr),'cal',len(cal),'comp',len(comp),'hijra events',len(ev))
for c in comp: print(c['id'],len(c['stands'][0]['text']),c['life'] is not None)
