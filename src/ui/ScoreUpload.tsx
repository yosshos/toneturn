// One score upload for everyone (owner 2026-12-08: a learner uploads a score for themselves with the same interface the
// teacher has). File pick → convert (engine/piece/importFile.ts) → preview in our own engraving → the whole piece or a
// bar range → instrument → target tempo (the score's own marking when it has one). The caller saves: My pieces
// (ui/Pieces.tsx, the range becomes the piece's practice range) or the teacher's assign form (ui/TeacherLoop.tsx, which
// adds only the assignment fields and stores the score through the teacher score RPCs).
// PDF: there is no in-app OMR yet — the copy says so plainly.

import { useEffect, useState, type ReactNode } from 'react';
import type { Piece } from '../engine/piece/score';
import { readScoreReport, SCORE_ACCEPT, type ScoreReport, type Skipped } from '../engine/piece/importFile';
import { sectionOf } from '../engine/piece/teacherScore';
import { PIECE_INSTRUMENTS, pieceInstrument, type PieceInstrumentId } from '../engine/piece/instrument';
import { INSTRUMENT_NAME } from '../engine/instrumentRanges';
import { ScoreView } from './ScoreView';
import { Icon } from './icons';

export interface ScorePick {
  /** The converted score as read (not yet prepared for an instrument). */
  piece: Piece;
  /** Whole piece, or the written bar indices from…to (inclusive). */
  whole: boolean;
  from: number;
  to: number;
  instrument: PieceInstrumentId;
  /** Target tempo (quarter = bpm). */
  target: number;
  /** SPEC-MYSONG-IMPORT P2: the file as picked (a learner's import keeps it on the device: backup, a fixed file). */
  source?: { name: string; type: string; bytes: Uint8Array };
}

/** The pick's bar range (the whole piece = all bars). */
export const pickRange = (v: ScorePick): { from: number; to: number } => (v.whole ? { from: 0, to: v.piece.bars.length - 1 } : { from: v.from, to: v.to });
/** The pick as the piece to practise: prepared for its instrument, cut to its range (bar numbers stay as printed). */
export function pickedPiece(v: ScorePick): Piece {
  const p = pieceInstrument(v.instrument).prepare(v.piece);
  const r = pickRange(v);
  return v.whole ? p : sectionOf(p, r.from, r.to);
}
/** A new pick from a converted score: the whole piece at the score's marked tempo (else 100). */
export const newPick = (piece: Piece, instrument: PieceInstrumentId): ScorePick => ({ piece, whole: true, from: 0, to: Math.min(piece.bars.length - 1, 7), instrument, target: clampBpm(piece.tempo ?? 100) });

const clampBpm = (n: number) => Math.max(30, Math.min(240, Math.round(n)));

const TX = {
  en: { up: 'Upload a score', again: 'Another file', formats: 'MusicXML, MXL or MIDI. PDF later.', bad: 'This file could not be read', pdf: 'PDF is not supported yet. Export MusicXML from MuseScore, Sibelius, Finale or Dorico.', big: 'This score is too large.', long: 'The score is too long for the coach (max 1,500 bars).', notRead: 'Not read yet:', whole: 'Whole piece', some: 'Some bars', from: 'From bar', to: 'To bar', inst: 'Instrument', target: 'Target tempo', bars: 'bars', tap: 'Tap a bar to start there, tap again to end.' },
  he: { up: 'להעלות תווים', again: 'קובץ אחר', formats: 'MusicXML, ‏MXL או MIDI. ‏PDF בהמשך.', bad: 'לא ניתן לקרוא את הקובץ', pdf: 'עדיין אין תמיכה ב־PDF. אפשר לייצא MusicXML ממיוזסקור, סיבליוס, פינאלה או דוריקו.', big: 'התווים גדולים מדי.', long: 'התווים ארוכים מדי למאמן (עד 1,500 תיבות).', notRead: 'עוד לא נקרא:', whole: 'כל היצירה', some: 'חלק מהתיבות', from: 'מתיבה', to: 'עד תיבה', inst: 'כלי', target: 'טמפו יעד', bars: 'תיבות', tap: 'נגיעה בתיבה מתחילה שם, נגיעה נוספת מסיימת.' },
};

