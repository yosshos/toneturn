# Analysis: what the Path is for (2026-11-29)

The owner's question: daily allocation (SPEC-DAILY-ALLOCATION) and the Practice tab, with its key sessions, ladders and measured tiers (SPEC-SKILL-MAP v7, SPEC-HOLISTIC-2 v20), already cover progression. So what is the Path for? Is it for acquiring theory, a visual journey, or a leftover from the game era?

**Basis.** Code `redesign-v2` at 32a49e36:
- `src/engine/path.ts`, `pathMastery.ts`, `ladderFacts.ts`, `workout2.ts`, `pathBonus.ts`;
- `src/ui/Path.tsx`, `App.tsx`, `Arcade.tsx`, `Learned.tsx`.

Also the earlier specs (SPEC-PATH, SPEC-PATH-ROLE, SPEC-PATH-TODAY-PRACTICE, DA, SKILL-MAP, HOLISTIC-2), the owner's server data (aggregates only), and the web sources in §8. Sources marked *(snippet)* are unverified.

## Short answer

- **The Path is not a game leftover.** It is the app's only *curriculum*: what is taught first, with which explanation, and before which other concept. For the Ear course it is the only content sequencer.
- **Today it is also a second sequencer for technique.** About 85–90 % of an instrument course's path catalogue consists of the same ladder levels Practice already serves (piano: 745 of 841 steps). That duplication causes most of the contradictions below.
- **Recommendation: model A+, the Path as a curriculum of concepts.** It teaches a concept and runs the first measured try, then hands the item over to daily practice. Technique nodes are shown on the path but derived from practice; the path never serves them.

## 1. Inventory

### 1.1 Step catalogue per course (`stepCatalogue()` by `inCourse`)

| Course | tech (ladder levels) | topic | lesson | game | vocal ladder | Tech share |
|---|---|---|---|---|---|---|
| Piano | 745 | 47 | 4 | 45 | — | 89 % |
| Guitar | 391 | 33 | 4 | 32 | — | 85 % |
| Bass | 450 | 30 | 3 | 32 | — | 87 % |
| Drums | 226 | 12 | — | 14 | — | 90 % |
| Voice | — | 20 | 10 | 19 | 180 | (vocal 79 %) |
| Ear & theory | — | 731 | 33 | 63 | — | 0 % |

Exam prep is not a path. It is a mode of the Ear course (mock exams plus a Today card).

### 1.2 What a unit contains

- **Units:** 6, 8 or 10 steps, depending on minutes a day (path.ts:280). Each unit is a spiral across the areas.
- **Step choice:** frontier per skill (path.ts:1186 `buildPath`).
- **Prerequisites:** `STEP_PREREQ` / `FLOW_PREREQ` / `LADDER_AFTER` / `BEGINNER_PREREQ`, plus bridges across courses. At most 1 new concept per unit (path.ts:576).
- **Teaching:** a gate page with a mini-lesson (`content/mini/pathWiring.ts`, 63 files).
- **Checkpoint:** 8 mixed questions, plus a technique part in 4 random keys (path.ts:1920). Test-out is available (path.ts:2035).
- **Also:** course and unit openers, and sections (beginner / developing / solid / advanced).

### 1.3 How a step is passed

| Step | Passed when | Feeds |
|---|---|---|
| tech | **Derived live from drill items** (ladderFacts.ts:148), from wherever the item was played | ✓ and stars; the takes themselves feed rank and XP as any take does |
| topic/lesson | A lesson result, ✓ by evidence, or test-out | Rating, sub-skills, the Ear frontier, XP |
| game | The game's tier rule | Game rating, XP |
| check | The lower of the questions part and the technique part | Badges, units; **releases the rank hold** |
| unit seal | Every step at 5★ plus the checkpoint | +50 XP, a badge |

### 1.4 What only the path does

