import json,csv,sys,collections
S=sys.argv[1]; sys.path.insert(0,S)
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as gl
d={r['id']:r for r in json.load(open(S+'/steps.json',encoding='utf-8'))}; c=json.load(open(S+'/calc2.json',encoding='utf-8')); m=json.load(open(S+'/moves.json'))
led={r['id']:r['text'] for r in csv.DictReader(open('docs/research/ledger/ledger.csv',encoding='utf-8'))}
AR={'scales':'Technique','arpeggios':'Technique','fingers':'Technique','hands':'Technique','dynamics':'Touch','balance':'Touch','articulation':'Touch','pedal':'Touch','pulse':'Time','subdivision':'Time','oddmeter':'Time','build':'Harmony','connect':'Harmony','comping':'Comping','bass':'Solo piano','lhharmony':'Solo piano','reharm':'Solo piano','chordmelody':'Solo piano','vocabulary':'Improvisation','lines':'Improvisation','melodic':'By ear','harmonic':'By ear','transpose':'By ear','sing':'By ear','reading':'Sight-reading','pieces':'Repertoire (drills)'}
SN={'hands':'Hands apart','build':'Building chords','connect':'Connecting chords','lhharmony':'Left-hand harmony','reharm':'Harmonize a melody','chordmelody':'Chord melody','oddmeter':'Odd meters','melodic':'Melody by ear','harmonic':'Harmony by ear','transpose':'Transposition','pieces':'Pieces','reading':'Sight-reading'}
by=collections.defaultdict(dict)
for x in c:
    if x['q']==1: by[x['id']][x['track']]=x
order=['Technique','Touch','Time','Harmony','Comping','Solo piano','Improvisation','By ear','Sight-reading','Repertoire (drills)']
wb=Workbook(); H=Font(bold=True,color='FFFFFF'); F=PatternFill('solid',fgColor='4C1D95'); alt=PatternFill('solid',fgColor='F3EEFF')
def head(ws,cols,w):
    ws.append(cols)
    for i,x in enumerate(w,1): ws.column_dimensions[gl(i)].width=x
    for q in ws[ws.max_row]: q.font=H; q.fill=F; q.alignment=Alignment(wrap_text=True,vertical='center')
ws=wb.active; ws.title='Exercises'
head(ws,['Area','Sub-area','Level now','Level proposed','Action','Exercise','Id','Track','Forms','Keys asked (jazz)','Keys asked (classical)','Opening tempo','Target tempo','Takes','Hours (ideal pianist)','Reason in the research'],[15,19,8,10,16,58,14,11,7,9,10,9,9,8,11,70])
rows=[]
for i,t in by.items():
    x=t.get('jazz') or t['classical']; r=d[i]; act='stays'; L2=x['L']
    if i in m['mg']: act='merge into '+m['mg'][i]; L2=''
    elif i in m['sh']: act='above Level 8'; L2='8+'
    elif i in m['mv'] and m['mv'][i]!=x['L']: act='move'; L2=m['mv'][i]
    sp=[s for s in r['specs'] if s.get('targetBpm')]; lo=sorted(s['startBpm'] for s in sp); hi=sorted(s['targetBpm'] for s in sp)
    rg=lambda v: v[0] if v[0]==v[-1] else f'{v[0]}-{v[-1]}'
    why=led.get(m['why'].get(i,''),'') if act!='stays' else ''
    rows.append([AR.get(x['sub'],'?'),SN.get(x['sub'],x['sub'].capitalize()),x['L'],L2,act,r['title'],i,'both' if len(t)==2 else list(t)[0],x['forms'],t['jazz']['cells'] if 'jazz' in t else None,t['classical']['cells'] if 'classical' in t else None,rg(lo),rg(hi),x['n'],round(x['t']/3600,2),why])
rows.sort(key=lambda r:(order.index(r[0]) if r[0] in order else 99,r[1],r[2],r[6]))
for r in rows: ws.append(r)
for r in ws.iter_rows(min_row=2):
    for q in (r[5],r[15]): q.alignment=Alignment(wrap_text=True,vertical='top')
    if r[4].value!='stays':
        for q in r[:5]: q.fill=alt
ws.freeze_panes='G2'; ws.auto_filter.ref=ws.dimensions
def summ(title,track):
    w=wb.create_sheet(title); n=len(rows)+1; k=9 if track=='jazz' else 10
    head(w,['Hours by level today']+[f'L{i}' for i in range(9)]+['Total'],[26]+[8]*10)
    for a in order: w.append([a]+[round(sum(r[14] for r in rows if r[0]==a and r[2]==i and r[k]),2) for i in range(9)]+[round(sum(r[14] for r in rows if r[0]==a and r[k] and isinstance(r[2],int)),2)])
    e=w.max_row; w.append(['Total']+[round(sum(w.cell(q,i).value or 0 for q in range(2,e+1)),1) for i in range(2,12)]); T1=w.max_row
    w.append([]); head(w,['Hours after the moves']+[f'L{i}' for i in range(9)]+['Total'],[26]+[8]*10); s0=w.max_row+1
    for a in order: w.append([a]+[round(sum(r[14] for r in rows if r[0]==a and r[3]==i and r[k]),2) for i in range(9)]+[round(sum(r[14] for r in rows if r[0]==a and r[k] and isinstance(r[3],int)),2)])
    e=w.max_row; w.append(['Total']+[round(sum(w.cell(q,i).value or 0 for q in range(s0,e+1)),1) for i in range(2,12)])
    for rr in (T1,w.max_row):
        for q in w[rr]: q.font=Font(bold=True)
    for r in w.iter_rows(min_row=2):
        for q in r[1:]: 
            if q.fill.fgColor.rgb!='004C1D95': q.number_format='0.0'
    w.freeze_panes='B2'
summ('Jazz by level','jazz'); summ('Classical by level','classical')
w=wb.create_sheet('Read me'); w.column_dimensions['A'].width=120
for t in ['Hours of pure playing for an ideal pianist: every take right the first time. A real learner needs several times more.','Every exercise in every key its level asks; one form a key, the forms change from key to key.','First key: 2 takes in free time, the climb from the opening tempo to the target, then two later sessions with a warm-up and a check. Every further key opens at 85 % of the target and ends with three clean takes at it.','One count-in bar a take and 4.5 seconds between takes. Pieces and etudes are not included.','Level proposed: read automatically from the open lines of the two piano researches. To be checked one by one before anything moves.','After a move the hours still count the keys of the old level. New exercises the researches ask for are not in it.']: w.append([t]); w[w.max_row][0].alignment=Alignment(wrap_text=True)
wb.move_sheet('Jazz by level',-1); wb.save(S+'/piano-exercises-hours.xlsx'); print(len(rows),collections.Counter(r[4].split(' ')[0] for r in rows))
print(collections.Counter(r[0] for r in rows if r[4]!='stays'))
