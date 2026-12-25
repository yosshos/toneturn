// SPEC-VOICE-2 §4.4 / §8 V2-DA-1: golden daily plans for keys, guitar and bass, recorded from the plan code BEFORE the
// `DaSource` refactor (dailyPlan.ts / dailyAllocation.ts unchanged since cfe0936b). After the refactor `matrixSource`
// (with `defaultHostOf`) must reproduce every one exactly. Regenerated 2026-12-09 once, on purpose: the area tiers now
// come from the one engine's area levels (progressView, SPEC-REPERTOIRE-READING / "no two layers"), not the retired
// `sectionRanks`; only the learners with played items (gen, adv on keys; gen on guitar) changed: 284 of 1,270 cases.
// Re-recorded 2026-12-09 for SPEC-AREA-MEASURE M1 (Technique on content tiers, rung exercises, sub-areas): the generated
// learner's Technique tier moved, so on keys and guitar the Technique and Comping blocks swap order (and minutes): 172
// of 1,270 cases, all `gen` (keys jazz / classical, guitar jazz / classical / jazz+classical / pop).
// Re-recorded 2026-12-10 for the §4.3 reading dose (SPEC-REPERTOIRE-READING P8: the sight dose at the Reading tier and
// one above) with P5's C5 daily sight salt for guitar and bass: the advanced guitar / bass learner, whose reading items
// were all played (so no dose before), now gets a fresh excerpt — a 2-min reading block (or reading waiting) takes
// minutes from the others: 52 of 1,270 cases, all `adv` on guitar / bass; no keys case moved. (The "used in your
// piece" boost has no input here: no case passes piece links.)
//
// The DA §4.3 matrix on what `daPlan` reads today (spec ambiguity, resolved): §4.3's run14 matrix also varies per-exercise
// dues, Q17 cells, add-ons, the check pass, the game axis and a starved axis — none of them is an input of the slice-1
// `daPlan`, so they cannot vary here. What does vary: course × style (main, and one `also` case) × learner (beginner, a
// tested start, a generated learner, an advanced one with doses owed) × the 22 lengths of the max-blocks table's range
// (10 … 180) × reviews due 0 / 1 / 3 / 9 / 20, with the concept ready (guide); and at 10 / 30 / 60: choose (no concept),
// guide with no concept ready, no MIDI, no input, a sub-daily week cover log, a week whose doses are fed, the 3× and 1×
// paces, a second day (another week key), and (piano classical) the current library piece. The advanced learner's plans
// take seconds each, so it runs a subset (two styles, six lengths, the dose / week variants, the paces).
//
// Re-recorded 2026-12-12 with the B3 regression fixes (later rungs and the spine open at the sub-area gate, mode views at
// their own min, the style block keeps a level free of the ii–V–I wait, the week-shortage cut): only the keys block's
// .target.cells moved (351 cells, 115 lengths), 100 of 1,270 cases, all `gen` on keys; no guitar / bass case moved.
// Re-recorded 2026-12-14 for SPEC-LEVELS-BY-COMBINATION R3 (from Level 4 an area needs one mastered combination): the
// advanced keys learner holds no combination item, so its Level 4+ areas wait and its target rungs move: 27 of 1,270
// cases, all `adv` on keys (jazz, classical); no other learner or course moved.
// Re-recorded 2026-12-14 for improvisation in By key (267f7179e: the improvisation stage rungs left the key matrix's OFF switch,
// so the improv axis now has offered cells): 239 of the non-advanced keys cases (new / tested / gen) moved. 172 of them: the
// improv block is now the stage rung's cell first (kind 'rung', k-istage-1, axis improv), the studio after it with fewer
// minutes (SPEC-SKILLS-FIX §3.2 improvSplit, as written for a course with improv cells); 67 (`gen` only): the technique /
// comping cells' pool grew by the stage rungs, so the week's picks shifted (confirmed: with the stage rungs left out of
// ladderRungsOf the old plans return); no guitar / bass case moved. Not clock-dependent (checked at three dates).
// Re-recorded 2026-12-16 for SPEC-MULTI-TRACK MT7 (the session's lead track weighs the V and O areas 70 / 30; the plan
// carries `lead`): 195 of 1,270 cases, all keys. 99 `jazz+classical`: 83 differ only by the new `lead` field (the main
// track opens the rotation at 70 %, which equals the pre-T3 70 / 30 blend the fixture held), 16 also in the S-only
// areas' minutes (Technique and Touch keep the equal mean). 96 `pop` (new / tested / gen): stale since SPEC-TRACKS T3
// (12-15 19:03; the fixture was recorded 12-15 00:39) — a pop main is one Jazz track with no lead and no stored rows
// here, so no MT7 input reaches them. No guitar / bass case moved.
// Re-recorded 2026-12-14 for SPEC-SKILLS-FIX K2 (re-applied on today's code; the plan reads the one area map, on
// purpose): piano's Touch replaces `tone` and Solo piano is its own area (DA §3.3's share, no longer folded into Comping);
// guitar's Rhythm & groove splits into Time and Comping and Chord-melody leaves Harmony; bass `groove` is Time; cells
// follow the rank (`cellAxis` → `areaOf`: advanced-12 / -13 are Touch, k-reharm-7 / jazz-8 Solo piano). 794 of 1,270
// cases changed (bass 384, guitar 410, keys 128 — `gen` / `tested`). (`defaultHostOf` is gone: hosts are the map's.)
// Re-recorded 2026-12-17 for SPEC-LH-FOUNDATIONS (23 new steps; k-comp-9 and k-comp-10, k-montuno-40 are Comping cells): 108 of
// 1,270 cases, all keys, jazz and jazz+classical, `tested` and `gen` only (54 each): only the Comping block's rung and cells moved
// (k-comp-6 to k-comp-7, k-comp-1 to k-comp-2, …: the week's picks shift as the pool grows). Confirmed: with the 23 new steps
// left out of the plan's matrix the old plans return for every `tested` case and 42 of 54 `gen` cases; the other 12 `gen`
// cases differ only because the generated learner's seeded closure runs over a matrix that now holds the new cells (a
// different learner). No guitar / bass / adv / classical / pop case moved.
// Re-recorded 2026-12-18 for SPEC-LH-FOUNDATIONS v0.2 (owner 2026-12-18: a Comping / Solo step whose Harmony prerequisite
// is not passed is closed, the one offer gate; 30 new steps): 177 of 1,270 cases, all keys, `tested` (jazz, jazz+classical)
// and `gen` (jazz, pop, classical, jazz+classical). Classified case by case: 59 return to the old plan with the 'needs'
// edges left out (the closing alone: a closed Comping cell gives way to its Harmony step, or the Comping block waits);
// 118 return only with both the 'needs' edges and the new steps left out (either alone moves the week's picks); none
// returns with only the new steps left out, and none stays changed with both left out. No guitar / bass / adv case moved.
// Re-recorded 2026-12-20 for the by-ear owner fix (the piano's by-ear call cell opens by the fresh slot's one rule: the melody-by-ear
// level and its prerequisites, k-phrase-1 needs the T3 melody echoes played clean; before, the content tier alone): 387 of 1,270 cases,
// all keys, `new` / `tested` / `gen` (no `adv`, no guitar / bass). 333 of them lose the da-byear block (k-phrase-1 chord tones, which
// no fixture learner is owed yet), the other 54 only drop 'byear' from `waiting`; the freed minutes and the week's picks shift
// into the other blocks (the pool shrank). Confirmed: with the by-ear gate left out the old plans return for all 387.
// Re-recorded 2026-12-18 for SPEC-COURSE-ENTRY v0.2 (tracks from the registry, the goal deleted): 96 of 1,270 cases,
// all bass pop. Cause: trackShares now gives every chosen track its share from the track rows; before, only classical
// and jazz had a share, so pop-tagged content (the pop row's grooves) weighed 0 on the bass. Now the Time block enters
// those plans. The `choose` variant now sets the path mode as the course setting (courseSet) it became; with the
// legacy global field it had silently planned as 'guide' (25 cases gained a concept block until the test was fixed).
// No keys, guitar or jazz case moved.
// Re-recorded 2026-12-18 for SPEC-WORKOUT-SUBAREA §9.2 (decision of 2026-12-18: a course without a track table plans its
// chosen preset row, never the piano's Jazz): 303 of 1,270 cases, guitar 207 (classical 109: the classical row's shares
// and Repertoire are back, 77 of them equal to their plan before the style merge; pop 98: the pop row's shares and
// presets, 66 equal to before) and bass pop 96 (the pop row's shares); no keys case, no jazz or jazz+classical case (both
// read the jazz row). The session coverage (§4.3) moved none (the cases start from an empty cover log).
// Re-recorded 2026-12-18 for SPEC-WORKOUT-SUBAREA §8 and §4.10, in two measured steps. (1) The style focus left selection
// (shares per track, one track for a course without a track table, no style-group field): all 1,270 cases; 711 differ
// only by the removed `group` field; 559 move (guitar and bass classical / jazz+classical: no 70/30 blend, 256; pop on
// guitar and bass: no pop column or preset, 194; keys pop: the Jazz track's record, 32; guitar and bass `gen` jazz: the
// generated learner's seeded closure now runs over the jazz-track matrix, a different learner, 64; the rest of `gen` moves
// for both reasons). (2) The units first (pickUnits, then pickBudget inside each unit): 254 more, all keys (`tested` 112,
// `gen` 115, `adv` 27), only the cells inside blocks; no guitar or bass case moved (one unit per area there).
// Re-recorded 2026-12-18 for SPEC-WARMUP (owner 2026-12-18: no warm-up block on an instrument; every item's own first
// take in a new session is its warm-up, tempo/warm.ts): 606 of 1,270 cases, every one a session of 20 minutes or more
// (the warm line started at 20; no shorter case moved), keys, guitar and bass. Classified: 482 had a `da-warm` block —
// its cell now leads its own area's block and its minutes stay there; 124 had a warm line with no cell to give (the
// minutes had been carried to the most lagging segment) — the area now keeps them and no longer opens the plan as the
// warm-up's area (DA rule 3's "warm-up area first"). No other cause.
// Re-recorded 2026-12-17 for the level-gap term (owner 2026-12-17 late, SPEC-PRESENTATION-MODES / SPEC-WORKOUT-SUBAREA:
// variation/rank.ts gapShares replaces DA §3.2's lag priority and the edge share — one term, capped at a third of the
// session): 710 of 1,270 cases, keys 240, guitar 245, bass 225. Classified: 673 keep the same blocks in the same order
// with minutes moved between areas (534 of them with the area's cells following its minutes); 37 gain or lose the
// improvisation studio block (24 gain, 13 lose: the minutes the old edge share took are now given by the gap term or
// left to the studio's share). No other cause.
// Re-recorded 2026-12-17 for the level-gap term inside a block (the block's minutes budget, select.ts pickBudget, reads each
// measured sub-area's share): 27 of 1,270 cases, all keys `adv` (the only profile with measured sub-area levels apart);
// the same blocks and minutes in every one, the cells inside a block changed (a lagging sub-area's cell enters). No other cause.
// Re-recorded 2026-12-19 for the Études area on the piano's classical track (SPEC-ETUDES §2.4, owner approved 2026-12-18; CI of 0.228):
// 209 of 1,270 cases, every one keys on the classical track alone or beside jazz (keys classical 113, keys jazz+classical 96; no jazz-only,
// pop, guitar or bass case moves). The one cause: the classical column re-based (Études 10, Repertoire 25 → 18, Technique 22 → 19) and the
// Études block (host: the piece coach, floor one coach stage) joining the plan: 'etudes' in the axes or waiting list, the da-etudes block
// added (4 min) where the minutes fit, and the minutes it and the new weights move inside the same day (the cells inside a block follow
// their minutes; where the day is full an optional block gives way: the concept line, By ear, Harmony, or the improvisation studio).
// Checked: the content minutes of every changed day are equal before and after; the set of step and rung ids the plans name is the same across the
// whole fixture (the one-note-value rule, Hanon in Drills, the classical left hand and the canon gaps change no daily plan: their ids sit
// outside the matrix profiles; c5ca319b5 stepInTracks and the Hebrew list separators are UI-only, the fixture is unchanged by them); no other cause.
// Re-recorded 2026-12-19 for the by-key rungs derived from the path level (owner 2026-12-18, SPEC-HARMONY-ORDER: a rung's level
// is its step's contentTier, never a second table; the moved steps k-sharm-43 / -44 L2, -49 / -50 and harris-1 L4, k-cadlib-17 L4,
// k-reharm-4 L6, k-indep-7 L1, and new rungs for k-sharm-65 ... -77): 128 of 1,270 cases, all keys (`gen` 126, `adv` jazz 2); no
// `new` / `tested`, guitar or bass case moved. Classified: 18 name a moved or new rung in the changed blocks (`gen` pop / jazz: Harmony
// leads with k-sharm-43 at L2 instead of k-sharm-7; `adv` jazz: harris-1 at L4 joins the improvisation cells, and one Harmony cell
// list orders major and minor cells differently because the inserted rungs shift the rows' positions); the other 110 are `gen`
// only: the generated learner closes ~6 % of keyMatrix's cells by a seeded draw in matrix order, and the matrix now holds the new
// cells, so the draw closes other levels (a different learner: k-sharm-4 / k-cadlib-27 cells where scales-29 / k-sharm-7 were).
// The cases all pass on the parent commit (362e18d7a). No other cause.
// Regenerate (only before a refactor, never to make a change pass): DA_GOLDEN_WRITE=1 npx vitest run tests/daGolden.test.ts
// Re-pinned 2026-12-20 (walk finding 1, SPEC-IMPROV-FOLD D6/D8): the piano's daily plan no longer carries the old improvisation
// studio part. 129 of 1,270 cases, all keys (new 44, tested 41, gen 41, adv 3); in each the ONLY change is the removal of the
// `da-improv-studio` block, whose minutes go to the `da-improv` stage-rung cells block (same rung and cells, longer; every plan
// still sums to its length). No guitar or bass case moved: they keep the studio until each has a stage ladder.
// Re-pinned 2026-12-20, one case only: keys|adv|jazz|T120|due0. Cause: the 12 classical harmony steps cadences-17..28
// (9993bb24e, merged 4feb53968 after the last pin 5db40bc79). The advanced learner (levels 1-8 of every family closed) now
// has cadences-17 open in Harmony; with the block's minutes unchanged (29) its picks shift: cadences-17 joins, voicings-8,
// k-reharm-8 and k-dimcol-1 leave; the other 23 cells keep their order. The same single diff before and after the one-planner
// merge (ea4ac1336^1 and ea4ac1336) and on the branch without the k-pop retag; not clock-dependent (2026-12-14, -19, -20).
// Re-pinned 2026-12-20 (owner: never hold back an advanced player; area-level-min-rule; docs/AUDIT-AREA-LEVEL-FRONTIER-2026-12-20.md):
// the daily allocation serves the frontier of each sub-area. Causes: (1) reviews of closed cells are capped to 30 % of a block while a
// sub-area has an open level + 1 cell, the placed-known filler is none, an open frontier cell carries FRONTIER_NEED; (2) the offer ceiling
// is each sub-area's own gate + the stretch, not the course tier; (3) the doses read the sub-areas that feed them (Time, Touch); (4) a
// cell whose clean take confirms unchecked placed steps carries them. 400 of 1,270 cases, all keys (tested 129, gen 129, new 115, adv 27);
// no guitar / bass case moved. 393 move only inside the blocks' cells; 7 `adv` paces (15 / 20 minutes) also owe the Time and Touch doses
// (the learner's sub-areas are at Level 3+ while its areas wait on a combination item), which crowd Harmony into `waiting`.
// Re-recorded 2026-12-23 on the owner's decisions of that day (and the two sweeps' fixes): 304 of 1,270 cases, all keys (gen 129, new 95,
// tested 57, adv 23); no guitar / bass case moved. Before it the fixture differed in 220 cases: a new jazz learner had lost the harmony
// block (cadences-1 was tagged classical, 2026-12-22). Causes, read case by case over the cells that came and went:
// (1) the Level 0 cadences cadences-1 / -11 are shared by both tracks: the new jazz learner has the harmony block again in every plan that had
// one (only T10 noinput and T11 have none, as in the fixture before), on I-IV-V-I in the first keys; cadences-3 stays classical and leaves the
// jazz plans. (2) k-sharm-7 / -8, the arpeggiated triads, are Technique, arpeggios: one of them stands in the Technique block (new: k-sharm-7
// for a second key of k-sharm-3 or a k-indep step; tested: k-sharm-8, the first open step of Arpeggios, for arpeggios-8). (3) Building chords
// starts at Level 1, so a new learner's harmony is the cadences alone (k-sharm-72 came in long sessions). (4) the approach licks are
// Improvisation (areaMap.ts): k-keylick-20 / -9 cells join that block. (5) `gen` only: the generated learner closes ~6 % of the matrix by a
// seeded draw in matrix order and the matrix order moved, so it is a different learner (a closed Touch step now owes the touch dose, k-istage-1
// and k-keylick-1 are closed): the only plans whose minutes move. No other cause.
// Re-recorded 2026-12-24 on the owner's beginner round (item numbers of that brief): 1,087 of 1,270 cases (keys 406, guitar 369, bass 312).
// Causes, read case by case: (1) equal keys of one exercise go in the order of the key ladder (C, G, F, D, A, B flat; D, A, E minor),
// never by the text of the cell id ("10" before "2"): every guitar and bass case and the keys `tested` / `gen` / `adv` ones, only the
// cells inside a block, the same blocks and minutes. (2) The piano plans keys of the learner's level only (practice/plannedKeys.ts):
// `new` loses B flat and B major. (3) At Level 0 the Repertoire block is an easy song on every track: 64 `new` cases with a classical
// or both tracks name the song on the block they had; 51 `new` cases of a jazz-only learner gain the block and the other areas give its
// minutes. No other cause.
// Re-recorded 2026-12-25: 102 of 1,270 cases, all keys. The Touch and Time doses offer the steps of the player's content level (fix 830bf27a5):
// the `levels` of those two blocks, and no other field. The same plans, byte for byte, as the code of that fix by itself.
// Re-recorded 2026-12-25 (evening), 31 of 1,270 cases, all classical and all in one block: guitar `tested` 17, `gen` 2, `adv` 6 (da-technique
// and da-harmony cells), keys `adv` 6 (da-technique cells); the blocks, their order and their minutes are the same in every one. The one
// cause: e56f60f32, a classical-only player is never given the jazz forms of a shared step (a form such as the bebop dominant mode of g-scales-13,
// the Barry Harris scale forms, the substitute and borrowed-approach forms of g-cadlib-2 / -8 is left out of the step; the cells that fill
// the freed places follow). Proved by the revert: with e56f60f32 reverted on the parent of this record, all 31 return to the plans
// of b0f3ec7fe byte for byte; the other 1,239 cases did not move with or without it. No jazz, pop or bass case moved.
// Re-recorded 2026-12-25 for one exercise in one key is one cell of a plan (keyMatrix.ts sharedMaterial, dailyAllocation.ts pickCells):
// 79 of 1,270 cases, all `gen` (guitar 32, bass 47), and only the `cells` and `reserve` of their blocks (no minutes, no block moved).
// 51 of them held one exercise twice (an exercise with no minor form of its own as its major and its minor cell, a keyless one in two
// keys, a relative mode); the other 28 differ in a reserve only. With the cells' material left out the plans are the old ones, case for
// case, so each of the 79 moved by this rule alone (a twin left out of a pick; a reserve shows one key of each exercise, so a twin
// picked there did not show). Only those 79 were re-recorded. Not re-recorded: strip-merge 39f34ac10 already differs from this
// fixture in 31 cases without this change (keys `adv` classical 6, guitar `tested` 17, `gen` 2, `adv` 6), a drift this change did not
// make; the 2 `gen` ones are among the 79 and hold the new plan, the other 29 are the record of e56f60f32 above (the two records were taken on different bases and joined once).
// Re-recorded 2026-12-25 eve for the owner's jazz forms (maj7 / m7 / m7b5 arpeggios jazz, a step's jazz forms left out for a classical player):
// 12 of 1,270 cases, all `adv` classical (keys 6, guitar 6). Each plan gains one minor-key cell (arpeggios-9 / g-cadlib-2 in D minor) where
// a trimmed step left room; no other field moved, no other learner or course.
// Joined 2026-12-25 for 0.269: 21 guitar classical cases (`tested` 17, `gen` 4) return toward the 0.268 plans because d2361562c gives the
// classical guitarist harmonic minor (g-scales option 7) back: 17 equal the 0.268 plans exactly, the 4 `gen` ones also carry the one-cell rule above.
import { describe, expect, it } from 'vitest';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import type { LevelDef } from '../src/engine/drills/generate';
import type { ItemState } from '../src/engine/drills/types';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { daPlan } from '../src/ui/dailyPlan';
import { matrixTierOf } from '../src/ui/todayTech';

