"""SPEC-HAND-LOAD core-idea check (2026-12-24). READ-ONLY: SELECTs only, aggregate output, no ids/emails/tokens printed.
Usage (from the main repo root, where .env.local lives): python -I <this file>
Needs SUPABASE_TOKEN in .env.local (never printed)."""
import json, re, sys, pathlib, urllib.request, collections, math, random, statistics as S, datetime as D
from math import comb
REF = 'jgmahngenrpqnvbvpztf'
def q(sql):
    assert re.match(r'^\s*select\b', sql, re.I)
    env = pathlib.Path('.env.local').read_text(encoding='utf-8')
    tok = re.search(r'^\s*SUPABASE_TOKEN\s*=\s*(.+)$', env, re.M).group(1).strip().strip('"').strip("'")
    req = urllib.request.Request(f'https://api.supabase.com/v1/projects/{REF}/database/query', data=json.dumps({'query': sql}).encode(),
        headers={'Authorization': f'Bearer {tok}', 'User-Agent': 'toneturn-db', 'Content-Type': 'application/json'}, method='POST')
    return json.loads(urllib.request.urlopen(req).read().decode())
# user_id is never selected
TD = q("select kind,item_id,at,verdict,tempo,acc,d - 'ex' - 'notes' d from toneturn_take_details order by at")
CT = q("select item_id,at,trace from toneturn_calib_traces order by at")
print('takes', len(TD), 'traces', len(CT))

print('\n===== A: load bins, rel-to-best, labelling')
td=TD
def t(s): return D.datetime.fromisoformat(s.replace(' ','T').replace('+00','+00:00'))
for r in td: r['t']=t(r['at'])
def hand(i):
    m=re.search(r':(RL|R|L)(?::|$)',i); return m.group(1) if m else '?'
dr=[r for r in td if r['kind']=='drill' and r['d'].get('n')]
print('drill takes with n',len(dr))
# sessions (any kind) for rest detection: take-level load events for both drills and pieces (pieces both hands)
ev=[r for r in td if r['d'].get('dur')]
TAU=10*60.0
def run(tau):
    load={'R':0.0,'L':0.0}; lastt=None; rows=[]
    best={}
    for r in td:
        # decay
        if lastt is not None:
            dt=(r['t']-lastt).total_seconds()
            for h in load: load[h]*=math.exp(-dt/tau)
        lastt=r['t']
        if r['kind']=='drill' and r['d'].get('n'):
            h=hand(r['item_id']); dur=(r['d'].get('dur') or 0)/1000
            clean=r['verdict']=='clean'
            key=r['item_id']
            b=best.get(key)
            rel=(r['tempo']/b) if (b and r['tempo']) else None
            hh=['R','L'] if h=='RL' else [h]
            L0=max(load[x] for x in hh) if h in('R','L','RL') else None
            rows.append((h,L0,clean,r['verdict'],rel,r['d']['fam'],r['tempo'],key))
            if clean and r['tempo']: best[key]=max(best.get(key,0),r['tempo'])
            for x in hh: load[x]+=dur
        elif r['d'].get('dur'):
            for x in 'RL': load[x]+= r['d']['dur']/1000
    return rows
rows=run(TAU)
bins=[(0,60),(60,180),(180,400),(400,9999)]
print('load(s, 10min decay) bin: n, notclean share (almost counted separately)')
for lo,hi in bins:
    xs=[x for x in rows if x[1] is not None and lo<=x[1]<hi]
    if xs: print(lo,hi,len(xs),'not',round(sum(1 for x in xs if x[3]=='not')/len(xs),3),'almost',round(sum(1 for x in xs if x[3]=='almost')/len(xs),3))
print('by rel to own best clean (this item):')
for lo,hi in [(0,0.95),(0.95,1.0001),(1.0001,1.1),(1.1,9)]:
    xs=[x for x in rows if x[4] is not None and lo<=x[4]<hi]
    if xs: print(lo,hi,len(xs),'clean',round(sum(1 for x in xs if x[2])/len(xs),3))
print('first-ever (no best):',sum(1 for x in rows if x[4] is None))
# joint: rel>=0.95 and low vs high load
for lo,hi in [(0,150),(150,9999)]:
    xs=[x for x in rows if x[4] is not None and x[4]>=0.95 and x[1] is not None and lo<=x[1]<hi]
    print('rel>=.95 load',lo,hi,len(xs),'clean',round(sum(1 for x in xs if x[2])/max(1,len(xs)),3))
for lo,hi in [(0,150),(150,9999)]:
    xs=[x for x in rows if x[4] is not None and x[4]<0.95 and x[1] is not None and lo<=x[1]<hi]
    print('rel<.95 load',lo,hi,len(xs),'clean',round(sum(1 for x in xs if x[2])/max(1,len(xs)),3))
