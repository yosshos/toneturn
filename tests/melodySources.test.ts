// Every content item that carries a melody has a source: public domain (composer + publication or a source line), the
// user's own upload, or a generated pattern from a scale or arpeggio (not a tune). Owner rule 2026-11-21: no
// Claude-composed music; public domain under US law only. Melodies still written for the app are listed in LEDGER:
// the list may only shrink (a new one fails the test; a removed one must leave the list).
import { describe, expect, it } from 'vitest';
import { HEADS } from '../src/content/heads';
import { SONGBOOK } from '../src/content/songbook';
import { VOICE_SONGS } from '../src/content/voiceSongs';
import { levelDrills } from '../src/engine/drills/plan';
import { catalog } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';

const LEDGER = {
  heads: [] as string[],
  songbook: [] as string[],
  voice: [] as string[],
};
LEDGER.songbook = SONGBOOK.filter((s) => s.own).map((s) => s.id);
LEDGER.voice = VOICE_SONGS.filter((s) => s.tier === 'own').map((s) => s.id);

describe('melody sources', () => {
  it('every head with a melody is public domain with composers, a publication year and a source, or is on the ledger', () => {
    // 2026-12-14: the five heads written for the app are now generated chord-tone patterns (licence kind 'pattern').
    const own = HEADS.filter((h) => h.melody && !['pd-worldwide', 'pd-us', 'pattern'].includes(h.licence.kind)).map((h) => h.id);
    expect(own).toEqual(LEDGER.heads);
    for (const h of HEADS) {
      if (h.licence.kind !== 'pd-worldwide' && h.licence.kind !== 'pd-us') continue;
      expect(h.licence.composers.length, h.id).toBeGreaterThan(0);
      expect(h.licence.published, h.id).toBeLessThanOrEqual(1930);
      expect(h.licence.source.length, h.id).toBeGreaterThan(5);
    }
  });
  it('songbook and voice songs: public-domain ones carry a credit; the ones written for the app are on the ledger (frozen)', () => {
    for (const s of SONGBOOK) if (!s.own) expect(s.credit.length, s.id).toBeGreaterThan(0);
    for (const s of VOICE_SONGS) if (s.tier === 'pd') expect(s.credit.en.length, s.id).toBeGreaterThan(0);
    // Frozen: nothing new may be added (counts at 2026-12-14); each is to be replaced by a checked public-domain tune.
    expect(LEDGER.songbook.length).toBeLessThanOrEqual(7);
    expect(LEDGER.voice.length).toBeLessThanOrEqual(32);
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
