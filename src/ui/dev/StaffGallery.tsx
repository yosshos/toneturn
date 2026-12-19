// Dev-only (#/dev/staff?lang=he|en): the short lines the one score engine draws in question cards (LineScore through
// engine/notation/linePiece) — a lesson's shown line, an alto-clef line, a chord, a grand-staff chord with a silent left
// hand, a Rush note in the bass clef, a voice-leading chord pair. For screenshots; not in the app's flow.
import { LineScore } from '../ScoreView';
import type { StaffLine, LineClef } from '../../engine/notation/linePiece';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const he = lang === 'he';

type Case = { title: { he: string; en: string }; cls: string; lines: (StaffLine & { clef?: LineClef })[] };
const CASES: Case[] = [
  { title: { he: 'שורה בשיעור (רה מז׳ור, תיבות)', en: 'Lesson line (D major, bar lines)' }, cls: 'choice-show', lines: [{ notes: [62, 64, 66, 67, 69, 71, 73, 74], durs: [1, 1, 1, 1, 0.5, 0.5, 1, 2], keyPc: { letter: 'D', acc: 0 }, meter: 4 }] },
  { title: { he: 'מפתח אלט', en: 'Alto clef' }, cls: 'choice-show', lines: [{ notes: [60, 62, 64, 55], keyPc: null, clef: 'alto' }] },
  { title: { he: 'אקורד', en: 'Chord' }, cls: 'place-given', lines: [{ notes: [58, 62, 65, 69], chord: true, keyPc: { letter: 'B', acc: -1 } }] },
  { title: { he: 'חמשה כפולה', en: 'Grand staff' }, cls: 'place-given', lines: [{ notes: [43, 50, 64, 67, 71], grand: true, keyPc: null }] },
  { title: { he: 'חמשה כפולה, יד שמאל שקטה', en: 'Grand staff, left hand silent' }, cls: 'place-given', lines: [{ notes: [60, 64, 67], grand: true, keyPc: null }] },
  { title: { he: 'תו במפתח בס', en: 'A note in the bass clef' }, cls: 'rush-pic', lines: [{ notes: [41], keyPc: { letter: 'E', acc: -1 }, clef: 'bass' }] },
  { title: { he: 'הובלת קולות', en: 'Voice leading' }, cls: 'vl-first', lines: [{ notes: [64, 67, 71], chord: true, keyPc: null, clef: 'treble' }, { notes: [48, 55], chord: true, keyPc: null, clef: 'bass' }] },
];

export function StaffGallery() {
  return (
    <div dir={he ? 'rtl' : 'ltr'} lang={lang} style={{ padding: 12, display: 'grid', gap: 14, maxWidth: 900, margin: '0 auto' }} className="lesson">
      {CASES.map((c, i) => (
        <section key={i} className="stage question" style={{ display: 'grid', gap: 4 }}>
          <h3 style={{ margin: 0, fontSize: '0.95rem' }}>{c.title[lang]}</h3>
          <div className={c.cls} dir="ltr">
            {c.lines.map((l, k) => (
              <LineScore key={k} line={l} lang={lang} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
