import sys
S=sys.argv[1]; C=open(S+'/piano-app-context-v2.md',encoding='utf-8').read()
D='''## 14. STANDING DECISIONS (collected from all our notes; binding unless you argue against one openly)
**One engine per concern.** Tempo, measurement, passing, promotion, variation, selection, warm-up, challenge and feedback are each ONE shared engine for every area and module. An exercise supplies only data. No special logic per exercise or area.

**Tempo**
- A tempo step is never a fixed number of bpm or a flat percentage. Inputs: base speed in notes per second (the same percentage is a bigger step when fast), complexity of the material, quality of the take, how near the learner is to their best, their history.
- Tempo difficulty is DENSITY (notes per second) together with complexity, not bpm. It is one curve: too slow is hard, there is a comfortable middle, too fast is hard. Always give density next to bpm.
- Up: every clean take rises, more when it was even and precise, less near the learner's best. A clean take is never followed by the same take at the same tempo.
- Down, by severity: about 90 % right or a timing-only fault = hold; 75-90 % = one metronome mark; 50-75 % = two marks, never under today's last clean tempo; under half = back to the last clean tempo at once, no slow descent, and "show me" is offered, never forced. A miss far below a mastered tempo is ignored once.
- **Challenge take (up).** Now and then, after clean takes, the app announces ONE take well above the working tempo, where the evidence says the learner might just hold it (aim: about 45 % chance). Clean = a jump in the estimate. A near miss = one or two tries in between. A miss costs nothing. At most 120 % of the target; at least 6 normal takes between challenges; none in the last minutes; none during tests.
- **Slow challenge (down).** Very slow and steady is also a challenge and trains Pulse: from Level 3 down to quarter = 60, Levels 4-5 to 50, Level 6 to 40, Levels 7-8 to 36-40 on ballads; never a beat longer than 1.7 seconds. A slow take never lowers a speed record. Slow is not automatically easier.
- **Easier take after misses.** After the tempo drop reaches its floor, or 3 misses in a row: ONE axis is removed (the one with the lowest success), 1-2 clean easier takes, then it comes back in the same session. The easier take never passes the hard one.
- **Free tempo first.** New technical and harmonic material starts without a pulse, then a slow tempo, then faster. Exceptions: anything with a band, a groove or a form.
- **Warm-up.** No warm-up block. The first take of a known item in a new session is slightly under last time's tempo; then the measuring take.
- **Target.** Reaching the target does not end the climb: difficulty goes on by tempo, a harder form, hands together, a new key or a variation. Improvisation has no upper tempo limit. Pieces: never above the target.
- A combination of variations has its own tempo record, starts slow, and climbs towards the plain exercise's tempo.

**Progress and levels**
- Never hold back an advanced player; serve every level. Every cap or gate has an exit that evidence can open.
- Challenge keeps rising even when the formal level waits for proof.
- Practice time is counted in sessions at least 2 hours apart, never in days.
- An exercise mastered in several keys passes faster in a related new key.
- The promotion round is an exam: cold and random, possible on the same day. After a failed round only the failed items are tested again.
- An area is as high as its weakest required sub-area. The app never infers a sub-area that was not played.
- Every level of a sub-area should offer at least 3-4 different exercises. Material beyond Level 8 exists in every area.
- Every item in the curriculum must say how it is practised, how it is measured, its level, and its pass rule.
- No step may use a concept that was not taught before; no hopping between topics; several successes at one difficulty before the next jump.

**Variety**
- By key: the key stays, exercises rotate. By topic: the exercise stays, keys rotate. Same engine. Symmetric scales rotate only their distinct transpositions.
- An item is repeated until 2 clean takes, then short visits of about 3 takes; every return keeps what was achieved.
- The exercise that opens a session changes from session to session, unless it is in the middle of a tempo climb.
- All 12 keys for every technical and jazz exercise, opening by level.
- Expression axes are independent: loudness (level and change over time), note length (level and change over time), accents, balance between hands, swing, click density, placement on the beat.
- Hand split is an axis too: the same voicing as 1+3, 2+2 or 3+1 notes, from Level 3.
- Click thinning (1 and 3, 2 and 4, only 1, silent bars) comes after the tempo is clean, is announced, and trains Time. Every timed exercise has a count-in and a way to hear and see the beat.

**Harmony**
- Smallest motion between chords by default: common tones stay, other voices move by step. Leaps only where leaps are the subject.
- Two-hand and rootless voicings alternate A and B forms on root motion by fourths. No doubled notes in jazz voicings (exceptions: classical part-writing, stride octaves, locked hands).
- ii-V to minor: half-diminished ii, V with flat 9 and flat 13. ii-V to major: minor 7 ii, V with 9 and 13. Backdoor flat-VII7: Lydian dominant.
- Harmonizing a melody works by rules, like improvisation: the melody note is the root, then the 3rd, the 5th, then colour tones; combined with diatonic chords, secondary dominants, ii-V, tritone substitution, modal interchange. It starts at low levels.
- A chord step opens from the staff first, then from symbols.

**Pieces**
- A trouble spot is isolated and looped (free tempo first if accuracy is low) up to the tempo of the rest, then joined backwards; the whole piece is not slowed down for one bar.
- Learned = one continuous clean run at the target. Ornaments are optional for "learned", required for "fully learned". Playing from memory is a separate achievement.
- A jazz standard stays with the learner across levels: more keys, reharmonisation, stricter improvisation rules and left-hand rhythms are asked as the level rises.
- A learned piece can carry feel and touch variations (section 10).

**Improvisation**
- Rules rotate as combinations, least practised and weakest first, never the same combination twice running. Number of rules together: 1 at Levels 0-2, 2 at Levels 3-5, 3 at Levels 6-8.
- The learner may pick rules open at their level; the default is the engine's choice.
- Harmony is shown as a lead sheet with the chords and, where useful, the scale for each chord. The scale over the dominant rotates (Mixolydian, altered, half-whole, Lydian dominant and others).
- After the take the played line is written out: green = kept the rules, red = broke them. Nothing is coloured while playing.
- A take with no rules is FREE PLAY. It is not graded and does not count for a level. The app has a separate place for it (play-along with a band); practice may link to it.
- The left hand may play THE SAME LINE as the right (one octave, two octaves, a 6th or a 10th apart), or play the improvised line alone. This is accepted practice and belongs to Improvisation; the open question is only at which level each opens (today in code: octave from Level 4, 6th and 10th from Level 5, left hand alone from Level 3). Any other left-hand role belongs to Solo piano.
- Small approach figures and licks are practised first inside scales and arpeggios (on the first note of each shape), then as duties in improvisation.
- Neighbouring styles (blues, soul, gospel, New Orleans, Brazilian, Afro-Cuban, pop) sit on the jazz core; nothing is locked by style.
- Barry Harris: his material is kept apart from modes; his "3 to flat 9" line and the chromatic half-step rules are in; moving through a whole family of dominants inside one bar is out.

**Copyright and content**
- Melodies of most jazz standards are under copyright: the app has their chord changes only. Only public-domain melodies (mostly before 1931) can be shown or used. No melodies written by an AI. Therefore no learning path may depend on the melody of a protected tune. Work that needs a melody uses public-domain folk tunes and library pieces.
- Only theory that can be verified.

**Screen and text**
- An exercise fits one screen. One short task sentence before the take; everything that can fail the take is said before it. After it, one line: what was measured against what was needed, for every result that is not clean.
- No dead zeros and no "not yet" without a reason. Questions whose answer is a note are answered by playing.

**What measurement can be trusted with**
- Reliable: right notes, onset time, evenness, note length, velocity, pedal, simple rules on pitch and rhythm, density, silence, register, phrase shape.
- Doubtful, avoid as a pass condition: how good a melody is, "a variation of a given tune", motif similarity beyond exact or clearly transposed repeats, style, expression as a whole.

'''
C=C.replace('## 14. LIBRARY by level',D+'## 15. LIBRARY by level').replace('## 15. COVERAGE:','## 16. COVERAGE:').replace('## 16. FULL INVENTORY','## 17. FULL INVENTORY')
C=C.replace('Sections 1-13 describe how the app works. Section 14 is the library, 15 the coverage table, 16 the full inventory','Sections 1-14 describe how the app works; section 14 holds all standing decisions and wins over earlier sections if they differ. Section 15 is the library, 16 the coverage table, 17 the full inventory')
old="- After a clean take: up to +20 %"; assert C.count(old)==1
open(S+'/final/piano-app-context.md','w',encoding='utf-8').write(C)
import re
print(len(C)); print([l for l in C.split('\n') if l.startswith('## ')])
