// SPEC-LESSONS-PASS §6 (owner 2026-12-18): lesson coverage over the real registries (families of the four instruments,
// stepCatalogue, TOPIC_GEN, VOICE_FAMILIES, CONCEPT_LESSON, TEACHES, MINI_LESSONS), never a hand-made catalogue.
// Each check has an exact list (tests/fixtures/lessonCoverageBaseline.json, recorded 2026-12-18 at W0): an entry that
// starts passing must be removed (the test fails until it is), and a new failure fails. RULE: a MAX_ below may only be
// lowered, never raised; a wave (W1–W5, the tone pass, the piece intro) lowers it in the same commit that fixes entries.
// Run in TZ=UTC and in local time. Replaces tests/lessonWiring.test.ts (its first-level checks are C3 here).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MINI_LESSONS } from '../src/content/minilessons';
import type { MiniLesson } from '../src/content/miniTypes';
import { CONCEPT_LESSON } from '../src/content/theoryConcepts';
import { TEACHES } from '../src/content/teaches';
import { coversOf, lessonFor, teachesOf } from '../src/content/lessonKeys';
import { refresherFor } from '../src/content/refresher';
import { GLOSSARY } from '../src/content/glossary';
import { families, levelDrills, levelOfDrill } from '../src/engine/drills/plan';
import { firstTakeLessonKey } from '../src/engine/drills/firstTakeLesson';
import { stepCatalogue } from '../src/engine/path';
import { TOPIC_GEN } from '../src/engine/topics';
import { VOICE_FAMILIES } from '../src/engine/voiceFamilies';
import { pathStepItem } from '../src/ui/TheoryHelp';

/** Baselines (2026-12-18). Only ever lowered. */
const MAX_C1 = 19; // technique levels with no lesson (76 at W0; 21 piano levels given a lesson in W1-W2, 16 in W3, 20 in W4: C1 piano rows 0; the 19 left are bass, drums and guitar, 2026-12-19)
const MAX_C2 = 185; // topic, vocal, game and path-lesson steps with no lesson; piece steps with no piece intro (15 piano and jazz game steps re-keyed in W5, 2026-12-19)
const MAX_C4 = 855; // level × glossary term: the title names it, the level's lesson never does (a text heuristic, noisy). 856 until 2026-12-23: three improvisation stages (4q, 6e, 7f) were renamed with the left hand's leaving (owner 2026-12-22); their lessons are as before; 858 until 2026-12-24: the improvisation lessons say what a chord is
const MAX_C4_MULTI = 0; // levels that teach 3+ concepts
const MAX_C5 = 3; // exercise surfaces without the link, or components opening a lesson player on their own
const MAX_C6 = 5; // question topics with no lesson of their own (no Recap)
const MAX_C8 = { greeting: 166, exclaim: 179, banned: 213, name: 169, source: 271 }; // 15 + 120 piano-used lessons rewritten in the tone pass, 2026-12-19 (the rest: bass, drums, guitar, voice and ear-only)

const BASE = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'lessonCoverageBaseline.json'), 'utf8')) as Record<string, string[]>;
const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
const sorted = (xs: Iterable<string>) => [...new Set(xs)].sort();

/** The list must equal the recorded one exactly (no new failure, no stale entry) and stay within its MAX_. */
function pin(name: string, now: string[], max: number) {
  expect(now.length, `${name}: ${now.length} > MAX ${max}`).toBeLessThanOrEqual(max);
  expect(now, `${name} differs from the baseline: fix new entries, delete passing ones`).toEqual(sorted(BASE[name] ?? []));
}

const levels = (() => {
  const seen = new Set<string>();
  const out: { family: string; id: string; title: string; first: boolean }[] = [];
  for (const inst of ['piano', 'guitar', 'bass', 'drums'] as const)
    for (const f of families(inst)) {
      if (seen.has(f.id)) continue;
      seen.add(f.id);
      f.levels.forEach((lv, i) => out.push({ family: f.id, id: lv.id, title: lv.title.en, first: i === 0 }));
    }
  return out;
})();
const textOf = (l: MiniLesson) => [...l.steps, ...(l.more ?? [])].map((s) => s.say.en).join(' ') + ` ${l.title.en} ${l.takeaway.en}`;

