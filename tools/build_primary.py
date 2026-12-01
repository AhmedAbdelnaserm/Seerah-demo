"""Build primary-source chapters (birth, mission, Meccan period) from hadith-api editions.
Inputs: /tmp/h/ara-bukhari.json, /tmp/h/ara-muslim.json (downloaded from jsdelivr, see README).
Each event text is a verbatim contiguous excerpt of one hadith (start/end phrases matched ignoring tashkeel)."""
import json,re,os,sys
D=os.path.join(os.path.dirname(__file__),'..','data')
DIAC=re.compile(r'[\u064B-\u0652\u0670\u0640\u200f"\u2018\u2019{}\s]')
FOLD=str.maketrans('ىأإآة','يااah'.replace('ah','هه')[:5])
def norm_map(s):
    out=[];idx=[]
    for i,c in enumerate(s):
        if not DIAC.match(c): out.append(c.translate(FOLD));idx.append(i)
    return ''.join(out),idx
N=lambda s: DIAC.sub('',s).translate(FOLD)
B={'bukhari':json.load(open('/tmp/h/ara-bukhari.json',encoding='utf8'))['hadiths'],'muslim':json.load(open('/tmp/h/ara-muslim.json',encoding='utf8'))['hadiths']}
def get(col,n): return [h for h in B[col] if h['hadithnumber']==n][0]['text']
def excerpt(col,n,start,end=None):
    t=get(col,n); nt,idx=norm_map(t); s=nt.index(N(start))
    e=len(nt) if not end else nt.index(N(end),s)+len(N(end))
    a=idx[s]; b=len(t) if e>=len(nt) else idx[e-1]+1
    # include trailing combining marks of last letter
    while b<len(t) and re.match(r'[\u064B-\u0652\u0670]',t[b]): b+=1
    x=re.sub(r'\s+',' ',t[a:b]).strip().replace('\u200f','')
    return x
NAME={'bukhari':'صحيح البخاري','muslim':'صحيح مسلم'}
GR={'level':'sahih','label':'صحيح','basis':'مروي في الصحيحين (الكتاب من الصحيحين). التصنيف حسب الكتاب، لم يُراجع حكم كل حديث على حدة'}
def ev(i,order,title,col,n,start,end=None):
    return {'id':i,'order':order,'title':title,'titleNote':'عنوان تلخيصي من المطوّر، يراجعه المتخصص','level':1,
      'paras':[excerpt(col,n,start,end)],
      'source':{'sourceId':col,'title':NAME[col],'number':n,'verifyUrl':f'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-{col}/{n}.json','edition':'hadith-api (fawazahmed0)، طبعة عربية مشكولة'},
      'grade':GR}
CH=[
 {'id':'birth','title':'المولد والنشأة','summary':'مواقف من صحيح البخاري ومسلم عن المولد والطفولة والشباب','intro':{'text':'هذه المرحلة مبنية على نصوص أحاديث مروية في الصحيحين فقط، وليست سردًا تاريخيًا متصلًا. التواريخ التفصيلية (سنة المولد وتفاصيل الحمل والرضاعة) لم تُضف لأنها لم تُوثّق بعد من كتب السيرة الأصلية.'},'events':[
  ev('bi-01',1,'يوم الاثنين: يوم الميلاد وبدء الوحي','muslim',2747,'وسئل عن صوم يوم الاثنين','ذاك يوم ولدت فيه ويوم بعثت أو أنزل علي فيه'),
  ev('bi-02',2,'رعي الغنم','bukhari',2262,'ما بعث الله'),
  ev('bi-03',3,'شق الصدر','muslim',413,'أتاه جبريل'),
  ev('bi-04',4,'نقل الحجارة عند بناء الكعبة','bukhari',3829,'لما بنيت الكعبة')]},
 {'id':'mission','title':'البعثة والدعوة','summary':'بدء الوحي والدعوة الأولى','intro':{'text':'نصوص من الصحيحين عن بدء الوحي والدعوة. ما بعد ذلك من تفاصيل زمنية يحتاج مراجعة على كتب السيرة (ابن هشام وغيره).'},'events':[
  ev('mi-01',1,'بدء الوحي في غار حراء','bukhari',3,'أول ما بدئ به'),
  ev('mi-02',2,'فترة الوحي ونزول المدثر','bukhari',4,'بينا أنا أمشي','فحمي الوحي وتتابع'),
  ev('mi-03',3,'الدعوة الجهرية على الصفا','bukhari',4801,'صعد النبي'),
  ev('mi-04',4,'من آمن في البداية','bukhari',3857,'رأيت رسول الله')]},
 {'id':'meccan','title':'العهد المكي','summary':'الأذى والصبر ثم الإسراء وبيعة العقبة','intro':{'text':'نصوص من الصحيحين عن أحداث العهد المكي. الترتيب بين الأحداث هنا للعرض فقط وليس حكمًا بتسلسلها الزمني الدقيق.'},'events':[
  ev('me-01',1,'أشد ما صنعه المشركون','bukhari',3856,'أخبرني بأشد','أن يقول ربي الله الآية'),
  ev('me-02',2,'إسلام عمر وعزّة المسلمين','bukhari',3863,'ما زلنا أعزة'),
  ev('me-03',3,'مقاطعة بني هاشم (الحصار)','bukhari',1590,'من الغد يوم النحر','يسلموا إليهم النبي صلى الله عليه وسلم'),
  ev('me-04',4,'وفاة أبي طالب','bukhari',1360,'لما حضرت أبا طالب','ما كان للنبي الآية'),
  ev('me-05',5,'يوم الطائف','bukhari',3231,'هل أتى عليك'),
  ev('me-06',6,'انشقاق القمر','bukhari',3636,'انشق القمر','اشهدوا'),
  ev('me-07',7,'الإسراء والمعراج','muslim',411,'أتيت بالبراق'),
  ev('me-08',8,'بيعة العقبة','bukhari',3892,'عبادة بن الصامت'),
  ev('me-09',9,'هجرة النبي مع أبي بكر (رواية عائشة)','bukhari',3905,'لم أعقل أبوي')]}]
if __name__=='__main__':
    old=json.load(open(f'{D}/seerah_events.json',encoding='utf8'))
    old=[c for c in old if c['id'] not in {x['id'] for x in CH}]
    json.dump(CH+old,open(f'{D}/seerah_events.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
    for c in CH:
        for e in c['events']:
            p=e['paras'][0]; print(e['id'],len(p),'|',p[:70],'...',p[-60:])
