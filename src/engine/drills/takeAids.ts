// Owner 2026-12-22 (the ONE rule of a passage's aids, every module and every presentation mode): every passage a learner is
// asked to play can be HEARD (Listen) and SHOWN AS NOTES (Show notes) — the staff, the keyboard diagram, the bare name, the
// chord symbols, by ear, from memory; in the level test, drills, the daily workout, the key session, by topic and rounds.
// Measurement stays honest, and is said before the press (one short line by the button), never applied silently:
//   • a take that measures READING (a sight take; a level-test Reading probe) is not counted for reading once Listen is pressed;
//   • a take that measures the EAR (the ear mode; a level-test By-ear probe) is not counted for the ear once the notes are shown;
//   • a take from MEMORY is not counted as memory once it is heard or shown.
// It still counts for what it honestly shows (a known-page take). Pure: the hosts (Drills.tsx run and ProbeTake) and the
// renderers (DrillScore, KeysDiagram cards, DrillTake's Listen) all read it; no host decides an aid by itself.

import type { Drill } from './types';
import type { Mode } from '../presentationMode';
import type { Channel } from './channel';
import { chartOnlyHidden } from './channel';

/** What a take measures beyond playing it (null: nothing an aid can spoil). */
export type Measured = 'reading' | 'ear' | 'memory' | null;

/** The aids a take offers and what each costs it (null = free). */
export interface TakeAids {
  /** Listen (DrillTake's HearButton). The ear mode's own card is its Listen (Hear again), so it is false there. */
  listen: boolean;
  listenCosts: Measured;
  /** Show notes: every mode that does not already show the staff. */
  show: boolean;
  showCosts: Measured;
}

/** What a practice take measures, from its mode and its channel (channelPlan.ts channelOfMode). */
export function measuredOf(mode: Mode, channel: Channel | null): Measured {
  if (mode === 'memory') return 'memory';
  if (mode === 'ear' || channel === 'ear-fresh') return 'ear';
  if (channel === 'page-sight') return 'reading';
  return null;
}

/** What a level-test probe measures: its unit's channel (Reading / By ear), else its mode. */
export function probeMeasured(unitChannel: 'reading' | 'byear' | null | undefined, mode: Mode): Measured {
  if (unitChannel === 'reading') return 'reading';
  if (unitChannel === 'byear' || mode === 'ear') return 'ear';
  return mode === 'memory' ? 'memory' : null;
}

/** The ONE rule: which aids a take offers and what they cost. A take with nothing written to hear or show (the bars only:
 *  an improvisation over a chart, chartOnlyHidden) has neither. */
export function takeAids(d: Pick<Drill, 'modes' | 'reveal' | 'show' | 'listen' | 'phrase'>, mode: Mode, measured: Measured): TakeAids {
  const nothing = chartOnlyHidden(d);
  return {
    listen: !nothing && mode !== 'ear',
    listenCosts: measured === 'reading' || measured === 'memory' ? measured : null,
    show: !nothing && mode !== 'staff',
    showCosts: measured === 'ear' || measured === 'memory' ? measured : null,
  };
}

/** The take's channel after the aids used: a sight take heard first is a known-page take; an ear or memory take whose
 *  notes were shown is a known-page take; a memory take heard first is a known ear take. Otherwise unchanged. */
export function channelAfterAids(ch: Channel, used: { heard?: boolean; shown?: boolean }): Channel {
  if (used.shown && (ch === 'ear-fresh' || ch === 'ear-known' || ch === 'unaided')) return 'page-known';
  if (used.heard && ch === 'page-sight') return 'page-known';
  if (used.heard && ch === 'unaided') return 'ear-known';
  return ch;
}

/** A level-test probe does not count for its unit when the aid used spoils what the unit measures. */
export function probeAidVoids(unitChannel: 'reading' | 'byear' | null | undefined, used: { heard?: boolean; shown?: boolean }): boolean {
  return (unitChannel === 'reading' && !!used.heard) || (unitChannel === 'byear' && !!used.shown);
}

/** The one short line said by the button before the press (null: the aid is free). */
export function aidCostLine(cost: Measured, aid: 'listen' | 'show', lang: 'en' | 'he'): string | null {
  if (!cost) return null;
  const what = { reading: ['reading', 'לקריאה'], ear: ['your ear', 'לשמיעה'], memory: ['memory', 'לזיכרון'] }[cost];
  const he = lang === 'he';
  const lead = aid === 'listen' ? (he ? 'אחרי האזנה' : 'After Listen') : he ? 'אחרי הצגת התווים' : 'After Show notes';
  return he ? `${lead}, הניגון לא נספר ${what[1]}.` : `${lead}, this take does not count for ${what[0]}.`;
}
