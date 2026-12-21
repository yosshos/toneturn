// SPEC-REPERTOIRE-READING §6.1 "The teacher sees, per student" (P7): the student page's Pieces panel — the repertoire
// list (state, credited level, reached tempo against target, last cold run, refresh due), the Reading level with its
// fresh attempts and the tier test's progress, the transfer feeds, and per piece the teacher's marks: Confirm level,
// Mark learned, Set style (uploads), each with a required reason, logged, shown to the student, undoable. The data is
// what the student's device wrote into its latest snapshot (ui/repSnap.ts): one calculation, never a second one here.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { libraryItem } from '../content/classicalLibrary';
import type { CourseId } from '../engine/courses';
import { courseOf } from '../engine/courses';
import { dayLabel, type TeacherStudent } from '../engine/teacherView';
import { REASON_MAX, reasonOk, repSnapFromRaw, snapPieceLine, teacherOf, type RepMark, type RepMarkKind, type RepSnap, type RepSnapPiece } from '../engine/piece/teacherMarks';
import { putRepMark, repMarksFor, repMarksOn, undoRepMark } from '../cloud/teacher';
import { Button, Card, Row, Rows, Segmented, Sheet } from './kit';
import { levelWord } from './RepShelf';
import { countNoun } from '../engine/plural';

type Lang = 'he' | 'en';
const L = (lang: Lang, en: string, he: string) => (lang === 'he' ? he : en);

/** The drill families a piece's passages feed (§2.9 b), by their teacher-facing names. */
const FEED_NAME: Record<string, { en: string; he: string }> = {
  scales: { en: 'Scales', he: 'סולמות' },
  arpeggios: { en: 'Arpeggios', he: 'ארפג׳ים' },
  accomp: { en: 'Accompaniment patterns', he: 'דפוסי ליווי' },
  fingers: { en: 'Finger work', he: 'עבודת אצבעות' },
  advanced: { en: 'Octaves and leaps', he: 'אוקטבות וקפיצות' },
  'k-indep': { en: 'Hand independence', he: 'עצמאות ידיים' },
  control: { en: 'Touch and voicing', he: 'מגע וקולות' },
  'k-pedal': { en: 'Pedal', he: 'פדל' },
  'g-legato': { en: 'Slurs', he: 'לגאטו' },
  'g-fretting': { en: 'Fretting and shifts', he: 'מעברי פוזיציה' },
  'g-chords': { en: 'Chords and barre', he: 'אקורדים וברה' },
  'g-fingerstyle': { en: 'Fingerstyle', he: 'פינגרסטייל' },
};
const feedName = (fam: string, lang: Lang) => FEED_NAME[fam]?.[lang] ?? L(lang, 'Technique', 'טכניקה');

/** The newest snapshot that carries the summary. */
export function latestRep(data: Pick<TeacherStudent, 'snapshots'>): { day: string; rep: Partial<Record<CourseId, RepSnap>> } | null {
  const snaps = [...data.snapshots].sort((a, b) => (a.day < b.day ? 1 : -1));
  for (const s of snaps) {
    const raw = s.data.rep as Record<string, unknown> | undefined;
    if (!raw || typeof raw !== 'object') continue;
    const rep: Partial<Record<CourseId, RepSnap>> = {};
    for (const [c, v] of Object.entries(raw)) {
      const r = repSnapFromRaw(v);
      if (r) rep[c as CourseId] = r;
    }
    if (Object.keys(rep).length) return { day: s.day, rep };
  }
  return null;
}

const titleOf = (p: RepSnapPiece, lang: Lang) => (p.lib ? (libraryItem(p.lib)?.title[lang] ?? p.lib) : p.title || L(lang, 'Own piece', 'יצירה שלהם'));

/** "6 of 8 attempts, 2 of 3 sessions" until the level shows; then the level and the count. */
function readingLine(r: NonNullable<RepSnap['reading']>, lang: Lang): string {
  if (r.level !== null) return r.n ? L(lang, `${levelWord(r.level, 'en')} · ${r.n} new pieces read`, `${levelWord(r.level, 'he')} · ${r.n} קטעים חדשים נקראו`) : levelWord(r.level, lang);
  if (!r.n) return L(lang, 'No new music read yet', 'עוד לא נקראה מוזיקה חדשה');
  return L(lang, `${Math.min(r.n, r.need)} of ${r.need} attempts, ${Math.min(r.days, r.needDays)} of ${countNoun(r.needDays, 'sessions', 'en')}`, `${Math.min(r.n, r.need)} מתוך ${r.need} ניסיונות, ${Math.min(r.days, r.needDays)} מתוך ${countNoun(r.needDays, 'סשנים', 'he')}`);
}

