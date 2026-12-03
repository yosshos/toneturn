import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { libraryCredits, libraryFor, libraryItem, LIBRARY_META, loadLibraryPiece } from '../src/content/classicalLibrary';
import { GUITAR_META } from '../src/content/guitarLibrary';
import { GUITAR_MUTOPIA_META } from '../src/content/library/guitarMutopia';
import { MUTOPIA_META } from '../src/content/library/mutopia';
import { importLibraryScore } from '../src/engine/library/importScore';
import { licenceOf, rightsCheck } from '../src/engine/library/schema';
import { errorsOf } from '../src/engine/library/validate';
import { initPlan } from '../src/engine/piece/coach';
import { GUITAR } from '../src/engine/piece/instrument';
import { flowTask, initFlow, meet } from '../src/engine/piece/stages';
import { pieceTab } from '../src/engine/piece/tab';
import { chunkDrill } from '../src/engine/piece/toDrill';

// The classical guitar library's Mutopia pieces (docs/GUITAR-CATALOGUE-2026-12-02.md §7, owner OK 2026-12-03):
// converted from LilyPond + MIDI by scripts/mutopia/ (build.py / install.py --instrument guitar), every note matched
// against Mutopia's MIDI, at the sounding pitch of catalogue §3. They run on the ONE piece coach through the guitar
// adapter (piece/instrument.ts).
const DIR = 'src/content/library/guitar';
const fileOf = (m: (typeof GUITAR_MUTOPIA_META)[number]) => (m.notes.kind === 'score' ? m.notes.file : '');
/** The guitar's sounding range the library is held to (low E open .. high E at the 24th fret; catalogue §3). */
const LOW = 40;
const HIGH = 88;

describe('GUARD: every guitar library piece has a full rights record', () => {
  it('Public Domain or CC BY (with the catalogue §6 credit line), a Mutopia source URL, the sounding offset stored', () => {
    expect(GUITAR_MUTOPIA_META.length).toBeGreaterThan(0);
    for (const m of GUITAR_MUTOPIA_META) {
      expect(m.instrument, m.id).toBe('guitar');
      expect(rightsCheck(m, 2026).errors, m.id).toEqual([]);
      expect(m.sourceUrl, m.id).toMatch(/^https:\/\/www\.mutopiaproject\.org\/ftp\/.+\.(ly|zip)$/);
      expect(['PD', 'CC-BY'], m.id).toContain(licenceOf(m.licence));
      expect(m.qa, m.id).toBe('unchecked');
      expect([0, -12, 12], m.id).toContain(m.soundingShift);
      expect(m.notes.kind).toBe('score');
      expect(fileOf(m), m.id).toBe(`guitar/${m.id}.musicxml`);
      // listed (none dropped by admit())
      expect(libraryItem(m.id), m.id).toBeTruthy();
      expect(libraryFor('guitar').some((x) => x.id === m.id), m.id).toBe(true);
    }
    expect(new Set(GUITAR_MUTOPIA_META.map((m) => m.id)).size).toBe(GUITAR_MUTOPIA_META.length);
  });

  it('GUARD: every CC BY guitar piece carries its attribution, in the licence version the file states', () => {
    const ccby = GUITAR_META.filter((m) => licenceOf(m.licence) === 'CC-BY');
    expect(ccby.length).toBeGreaterThan(0);
    for (const m of ccby) {
      const v = /Attribution (\d\.\d)/.exec(m.licence)?.[1];
      expect(v, m.id).toBeTruthy();
      expect(m.attribution, m.id).toMatch(new RegExp(`^Typeset by .+ for the Mutopia Project \\(www\\.mutopiaproject\\.org\\) from .+\\. Licensed under CC BY ${v!.replace('.', '\\.')}\\.$`));
    }
    // the credits page lists every one of them
    const credited = new Set(libraryCredits().map((c) => c.id));
    for (const m of ccby) expect(credited.has(m.id), m.id).toBe(true);
    // and no CC BY record anywhere in the library is without its line
    for (const m of LIBRARY_META.filter((x) => licenceOf(x.licence) === 'CC-BY')) expect(m.attribution?.trim(), m.id).toBeTruthy();
  });

  it('the score files and the records match one to one; new ids never reuse a piano id', () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith('.musicxml')).map((f) => `guitar/${f}`).sort();
    expect(GUITAR_MUTOPIA_META.map(fileOf).sort()).toEqual(files);
    const piano = new Set(LIBRARY_META.filter((x) => x.instrument === 'piano').map((x) => x.id));
    for (const m of GUITAR_MUTOPIA_META) expect(piano.has(m.id), m.id).toBe(false);
    expect(new Set(MUTOPIA_META.map((m) => m.id)).size + GUITAR_MUTOPIA_META.length).toBe(new Set([...MUTOPIA_META, ...GUITAR_MUTOPIA_META].map((m) => m.id)).size);
  });

  it('a library at every level 0–8', () => {
    const levels = new Set(libraryFor('guitar').map((m) => m.level));
    for (let l = 0; l <= 8; l++) expect(levels.has(l), `level ${l}`).toBe(true);
  });
});

describe('every guitar library piece opens in the one coach through the guitar adapter', () => {
  it.each(GUITAR_MUTOPIA_META.map((m) => [m.id, m] as const))('%s', async (_id, m) => {
    // the import checks on the file as stored
    const xml = readFileSync(`src/content/library/${fileOf(m)}`, 'utf8');
    const r = importLibraryScore({ xml }, m, 2026);
    expect(r.error).toBeUndefined();
    expect(errorsOf(r.issues).map((i) => `${i.code} bar ${i.bar}: ${i.detail}`)).toEqual([]);
    expect(r.ok).toBe(true);
    // the loader: the sounding pitch, the guitar's parts
    const p = await loadLibraryPiece(libraryItem(m.id)!);
    expect(p.notes.length).toBeGreaterThan(0);
    expect(p.notes.length).toBe(r.piece!.notes.length);
    for (const n of p.notes) {
      expect(n.dur, m.id).toBeGreaterThan(0);
      expect(n.midi, `${m.id} bar ${n.bar + 1}`).toBeGreaterThanOrEqual(LOW);
      expect(n.midi, `${m.id} bar ${n.bar + 1}`).toBeLessThanOrEqual(HIGH);
    }
    // a piece that uses the bass strings sits at the sounding octave (catalogue §3: lowest note E2 .. E3)
    expect(Math.min(...p.notes.map((n) => n.midi)), m.id).toBeLessThanOrEqual(52);
    // the shared coach: the plan, the stages, a chunk drill for every chunk, the guitar's notation and tab
    const plan = initPlan(p, { target: m.tempo ?? 80 }, '2026-12-03');
    expect(plan.chunks.length).toBeGreaterThan(0);
    const flow = meet(initFlow(p, plan, m.timing));
    const ft = flowTask(plan, flow, p);
    expect(ft.task, m.id).toBeTruthy();
    for (const c of plan.chunks) {
      const d = GUITAR.drill(chunkDrill(p, m.id, c.from, c.to, 60));
      expect(d.notes.length, `${m.id} ${c.from}-${c.to}`).toBeGreaterThan(0);
      expect(d.spec.instrument).toBe('guitar');
    }
    const view = GUITAR.view(p);
    expect(view.notes.length).toBe(p.notes.length);
    expect(pieceTab(p, 0, Math.min(3, p.bars.length - 1)).length).toBeGreaterThan(0);
  });
});
