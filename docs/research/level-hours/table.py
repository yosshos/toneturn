import json,sys,collections
sys.stdout.reconfigure(encoding='utf-8')
o=json.load(open(sys.argv[1],encoding='utf-8'))
AR={'Technique':['scales','arpeggios','fingers','hands'],'Touch':['dynamics','balance','articulation','pedal'],'Time':['pulse','subdivision','oddmeter'],'Harmony':['build','connect'],'Comping':['comping'],'Solo piano':['bass','lhharmony','reharm','chordmelody'],'Improvisation':['vocabulary','lines'],'By ear':['melodic','harmonic','transpose','sing'],'Sight-reading':['reading']}
for tr in('jazz','classical'):
    X=[x for x in o if x['track']==tr and x['q']==1]
    print('\n==',tr); print('exercises',[sum(1 for x in X if x['L']==L) for L in range(9)]); print('cells',[sum(x['cells'] for x in X if x['L']==L) for L in range(9)]); print('takes',[sum(x['n'] for x in X if x['L']==L) for L in range(9)])
    h=lambda f:[round(sum(x['t'] for x in X if x['L']==L and f(x))/3600,1) for L in range(9)]
    print('TOTAL',h(lambda x:True),'ordinary',[round(sum(x['t'] for x in o if x['track']==tr and x['q']==.5 and x['L']==L)/3600) for L in range(9)])
    for a,s in AR.items():
        print(a.ljust(14),h(lambda x:x['sub'] in s))
        for y in s: print('    ',y.ljust(12),h(lambda x:x['sub']==y),[sum(1 for x in X if x['sub']==y and x['L']==L) for L in range(9)])
    print('other',sorted({x['sub'] for x in X if not any(x['sub'] in s for s in AR.values())}))
    print('forms not met',[(L,sum(1 for x in X if x['L']==L and x['met']<x['forms']),sum(x['forms']-x['met'] for x in X if x['L']==L)) for L in range(9)])
    print('heaviest',[(x['L'],x['id'],x['title'][:45],round(x['t']/3600,1),x['cells']) for x in sorted(X,key=lambda x:-x['t'])[:16]])
