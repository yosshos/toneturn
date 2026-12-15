// One uniform tune schema (owner decision 2026-12-14, memory standards-chords-only). A STANDARD is form + changes + style +
// tempo and NEVER carries a melody. A melody field is allowed only with a source: pd (US publication 1930 or earlier, with
// a source), owner-allowed-2026-11-27 (the songbook's 7 originals and the voice course's practice melodies, one vocal
// element each) or user-upload (never stored in the repo). pattern = generated from the chords, not a tune. No other
// app-written melody may appear: no Claude-composed demos, backing tracks or AI band; public domain under US law.
import { describe, expect, it } from 'vitest';
import { HEADS, headById, isStandard, servedHeads } from '../src/content/heads';
import { SONGBOOK } from '../src/content/songbook';
import { REAL_TUNES } from '../src/content/realMusic';
import { VOICE_SONGS } from '../src/content/voiceSongs';
import { levelDrills } from '../src/engine/drills/plan';
import { catalog } from '../src/engine/drills/generate';
import { STANDARD_RECORDS, chartText } from '../src/engine/standardsLib';
import { isUsPublicDomain } from '../src/engine/copyright';
import { guitarCatalog } from '../src/engine/drills/guitar';

const ALLOWED = 'owner-allowed-2026-11-27';

describe('melody sources', () => {
  it('a standard (chord chart) never carries a melody; a head with a melody carries a pd source published 1930 or earlier', () => {
    for (const h of HEADS) {
      const l = h.licence;
      expect(['pd-worldwide', 'pd-folk', 'pd-us', 'chart-only'], h.id).toContain(l.kind);
      if (l.kind === 'chart-only') {
        expect(h.melody, `${h.id}: a standard never carries a melody`).toBeUndefined();
        expect(isStandard(h), h.id).toBe(true);
        expect(l.basis.length, h.id).toBeGreaterThan(5);
        if (l.pd) expect(l.pd.published, h.id).toBeLessThanOrEqual(1930);
        continue;
      }
      expect(h.melody, `${h.id}: a melody-less tune is a standard`).toBeTruthy();
      expect(l.published, h.id).toBeLessThanOrEqual(1930);
      expect(l.source.length, h.id).toBeGreaterThan(5);
      if (l.kind === 'pd-worldwide' || l.kind === 'pd-us') expect(l.composers.length, h.id).toBeGreaterThan(0);
      else expect(l.credit.length, h.id).toBeGreaterThan(0);
    }
    expect(HEADS.map((h) => h.id).filter((x) => /pending-owner/.test(JSON.stringify(HEADS.find((h) => h.id === x)))), 'no pending-owner ledger').toEqual([]);
  });
  it('every standard looks the same: a form whose sections add up to its chart, a style, a tempo, changes', () => {
    const standards = HEADS.filter(isStandard);
    expect(standards.length).toBeGreaterThanOrEqual(9);
    for (const h of standards) {
      expect(Object.keys(h).sort(), h.id).toEqual(['bpm', 'chords', 'feel', 'form', 'home', 'id', 'licence', 'sections', 'title']);
      expect(h.sections.reduce((a, x) => a + x.bars, 0), h.id).toBe(h.chords.split('|').length);
    }
  });
  it('the library: a tune carries a melody only from a source-tagged head or a songbook tune; a standard is chords only', () => {
    for (const t of REAL_TUNES) {
      const h = headById(t.id);
      if (h && isStandard(h)) expect(t.melody, `${t.id}: a standard never carries a melody`).toBeUndefined();
      if (!t.melody) continue;
      expect(t.rights.kind, t.id).toBe('pd-composition');
      if (t.melody.from === 'head') expect(headById(t.melody.id)?.melody, t.id).toBeTruthy();
      else expect(SONGBOOK.find((s) => s.id === t.melody!.id && !s.pattern), t.id).toBeTruthy();
    }
  });
  it('a US-public-domain standard head (pd-us) is linked from a verified record that carries its verification line, reads that record\'s chords, and is public domain today', () => {
    const pdUs = HEADS.filter((h) => h.licence.kind === 'pd-us');
    expect(pdUs.length).toBeGreaterThanOrEqual(2);
    for (const h of pdUs) {
      const rec = STANDARD_RECORDS.find((r) => r.melody?.headId === h.id);
      expect(rec, `${h.id}: a record links this head`).toBeTruthy();
      expect(rec!.id, h.id).toBe(h.id);
      expect(rec!.status, h.id).toBe('verified');
      expect(h.chords, h.id).toBe(chartText(rec!));
      expect(isUsPublicDomain(rec!.melody!.verification.firstPublished), h.id).toBe(true);
      expect(h.licence.kind === 'pd-us' && h.licence.published, h.id).toBe(rec!.melody!.verification.firstPublished);
    }
  });
  it('the exercises serve a melody only from a tune with a source', () => {
    for (const h of servedHeads()) expect(isStandard(h), h.id).toBe(false);
    expect(servedHeads().length).toBeGreaterThanOrEqual(7);
  });
  it('songbook and voice songs: pd ones carry a credit, app-written ones carry the owner-allowed tag, nothing else', () => {
    for (const s of SONGBOOK) {
      if (s.own) expect(s.source, s.id).toBe(ALLOWED);
      else expect(s.credit.length, s.id).toBeGreaterThan(0);
    }
    for (const s of VOICE_SONGS) {
      if (s.tier === 'own') expect(s.source, s.id).toBe(ALLOWED);
      else expect(s.credit.en.length, s.id).toBeGreaterThan(0);
    }
    // frozen counts at 2026-12-14: nothing new may be added
    expect(SONGBOOK.filter((s) => s.own).length).toBeLessThanOrEqual(7);
  });
  it('the gig items (k-gig, g-gig, b-gig) carry no melody: the tune levels play the changes only', () => {
    const fams = [...catalog(), ...guitarCatalog()].filter((f) => /^(k|g|b)-gig$/.test(f.id));
    expect(fams.length).toBe(3);
    for (const f of fams)
      for (const lv of f.levels)
        for (const d of levelDrills(lv, 'fifths-up')) {
          if (d.spec.kind !== 'gg-tune') continue;
          expect(d.goal.improv?.melody, d.itemId).toBeUndefined();
          expect(d.goal.improv?.cards ?? [], d.itemId).not.toContain('quote-head');
          if (f.id === 'k-gig') expect(d.notes.filter((n) => n.chordId === undefined && n.hand === 'L').length, d.itemId).toBe(0);
        }
  });
});
