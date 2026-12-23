// A real-time played run of 0.264 (2026-12-23, MIDI through the whole app) and what it found beside the voice (spokenTake.test.ts), the
// block's end (workoutBlockClock.test.ts) and the key index (itemRoutesShared.test.ts). Each test names the fault as it was seen.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { askedBpm, takePlay } from '../src/engine/drills/stages';
import { alongOf } from '../src/engine/drills/otherHand';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { analyzeTake, noteName } from '../src/engine/drills/analyze';
import { classifyNotes, restsAllowed } from '../src/engine/improv/stageMeasure';
import { passLines } from '../src/engine/improv/stageTask';
import { stageSay } from '../src/engine/improv/stageSay';
import { frameHeadline, type FrameToday } from '../src/engine/sessionFrame/model';
import { workoutFrame } from '../src/engine/sessionFrame/summary';
import { SOLO_WAYS } from '../src/engine/tuneRoleTakes';
import { stageSpecOf } from '../src/engine/improv/stageGen';
import { measureLine } from '../src/engine/piece/feedback';

const spec = (s: Partial<DrillSpec>): DrillSpec => ({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: 0, key: 0, tempo: 80, ...s }) as DrillSpec;
const DRILLS: Record<string, Drill> = {
  'scales:scale:7:R:o1': generate({ family: 'scales', kind: 'scale', key: 7, hands: 'R', octaves: 1 } as DrillSpec),
  'scales:scale:2:R:o1': generate({ family: 'scales', kind: 'scale', key: 2, hands: 'R', octaves: 1 } as DrillSpec),
  'scales:scale:10:R:o1': generate({ family: 'scales', kind: 'scale', key: 10, hands: 'R', octaves: 1 } as DrillSpec),
  'k-keylick:kl-1-1-up:0:R:m:op7': generate({ family: 'k-keylick', kind: 'kl-1-1-up', key: 0, hands: 'R', minor: true, option: 7 } as DrillSpec),
};
const drillFromItemId = (id: string): Drill | undefined => DRILLS[id];
const asPlayed = (d: Drill, bpm: number, shift = 0): PlayedNote[] => d.notes.map((n) => ({ pitch: n.pitch, on: ((n.beat * 60000) / bpm) + shift, off: ((n.beat + n.dur * 0.9) * 60000) / bpm, vel: 80 }));

