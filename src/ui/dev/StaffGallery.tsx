// Dev-only (#/dev/staff?lang=he|en): the short lines the one score engine draws in question cards (LineScore through
// engine/notation/linePiece) — a lesson's shown line, an alto-clef line, a chord, a grand-staff chord with a silent left
// hand, a Rush note in the bass clef, a voice-leading chord pair; and a rhythm lesson's percussion lines (RhythmScore: real
// triplets, a 5:4, 6/8, a cell alone, the playhead). For screenshots; not in the app's flow.
import { LineScore } from '../ScoreView';
import { RhythmScore } from '../RhythmScore';
import type { Rhythm } from '../../engine/rhythm';
import type { StaffLine, LineClef } from '../../engine/notation/linePiece';
import type { NoteMark } from '../../engine/noteMarks';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const he = lang === 'he';

type Extra = { labels?: string[]; marks?: NoteMark[]; now?: number; timeSig?: boolean; played?: (number | null)[]; spacing?: number };
type Case = { title: { he: string; en: string }; cls: string; lines: (StaffLine & { clef?: LineClef } & Extra)[] };
const CASES: Case[] = [
  { title: { he: 'שורה בשיעור (רה מז׳ור, תיבות)', en: 'Lesson line (D major, bar lines)' }, cls: 'choice-show', lines: [{ notes: [62, 64, 66, 67, 69, 71, 73, 74], durs: [1, 1, 1, 1, 0.5, 0.5, 1, 2], keyPc: { letter: 'D', acc: 0 }, meter: 4 }] },
  { title: { he: 'מפתח אלט', en: 'Alto clef' }, cls: 'choice-show', lines: [{ notes: [60, 62, 64, 55], keyPc: null, clef: 'alto' }] },
  { title: { he: 'אקורד', en: 'Chord' }, cls: 'place-given', lines: [{ notes: [58, 62, 65, 69], chord: true, keyPc: { letter: 'B', acc: -1 } }] },
  { title: { he: 'חמשה כפולה', en: 'Grand staff' }, cls: 'place-given', lines: [{ notes: [43, 50, 64, 67, 71], grand: true, keyPc: null }] },
  { title: { he: 'חמשה כפולה, יד שמאל שקטה', en: 'Grand staff, left hand silent' }, cls: 'place-given', lines: [{ notes: [60, 64, 67], grand: true, keyPc: null }] },
  { title: { he: 'תו במפתח בס', en: 'A note in the bass clef' }, cls: 'rush-pic', lines: [{ notes: [41], keyPc: { letter: 'E', acc: -1 }, clef: 'bass' }] },
  { title: { he: 'שמות תווים ותוצאה', en: 'Note names and result' }, cls: 'note-views', lines: [{ notes: [60, 64, 67, 72], keyPc: null, labels: ['C', 'E', 'G', 'C'], marks: ['ok', 'wrong', 'ok', 'missed'] }] },
  { title: { he: 'משפט עם מספרי צלילים', en: 'Phrase with note numbers' }, cls: 'tx-staff', lines: [{ notes: [67, 69, 71, 74, 72, 71, 69, 67], durs: [0.5, 0.5, 1, 1, 0.5, 0.5, 1, 3], keyPc: null, meter: 4, labels: ['5', '6', '7', '2', '1', '7', '6', '5'], marks: ['ok', 'ok', 'wrong', 'ok', 'ok', 'ok', 'missed', 'ok'] }] },
  { title: { he: 'דף שירה (הפסקות, ליגטורה)', en: 'Song sheet (rests, tie)' }, cls: 'vt-sheet-line', lines: [{ notes: [65, 67, 69, 0, 69, 69, 70, 72], durs: [1, 1, 1, 1, 2, 1, 0.5, 0.5], rests: [false, false, false, true, false, false, false, false], ties: [false, false, false, false, true, false, false, false], keyPc: { letter: 'F', acc: 0 }, meter: 4, timeSig: true }] },
  { title: { he: 'קריאה רצה (סמן, תו שגוי)', en: 'Reading run (cursor, wrong note)' }, cls: 'bg-staff', lines: [{ notes: [60, 62, 64, 65, 67, 65, 64, 62], keyPc: null, meter: 4, timeSig: true, spacing: 26, now: 5.5, marks: ['ok', 'ok', 'wrong', 'ok', 'ok', undefined, undefined, undefined], played: [null, null, 65, null, null, null, null, null] }] },
  { title: { he: 'הובלת קולות', en: 'Voice leading' }, cls: 'vl-first', lines: [{ notes: [64, 67, 71], chord: true, keyPc: null, clef: 'treble' }, { notes: [48, 55], chord: true, keyPc: null, clef: 'bass' }] },
];

// a rhythm lesson's lines (RhythmScore: the percussion staff, real tuplets), as the lesson shows them
type RCase = { title: { he: string; en: string }; rhythm: Rhythm; compact?: boolean; bare?: boolean; now?: number };
const RCASES: RCase[] = [
  { title: { he: 'טריולות (שמיניות ורבעים)', en: 'Triplets (eighths and quarters)' }, rhythm: { beatsPerBar: 4, bars: 2, cells: ['q', 'trip', 'ee', 'q', 'qtrip', 'h'] } },
  { title: { he: 'קריאה רצה (סמן)', en: 'Reading run (playhead)' }, rhythm: { beatsPerBar: 4, bars: 1, cells: ['ee', 'trip', 'qr', 'q'] }, compact: true, now: 2.5 },
  { title: { he: 'מקצב צולב 5:4', en: 'Cross-rhythm 5:4' }, rhythm: { beatsPerBar: 4, bars: 1, cells: ['q5'] }, compact: true },
  { title: { he: 'שש־שמיניות, הפסקות', en: '6/8 with rests' }, rhythm: { beatsPerBar: 3, bars: 2, meter: '6/8', cells: ['eee', 'dq', 'qe', 'dqr'] } },
  { title: { he: 'שש־עשריות וסווינג', en: 'Sixteenths and swing' }, rhythm: { beatsPerBar: 4, bars: 1, swing: true, cells: ['ssss', 'es', 'ee', 'se'] } },
  { title: { he: 'תא בודד (כפתור)', en: 'A cell alone (button)' }, rhythm: { beatsPerBar: 4, bars: 1, cells: ['trip'] }, bare: true },
];

export function StaffGallery() {
  return (
    <div dir={he ? 'rtl' : 'ltr'} lang={lang} style={{ padding: 12, display: 'grid', gap: 14, maxWidth: 900, margin: '0 auto' }} className="lesson">
      {RCASES.map((c, i) => (
        <section key={`r${i}`} className="stage question" style={{ display: 'grid', gap: 4 }} data-rhythm-case={i}>
          <h3 style={{ margin: 0, fontSize: '0.95rem' }}>{c.title[lang]}</h3>
          <div className="read-prompt" dir="ltr" style={c.bare ? { maxWidth: 120 } : undefined}>
            <RhythmScore rhythm={c.rhythm} label={c.title[lang]} compact={c.compact || c.bare} bare={c.bare} now={c.now} />
          </div>
        </section>
      ))}
      {CASES.map((c, i) => (
        <section key={i} className="stage question" style={{ display: 'grid', gap: 4 }}>
          <h3 style={{ margin: 0, fontSize: '0.95rem' }}>{c.title[lang]}</h3>
          <div className={c.cls} dir="ltr">
            {c.lines.map((l, k) => (
              <LineScore key={k} line={l} lang={lang} labels={l.labels} marks={l.marks} now={l.now} timeSig={l.timeSig} played={l.played} spacing={l.spacing} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
