import json,sys,collections,re
S=sys.argv[1]; m=json.load(open(S+'/more.json',encoding='utf-8'))
C=open(S+'/piano-app-context.md',encoding='utf-8').read()
cl=lambda s:re.sub('[\u2060\u200e\u200f\u2066-\u2069]','',str(s or '')).replace('|','/').strip()
surname=lambda c:re.sub(r'\s*\(.*','',cl(c)).split()[-1] if c else ''
pcs=[];ets=[]
for L in range(9):
    a=[x for x in m['lib'] if x['l']==L]
    p=sorted((f"{surname(x['c'])}: {cl(x['t'])}"+(' (free time)' if x['tm']=='flexible' else '') for x in a if x['ty']!='etude'))
    e=sorted((f"{surname(x['c'])}: {cl(x['t'])}"+(f" [{x['part']}]" if x['part'] else '') for x in a if x['ty']=='etude'))
    pcs.append(f"**Level {L}** ({len(p)}): "+'; '.join(p)); ets.append(f"**Level {L}** ({len(e)}): "+'; '.join(e))
st=collections.defaultdict(list)
for l,t,*_ in m['std']: st[l if isinstance(l,int) else -1].append(cl(t))
std='\n'.join(f"**Level {k}** ({len(v)}): "+'; '.join(sorted(v)) for k,v in sorted(st.items()) if k>=0)
lk=collections.defaultdict(list)
for l,t in m['licks']: lk[l].append(cl(t))
lic='\n'.join(f"**Level {k}**: "+'; '.join(v) for k,v in sorted(lk.items()))
new=f'''## 10. Learned pieces as practice material for Touch and Time
Decided and in the code, but in practice no learner has ever played one: the data holds no record of a piece variation. Treat it as an important, unused resource, especially where the coverage table shows few or no exercises.
- What it is: a piece already learned is played again (its first 8 bars) with ONE expression or time change. The take gives evidence to Touch or Time, never to Repertoire. It has its own tempo record: it starts below the learned tempo and may rise up to it.
- Variations and the level at which each opens today (level of the sub-area it trains):

| Variation | Trains | Opens at |
|---|---|---|
| accent on beat 1; accents on 1 and 3 | Dynamics | 0; 1 |
| right hand louder than left; left louder than right | Balance | 1; 3 |
| swing feel (also on a classical piece, as a feel exercise, only where the rhythm allows it) | Subdivision | 1 light swing 3 |
| echo: a phrase loud, then soft | Dynamics | 2 |
| slow and steady | Pulse | 3 |
| one hand legato, the other staccato | Articulation | 4 |
| behind the beat (only pieces with a groove) | Pulse | 4 |
| all staccato, hands together | Articulation | 6 |
| a long crescendo, hands together | Dynamics | 7 |
| click only on 2 and 4 | Pulse | 0 |

- Why nobody meets it: it is offered only on the page of a finished piece; the daily workout, By topic and By key never use it; and a learner with no Touch or Time level yet sees only one or two options (on a learned Minuet in G: only "accent on beat 1", the swing feel stays hidden).
- Other links between pieces and exercises: the app finds scale, arpeggio and chord figures inside a piece and can suggest the matching exercise; a troublesome passage can become a small exercise; dynamics, balance and articulation written in a learned piece give evidence to Touch [spec].
- Open question for you: which sub-areas and levels are better taught THROUGH a piece than by a separate exercise?

## 11. More that shapes the order of learning
**How an exercise is shown.** Staff, chord symbol, keyboard diagram, by ear, or from memory. Diagrams are the default at Levels 0-1, later only on request. The display rotates, leaning towards the learner's weaker channel (reading or ear). Reading level and playing level often differ: an exercise must not be blocked by weak reading.
**Hands.** Decision: every technical exercise has a right-hand, a left-hand and a hands-together form unless there is a real exception. On 21 December 49 of 121 technical patterns had all three. The gap between the hands is measured and the weaker hand gets up to twice the takes [spec]. A new hand starts untimed.
**Prerequisites.** About 1,300 links "this step needs that one" (for example: a voicing is learned in Harmony before Comping uses it). They close only a clear gap; earlier clean playing opens the step at once. Please check the logic of the order, not every link.
**New material.** Free tempo first, then the first timed tempo. Exceptions: band exercises, reading.
**By key.** A session in one key runs through many sub-areas: scale, arpeggio, chords, left hand, reading, improvisation. Your order must work both by topic and by key.
**Click.** Full click; click on 2 and 4 or on 1 only; bars without a click; no click with a drummer. A click that disappears trains Time and must be announced.
**Fingering.** Standard fingering is shown. MIDI cannot see fingers; the app only infers trouble from uneven notes at the same place.
**Feedback after a take.** One short line: what was wrong, measured against what was needed. "Not yet" without a reason is forbidden.
**Hands-free.** Between takes the learner does not touch the mouse: the next take starts from the keys or the pedal.
**One screen.** An exercise fits one screen without scrolling: at most about 8 bars, or 16 in a chart. Prefer many short takes.
**Session length.** Real sessions are 10-60 minutes, often with days off between them.
**Challenge.** Difficulty keeps rising even while the formal level waits for its proof. A strong player may always open harder material; nothing is locked by a formality.
**Transfer between courses.** Ear training is its own course; its results may help set the By ear level here.
**Teachers.** A teacher can assign steps from this inventory, so each step must make sense alone.
**Possible later instruments.** Guitar, bass, drums and voice share the same engine. Say when a principle is general and when it is only about piano.

## 12. How the app chooses what to practise (one engine for every module)
**Least practised, weakest, furthest behind.** Each candidate (sub-area, exercise, key, hand, variation) is ranked by:
1. Least practised: fewest takes and longest time since the last one.
2. Weakest: lowest share of clean takes, or clean tempo furthest under the target.
3. Level gap: how far a sub-area's level is below the average of the learner's OTHER areas, and below the other sub-areas of the same area. A sub-area far behind gets more of the minutes, up to about one third of a session (our own number).
4. Closest to promotion: one or two passes missing for the next level.
5. Owed: a review that is due, a cold check, a step made easier earlier that must come back.
6. Coverage: every open sub-area is visited at least once in a window of sessions.
The same ranking picks the KEY (the least practised or weakest key open at the level), the HAND and the VARIATION. The same choice never comes twice in a row. Outside suggestions the learner is free to choose anything.
**The two hands are measured separately.** In a two-hand exercise each hand gets its own result: notes, timing evenness, and dynamics; and the gap between the hands (how far apart notes meant to sound together really are). A pass belongs to the hand that played: a key is complete only when each required hand has passed; a clean hands-together take counts for both. When the hands have different jobs, each is graded by its own job (a line, a bass, chords). The clean tempo of each hand is kept per exercise and key, so the app knows the gap and which hand is weaker.
**Variation engine.** One engine varies every module (exercises, licks, improvisation, pieces, reading): it picks the axis used least or measured weakest among those open at the learner's level, on material already mastered; keeps a separate record for each combination; removes one axis after repeated misses; adds tempo first and then an axis after a clean streak.
**Status.** The ranking and the per-hand results are built. The strength of each factor is our own judgement, and faults were found in real practice: the opening tempo ignored other exercises, and a session stayed on material far below the learner's level.
**Please judge:** the right weight between weakest, least practised, level gap, review and challenge; when working on a weakness should stop, so practice stays motivating; whether a strong area should be allowed to run ahead, and how far.

## 13. What we already learned, so you do not repeat it
- Checked in published syllabuses: the speed table of section 4, key order by grade, ABRSM / Trinity / RCM technical work, combining dynamics and touch from Trinity Grade 4.
- Weak or our own judgement: order inside each level in most areas; the order of left-hand patterns in Solo piano and all of Comping (no exam board behind it); By ear steps (many guesses); Touch Levels 5-8; the number of variation axes together; tempo transfer between exercises; how fast skills fade.
- What real practice on 22 December showed, from one mid-level player: exercises far below the player's ability; the same tempo repeated for 13 minutes; a rule nobody could satisfy; an improvisation menu that overwhelms a beginner; triplets at Level 0; first exercises that ask for five new things at once. Design against these.
- There is almost no data from other learners yet. Say which of your choices need data.

## 14. LIBRARY by level (public domain; "free time" = rubato piece; etude kind in brackets)
### Pieces
'''+'\n'.join(pcs)+'\n\n### Etudes (Classical)\n'+'\n'.join(ets)+f'''

### Jazz standards and forms (Jazz; many have chords only, without the melody, for copyright reasons)
{std}

### Licks for Vocabulary
{lic}

'''
C=C.replace('## 10. COVERAGE','@@COV').replace('## 11. FULL INVENTORY','## 16. FULL INVENTORY').replace('@@COV',new+'## 15. COVERAGE')
C=C.replace('Sections 1-9 describe how the app works. Section 10 is the coverage table, section 11 the full inventory','Sections 1-13 describe how the app works. Section 14 is the library, 15 the coverage table, 16 the full inventory').replace('Subdivision | 1 light swing 3 |','Subdivision | 1; light swing 3 |')
open(S+'/piano-app-context-v2.md','w',encoding='utf-8').write(C)
P=open(S+'/piano-app-task.md',encoding='utf-8').read().replace('piano-app-context.md','piano-app-context-v2.md')
def sub(o,n):
    global P; assert P.count(o)==1,o; P=P.replace(o,n)
