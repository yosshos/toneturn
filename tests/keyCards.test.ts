// B8 By key (SPEC-PRACTICE-BY-SUBAREA §3.8, §4.4–§4.6; owner Q10; mockups p4 / p5 / d3): the key grid's ONE mark per key
// by shape (filled dot, ring, half dot, small check, nothing) straight from keyState, the one level line, the entry's
// status line from the key's real state, the plan the coach starts, the key round's chips, and the exit's lines.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { contentAt, keyState, requiredKeys, type KeyEvidence, type KeyLearner } from '../src/engine/practice/keyState';
import { GRID_ORDER, keyEntryStatus, keyGridTiles, levelLineCounts, MARK_OF, nextLevelCredit, roundChips, roundFilled } from '../src/engine/practice/keyGridView';
import { EntryStatusLine, KeyLegend, KeyRoundBlock, KeyTiles, LeftBox, LevelLine } from '../src/ui/ByKey';
import { alreadyDoneNext, keysLeft } from '../src/engine/practice/keyState';
import { families } from '../src/engine/drills/plan';
import { keySessionLadder } from '../src/engine/drills/stages';
import { ksPlan, ksStart } from '../src/engine/drills/keyCoach';
import type { AxisPass } from '../src/engine/axisRank';
import type { PianoSubId } from '../src/engine/subAreas';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 13, 10);
const T0 = NOW - 30 * DAY;
const F_SHARP = 6, A_FLAT = 8, E_FLAT = 3, B_FLAT = 10, E = 4;

/** One record per required key of the sub-area at the level, but the keys `skip` names. */
function cover(sub: PianoSubId, level: number, at: number, skip: number[] = []): AxisPass[] {
  return requiredKeys(sub, level)
    .filter((k) => !k.minor && !skip.includes(k.pc))
    .flatMap((k, i) => {
      const s = contentAt(sub, level).find((x) => x.forms.includes('major') && x.keys.includes(k.pc));
      return s ? [{ exerciseId: s.ex ?? s.id, tier: level, key: k.pc, at: at + i * 60_000 }] : [];
    });
}
/** A record of a level-L step of the sub-area in key pc (major). */
function one(sub: PianoSubId, level: number, pc: number, at: number): AxisPass {
  const s = contentAt(sub, level).find((x) => x.forms.includes('major') && x.keys.includes(pc))!;
  return { exerciseId: s.ex ?? s.id, tier: level, key: pc, at };
}

/** Level 4 scales: every required major key passed but F♯ and A♭; E♭'s last cold take slipped (fading); E (not required
 *  at Level 4) passed with a Level 5 scale; D♭ untouched. Arpeggios: B♭ not passed. */
function learner(): KeyLearner {
  const passes = [...cover('scales', 4, T0, [F_SHARP, A_FLAT]), one('scales', 5, E, T0 + 2 * DAY), ...cover('arpeggios', 4, T0, [B_FLAT, A_FLAT])];
  const fade = one('scales', 4, E_FLAT, T0);
  const evidence: KeyEvidence[] = [{ exerciseId: fade.exerciseId, tier: 4, key: E_FLAT, passAts: [T0], cold: [{ at: NOW - 3 * 3600_000, clean: false }] }];
  return { passes, evidence, now: NOW };
}

