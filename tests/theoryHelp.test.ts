// Theory help from the drills (AUDIT-THEORY-HELP-2026-12-01, owner OK 2026-12-01): the concept maps, the new lessons,
// the drill → concept resolution, the lessons search / palette, and the guard that opening a lesson is never practice.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MINI_LESSONS } from '../src/content/minilessons';
import { UNIT_LESSON } from '../src/content/units';
import { TERM_BY_ID } from '../src/content/glossary';
import { CONCEPT_LESSON, DRILL_CONCEPT, TOPIC_LEVEL_CONCEPT } from '../src/content/theoryConcepts';
import { refresherFor } from '../src/content/refresher';
import { genTopic } from '../src/engine/topicKit';
import { techLevel } from '../src/engine/ladderFacts';
import { familyById, specDrills } from '../src/engine/drills/plan';
import { lessonSeenPatch, lessonsForCourse, searchLessons, theoryForConcept, theoryForDrill, theoryForLevel, theoryForLick, theoryForPathStep, theoryForTerm } from '../src/ui/TheoryHelp';
import { buildIndex, searchIndex } from '../src/ui/CommandPalette';
import { DEFAULT_SETTINGS, emptyProgress } from '../src/storage/progress';

const NEW = ['tritone-sub', 'minor-ii-v', 'altered-dominant', 'mm-modes', 'hm-modes', 'locked-hands', 'neapolitan-aug6', 'kenny-barron'];

describe('theory help: concept maps', () => {
  it('every concept points at a shown lesson, its step inside it, and a real glossary term', () => {
    for (const [id, d] of Object.entries(CONCEPT_LESSON)) {
      const l = MINI_LESSONS[d.lesson];
      expect(l, id).toBeDefined();
      if (d.step !== undefined) expect(d.step, id).toBeLessThan((d.deep ? l.more ?? [] : l.steps).length);
      if (d.term) expect(TERM_BY_ID[d.term], `${id} term`).toBeDefined();
      expect(d.title.en && d.title.he, id).toBeTruthy();
    }
  });
  it('every mapped level exists, and its unit opens the concept’s lesson (no off-topic fallback)', () => {
    for (const [lv, concept] of Object.entries(DRILL_CONCEPT)) {
      const fam = lv.replace(/-\d+$/, '');
      expect(techLevel(lv) ?? familyById(fam as Parameters<typeof familyById>[0])?.levels.find((x) => x.id === lv), lv).toBeDefined();
      expect(UNIT_LESSON[`tech:${lv}`], lv).toBe(CONCEPT_LESSON[concept].lesson);
    }
  });
  it('fixes the wrong mappings the audit names', () => {
    expect(UNIT_LESSON['tech:voicings-10']).toBe('tritone-sub'); // was vl-triads
    expect(theoryForLevel('voicings-10', 'voicings')?.key).toBe('tritone-sub');
    expect(theoryForLevel('k-reharm-2', 'k-reharm')?.key).toBe('minor-ii-v');
    expect(theoryForLevel('k-mmhm-6', 'k-mmhm')?.key).toBe('altered-dominant');
    expect(theoryForLevel('cadences-5', 'cadences')?.lesson?.id).toBe('neapolitan-aug6'); // was chord-numbers
    expect(theoryForLevel('k-cadlib-25', 'k-cadlib')?.lesson?.id).toBe('kenny-barron');
    expect(theoryForLevel('jazz-8', 'jazz')?.lesson?.id).toBe('locked-hands'); // was guide-tones
    // the mode levels open the right lesson, on their own mode's step
    for (const [lv, words] of [['k-mmhm-3', 'lydian dominant'], ['k-mmhm-1', 'dorian flat 2'], ['k-mmhm-10', 'phrygian dominant'], ['k-mmhm-12', 'altered double-flat 7']] as const) {
      const t = theoryForLevel(lv, 'k-mmhm')!;
      expect(t.deep, lv).toBe(true);
      expect(t.lesson!.more![t.step!].say.en.toLowerCase(), lv).toContain(words);
    }
    expect(theoryForLevel('scales-22', 'scales')?.lesson?.id).toBe('mode-colours'); // was key-scales
    // a level with no concept keeps its own or its family's lesson
    expect(theoryForLevel('voicings-2', 'voicings')?.lesson?.id).toBe('sevenths');
  });
  it('wires jazz-deceptive to its step: reharm-spot level 5', () => {
    expect(TOPIC_LEVEL_CONCEPT['reharm-spot:5']).toBe('jazz-deceptive');
    expect(UNIT_LESSON['topic:reharm-spot:5']).toBe('jazz-deceptive');
    expect(refresherFor(genTopic('reharm-spot', 7, 5, 'r'))?.id).toBe('jazz-deceptive');
    expect(refresherFor(genTopic('reharm-spot', 7, 1, 'r'))?.id).toBe('reharm-spot');
    expect(theoryForPathStep({ kind: 'topic', topic: 'reharm-spot', level: 5 })?.lesson?.id).toBe('jazz-deceptive');
    // every lesson is now reachable from some unit
    const wired = new Set(Object.values(UNIT_LESSON));
    expect(Object.keys(MINI_LESSONS).filter((id) => !wired.has(id) && !id.startsWith('example'))).toEqual([]);
  });
});

