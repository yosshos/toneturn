// AUDIT-UNIFY-FINAL W6: an instrument is a registry row. A made-up one — a melodica: a keyboard, one note at a time, heard by
// the microphone — is added here as a row (its instrument, its course) and as content (one family of two levels), and walked
// through the engine with no line of code anywhere else: drill generation, a take's verdict, the tempo step, the planner and
// the level. What a row and content can NOT do yet is pinned at the end, each blocker by name, so the list shrinks in the open.
import { describe, expect, it, vi } from 'vitest';
import type { DrillSettings, FamilyId, ItemState, PlayedNote } from '../src/engine/drills/types';
import type { GuitarFamilyDef } from '../src/engine/drills/guitar';
import type { LickInstrument } from '../src/engine/licks';
import type { CourseId } from '../src/engine/registry';

// ── the row ──
vi.mock('../src/engine/registry/index', async (orig) => {
  const reg = await orig<typeof import('../src/engine/registry/index')>();
  const piano = reg.INSTRUMENT_DEFS.piano;
  const melodica = {
    ...piano,
    storedAs: 'melodica', name: { en: 'Melodica', he: 'מלודיקה' }, wire: 'm', piece: null, inHeadInstrument: false, inDrillCreatorInst: false,
    profile: {
      hands: 1, voices: 'one', bassLine: false, touch: false, clef: { sign: 'G', octave: 0 }, neck: null,
      range: { lick: [53, 84], line: [60, 79], phrase: [53, 84], solo: [60, 79], vocab: [53, 84], head: [60, 84], riff: [55, 66] },
      speed: { line: 5, ceiling: 12, ladder: { bench: [1, 1.3, 1.6, 2, 2.5, 3, 3.5, 4, 4.5], faster: [1.3, 1.6, 2, 2.5, 3, 3.5, 4, 4.5, 5], below: [[1.15, 0], [1.45, 1], [1.8, 2], [2.25, 3], [2.75, 4], [3.25, 5], [3.75, 6], [4.25, 7]], arpeggio: 0.9, octaves: 1 } },
      steadiness: { mic: { cv: 0.08, sd: 32 }, midiFloor: { cv: 0.06, sd: 20 } },
      mic: { pitchFrom: 20, pitchTo: 80, low: null },
      keySession: { bySubArea: false, modesFrom: piano.profile.keySession.modesFrom },
      families: { reading: null, tunes: null, first: ['m-scales'] },
      counts: { skill: 'instrument', line: 'instrument/melodica-tech', tech: 'instrument/melodica-tech' },
    },
  };
  const course = { ...reg.COURSE_DEFS.guitar, beta: true, modes: [{ id: 'melodica', instrument: 'melodica', name: melodica.name, fromSetting: null }], familyPrefixes: ['m-'], tracks: ['jazz'] };
  return {
    ...reg,
    INSTRUMENT_IDS: [...reg.INSTRUMENT_IDS, 'melodica'],
    INSTRUMENT_DEFS: { ...reg.INSTRUMENT_DEFS, melodica },
    COURSE_IDS: [...reg.COURSE_IDS, 'melodica'],
    COURSE_DEFS: { ...reg.COURSE_DEFS, melodica: course },
  };
});
// ── the content: one family beside the others in the written catalogue ──
vi.mock('../src/engine/drills/guitar', async (orig) => {
  const mod = await orig<typeof import('../src/engine/drills/guitar')>();
  const t = (en: string) => ({ en, he: en });
  const level = (n: number, octaves: number, scale?: string) => ({
    id: `m-scales-${n}`, level: n, title: t(`Scales ${n}`), tempo: [60, 90], sub: '8ths', keys: undefined,
    specs: [{ family: 'm-scales', kind: 'scale', hands: 'R', octaves, instrument: 'melodica', ...(scale ? { scale, minor: true } : {}) }],
  });
  const fam = { id: 'm-scales', title: t('Scales'), genres: ['all'], instruments: ['melodica'], levels: [level(1, 1), level(2, 2, 'harmonic')] } as unknown as GuitarFamilyDef;
  return { ...mod, guitarCatalog: () => [...mod.guitarCatalog(), fam] };
});

