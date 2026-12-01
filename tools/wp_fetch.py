import json,urllib.request,urllib.parse,sys,re
def extract(title):
    u='https://ar.wikipedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','prop':'extracts','explaintext':1,'titles':title,'format':'json','redirects':1})
    j=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40))
    return list(j['query']['pages'].values())[0].get('extract','')
def secs(t):
    parts=re.split(r'\n(={2,4}) ([^=\n]+?) \1\n',t); out=[('intro',2,parts[0])]
    for i in range(1,len(parts),3): out.append((parts[i+1],len(parts[i]),parts[i+2]))
    return out
if __name__=='__main__':
    t=extract(sys.argv[1]); open('/tmp/wp_'+sys.argv[1].replace(' ','_')+'.txt','w',encoding='utf8').write(t)
    for h,l,b in secs(t): print(l,h,len(b))