describe('lesson coverage sweep (SPEC-LESSONS-PASS §6)', () => {
  it('C1 every technique level resolves a lesson', () => {
    pin('C1', sorted(levels.filter((lv) => !lessonFor(`tech:${lv.id}`)).map((lv) => lv.id)), MAX_C1);
  });

  it('C2 every topic level, vocal level, game step and path lesson resolves a lesson; every piece step a piece intro', () => {
    const miss = stepCatalogue()
      .filter((s) => s.kind !== 'tech')
      .filter((s) => {
        const item = pathStepItem(s);
        return !item || !lessonFor(item); // a piece step: no piece intro yet (SPEC-LESSONS-PASS §3.2)
      })
      .map((s) => s.id);
    pin('C2', sorted(miss), MAX_C2);
  });

  it('C3 first levels declare teaches; every concept and its lesson exist; the retired maps are gone', () => {
    const undeclared = [
      ...levels.filter((lv) => lv.first && !TEACHES[`tech:${lv.id}`]).map((lv) => `tech:${lv.id}`),
      ...VOICE_FAMILIES.filter((f) => f.refs.length && !TEACHES[`vocal:${f.refs[0]}`]).map((f) => `vocal:${f.refs[0]}`),
    ];
    expect(undeclared).toEqual([]);
    const dangling = Object.entries(TEACHES).flatMap(([item, cs]) => cs.filter((c) => !CONCEPT_LESSON[c]).map((c) => `${item} → ${c}`));
    expect(dangling).toEqual([]);
    // hidden until verified (verifiedContent.ts): the concept stays, its lesson shows once verified
    const HIDDEN = ['sp-stride'];
    expect(Object.entries(CONCEPT_LESSON).filter(([, d]) => !MINI_LESSONS[d.lesson] && !HIDDEN.includes(d.lesson)).map(([c]) => c)).toEqual([]);
    expect(existsSync(join(__dirname, '..', 'src/content/units.ts'))).toBe(false);
    expect(existsSync(join(__dirname, '..', 'src/content/mini/pathWiring.ts'))).toBe(false);
    for (const f of ['src/content/minilessons.ts', 'src/content/miniStore.ts', 'src/content/refresher.ts', 'src/content/theoryConcepts.ts', 'src/ui/TheoryHelp.tsx', 'src/ui/LessonLink.tsx', 'src/ui/App.tsx', 'src/ui/Vocal.tsx'])
      expect(/\b(UNIT_LESSON|DRILL_CONCEPT|TOPIC_LEVEL_CONCEPT|ladderLessonKey|VOCAL_FAMILY_UNIT|vocalUnit|lessonForUnit)\b/.test(src(f)), f).toBe(false);
  });

  it('C4 a level whose title names a term has a lesson that teaches it; few levels teach 3+ concepts', () => {
    const terms = GLOSSARY.filter((t) => t.match?.en);
    const miss: string[] = [];
    for (const lv of levels) {
      const l = lessonFor(`tech:${lv.id}`)?.lesson;
      const text = l ? textOf(l) : '';
      for (const t of terms) if (t.match.en.test(lv.title) && !t.match.en.test(text)) miss.push(`${lv.id}:${t.id}`);
    }
    pin('C4', sorted(miss), MAX_C4);
    const multi = Object.entries(TEACHES).filter(([, cs]) => cs.length >= 3).map(([k]) => k);
    expect(multi.length).toBeLessThanOrEqual(MAX_C4_MULTI);
  });

  it('C5 every exercise surface renders the one LessonLink; nothing else opens the sheet or a lesson player', () => {
    // R4 surfaces → the file that renders the link
    const SURFACES: Record<string, string> = {
      DrillTake: 'src/ui/DrillTake.tsx',
      RubatoTake: 'src/ui/RubatoTake.tsx',
      Lesson: 'src/ui/Lesson.tsx',
      Vocal: 'src/ui/Vocal.tsx',
      Perform: 'src/ui/Perform.tsx',
      'games (G2Head: drums, arcade)': 'src/ui/Flight.tsx',
      'Drills result': 'src/ui/Drills.tsx',
      'Path step sheet': 'src/ui/Path.tsx',
      'piece page': 'src/ui/ItemHead.tsx',
    };
    const gaps = Object.entries(SURFACES)
      .filter(([, f]) => !/\b(LessonLink|useLessonLink|StepLessonRow)\b/.test(src(f)))
      .map(([k]) => `surface:${k}`);
    // a lick take (Drills › Vocabulary, Encore) reaches the link through DrillTake's own help (theoryForDrill → theoryForLick)
    expect(src('src/ui/TheoryHelp.tsx')).toContain("=== 'licks') return theoryForLick(");
    // one implementation: only LessonLink.tsx renders TheorySheet's markup; a lesson player only from App (the gate,
    // the link's player) — the family pages that still open one directly are listed
    const ui = ['src/ui/Drills.tsx', 'src/ui/VoiceLeadScore.tsx', 'src/ui/Lesson.tsx', 'src/ui/Vocal.tsx', 'src/ui/Perform.tsx', 'src/ui/DrillTake.tsx', 'src/ui/RubatoTake.tsx', 'src/ui/Flight.tsx', 'src/ui/Path.tsx'];
    const players = ui.filter((f) => /<MiniLessonPlayer\b|<TheorySheet\b|th-sheet/.test(src(f))).map((f) => `player:${f}`);
    expect(src('src/ui/TheoryHelp.tsx')).not.toMatch(/<TheorySheet|th-sheet|useState/);
    pin('C5', sorted([...gaps, ...players]), MAX_C5);
  });

  it('C6 refresher honesty: a question opens a lesson that covers its level’s concept, never a fallback', () => {
    const r = src('src/content/refresher.ts');
    expect(/bySub|bySkill|questionTags/.test(r)).toBe(false);
    const gaps = new Set<string>();
    for (const [topic, T] of Object.entries(TOPIC_GEN))
      for (let level = 1; level <= T.levels.length; level++) {
        const l = refresherFor(T.gen(11, level, 'r'));
        if (!l) {
          gaps.add(topic);
          continue;
        }
        const c = teachesOf(`topic:${topic}:${level}`);
        expect(c.some((x) => coversOf(l.id).includes(x)), `${topic}:${level}`).toBe(true);
      }
    pin('C6', sorted(gaps), MAX_C6);
  });

  it('C7 gate rule: one LessonGate for every kind, Skip marks seen, a placed step only offers, a probe hides the link', () => {
    const app = src('src/ui/App.tsx');
    const g = app.slice(app.indexOf('const gate = (unitOf'), app.indexOf('const openRefresher'));
    expect(g).toContain('lessonFor(unit, seenId)');
    expect(g).toContain('setLessonGate({');
    expect(g).toContain('updateSettings(lessonSeenPatch(cur, l.id, false))'); // Skip = seen (miniSeen)
    expect(g).toMatch(/if \(!l \|\| !auto \|\| seenId\(l\.id\)\) return startNow\(\);/); // seen: never gates again
    // vocal and topic steps: gated when new, only offered when placed by the level test (R3); technique: below
    expect(app).toContain("gate(x.state === 'placed' ? null : `vocal:${step.ladder.ref}`");
    expect(app).toMatch(/gate\(x\.state === 'placed' \? null : step\.level !== undefined \? `topic:/);
    // mid-take (R6): the link stops the take ungraded and returns to it
    expect(src('src/ui/Vocal.tsx')).toMatch(/!test && typeof level === 'number' && <LessonLink[^\n]*onOpen=\{\(\) => \(ctl\.current\?\.abort\(\), piano\.stopDrone\(\), setPhase\('ready'\)\)\}/);
    expect(src('src/ui/Lesson.tsx')).toContain("onOpen={() => ctrl.pause()} onClose={() => void ctrl.resume()}");
    expect(src('src/studio-games.css')).toMatch(/data-gphase='play'\] > \.g2-head \.th-link \{\s*display: none;/);
  });

  // Bug 2026-12-19: the lesson fired only from the Path step sheet and a FamilyView level, never from a By topic row's
  // Start (k-indep@balance went straight to the take), a key session, today's plan or a workout block. Every technique
  // start path is a Drills run view rendered by the ONE DrillRun, and DrillRun's session start is the one gate.
  it('C7 every technique start path reaches the one first-take gate (DrillRun), and no screen gates on its own', () => {
    const app = src('src/ui/App.tsx');
    const drills = src('src/ui/Drills.tsx');
    // no per-screen technique gate is left: no `tech:` lesson key is gated in App, Drills gates only through DrillRun
    expect(app).not.toMatch(/gate\([^\n]*`tech:/);
    expect(drills).not.toMatch(/miniGate\([^\n]*`tech:/);
    expect(drills.match(/miniGate\(/g)?.length).toBe(1);
    expect(drills).toContain('lessonFirst={(lv, fam, go, cancel) => miniGate(firstTakeLessonKey(lv, fam, { starts, testClean, items, order: ds.keyOrder, check: !!round || !!atTarget }), go, cancel)}');
    // every start path opens a `k: 'run'` view, and the run view renders the one DrillRun (no second runner)
    expect(drills.match(/<DrillRun\b/g)?.length).toBe(1);
    const START_PATHS: Record<string, RegExp> = {
      'Path step / workout queue (App beginRun → Drills queue)': /\? \{ k: 'run', queue, i: 0, from: \{ k: 'hub' \} \}/,
      'FamilyView level Start': /onRun=\{\(q, i\) => setView\(\{ k: 'run', queue: q, i, from: view \}\)\}/,
      'By topic exercise row Start (k-indep@balance)': /onFamilyPractise=\{\(f, row\) => gateRound\('by-topic'[^\n]*setView\(\{ k: 'run', queue: \[\], i: 0, from: \{ k: 'hub' \}, coach: (row === LH_COMP_ROW \? soloCompFamily\(f\) : )?f,/,
      'family page Practise': /data-coach-open=\{view\.f\.id\}/,
      'key session (key page)': /onCoach=\{\(f, g\) => gateRound\('by-key'[^\n]*setView\(\{ k: 'run', queue: \[\], i: 0, from: view, coach: f, ladder: true/,
      "today's plan": /today: \{ at: tt\.at, minutes:/,
      'workout block (startCoach)': /block: \{ minutes: startCoach\.minutes/,
      'jump between axes': /startKey: k, [^\n]*back: back\(/,
    };
    for (const [name, re] of Object.entries(START_PATHS)) expect(re.test(drills), name).toBe(true);
    // the one gate: a coach run's Start and a list run's first item, both through lessonGate1
    const run = drills.slice(drills.indexOf('function DrillRun('), drills.indexOf('function DrillRun(') + 400_000);
    expect(run).toMatch(/const lessonGate1 = \(d: Drill \| undefined, go: \(\) => void, cancel: \(\) => void\) => \(lessonFirst && d \? lessonFirst\(levelOfDrill\(d\), String\(d\.spec\.family\), go, cancel\) : go\(\)\);/);
    expect(run).toContain('const startSession = () => lessonGate1(cTake.drill, startNow, () => undefined);');
    expect(run).toContain('if (lessonHeld) lessonGate1(queue[start], () => setLessonHeld(false), () => (onLeave ? onLeave() : onEnd(0, 0)));');
    expect(run).toContain('if (lessonHeld) return <div className="drill-run" data-lesson-hold="1" />;');
    // the gate's close is the caller's own (the run's entry stays; a list run leaves), not the workout's cleanup
    expect(app).toContain('...(cancel ? { close: () => (setLessonGate(null), cancel()) } : {}),');
    expect(app).toContain('onClose={lessonGate.close ?? closeLessonGate}');
  });

  it('C7 the first-take rule: a new level gates, a placed, played or check level does not, and its lesson resolves', () => {
    const fam = families('piano').find((f) => f.id === 'k-indep')!;
    const lv = fam.levels.find((l) => l.id === 'k-indep-7')!;
    const d = levelDrills(lv, 'fifths-up')[0];
    expect(levelOfDrill(d)?.id).toBe('k-indep-7');
    const ctx = { starts: {}, items: {}, order: 'fifths-up' as const };
    const key = firstTakeLessonKey(levelOfDrill(d), String(d.spec.family), ctx);
    expect(key).toBe('tech:k-indep-7');
    expect(lessonFor(key!)?.lesson.id).toBe('hand-balance');
    // placed above by the level test (family start past the level, or the step played clean in the test): offered only
    expect(firstTakeLessonKey(lv, 'k-indep', { ...ctx, starts: { 'k-indep': lv.level + 1 } })).toBeNull();
    expect(firstTakeLessonKey(lv, 'k-indep', { ...ctx, testClean: ['tech:k-indep-7'] })).toBeNull();
    // the level's start equals the placed start: still a first meeting
    expect(firstTakeLessonKey(lv, 'k-indep', { ...ctx, starts: { 'k-indep': lv.level } })).toBe('tech:k-indep-7');
    // already met (an item of the level played): not a first meeting
    expect(firstTakeLessonKey(lv, 'k-indep', { ...ctx, items: { [d.itemId]: { takes: 1 } as never } })).toBeNull();
    // inside a check (promotion round, checkpoint at target) and with no level: nothing in front
    expect(firstTakeLessonKey(lv, 'k-indep', { ...ctx, check: true })).toBeNull();
    expect(firstTakeLessonKey(undefined, 'custom', ctx)).toBeNull();
  });

  it('C7b the first level of every piano family gates on a first meeting, and its lesson resolves (first-run audit S10)', () => {
    const bad: string[] = [];
    for (const f of families('piano')) {
      const lv = f.levels[0];
      const d = levelDrills(lv, 'fifths-up')[0];
      const key = firstTakeLessonKey(levelOfDrill(d), String(d.spec.family), { starts: {}, items: {}, order: 'fifths-up' });
      if (key !== `tech:${lv.id}`) bad.push(`${f.id}: no gate key (${key})`);
      else if (!lessonFor(key)?.lesson) bad.push(`${f.id}: ${key} has no lesson`);
    }
    expect(bad).toEqual([]);
  });

  it('C8 lesson text: no greeting, no "!", no banned words, no {name}, a source class', () => {
    const all = Object.values(MINI_LESSONS);
    const core = (l: MiniLesson) => [...l.steps, ...(l.more ?? [])].flatMap((s) => [s.say.en, s.say.he]);
    const greeting = all.filter((l) => core(l).some((x) => /^(Hey|Hi|Hello)\b|^היי\b/.test(x.trim()))).map((l) => l.id);
    const exclaim = all.filter((l) => core(l).some((x) => x.includes('!'))).map((l) => l.id);
    const banned = all.filter((l) => core(l).some((x) => /\b(magic|secret|trick|hunt|your turn)\b/i.test(x))).map((l) => l.id);
    const name = all.filter((l) => core(l).some((x) => x.includes('{name}'))).map((l) => l.id);
    const source = all.filter((l) => !(l as MiniLesson & { source?: { class?: string } }).source?.class).map((l) => l.id);
    pin('C8.greeting', sorted(greeting), MAX_C8.greeting);
    pin('C8.exclaim', sorted(exclaim), MAX_C8.exclaim);
    pin('C8.banned', sorted(banned), MAX_C8.banned);
    pin('C8.name', sorted(name), MAX_C8.name);
    pin('C8.source', sorted(source), MAX_C8.source);
  });
});