describe('5. a line names the tempo the screen asks', () => {
  it('the ids of the drills below are those of the run', () => {
    for (const [id, d] of Object.entries(DRILLS)) expect(d.itemId).toBe(id);
  });
  it('"Now at tempo: ♩43", then the take asked at ♩54: one number, in the note value played', () => {
    for (const id of ['scales:scale:7:R:o1', 'scales:scale:2:R:o1']) {
      const d = drillFromItemId(id)!;
      for (const b of [43, 54, 60, 88]) expect(askedBpm(d, b), `${id} ${b}`).toBe(takePlay(d, b)?.bpm ?? b);
    }
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    // every line of a list run that names the next tempo of this item goes through it, never the item's stored goal
    expect(src).not.toMatch(/(?:nowAtTempo|readyForTempo)\([^)]*goalBpm/);
    expect(src.match(/RUN_LINES\.(?:nowAtTempo|readyForTempo|faster)\((?!askedBpm\()/g)).toBeNull();
    expect(src).toMatch(/const askAt = \(d: Drill, at: number \| null, play\?/);
  });
});

describe('6. one spelling on both staves and in the words', () => {
  const lick = () => drillFromItemId('k-keylick:kl-1-1-up:0:R:m:op7')!;
  it('the approach lick in C minor: the grey left hand is written as the right one (F♯, never G♭)', () => {
    const d = lick();
    const along = alongOf(d);
    expect(along.length).toBe(d.notes.length);
    const spellOf = (p: number) => d.notes.find((n) => (n.pitch - p) % 12 === 0)?.spell;
    expect(d.notes.some((n) => n.spell === 'F♯')).toBe(true);
    for (const a of along) expect(a.spell, String(a.pitch)).toBe(spellOf(a.pitch));
    const { piece, greyHand } = drillPiece(d);
    const grey = piece.notes.filter((n) => n.hand === greyHand);
    expect(grey.map((n) => n.spell)).toEqual(piece.notes.filter((n) => n.hand !== greyHand).map((n) => n.spell));
  });
  it('the line after a miss says the staff’s name: "… instead of F♯"', () => {
    const d = lick();
    expect(noteName(d, d.notes.find((n) => n.spell === 'F♯')!.pitch)).toBe('F♯');
    const bpm = 66;
    const played = asPlayed(d, bpm);
    const i = d.notes.findIndex((n) => n.spell === 'F♯');
    played[i] = { ...played[i], pitch: played[i].pitch + 1 };
    const m = analyzeTake(d, bpm, played);
    const said = JSON.stringify([m.errors?.say, m.mistake]);
    expect(said).toMatch(/F♯/);
    expect(said).not.toMatch(/G♭/);
  });
  it('a drill with no written spelling is named by its key, as before', () => {
    const d = drillFromItemId('scales:scale:10:R:o1')!;
    expect(noteName({ keySig: d.keySig }, 70)).toBe('B♭');
  });
});

describe('7. a written left hand is by the rules when it is played as written', () => {
  it('Impressions: the written E♭ (an approach to D) is never red, whatever came how early after it', () => {
    const d = generate(spec({ key: 2, hands: 'RL', option: 1 }));
    const g = d.goal.stage!;
    const pcs = g.scales[0].pcs;
    const root = g.scales[0].root;
    const outside = [1, 3, 4, 6, 8, 11].map((x) => (root + x) % 12).find((p) => !pcs.includes(p))!;
    const e = { beat: 27, pitch: 36 + outside };
    // the next note comes a beat and a little later: the approach was not read as resolved
    const line = [{ beat: 27, dur: 0.9, midi: e.pitch, hand: 'L' as const }, { beat: 28.08, dur: 0.9, midi: e.pitch - 1, hand: 'L' as const }];
    expect(classifyNotes(g, line)[0].rule).toBe('out');
    expect(classifyNotes(g, line, [e])[0].rule).toBe('in');
    // (another pitch there is still read against the rules)
    expect(classifyNotes(g, line, [{ beat: 27, pitch: e.pitch + 2 }])[0].rule).toBe('out');
  });
  it('a tune’s written left hand (Impressions, and a blues), played as written, has no note "not by the rules"', () => {
    let seen = 0;
    for (const [std, minor, key] of [['impressions', true, 2], ['c-jam-blues', false, 0]] as const)
      for (const w of [...SOLO_WAYS.bass, ...SOLO_WAYS.lhharmony]) for (let si = 0; si < 9; si++) {
        let d: Drill;
        try {
          d = generate({ ...stageSpecOf(si, minor), key, ...(minor ? { minor: true } : {}), tune: { std, lh: `${w.voicing}~${w.rhythm}` } } as DrillSpec);
        } catch {
          continue;
        }
        if (!d.notes.some((n) => n.hand === 'L')) continue;
        seen++;
        const m = analyzeTake(d, 80, asPlayed(d, 80));
        expect((m.captured ?? []).filter((n) => n.hand === 'L' && n.rule === 'out'), `${std} ${w.voicing}~${w.rhythm} ${si}`).toEqual([]);
      }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('8. two voices on one staff: the upper one’s finger numbers stand over it', () => {
  it('voice 1 of two is labelled above, voice 2 below; a hand with one voice keeps its numbers below', () => {
    const src = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    expect(src).toMatch(/const over = stem === 1;/);
    expect(src).toMatch(/over \? VF\.Annotation\.VerticalJustify\.TOP : VF\.Annotation\.VerticalJustify\.BOTTOM/);
    expect(src).toMatch(/\[make\(b\.hands\[h\], clef, h, 1\), make\(v2, clef, h, -1\)\] : \[make\(b\.hands\[h\], clef, h\)\]/);
  });
});

describe('9. between two takes of a coach run an improvisation keeps its screen', () => {
  it('the coach’s result holds the sheet and the keyboard, as the list run does', () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(src).toMatch(/held=\{!showing && !cPaused && !!cLine && !cLine\.end\}/);
    expect(src).toMatch(/useTakeFrame\(wideRun && flowOn && \(!cTake\?\.drill\.goal\.stage \|\| !!cLine\)\)/);
    expect(src).toMatch(/if \(stageTake && held && transcriptTake\(drill\)\)/);
  });
});

describe('10. the rest-bar card and the words of the notes rule agree', () => {
  const rests = () => Array.from({ length: 24 }, (_, option) => { try { return generate(spec({ option, key: 0 })); } catch { return null; } }).filter((d): d is Drill => !!d?.goal.stage?.restBars);
  it('the pass line and the miss name how many bars may rest: the measure’s own number', () => {
    const ds = rests();
    expect(ds.length).toBeGreaterThan(0);
    for (const d of ds) {
      const g = d.goal.stage!;
      const r = restsAllowed(g, d.meter || 4);
      const bars = g.windows.reduce((s, [a, z]) => s + Math.round((z - a) / (d.meter || 4)), 0);
      expect(r).toBe(Math.floor(bars / 4));
      const thin = passLines(d).find((x) => x.id === 'thin');
      if (thin && r) {
        expect(thin.en).toMatch(r === 1 ? /except one rest bar/ : new RegExp(`except ${r} rest bars at most`));
        expect(thin.he).toMatch(/מנוחה/);
      }
      if (!r) continue;
      const say = stageSay(d, { bpm: 80, played: [], playRestMiss: false, stage: { notes: 12, thinAt: [6, 8], thinBars: 2 }, checks: [], worst: { id: 'thin', en: '', he: '' } } as unknown as Parameters<typeof stageSay>[1]);
      expect(say?.line.en, d.itemId).toMatch(/^Too few notes in bars 6 and 8\. (?:One bar|At most \d+ bars) may rest, the others need/);
      expect(say?.line.en).not.toMatch(/in every bar/);
      expect(say?.line.he).toMatch(/לנוח/);
    }
  });
});

describe('11. words', () => {
  it('"1 of 13 notes wrong"', () => {
    const l = (wrong: number, total: number, lang: 'en' | 'he') => measureLine({ wrong, clean: true, issue: null, same: false, back: null, measure: { total, acc: 0.93, bar: 0.95 } }, lang);
    expect(l(1, 13, 'en')).toMatch(/^1 of 13 notes wrong/);
    expect(l(1, 13, 'he')).toMatch(/^1 מתוך 13 צלילים שגוי,/);
    expect(l(2, 13, 'he')).toMatch(/^2 מתוך 13 צלילים שגויים,/);
  });
  it('a first session that climbed says how far: "up to ♩98", never the tempo it started at', () => {
    const t = { newUnits: 2, reached: 0, effort: { takes: 26 }, first: { bpm: 98, upTo: true } } as unknown as FrameToday;
    expect(frameHeadline(t, 'en', { noun: 'items' })).toEqual(['First 2 items clean', 'up to ♩98']);
    expect(frameHeadline(t, 'he', { noun: 'items' })[1]).toBe('עד ♩98');
    expect(frameHeadline({ ...t, first: { bpm: 52 } } as FrameToday, 'en')[1]).toBe('at ♩52');
  });
  it('the workout’s closing screen names every part it had', () => {
    const parts = ['Repertoire', 'By ear', 'Technique', 'Improvise'].map((x) => ({ en: x, he: x }));
    const f = workoutFrame({ minutes: 14, parts, ring: { nowMin: 14, goalMin: 100, upMin: null, days: 1 } });
    expect(frameHeadline(f.today!, 'en')).toEqual(['Practice done', 'Repertoire', 'By ear', 'Technique', 'Improvise']);
  });
});

describe('4. a free take says how it starts', () => {
  it('at a first meeting a note starts nothing, and no line says it does (owner 2026-12-22)', () => {
    const src = readFileSync('src/ui/RubatoTake.tsx', 'utf8');
    expect(src).toMatch(/bare=\{look\.firstMeet && !\(autoLeft > 0\)\} noNote=\{look\.firstMeet\}/);
    expect(src).toMatch(/look\.firstMeet && !look\.on && !look\.pending[^\n]*<StartWay first/);
    expect(src).toMatch(/useAnyNote\([^)]*!look\.on && !look\.pending && !look\.firstMeet/);
  });
});

describe('1. the last take of a block in a coach run is seen and heard before the hand-over', () => {
  it('the coach’s end comes after the result was read', () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(src).toMatch(/setCLine\(\{ line: nx\.line, end: false,[^\n]*\(nx\.end \? \{ last: true \} : \{\}\)/);
    expect(src).toMatch(/if \(nx\.end\) \{\s+cTimer\.current = window\.setTimeout\(endAfterLast,/);
    expect(src).toMatch(/ask: cLine\.last \? \(autoEnd \? ON_WITH_WORKOUT : SESSION_SUM\)/);
  });
});
