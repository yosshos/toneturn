// Owner 2026-12-21: all English text on screen is American (practice, color, center, meter, favorite, organize, recognize…).
// This guard scans every text a screen can show (src, the edge functions' push texts, the translation source lists and
// the eight catalogs' keys) for the British spellings in tests/helpers/americanSpelling.ts and fails on any.
// Not scanned, on purpose: code (identifiers, CSS classes, data keys and ids, comments), Hebrew, spec docs, CHANGELOG, and the
// library data's provenance notes. Allowed by name: titles of public-domain songs (ALLOW in the helper).
// What's new keeps the notes it already had; only new notes are checked (the count of old British notes may only fall).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { ALLOW, american, hasBritish, scanSource } from './helpers/americanSpelling';
vi.setConfig({ testTimeout: 300_000 });

const ROOT = join(__dirname, '..');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) && !/\.d\.ts$/.test(f) ? [p] : [];
  });
const rel = (p: string) => relative(ROOT, p).split('\\').join('/');
/** What's new: the notes written before the rule (0.250.1 and older). A new note may not add to this. */
const OLD_NOTES_WITH_BRITISH = 49;

describe('American spelling', () => {
  it('the scan finds what it should and leaves code alone', () => {
    const hits = (s: string) => scanSource(s, 'x.tsx').map((h) => h.words.join(','));
    expect(hits(`const a = { en: 'Practise the colours', he: 'x' };`)).toEqual(['practise,colours']);
    expect(hits(`const a = <button aria-label="Recognise it">Centre</button>;`)).toEqual(['recognise', 'centre']);
    expect(hits('const t = `${n} neighbouring notes`;')).toEqual(['neighbouring']);
    // code: keys, ids, comparisons, imports, class names, provenance notes
    expect(hits(`const a = { colour: 'colour', practise: 1 }; if (x === 'centre') {} import y from './catalogue'; const c = <i className="rn-colour practise-this" />;`)).toEqual([]);
    expect(hits(`const a = { publishedBasis: 'catalogue, from memory' };`)).toEqual([]);
    expect(hits(`// practise colour centre\nconst a = 1; /* licence */`)).toEqual([]);
    expect(american('Practise, practised and practising: colours, a centre, 3 metres, favourites, organised')).toBe('Practice, practiced and practicing: colors, a center, 3 meters, favorites, organized');
    expect(american('metronome, practice, analysis, organist, exercise, improvise')).toBe('metronome, practice, analysis, organist, exercise, improvise');
  });

  it('no screen text in src or the edge functions is British', () => {
    const bad: string[] = [];
    let oldNotes = 0;
    for (const f of [...files(join(ROOT, 'src')), ...files(join(ROOT, 'supabase', 'functions'))]) {
      const hits = scanSource(readFileSync(f, 'utf8'), f);
      if (rel(f) === 'src/version.ts') {
        oldNotes += hits.length;
        continue;
      }
      for (const h of hits) bad.push(`${rel(f)}:${h.line} [${h.words.join(', ')}] ${h.text}`);
    }
    expect(bad, 'write American: practice, color, center, meter, favorite, organize, recognize…').toEqual([]);
    expect(oldNotes, 'What\'s new: a new note is American; the old ones stay as they were').toBeLessThanOrEqual(OLD_NOTES_WITH_BRITISH);
  });

  it('the translation source lists and the catalogs are keyed by American text', () => {
    const version = readFileSync(join(ROOT, 'src', 'version.ts'), 'utf8');
    const keys = (p: string): string[] => {
      const j = JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
      return Array.isArray(j) ? j : Object.keys(j);
    };
    const bad: string[] = [];
    for (const p of ['i18n/source.json', 'i18n/extra-source.json', ...['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh'].map((l) => `public/i18n/${l}.json`)])
      for (const k of keys(p)) if (hasBritish(k) && !ALLOW.has(k) && !version.includes(k)) bad.push(`${p}: ${k.slice(0, 100)}`);
    expect(bad.slice(0, 20)).toEqual([]);
  });
});