| Function | Path-only? | Also in |
|---|---|---|
| **Order of first introduction:** teaching before use, prerequisites, 1 new concept per unit | **Yes** | — |
| The explanation at the right moment | **Yes**, as sequenced delivery | Study → Lessons replays it |
| **Ear/theory sequencing** (731 topic levels) | **Yes** | The workout's Ear blocks draw *from the path* (workout2.ts:946) |
| Checkpoint, seal, openers, sections | Yes | The Ear promotion round is a similar, separate idea |
| Technique ladder levels | **No** | Practice, the key session, the workout |
| Games, repertoire, mini-lesson content | No | Practice / Study |

### 1.5 What the path gates

- **Rank promotion:** `rankHold` (pathMastery.ts:311 → App.tsx:1795). While a checkpoint is pending, promotion waits. **This is the only hard gate.**
- **The workout path block:** it serves only the current unit's next open step and never works ahead (workout2.ts:946).

## 2. Usage reality (owner's data, aggregates only)

- **220 drill takes, about 78 active minutes**, mostly scales and Harris lines.
- **0 path steps recorded** on both of the owner's keys accounts.
- **The keys account is frozen on unit 1 since 2026-11-24:** `k-first-1`, `fingers-1`, `key-read:1`. No placement was ever taken.
- **The workout's path block serves him beginner first steps every day.** In 5 days, 0 % of his measured practice went through the path.
- On the Ear account, a topic step takes about 40 s.

## 3. Research

**Products.** Every product studied keeps an ordered curriculum *and* a separate practice area: Duolingo, Simply Piano, Melodics and Open Studio, plus Yousician and Fender Play *(snippet)*. Almost everywhere, completion means attended, not tested. Only Duolingo Legendary and Melodics stages test performance. No product publishes evidence that its path improves learning.

**Pedagogy:**
- **Rosenshine 2012:** daily review, then new material in small steps, guided practice, independent practice, and weekly/monthly review. This supports the split: path = small steps plus a guided first try; practice = independent practice and review.
- **Practice predicts achievement:** Platz 2014, r = .61; Macnamara 2014, about 21 % of variance in music.
- **Spacing and interleaving beat blocked practice** (Cepeda 2006; Rohrer & Taylor 2007; Kornell & Bjork 2008; Abushanab & Bishara 2013; Carter & Grahn 2016). So practice order should come from the practice scheduler, not from the path order.
- **Mastery learning** works mainly through frequent checks plus correction (Kulik 1990). The "2 sigma" figure is overstated (von Hippel 2024).
- **Explicit theory** helps but is not the main driver of improvisation (Russell & Ciorba 2022). Sound comes before the name.
- **Monitoring progress** raises goal attainment, d = 0.40 (Harkin 2016).
- **Goal gradient and stuck-in-the-middle** (Kivetz 2006; Koo & Fishbach 2012; Bonezzi 2011): units should be short, with a visible end.
- **Gamification:** small positive effects (Sailer & Homner 2020).

## 4. Contradictions today

