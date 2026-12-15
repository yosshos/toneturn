// Dev-only (#/dev/variants?lang=he|en&screen=page|take|report): SPEC-LEVELS-BY-COMBINATION §6.4–§6.6 on the real Minuet in
// G (BWV Anh. 114) — the learned page (the learned line, the engine's offer, the Variants row with staccato filled and a
// crescendo ring, What next), the variant take (swing feel · ♩66 start) and its report from a synthetic clean swung take
// graded by the shared engine. The real components; for screenshots (mockup docs/mock-piece-variants.html). Not in the
// app's flow.
import { useEffect, useState } from 'react';
import { libraryFor, loadLibraryPiece } from '../../content/classicalLibrary';
import { analyzeTake, expTimeMs } from '../../engine/drills/analyze';
import type { ItemState, PlayedNote, TakeMetrics } from '../../engine/drills/types';
import type { Piece } from '../../engine/piece/score';
import { pieceVariantOffer, playedVariants, pvId, variantDrill, type VariantOffer, type VariantPiece } from '../../engine/piece/pieceVariants';
import { LearnedLine, VariantHistory, VariantOfferCard, VariantTake } from '../PieceVariants';
import { PieceNextCard } from '../PieceDone';
import { Icon } from '../icons';
import { TitleText } from '../BidiText';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const screen = q.get('screen') === 'take' ? 'take' : q.get('screen') === 'report' ? 'report' : 'page';
const ID = 'minuet-g-anh114';
const DAY = (d: number) => new Date(Date.UTC(2026, 11, d, 10)).toISOString();
const rec = (id: string, o: Partial<ItemState>): ItemState => ({ itemId: id, family: 'pv', key: 0, hands: 'RL', cleanBpm: 0, goalBpm: 0, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 1, last: DAY(13), history: [], passLog: [], ...o }) as ItemState;
const STAC = pvId(ID, 0, 7, [{ axis: 'artic', value: 'staccato' }]);
const CRESC = pvId(ID, 0, 7, [{ axis: 'loud-shape', value: 'cresc', from: 'p' }]);
const ITEMS: Record<string, ItemState> = {
  [STAC]: rec(STAC, { takes: 5, cleanBpm: 112, history: [{ at: DAY(12), bpm: 110, cv: 0 }, { at: DAY(13), bpm: 112, cv: 0 }] }),
  [CRESC]: rec(CRESC, { takes: 2, cleanBpm: 70, history: [{ at: DAY(14), bpm: 70, cv: 0 }] }),
  // the owner's case: swing (Time · Subdivision) the weakest measured axis, staccato strong
  'scales:scale:0:RL:o2:x-swing-triplet': { ...rec('scales:scale:0:RL:o2:x-swing-triplet', {}), family: 'scales' as ItemState['family'], ax: { 'x:swing-triplet': [1, 4] } },
};
const W = { subdivision: 1, articulation: 6, dynamics: 4, balance: 2, pulse: 2, pedal: 0 };

export function VariantGallery() {
  const [p, setP] = useState<Piece | null>(null);
  const item = libraryFor('piano').find((x) => x.id === ID)!;
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    void loadLibraryPiece(item, lang).then(setP);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return null;
  const vp: VariantPiece = { key: ID, piece: p, style: item.style, timing: item.timing, technique: item.technique, learned: true, target: 112, learnedBpm: 112 };
  const offers = pieceVariantOffer(vp, { W, items: ITEMS, mic: false, midi: true, now: Date.now() });
  const title = item.title[lang];
  if (screen !== 'page') {
    const o: VariantOffer = offers.find((x) => x.id === 'V-swing')!;
    const d = variantDrill(vp, o)!;
    let last: TakeMetrics | null = null;
    if (screen === 'report') {
      const ns = [...d.notes].sort((a, b) => a.beat - b.beat);
      const played: PlayedNote[] = ns.map((n) => {
        const on = expTimeMs(d, n.beat, o.bpm);
        return { pitch: n.pitch, on, off: on + (expTimeMs(d, n.beat + n.dur, o.bpm) - on) * 0.9, vel: n.hand === 'R' ? 70 : 52 };
      });
      last = analyzeTake(d, o.bpm, played);
    }
    return <VariantTake lang={lang} title={title} piece={p} drill={d} offer={o} onBack={() => {}} onTake={() => {}} last={last} />;
  }
  const he = lang === 'he';
  const next = libraryFor('piano')
    .filter((it) => it.type === 'piece' && it.level >= 1 && it.level <= 2 && !it.id.startsWith('minuet-g'))
    .slice(0, 2)
    .map((it) => ({ id: it.id, title: it.title, composer: it.composer, composerKey: it.composerKey, level: it.level, why: { shared: [], fills: [], step: it.level > item.level ? 1 : 0 } as never }));
  return (
    <main className="panel-screen pieces pc-practice" data-dev-variants={lang} dir={he ? 'rtl' : 'ltr'} style={{ padding: innerWidth >= 900 ? '16px 28px' : '8px 12px' }}>
      <header className="screen-head">
        <button className="icon-btn" aria-label="back">
          <Icon k="back" />
        </button>
        <div className="pc-title">
          <h1 dir="auto" className="fit-title">
            <TitleText text={title} />
          </h1>
          <div className="pc-meta" dir={he ? 'rtl' : 'ltr'}>
            <span className="pc-meta-row">
              <span className="pc-composer">{item.composer[lang]}</span>
              <span className="pc-cat">
                <bdi dir="ltr">BWV Anh. 114</bdi>
              </span>
            </span>
          </div>
        </div>
      </header>
      <div className="pv-learned-cols" data-pv-learned-page="1">
        <div className="pv-col-main">
          <LearnedLine tempo={112} at={DAY(12)} lang={lang} />
          <VariantOfferCard offers={offers} pieceKey={`gallery-${Date.now()}`} lang={lang} onPlay={() => {}} />
          <VariantHistory played={playedVariants(ITEMS, ID, 112)} lang={lang} />
        </div>
        <div className="pv-col-side">
          <PieceNextCard next={next} lang={lang} onOpen={() => {}} />
        </div>
      </div>
    </main>
  );
}
