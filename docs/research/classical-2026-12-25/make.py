import sys,openpyxl,collections,re
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as L
sys.stdout.reconfigure(encoding='utf-8')
src,lib,out=sys.argv[1:4]
rows=list(openpyxl.load_workbook(src,read_only=True)['Exercises'].iter_rows(values_only=True))[1:]
JAZZ=set('k-sharm-72 k-sharm-71 k-sharm-65 k-sharm-66 k-sharm-74 voicings-3 voicings-18 k-gospel-12 k-vocab-1 k-vocab-10 k-indep-13'.split())|{f'k-odd-{i}' for i in range(1,8)}
MODES={f'scales-{i}' for i in range(19,28)}|{f'k-modes-{i}' for i in (1,2,5,6,7,8,9,10,11)}|{'scales-32'}
PLAIN={'k-sharm-73':'משותף לפי החלטה 25.12; חסרה צורה פשוטה: משולש sus שנפתר','arpeggios-7':'משותף לפי החלטה 25.12'}
AREA={'Technique':'טכניקה','Touch':'מגע','Time':'זמן','Harmony':'הרמוניה','Solo piano':'פסנתר סולו','By ear':'שמיעה','Sight-reading':'קריאה','Repertoire (drills)':'רפרטואר (תרגילים)'}
ORDER=['Technique','Touch','Time','Harmony','Solo piano','By ear','Sight-reading','Repertoire (drills)']
ex=[]; removed=[]; seen=set()
for r in rows:
    if 'classical' not in r[4]: continue
    a,sub,t,i,_,today,fin,act=r[:8]; fin=str(fin); tempo,nv,forms=r[10],r[11],r[15]
    if fin.startswith('merged') or fin=='jazz only': continue
    if i in JAZZ: removed.append((a,sub,i,t,today,fin)); continue
    lv=int(fin) if fin.isdigit() else 9
    st='חדש, עוד לא נבנה' if 'new' in act else 'קיים'
    if i in MODES: st='קיים; מודוסים אושרו כרשות לקלאסי, עוד לא נבנה'
    if i in PLAIN: st=PLAIN[i]
    ex.append((a,sub,lv,i,t,forms or '',tempo,nv,st))
ex.sort(key=lambda x:(ORDER.index(x[0]) if x[0] in ORDER else 9,x[1],x[2],x[3]))
W=openpyxl.Workbook(); H=Font(bold=True,color='FFFFFF'); HF=PatternFill('solid',fgColor='4B2E83')
RED=PatternFill('solid',fgColor='F6B8B0'); YEL=PatternFill('solid',fgColor='FCE8A6')
def sheet(name,head,data,w,first=False):
    s=W.active if first else W.create_sheet(); s.title=name; s.sheet_view.rightToLeft=True
    s.append(head)
    for c in s[1]: c.font=H; c.fill=HF; c.alignment=Alignment(wrap_text=True,vertical='center')
    for d in data: s.append(list(d))
    for k,x in enumerate(w,1): s.column_dimensions[L(k)].width=x
    s.freeze_panes='A2'; return s
cnt=collections.OrderedDict()
for a,sub,lv,i,t,f,_,_,st in ex:
    c=cnt.setdefault((a,sub),[collections.Counter(),collections.Counter()]); c[0][lv]+=1
    if 'חדש' in st or 'רשות' in st: c[1][lv]+=1
allc=collections.Counter()
for a,sub,i,t,today,fin in removed: allc[(a,sub,fin)]+=1
for a,sub,i,t,today,fin in removed: cnt.setdefault((a,sub),[collections.Counter(),collections.Counter()])
data=[]
for (a,sub),(c,n) in cnt.items(): data.append([AREA.get(a,a),sub]+[c[l] for l in range(9)]+[sum(c[l] for l in range(9)), sum(v for (x,y,z),v in allc.items() if (x,y)==(a,sub))])
data.append(['הרמוניה','sing & play (שירה ונגינה)']+[0]*9+[0,0])
s=sheet('מפה לפי רמה',['תחום','תת-תחום']+[f'רמה {l}' for l in range(9)]+['סך הכול','ירדו היום (ג׳אז בלבד)'],data[:-1],[18,18]+[8]*9+[10,14],True)
for row in s.iter_rows(min_row=2,min_col=3,max_col=11):
    for c in row:
        if c.value==0: c.fill=RED
        elif c.value==1: c.fill=YEL
n=s.max_row+2
for k,x in enumerate(['אדום = אין תרגיל. צהוב = תרגיל אחד בלבד. לא כל אפס הוא חור: יש נושאים שלא אמורים להתחיל ברמה 0.','הרמות הן לפי החלוקה החדשה שאושרה ב-24.12 ועוד לא נבנתה. הספירה כוללת תרגילים חדשים שאושרו ועוד לא נבנו, ומודוסים שאושרו כרשות.','יצירות ואטיודים אינם כאן: הם בגיליון "ספריית יצירות".']): s.cell(n+k,1,x)
sheet('תרגילים',['תחום','תת-תחום','רמה (9 = מעבר ל-8)','מזהה','תרגיל','צורות (ידיים / מינור)','טמפו יעד היום','ערך תו','מצב'],[(AREA.get(x[0],x[0]),)+x[1:] for x in ex],[16,16,10,16,62,26,10,12,46])
sheet('ירדו לג׳אז בלבד',['תחום','תת-תחום','מזהה','תרגיל','רמה היום','רמה בחלוקה החדשה'],[(AREA.get(x[0],x[0]),)+x[1:] for x in removed],[16,16,16,62,10,14])
ld=[]; sec=''
for line in open(lib,encoding='utf-8'):
    line=line.strip()
    if line.startswith('###'): sec=line.strip('# ')
    m=re.match(r'\*\*Level (\d+)\*\*[^:]*: ?(.*)',line)
    if m:
        for p in m[2].split(';'):
            if p.strip(): ld.append((sec,int(m[1]),p.strip()))
s=sheet('ספריית יצירות',['סוג','רמה','יצירה'],ld,[26,8,90])
W.save(out); print(len(ex),'exercises',len(removed),'removed',len(ld),'library rows')
for d in data[:-1]: print(d)