const FILE = new URL('./fixtures/daGolden.json', import.meta.url);
const DAY = '2026-11-30';
const DAY2 = '2026-12-09';
const emptyView: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
// a current unit whose one open step is a topic with no prerequisite: the concept line is ready (guide)
const conceptView = {
  ...emptyView,
  units: [{ id: 'u-golden', status: 'current', steps: [{ step: { id: 'topic:golden-concept:1', kind: 'topic', topic: 'golden-concept', level: 1, skill: 'intervals', sub: 'x', domain: 'intervals', difficulty: 800, choices: 4 }, state: 'current' }] }],
} as unknown as PathView;

const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const closeLevel = (l: LevelDef, items: Record<string, ItemState>, order: 'fifths-up' = 'fifths-up') => {
  l.specs.forEach((_, k) => {
    for (const d of specDrills(l, k, order)) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
  });
};

const COURSES = [
  ['keys', 'piano'],
  ['guitar', 'guitar'],
  ['bass', 'bass'],
] as const;
const STYLES: { main: string; also: string[] }[] = [
  { main: 'jazz', also: [] },
  { main: 'pop', also: [] },
  { main: 'classical', also: [] },
  { main: 'jazz', also: ['classical'] },
];
const TS = [10, 11, 12, 13, 14, 15, 17, 20, 22, 25, 27, 30, 35, 40, 45, 50, 60, 75, 90, 105, 120, 180];
const DUES = [0, 1, 3, 9, 20];
/** The variants run at one length per style (10 / 30 / 60 / 30): every variant meets every length across the styles. */
const VARIANT_TS = [[10], [30], [60], [30]];

