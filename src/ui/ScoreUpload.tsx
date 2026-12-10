// One score upload for everyone (owner 2026-12-08: a learner uploads a score for themselves with the same interface the
// teacher has). File pick → convert (engine/piece/importFile.ts) → preview in our own engraving → the whole piece or a
// bar range → instrument → target tempo (the score's own marking when it has one). The caller saves: My pieces
// (ui/Pieces.tsx, the range becomes the piece's practice range) or the teacher's assign form (ui/TeacherLoop.tsx, which
// adds only the assignment fields and stores the score through the teacher score RPCs).
// PDF: there is no in-app OMR yet — the copy says so plainly.
// SPEC-MYSONG-IMPORT P3: the file is read in a worker with a timeout; a file with several parts gets the part picker (one
// part, or two as right / left hand), an MXL with several scores the movement picker. Both re-read the same bytes.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PartInfo, Piece } from '../engine/piece/score';
import { SCORE_ACCEPT, type ReadOptions, type ScoreReport, type Skipped } from '../engine/piece/importFile';
import { readScoreOffThread } from '../engine/piece/importOffThread';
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
  en: { up: 'Upload a score', again: 'Another file', formats: 'MusicXML, MXL or MIDI.', bad: 'This file could not be read', pdf: 'PDF is not supported yet. Export MusicXML from MuseScore, Sibelius, Finale or Dorico.', big: 'This score is too large.', long: 'The score is too long for the coach (max 1,500 bars).', notRead: 'Not read yet:', whole: 'Whole piece', some: 'Some bars', from: 'From bar', to: 'To bar', inst: 'Instrument', target: 'Target tempo', bars: 'bars', tap: 'Tap a bar to start there, tap again to end.', slow: 'This file took too long to read.', part: 'Part', second: 'With', none: 'None', movement: 'Movement', partN: 'Part' },
  he: { up: 'להעלות תווים', again: 'קובץ אחר', formats: 'MusicXML, ‏MXL או MIDI.', bad: 'לא ניתן לקרוא את הקובץ', pdf: 'עדיין אין תמיכה ב־PDF. אפשר לייצא MusicXML ממיוזסקור, סיבליוס, פינאלה או דוריקו.', big: 'התווים גדולים מדי.', long: 'התווים ארוכים מדי למאמן (עד 1,500 תיבות).', notRead: 'עוד לא נקרא:', whole: 'כל היצירה', some: 'חלק מהתיבות', from: 'מתיבה', to: 'עד תיבה', inst: 'כלי', target: 'טמפו יעד', bars: 'תיבות', tap: 'נגיעה בתיבה מתחילה שם, נגיעה נוספת מסיימת.', slow: 'קריאת הקובץ ארכה יותר מדי.', part: 'חלק', second: 'יחד עם', none: 'בלי', movement: 'פרק', partN: 'חלק' },
};

/** SPEC-MYSONG-IMPORT P1 / P3: what the reader could not follow, a few words each (the import never fails for these). */
const SKIP_TEXT: Record<Skipped, { en: string; he: string }> = {
  jumps: { en: 'a D.S. or To Coda with no sign to jump to (played as written)', he: 'D.S. או To Coda בלי סימן לקפוץ אליו (מנוגן כפי שכתוב)' },
  'bad-notes': { en: 'notes that could not be used', he: 'תווים שאי אפשר להשתמש בהם' },
};
export function skippedLine(r: Pick<ScoreReport, 'skipped' | 'badNotes'>, lang: 'en' | 'he'): string | null {
  if (!r.skipped.length) return null;
  return r.skipped.map((k) => SKIP_TEXT[k][lang] + (k === 'bad-notes' && r.badNotes ? ` (${r.badNotes})` : '')).join(' · ');
}

/** The part picker's names: the file's own, numbered when two are the same ("Violin 1", "Violin 2"), "Part 3" when the
 *  file names none. */
