import random,sys
W={'handL':2,'handR':2,'inv1':2,'inv2':2,'inv3':2,'pivot':2,'half':2,'encl':1,'maj6d':2,'min6d':2,'dom7d':1,'b5d':1,'range':1,'start':1,'contrary':1}
AX={'handL':'hand','handR':'hand','inv1':'shape','inv2':'shape','inv3':'shape','pivot':'shape','half':'wrap','encl':'wrap','maj6d':'scale','min6d':'scale','dom7d':'scale','b5d':'scale','range':'rng','start':'rng','contrary':'rng'}
EX={'7th chords on every degree':set(W),
    'triads on every degree':set(W)-{'inv3','pivot'},
    'every other note':set(W)-{'inv2','inv3','pivot'}|{'inv1'}}
def run(vals,mode,cap=3,N=40,seed=1,takes_forms=2):
    random.seed(seed); last={v:None for v in vals}; seen={}  # sessions containing
    hist={v:[] for v in vals}
    keys=[(i//2)%12 + (12 if i%2 else 0) for i in range(N)]
    for t in range(N):
        k=keys[t]; major=k<12
        ok=lambda v: not(v=='maj6d' and not major) and not(v=='min6d' and major) and not (v in('dom7d','b5d') and not major)
        got=set()
        for _ in range(takes_forms):
            el=[v for v in vals if ok(v) and v not in got]
            pr=lambda v:((t-last[v])*W[v] if last[v] is not None else 1e6+W[v]) if True else 0
            el.sort(key=pr,reverse=True)
            prim=el[0]; take=[prim]
            if mode=='combine':
                axes={AX[prim]}
                for v in el[1:]:
                    if len(take)>=cap: break
                    if last[v] is None or AX[v] in axes: continue   # extras must be passed values on other axes
                    take.append(v); axes.add(AX[v])
            for v in take: got.add(v)
        for v in got: last[v]=t; hist[v].append(t)
    out={}
    for v in vals:
        h=hist[v]
        if len(h)<2: out[v]=N; continue
        gaps=[b-a for a,b in zip(h,h[1:])]+[N-h[-1]]
        out[v]=max(gaps[1:] if len(gaps)>1 else gaps)  # drop the introduction gap
    return out
for mode in('single','combine'):
  for cap in((1,) if mode=='single' else (2,3)):
    for name,vals in EX.items():
        worst={}
        for seed in range(30):
            r=run(sorted(vals),mode,cap,seed=seed)
            for v,g in r.items(): worst[v]=max(worst.get(v,0),g)
        top=sorted(worst.items(),key=lambda x:-x[1])[:5]
        print(mode,cap,name,len(vals),'max',max(worst.values()),'pivot',worst.get('pivot'),'maj6d',worst.get('maj6d'),'min6d',worst.get('min6d'),'worst',top[:4])