print('---- fisher')
def fisher(a,b,c,d):
    # one-sided: P(X<=a) for table [[a,b],[c,d]] rows: lowload clean/not, highload clean/not -> test high load worse
    n=a+b+c+d; r1=a+b; c1=a+c
    def p(x): return comb(r1,x)*comb(n-r1,c1-x)/comb(n,c1)
    lo=max(0,c1-(n-r1)); return sum(p(x) for x in range(lo,min(r1,c1)+1) if p(x)<=p(a)+1e-12)
print('two-sided p (rel>=.95: load<150 25/28 vs >=150 16/32)', round(fisher(25,3,16,16),4))
# first-ever vs later
fe=[x for x in rows if x[4] is None]; lt=[x for x in rows if x[4] is not None]
print('first take of an item id: n',len(fe),'clean',round(sum(x[2] for x in fe)/len(fe),3),' later takes n',len(lt),'clean',round(sum(x[2] for x in lt)/len(lt),3))
# among later takes: after a clean at same id, drop to non-clean
byid=collections.defaultdict(list)
for x in rows: byid[x[7]].append(x)
drops=0;cl=0
for k,v in byid.items():
    for a,b in zip(v,v[1:]):
        if a[2]:
            cl+=1; drops+= (not b[2])
print('clean->next take of same id not clean:',drops,'of',cl)
print('---- rule-based labelling of non-clean drill takes')
lab=collections.Counter()
seenfam=set()
for x in rows:
    pass
nonc=[x for x in rows if not x[2]]
for x in nonc:
    h,L0,clean,v,rel,fam,tempo,key=x
    if rel is None: l='new material (first take of this id)'
    elif rel>1.05: l='speed past own best'
    elif L0 is not None and L0>=150: l='high decayed load'
    else: l='unclear'
    lab[l]+=1
print(len(nonc),'non-clean of',len(rows)); print(lab)
reads=[x for x in rows if x[5]=='k-read']; print('reading-family takes',len(reads),'non-clean',sum(not x[2] for x in reads))

print('\n===== B: pieces')
td=TD; ct=CT
def t(s): return D.datetime.fromisoformat(s.replace(' ','T').replace('+00','+00:00').replace('Z','+00:00'))
for r in td: r['t']=t(r['at'])
# ---- pieces: not-clean share by minutes of playing since last rest >=5 min (active time) and by take index in unbroken run
pc=[r for r in td if r['kind']=='piece']
act=0.0;lastt=None;rows=[]
for r in td:
    if lastt is not None and (r['t']-lastt).total_seconds()>300: act=0.0
    lastt=r['t']
    if r['kind']=='piece':
        rows.append((act, r['verdict'], r['d'].get('task'), r['tempo']))
    act+=(r['d'].get('dur') or 0)/1000
print('piece takes',len(rows))
for lo,hi in [(0,120),(120,600),(600,1200),(1200,2400),(2400,1e9)]:
    xs=[x for x in rows if lo<=x[0]<hi]
    if xs: print('active s since 5-min rest',lo,hi,len(xs),'not-clean share',round(sum(x[1]!='clean' for x in xs)/len(xs),3))
# per-task
for task in ('chunk','seam','join','loop','warm'):
    xs=[x for x in rows if x[2]==task]
    if xs: print(task,len(xs),round(sum(x[1]!='clean' for x in xs)/len(xs),3))
# ---- within-session first-vs-last third for piece takes: not-clean share rises?

print('\n===== C: same place, per-note')
ct=CT; td=TD
def t(s): return D.datetime.fromisoformat(s.replace(' ','T').replace('+00','+00:00').replace('Z','+00:00'))
nl=[]
for r in ct:
    tr=r['trace']
    if 'nl' in tr:
        r['t']=t(r['at']); nl.append(r)
nl.sort(key=lambda r:r['t'])
def hand(i):
    m=re.search(r':(RL|R|L)(?::|$)',i); return m.group(1) if m else '?'
# same-place: per item id with >=2 takes with errors: Jaccard of error index sets / share of errors on the modal index
byid=collections.defaultdict(list)
for r in nl:
    n=r['trace']['nl']; e={i for i,p in enumerate(n['p']) if p is None or p!=0}
    byid[r['item_id']].append((r['t'],e,len(n['h']),r['trace']['bpm']))
pairs=0;same=0;jac=[]
for k,v in byid.items():
    err=[x for x in v if x[1]]
    for a in range(len(err)):
        for b in range(a+1,len(err)):
            if err[a][2]!=err[b][2]: continue
            A,B=err[a][1],err[b][1]; pairs+=1; jac.append(len(A&B)/len(A|B))
            if A&B: same+=1
print('pairs of error takes of the same id/same length',pairs,'share sharing >=1 error position',round(same/max(1,pairs),3),'mean jaccard',round(S.mean(jac),3) if jac else None)
# chance level: random index sets of the same sizes
import random; random.seed(1); ch=[]
for k,v in byid.items():
    err=[x for x in v if x[1]]
    for a in range(len(err)):
        for b in range(a+1,len(err)):
            if err[a][2]!=err[b][2]: continue
            L=err[a][2]; A=set(random.sample(range(L),len(err[a][1]))); B=set(random.sample(range(L),len(err[b][1])))
            ch.append(1 if A&B else 0)
