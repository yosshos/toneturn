// Dev-only (#/dev/round?v=offer|pick|folded|failed|retry&lang=he|en): the promotion round as an exam (owner decision 2026-12-20) for
// screenshots — the round offered the same session once ready (its brief), a round folded into the next session (the
// take's brief line "These first takes are your Level n check"), and a failed round: its end card (what missed, when the
// check comes back) and the Skill map section with the wait and the items the retry tests; the retry's brief (what it
// tests, and when the next try would come should it miss: owner 2026-12-21, the growing wait). Real components and real
// drills; only the round state is built here.
import { useEffect } from 'react';
import { familyById, levelDrills } from '../../engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type Drill, type FamilyId } from '../../engine/drills/types';
import { taskBriefOf } from '../../engine/drills/taskBrief';
import { lw } from '../../engine/levelLabel';
import type { RoundCand, RoundItem } from '../../engine/roundPlan';
import type { RoundRecord } from '../../engine/promotion';
import type { AreaRow, RoundPoolCand } from '../../engine/progressView';
import { RoundBriefCard, RoundEndCard, RoundScreen } from '../RoundBrief';
import { BriefCard } from '../TaskBrief';
import { AreaLine, RetryItemsLine, roundWords } from '../SkillMap';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const v = q.get('v') ?? 'offer';

const drillOf = (fam: string, lv: number, key = 0): Drill => {
  const ds = levelDrills(familyById(fam as FamilyId)!.levels[lv], DEFAULT_DRILL_SETTINGS.keyOrder);
  return ds.find((d) => d.spec.key === key) ?? ds[0];
};
const item = (fam: string, lv: number, key: number, tier: number): Extract<RoundItem, { kind: 'drill' }> => {
  const d = drillOf(fam, lv, key);
  const id = familyById(fam as FamilyId)!.levels[lv].id;
  return { kind: 'drill', levelId: id, exerciseId: id, tier, key: d.spec.key, bpm: d.spec.tempo ?? 80, itemId: d.itemId, drill: d };
};

export function RoundGallery() {
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, []);
  const items = [item('scales', 5, 7, 3), item('arpeggios', 4, 2, 3), item('fingers', 6, 0, 4)];
  const cand: RoundCand = { course: 'keys', area: 'technique', t: 3, kind: 'cold-takes', refresh: false, items, spares: [], leadIn: null, minutes: 3 };
  const at = Date.parse('2026-12-20T18:00:00Z');
  const record: RoundRecord = {
    id: 'dev:keys:technique:x', course: 'keys', area: 'technique', t: 3, kind: 'cold-takes', deviceId: 'dev', startedAt: at, status: 'failed', retry: false, shown: true, v: 1,
    items: items.map((x) => x.exerciseId),
    takes: [
      { exerciseId: items[0].exerciseId, key: items[0].key, verdict: 'clean', tier: 3, at: at + 60_000 },
      { exerciseId: items[1].exerciseId, key: items[1].key, verdict: 'not', tier: 3, at: at + 120_000, meas: { bpm: items[1].bpm, target: items[1].bpm, got: { en: '8 of 10 notes right', he: '8 מתוך 10 צלילים נכונים' }, aim: { en: 'all 10', he: 'כל ה־10' } } },
      { exerciseId: items[2].exerciseId, key: items[2].key, verdict: 'almost', tier: 4, at: at + 180_000 },
    ],
  };
  const pool: RoundPoolCand[] = items.map((x) => ({ exerciseId: x.exerciseId, tier: x.tier, key: x.key, last: null, levelId: x.levelId, family: String(x.drill.spec.family), drill: x.drill, bpm: x.bpm, exLast: null }) as unknown as RoundPoolCand);
  const row = {
    course: 'keys', area: 'technique', level: 2, top: 8, status: 'ranked', placed: null, counted: true, provisional: false, basis: 'rank',
    bar: { next: 3, have: 3, need: 3, into: 0.9, missing: ['round'] },
    round: { tier: 3, kind: 'cold-takes', retryIn: 2, pool: { cands: pool, keyed: true, band: false }, retry: { of: record.id, kind: 'cold-takes', retest: true, pending: [], kept: [record.takes[0]], failed: [items[1].exerciseId, items[2].exerciseId], keys: { [items[1].exerciseId]: items[1].key, [items[2].exerciseId]: items[2].key } } },
  } as unknown as AreaRow;
  const he = lang === 'he';
  // the folded round's first take: the take screen's brief, with the run header's step and the fold line
  const d0 = items[0].drill;
  const stepped: Drill = { ...d0, title: { en: `${lw('roundTake', 'en', { n: 1, m: 3 })} · ${d0.title.en}`, he: `${lw('roundTake', 'he', { n: 1, m: 3 })} · ${d0.title.he}` } };
  const folded = taskBriefOf(d0, { bpm: items[0].bpm, why: { en: lw('roundFolded', 'en', { n: 3 }), he: lw('roundFolded', 'he', { n: 3 }) } });
  return (
    <main className="k-skills" dir={he ? 'rtl' : 'ltr'} style={{ padding: 12, display: 'grid', gap: 12, maxWidth: 1180, margin: '0 auto', background: 'var(--bg)', color: 'var(--ink)', minHeight: '100vh', alignContent: 'start' }}>
      {v === 'offer' && (
        <RoundScreen lang={lang}>
          <RoundBriefCard cand={cand} line="roundBriefCold" lang={lang} onStart={() => {}} onLater={() => {}} />
        </RoundScreen>
      )}
      {v === 'pick' && (
        <RoundScreen lang={lang}>
          <RoundBriefCard cand={{ ...cand, leadIn: item('scales', 3, 0, 3) }} line="roundBriefPick" lang={lang} onStart={() => {}} onLater={() => {}} />
        </RoundScreen>
      )}
      {v === 'folded' && (
        <div data-dev-folded="1" style={{ display: 'grid', gap: 8 }}>
          <p className="run-title" style={{ margin: 0, fontWeight: 700 }}>
            {stepped.title[lang]}
          </p>
          <BriefCard brief={folded} lang={lang} />
        </div>
      )}
      {v === 'retry' && (
        <RoundScreen lang={lang}>
          <RoundBriefCard cand={{ ...cand, items: items.slice(1), kept: [record.takes[0]], nextWait: 3 }} line="roundBriefRetry" lang={lang} onStart={() => {}} onLater={() => {}} />
        </RoundScreen>
      )}
      {v === 'failed' && (
        <>
          <RoundEndCard cand={cand} status="failed" lang={lang} onContinue={() => {}} record={record} retryIn={2} />
          <div className="skillmap k-skills">
            <div className="k-rows sm-areas" role="list">
              <details className="sm-area" role="listitem" open data-area-row="technique">
                <summary>
                  <AreaLine a={row} lang={lang} />
                </summary>
                <div className="sm-more">
                  {/* as the Skill map: while the wait runs, the summary line alone says when the check comes back */}
                  {!row.round!.retryIn && (
                    <p className="sm-def" data-section-round="technique">
                      {roundWords(row.round!, 3, lang)}
                    </p>
                  )}
                  <RetryItemsLine round={row.round!} lang={lang} />
                </div>
              </details>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