type Learner = { id: string; s: (course: string, focus: { main: string; also: string[] }) => Settings; items: Record<string, ItemState> };
function learners(course: string, inst: 'piano' | 'guitar' | 'bass'): Learner[] {
  const base = (report: string, extra: Partial<Settings> = {}) => (c: string, focus: { main: string; also: string[] }) => ({ courseStart: { [c]: { report } }, drillStart: {}, styleFocus: { [c]: focus }, ...extra }) as unknown as Settings;
  const fams = families(inst);
  const ds = { instrument: inst, keyOrder: 'fifths-up' } as never;
  // a generated learner: ~6 % of the beginner's matrix closed (planHoming.test's generator)
  const gen: Record<string, ItemState> = {};
  {
    const s = base('bit')(course, { main: 'jazz', also: [] });
    const r = rng(9100 + course.length);
    for (const c of keyMatrix(fams, matrixTierOf(s, ds, {}, {}), {}, { day: DAY, instrument: inst, jazz: true, tracks: { tracks: ['jazz' as const], electives: [] } })) if (r() < 0.06) closeLevel(c.level, gen);
  }
  // an advanced learner: every level of every family up to the 8th closed (area levels ≥ 3: the doses are owed)
  const adv: Record<string, ItemState> = {};
  for (const f of fams) for (const l of f.levels.slice(0, 8)) closeLevel(l, adv);
  const startFam = fams[0]?.id;
  return [
    { id: 'new', s: base('new'), items: {} },
    { id: 'tested', s: (c, f) => ({ ...base('well')(c, f), drillStart: startFam ? { [startFam]: 4 } : {} }) as unknown as Settings, items: {} },
    { id: 'gen', s: base('bit'), items: gen },
    { id: 'adv', s: base('well'), items: adv },
  ];
}