export function TeacherRepPanel({ studentId, data, lang, byName }: { studentId: string; data: TeacherStudent; lang: Lang; byName: string }) {
  const snap = useMemo(() => latestRep(data), [data]);
  const [marks, setMarks] = useState<RepMark[]>([]);
  const [open, setOpen] = useState<{ course: CourseId; p: RepSnapPiece } | null>(null);
  const on = repMarksOn();
  const loadMarks = useCallback(() => {
    if (!on) return;
    void repMarksFor(studentId).then(setMarks, () => {});
  }, [studentId, on]);
  useEffect(loadMarks, [loadMarks]);
  const courses = snap ? (Object.keys(snap.rep) as CourseId[]) : [];
  if (!snap || !courses.length)
    return (
      <p className="field-hint" data-tv-rep="empty">
        {L(lang, 'No pieces or reading yet. They show after the student practices a piece or reads new music.', 'עוד אין יצירות או קריאה. הם יופיעו אחרי שהתלמיד יתאמן על יצירה או יקרא מוזיקה חדשה.')}
      </p>
    );
  const dayWord = (d: string) => dayLabel(d, lang);
  return (
    <div className="tv-rep" data-tv-rep={courses.join(',')}>
      {courses.map((c) => {
        const r = snap.rep[c]!;
        return (
          <div key={c} className="tv-rep-course" data-tv-rep-course={c}>
            {courses.length > 1 && <h3 className="tv-rep-h">{courseOf(c).short[lang]}</h3>}
            <Card flush title={L(lang, 'Repertoire', 'רפרטואר')} className="tv-rep-card">
              {r.pieces.length ? (
                <Rows>
                  {r.pieces.map((p) => {
                    const t = teacherOf(marks, p.k);
                    return (
                      <Row
                        key={p.k}
                        name={<span dir="auto">{titleOf(p, lang)}</span>}
                        hint={
                          <span className="tv-rep-hint">
                            <span dir="auto">{snapPieceLine(p, lang, (n) => levelWord(n, lang), dayWord)}</span>
                            {t && <span className="tv-rep-mark" dir="auto">{L(lang, `Your mark: ${t.reason}`, `הסימון שלך: ${t.reason}`)}</span>}
                          </span>
                        }
                        chevron={on}
                        onClick={on ? () => setOpen({ course: c, p }) : undefined}
                        data-tv-rep-piece={p.k}
                        data-tv-rep-state={p.st}
                      />
                    );
                  })}
                </Rows>
              ) : (
                <p className="field-hint tv-rep-pad">{L(lang, 'No piece started yet.', 'עוד לא התחילו יצירה.')}</p>
              )}
            </Card>
            {r.reading && (
              <Card title={L(lang, 'Sight-reading', 'קריאה מהדף')} className="tv-rep-card" data-tv-rep-reading={r.reading.n}>
                <p className="tv-one" dir="auto">
                  {readingLine(r.reading, lang)}
                </p>
              </Card>
            )}
            {r.feeds && r.feeds.length > 0 && (
              <Card title={L(lang, 'Fed by the pieces', 'היצירות הזינו')} className="tv-rep-card" data-tv-rep-feeds={r.feeds.length}>
                <ul className="tv-rep-feeds">
                  {r.feeds.map((f, i) => (
                    <li key={i} dir="auto">
                      {feedName(f.fam, lang)} · {levelWord(f.tier, lang)}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        );
      })}
      <small className="tv-window">{L(lang, `From the student's device, ${dayWord(snap.day)}`, `ממכשיר התלמיד, ${dayWord(snap.day)}`)}</small>
      {open && <MarkSheet lang={lang} studentId={studentId} p={open.p} marks={marks.filter((m) => m.piece === open.p.k)} byName={byName} onClose={() => setOpen(null)} onChanged={loadMarks} />}
    </div>
  );
}

const KIND_WORD: Record<RepMarkKind, { en: string; he: string }> = {
  tier: { en: 'Confirm level', he: 'אישור רמה' },
  learned: { en: 'Mark learned', he: 'סימון כנלמדה' },
  style: { en: 'Set style', he: 'קביעת סגנון' },
};

function markWord(m: RepMark, lang: Lang): string {
  if (m.kind === 'tier') return `${KIND_WORD.tier[lang]}: ${levelWord(m.tier ?? 0, lang)}`;
  if (m.kind === 'style') return `${KIND_WORD.style[lang]}: ${m.style === 'flexible' ? L(lang, 'flexible', 'גמיש') : L(lang, 'strict', 'קבוע')}`;
  return KIND_WORD.learned[lang];
}

/** One piece's marks: the three buttons (each needs a reason), and the live marks with Undo. */
function MarkSheet({ lang, studentId, p, marks, byName, onClose, onChanged }: { lang: Lang; studentId: string; p: RepSnapPiece; marks: RepMark[]; byName: string; onClose: () => void; onChanged: () => void }) {
  const kinds: RepMarkKind[] = ['tier', ...(p.st === 'learning' ? (['learned'] as const) : []), ...(p.up ? (['style'] as const) : [])];
  const [kind, setKind] = useState<RepMarkKind>(kinds[0]);
  const [tier, setTier] = useState<number>(p.lv ?? 1);
  const [style, setStyle] = useState<'strict' | 'flexible'>(p.tm === 'flexible' ? 'strict' : 'flexible');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const live = marks.filter((m) => !m.undoneAt).sort((a, b) => (a.at < b.at ? 1 : -1));
  const save = async () => {
    if (!reasonOk(reason) || busy) return;
    setBusy(true);
    setErr(false);
    try {
      await putRepMark({ studentId, piece: p.k, kind, tier, style, reason, by: byName });
      setReason('');
      onChanged();
      onClose();
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  };
  const undo = async (id: string) => {
    try {
      await undoRepMark(id);
      onChanged();
    } catch {
      setErr(true);
    }
  };
  return (
    <Sheet
      lang={lang}
      title={<span dir="auto">{titleOf(p, lang)}</span>}
      onClose={onClose}
      data-tv-mark-sheet={p.k}
      actions={
        <Button variant="primary" block disabled={!reasonOk(reason) || busy} onClick={() => void save()} data-tv-mark-save="1">
          {KIND_WORD[kind][lang]}
        </Button>
      }
    >
      <div className="tv-mark">
        {kinds.length > 1 && <Segmented value={kind} options={kinds.map((k) => ({ id: k, label: KIND_WORD[k][lang] }))} onChange={setKind} label={L(lang, 'Mark', 'סימון')} size="sm" data-tv-mark-kind={kind} />}
        {kind === 'tier' && (
          <label className="tv-mark-row">
            <span>{L(lang, 'Level of this piece', 'הרמה של היצירה')}</span>
            <select value={tier} onChange={(e) => setTier(Number(e.target.value))} data-tv-mark-tier="1">
              {Array.from({ length: 9 }, (_, n) => (
                <option key={n} value={n}>
                  {levelWord(n, lang)}
                </option>
              ))}
            </select>
          </label>
        )}
        {kind === 'style' && (
          <Segmented
            value={style}
            options={[
              { id: 'strict', label: L(lang, 'Strict: with the click', 'קבוע: עם הקליק') },
              { id: 'flexible', label: L(lang, 'Flexible: rubato', 'גמיש: רובטו') },
            ]}
            onChange={setStyle}
            label={KIND_WORD.style[lang]}
            size="sm"
            data-tv-mark-style={style}
          />
        )}
        {kind === 'learned' && <p className="field-hint">{L(lang, 'It counts as learned at the best clean tempo so far.', 'היצירה תיחשב נלמדה בטמפו הנקי הטוב ביותר עד עכשיו.')}</p>}
        <label className="tv-mark-reason">
          <span>{L(lang, 'Reason (the student sees it)', 'סיבה (התלמיד רואה אותה)')}</span>
          <textarea value={reason} maxLength={REASON_MAX} rows={2} onChange={(e) => setReason(e.target.value)} dir="auto" data-tv-mark-reason="1" />
        </label>
        {err && (
          <p className="form-error" role="alert">
            {L(lang, 'Not saved. Check the connection and try again.', 'לא נשמר. בדקו את החיבור ונסו שוב.')}
          </p>
        )}
        {live.length > 0 && (
          <ul className="tv-mark-log" data-tv-mark-log={live.length}>
            {live.map((m) => (
              <li key={m.id}>
                <span className="tv-ell" dir="auto">
                  {markWord(m, lang)} · {m.reason}
                </span>
                <Button size="sm" variant="ghost" onClick={() => void undo(m.id)} data-tv-mark-undo={m.id}>
                  {L(lang, 'Undo', 'ביטול')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  );
}
