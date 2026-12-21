// Owner rule 2026-12-18 (corrected): "Show left-hand notes" is the LEFT hand's switch — the right hand is always on the
// staff. A free-role take with the left-hand notes shown at any moment (count-in included) counts for Harmony (the
// Harmony item of that voicing, in that key, at that tempo, through the writers a Harmony take uses) and for nothing of
// the from-symbols item; hidden, it counts for the item as before.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { generate } from '../src/engine/drills/generate';
import { DEFAULT_DRILL_SETTINGS, type Drill, type DrillSpec, type TakeMetrics } from '../src/engine/drills/types';
import { isFreeRole, isFromSymbols, stepOfDrill } from '../src/engine/drills/symbolsView';
import { harmonyItemOf, hasLeftHand, notesLine, notesToHarmony, rightHandNotes, stampNotes } from '../src/engine/drills/notesShown';
import { isoLatin } from '../src/engine/drills/isoLatin';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { drillEvents } from '../src/engine/drills/events';
import { itemTargetBpm } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { ChartPrefsProvider } from '../src/ui/ChartPrefs';
import { DrillScore } from '../src/ui/Drills';
import { STEP_SUB } from '../src/engine/subAreas';
import type { Settings } from '../src/storage/progress';

const spec = (family: string, kind: string, option = 0, hands = 'L', key = 0): DrillSpec => ({ family, kind, key, hands, option } as unknown as DrillSpec);
const free = (key = 0): Drill => generate(spec('k-comp', 'cp-free', 0, 'L', key));
const clean = (bpm: number): TakeMetrics => ({ verdict: 'clean', accuracy: 1, bpm } as unknown as TakeMetrics);
const ORDER = DEFAULT_DRILL_SETTINGS.keyOrder;

describe('the take with the left-hand notes shown', () => {
  it('a free-role take with the notes seen at any moment goes to Harmony; unseen it counts as today', () => {
    const d = free();
    expect(isFromSymbols(d) && isFreeRole(d) && hasLeftHand(d)).toBe(true);
    expect(notesToHarmony(d, 'staff')).toBe(true);
    expect(notesToHarmony(d, 'symbol')).toBe(false);
  });
  it('a written role keeps its notes (the step itself): never sent to Harmony', () => {
    const written = { ...free(), goal: { ...free().goal, freeComp: undefined } };
    expect(notesToHarmony(written, 'staff')).toBe(false);
  });
  it('a step with no left hand has no switch and nothing to count for Harmony', () => {
    const rh = { ...free(), notes: free().notes.map((n) => ({ ...n, hand: 'R' as const })) };
    expect(hasLeftHand(rh)).toBe(false);
    expect(notesToHarmony(rh, 'staff')).toBe(false);
  });
  it('the right hand stays when the left-hand notes are hidden', () => {
    const d = free();
    const two = { ...d, notes: [...d.notes, { ...d.notes[0], hand: 'R' as const, pitch: 72 }] };
    expect(rightHandNotes(two).every((n) => n.hand === 'R')).toBe(true);
    expect(rightHandNotes(two).length).toBe(1);
  });
});

describe('the Harmony item it counts for', () => {
  it('the voicing engine\'s type picks the Harmony step; the item is that step in the same key', () => {
    for (const key of [0, 2, 7]) {
      const d = free(key);
      const hi = harmonyItemOf(d, ORDER);
      expect(hi?.step).toBe('voicings-18');
      expect(hi?.drill.spec.family).toBe('voicings');
      expect(hi?.drill.spec.key).toBe(key);
      expect(hi?.drill.itemId).not.toBe(d.itemId);
    }
  });
  it('the take is a Harmony take at its tempo; the from-symbols item is not touched', () => {
    const d = free();
    const hi = harmonyItemOf(d, ORDER)!;
    const items: Record<string, ReturnType<typeof newItem>> = {};
    const own = newItem(d);
    items[d.itemId] = own;
    const st0 = newItem(hi.drill);
    const m = stampNotes(clean(80));
    expect(m.notesShown).toBe(true);
    const lad = applyDrillTake(items, st0, m, 80, '2026-12-18T10:00:00.000Z', DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(hi.drill), channel: 'page-known' });
    expect(lad.state.itemId).toBe(hi.drill.itemId);
    expect(lad.state.takes).toBe(1);
    expect(lad.state.cleanBpm).toBeGreaterThan(0);
    const ev = drillEvents(hi.drill, m, '2026-12-18T10:00:00.000Z', 's', 0);
    expect(ev.length).toBe(1);
    expect(items[d.itemId]).toBe(own);
    expect(own.takes).toBe(0);
  });
});

