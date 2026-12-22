# TASK: design the complete order of learning for a piano practice app, Levels 0-8

You are a senior piano pedagogue (classical and jazz), a curriculum designer, and familiar with motor-learning research. The attached file piano-app-context.md describes the app exactly: areas and their boundaries, tracks, levels, how every take is measured, how levels are passed, tempo rules, variation axes and how they combine, the daily workout, the level test, a coverage table, and the full inventory of practice steps. READ ALL OF IT FIRST. Do not design a different app.

## The question
For every sub-area, in every track where it exists, at every level 0-8:
WHAT is learned, IN WHAT ORDER, AT WHAT TEMPO, WITH WHICH VARIATIONS, and WHAT PROVES IT. Then: what is missing, what is misplaced, what is too much.

The app must serve every learner: beginner, returning adult, strong amateur, conservatory level. The order must not bore a strong player or lose a beginner.

## PART A. Cross-cutting (first)
A1. The order between areas: a dependency map. What must be known, and at what level, before what.
A2. Required tempo per level: check our notes-per-second table. Is it right for scales, arpeggios, finger exercises, chords, left-hand patterns, comping, reading and improvisation? Give corrected values with sources.
A3. Practice tempo: opening tempo of a new exercise from evidence in OTHER exercises (how much speed transfers), step after a clean take, drop after a miss, when the exercise is too easy and to what it should give way, return after a day, a week, a month, three months.
A4. Variation: at which level each axis should open, in each area; which axes combine well; which must not; how many together by level; how to raise tempo and variation without two new things at once.
A5. Level requirements: are our rules for passing an exercise, a level and a promotion round sensible for each area? Too easy, too hard, or measuring the wrong thing?
A6. Level test: the best 2-4 probe exercises for each sub-area at each band (0-2, 3-5, 6-8), and what a take there really proves.
A7. Daily workout: how to split 10, 20, 40 and 60 minutes, for Levels 1, 4 and 7, Classical, Jazz and both; order inside the session; how much new, review and challenge.
A8. PIECES AS MATERIAL (section 10 of the context): where should learned pieces and etudes carry the work in Touch, Time, Harmony, By ear and Reading instead of separate exercises? Give a table: sub-area by level, the variation (feel, touch, dynamics, balance, articulation, slow and steady, transposition, playing from memory, changing the left-hand pattern), and suitable pieces from section 14. Say how it enters the daily workout and By topic, so that learners really meet it.
A9. SELECTION AND HANDS (section 12): the best way to choose the next exercise, key, hand and variation: weights between least practised, weakest, furthest below the learner's other areas, review due, near promotion, and challenge, for a beginner, a middle and a strong player. When should the weaker hand get more, how much, and in which areas should the hands NOT be equal? Give a rule we can implement.
A10. What the app cannot measure (section 5), and how the order of learning should protect the player from bad habits there.

## PART B. Area by area
Technique, Touch, Time, Harmony & voicings, Comping, Solo piano, By ear, Sight-reading, Repertoire. Improvisation is being designed in a separate task: here give only what it needs from other areas and what it gives them.
For EACH sub-area and track:
B1. One table for Levels 0-8, equal depth at every level: ordered steps; for each step: what is played, keys, hands, rhythm, range; start and target tempo (quarter note AND notes per second); variation axes to add once it is clean; what a clean take proves; what opens the next step; the existing step id(s) from the inventory that do this, or NEW.
B2. What a player must show to move to the next level.
B3. AUDIT of our inventory: steps at the wrong level (give the right one and why), in the wrong area, duplicated, with a wrong tempo, unnecessary. Use the ids.
B4. GAPS: exercises that should exist and do not. Give each a full definition we can generate by code: notes or pattern, rhythm, hands, keys, tempo, level, what to measure. Mark must-have or nice-to-have. Start from the bold zeros and the thin levels in the coverage table, but judge which zeros are correct. For each gap say which answer is best: a new exercise, a variation of an existing step, or a variation of a piece from the library.
B5. Where Classical and Jazz should really differ.

## PART C. Challenge our map (separate from everything above)
Only after Parts A and B are complete in OUR frame:
- Is there a better or more authoritative division into areas and sub-areas than ours? Compare with ABRSM, Trinity, RCM, RSL, Berklee and leading methods: how does each divide the skills?
- Judge our map: which areas overlap, which are too big or too small, what is missing (for example: memorising, theory, musicianship, form, playing with others, practice skills), what should merge or split.
- Then give ONE alternative map, only if you believe it is clearly better: areas, sub-areas, what belongs where, tracks. Compare the two on: clear to a learner, matches real exams, each skill measurable by MIDI, no skill counted twice, balanced practice time, cost of moving 1,092 steps.
- Finish with one verdict: keep our map / keep it with these small changes / replace it, and how sure you are.

## PART D. Proof
D1. Six example learners, two weeks each, session by session: beginner; returning adult at Level 3; classical Level 5 who starts jazz; jazz Level 5 with weak reading; Level 7 both tracks; strong hands but weak left-hand harmony.
D2. The 20 most important changes, ranked by benefit to the learner.
D3. The 10 things you are least sure about, and what data from the app would settle each.

## Rules
- Use OUR structure, names, levels and boundaries. If something in it is wrong, collect it for Part C; never change it silently inside Parts A and B.
- Pass rules are frozen by default: propose a change only with a strong reason and its effect.
- Every important claim is marked: (a) source checked now, with a link; (b) known to you, not checked now; (c) your judgement. Never invent quotes, page numbers or syllabus content.
- Check current syllabuses: ABRSM Piano and Jazz Piano, Trinity (piano, and the technical work, improvisation and sight-reading requirements), RCM, RSL, LCM jazz. Methods: Hanon, Czerny, Cortot, Brahms, Taubman-based writing, Levine, Siskind, Mark Harrison, Berklee, Barry Harris, Aebersold, Galper. Research: contextual interference, challenge point, spacing, slow practice, music practice studies.
- No vague advice. Every step must be concrete enough to generate and grade by code.

## How to deliver (this is large: do NOT compress it into one shallow answer)
Work in rounds and stop after each. I will answer "continue".
1. Round 1: a one-page summary for a phone; what you understood about the app in 10 lines; questions only if something truly blocks you; then Part A.
2. Rounds 2-10: one area per round, in this order: Technique, Touch, Time, Harmony & voicings, Comping, Solo piano, By ear, Sight-reading, Repertoire.
3. Round 11: Part C, the challenge to our map.
4. Round 12: Part D, and a check that all rounds agree with each other.
If you can create files, deliver each round as a separate Markdown file. Before each round ends, check yourself: is every level 0-8 covered at equal depth, for each track? Is every step tied to an id or marked NEW? Is any left-hand role placed in Improvisation (it must not be)?
