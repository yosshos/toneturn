// One spelling per key (owner 2026-12-14): the six-flat key reads G♭, never F♯, in every key label (a page title, a grid
// tile, a drill title, a map). The one source is engine/keyNames.ts; this test lists every key-label function and fails if two
// of them name the same key two ways. Enharmonic grading (B♯ = C, F♯ = G♭) is not touched here.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MAJOR_KEY_NAMES, MINOR_KEY_NAMES, keyShortName } from '../src/engine/keyNames';
import { keyLabel as gridLabel } from '../src/engine/practice/keySets';
import { keyName as pageKeyName } from '../src/engine/drills/generate';
import { keyLabel as refLabel, keyName as refKeyName } from '../src/content/references';
import { KEY_LABEL } from '../src/engine/analysis/keyMastery';
import { keyLabel as stdLabel } from '../src/engine/stdKey';
import { keyName as movesKeyName } from '../src/engine/keyMoves';
import { keyName as songKeyName } from '../src/engine/songChords';
import { keyName as gridKeyName } from '../src/engine/progGrid';
import { keyNameOf as bassKeyName } from '../src/engine/drills/bass';
import { keyName as darkKeyName } from '../src/engine/darkSide';
import { phraseKeyLabel } from '../src/engine/phraseEar';
import { keyLabel as fingerLabel } from '../src/engine/fingering/copy';
import { KEY_SHOW } from '../src/engine/beginnerRun';
import { keyName as shelfKeyName } from '../src/ui/RepShelf';

const PCS = [...Array(12).keys()];

describe('the one key-name table', () => {
  it('the six-flat major key is G♭, the six-sharp minor key F♯m', () => {
    expect(MAJOR_KEY_NAMES[6]).toBe('G♭');
    expect(MINOR_KEY_NAMES[6]).toBe('F♯');
    expect(keyShortName(6)).toBe('G♭');
    expect(keyShortName(6, true)).toBe('F♯m');
  });
});

describe('no key reads two ways across the label functions', () => {
  const major = (pc: number): [string, string][] => [
    ['keySets.keyLabel', gridLabel({ pc, minor: false } as never)],
    ['generate.keyName', pageKeyName(pc)],
    ['references.keyLabel', refLabel({ pc } as never, 'en').replace(/ major$/, '')],
    ['references.keyName', refKeyName(pc)],
    ['keyMastery.KEY_LABEL', KEY_LABEL[pc]],
    ['stdKey.keyLabel', stdLabel({ key: pc })],
    ['keyMoves.keyName', movesKeyName(pc)],
    ['songChords.keyName', songKeyName(pc)],
    ['progGrid.keyName', gridKeyName(pc)],
    ['bass.keyNameOf', bassKeyName(pc)],
    ['darkSide.keyName', darkKeyName({ key: pc, minor: false } as never)],
    ['phraseEar.phraseKeyLabel', phraseKeyLabel(pc)],
    ['fingering.keyLabel', fingerLabel(pc).en.replace(/ major$/, '')],
    ['beginnerRun.KEY_SHOW', KEY_SHOW[pc]],
    ['RepShelf.keyName', shelfKeyName(pc) ?? ''],
  ];
  it('every major key: every function agrees with the table', () => {
    for (const pc of PCS) for (const [who, name] of major(pc)) expect(name, `${who} pc ${pc}`).toBe(MAJOR_KEY_NAMES[pc]);
  });
  it('the six-flat key is never F♯ as a major key label, and the minor one is never G♭m', () => {
    for (const [who, name] of major(6)) expect(name, who).not.toContain('F♯');
    const minor: [string, string][] = [
      ['keySets.keyLabel', gridLabel({ pc: 6, minor: true } as never)],
      ['generate.keyName', pageKeyName(6, true) + 'm'],
      ['keyMoves.keyName', movesKeyName(6, true)],
      ['songChords.keyName', songKeyName(6, true)],
      ['darkSide.keyName', darkKeyName({ key: 6, minor: true } as never)],
      ['phraseEar.phraseKeyLabel', phraseKeyLabel(6, true)],
    ];
    for (const [who, name] of minor) expect(name, who).toBe('F♯m');
  });
  it('every minor key the functions can name agrees with the table', () => {
    for (const pc of PCS) {
      const want = keyShortName(pc, true);
      expect(gridLabel({ pc, minor: true } as never), `keySets ${pc}`).toBe(want);
      expect(pageKeyName(pc, true) + 'm', `generate ${pc}`).toBe(want);
      expect(movesKeyName(pc, true), `keyMoves ${pc}`).toBe(want);
      expect(phraseKeyLabel(pc, true), `phraseEar ${pc}`).toBe(want.replace(/^G♭/, 'G♭'));
    }
  });
});

// A new hand-written table of major key names would be a second source: only the one module may hold the key table. The
// files below hold chord-root or note-name tables (a chord symbol or a note inside a piece is spelled by its own context).
const CHORD_OR_NOTE_TABLES = new Set([
  'src/engine/aids.ts', 'src/engine/bebopVocab.ts', 'src/engine/chordTrack.ts', 'src/engine/drills/chartCells.ts', 'src/engine/drills/harrisLineDrills.ts',
  'src/engine/instGames.ts', 'src/engine/symmetry.ts', 'src/engine/topicsHarris2.ts', 'src/engine/tuneUp.ts', 'src/engine/ornaments.ts',
  'src/engine/library/validate.ts', 'src/engine/chordFinder.ts', 'src/engine/inputCheck.ts', 'src/engine/drills/guitarAnalyze.ts',
  'src/engine/analysis/model.ts', 'src/engine/drills/guitar.ts', 'src/engine/drills/keysFirst.ts', 'src/engine/drills/keysRead2.ts', 'src/engine/drills/keysPop.ts',
  'src/engine/drills/latinStyles.ts', 'src/ui/EnclosureTarget.tsx', 'src/ui/GuideToneRunner.tsx', 'src/ui/CourseStart.tsx',
]);
const TABLE = /'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭'/;
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
describe('source sweep: the key table lives in one place', () => {
  it('no other file writes a flat-side key table that spells the tritone key F♯ (chord-root tables are listed)', () => {
    const bad: string[] = [];
    for (const f of walk('src')) {
      const rel = f.replace(/\\/g, '/');
      if (rel === 'src/engine/keyNames.ts' || CHORD_OR_NOTE_TABLES.has(rel)) continue;
      const text = readFileSync(f, 'utf8');
      if (TABLE.test(text)) bad.push(rel);
    }
    expect(bad, 'route these through engine/keyNames.ts').toEqual([]);
  });
});