| # | Contradiction |
|---|---|
| C1 | Two sequencers for new technique: the path's frontier against need() and the readiness gate (H2 §5) |
| C2 | Two difficulty scales: path rating against content tiers T0–T8 |
| C3 | Six meanings of "done": path ✓, established, passedAt, tier rank, 1–5★, the status ladder |
| C4 | The path holds rank (`rankHold`), but H2 says passes raise rank directly |
| C5 | The path can get stuck below the learner (it never works ahead; the owner's case) |
| C6 | "3× slower" is not real for instruments, where technique steps open from any practice, but it is fully real for Ear (2 min ≈ 2–3 steps a day against 8–9 today) |
| C7 | Stars 4–5 duplicate the matrix, the tiers and the status ladder |
| C8 | Games and repertoire as path steps duplicate Practice |

## 5. Four models

| | **A+ Curriculum of concepts** (recommended) | **B Pure derived map** | **C Merge into Study** | **D Keep as is** |
|---|---|---|---|---|
| What the path is | Ordered concepts: teach, then a first measured try, then hand-off to practice. Technique nodes derived, never served | A map drawn from measured mastery | No Path tab; Study gets "Next lesson" | As today |
| "Done" means | **Introduced**; rank means **mastered** | Mirrors rank | Lesson done | Opened; 5★ = mastered |
| Pedagogy | Rosenshine; ends C1 and C2 | Loses concept order and the teaching moment | Keeps the order; less visible | Two sequencers |
| Motivation | Visible journey, short units | "Where am I", but no "what next" | Weakest | As today |
| Beginners | Path drives the first weeks | Poor | OK if Today leads | Good |
| Advanced | ✓ by practice evidence | Good | Good | Poor (C5) |
| Minutes in DA | **Concept line:** the step's own length on days a concept is ready, otherwise 0 | 0 | As A+ | 2 min or a 20 % share |
| Ear | Path stays the Ear sequencer; checkpoint = promotion round | Needs a new sequencer | Sequencing moves into need() | Unchanged |
| Cost | **M** | H | H | 0 (C1–C8 stay) |

## 6. Recommendation: A+

1. **The path is the curriculum of concepts.** Path ✓ means *introduced*; rank and tier mean *mastered*.
2. **Technique on the path is derived, never served.** New rungs come from the key session's readiness gate.
3. **Path minutes follow concepts, not a share.** This is a concept line. For Ear, the path is the content, and Ear segments keep drawing from it.
4. **The path never sits below the learner.** A step gets ✓ from evidence, and the frozen unit is rebuilt.
5. **The checkpoint is a check plus correction; there is no rank hold.** For Ear, the checkpoint and the promotion round become one mechanism.
6. **Path stays the third tab**, with short units and "what remains" shown.

## 7. Owner questions

1. Path ✓ = introduced, rank = mastered. Retire stars 4–5 and show the status ladder instead?
2. Technique nodes derived from practice only, never served by the path?
3. Path minutes: (a) 2 fixed minutes; (b) a concept line (recommended); (c) a 20 % share.
4. Ear: the path stays the sequencer, and the checkpoint merges into the promotion round?
5. Remove `rankHold`?
6. ✓ from practice evidence, and rebuild the frozen unit?
7. Games and repertoire: keep them as unit capstones, or move them to Practice only?
8. Players placed at T3 or above start in "I choose" mode, with the path as a map only?

## 8. Sources

**Products:**
- [D1] blog.duolingo.com/new-duolingo-home-screen-design
- [D2] blog.duolingo.com/guide-to-duolingo-practice-hub/
- [D3] blog.duolingo.com/how-are-duolingo-courses-evolving
- [S1] piano-help.hellosimply.com/en/articles/7939170-what-are-5-minute-workouts
- [Y1] *(snippet)* support.yousician.com/hc/en-us/articles/201558312
- [M1] melodics.com/how-it-works
- [O1] openstudio.helpscoutdocs.com/article/877-new-platform-changes
- [O2] openstudio.helpscoutdocs.com/article/429

**Pedagogy:**
- [P1] Rosenshine 2012 (AFT PDF)
- [P2] Platz et al. 2014, Frontiers 5:646
- [P3] Macnamara 2014 (PMID 24986855)
- [P4] Cepeda 2006 (PMID 16719566)
- [P5] Rohrer & Taylor 2007
- [P6] Kornell & Bjork 2008 (PMID 18578849)
- [P7] Abushanab & Bishara 2013 (PMID 23508339)
- [P8] Carter & Grahn 2016 (PMC4989027)
- [P9] Kulik et al. 1990
- [P10] von Hippel 2024, Education Next
- [P11] Russell & Ciorba 2022
- [P12] Harkin 2016 (PMID 26479070)
- [P13] Kivetz 2006
- [P14] Nunes & Drèze 2006
- [P15] Koo & Fishbach 2012
- [P16] Bonezzi 2011 (PMID 21474842)
- [P17] Sailer & Homner 2020

**Not verified:** Ericsson 1993, Bloom 1968, Hallam, May 2003, Gordon.
