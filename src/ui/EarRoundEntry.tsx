// The Ear promotion round's entry on the Ear course's Today (docs/SPEC-PROGRESS-MODEL.md v12.18 §3.3): the first area
// whose round is on offer (`earRoundOfferOf`: the highest ready tier, the cold rule, the item floor, the cooldown; a
// resume of this device's own round first) as the round card (`EarRoundCard`). Start opens the round (EarRound.tsx,
// loaded on demand); Later hides it until tomorrow (a declined round is re-offered on the next day the cold rule holds,
// never a miss). On mount it tidies this device's round records (`earRoundHousekeeping`: a round left by a crash is an
// abandonment; the 7-offerable-day close). Hidden until a round is on offer: never an empty card.

import { useEffect, useMemo, useRef, useState } from 'react';
import { EAR_AREAS, localDay, type EarArea, type EarRound, type RoundOffer } from '../engine/earLevel';
import { earRoundHousekeeping } from '../engine/earWriters';
import { earRoundOfferOf } from '../engine/progressView';
import { axisReaders, earRoundRow } from '../storage/axisRows';
import type { Progress } from '../storage/progress';
import type { Lang } from '../engine/levelLabel';
import { sourcesOf } from './courseProgress';
import { axisDeviceId, registerFromProgress } from './axisWriters';
import { EarRoundCard } from './LevelUp';
import { store } from './services';

const LATER_KEY = 'tt.earRoundLater';
function laterToday(): Set<string> {
  try {
    const x = JSON.parse(localStorage.getItem(LATER_KEY) ?? '{}') as { day?: string; ids?: string[] };
    return new Set(x.day === localDay(Date.now()) ? (x.ids ?? []) : []);
  } catch {
    return new Set();
  }
}
function markLater(id: string): void {
  try {
    localStorage.setItem(LATER_KEY, JSON.stringify({ day: localDay(Date.now()), ids: [...laterToday(), id] }));
  } catch {
    /* private window: offered again this session */
  }
}

/** The first Ear area with a round on offer (inside the Ear course only). */
export function earOfferNow(progress: Pick<Progress, 'drillItems' | 'vocal' | 'axisRows'>, skip: ReadonlySet<string> = new Set()): { area: EarArea; offer: RoundOffer } | null {
  registerFromProgress(progress);
  const src = sourcesOf(progress);
  const today = localDay(Date.now());
  for (const area of EAR_AREAS) {
    const offer = earRoundOfferOf(area, src, { inEarSession: true, today });
    if (offer.kind !== 'none' && offer.t !== null && !skip.has(`${area}:${offer.t}`)) return { area, offer };
  }
  return null;
}

/** §3.3 the round card on the Ear course's Today. */
export function EarRoundEntry({ progress, lang, onStart, onProgress }: { progress: Progress; lang: Lang; onStart: (area: EarArea, offer: RoundOffer) => void; onProgress: (p: Progress) => void }) {
  const [later, setLater] = useState(laterToday);
  const tidied = useRef(false);
  useEffect(() => {
    if (tidied.current) return;
    tidied.current = true;
    const rounds = axisReaders(progress.axisRows).rounds();
    const changed = earRoundHousekeeping(rounds, axisDeviceId(), { now: Date.now(), today: localDay(Date.now()), offerable: true });
    if (!changed.length) return;
    const byArea = new Map<EarArea, EarRound[]>();
    for (const r of changed) byArea.set(r.area, [...(byArea.get(r.area) ?? []), r]);
    void (async () => {
      let p: Progress | null = null;
      for (const [area, rs] of byArea) p = await store.recordAxisRows(earRoundRow(area, rs));
      if (p) onProgress(p);
    })();
  }, [progress.axisRows, onProgress]);
  const now = useMemo(() => earOfferNow(progress, later), [progress, later]);
  if (!now) return null;
  const id = `${now.area}:${now.offer.t}`;
  return (
    <EarRoundCard
      area={now.area}
      offer={now.offer}
      lang={lang}
      onStart={() => onStart(now.area, now.offer)}
      onLater={() => {
        markLater(id);
        setLater(laterToday());
      }}
    />
  );
}