const MEL = 'melodica' as unknown as LickInstrument & 'piano';
const COURSE = 'melodica' as CourseId;
const DAY = (d: number) => new Date(Date.UTC(2026, 11, d, 10)).toISOString();

const load = async () => {
  vi.resetModules(); // the setup file has already read the real registry
  await import('../src/engine/topics');
  const [plan, analyze, ex, ladder, step, types, owner, licks, phrase, diff, xml, lib, assign, stages, events, bounds, input, courses, coach, rubato] = await Promise.all([
    import('../src/engine/drills/plan'), import('../src/engine/drills/analyze'), import('../src/engine/drills/exerciseGroup'), import('../src/engine/drills/ladder'), import('../src/engine/tempo/step'),
    import('../src/engine/drills/types'), import('../src/engine/registry/owner'), import('../src/engine/licks'), import('../src/engine/encore/phrase'), import('../src/engine/encore/difficulty'),
    import('../src/engine/encore/musicxml'), import('../src/engine/encore/library'), import('../src/engine/encore/assign'), import('../src/engine/drills/stages'), import('../src/engine/drills/events'),
    import('../src/engine/drills/tierBounds'), import('../src/speech/inputSource'), import('../src/engine/courses'), import('../src/engine/drills/coach'), import('../src/engine/drills/rubato'),
  ]);
  return { ...plan, ...analyze, ...ex, ...ladder, ...step, ...types, ...owner, ...licks, ...phrase, ...diff, ...xml, ...lib, ...assign, ...stages, ...events, ...bounds, ...input, withStageTake: rubato.withStageTake, courses, coach };
};
let loaded: ReturnType<typeof load> | null = null;
const engine = () => (loaded ??= load());
type E = Awaited<ReturnType<typeof load>>;
type Drill = ReturnType<E['levelDrills']>[number];

/** The take as written (a swung or dotted item in its own feel), a few ms loose; `wrong`: every n-th note missed. */
const take = (e: E, d: Drill, bpm: number, wrong = 0): PlayedNote[] =>
  d.notes.map((n, i) => ({ pitch: n.pitch + (wrong && i % wrong === wrong - 1 ? 2 : 0), on: e.expTimeMs(d, n.beat, bpm) + ((i * 5) % 4), off: null, vel: 70 }));
const settings = (e: E) => ({ ...e.DEFAULT_DRILL_SETTINGS, instrument: MEL }) as unknown as DrillSettings;