/** SPEC-MYSONG-IMPORT P1: what the reader left out, a few words each (the import never fails for these). */
const SKIP_TEXT: Record<Skipped, { en: string; he: string }> = {
  parts: { en: 'parts after the first two', he: 'חלקים אחרי השניים הראשונים' },
  tab: { en: 'the TAB staff', he: 'שורת הטאבים' },
  jumps: { en: 'D.C. / D.S. / Coda jumps (played as written)', he: 'קפיצות D.C. / D.S. / קודה (מנוגן כפי שכתוב)' },
  cue: { en: 'cue notes', he: 'תווי רמז' },
  'bad-notes': { en: 'notes that could not be used', he: 'תווים שאי אפשר להשתמש בהם' },
};
export function skippedLine(r: Pick<ScoreReport, 'skipped' | 'extraParts' | 'badNotes'>, lang: 'en' | 'he'): string | null {
  if (!r.skipped.length) return null;
  return r.skipped.map((k) => SKIP_TEXT[k][lang] + (k === 'parts' && r.extraParts ? ` (${r.extraParts})` : k === 'bad-notes' && r.badNotes ? ` (${r.badNotes})` : '')).join(' · ');
}

/** "5" or "5 (2nd time)" for a played-out repeat: each option names the bar as printed. */
function barName(p: Piece, i: number, lang: 'en' | 'he'): string {
  const n = p.bars[i]?.number ?? String(i + 1);
  const pass = p.bars.slice(0, i).filter((b) => b.number === n).length;
  return pass ? (lang === 'he' ? `${n} (${pass === 1 ? 'פעם שנייה' : `פעם ${pass + 1}`})` : `${n} (${pass === 1 ? '2nd' : `${pass + 1}th`} time)`) : n;
}
/** The converted score is kept on the server (the piece sync, the teacher's scores): past this it is refused. */
const MAX_JSON = 2_500_000;
const PREVIEW_BARS = 8;

