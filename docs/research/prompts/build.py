import json,sys,collections,re
S=sys.argv[1]; d=json.load(open(S+'/inv.json',encoding='utf-8')); t=json.load(open(S+'/tags.json',encoding='utf-8')); tag=t['o']; sc=t['SUB_SCOPE']
print(collections.Counter(str(v) for v in tag.values()))
clean=lambda s:re.sub('[\u2060\u200e\u200f\u2066-\u2069]','',s).replace('|','/')
def rng(a,k=0):
    if not a: return '-'
    lo,hi=min(a),max(a); f=lambda x:(f'{x:.{k}f}')
    return f(lo) if f(lo)==f(hi) else f(lo)+'-'+f(hi)
AN={'technique':'Technique','touch':'Touch','time':'Time','harmony':'Harmony & voicings','comping':'Comping','solo':'Solo piano','improv':'Improvisation','byear':'By ear','reading':'Sight-reading','repertoire':'Repertoire'}
trk=lambda v:{'jazz':'J','classical':'C'}.get(str(v),'CJ')
HN={'R':'RH','L':'LH','RL':'HT'}
out=[]; cov=[]
for s in d['subs']:
    st=[x for x in d['steps'] if x['sub']==s['id']]; st.sort(key=lambda x:(99 if x['tier'] is None else x['tier'],x['id'].rsplit('-',1)[0],int(x['id'].rsplit('-',1)[1]) if x['id'].rsplit('-',1)[1].isdigit() else 0))
    k=sc.get(s['id'],{}); sd={'S':'shared by both tracks','V':'both tracks, a separate level in each','O':'only '+k.get('track','')}.get(k.get('kind'),'')
    if k.get('sBelow'): sd+=f" (shared below Level {k['sBelow']})"
    out.append(f"\n### {AN[s['area']]} > {s['name']['en']}  [{sd}; {len(st)} steps]")
    if not st: out.append('(no drill steps: see section 9, repertoire counts, or measured from other takes)')
    cnt={'C':[0]*9,'J':[0]*9}
    last=None
    for x in st:
        L=x['tier']; v=trk(tag.get(x['id']))
        if L is not None:
            for c in 'CJ':
                if c in v: cnt[c][min(8,int(L))]+=1
        if L!=last: out.append(f"\n**Level {L if L is not None else '(none)'}**"); last=L
        h='+'.join(HN.get(y,y) for y in x['hands'].split('/') if y)
        out.append(f"- {clean(x['title'])} | {h} | {v} | {x['v']}v | {rng(x['s'])}>{rng(x['g'])} | {rng(x['n'],1)} | {x['id']}")
    cov.append((AN[s['area']],s['name']['en'],k,cnt,len(st)))
tab=['| Area | Sub-area | Track | '+' | '.join(f'L{i}' for i in range(9))+' |','|---|---|---|'+'---|'*9]
for a,n,k,c,m in cov:
    if not m: continue
    if c['C']==c['J']: tab.append(f"| {a} | {n} | C+J | "+' | '.join(str(x) if x else '**0**' for x in c['C'])+' |')
    else:
        for z in 'CJ':
            if sum(c[z]) and not (k.get('kind')=='O' and k.get('track','')[0].upper()!=z): tab.append(f"| {a} | {n} | {z} | "+' | '.join(str(x) if x else '**0**' for x in c[z])+' |')
lib=collections.Counter((('etude' if p[0]=='etude' else 'piece'),p[1]) for p in d['lib'])
lt='| | '+' | '.join(f'L{i}' for i in range(9))+' |\n|---|'+'---|'*9+'\n'+'\n'.join(f"| {k}s | "+' | '.join(str(lib.get((k,i),0)) for i in range(9))+' |' for k in ('piece','etude'))
stg='\n'.join(f"- L{x['level']} {x['code']} ({x['sub']}): {clean(x['name']['en'])} | rules: {', '.join(x['cards'])} | {x['form']['kind']} | ♩{x['tempo'][0]}-{x['tempo'][1]} | {x['feel']}" for x in d['stages'])
rl=[]
for L in range(1,9):
    c=[x for x in d['cons'] if x['from']==L]
    if c: rl.append(f"- Level {L}: "+', '.join(f"{x['id']}{'*' if x.get('challenge') else ''}" for x in c))
json.dump({'inv':'\n'.join(out),'cov':'\n'.join(tab),'lib':lt,'stg':stg,'rules':'\n'.join(rl),'n':len(d['steps'])},open(S+'/parts.json','w',encoding='utf-8'))
print(len('\n'.join(out))); print('\n'.join(tab)); print(lt)
