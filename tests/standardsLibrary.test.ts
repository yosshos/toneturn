// SPEC-STANDARDS-LIBRARY v1.1 section 6.1: the standards library's guards. Each test reads the module's constants; the
// only frozen lists are the 45 first-library ids (T1) and the legacy ratchet (T10), which may only shrink.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseChart } from '../src/engine/charts';
import { moved, recordHome, transposeTextIn } from '../src/engine/stdKey';
import { STANDARDS, STANDARD_RECORDS, chartText, isStudyForm, standardById } from '../src/engine/standardsLib';
import { EXTERNAL_GRADES } from '../src/content/standards/externalGrades';
import { externalGradeOf, guardedExternalGrade, libraryLevelOf, tuneLevelOf } from '../src/engine/standardsLib/level';
import { tuneIsRequired, tuneKeyOrder, tuneKeyTarget } from '../src/engine/standardsLib/keys';
import { keySet } from '../src/engine/practice/keySets';
import { CANON } from '../src/content/standards/canon';
import { FEEDS } from '../src/content/standards/feeds';
import { REFERENCES, NO_REFERENCE } from '../src/content/references';
import { STAGES } from '../src/engine/improv/stageLadder';
import { isUsPublicDomain, pdCutoff } from '../src/engine/copyright';
import { PD_CANDIDATES } from '../src/content/standards/pdCandidates';
import { DIFFICULTY_ORDER } from '../src/content/standards/difficultyOrder';
import { orderByLevel, orderable, spearmanHarmVsLevel } from '../src/engine/standardsLib/order';
import { HEADS } from '../src/content/heads';
import { scanFeeds } from '../scripts/standardsFeeds';

/** The 45 ids of the first library (the old STANDARD_CHANGES). They sit inside stored item ids and never change. */
const FIRST_LIBRARY = [
  'blues-f', 'blues-bb', 'blues-basic', 'minor-blues', 'bird-blues', 'blues-waltz', 'rhythm-full', 'rhythm-a', 'rhythm-bridge', 'autumn', 'fly', 'a-train',
  'satin', 'attya', 'tune-up', 'never-another', 'miss-jones', 'stella', 'misty', 'valentine', 'ballad-ii-v', 'blue-bossa', 'ipanema', 'song-father', 'minor-bossa',
  'so-what', 'cantaloupe', 'maiden', 'chameleon', 'dorian-vamp', 'solar', 'ladybird', 'two-five-keys', 'minor-two-five-keys', 'giant', 'turnarounds-f', 'backdoor-g',
  'sec-dominants-c', 'modal-a', 'giant-slow', 'fast-aaba-cycle', 'bebop-form', 'coltrane-subs', 'ballad-cliche', 'ballad-backcycle',
];
/** The records still `legacy` (T10): this list may only shrink; a new record is never legacy. B3 empties it. */
const LEGACY_IDS = new Set(FIRST_LIBRARY.filter((id) => !isStudyId(id)));
function isStudyId(id: string): boolean {
  return ['chameleon', 'dorian-vamp', 'minor-bossa', 'modal-a', 'ballad-ii-v', 'ballad-cliche', 'ballad-backcycle', 'turnarounds-f', 'backdoor-g', 'sec-dominants-c', 'two-five-keys', 'minor-two-five-keys', 'fast-aaba-cycle', 'bebop-form', 'coltrane-subs'].includes(id);
}
const walk = (dir: string, out: string[] = []): string[] => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(n)) out.push(p);
  }
  return out;
};