const coverSub = (course: string) => ({ [course]: { '2026-11-24': ['technique', 'harmony'], '2026-11-26': ['improv', 'byear', 'reading'], '2026-11-28': ['dose-time'] } });
const coverDoses = (course: string) => ({ [course]: { '2026-11-24': ['dose-time', 'dose-touch'], '2026-11-25': ['dose-time', 'dose-touch'] } });

interface Case {
  id: string;
  run: () => unknown;
}
function cases(): Case[] {
  const out: Case[] = [];
  for (const [course, inst] of COURSES) {
    const ds = { instrument: inst, keyOrder: 'fifths-up' } as never;
    for (const L of learners(course, inst))
      for (const st of STYLES) {
        const sid = `${st.main}${st.also.length ? '+' + st.also.join('+') : ''}`;
        const s0 = L.s(course, st);
        const ctx = (o: Record<string, unknown> = {}) => ({ s: s0, ds, items: L.items, course, day: DAY, T: 30, reviewsDue: 0, view: conceptView, midi: true, input: true, cover: {}, ...o }) as Parameters<typeof daPlan>[0];
        const key = (x: string) => `${course}|${L.id}|${sid}|${x}`;
        // every length; the reviews due rotate over the lengths (each count meets short, middle and long sessions)
        TS.forEach((T, i) => out.push({ id: key(`T${T}|due${DUES[(i + STYLES.indexOf(st)) % DUES.length]}`), run: () => daPlan(ctx({ T, reviewsDue: DUES[(i + STYLES.indexOf(st)) % DUES.length] })) }));
        for (const T of VARIANT_TS[STYLES.indexOf(st)]) {
          out.push({ id: key(`T${T}|choose`), run: () => daPlan(ctx({ T, s: { ...s0, courseSet: { [course]: { pathMode: 'choose' } } } })) }); // SPEC-COURSE-ENTRY: path mode is a course setting
          out.push({ id: key(`T${T}|noconcept`), run: () => daPlan(ctx({ T, view: emptyView })) });
          out.push({ id: key(`T${T}|nomidi`), run: () => daPlan(ctx({ T, midi: false })) });
          out.push({ id: key(`T${T}|noinput`), run: () => daPlan(ctx({ T, midi: false, input: false })) });
          out.push({ id: key(`T${T}|coversub`), run: () => daPlan(ctx({ T, cover: coverSub(course) })) });
          out.push({ id: key(`T${T}|coverdoses`), run: () => daPlan(ctx({ T, cover: coverDoses(course) })) });
          out.push({ id: key(`T${T}|day2`), run: () => daPlan(ctx({ T, day: DAY2 })) });
          if (course === 'keys' && st.main === 'classical') out.push({ id: key(`T${T}|piece`), run: () => daPlan(ctx({ T, currentPiece: 'bach-minuet-g' })) });
        }
        for (const [label, sessions, minutes] of [
          ['3x', 5, 20],
          ['1x', 3, 15],
        ] as const)
          for (const due of [0, 3]) out.push({ id: key(`pace${label}|due${due}`), run: () => daPlan(ctx({ T: minutes, reviewsDue: due, s: { ...s0, pace: { [course]: { label, sessions, minutes } }, dailyMinutes: minutes, practiceDays: sessions } })) });
      }
  }
  // the advanced learner's plans take seconds each (its large closed matrix): a subset of its cases keeps the test in
  // minutes — two styles (jazz, classical), six lengths, the variants that read its doses and week, and the paces
  return out.filter((c) => {
    const [, l, sid, x] = c.id.split('|');
    if (l !== 'adv') return true;
    if (sid !== 'jazz' && sid !== 'classical') return false;
    const T = /^T(\d+)$/.exec(x)?.[1];
    if (T && !c.id.split('|')[4]?.startsWith('due')) return ['nomidi', 'coverdoses', 'day2', 'piece'].includes(c.id.split('|')[4]);
    return T ? ADV_TS.includes(Number(T)) : x.startsWith('pace');
  });
}
const ADV_TS = [10, 15, 20, 30, 60, 120];

