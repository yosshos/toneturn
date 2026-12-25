import json,sys,statistics as S,collections as C
def load(f):
    G=C.defaultdict(dict)
    for l in open(f,encoding='utf-8'):
        try:o=json.loads(l)
        except: continue
        o['n']=sum(len(b['seq']) for b in o['B']); o['exs']=len({t[0] for b in o['B'] for t in b['seq']}); G[(o['track'],o['level'],o['T'],o['p'])][o['seed']]=o
    return G
a,b=load('tmpk/main.jsonl'),load('tmpk/over.jsonl')
# learners who reach the target tempo at least once: item's cleanBpm unknown here; use passes and exercises
for k in b:
    s=sorted(set(a[k])&set(b[k])); 
    if len(s)<2: continue
    d=[b[k][x]['passed']-a[k][x]['passed'] for x in s]; m=lambda G,f:S.mean(G[k][x][f] for x in s)
    se=S.stdev(d)/len(d)**.5
    print(f"{k[0]:9} L{k[1]} {k[2]} {k[3]} n{len(s)} | passes {m(a,'passed'):.1f} -> {m(b,'passed'):.1f} ({S.mean(d):+.1f} ± {1.96*se:.1f}) | min/pass {sum(a[k][x]['practised'] for x in s)/max(1,sum(a[k][x]['passed'] for x in s)):.0f} -> {sum(b[k][x]['practised'] for x in s)/max(1,sum(b[k][x]['passed'] for x in s)):.0f} | practised {m(a,'practised'):.0f} -> {m(b,'practised'):.0f} | takes {m(a,'n'):.0f} -> {m(b,'n'):.0f} | exercises met {m(a,'exs'):.0f} -> {m(b,'exs'):.0f} | sub rise {sum(a[k][x]['subRise']>0 for x in s)} -> {sum(b[k][x]['subRise']>0 for x in s)}")
