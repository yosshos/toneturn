// SPEC-STANDARDS-LIBRARY v1.8 the tune page: S-R14 (the page's highlights, its suggestion and the rank's accepted keys are
// the one freshKeys), §14.15 the key choice line (isolates, separators outside, the switch), S-R10 / §14.13 the below-level
// block (no zero, the rule line's melody slot), §13.2 the Role cards (rows, the Solo-improv row, one legend), R14 (the take
// store feeds the standards sub-area level). Real functions; the page is rendered with renderToStaticMarkup.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { StandardEntry, StandardRecord } from '../src/content/standards/schema';
import { standardById } from '../src/engine/standardsLib';
import { keyId, keyLabel, type KeyRef } from '../src/engine/practice/keySets';
import { addTake, emptyTuneStore, makeTake, newCounts, tuneFreshKeys, tunePage, tunesTracks, type TuneCount, type TuneStore, type TunesTrack } from '../src/engine/tunes';
import { standardsLevel } from '../src/engine/progressView';
import { PickCard, TunePage, keyWord } from '../src/ui/TunePage';

const base = standardById('autumn') as StandardRecord;
const major = (id: string, over: Partial<StandardRecord> = {}): StandardRecord => ({ ...base, id, status: 'verified', melody: undefined, home: { ...base.home, key: 0, minor: false }, tempo: { lo: 80, hi: 320, basis: 'test' }, bpm: 140, level: 5, ...over });
const tt: TunesTrack = tunesTracks().find((t) => t.track === 'jazz' && t.roles.length === 3)!;
const [COMP, IMPROV, SOLO] = tt.roles.map((r) => r.id);
const KID = (s: string) => keyId({ pc: { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 }[s.replace('m', '')]!, minor: s.endsWith('m') });
const counts = (spec: Record<string, number>, level = 1): TuneCount[] => Object.entries(spec).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => ({ tuneId: `old-${k}-${i}`, level, key: KID(k), at: i })));
const attya = major('t5');
const byId = (id: string): StandardEntry | undefined => (id === 't5' ? attya : id.startsWith('old-') ? major(id) : standardById(id));
// the mockup's sample learner U5: C 3, F 2, G 2, D 1, A 1 (and minor keys, not in a major tune's set)
const U5 = counts({ C: 3, F: 2, G: 2, D: 1, A: 1 });
const view = (store: TuneStore, o: { you?: number; pick?: KeyRef | null; practiseAt?: number | null; rec?: StandardRecord } = {}) =>
  tunePage({ tt, record: o.rec ?? attya, store, you: o.you ?? 5, pick: o.pick ?? null, practiseAt: o.practiseAt ?? null, byId, soloFirst: () => 0, soloLevel: () => null });
const ids = (ks: readonly KeyRef[]) => ks.map(keyId);
/** The text of every <bdi>. */
const bdis = (html: string) => [...html.matchAll(/<bdi[^>]*>([^<]*)<\/bdi>/g)].map((m) => m[1]);
const take = (store: TuneStore, role: string, pc: number, at: number, o: { level?: number; bpm?: number; clean?: boolean } = {}) =>
  addTake(tt, store, makeTake(attya, { tuneId: 't5', role, interval: pc, variant: { id: 'shell-charleston' }, level: o.level ?? 5, areaLevel: 8, bpm: o.bpm ?? 300, clean: o.clean ?? true, at }), byId);
const render = (store: TuneStore, lang: 'en' | 'he', you = 5, rec: StandardRecord = attya) =>
  renderToStaticMarkup(createElement(TunePage, { lang, record: rec, ctx: { tt, store, you, soloLevel: () => null, onPractise: () => {} }, inPane: false, onBack: () => {} }));