// The week strip's metadata (DA §9.7 `dose`, §11.2 `weekStart`, 0.177) is not part of the recorded plan: the blocks,
// axes and lines must still reproduce exactly, so canon drops only those two keys.
const canon = (v: unknown): string => {
  if (!v || typeof v !== 'object') return JSON.stringify(v ?? null);
  const { dose: _dose, weekStart: _ws, ...plan } = v as Record<string, unknown>;
  return JSON.stringify(plan);
};
const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);

interface Golden {
  /** Case id → index into `plans`. */
  cases: Record<string, number>;
  /** The distinct plans (canonical JSON). */
  plans: string[];
}

describe('V2-DA-1: golden daily plans (keys, guitar, bass)', () => {
  it('every case of the matrix reproduces its recorded plan', () => {
    // The plans do not depend on the wall clock (a guitar classical case, T75 due20, once read the real date through the
    // cell minutes and drifted on 2026-12-13): the clock is left real here, and daClock.test.ts moves it on purpose.
    const t0 = Date.now();
    // DA_GOLDEN_ONLY (a regex on the case id): time or check a subset (benchmarks); the full matrix otherwise
    const only = process.env.DA_GOLDEN_ONLY ? new RegExp(process.env.DA_GOLDEN_ONLY) : null;
    const cs = cases().filter((c) => !only || only.test(c.id));
    const got: Record<string, string> = {};
    const byL = new Map<string, number>();
    for (const c of cs) {
      const t1 = Date.now();
      got[c.id] = canon(c.run());
      const l = c.id.split('|').slice(0, 2).join('|');
      byL.set(l, (byL.get(l) ?? 0) + Date.now() - t1);
    }
    const ms = Date.now() - t0;
    if (process.env.DA_GOLDEN_TIMES) appendFileSync(process.env.DA_GOLDEN_TIMES, `${process.cwd()} ${cs.length} cases ${ms} ms (${(ms / Math.max(1, cs.length)).toFixed(0)} ms/case); ${[...byL].map(([l, t]) => `${l} ${t}`).join(', ')}\n`);
    console.log(`daGolden: ${cs.length} cases in ${ms} ms; ${[...byL].map(([l, t]) => `${l} ${t}`).join(', ')}`);
    if (process.env.DA_GOLDEN_WRITE === '1') {
      const plans: string[] = [];
      const at = new Map<string, number>();
      const g: Golden = { cases: {}, plans };
      for (const [id, p] of Object.entries(got)) {
        let i = at.get(p);
        if (i === undefined) at.set(p, (i = plans.push(p) - 1));
        g.cases[id] = i;
      }
      writeFileSync(FILE, JSON.stringify(g, null, 0) + '\n');
      console.log(`daGolden: wrote ${Object.keys(g.cases).length} cases, ${plans.length} distinct plans, sha ${hash(JSON.stringify(g))}`);
      return;
    }
    expect(existsSync(FILE)).toBe(true);
    const g = JSON.parse(readFileSync(FILE, 'utf8')) as Golden;
    if (!only) expect(Object.keys(got).sort()).toEqual(Object.keys(g.cases).sort());
    const bad: string[] = [];
    for (const [id, p] of Object.entries(got)) if (p !== g.plans[g.cases[id]]) bad.push(id);
    expect(bad.slice(0, 20), `${bad.length} plans differ from the goldens`).toEqual([]);
    // 1,200 s: CI replays all cases in ~170 s; a loaded laptop took 837 s (2026-12-18, the same ms per case as
    // redesign-v2: the time is the machine's, not the planner's)
  }, 1_200_000);

  it('the goldens exercise every block kind the plan can make (otherwise they prove nothing about those branches)', () => {
    const g = JSON.parse(readFileSync(FILE, 'utf8')) as Golden;
    for (const [course] of COURSES) {
      const ids = new Set<string>();
      for (const [id, i] of Object.entries(g.cases)) {
        if (!id.startsWith(`${course}|`)) continue;
        const p = JSON.parse(g.plans[i]) as { blocks: { id: string; target: { kind: string } }[] } | null;
        // (improvisation in By key, 2026-12-14: the improv block of keys is the stage rung's cell, then the studio; the cell block is
      // still the plan's improv block, so it counts as da-improv, and the studio after it as da-improv-studio)
      for (const b of p?.blocks ?? []) ids.add(b.target.kind === 'rung' ? (b.id.startsWith('da-improv') ? 'da-improv' : 'rung') : b.id.replace(/-\d+$/, ''));
      }
      // 2026-12-09 (the area tiers from the one engine): no fixture learner reaches Time or Touch Level 3 from item evidence any more —
      // k-rhythm passes carry the item's tier (3, 4) while the Time exercises sit at 5 and 7, so the time dose (area ≥ 3)
      // and the touch dose are never owed here. Flagged (pass tier vs exercise tier on Time and Touch); the dose branch is covered by
      // rrOneLayer.test.ts (Time / Touch at Level 3 in the area store). Restore 'da-time' / 'da-touch' here when a fixture can reach Level 3.
      // SPEC-WARMUP (2026-12-18): no warm-up block on an instrument (every item's own first take is its warm-up)
      expect([...ids], `${course}: a warm-up block`).not.toContain('da-warm');
      const want = ['da-review', 'da-concept', 'da-reading', 'da-improv', 'rung', ...(course === 'keys' ? ['da-repertoire'] : course === 'guitar' ? ['da-repertoire', 'da-improv-studio'] : ['da-improv-studio'])];
      for (const w of want) expect([...ids], `${course}: ${w}`).toContain(w);
      // SPEC-IMPROV-FOLD D6/D8: the piano's daily plan holds improvisation takes only (dailyPlanNoStudioOnPiano.test.ts)
      if (course === 'keys') expect([...ids], 'keys: no studio part').not.toContain('da-improv-studio');
      // no input: the plan is still made, flagged (the screen shows "not measured")
      expect(Object.entries(g.cases).some(([id, i]) => id.startsWith(`${course}|`) && id.endsWith('|noinput') && (JSON.parse(g.plans[i]) as { noInput?: boolean } | null)?.noInput === true), `${course}: a no-input plan`).toBe(true);
    }
  });
});
