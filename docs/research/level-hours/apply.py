import csv,json,re,sys,collections
sys.stdout.reconfigure(encoding='utf-8')
S=sys.argv[1]
R=list(csv.DictReader(open('docs/research/ledger/ledger.csv',encoding='utf-8')))
d={r['id']:r for r in json.load(open(S+'/steps.json',encoding='utf-8'))}
def ids(s):
    out=[];pre=None
    for m in re.finditer(r'([a-z][a-z0-9]*(?:-[a-z][a-z0-9]*)*)-(\d+)(?:\s*(?:to|–)\s*-?(\d+))?|(?<![\w])-(\d+)(?:\s*to\s*-?(\d+))?',s):
        if m.group(1): pre=m.group(1); a=int(m.group(2)); b=int(m.group(3) or a)
        elif pre: a=int(m.group(4)); b=int(m.group(5) or a)
        else: continue
        for n in range(a,min(b,a+40)+1):
            k=f'{pre}-{n}'
            if k in d: out.append(k)
    return out
mv={};mg={};sh=set();why={}
for r in R:
    if r['status']!='todo': continue
    n=r['notes'] or ''; t=r['text']; p=[x.strip() for x in t.split('|')]
    if 'level move' in n or 'level move' in r['decision']:
        if len(p)<3: continue
        I=ids(p[0]); m=re.findall(r'L\s?(\d)',p[2])
        if 'beyond' in p[2] and not m:
            for i in I: sh.add(i); why[i]=r['id']
        elif m and I:
            for j,i in enumerate(I): mv[i]=int(m[j] if len(m)==len(I) else m[0]); why[i]=r['id']
    elif 'merge two steps' in n and len(p)>=2:
        a=ids(p[0]); b=ids(p[1])
        if a and b:
            for i in b:
                if i!=a[0]: mg[i]=a[0]; why[i]=r['id']
    elif 'shelve above Level 8' in n:
        for i in ids(p[0]): sh.add(i); why[i]=r['id']
if __name__=='__main__':
    print('moves',len(mv),'merges',len(mg),'shelve',len(sh))
    ch=[(d[i]['tier'],mv[i]) for i in mv if d[i]['tier']!=mv[i]]; print('real moves',len(ch),collections.Counter(ch).most_common(20))
    c=json.load(open(S+'/calc2.json',encoding='utf-8'))
    for tr in('jazz','classical'):
        X=[x for x in c if x['track']==tr and x['q']==1]
        def row(f): return f
        b=[0]*10;a=[0]*10;nb=[0]*10;na=[0]*10
        for x in X:
            L=x['L']; b[L]+=x['t']/3600; nb[L]+=1
            if x['id'] in mg: continue
            L2=9 if x['id'] in sh else mv.get(x['id'],L)
            L2=min(9,L2); a[L2]+=x['t']/3600; na[L2]+=1
        print(tr,'before',[round(v,1) for v in b[:9]],nb[:9]); print(tr,'after ',[round(v,1) for v in a],na)
    json.dump({'mv':mv,'mg':mg,'sh':sorted(sh),'why':why},open(S+'/moves.json','w'))