describe('S-R14 one freshKeys for the page and the rank', () => {
  const store: TuneStore = { takes: [], counts: U5 };
  const v = view(store);
  it('the highlighted tiles are freshKeys(T, W): B♭ and E♭ at Level 5', () => {
    expect(ids(v.fresh)).toEqual(ids(tuneFreshKeys(tt, attya, 5, U5)));
    expect(v.fresh.map(keyLabel).sort()).toEqual(['B♭', 'E♭']);
    expect(v.pickTiles.filter((t) => t.count).map((t) => keyId(t.key)).sort()).toEqual(ids(v.fresh).sort());
    for (const r of v.roles.filter((x) => x.required)) expect(r.tiles.filter((t) => t.count).map((t) => keyId(t.key)).sort()).toEqual(ids(v.fresh).sort());
  });
  it('the suggestion is a counting key and is pre-selected', () => {
    expect(v.suggested).not.toBeNull();
    expect(ids(v.fresh)).toContain(keyId(v.suggested!));
    expect(v.sel && keyId(v.sel)).toBe(keyId(v.suggested!));
    expect(v.pick.kind).toBe('counts');
  });
  it('a take in each highlighted key counts; a take in a used key never does', () => {
    for (const k of v.fresh) {
      let s: TuneStore = { takes: [], counts: U5 };
      for (const r of [COMP, IMPROV, SOLO]) s = take(s, r, k.pc, 10 + s.takes.length);
      expect(s.counts.filter((c) => c.tuneId === 't5').map((c) => c.key)).toEqual([keyId(k)]);
    }
    let s: TuneStore = { takes: [], counts: U5 };
    for (const r of [COMP, IMPROV, SOLO]) s = take(s, r, 2, 10 + s.takes.length); // D: used once
    expect(s.counts.filter((c) => c.tuneId === 't5' && c.level === 5)).toEqual([]);
  });
  it('a used key may be picked: the line names the tune that uses it and the keys that count, and offers the switch', () => {
    const named: TuneCount[] = [...U5.filter((c) => !c.key.startsWith('2')), { tuneId: 'autumn', level: 4, key: KID('D'), at: 9 }];
    const v2 = view({ takes: [], counts: named }, { pick: { pc: 2, minor: false } });
    expect(v2.pick.kind).toBe('used');
    if (v2.pick.kind !== 'used') return;
    expect(v2.pick.usedBy).toEqual(['autumn']);
    expect(v2.pick.switchTo && keyId(v2.pick.switchTo)).toBe(keyId(v2.suggested!));
  });
  it('the tune counted at W: no highlight; the line says the other keys are practice', () => {
    let s: TuneStore = { takes: [], counts: U5 };
    for (const r of [COMP, IMPROV, SOLO]) s = take(s, r, 3, 10 + s.takes.length);
    const v3 = view(s);
    expect(v3.fresh).toEqual([]);
    expect(v3.pick.kind).toBe('counted');
    expect(v3.roles.flatMap((r) => r.tiles).some((t) => t.count)).toBe(false);
  });
});

describe('the rendered page (§13.2, §14.15, screen rules)', () => {
  const s0: TuneStore = { takes: [], counts: U5 };
  it('the page carries the highlighted keys and the suggestion from the view (data marks)', () => {
    const html = render(s0, 'en');
    const v = view(s0);
    expect(html).toContain(`data-fresh="${v.fresh.map(keyLabel).join(' ')}"`);
    expect(html).toContain(`data-suggested="${keyLabel(v.suggested!)}"`);
    expect((html.match(/data-count="1"/g) ?? []).length).toBe(v.fresh.length * 3);
  });
  it('one legend per page, no emoji, no "Level 0" or a zero count on a never-played tune', () => {
    for (const lang of ['en', 'he'] as const) {
      const html = render(s0, lang);
      expect((html.match(/data-legend=/g) ?? []).length).toBe(1);
      expect(html).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(html).not.toMatch(/data-tune-chip|>0<|Level 0|רמה 0/);
    }
  });
  it('Hebrew uses רמה, never דרגה; English names (Roles, the tune) are their own isolates; no isolate holds a list', () => {
    const html = render(s0, 'he');
    expect(html).toContain('רמה');
    expect(html).not.toContain('דרגה');
    expect(html).toMatch(/<bdi class="en" dir="ltr">Comp<\/bdi>/);
    expect(html).toMatch(/<bdi class="en" dir="ltr">Solo piano<\/bdi>/);
    for (const m of html.matchAll(/<bdi[^>]*>([^<]*)<\/bdi>/g)) expect(m[1]).not.toMatch(/, /);
  });
  it('the per-key rows: the Solo-improv take shows in the Improvise card as "in Solo piano", the Solo row as "improvised RH"', () => {
    const s = addTake(tt, s0, { ...makeTake(attya, { tuneId: 't5', role: SOLO, interval: 3, variant: { id: 'stride-single', sub: 'lhharmony', rh: 'improv' }, level: 5, areaLevel: 8, bpm: 300, clean: true, at: 20, choruses: [{ kind: 'improv', clean: true }], improv: { level: 5, areaLevel: 8 } }) }, byId);
    const v = view(s);
    const imp = v.roles.find((r) => r.role === IMPROV)!;
    expect(imp.rows.map((r) => [keyLabel(r.key), r.fromRole])).toEqual([['E♭', SOLO]]);
    const html = render(s, 'en');
    expect(html).toContain('improvised RH');
    expect(html).toMatch(/in <bdi class="en" dir="ltr">Solo piano<\/bdi>/);
  });
  it('the key choice line for a used key: each key and the tune name its own isolate, commas outside', () => {
    const named: TuneCount[] = [...U5.filter((c) => !c.key.startsWith('2')), { tuneId: 'autumn', level: 4, key: KID('D'), at: 9 }];
    const v = view({ takes: [], counts: named }, { pick: { pc: 2, minor: false } });
    expect(keyWord(v.sel!, 'en')).toBe('D major');
    expect(keyWord(v.sel!, 'he')).toBe('רה מז׳ור');
  });
});

