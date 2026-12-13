// Dev-only (#/dev/keycards?lang=he|en): the By key grid with real-looking progress — closed rows, rows in progress, keys
// not started — for the card / dot / legend screenshots (owner 2026-12-13). Not in the app's flow.
import { useEffect, useMemo } from 'react';
import '../../engine/topics';
import { families, itemTargetBpm } from '../../engine/drills/plan';
import { buildKeyIndex } from '../../engine/drills/keyIndex';
import { keyMatrix } from '../../engine/drills/keyMatrix';
import type { Drill, DrillSettings, ItemState } from '../../engine/drills/types';
import type { FacetRole } from '../../engine/drills/keyFacet';
import { KeyGrid } from '../PracticeKeys';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';

const item = (d: Drill, closed: boolean): ItemState => {
  const bpm = Math.ceil(itemTargetBpm(d));
  return closed
    ? ({ itemId: d.itemId, family: d.spec.family, key: d.spec.key, hands: d.spec.hands, cleanBpm: bpm, goalBpm: bpm, streak: 3, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 3, last: '2026-12-12T10:00:00Z', history: [], passLog: ['2026-12-10T10:00:00Z', '2026-12-10T11:00:00Z', '2026-12-11T10:00:00Z'].map((at) => ({ at, bpm })), activeMs: 8000 } as unknown as ItemState)
    : ({ itemId: d.itemId, family: d.spec.family, key: d.spec.key, hands: d.spec.hands, cleanBpm: Math.round(bpm * 0.75), goalBpm: bpm, streak: 0, fails: 1, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0.9 }, takes: 4, last: '2026-12-12T10:00:00Z', history: [], passLog: [], activeMs: 60000 } as unknown as ItemState);
};

export function KeyCardsGallery() {
  useEffect(() => {
    const r = document.documentElement;
    r.lang = lang;
    r.dir = lang === 'he' ? 'rtl' : 'ltr';
  }, []);
  const { idx, items, cellsList, fams } = useMemo(() => {
    const fams = families('piano');
    const idx = buildKeyIndex(fams, 'fifths-up');
    const items: Record<string, ItemState> = {};
    const put = (root: number, roles: FacetRole[], closed: boolean, first = 1) => {
      for (const r of roles) for (const e of (idx.pages[root].major[r] ?? []).slice(0, first)) for (const d of e.drills) items[d.itemId] = item(d, closed);
    };
    // C: every row closed; G: scales + arpeggios closed, cadences played; D: scales played; F: patterns played
    put(0, ['scale', 'arpeggio', 'cadence', 'pattern', 'control'], true, 99);
    put(7, ['scale', 'arpeggio'], true, 99);
    put(7, ['cadence'], false);
    put(2, ['scale'], false);
    put(5, ['pattern', 'control'], false);
    const cellsList = keyMatrix(fams, 1, items, { groups: ['major'] });
    return { idx, items, cellsList, fams };
  }, []);
  void fams;
  const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as unknown as DrillSettings;
  return (
    <main className="page" style={{ maxWidth: 1100, margin: '0 auto', padding: 16 }}>
      <KeyGrid idx={idx} items={items} lang={lang} ds={ds} group="major" onGroup={() => {}} onKey={() => {}} general={null} matrix={{ cells: cellsList.length, closed: cellsList.filter((c) => c.need.s === 2).length, minutesLeft: 240, byKey: [], byRung: [], cellsList, perDay: 15, days: null }} />
    </main>
  );
}