print('chance share sharing a position',round(S.mean(ch),3))
# error-position by note class x (u=thumb under, o=over, l=leap etc) vs base rate
cls=collections.Counter(); clsE=collections.Counter()
for r in nl:
    n=r['trace']['nl']
    for x,p in zip(n['x'],n['p']):
        cls[x]+=1; clsE[x]+= (p is None or p!=0)
print({k:(cls[k],round(clsE[k]/cls[k],3)) for k in cls})
# hand-run sequences in nl (single hand takes only: id hand R or L)
seq=[(r['t'],hand(r['item_id']),r['trace']['verdict'],r['trace']['bpm'],r['item_id']) for r in nl]
print(collections.Counter(s[1] for s in seq))

print('\n===== D: recovery, fatigue signature')
td=TD; ct=CT
def t(s): return D.datetime.fromisoformat(s.replace(' ','T').replace('+00','+00:00').replace('Z','+00:00'))
for r in td: r['t']=t(r['at'])
def hand(i):
    m=re.search(r':(RL|R|L)(?::|$)',i); return m.group(1) if m else '?'
dr=[r for r in td if r['kind']=='drill' and r['d'].get('n')]
# recovery: take a not-clean take of single-hand item H at index i; the next take of the SAME item id after >=1 intervening take of the other single hand (L<->R) within 20 min. compare with same-item immediate retry (no intervening).
imm=[];sw=[]
for i,r in enumerate(dr):
    if r['verdict']=='clean': continue
    h=hand(r['item_id'])
    if h not in('R','L'): continue
    # next take
    for j in range(i+1,min(i+6,len(dr))):
        if (dr[j]['t']-r['t']).total_seconds()>1200: break
        if dr[j]['item_id']==r['item_id']:
            between=dr[i+1:j]
            if not between: imm.append(dr[j]['verdict']=='clean')
            elif any(hand(b['item_id'])=={'R':'L','L':'R'}[h] for b in between): sw.append(dr[j]['verdict']=='clean')
            break
print('after a non-clean single-hand take: retry at once',len(imm),'clean',sum(imm),'| retry after the other hand worked',len(sw),'clean',sum(sw))
# piece/any: not-clean then rest>=5min then same item
rest=[];nor=[]
allt=[r for r in td if r['kind'] in('drill','piece')]
for i,r in enumerate(allt):
    if r['verdict']=='clean': continue
    for j in range(i+1,len(allt)):
        if allt[j]['item_id']==r['item_id']:
            gap=(allt[j]['t']-r['t']).total_seconds()
            if gap<=3600: (rest if gap>=300 else nor).append(allt[j]['verdict']=='clean')
            break
print('any kind: next take of same item after non-clean: <5min',len(nor),'clean',sum(nor),'| 5-60 min',len(rest),'clean',sum(rest))
# fatigue signature per take: velocity creep + sd (nl takes), consecutive same-hand takes in a session
nl=[r for r in ct if 'nl' in r['trace']]
for r in nl: r['t']=t(r['at'])
nl.sort(key=lambda r:r['t'])
def feat(r,h):
    n=r['trace']['nl']; idx=[i for i,x in enumerate(n['h']) if x==h and n['v'][i]>0 and n['d'][i] is not None]
    if len(idx)<8: return None
    v=[n['v'][i] for i in idx]; d=[n['d'][i] for i in idx]
    return S.mean(v), S.pstdev(d), len(idx)
# runs: consecutive nl takes with a given hand inside gap<=10min
runs=[];cur=[]
for r in nl:
    if cur and (r['t']-cur[-1]['t']).total_seconds()>600: runs.append(cur);cur=[]
    cur.append(r)
runs.append(cur)
print('nl takes in runs of <=10min gaps:',sorted(len(x) for x in runs))
# within run, hand R notes cumulative; slope of sd & v vs cumulative R notes (per run with >=6 takes)
sl=[]
for run in runs:
    xs=[];sd=[];vv=[];c=0
    for r in run:
        f=feat(r,'R')
        if f and r['trace']['bpm']:
            c+=f[2]; xs.append(c); sd.append(f[1]/ (60000/r['trace']['bpm'])*100); vv.append(f[0])
    if len(xs)>=6:
        def slope(y): 
            mx=S.mean(xs);my=S.mean(y); return sum((a-mx)*(b-my) for a,b in zip(xs,y))/sum((a-mx)**2 for a in xs)*100
        sl.append((len(xs),round(slope(sd),3),round(slope(vv),3)))
print('runs>=6 takes (n takes, slope of timing-sd %beat per 100 R notes, slope of mean vel per 100 R notes):',sl)