export function ScoreUpload({ lang, value, onChange, instrument, children, initial }: { lang: 'en' | 'he'; value: ScorePick | null; onChange: (v: ScorePick | null) => void; /** The instrument a new score starts on (the course's). */ instrument: PieceInstrumentId; /** The caller's own fields, under the shared ones once a score is loaded. */ children?: ReactNode; /** SPEC-MYSONG-IMPORT P2: a file already picked (My song's one import button): read at once. */ initial?: { name: string; type: string; bytes: Uint8Array } | null }) {
  const tx = TX[lang];
  const [err, setErr] = useState<string | null>(null);
  const [tapFrom, setTapFrom] = useState<number | null>(null);
  const [skipped, setSkipped] = useState<string | null>(null);
  const load = async (f: File) => loadBytes({ name: f.name, type: f.type, bytes: new Uint8Array(await f.arrayBuffer()) });
  const loadBytes = async (f: { name: string; type: string; bytes: Uint8Array }) => {
    setErr(null);
    setSkipped(null);
    try {
      const rep = await readScoreReport(f.name, f.bytes);
      const piece = rep.piece;
      if (JSON.stringify(piece).length > MAX_JSON) throw new Error('big');
      setTapFrom(null);
      onChange({ ...newPick(piece, value ? value.instrument : instrument), source: f });
      setSkipped(skippedLine(rep, lang));
    } catch (e) {
      const m = (e as Error)?.message;
      setErr(m === 'PDF' ? tx.pdf : m === 'big' ? tx.big : m === 'too-long' ? tx.long : `${tx.bad}: ${f.name}`);
      onChange(null);
    }
  };
  useEffect(() => {
    if (initial && !value) void loadBytes(initial);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const v = value;
  const shown = v ? pieceInstrument(v.instrument).prepare(v.piece) : null;
  const r = v ? pickRange(v) : null;
  return (
    <div className="su" data-score-upload="1">
      <div className="su-pick">
        <label className="btn small su-up">
          {v ? tx.again : tx.up}
          <input type="file" accept={SCORE_ACCEPT} hidden onChange={(e) => (e.target.files?.[0] && void load(e.target.files[0]), (e.target.value = ''))} data-score-file="1" />
        </label>
        <small className="field-hint">
          {/* each format name isolated, so the Hebrew line keeps its commas and order */}
          {lang === 'he' ? (
            <>
              <bdi>MusicXML</bdi>, <bdi>MXL</bdi> או <bdi>MIDI</bdi>. <bdi>PDF</bdi> בהמשך.
            </>
          ) : (
            tx.formats
          )}
        </small>
      </div>
      {err && (
        <small className="field-hint ch-err" data-score-err="1">
          {err}
        </small>
      )}
      {v && skipped && (
        <small className="field-hint" data-score-skipped="1" dir="auto">
          {tx.notRead} {skipped}
        </small>
      )}
      {v && shown && r && (
        <>
          <p className="su-title">
            <b>
              <bdi>{v.piece.title}</bdi>
            </b>
            <small>
              {v.piece.composer ? <bdi>{v.piece.composer}</bdi> : null}
              {v.piece.composer ? ' · ' : ''}
              <bdi>{v.piece.bars.length}</bdi> {tx.bars}
            </small>
          </p>
          <div className="su-preview" data-score-preview="1">
            <ScoreView
              piece={shown}
              from={r.from}
              to={Math.min(r.to, r.from + PREVIEW_BARS - 1)}
              cursorBeat={null}
              activeBar={null}
              rangeFrom={v.whole ? undefined : r.from}
              rangeTo={v.whole ? undefined : r.to}
              octaveClef={pieceInstrument(v.instrument).notation.octaveClef}
              barsPerLine={2}
              lang={lang}
              onBar={(b) => {
                if (v.whole || tapFrom === null || b < tapFrom) {
                  setTapFrom(b);
                  onChange({ ...v, whole: false, from: b, to: Math.max(b, v.whole ? Math.min(v.piece.bars.length - 1, b + 3) : v.to) });
                } else {
                  setTapFrom(null);
                  onChange({ ...v, to: b });
                }
              }}
            />
          </div>
          <div className="chips su-scope" role="radiogroup" data-score-scope={v.whole ? 'whole' : 'bars'}>
            {(['whole', 'bars'] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={(k === 'whole') === v.whole} className={`chip ${(k === 'whole') === v.whole ? 'on' : ''}`} onClick={() => onChange({ ...v, whole: k === 'whole' })} data-score-scope-pick={k}>
                {k === 'whole' ? tx.whole : tx.some}
              </button>
            ))}
          </div>
          {!v.whole && (
            <>
              <div className="su-grid">
                <label className="su-row">
                  <span>{tx.from}</span>
                  <select value={v.from} onChange={(e) => onChange({ ...v, from: Number(e.target.value), to: Math.max(Number(e.target.value), v.to) })} data-score-from="1">
                    {v.piece.bars.map((_, i) => (
                      <option key={i} value={i}>
                        {barName(v.piece, i, lang)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="su-row">
                  <span>{tx.to}</span>
                  <select value={v.to} onChange={(e) => onChange({ ...v, to: Number(e.target.value) })} data-score-to="1">
                    {v.piece.bars.map((_, i) =>
                      i < v.from ? null : (
                        <option key={i} value={i}>
                          {barName(v.piece, i, lang)}
                        </option>
                      ),
                    )}
                  </select>
                </label>
              </div>
              <small className="field-hint" data-score-section={`${v.from}-${v.to}`}>
                <bdi>{v.to - v.from + 1}</bdi> {tx.bars}. {tx.tap}
              </small>
            </>
          )}
          <div className="su-grid">
            <label className="su-row">
              <span>{tx.inst}</span>
              <select value={v.instrument} onChange={(e) => onChange({ ...v, instrument: e.target.value as PieceInstrumentId })} data-score-inst="1">
                {(Object.keys(PIECE_INSTRUMENTS) as PieceInstrumentId[]).map((k) => (
                  <option key={k} value={k}>
                    {INSTRUMENT_NAME[k][lang]}
                  </option>
                ))}
              </select>
            </label>
            <div className="su-row">
              <span id="su-target">{tx.target}</span>
              <span className="ch-step su-step" dir="ltr" role="group" aria-labelledby="su-target">
                <button type="button" className="icon-btn" onClick={() => onChange({ ...v, target: clampBpm(v.target - 4) })} aria-label="−">
                  <Icon k="minus" />
                </button>
                <input type="number" min={30} max={240} inputMode="numeric" value={v.target} onChange={(e) => onChange({ ...v, target: Number(e.target.value) || v.target })} onBlur={() => onChange({ ...v, target: clampBpm(v.target) })} aria-labelledby="su-target" data-score-target="1" />
                <button type="button" className="icon-btn" onClick={() => onChange({ ...v, target: clampBpm(v.target + 4) })} aria-label="+">
                  <Icon k="plus" />
                </button>
              </span>
            </div>
          </div>
          {children}
        </>
      )}
    </div>
  );
}