describe('a new instrument is a registry row and content (melodica: a keyboard, one note at a time, by microphone)', () => {
  it('its drills are generated: its own family in 12 keys, and every lick as its own line', async () => {
    const e = await engine();
    const fams = e.families(MEL);
    expect(fams.map((f) => f.id)).toEqual(['m-scales']);
    expect(e.shownFamilies({ instrument: MEL })).toBe(fams);
    const ds = e.levelDrills(fams[0].levels[0], 'fifths-up');
    expect(new Set(ds.map((d) => d.spec.key)).size).toBe(12);
    for (const d of ds) {
      expect(d.notes.length).toBeGreaterThan(8);
      expect(new Set(d.notes.map((n) => n.beat)).size, 'one note at a time').toBe(d.notes.length);
      expect(e.drillInst(d)).toBe('melodica');
    }
    const [lo, hi] = e.windowOf(MEL);
    for (const l of e.LICKS.slice(0, 40)) {
      const d = e.lickDrill(l, 5, MEL);
      expect(d.itemId).toBe(`lick:${l.id}:melodica:5`);
      expect(d.sung).toBeUndefined();
      expect(d.notes.every((n) => n.hand === 'R' && n.string === undefined)).toBe(true);
      expect((Math.min(...d.notes.map((n) => n.pitch)) + Math.max(...d.notes.map((n) => n.pitch))) / 2).toBeGreaterThan(lo - 1);
      expect((Math.min(...d.notes.map((n) => n.pitch)) + Math.max(...d.notes.map((n) => n.pitch))) / 2).toBeLessThan(hi + 1);
    }
  });

  it('a phrase is practised on it: one hand, its clef, its difficulty, its code', async () => {
    const e = await engine();
    const p = e.lickToPhrase(e.LICKS[0], 'enc-mel', MEL, DAY(1));
    const two = { ...p, lh: [[-12, 0, 1]] as typeof p.notes };
    const d = e.phraseDrill(two, 2, 'RL', { inst: MEL });
    expect(d.notes.every((n) => n.hand === 'R' && n.finger === undefined)).toBe(true);
    expect(d.spec.hands).toBe('R');
    expect(e.phraseMusicXml(p, { inst: MEL })).toContain('<clef><sign>G</sign><line>2</line></clef>');
    expect(e.phraseMusicXml(p, { inst: MEL })).toContain('Melodica');
    expect(e.badge(p, MEL).D).toBeGreaterThan(0);
    const a = e.assignmentOf(p, { startBpm: 60, goalBpm: 90, keys: 'all', order: 'easiest', hands: 'R-then-RL' } as never, { inst: MEL });
    expect(e.decodePhraseRef(e.encodePhraseRef(a))?.instrument).toBe('melodica');
  });

  it('a take by microphone is judged, and the tempo steps up after a clean one, down after a miss', async () => {
    const e = await engine();
    const d = e.levelDrills(e.families(MEL)[0].levels[0], 'fifths-up')[0];
    const clean = e.analyzeTake(d, 60, take(e, d, 60), undefined, { mic: true });
    const bad = e.analyzeTake(d, 60, take(e, d, 60, 3), undefined, { mic: true });
    expect([clean.verdict, bad.verdict]).toEqual(['clean', 'not']);
    const ctx = e.stepCtx({ cleanBpm: 60 }, { npb: e.notesPerBeat(d), now: Date.parse(DAY(1)), targetBpm: 90 });
    const up = e.tempoStep(clean, ctx);
    const down = e.tempoStep(bad, ctx);
    expect(up.up).toBe(true);
    expect(up.nps).toBeGreaterThan(clean.nps);
    expect(down.nps).toBeLessThan(clean.nps);
    // its own speeds: a level's bench, and the level of a speed
    expect([0, 4, 8].map((t) => e.benchNps(t, MEL))).toEqual([1, 2.5, 4.5]);
    expect(e.tierOfNps(2.6, MEL)).toBe(4);
    // what the take counts for
    expect(e.drillEvents(d, clean, DAY(1), 's', 0)[0].tags![0].sub).toBe('instrument/melodica-tech');
  });

  it('the planner serves it, and a level is reached by takes: the coach asks, the tempo climbs, the level closes', async () => {
    const e = await engine();
    const fam = e.families(MEL)[0];
    const s = settings(e);
    expect(e.activeFamilies(s, {}).map((f) => f.id), 'a new player: its first families').toEqual(['m-scales']);
    expect(e.todayDrills(s, {}, {}, [], 5, DAY(1)).every((x) => x.drill.spec.family === ('m-scales' as FamilyId))).toBe(true);
    expect(e.currentLevel(fam, {}, 'fifths-up').id).toBe('m-scales-1');
    // the coach's own sessions, one a day, as Drills.tsx drives them: it asks, the take is played and judged, it asks on
    const items: Record<string, ItemState> = {};
    const asked = new Set<string>();
    const closed = () => fam.levels.find((l) => e.levelDone(l, items, 'fifths-up'));
    const bpms: number[] = [];
    const verdicts: string[] = [];
    let first = 0;
    for (let day = 0; day < 21 && !closed(); day++) {
      let now = Date.UTC(2026, 11, 1 + day, 8);
      const end = now + 15 * 60_000;
      let c = e.coach.coachStart(fam, items, 'fifths-up', now, { gate: MEL });
      for (let n = 0; n < 80 && now < end; n++) {
        const t = e.coach.coachTake(fam, c, items, 'fifths-up');
        const d = t.drill;
        const level = e.levelOfDrill(d)?.id;
        if (level) asked.add(level);
        const free = t.stage === 'free' || t.stage === 'quarters';
        const m = e.analyzeTake(d, t.bpm, take(e, d, t.bpm), undefined, { mic: true });
        verdicts.push(m.verdict); // (a step that asks for accents cannot be clean from a microphone's one loudness)
        const at = new Date(now).toISOString();
        const st = items[d.itemId] ?? e.newItem(d);
        if (!free) bpms.push(t.bpm);
        items[d.itemId] = free ? e.withStageTake(st, t.stage as 'free', m) : e.applyDrillTake(items, st, m, t.bpm, at, s, { targetBpm: e.itemTargetBpm(d), activeMs: 20_000, ...e.coach.takeKindOf(t), ...e.coach.measureOf(t), ...(e.coach.coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
        now += (((d.beats + 4) * 60) / t.bpm + 6) * 1000;
        const nx = e.coach.coachAfter(fam, c, t, m, items, 'fifths-up', now);
        for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
        c = nx.state;
        if (nx.end) break;
      }
      first ||= bpms[0];
    }
    expect(verdicts.filter((v) => v === 'clean').length / verdicts.length).toBeGreaterThan(0.8);
    expect(Math.max(...bpms), 'the tempo climbs').toBeGreaterThan(first);
    expect([...asked].sort(), 'the coach finds the level: the first asked, then the one that fits').toEqual(['m-scales-1', 'm-scales-2']);
    const done = closed();
    expect(done, 'a level closes by takes, by the shared pass rule').toBeTruthy();
    expect(e.levelProgress(done!, items, 'fifths-up').passed).toBeGreaterThanOrEqual(3);
  });

  it('what a row and content cannot do yet (each a blocker of "a course by content only")', async () => {
    const e = await engine();
    const blockers: string[] = [];
    const block = (name: string, still: boolean) => still && blockers.push(name);
    const { openKeyRungs } = await import('../src/engine/drills/keyIndex');
    const { areasOf } = await import('../src/engine/areaMap');
    const { contentTier } = await import('../src/engine/contentTier');
    const { decideInput } = await import('../src/speech/inputSource');
    block('key ladder: rungs are code (topLadder.ts LADDERS), a course has none until one is written there', openKeyRungs(e.families(MEL), 0, 'major', 3, { instrument: MEL }).built.length === 0);
    block('course areas: AREA_MAP / FAMILIES are tables by course (areaMap.ts), so no area, no area level, no course level', areasOf(COURSE).length === 0);
    block('content level of a step: contentTier.ts knows no new family, its second level reads Level 0 like its first', contentTier('m-scales-1') === 0 && contentTier('m-scales-2') === 0);
    block('course card: the name, colour and picture of a course are a table (courses.ts COURSE_DISPLAY)', !(e.courses.COURSES.find((c) => c.id === COURSE) as { name?: unknown } | undefined)?.name);
    const kind = e.itemInputOf(e.levelDrills(e.families(MEL)[0].levels[0], 'fifths-up')[0]);
    block('input: the kind of an instrument fixes how it is heard (a keyboard waits for MIDI), a melodica cannot say "microphone only"', decideInput({ devices: ['some keyboard'], chosen: null, pref: 'auto', expected: [], supported: true, sessionMic: false, guitarPref: 'auto' } as never, kind).src === 'midi');
    expect(blockers.map((b) => b.split(':')[0])).toEqual(['key ladder', 'course areas', 'content level of a step', 'course card', 'input']);
  });
});