describe('theory help: the eight new lessons', () => {
  it('exist, bilingual, with an In-depth part, and carry no emoji', () => {
    for (const id of NEW) {
      const l = MINI_LESSONS[id];
      expect(l, id).toBeDefined();
      expect(l.more?.length, id).toBeGreaterThanOrEqual(5);
      expect(/[\u{1F000}-\u{1FAFF}]/u.test(JSON.stringify(l)), `${id} emoji`).toBe(false);
    }
  });
  it('state the standard facts', () => {
    const txt = (id: string) => JSON.stringify(MINI_LESSONS[id]);
    expect(txt('tritone-sub')).toContain('D flat 7');
    expect(txt('minor-ii-v')).toContain('half-diminished');
    expect(txt('altered-dominant')).toContain('seventh mode of melodic minor');
    expect(txt('kenny-barron')).toContain('left hand D, A, E; right hand F, C, G');
    expect(txt('neapolitan-aug6')).toContain('Italian, A flat, C, F sharp');
  });
});

describe('theory help: from the drill', () => {
  it('a voicings-10 item opens the tritone substitution; a lick its context', () => {
    const lv = techLevel('voicings-10')!;
    const d = specDrills(lv, 0, 'fifths-up')[0];
    expect(theoryForDrill(d)?.key).toBe('tritone-sub');
    expect(theoryForDrill(d)?.term?.id).toBe('tritone-sub');
    expect(theoryForLick('minor-251')?.key).toBe('minor-ii-v');
    expect(theoryForLick('free')?.lesson?.id).toBe('lick-trainer');
  });
  it('a mixed major / harmonic-minor level: its major items never link to minor scales, its minor items do', () => {
    const lv = techLevel('scales-16')!;
    expect(DRILL_CONCEPT['scales-16']).toBe('minor-scales');
    const ds = lv.specs.flatMap((_, i) => specDrills(lv, i, 'fifths-up'));
    const major = ds.filter((d) => !d.spec.minor);
    const minor = ds.filter((d) => d.spec.minor);
    expect(major.length).toBeGreaterThan(0);
    expect(minor.length).toBeGreaterThan(0);
    // the key session's one-octave contrary step (C major) is one of the major items
    expect(major.some((d) => d.spec.motion === 'contrary' && d.spec.octaves === 1)).toBe(true);
    for (const d of major) expect(theoryForDrill(d)?.key, d.itemId).not.toBe('minor-scales');
    for (const d of major) expect(theoryForDrill(d), d.itemId).not.toBeNull();
    for (const d of minor) expect(theoryForDrill(d)?.key, d.itemId).toBe('minor-scales');
  });
  it('a Path step finds its lesson (technique by level, topic by topic)', () => {
    expect(theoryForPathStep({ kind: 'tech', ladder: { family: 'voicings', ref: 'voicings-10' } })?.lesson?.id).toBe('tritone-sub');
    expect(theoryForPathStep({ kind: 'topic', topic: 'comping', level: 1 })?.lesson?.id).toBe('comping');
  });
  it('a concept with a step deep-links there; a term finds its concept', () => {
    expect(theoryForConcept('upper-structures')?.step).toBe(3);
    expect(theoryForTerm('tritone-sub')?.lesson?.id).toBe('tritone-sub');
    expect(theoryForTerm('altered')?.lesson?.id).toBe('altered-dominant');
  });
});