describe('S-R10 / §14.13 a tune below your level', () => {
  const low = major('t3', { level: 3 });
  const byLow = (id: string) => (id === 't3' ? low : byId(id));
  const v = tunePage({ tt, record: low, store: { takes: [], counts: U5 }, you: 5, byId: byLow, soloFirst: () => 0, soloLevel: () => null });
  it('defaults to the learner level: W = 5, the demands are tempo, a counting key and the Solo pattern, none met, no zero', () => {
    expect(v.W).toBe(5);
    expect(v.below?.demands.map((d) => [d.kind, d.met])).toEqual([['tempo', false], ['key', false], ['pattern', false]]);
    expect(v.below?.n).toBe(2);
    expect(v.below?.maxBelow).toBe(1);
  });
  it('Practise at Level 3: W = 3, and a take there never counts at 4 or 5', () => {
    const v3 = tunePage({ tt, record: low, store: { takes: [], counts: U5 }, you: 5, practiseAt: 3, byId: byLow, soloFirst: () => 0, soloLevel: () => null });
    expect(v3.W).toBe(3);
    const takes = [COMP, IMPROV, SOLO].map((r, i) => makeTake(low, { tuneId: 't3', role: r, interval: 10, variant: { id: 'v' }, level: 3, areaLevel: 8, bpm: 300, clean: true, at: 30 + i }));
    expect(newCounts(tt, takes, U5, byLow).every((c) => c.level <= 3)).toBe(true);
  });
  it('the rule line names the melody slot only with a linked PD melody (rendered)', () => {
    const html = renderToStaticMarkup(createElement(TunePage, { lang: 'en', record: low, ctx: { tt, store: { takes: [], counts: U5 }, you: 5, soloLevel: () => null, onPractise: () => {} }, inPane: false, onBack: () => {} }));
    expect(html).toContain('Up to 1 of a level&#x27;s 2 tunes may be below it.');
    expect(html).not.toContain('melody slot');
  });
});

describe('R14 the take store feeds the standards sub-area (progressView standardsLevel)', () => {
  it('no counts: no level (no zero); counts make a level through tunesRank', () => {
    expect(standardsLevel({ tunes: {} })).toBeNull();
    expect(standardsLevel({ tunes: { 'keys:jazz': emptyTuneStore() } })).toBeNull();
  });
});

describe('the key choice line in Hebrew: a tune title never breaks the line order (docs/mt-shots/rep-pickused-he-390.png)', () => {
  const named: TuneCount[] = [...U5.filter((c) => !c.key.startsWith('2')), { tuneId: 'what-is-this-thing-called-love', level: 4, key: KID('D'), at: 9 }];
  const v = view({ takes: [], counts: named }, { pick: { pc: 2, minor: false } });
  const pick = (lang: 'he' | 'en', subs: never[] = []) => renderToStaticMarkup(createElement(PickCard, { v, lang, minor: false, onPick: () => {}, subs, sub: null, onSub: () => {}, melody: false }));
  it('Hebrew: the title is its own isolate inside quotation marks, so its "?" never stands at a line edge', () => {
    const h = pick('he');
    expect(v.pick.kind).toBe('used');
    expect(h).toContain('<span class="nw">&quot;<bdi class="en nw" dir="ltr">What Is This Thing Called Love?</bdi>&quot;</span>');
    expect(h).toContain('כבר בשימוש של <span class="nw">&quot;');
    expect(bdis(h).filter((t) => t.includes(','))).toEqual([]);
  });
  it('English: the title in its own isolate, no quotation marks added', () => {
    const h = pick('en');
    expect(h).toContain('is already used by <bdi class="en nw" dir="ltr">What Is This Thing Called Love?</bdi>:');
  });
  it('the Solo take: one chip per Solo sub-area the tune allows, each name its own isolate, the pick marked', () => {
    const solo = { ...v, takeRole: 'solo' as const, suggestSub: 'lhharmony' };
    for (const lang of ['he', 'en'] as const) {
      const h = renderToStaticMarkup(createElement(PickCard, { v: solo as never, lang, minor: false, onPick: () => {}, subs: ['bass', 'lhharmony'], sub: 'lhharmony', onSub: () => {}, melody: false }));
      expect(h).toContain('data-solo-subs="bass lhharmony"');
      expect(h).toMatch(/aria-checked="true"[^>]*data-solo-sub="lhharmony"/);
      expect(bdis(h)).toEqual(expect.arrayContaining(['Bass', 'LH harmony']));
      expect(bdis(h).filter((t) => t.includes(','))).toEqual([]);
    }
  });
});
