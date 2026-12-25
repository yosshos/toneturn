import json,sys,statistics as S,collections as C
G=C.defaultdict(list)
def ana(o):
    m=dict(runs=[],run=0,ex=0,blocks=0,b3=0,b8=0,brk=0,exb=0,ex8=0,forms=[],one=0,big=0,mrun=0,m4=0,early=0,exs=0,takes=0,worst='',exworst='',xm=0,v=0,un=0,bmin=0,hist=C.Counter())
    for b in o['B']:
        q=b['seq']
        if not q: continue
        m['blocks']+=1; m['takes']+=len(q); m['early']+=b['early']; m['v']+=sum(t[4]=='v' for t in q); m['un']+=b.get('un',0)>0; m['bmin']+=b['min']; 
        runs=[]; i=0
        while i<len(q):
            j=i
            while j<len(q) and q[j][0]==q[i][0] and q[j][1]==q[i][1]: j+=1
            runs.append(q[i:j]); i=j
        mr=max(len(r) for r in runs)
        if mr>m['run']: m['run']=mr; r=max(runs,key=len); m['worst']=f"{r[0][1]} {b['tag']} {b['min']}m"
        m['b3']+=mr>3
        m['brk']+=any(len(r)>5 or (len(r)>3 and not all(x[2] for x in r[2:-1])) for r in runs)
        byx=C.defaultdict(list)
        for t in q: byx[t[0]].append(t)
        m['exs']+=len(byx); mx=max(len(v) for v in byx.values())
        if mx>m['ex']: m['ex']=mx; k=max(byx,key=lambda k:len(byx[k])); m['exworst']=f"{k} {b['tag']} {b['min']}m"
        m['b8']+=mx>8
        for v in byx.values():
            if len(v)>=4: m['big']+=1; f=len({t[1] for t in v}); m['forms'].append(f); m['one']+=f==1
            r=0; best=0
            for t in v:
                r=0 if t[2] else r+1; best=max(best,r)
            m['mrun']=max(m['mrun'],best); m['m4']+=best>=5; m['exb']+=1
    return m
for l in open(sys.argv[1],encoding='utf-8'):
    try: o=json.loads(l)
    except: continue
    k=(o['track'],o['level'],o['T'],o['p'],o.get('mod') or 'work'); m=ana(o); m['o']={x:o[x] for x in ('practised','served','passed','passMin','firstRise','riseN','firstSub','subRise','touched')}; G[k].append(m)
med=lambda x:S.median(x) if x else 0
print('track lvl T p mod | n | same-form run med/max, blocks>3 %, breaks rule1 % | ex/block med/max, blocks>8 % | forms(4+ takes) avg, one form % | misses in row med/max | exercises/block | passes/learner, practice min per pass, own min med | area rise % (min) , sub rise % (min) | variation takes %, unused block min %, takes/block')
def pc(a,b): return round(100*a/max(1,b))
for k in sorted(G,key=lambda k:(k[4],['jazz','classical','guitar','drums'].index(k[0]),k[1],k[2],-k[3])):
    v=G[k]; O=[m['o'] for m in v]; sm=lambda f:sum(m[f] for m in v)
    F=[f for m in v for f in m['forms']]; pm=[x for o in O for x in o['passMin']]; ps=sum(o['passed'] for o in O)
    ar=[o['firstRise'] for o in O if o['firstRise']>0]; sr=[o['firstSub'] for o in O if o['firstSub']>0]
    w=max(v,key=lambda m:m['run']); x=max(v,key=lambda m:m['ex'])
    print(f"{k[0][:6]:6} L{k[1]} {k[2]} {k[3]} {k[4]} | {len(v)} | {med([m['run'] for m in v]):.0f}/{w['run']} {pc(sm('b3'),sm('blocks'))}% {pc(sm('brk'),sm('blocks'))}% | {med([m['ex'] for m in v]):.0f}/{x['ex']} {pc(sm('b8'),sm('blocks'))}% | {S.mean(F) if F else 0:.1f} {pc(sm('one'),sm('big'))}% | {med([m['mrun'] for m in v]):.0f}/{max(m['mrun'] for m in v)} | {sm('exs')/max(1,sm('blocks')):.1f} | {ps/len(v):.1f} {sum(o['practised'] for o in O)/max(1,ps):.0f} {med(pm):.1f} | {pc(len(ar),len(v))}% {med(ar):.0f} , {pc(len(sr),len(v))}% {med(sr):.0f} | v{pc(sm('v'),sm('takes'))}% early{pc(sm('early'),sm('bmin'))}% {sm('takes')/max(1,sm('blocks')):.0f}" + (f" || {w['worst']} ; {x['exworst']}" if len(sys.argv)>2 else ''))