export function partLabels(parts: PartInfo[], fallback: string): string[] {
  const base = parts.map((p, i) => p.name.trim() || `${fallback} ${i + 1}`);
  return base.map((n, i) => (base.filter((m) => m === n).length > 1 ? `${n} ${base.slice(0, i + 1).filter((m) => m === n).length}` : n));
}
/** A chip tap in the part picker: the first part stays; a second is added, swapped or taken off (at most two). */
export function togglePart(chosen: string[], id: string): string[] {
  if (chosen[0] === id) return chosen.length > 1 ? [chosen[1]] : chosen;
  if (chosen[1] === id) return [chosen[0]];
  return chosen.length ? [chosen[0], id] : [id];
}
/** Up to this many parts or movements show as chips (long names wrap, never cut); more as a select. */
const CHIP_MAX = 4;
/** The movement picker's names: a lead the titles all share ("Sonatina in C, ") is left out. */
export function movementLabels(titles: string[]): string[] {
  if (titles.length < 2) return titles;
  let k = 0;
  while (titles.every((t) => t[k] !== undefined && t[k] === titles[0][k])) k++;
  const cut = Math.max(titles[0].lastIndexOf(', ', k - 1), titles[0].lastIndexOf(': ', k - 1), titles[0].lastIndexOf(' - ', k - 1));
  if (cut < 0) return titles;
  const lead = titles[0].slice(0, cut).length + (titles[0].startsWith(' - ', cut) ? 3 : 2);
  const out = titles.map((t) => t.slice(lead).trim());
  return out.every(Boolean) ? out : titles;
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
  // the picked file, kept to re-read with another part or movement
  const file = useRef<{ name: string; type: string; bytes: Uint8Array } | null>(null);
  const [found, setFound] = useState<Pick<ScoreReport, 'parts' | 'chosen' | 'movements' | 'movement'>>({});
  const read = async (f: { name: string; type: string; bytes: Uint8Array }, opts: ReadOptions) => {
    setErr(null);
    setSkipped(null);
    const inst = value ? value.instrument : instrument;
    try {
      const rep = await readScoreOffThread(f.name, f.bytes, { ...opts, prefer: pieceInstrument(inst).importPart });
      const piece = rep.piece;
      if (JSON.stringify(piece).length > MAX_JSON) throw new Error('big');
      setTapFrom(null);
      setFound({ parts: rep.parts, chosen: rep.chosen, movements: rep.movements, movement: rep.movement });
      onChange({ ...newPick(piece, inst), source: f });
      setSkipped(skippedLine(rep, lang));
    } catch (e) {
      const m = (e as Error)?.message;
      setErr(m === 'PDF' ? tx.pdf : m === 'big' ? tx.big : m === 'too-long' ? tx.long : m === 'slow' ? tx.slow : `${tx.bad}: ${name}`);
      setFound({});
      onChange(null);
    }
  };
  const loadBytes = async (f: { name: string; type: string; bytes: Uint8Array }) => {
    file.current = f;
    await read(f, {});
  };
  const load = async (f: File) => loadBytes({ name: f.name, type: f.type, bytes: new Uint8Array(await f.arrayBuffer()) });
  useEffect(() => {
    if (initial && !value) void loadBytes(initial);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const reread = (opts: ReadOptions) => file.current && void read(file.current, { movement: found.movement, parts: found.chosen, ...opts });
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
              <bdi>MusicXML</bdi>, <bdi>MXL</bdi> או <bdi>MIDI</bdi>.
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
          {found.movements && found.movements.length > 1 && (
            <div className="su-pickrow" data-score-movements={found.movements.length}>
              <span className="su-label" id="su-mv">
                {tx.movement}
              </span>
              {found.movements.length <= CHIP_MAX ? (
                <div className="chips su-chips" role="radiogroup" aria-labelledby="su-mv">
                  {found.movements.map((m, i) => (
                    <button key={m.path} type="button" role="radio" aria-checked={m.path === found.movement} className={`chip ${m.path === found.movement ? 'on' : ''}`} onClick={() => m.path !== found.movement && reread({ movement: m.path, parts: undefined })} data-score-movement={m.path}>
                      <bdi>{movementLabels(found.movements!.map((x) => x.title))[i]}</bdi>
                    </button>
                  ))}
                </div>
              ) : (
                <select value={found.movement} onChange={(e) => reread({ movement: e.target.value, parts: undefined })} aria-labelledby="su-mv" data-score-movement-select="1">
                  {found.movements.map((m, i) => (
                    <option key={m.path} value={m.path}>
                      {movementLabels(found.movements!.map((x) => x.title))[i]}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
          {found.parts && found.parts.length > 1 && found.chosen && <PartPicker lang={lang} parts={found.parts} chosen={found.chosen} first={pieceInstrument(v.instrument).parts.R[lang]} second={pieceInstrument(v.instrument).parts.L[lang]} onPick={(parts) => reread({ parts })} />}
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

/** The part picker (SPEC-MYSONG-IMPORT §3.1): up to four parts as chips (a tap adds a second part as the left hand /
 *  bass, a tap on it takes it off; with two, each chip names its role), more as two selects. */
function PartPicker({ lang, parts, chosen, first, second, onPick }: { lang: 'en' | 'he'; parts: PartInfo[]; chosen: string[]; first: string; second: string; onPick: (ids: string[]) => void }) {
  const tx = TX[lang];
  const names = partLabels(parts, tx.partN);
  const hint = lang === 'he' ? `אפשר להוסיף חלק שני: ${second}` : `Add a second part as the ${second}`;
  if (parts.length <= CHIP_MAX)
    return (
      <div className="su-pickrow" data-score-parts={parts.length}>
        <span className="su-label" id="su-parts">
          {tx.part}
        </span>
        <div className="chips su-chips" role="group" aria-labelledby="su-parts">
          {parts.map((p, i) => {
            const at = chosen.indexOf(p.id);
            return (
              <button key={p.id} type="button" aria-pressed={at >= 0} className={`chip ${at >= 0 ? 'on' : ''}`} onClick={() => onPick(togglePart(chosen, p.id))} data-score-part={p.id}>
                <bdi>{names[i]}</bdi>
                {at >= 0 && chosen.length > 1 ? <small className="su-role">{at === 0 ? first : second}</small> : null}
              </button>
            );
          })}
        </div>
        {chosen.length < 2 && <small className="field-hint">{hint}</small>}
      </div>
    );
  return (
    <div className="su-grid" data-score-parts={parts.length}>
      <label className="su-row">
        <span>{tx.part}</span>
        <select value={chosen[0]} onChange={(e) => onPick([e.target.value, ...chosen.slice(1).filter((id) => id !== e.target.value)])} data-score-part-select="1">
          {parts.map((p, i) => (
            <option key={p.id} value={p.id}>
              {names[i]}
            </option>
          ))}
        </select>
      </label>
      <label className="su-row">
        <span>
          {tx.second} ({second})
        </span>
        <select value={chosen[1] ?? ''} onChange={(e) => onPick(e.target.value ? [chosen[0], e.target.value] : [chosen[0]])} data-score-part2-select="1">
          <option value="">{tx.none}</option>
          {parts.map((p, i) =>
            p.id === chosen[0] ? null : (
              <option key={p.id} value={p.id}>
                {names[i]}
              </option>
            ),
          )}
        </select>
      </label>
    </div>
  );
}