describe('theory help: finding lessons', () => {
  it('the instrument filter holds the course’s concept lessons', () => {
    const keys = lessonsForCourse('keys')!;
    for (const id of ['tritone-sub', 'mm-modes', 'kenny-barron', 'locked-hands', 'vl-drop']) expect(keys.has(id), id).toBe(true);
    expect(lessonsForCourse('ear')).toBeNull();
    expect(lessonsForCourse('guitar')!.has('tritone-sub')).toBe(true);
  });
  it('search matches titles and terms in both languages', () => {
    const all = Object.values(MINI_LESSONS);
    expect(searchLessons(all, 'tritone').map((l) => l.id)).toContain('tritone-sub');
    expect(searchLessons(all, 'תחליף טריטון').map((l) => l.id)).toContain('tritone-sub');
    expect(searchLessons(all, 'barron').map((l) => l.id)).toEqual(['kenny-barron']);
  });
  it('the command palette indexes lesson titles and glossary terms', () => {
    const en = buildIndex('en');
    const hits = searchIndex(en, 'tritone substitution', 40);
    expect(hits.some((h) => h.kind === 'lesson' && h.id === 'tritone-sub')).toBe(true);
    expect(hits.some((h) => h.kind === 'term' && h.id === 'tritone-sub')).toBe(true);
    expect(searchIndex(buildIndex('he'), 'נפוליטני', 40).some((h) => h.kind === 'term' && h.id === 'neapolitan')).toBe(true);
  });
});

describe('theory help: a lesson is never practice or evidence (guard)', () => {
  it('closing a lesson writes only its seen flag', () => {
    const s = { ...DEFAULT_SETTINGS, learned: { a: 'x' }, miniSeen: { b: 'y' } };
    const heard = lessonSeenPatch(s, 'tritone-sub', true, new Date('2026-12-01T10:00:00Z'));
    expect(Object.keys(heard)).toEqual(['learned']);
    expect(heard).toEqual({ learned: { a: 'x', 'tritone-sub': '2026-12-01T10:00:00.000Z' } });
    const part = lessonSeenPatch(s, 'tritone-sub', false);
    expect(Object.keys(part)).toEqual(['miniSeen']);
    // the patch is applied to settings only: no Progress field (XP, minutes, takes, items, knows, Path facts, streak)
    const p = emptyProgress();
    const before = JSON.stringify(p);
    void lessonSeenPatch(s, 'x', true);
    expect(JSON.stringify(p)).toBe(before);
  });
  it('the help modules import nothing that records practice', () => {
    const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf-8');
    const imports = (f: string) => [...src(f).matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    for (const f of ['src/ui/TheoryHelp.tsx', 'src/content/theoryConcepts.ts']) {
      for (const i of imports(f)) expect(/storage\/(progress|sync|events)|engine\/(xp|rating|badges|streak|ladderFacts|pathMastery)|recKeep|takeClock|workoutLog/.test(i), `${f} imports ${i}`).toBe(false);
    }
    // App: the drills' API only reads the seen flags and opens the player; the player's close writes lessonSeenPatch only
    const app = src('src/ui/App.tsx');
    const api = app.slice(app.indexOf('const theoryApi'), app.indexOf('\n', app.indexOf('const theoryApi')));
    expect(api).toContain('openRefresher(lesson, after, opts)');
    expect(/xp|onTake|progress|streak|knows|tick/i.test(api.replace(/learned|miniSeen/g, ''))).toBe(false);
    const fin = app.slice(app.indexOf('onFinish={(heardAll) => {'), app.indexOf('then();', app.indexOf('onFinish={(heardAll) => {')));
    expect(fin).toContain('updateSettings(lessonSeenPatch(settings, mini.lesson.id, heardAll))');
    expect(/xp|onTake|setProgress|streak|knows|recordPractice/i.test(fin.replace(/\/\/[^\n]*/g, ''))).toBe(false);
  });
  it('the instrument Path offers the lesson instead of playing it', () => {
    const app = readFileSync(join(__dirname, '..', 'src/ui/App.tsx'), 'utf-8');
    expect(app).not.toContain("gate(ladderLessonKey('tech', step.ladder)");
    // TV §4.2.1: gate(null) still (no lesson plays); its `then` starts the step's run and goes to the drills
    expect(app).toMatch(/return gate\(null, \(\) => \{[\s\S]{0,400}?go\('drills'\);/);
  });
});
