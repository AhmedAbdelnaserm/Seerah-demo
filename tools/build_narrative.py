"""Continuous seerah narrative (birth to death) from ar.wikipedia article 'محمد' sections (tools/raw/wikipedia-ar-muhammad.txt,
fetched with tools/wp_fetch.py). Cleaned, cut at sentence boundaries. Secondary source: graded 'unverified'.
Primary hadith evidence from data/seerah_events.json is linked per chapter."""
import json,os,re,sys
sys.path.insert(0,os.path.dirname(__file__))
from wp_fetch import secs
R=os.path.join(os.path.dirname(__file__),'..'); D=f'{R}/data'
ART={}
def load(name,file):
    ART[name]={h:bd for h,l,bd in secs(open(f'{R}/tools/raw/{file}',encoding='utf8').read())}
load('محمد','wikipedia-ar-muhammad.txt')
for n in ('بدر','أحد','تبوك','حنين'): load(f'غزوة {n}',f'wikipedia-ar-غزوة_{n}.txt')
ERA={'birth':'المولد والنشأة','mecca':'العهد المكي','medina':'العهد المدني'}
M='محمد'
def m(era,key,title,ev=(),lim=2300): return (era,M,[key],title,list(ev),lim)
C=[m('birth','خلفية تاريخية','الجزيرة العربية قبل البعثة'),
m('birth','نسبه','النسب الشريف'),
m('birth','ولادته','المولد',['bi-01']),
m('birth','نشأته','الطفولة والنشأة',['bi-02','bi-03']),
m('birth','شبابه','الشباب',['bi-04']),
m('birth','زواجه بخديجة','الزواج من خديجة'),
m('birth','مبشرات على قرب مبعثه','مبشرات البعثة'),
m('mecca','نزول الوحي','نزول الوحي',['mi-01','mi-02']),
m('mecca','بداية الدعوة','بداية الدعوة',['mi-04']),
m('mecca','الجهر بالدعوة','الجهر بالدعوة',['mi-03','me-01','me-02']),
m('mecca','الهجرة إلى الحبشة','الهجرة إلى الحبشة'),
m('mecca','حصار بني هاشم','حصار بني هاشم',['me-03','me-04']),
m('mecca','الخروج إلى الطائف','الخروج إلى الطائف',['me-05']),
m('mecca','الإسراء والمعراج','الإسراء والمعراج',['me-07']),
m('mecca','بيعة العقبة الأولى والثانية','بيعتا العقبة',['me-08']),
m('mecca','الهجرة إلى المدينة','الهجرة إلى المدينة',['me-09']),
m('medina','تأسيس الدولة الإسلامية','تأسيس الدولة في المدينة'),
m('medina','بدء الغزوات والقتال العسكري','بدء الغزوات والسرايا',lim=1900),
('medina','غزوة بدر',['intro','سبب المعركة','بداية المعركة','نتائج المعركة'],'غزوة بدر الكبرى',[],3000),
('medina','غزوة أحد',['intro','الأسباب','استعداد المسلمين','وصول قريش وحلفائها إلى أسوار المدينة المنورة','بعد المعركة'],'غزوة أحد',[],3000),
m('medina','حصار المدينة','غزوة الخندق'),
m('medina','صلح الحديبية','صلح الحديبية'),
m('medina','غزوتا خيبر ومؤتة','خيبر ومؤتة'),
m('medina','فتح مكة','فتح مكة'),
('medina','غزوة حنين',['intro','سبب الغزوة','بداية الغزوة','هزيمة ونصر'],'غزوة حنين',[],2800),
('medina','غزوة تبوك',['intro','سبب الغزوة','وصول الجيش إلى تبوك','تفرق جيش الروم وهروبهم','ما بعد المعركة'],'غزوة تبوك',[],2800),
m('medina','حجة الوداع','حجة الوداع'),
m('medina','وفاته','وفاة النبي'),
m('medina','بعد وفاته','بعد الوفاة')]
DROP=re.compile('[\u0610-\u061A\u06D6-\u06ED\u08D3-\u08FF\u200f\u200e\u06DD\u06DE]')
def clean(txt):
    out=[]
    for ln in txt.split('\n'):
        ln=ln.strip()
        if not ln: continue
        ln=re.sub(r'[:：]+$','.',ln)
        ln=re.sub(r'\[[^\]\n]{0,25}:\s*\d+[^\]\n]*\]','',ln)       # [النصر:1] refs
        ln=re.sub(r'﴿[^﴾]*﴾','',ln)                                  # Quranic verses in Uthmani script (not readable by TTS)
        ln=DROP.sub('',ln); ln=re.sub(r'\s+([،.؛])',r'\1',ln); ln=re.sub(r'\s{2,}',' ',ln).strip()
        ln=ln.replace('، والتي أنكر الشيعة معظمَ ما جاء فيها','')
        if len(ln)>25 and 'سفر التثنية' not in ln: out.append(ln)
    return out
def cut(paras,limit):
    out=[];n=0;trunc=False
    for p in paras:
        if n+len(p)<=limit: out.append(p); n+=len(p); continue
        room=limit-n
        if room>250:
            sents=re.split(r'(?<=[.!؟])\s+',p); acc=''
            for s in sents:
                if len(acc)+len(s)+1<=room: acc=(acc+' '+s).strip()
                else: break
            if acc: out.append(acc)
        trunc=True; break
    return out,trunc
def build():
    ch=[]
    for i,(era,art,keys,title,ev,lim) in enumerate(C,1):
        paras=[]
        for k in keys: paras+=clean(ART[art][k])
        p,trunc=cut(paras,lim); assert p,(art,keys)
        url='https://ar.wikipedia.org/wiki/'+art.replace(' ','_')
        ch.append({'id':f'n-{i:02d}','order':i,'era':era,'eraTitle':ERA[era],'title':title,'sectionTitle':'، '.join(keys),'paras':p,'excerpt':trunc,'evidence':ev,
          'source':{'sourceId':'wikipedia-ar','title':f'ويكيبيديا العربية: مقال «{art}»، قسم «{keys[0] if keys[0]!="intro" else "المقدمة"}»'+('' if len(keys)==1 else ' وأقسام قريبة'),'url':url+('#'+keys[0].replace(' ','_') if keys[0]!='intro' else '')},
          'grade':{'level':'unverified','label':'غير مراجع على مصدر أصلي','basis':'ملخص من مصدر ثانوي (ويكيبيديا) يعتمد على كتب السيرة، مع حذف الحواشي والاقتباسات التي لا تُقرأ صوتيًا. الأحاديث المرتبطة بالفصل (إن وُجدت) نصوص حرفية من الصحيحين.'}})
    return ch
if __name__=='__main__':
    ch=build(); json.dump(ch,open(f'{D}/narrative.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
    for c in ch: print(c['id'],c['title'],sum(map(len,c['paras'])),'cut' if c['excerpt'] else '')
    print(sum(sum(map(len,c['paras'])) for c in ch))
