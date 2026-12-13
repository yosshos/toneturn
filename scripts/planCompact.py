import json,sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
for L in d['levels']:
    for k in L['keys']:
        k['steps']=[[s['now'],s['plan'],s['etude'],s.get('ungraded',0)] for s in k['steps']]
sys.stdout.reconfigure(encoding='utf-8')
print(json.dumps(d,ensure_ascii=False,separators=(',',':')))