describe('the key grid (p5): one mark per key, by shape, from keyState', () => {
  const l = learner();
  const tiles = keyGridTiles('scales', l, 4, false);

  it('12 tiles in the mockup order, each state = keyState', () => {
    expect(tiles.map((t) => t.key.pc)).toEqual(GRID_ORDER);
    for (const t of tiles) expect(t.state).toBe(keyState('scales', t.key, l, 4));
  });

  it('the fixture shows all five kinds', () => {
    const st = (pc: number) => tiles.find((t) => t.key.pc === pc)!.state;
    expect(st(0)).toBe('req-passed');
    expect(st(F_SHARP)).toBe('req-not-yet');
    expect(st(A_FLAT)).toBe('req-not-yet');
    expect(st(E_FLAT)).toBe('req-fading');
    expect(st(E)).toBe('opt-passed');
    expect(st(1)).toBe('opt-not-yet');
  });

  it('renders exactly one mark per tile, its shape the state\'s, optional tiles dashed; nothing of the old cards', () => {
    const html = renderToStaticMarkup(createElement(KeyTiles, { tiles, minor: false, lang: 'en', onKey: () => {} }));
    const tileHtml = [...html.matchAll(/<button[^>]*>.*?<\/button>/g)].map((m) => m[0]);
    expect(tileHtml).toHaveLength(12);
    for (const t of tiles) {
      const h = tileHtml.find((x) => x.includes(`data-key-card="${t.key.pc}"`))!;
      const marks = [...h.matchAll(/class="bk-mk (dot|ring|half|check|none)/g)].map((m) => m[1]);
      expect(marks, `key ${t.key.pc}`).toEqual([MARK_OF[t.state]]);
      expect(h.includes('bk-tile opt'), `key ${t.key.pc}`).toBe(t.state.startsWith('opt-'));
      expect(h).toContain(`data-key-state="${t.state}"`);
    }
    // no card colours, no per-row dots, no badges or counters, no minutes or tempo on a tile
    expect(html).not.toMatch(/st-(none|progress|passed)|kc-dots|kd-|kc-today|kc-best|♩|\bmin\b/);
  });

  it('the legend names the five marks, Level words through LevelName; Hebrew uses רמה, never דרגה', () => {
    const en = renderToStaticMarkup(createElement(KeyLegend, { level: 4, lang: 'en' }));
    expect((en.match(/data-bk-legend-row=/g) ?? []).length).toBe(5);
    for (const k of ['dot', 'ring', 'half', 'check', 'none']) expect(en).toContain(`data-bk-legend-row="${k}"`);
    expect(en).toMatch(/Required, passed<\/b> · counts for your <span[^>]*data-level="4"[^>]*>Level 4<\/span> round/);
    expect(en).toMatch(/Extra key, passed<\/b> · already done for <span[^>]*data-level="5"/);
    const he = renderToStaticMarkup(createElement(KeyLegend, { level: 4, lang: 'he' }));
    expect(he).toContain('רמה 4');
    expect(he).not.toContain('דרגה');
  });
});

describe('the level line (p5)', () => {
  it('counts the required keys, the passed ones (fading included) and the fading ones', () => {
    const l = learner();
    const tiles = keyGridTiles('scales', l, 4, false);
    const req = requiredKeys('scales', 4).filter((k) => !k.minor).length;
    const c = levelLineCounts(tiles);
    expect(c).toEqual({ required: req, passed: req - 2, fading: 1 });
    const html = renderToStaticMarkup(createElement(LevelLine, { tiles, level: 4, minor: false, lang: 'en' }));
    expect(html).toContain(`data-bk-line="${req - 2}/${req}/1"`);
    expect(html.replace(/<[^>]+>/g, '')).toBe(`Level 4 keys: ${req - 2} of ${req} major passed · 1 fading`);
    const he = renderToStaticMarkup(createElement(LevelLine, { tiles, level: 4, minor: false, lang: 'he' })).replace(/<[^>]+>/g, '');
    expect(he).toBe(`סולמות רמה 4: ${req - 2} מתוך ${req} במז׳ור עברו · אחד דוהה`);
  });
});

describe('the entry status line (p4) from the key\'s real state', () => {
  const l = learner();
  const subs = [
    { sub: 'scales' as const, level: 4 },
    { sub: 'arpeggios' as const, level: 4 },
  ];
  const text = (pc: number, lang: 'en' | 'he' = 'en') => renderToStaticMarkup(createElement(EntryStatusLine, { st: keyEntryStatus({ pc, minor: false }, subs, l)!, lang })).replace(/<[^>]+>/g, '');

  it('B♭ major: scales passed, arpeggios not yet', () => {
    const st = keyEntryStatus({ pc: B_FLAT, minor: false }, subs, l)!;
    expect(st).toMatchObject({ required: true, level: 4, passed: ['scales'], notYet: ['arpeggios'] });
    expect(st.passed.map((s) => keyState(s, { pc: B_FLAT, minor: false }, l, 4))).toEqual(['req-passed']);
    expect(text(B_FLAT)).toBe('B♭ major is required for Level 4 · scales passed, arpeggios not yet');
    expect(text(B_FLAT, 'he')).toBe('B♭ מז׳ור הוא חובה לרמה 4 · Scales עבר, Arpeggios עוד לא');
  });
  it('A♭ major: neither passed; E♭: scales fading; E: an extra key already done for Level 5; D♭: not needed', () => {
    expect(text(A_FLAT)).toBe('A♭ major is required for Level 4 · scales and arpeggios not yet');
    expect(text(A_FLAT, 'he')).toBe('A♭ מז׳ור הוא חובה לרמה 4 · Scales ו־Arpeggios עוד לא');
    expect(text(E_FLAT)).toBe('E♭ major is required for Level 4 · arpeggios passed, scales fading');
    expect(text(E)).toBe('E major is an extra key for Level 4 · already done for Level 5');
    expect(text(1)).toBe('D♭ major is an extra key for Level 4 · not needed now, open any time');
  });
});

describe('the plan and the key round (p4) are the coach\'s own', () => {
  const fam = keySessionLadder(families('piano'), A_FLAT, 'major', 3, {}, { instrument: 'piano', now: NOW })!;
  const c = ksStart(fam, {}, NOW, { minutes: 26, skilled: true });
  const plan = ksPlan(fam, c, {});

  it('rows in the coach\'s order: the set (from its spiral), then the closing; minutes add up to the session', () => {
    expect(plan.length).toBeGreaterThan(2);
    expect(plan.reduce((s, r) => s + r.minutes, 0)).toBe(26);
    expect(plan.at(-1)!.kind).toBe('closing');
    const setV = c.ks!.spiral!.set.map(Number);
    expect(plan.filter((r) => r.kind === 'set' || r.kind === 'short').map((r) => r.v)).toEqual(setV);
    // a learner with no takes: every row but the closing is new
    expect(plan.filter((r) => r.kind !== 'closing').every((r) => r.isNew)).toBe(true);
    // (the numbered p4 list is gone: the session frame's lead names the plan, SPEC-SESSION-FRAME chunk 3)
  });

  it('the round: every open sub-area a chip, today = the plan\'s owed sub-areas, the rest waiting', () => {
    const round = fam.keyRound!;
    const ch = roundChips(round, plan.map((r) => r.area ?? ''));
    expect(ch.total).toBe(round.open.length);
    expect(ch.session).toBe(1);
    for (const x of ch.chips) expect(x.state).toBe(round.visited.includes(x.sub) ? 'done' : plan.some((r) => r.area === x.sub) ? 'today' : 'waiting');
    const html = renderToStaticMarkup(createElement(KeyRoundBlock, { chips: ch, keyRef: { pc: A_FLAT, minor: false }, lang: 'en', minutes: 26 }));
    expect(html.replace(/<[^>]+>/g, '')).toContain(`Key round in A♭ major`);
    expect(html.replace(/<[^>]+>/g, '')).toContain(`Session 1 of about 4 · ${ch.total} sub-areas, ${ch.today} today`);
    expect((html.match(/data-bk-chip=/g) ?? []).length).toBe(ch.total);
  });

  it('owner Q6 2026-12-14: folded = one line (the title and today\'s count), no chips until opened; the chips read the English names in Hebrew too (owner 2026-12-22)', () => {
    const round = fam.keyRound!;
    const ch = roundChips(round, plan.map((r) => r.area ?? ''));
    const folded = renderToStaticMarkup(createElement(KeyRoundBlock, { chips: ch, keyRef: { pc: A_FLAT, minor: false }, lang: 'en', minutes: 26, fold: true }));
    expect(folded).toContain('data-bk-round-fold="closed"');
    expect(folded).toContain('aria-expanded="false"');
    expect(folded).not.toContain('data-bk-chip=');
    expect(folded.replace(/<[^>]+>/g, '')).toBe(`Key round in A♭ major · ${ch.today} of ${ch.total} today`);
    const heFolded = renderToStaticMarkup(createElement(KeyRoundBlock, { chips: ch, keyRef: { pc: A_FLAT, minor: false }, lang: 'he', minutes: 26, fold: true }));
    expect(heFolded.replace(/<[^>]+>/g, '')).toBe(`סבב סולם ב־A♭ מז׳ור · ${ch.today} מתוך ${ch.total} היום`);
    // opened (the unfolded block): the chips in Hebrew are the English chips, each name in its own isolate
    const chipsOf = (lang: 'en' | 'he') => {
      const html = renderToStaticMarkup(createElement(KeyRoundBlock, { chips: ch, keyRef: { pc: A_FLAT, minor: false }, lang, minutes: 26 }));
      return html.split('data-bk-chip="').slice(1).map((p) => p.slice(p.indexOf('>') + 1).split(/<span class="bk-chip|<\/div>/)[0].replace(/<[^>]+>/g, ''));
    };
    expect(chipsOf('he').length).toBe(ch.total);
    expect(chipsOf('he')).toEqual(chipsOf('en'));
    for (const t of chipsOf('he')) expect(t).toMatch(/^[A-Z][A-Za-z ·&'-]*$/);
  });
});

describe('the exit (B8)', () => {
  it('the chips this session filled: owed before, visited now', () => {
    expect(roundFilled({ due: ['arpeggios', 'connect', 'lines'] }, { visited: ['scales', 'connect'] })).toEqual(['connect']);
  });
  it('"counts for Level N+1": a level-(N+1) pass this session in a key required at N+1 but not at N', () => {
    const l = learner();
    const since = NOW - 3600_000;
    // E major is not in the Level 4 scale set but is in Level 5's; its Level 5 pass was earlier → nothing this session
    expect(nextLevelCredit({ pc: E, minor: false }, [{ sub: 'scales', level: 4 }], l, since)).toEqual([]);
    const later = { ...l, passes: [...l.passes.filter((p) => !(p.key === E && p.tier === 5)), one('scales', 5, E, NOW - 60_000)] };
    expect(nextLevelCredit({ pc: E, minor: false }, [{ sub: 'scales', level: 4 }], later, since)).toEqual([{ sub: 'scales', level: 5 }]);
    // a key already required at Level 4 never says it
    expect(nextLevelCredit({ pc: 0, minor: false }, [{ sub: 'scales', level: 4 }], later, since)).toEqual([]);
  });
});

/** Owner review 2026-12-13 (bidi): in a Hebrew line every Latin run (a sub-area, a key) is inside its own <bdi>; the
 *  separators and the connecting words are outside. */
const latinOutsideBdi = (html: string): string[] => {
  const outside = html.replace(/<bdi[^>]*>.*?<\/bdi>/g, '\u2063').replace(/<[^>]+>/g, '');
  // and no isolate holds a list: one name or key (or one "Area · sub" pair) per <bdi>, its separators outside
  const lists = [...html.matchAll(/<bdi[^>]*>(.*?)<\/bdi>/g)].map((m) => m[1]).filter((t) => /[,;()]/.test(t));
  return [...(outside.match(/[A-Za-z][A-Za-z♭♯ ·]*/g) ?? []), ...lists];
};

describe('Hebrew lines: no Latin run outside a <bdi>', () => {
  const l = learner();
  const subs = [
    { sub: 'scales' as const, level: 4 },
    { sub: 'arpeggios' as const, level: 4 },
  ];
  it('the entry status line, for every kind of key', () => {
    for (const pc of [0, 1, E, E_FLAT, A_FLAT, B_FLAT, F_SHARP]) {
      const html = renderToStaticMarkup(createElement(EntryStatusLine, { st: keyEntryStatus({ pc, minor: false }, subs, l)!, lang: 'he' }));
      expect(latinOutsideBdi(html), `key ${pc}: ${html}`).toEqual([]);
    }
  });
  it("what's left / already done, the level line, the legend, the round", () => {
    const left = keysLeft('technique', 4, l);
    expect(left.subs.length).toBeGreaterThan(1);
    const row = { area: 'technique', keys: { level: 4, left, done: alreadyDoneNext('technique', 4, l.passes) } } as never;
    const box = renderToStaticMarkup(createElement(LeftBox, { row, lang: 'he' }));
    expect(box).toContain('ב־');
    expect(latinOutsideBdi(box), box).toEqual([]);
    const tiles = keyGridTiles('scales', l, 4, false);
    expect(latinOutsideBdi(renderToStaticMarkup(createElement(LevelLine, { tiles, level: 4, minor: false, lang: 'he' })))).toEqual([]);
    expect(latinOutsideBdi(renderToStaticMarkup(createElement(KeyLegend, { level: 4, lang: 'he' })))).toEqual([]);
    const fam = keySessionLadder(families('piano'), A_FLAT, 'major', 3, {}, { instrument: 'piano', now: NOW })!;
    const ch = roundChips(fam.keyRound!, ['scales']);
    expect(latinOutsideBdi(renderToStaticMarkup(createElement(KeyRoundBlock, { chips: ch, keyRef: { pc: A_FLAT, minor: false }, lang: 'he', minutes: 26 })))).toEqual([]);
  });
});