describe('the result line', () => {
  it('one line in he and en: counted for Harmony, with the step name, and how to count it for Comping', () => {
    const d = free();
    const hi = harmonyItemOf(d, ORDER)!;
    const l = notesLine(d, hi);
    const own = STEP_SUB[stepOfDrill(d)!] === 'comping' ? 'Comping' : 'Solo piano';
    expect(l.en).toBe(`Left hand with notes: counted for Harmony (${hi.title.en}). Hide the notes to count it for ${own}.`);
    expect(l.he).toContain('נחשב להרמוניה');
    expect(l.he).toContain(isoLatin(hi.title.he));
    // every Latin run of the name is its own isolate (no isolate holds a list)
    expect(l.he).not.toMatch(/\u2068[^\u2069]*[A-Za-z][^\u2069]*[ /][A-Za-z][^\u2069]*\u2069/);
    expect(l.he).toContain(own === 'Comping' ? 'ליווי' : 'פסנתר סולו');
    expect(l.en.split('\n').length).toBe(1);
  });
  it('without a Harmony step it says practice only, never a bare not-yet', () => {
    expect(notesLine(free(), null).en).toContain('practice only');
  });
});

describe('the writers of a with-notes take (the screen\'s notesDone)', () => {
  const src = readFileSync('src/ui/Drills.tsx', 'utf8').replace(/\r/g, '');
  const body = src.slice(src.indexOf('const notesDone = '), src.indexOf('const done = (m00'));
  it('writes only the Harmony item, through the Harmony take\'s writers', () => {
    expect(body).toContain('applyDrillTake(');
    expect(body).toContain('drillEvents(hd');
    expect(body).toContain('onTake(st');
    expect(body).toContain('local.current[hd.itemId]');
  });
  it('never writes the from-symbols item or its analysis, traces, evidence, bests, tally or coach plan', () => {
    for (const w of ['local.current[drill.itemId]', 'recordTakeAnalysis', 'recordFingerEvidence', 'fgRecord', 'cSum', 'setBest', 'cBests', 'withStageTake', 'markSounded', 'onItem', 'round.onTake', 'coachNext(m, drillXp']) expect(body).not.toContain(w);
  });
  it('the take is decided in the one done path, before any other writer', () => {
    const d = src.slice(src.indexOf('const done = (m00'));
    const at = d.indexOf('if (toHarmony)');
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(d.indexOf('recordTakeAnalysis'));
    expect(at).toBeLessThan(d.indexOf('applyDrillTake('));
  });
});

describe('the switch on screen', () => {
  const lr = (): Drill => {
    const d = free();
    return { ...d, notes: [...d.notes, { ...d.notes[0], hand: 'R' as const, pitch: 76, beat: d.notes[0].beat }] };
  };
  const view = (d: Drill, lang: 'he' | 'en', on: boolean) => {
    const step = stepOfDrill(d)!;
    const settings = { showNotesBy: { [step]: on } } as unknown as Settings;
    return renderToStaticMarkup(h(ChartPrefsProvider, { settings, children: h(DrillScore, { drill: d, ds: DEFAULT_DRILL_SETTINGS as never, lang, beat: -1 }) }));
  };
  it('the label names the left hand, in both languages', () => {
    expect(view(free(), 'en', false)).toContain('Show left-hand notes');
    expect(view(free(), 'he', false)).toContain('הצג תווי יד שמאל');
  });
  it('the right hand is on the staff with the left-hand notes hidden, and gone from no screen', () => {
    // (the free role's model is a left-hand voicing: hidden, there is no staff; with a right hand it stays)
    // (staff part 4: the take's staff is the shared one, TakeStaff)
    expect(view(free(), 'en', false)).not.toContain('class="take-staff');
    expect(view(lr(), 'en', false)).toContain('class="take-staff');
    expect(view(lr(), 'en', true)).toContain('class="take-staff');
  });
  it('a step with no left hand has no switch and keeps its staff', () => {
    const d = free();
    const rh = { ...d, notes: d.notes.map((n) => ({ ...n, hand: 'R' as const })) };
    const html = view(rh, 'en', false);
    expect(html).not.toContain('data-show-notes');
    expect(html).toContain('class="take-staff');
  });
});