sub("A8. What the app cannot measure","A8. PIECES AS MATERIAL (section 10 of the context): where should learned pieces and etudes carry the work in Touch, Time, Harmony, By ear and Reading instead of separate exercises? Give a table: sub-area by level, the variation (feel, touch, dynamics, balance, articulation, slow and steady, transposition, playing from memory, changing the left-hand pattern), and suitable pieces from section 14. Say how it enters the daily workout and By topic, so that learners really meet it.\nA9. SELECTION AND HANDS (section 12): the best way to choose the next exercise, key, hand and variation: weights between least practised, weakest, furthest below the learner's other areas, review due, near promotion, and challenge, for a beginner, a middle and a strong player. When should the weaker hand get more, how much, and in which areas should the hands NOT be equal? Give a rule we can implement.\nA10. What the app cannot measure")
sub("Start from the bold zeros and the thin levels in the coverage table, but judge which zeros are correct.","Start from the bold zeros and the thin levels in the coverage table, but judge which zeros are correct. For each gap say which answer is best: a new exercise, a variation of an existing step, or a variation of a piece from the library.")
sub("## PART C. Proof","""## PART C. Challenge our map (separate from everything above)
Only after Parts A and B are complete in OUR frame:
- Is there a better or more authoritative division into areas and sub-areas than ours? Compare with ABRSM, Trinity, RCM, RSL, Berklee and leading methods: how does each divide the skills?
- Judge our map: which areas overlap, which are too big or too small, what is missing (for example: memorising, theory, musicianship, form, playing with others, practice skills), what should merge or split.
- Then give ONE alternative map, only if you believe it is clearly better: areas, sub-areas, what belongs where, tracks. Compare the two on: clear to a learner, matches real exams, each skill measurable by MIDI, no skill counted twice, balanced practice time, cost of moving 1,092 steps.
- Finish with one verdict: keep our map / keep it with these small changes / replace it, and how sure you are.

## PART D. Proof""")
sub("C1. Six example","D1. Six example"); sub("C2. The 20","D2. The 20"); sub("C3. The 10","D3. The 10")
sub('If one is wrong, say so openly in a separate list "I would change the frame", with the reason; do not change it silently.','If something in it is wrong, collect it for Part C; never change it silently inside Parts A and B.')
sub("3. Last round: Part C, and a check that all rounds agree with each other.","3. Round 11: Part C, the challenge to our map.\n4. Round 12: Part D, and a check that all rounds agree with each other.")
open(S+'/piano-app-task-v2.md','w',encoding='utf-8').write(P); print(len(C),len(P)); print(std[:700].encode('ascii','replace').decode())
