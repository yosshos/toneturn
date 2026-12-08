// The teacher's score upload inside the assign form (owner 2026-12-07): a MusicXML / MXL / MIDI file is converted into
// the notation engine's Piece at once and previewed in our own engraving; the teacher picks the section (from / to, or
// a tap on a bar) and the instrument. The target tempo, due date and note are the assign form's own fields.
// PDF: there is no in-app OMR yet — the copy says so plainly.

import { useState } from 'react';
import type { Piece } from '../engine/piece/score';
import { readScoreFile, SCORE_ACCEPT } from '../engine/piece/importFile';
import { PIANO, PIECE_INSTRUMENTS, pieceInstrument, type PieceInstrumentId } from '../engine/piece/instrument';
import { INSTRUMENT_NAME } from '../engine/instrumentRanges';
import { ScoreView } from './ScoreView';

export interface ScorePick {
  piece: Piece;
  from: number;
  to: number;
  instrument: PieceInstrumentId;
}

const TX = {
  en: { up: 'Upload a score', again: 'Another file', formats: 'MusicXML, MXL or MIDI. PDF later.', bad: 'This file could not be read', pdf: 'PDF is not supported yet. Export MusicXML from MuseScore, Sibelius, Finale or Dorico.', big: 'This score is too large to send.', from: 'From bar', to: 'To bar', inst: 'Instrument', bars: 'bars', section: 'Section', tap: 'Tap a bar to start the section there; tap again to end it.' },
  he: { up: 'להעלות תווים', again: 'קובץ אחר', formats: 'MusicXML, ‏MXL או MIDI. ‏PDF בהמשך.', bad: 'לא ניתן לקרוא את הקובץ', pdf: 'עדיין אין תמיכה ב־PDF. אפשר לייצא MusicXML ממיוזסקור, סיבליוס, פינאלה או דוריקו.', big: 'התווים גדולים מדי לשליחה.', from: 'מתיבה', to: 'עד תיבה', inst: 'כלי', bars: 'תיבות', section: 'קטע', tap: 'נגיעה בתיבה מתחילה שם את הקטע; נגיעה נוספת מסיימת אותו.' },
};

/** "5" or "5 (2nd time)" for a played-out repeat: each option names the bar as printed. */
function barName(p: Piece, i: number, lang: 'en' | 'he'): string {
  const n = p.bars[i]?.number ?? String(i + 1);
  const pass = p.bars.slice(0, i).filter((b) => b.number === n).length;
  return pass ? (lang === 'he' ? `${n} (${pass === 1 ? 'פעם שנייה' : `פעם ${pass + 1}`})` : `${n} (${pass === 1 ? '2nd' : `${pass + 1}th`} time)`) : n;
}
const MAX_JSON = 2_500_000;
const PREVIEW_BARS = 8;

export function TeacherScoreForm({ lang, value, onChange }: { lang: 'en' | 'he'; value: ScorePick | null; onChange: (v: ScorePick | null) => void }) {
  const tx = TX[lang];
  const [err, setErr] = useState<string | null>(null);
  const [tapFrom, setTapFrom] = useState<number | null>(null);
  const load = async (f: File) => {
    setErr(null);
    try {
      const piece = await readScoreFile(f.name, new Uint8Array(await f.arrayBuffer()));
      if (JSON.stringify(piece).length > MAX_JSON) throw new Error('big');
      onChange({ piece, from: 0, to: Math.min(piece.bars.length - 1, 7), instrument: value ? value.instrument : PIANO.id });
    } catch (e) {
      const m = (e as Error).message;
      setErr(m === 'PDF' ? tx.pdf : m === 'big' ? tx.big : `${tx.bad}: ${f.name}`);
      onChange(null);
    }
  };
  const v = value;
  const shown = v ? pieceInstrument(v.instrument).prepare(v.piece) : null;
  return (
    <div className="tsf" data-teacher-score="1">
      <label className="btn small tsf-up">
        {v ? tx.again : tx.up}
        <input type="file" accept={SCORE_ACCEPT} hidden onChange={(e) => e.target.files?.[0] && void load(e.target.files[0])} data-teacher-score-file="1" />
      </label>
      <small className="field-hint">{tx.formats}</small>
      {err && <small className="field-hint ch-err" data-teacher-score-err="1">{err}</small>}
      {v && shown && (
        <>
          <p className="tsf-title">
            <b dir="auto">{v.piece.title}</b>
            <small>
              {v.piece.composer ? <bdi>{v.piece.composer}</bdi> : null}
              {v.piece.composer ? ' · ' : ''}
              <bdi>{v.piece.bars.length}</bdi> {tx.bars}
            </small>
          </p>
          <div className="af-grid">
            <label className="af-row">
              <span>{tx.from}</span>
              <select value={v.from} onChange={(e) => onChange({ ...v, from: Number(e.target.value), to: Math.max(Number(e.target.value), v.to) })} data-teacher-score-from="1">
                {v.piece.bars.map((_, i) => (
                  <option key={i} value={i}>
                    {barName(v.piece, i, lang)}
                  </option>
                ))}
              </select>
            </label>
            <label className="af-row">
              <span>{tx.to}</span>
              <select value={v.to} onChange={(e) => onChange({ ...v, to: Number(e.target.value) })} data-teacher-score-to="1">
                {v.piece.bars.map((_, i) =>
                  i < v.from ? null : (
                    <option key={i} value={i}>
                      {barName(v.piece, i, lang)}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label className="af-row">
              <span>{tx.inst}</span>
              <select value={v.instrument} onChange={(e) => onChange({ ...v, instrument: e.target.value as PieceInstrumentId })} data-teacher-score-inst="1">
                {(Object.keys(PIECE_INSTRUMENTS) as PieceInstrumentId[]).map((k) => (
                  <option key={k} value={k}>
                    {INSTRUMENT_NAME[k][lang]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <small className="field-hint" data-teacher-score-section={`${v.from}-${v.to}`}>
            {tx.section}: <bdi>{v.piece.bars[v.from]?.number}–{v.piece.bars[v.to]?.number}</bdi> · <bdi>{v.to - v.from + 1}</bdi> {tx.bars}. {tx.tap}
          </small>
          <div className="tsf-preview" data-teacher-score-preview="1">
            <ScoreView
              piece={shown}
              from={v.from}
              to={Math.min(v.to, v.from + PREVIEW_BARS - 1)}
              cursorBeat={null}
              activeBar={null}
              rangeFrom={v.from}
              rangeTo={v.to}
              octaveClef={pieceInstrument(v.instrument).notation.octaveClef}
              lang={lang}
              onBar={(b) => {
                if (tapFrom === null || b < tapFrom) {
                  setTapFrom(b);
                  onChange({ ...v, from: b, to: Math.max(b, v.to) });
                } else {
                  setTapFrom(null);
                  onChange({ ...v, to: b });
                }
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