describe('standards library: ids and parsing (T1-T3)', () => {
  it('T1 the first library has 45 entries and every id still resolves, in the old order first', () => {
    expect(FIRST_LIBRARY.length).toBe(45);
    for (const id of FIRST_LIBRARY) expect(standardById(id), id).toBeDefined();
    expect(STANDARDS.slice(0, 45).map((e) => e.id)).toEqual(FIRST_LIBRARY);
    expect(new Set(STANDARDS.map((e) => e.id)).size).toBe(STANDARDS.length);
  });
  it('T1 every std:<id> named in src resolves (stored item ids keep working)', () => {
    const bad: string[] = [];
    for (const f of walk('src')) {
      if (f.replace(/\\/g, '/').startsWith('src/content/standards/')) continue;
      for (const m of readFileSync(f, 'utf8').matchAll(/(?:chart~|b-std:|b-walk:|[\s'"`(])std:([a-z][a-z0-9-]*)/g)) {
        const id = m[1];
        if (!standardById(id) && !/^(lv|tpl)/.test(id) && id !== 'id') bad.push(`${f}: std:${id}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('T2 every chart parses with no error, in its meter', () => {
    for (const e of STANDARDS) expect(parseChart(chartText(e), e.meter).errors, e.id).toEqual([]);
  });
  it('T3 the sections in `order` add up to form.bars; labels exist and are used; waltz <=> meter 3', () => {
    for (const e of STANDARDS) {
      const text = chartText(e);
      expect(parseChart(text, e.meter).bars, e.id).toBe(e.form.bars);
      const own = 'viewOf' in e && e.viewOf && !e.sections.length ? standardById(e.viewOf)! : e;
      const labels = new Set(own.sections.map((s) => s.label));
      for (const l of e.order) expect(labels.has(l), `${e.id} order ${l}`).toBe(true);
      if (own === e) for (const l of labels) expect(e.order.includes(l), `${e.id} section ${l} used`).toBe(true);
      expect(e.style === 'waltz', e.id).toBe(e.meter === 3);
    }
  });
});

/** The guard of spec 14.8 for one melody link: a PD head, a first publication no later than pdCutoff(date), every verification field filled. */
function melodyProblems(m: { headId: string; verification: object }, date: Date = new Date()): string[] {
  const out: string[] = [];
  const v = m.verification as Record<string, unknown>;
  if (typeof v.firstPublished !== 'number' || v.firstPublished > pdCutoff(date)) out.push(`first published ${String(v.firstPublished)} is after the cut-off ${pdCutoff(date)}`);
  for (const f of ['notice', 'periodSheet', 'leadSheetAgrees', 'checked']) if (typeof v[f] !== 'string' || !(v[f] as string).trim()) out.push(`verification.${f} is empty`);
  // owner 2026-12-17: one trusted source is enough, and the field names which one(s)
  if (!Array.isArray(v.sources) || v.sources.length < 1 || v.sources.some((x) => typeof x !== 'string' || !x.trim())) out.push('verification.sources names no trusted source');
  const h = HEADS.find((x) => x.id === m.headId);
  if (!h || h.licence.kind === 'chart-only') out.push(`headId ${m.headId} is not a public-domain head`);
  return out;
}

describe('standards library: sources, status, no melody (T4, T5, T10)', () => {
  it('T4 a verified record has 2 sources from 2 families, neither a community chart; every source is dated and cited', () => {
    for (const r of STANDARD_RECORDS) {
      for (const s of r.sources) {
        expect(s.checked, r.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(s.cite.length, r.id).toBeGreaterThan(3);
      }
      if (r.status === 'verified') {
        // owner 2026-12-17: a record that links a verified PD melody needs one trusted source (its verification line names it); every other record keeps two families
        expect(r.sources.length, r.id).toBeGreaterThanOrEqual(r.melody ? 1 : 2);
        expect(new Set(r.sources.map((s) => s.family)).size, r.id).toBeGreaterThanOrEqual(r.melody ? 1 : 2);
        expect(r.sources.some((s) => s.family === 'community-chart'), `${r.id} community`).toBe(false);
        expect(r.verifiedBy && r.verifiedOn, r.id).toBeTruthy();
      }
    }
  });
  it("T5' no notes: no notes-like key at any depth, `melody` only as a verified public-domain link, none declared in schema.ts beyond that, and no bar holds a run of melody-like chords", () => {
    const KEYS = ['notes', 'head', 'lyrics', 'pitches'];
    const hits: string[] = [];
    const scan = (o: unknown, path: string, top: string) => {
      if (Array.isArray(o)) o.forEach((x, i) => scan(x, `${path}[${i}]`, top));
      else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (KEYS.includes(k) || (k === 'melody' && path !== top)) hits.push(`${path}.${k}`); scan(v, `${path}.${k}`, top); }
    };
    for (const e of STANDARDS) scan(e, e.id, e.id);
    expect(hits).toEqual([]);
    // a `melody` link is allowed only when it passes the guard on today's date
    for (const e of STANDARDS) if ('melody' in e && e.melody) expect(melodyProblems(e.melody), `${e.id} melody`).toEqual([]);
    const schema = readFileSync('src/content/standards/schema.ts', 'utf8');
    for (const k of KEYS) expect(new RegExp(`^\\s*${k}\\??\\s*:`, 'm').test(schema), `schema declares ${k}`).toBe(false);
    expect(schema.match(/^\s*melody\??\s*:.*$/gm)!.map((l) => l.trim())).toEqual(['melody?: PdMelodyLink;']);
    for (const e of STANDARDS) {
      const p = parseChart(chartText(e), e.meter);
      const per = new Map<number, number>();
      for (const c of p.chords) per.set(c.bar, (per.get(c.bar) ?? 0) + 1);
      const busy = new Set('busyBars' in e ? e.busyBars ?? [] : []);
      for (const [bar, n] of per) if (n > 2) expect(busy.has(bar), `${e.id} bar ${bar + 1} holds ${n} chords`).toBe(true);
      // a run of 4+ chord events that are all plain triads a step apart is a tune, not changes
      let run = 0;
      p.chords.forEach((c, i) => {
        const triad = c.iv.length === 3 && c.iv.join() === '0,4,7';
        const step = i > 0 && Math.abs(((c.root - p.chords[i - 1].root + 18) % 12) - 6) === 4 || (i > 0 && [1, 2, 10, 11].includes(((c.root - p.chords[i - 1].root) % 12 + 12) % 12));
        run = triad && (i === 0 || step) ? run + 1 : triad ? 1 : 0;
        expect(run, `${e.id} a run of plain triads a step apart at chord ${i + 1}`).toBeLessThan(4);
      });
    }
  });
  it("T5' negative cases (fixed clock): a 1931 melody fails before 2027-01-01 and passes from it; an empty field or an unknown head fails; the cut-off moves each 1 January", () => {
    const ok = { headId: 'hard-times', verification: { firstPublished: 1930, notice: 'none', periodSheet: 'https://example.org/sheet', leadSheetAgrees: 'all bars', sources: ['freedjazz.org'], checked: '2026-12-16' } };
    const before = new Date('2026-12-31T12:00:00Z'), after = new Date('2027-01-01T12:00:00Z');
    expect(pdCutoff(before)).toBe(1930);
    expect(pdCutoff(after)).toBe(1931);
    expect(melodyProblems(ok, before)).toEqual([]);
    const y31 = { ...ok, verification: { ...ok.verification, firstPublished: 1931 } };
    expect(melodyProblems(y31, before).length).toBeGreaterThan(0);
    expect(melodyProblems(y31, after)).toEqual([]);
    expect(melodyProblems({ ...ok, verification: { ...ok.verification, periodSheet: ' ' } }, before).length).toBeGreaterThan(0);
    expect(melodyProblems({ ...ok, headId: 'no-such-head' }, before).length).toBeGreaterThan(0);
    expect(melodyProblems({ ...ok, verification: { ...ok.verification, sources: [] } }, before).length).toBeGreaterThan(0); // the trusted source(s) must be named
    expect(melodyProblems({ ...ok, headId: 'corner-bench' }, before).length).toBeGreaterThan(0); // a chart-only head is not a PD melody
  });
  it('PD candidates: every row names its year and source; a candidate is eligible exactly when its year is within pdCutoff, and a record carries a melody exactly where its candidate row says linked', () => {
    const day = new Date('2026-12-16T12:00:00Z');
    for (const c of PD_CANDIDATES) {
      expect(c.basis.length, c.id).toBeGreaterThan(20);
      expect(c.checked, c.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(isUsPublicDomain(c.firstPublished, day), c.id).toBe(c.firstPublished <= 1930);
    }
    expect(PD_CANDIDATES.filter((c) => !isUsPublicDomain(c.firstPublished, day)).map((c) => c.id)).toEqual(['all-of-me', 'just-friends', 'out-of-nowhere']);
    expect(isUsPublicDomain(1931, new Date('2027-01-01T00:00:00Z'))).toBe(true);
    expect(STANDARD_RECORDS.filter((r) => r.melody).map((r) => r.id).sort()).toEqual(PD_CANDIDATES.filter((c) => c.melody === 'linked').map((c) => c.id).sort());
  });
  it('T10 the legacy ratchet: only the first library may be legacy, and the list only shrinks', () => {
    const legacy = STANDARD_RECORDS.filter((r) => r.status === 'legacy').map((r) => r.id);
    for (const id of legacy) expect(LEGACY_IDS.has(id), `${id} is a new legacy record`).toBe(true);
    for (const r of STANDARD_RECORDS) if (!LEGACY_IDS.has(r.id)) expect(r.status, r.id).not.toBe('legacy');
    expect(legacy.length).toBeLessThanOrEqual(LEGACY_IDS.size);
  });
});

describe('standards library: 12 keys, levels, blues, feeds, canon (T6-T9, T11)', () => {
  it('T6 every entry moves into all 12 keys: it parses and no key spells a double accidental', () => {
    for (const e of STANDARDS) {
      const text = chartText(e);
      for (let k = 0; k < 12; k++) {
        const t = transposeTextIn(text, k, moved(recordHome(e), k));
        expect(parseChart(t, e.meter).errors, `${e.id} +${k}`).toEqual([]);
        expect(/[A-G](##|bb)/.test(t), `${e.id} +${k} double accidental`).toBe(false);
      }
    }
  });
  const PARTIAL = new Set(CANON.filter((c) => c.status === 'partial').map((c) => c.id));
  it('T7 external guard (spec 1.4, v1.10, owner 2026-12-18): a grade lifts a tune more than 2 above max(harmony, melody) only when two or more lists have it; one list is capped at max + 2', () => {
    const one = standardById('misty')!;
    expect(externalGradeOf(one)!.lists.length).toBe(1);
    expect(guardedExternalGrade(one, 4)).toBe(6);
    expect(guardedExternalGrade(one, 6)).toBe(8);
    expect(guardedExternalGrade(one, 7)).toBe(8);
    const two = standardById('fly')!;
    expect(externalGradeOf(two)!.lists.length).toBe(2);
    expect(guardedExternalGrade(two, 0)).toBe(3); // two lists: the grade stands, the raise beyond 2 is allowed
    expect(guardedExternalGrade(standardById('blue-skies')!, 4)).toBeNull();
    for (const [id, grade] of Object.entries(EXTERNAL_GRADES)) expect(grade.grade, id).toBe(Math.min(...grade.lists.map((l) => l.grade)));
    for (const e of STANDARDS) {
      const x = externalGradeOf(e);
      if (!x || isStudyForm(e) || e.viewOf || PARTIAL.has(e.id)) continue;
      const L = libraryLevelOf(e);
      if (x.lists.length < 2) expect(L.level, `${e.id} on one list`).toBeLessThanOrEqual(Math.max(L.harmony, L.melody ?? 0, 0) + 2);
    }
  });
  it('T7 level: level = max(harmony rule, melody at the reference tempo, external grade) with its basis, a view reads its parent, nothing is above 8, the harmony level is not above a stage that names it', () => {
    for (const e of STANDARDS) {
      expect(e.level, e.id).toBeGreaterThanOrEqual(0);
      expect(e.level, e.id).toBeLessThanOrEqual(8);
      if (isStudyForm(e) || PARTIAL.has(e.id)) continue;
      if (e.viewOf) expect(e.level, e.id).toBe(standardById(e.viewOf)!.level);
      if (e.levelBasis !== 'owner') {
        const L = libraryLevelOf(e);
        expect(e.level, `${e.id} level (harmony ${L.harmony}, melody ${L.melody}, external ${L.external})`).toBe(L.level);
        expect(e.levelBasis, `${e.id} basis`).toBe(L.basis);
        if (L.basis !== 'rule') expect(e.levelNote, `${e.id} levelNote`).toBeTruthy();
      }
    }
    for (const st of STAGES) {
      if (st.form.kind !== 'std') continue;
      // a stage is an improvisation over the chords: the harmony level is what it must not exceed (a melody or an exam grade lifts the tune's level, not its changes)
      for (const id of st.form.ids) expect(tuneLevelOf(standardById(id)!), `${id} at rung ${st.code} (level ${st.level})`).toBeLessThanOrEqual(st.level);
    }
  });
  it('T8 blues: a blues record names its variant and is 12 bars', () => {
    for (const r of STANDARD_RECORDS) if (r.form.name === 'blues') {
      expect(r.form.blues, r.id).toBeDefined();
      expect(r.form.bars, r.id).toBe(12);
    }
  });
  it('T9 feeds equals the files that name each record (the same scan the generator runs)', () => {
    const scan = scanFeeds(process.cwd(), STANDARDS.map((e) => e.id));
    for (const e of STANDARDS) {
      expect(e.feeds, `${e.id} (run npm run standards-check -- --feeds)`).toEqual(FEEDS[e.id]);
      expect(FEEDS[e.id], `${e.id} (run npm run standards-check -- --feeds)`).toEqual(scan[e.id]);
    }
  });
  it('T11 the canon: 80 rows, every present or partial row is a record at the planned level, every missing row has none yet', () => {
    expect(CANON.length).toBe(80);
    expect(CANON.filter((c) => c.status === 'present').length).toBe(28);
    expect(CANON.filter((c) => c.status === 'partial').length).toBe(6);
    expect(CANON.filter((c) => c.status === 'missing').length).toBe(46);
    for (const c of CANON) {
      const r = standardById(c.id);
      if (c.status === 'missing') expect(r, c.id).toBeUndefined();
      else {
        expect(r, c.id).toBeDefined();
        expect(r!.level, c.id).toBe(c.level);
      }
    }
  });
  it('references: every tune and form with a reference names its key from its record; every entry has a reference or is a practice form', () => {
    for (const e of STANDARDS) {
      const has = !!REFERENCES[e.id];
      expect(has !== (e.id in NO_REFERENCE), e.id).toBe(true);
      if (has) {
        expect(REFERENCES[e.id].appKey.pc, e.id).toBe(e.home.key);
        expect(!!REFERENCES[e.id].appKey.minor, e.id).toBe(e.home.minor);
      }
      if (!isStudyForm(e)) expect(e.listen === null, e.id).toBe(!has);
    }
  });
});

describe('standards library: the order inside a level (spec 14.9, B12)', () => {
  it('the stored order is current (run npm run standards-check -- --order), complete, sorted by D_tune within each level, and each record sits at its own level', () => {
    expect(DIFFICULTY_ORDER).toEqual(orderByLevel());
    const ids = Object.values(DIFFICULTY_ORDER).flat().map((r) => r.id);
    expect([...ids].sort()).toEqual(orderable().map((e) => e.id).sort());
    for (const [lv, rows] of Object.entries(DIFFICULTY_ORDER)) {
      rows.forEach((r, i) => {
        expect(standardById(r.id)!.level, r.id).toBe(Number(lv));
        if (i) expect(r.d, r.id).toBeGreaterThanOrEqual(rows[i - 1].d);
      });
    }
  });
  it('S6 the max-of-axes score (harmony, melody at the reference tempo, external grade) follows the level: Spearman >= 0.7 over the records [P]', () => {
    expect(spearmanHarmVsLevel()).toBeGreaterThanOrEqual(0.7);
  });
});

describe('standards library: keys come from the shared engine (spec 3.0)', () => {
  it('no key is the original by privilege: the keys of a tune are the open keys of its mode at the level, whatever its home', () => {
    const major = standardById('satin')!; // home C
    const major2 = standardById('tune-up')!; // home D
    for (let L = 0; L <= 8; L++) for (const sub of ['comping', 'lines', 'lhharmony'] as const) {
      expect(tuneKeyOrder(major, sub, L), `${sub} L${L}`).toEqual(tuneKeyOrder(major2, sub, L));
      expect(tuneKeyOrder(major, sub, L).map((k) => k.pc)).toEqual(keySet(sub, L, 'major'));
      expect(tuneKeyTarget(major, sub, L).map((k) => k.pc)).toEqual(keySet(sub, L, 'major'));
    }
  });
  it('a minor tune is not required where the level opens no minor key (comping L0-L3), and is required once it does', () => {
    const minor = standardById('autumn')!;
    for (let L = 0; L <= 8; L++) {
      const open = keySet('comping', L, 'minor').length > 0;
      expect(tuneIsRequired(minor, 'comping', L), `L${L}`).toBe(open);
      expect(tuneKeyOrder(minor, 'comping', L).every((k) => k.minor)).toBe(true);
    }
    expect(tuneIsRequired(minor, 'comping', 0)).toBe(false);
  });
  it('the library adds no required key: requiredKeys reads the key tables only', () => {
    const src = readFileSync('src/engine/practice/keyState.ts', 'utf8');
    expect(/standardsLib|content\/standards/.test(src)).toBe(false);
  });
});
