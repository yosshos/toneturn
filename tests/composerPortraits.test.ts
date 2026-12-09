// SPEC-DESIGN-PASS §8.4 step 6: the composer portraits stay public domain. Every bundled portrait carries a licence on
// the allow-list and a Wikimedia Commons source, its two files exist, and every composer of both classical libraries has
// a portrait or is on the glyph list (owner rule 2026-12-09: public domain or CC0 only — never CC BY or CC BY-SA).

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPOSER_PORTRAITS, GLYPH_COMPOSERS } from '../src/content/composerPortraits';
import { libraryFor } from '../src/content/classicalLibrary';

const ROOT = join(__dirname, '..');
const ALLOW = /^(Public domain|PD-old|PD-Art|PD-US-expired|CC-PD-Mark|CC0)/;
const DENY = /\bcc[- _]?by|gfdl/i;

describe('composer portraits (§8.3–8.4)', () => {
  const entries = Object.entries(COMPOSER_PORTRAITS);

  it('every portrait is public domain, from Commons, with both files present', () => {
    expect(entries.length).toBeGreaterThan(15);
    for (const [k, p] of entries) {
      expect(p.licence, k).toMatch(ALLOW);
      expect(p.licence, k).not.toMatch(DENY);
      expect(p.sourceUrl, k).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(p.artist.length, k).toBeGreaterThan(0);
      expect(p.year.length, k).toBeGreaterThan(0);
      for (const f of [p.src, p.src2x]) {
        expect(f, k).toMatch(/^composers\/[a-z0-9-]+(@2x)?\.webp$/);
        expect(existsSync(join(ROOT, 'public', f)), `${k}: ${f}`).toBe(true);
      }
    }
  });

  it('the provenance record (portraits.json) agrees with the generated map', () => {
    const recs = JSON.parse(readFileSync(join(ROOT, 'scripts', 'portraits', 'portraits.json'), 'utf8')) as Record<string, { file: string | null; licence?: string }>;
    for (const [k, p] of entries) {
      expect(recs[k]?.file, k).toBe(p.file);
      expect(recs[k]?.licence, k).toBe(p.licence);
    }
    for (const k of GLYPH_COMPOSERS) expect(recs[k]?.file ?? null, k).toBeNull();
  });

  it('every library composer has a portrait or is on the glyph list', () => {
    const keys = new Set([...libraryFor('piano'), ...libraryFor('guitar')].map((x) => x.composerKey));
    const missing = [...keys].filter((k) => !COMPOSER_PORTRAITS[k] && !GLYPH_COMPOSERS.includes(k));
    expect(missing).toEqual([]);
    for (const k of GLYPH_COMPOSERS) expect(COMPOSER_PORTRAITS[k], k).toBeUndefined();
  });
});
