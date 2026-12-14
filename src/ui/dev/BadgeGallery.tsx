// Dev-only (#/dev/badges?lang=he|en&v=card|queue|shelf): SPEC-BADGES v14 (§12) on the real components, for screenshots —
// the session's one card for an event that crosses Expression Range I with a new axis (D22: one moment, the twin in
// "Also"), a queued card shown at a later quiet session end (its true date, §12.6), and the shelf with the v14 tiles and
// their "Next up" rows. The records are synthetic combination, constraint, slow and piece-variant items read by the one
// badge engine. Not in the app's flow.
import { useEffect, useMemo } from 'react';
import { emptyProgress, DEFAULT_SETTINGS } from '../../storage/progress';
import type { ItemState } from '../../engine/drills/types';
import { comboId, type ExprValue } from '../../engine/drills/expr';
import { STAGE_FAMILY } from '../../engine/improv/stageLadder';
import { CONSTRAINTS, axisVarName } from '../../engine/drills/variationAxes';
import { evaluateBadges } from '../../engine/badgeEngine';
import { setPieceStyles } from '../../engine/badgeCatalog';
import { cardPick, setItemNames, setPieceTitles, setRuleNames } from '../../engine/badgeText';
import { familyById } from '../../engine/drills/plan';
import type { FamilyId } from '../../engine/drills/types';
import { pickCard } from '../../engine/badgeMoment';
import { NO_SOCIAL, type EarnedBadge } from '../../engine/badgeTypes';
import { libraryItem } from '../../content/classicalLibrary';
import { BadgeCard } from '../BadgeCard';
import { BadgeShelf } from '../BadgeShelf';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const view = (q.get('v') ?? 'card') as 'card' | 'queue' | 'shelf';

setRuleNames((id, l) => (CONSTRAINTS.some((c) => c.id === id) ? axisVarName({ kind: 'con', id: id as (typeof CONSTRAINTS)[number]['id'] }, 0)[l] : undefined));
setPieceStyles((id) => libraryItem(id)?.style);
setPieceTitles((id, l) => libraryItem(id)?.title[l]);
setItemNames((f, l) => familyById(f as FamilyId)?.title[l]);

const DAY = 86400000;
const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString();
const BASE = 'scales:scale:0:RL:o2';
const V: Record<string, ExprValue> = {
  stacc: { axis: 'artic', value: 'staccato' },
  cresc: { axis: 'loud-shape', value: 'cresc', from: 'p' },
  swing: { axis: 'swing', value: 'triplet' },
  pedal: { axis: 'pedal', value: 'legato' },
  acc: { axis: 'accent', value: 'every-4' },
};
const rec = (id: string, at: string, bpm = 72, o: Partial<ItemState> = {}): ItemState =>
  ({ itemId: id, family: id.split(':')[0], key: 0, hands: 'RL', cleanBpm: bpm, goalBpm: bpm, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 3, last: at, history: [{ at, bpm, cv: 0 }], firstClean: { at, bpm }, ...o }) as ItemState;

function records(): ItemState[] {
  return [
    rec(BASE, ago(30), 100),
    rec(comboId(BASE, [V.stacc]), ago(20)),
    rec(comboId(BASE, [V.stacc, V.cresc]), ago(12), 66),
    // a 4-axis combination played, not yet clean: D09 III's "Next up"
    rec(comboId(BASE, [V.stacc, V.cresc, V.pedal, V.acc]), ago(2), 52, { cleanBpm: 0, firstClean: undefined }),
    rec(`${STAGE_FAMILY}:blues:0:RL:con-steps:con-density`, ago(8), 80),
    rec(`${BASE}:x-slow-40`, ago(6), 40),
    // today's take: the pedal joins staccato and the crescendo — the third axis (Expression Range I), a new axis and
    // a 3-axis combination (Combinations II) on ONE take: one moment (D22)
    rec(comboId(BASE, [V.stacc, V.cresc, V.pedal]), ago(0.02), 60),
    // and a swing feel on a classical piece, later today: its own event (First Variant, Swing Feel Study)
    rec('pv:minuet-g#A:x-swing-triplet', ago(0.01), 88),
  ];
}

export function BadgeGallery() {
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, []);
  const ev = useMemo(() => {
    const items = records();
    const p = { ...emptyProgress(), drillItems: Object.fromEntries(items.map((i) => [i.itemId, i])) };
    return evaluateBadges(p, { ...DEFAULT_SETTINGS, activeCourse: 'keys', courses: ['keys'] }, NO_SOCIAL, new Date());
  }, []);
  const by = (k: string) => ev.earned.find((e) => e.key === k);
  if (view === 'shelf') {
    const log = Object.fromEntries(ev.earned.map((e) => [e.key, e.at]));
    return (
      <main className="panel-screen" data-dev-badges="shelf" style={{ padding: 14 }}>
        <BadgeShelf lang={lang} log={log} ev={ev} course="keys" courses={['keys']} />
      </main>
    );
  }
  let pick: { badge: EarnedBadge; also: EarnedBadge[] } | null;
  if (view === 'queue') {
    // a later quiet session end: no candidate of its own, so the queue's highest priority cards (true dates)
    const queued = ['D09:keys#2', 'D10:keys#1', 'F23'].map(by).filter((x): x is EarnedBadge => !!x);
    pick = pickCard([], queued);
  } else {
    const ev0 = by('F22:pedal')?.ev;
    pick = cardPick(ev.earned.filter((e) => e.ev === ev0));
  }
  return (
    <main className="panel-screen" data-dev-badges={view} style={{ minHeight: '100vh' }}>
      {pick && <BadgeCard badge={pick.badge} also={pick.also} lang={lang} onDone={() => {}} />}
    </main>
  );
}
