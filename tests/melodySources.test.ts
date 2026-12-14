// Every content item that carries a melody has a source tag: pd (public domain, publication year <= 1930 and a source),
// owner-allowed-2026-11-27 (the songbook's 7 originals and the voice course's practice melodies, one vocal element each),
// pending-owner (the 5 heads, a CLOSED ledger awaiting an owner question), pattern (generated from the chords, not a
// tune) or user-upload. No other app-written melody may appear. Owner rules: no Claude-composed demos, backing tracks
// or AI band; public domain under US law.
import { describe, expect, it } from 'vitest';
import { HEADS } from '../src/content/heads';
import { SONGBOOK } from '../src/content/songbook';
import { VOICE_SONGS } from '../src/content/voiceSongs';
import { levelDrills } from '../src/engine/drills/plan';
import { catalog } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';

const PENDING_OWNER = ['corner-bench', 'long-way-round', 'back-porch', 'night-ferry', 'quiet-hours'];
const ALLOWED = 'owner-allowed-2026-11-27';

describe('melody sources', () => {
  it('every head with a melody is pd (<= 1930, a source), a pattern, or on the closed pending-owner ledger', () => {
    const pending = HEADS.filter((h) => h.melody && h.licence.kind === 'original');
    expect(pending.map((h) => h.id)).toEqual(PENDING_OWNER);
    for (const h of pending) expect(h.licence.kind === 'original' && h.licence.tag, h.id).toBe('pending-owner');
    for (const h of HEADS) {
      if (h.licence.kind !== 'pd-worldwide') continue;
      expect(h.licence.composers.length, h.id).toBeGreaterThan(0);
      expect(h.licence.published, h.id).toBeLessThanOrEqual(1930);
      expect(h.licence.source.length, h.id).toBeGreaterThan(5);
    }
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
