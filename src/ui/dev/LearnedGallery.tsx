// Dev-only (#/dev/learned?lang=he|en&n=3&credit=1&next=0|1&kept=0|1): the piece coach's learned screen (PieceDone) on a real
// library piece (Clementi Op. 36 No. 1 i) with the real "What next" picks (engine/piece/whatNext.ts over the piano library) and the
// credit card, inside the practice screen's own frame (the head and the stage-strip row). The real components; for screenshots and
// the one-screen fit check at 320 x 640 and 390 x 844 (e2e/pieceLearnedFit.spec.ts). Not in the app's flow.
import { useEffect, useState, type ReactNode } from 'react';
import { libraryFor, loadLibraryPiece } from '../../content/classicalLibrary';
import type { ItemState } from '../../engine/drills/types';
import { pieceVariantOffer, type VariantPiece } from '../../engine/piece/pieceVariants';
import { VariantOfferCard } from '../PieceVariants';
import { whatNextPieces } from '../../engine/piece/whatNext';
import type { CreditCard } from '../../engine/piece/creditCard';
import { PieceDone, type PieceDoneNext } from '../PieceDone';
import { Icon } from '../icons';
import { IconButton } from '../kit';
import { TitleText } from '../BidiText';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const N = Math.max(0, Math.min(3, Number(q.get('n') ?? 3)));
const ID = 'clementi-36-1-i';

const W = { subdivision: 1, articulation: 6, dynamics: 4, balance: 2, pulse: 2, pedal: 0 };
/** &offer=1: the real variant offer card (the coach's next step) above What next, from the real Minuet (as #/dev/variants). */
function useOffer(on: boolean): ReactNode {
  const [node, setNode] = useState<ReactNode>(null);
  useEffect(() => {
    if (!on) return;
    const it = libraryFor('piano').find((x) => x.id === 'minuet-g-anh114')!;
    void loadLibraryPiece(it, lang).then((piece) => {
      const vp: VariantPiece = { key: it.id, piece, style: it.style, timing: it.timing, technique: it.technique, learned: true, target: 112, learnedBpm: 112 };
      const items: Record<string, ItemState> = {};
      const offers = pieceVariantOffer(vp, { W, items, mic: false, midi: true, now: Date.now() });
      setNode(<VariantOfferCard offers={offers} pieceKey={`gallery-${Date.now()}`} lang={lang} onPlay={() => {}} />);
    });
  }, [on]);
  return node;
}

export function LearnedGallery() {
  const offer = useOffer(q.get('offer') === '1');
  if (q.get('offer') === '1' && !offer) return null;
  const he = lang === 'he';
  document.documentElement.dir = he ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
  const lib = libraryFor('piano');
  const item = lib.find((x) => x.id === ID)!;
  const picks = whatNextPieces({ just: item, level: null, library: lib, learned: new Set([ID]) }).slice(0, N);
  const next: PieceDoneNext[] = picks.flatMap((n) => {
    const it = lib.find((x) => x.id === n.id);
    return it ? [{ id: n.id, title: it.title, composer: it.composer, composerKey: it.composerKey, level: n.level, why: n.why }] : [];
  });
  const below = q.get('next') === '1';
  const credit: CreditCard | null =
    q.get('credit') === '0'
      ? null
      : { ev: { tempo: 120, target: 120, acc: 97, level: below ? 1 : 2, slower: false }, at: null, own: 2, next: below ? [{ bpm: 120, acc: 100 }, { bpm: 120, acc: 95 }] : [] };
  return (
    <main className="panel-screen pieces pc-practice" data-dev-learned={lang} dir={he ? 'rtl' : 'ltr'}>
      <header className="screen-head">
        <IconButton icon={<Icon k="back" />} label="back" />
        <div className="pc-title">
          <h1 dir="auto" className="fit-title">
            <TitleText text={item.title[lang]} />
          </h1>
          <div className="pc-meta" dir={he ? 'rtl' : 'ltr'}>
            <span className="pc-meta-row">
              <span className="pc-composer">{item.composer[lang]}</span>
              <span className="pc-cat">
                <bdi dir="ltr">Op. 36 No. 1</bdi>
              </span>
            </span>
          </div>
        </div>
      </header>
      {/* the practice screen's stage-strip row, as on the real screen (its height at 320 px) */}
      <div className="pc-striprow">
        <p className="pc-rep pc-rep-in">{he ? 'ריצות מלאות 8/10' : 'Full runs 8/10'}</p>
        <p className="pc-rep pc-rep-in">{he ? 'בלמידה' : 'Learning'}</p>
      </div>
      <PieceDone
        lang={lang}
        title={item.title[lang]}
        composer={item.composer[lang]}
        tempo={120}
        target={120}
        credit={credit}
        next={next}
        variants={offer}
        kept={q.get('kept') === '1'}
        onOpen={() => {}}
        onKeep={() => {}}
        onContinue={() => {}}
        onSummary={q.get('summary') === '0' ? undefined : () => {}}
      />
    </main>
  );
}
