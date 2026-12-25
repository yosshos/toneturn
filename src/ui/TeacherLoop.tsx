// The teacher loop (0.52): assign anything (a path lesson, a topic level, a technique level, a chord chart with a
// voicing / rhythm / improvisation, a piece instruction) with strictness, a target tempo and a note; the grading inbox
// (each submission: score, minutes, metrics → a short comment and a mark); the class heat map (students × skills,
// practice minutes, who is behind); the student's assignment list with the teacher's comments; the parent link and
// the parent digest page.
import { PARENT_LINK_ON } from '../engine/safety';
import { DigestOverTime } from './ClassCharts';
import { topicVerified } from '../engine/verifiedContent';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { TeachingClass } from '../cloud/classes';
import { EXTRA_ASSIGNABLE } from '../cloud/classes';
import { putTeacherScore, wasUpdated, assignState, assignItem, setAssignOpts, type AssignChannel, commentOn, createDigestLink, inboxOf, parseTopicRef, passed, readDigest, revokeDigestLink, type AssignItem, type AssignKind, type ClassDetail, type Digest, type Mark, type Strictness } from '../cloud/teacher';
import { IMPROV_LEVELS } from '../engine/charts';
import { CHALLENGES, CHALLENGE_GROUPS, type Challenge } from '../engine/improv/challenges';
import { rulesRef, rulesRefTitle } from './ImprovRules';
import { chartKind, parseChartKind, RHYTHMS, RHYTHM_NAME, VOICINGS, VOICING_NAME } from '../engine/drills/chartDrills';
import { catalog } from '../engine/drills/generate';
import { LESSON_ORDER } from '../engine/lesson';
import { SKILLS } from '../engine/rating';
import { TOPIC_GEN } from '../engine/topics';
import type { Strings } from '../i18n/strings';
import { assignmentTitle } from './Classes';
import { assignTitle, autoMark, decodePhraseRef, keyStrip, submissionKey } from '../engine/encore/assign';
import { kName } from './encore/bits';
import '../teachphrase.css';
import { DEFAULT_FOCUS, focusRef, parseFocusRef, picksOf, type StyleFocus } from '../engine/styleFocus';
import { STYLE_TEXT } from '../engine/styles';
import { COURSES, type CourseId } from '../engine/courses';
import { isBetaCourse } from '../engine/registry';
import { StyleChips } from './StyleChips';
import { BetaPill } from './kit';
import { burnup } from '../engine/burnup';
import { BurnUpRow } from './ExtraCharts';
import { localDay } from '../storage/progress';
import { drillRef, itemOfAssign, parseDrillRef } from '../engine/itemAssign';
import { keyName } from '../engine/drills/generate';
import { dayLabel, tvText } from '../engine/teacherView';

/** TV §3.4: "85 % accurate"; minutes only when > 0; the day + part of day (never a clock time). */
export function submissionMeta(s: { score: number | null; minutes?: number; createdAt: string; part?: 'morning' | 'afternoon' | 'evening' | 'night' | null; metrics?: Record<string, unknown> }, lang: 'en' | 'he', minWord: string): string {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(s.createdAt) ? s.createdAt : s.createdAt ? localDay(new Date(s.createdAt)) : '';
  // owner 2026-12-07: a teacher-score section reports bars at the target and the tempo it holds, not an accuracy
  const section = sectionLine(s.metrics, lang);
  return [section ?? (s.score !== null ? tvText('accurate', lang, { n: Math.round(s.score * 100) }) : null), (s.minutes ?? 0) > 0 ? `${s.minutes} ${minWord}` : null, day ? dayLabel(day, lang) + (s.part ? ` · ${tvText(s.part, lang)}` : '') : null].filter(Boolean).join(' · ');
}
import { lickById } from '../engine/licks';
import { isTeacherScoreRef, parseTeacherScoreRef, sectionLabel, sectionLine, teacherScoreRef } from '../engine/piece/teacherScore';
import { pieceInstrument } from '../engine/piece/instrument';
import type { ScorePick } from './ScoreUpload';
// the score preview draws with the notation engine: loaded only when a teacher picks "Piece"
const ScoreUpload = lazy(() => import('./ScoreUpload').then((m) => ({ default: m.ScoreUpload })));
import { parsePieceKey } from '../engine/repLibrary';
import { repItem } from '../engine/repertoire';
import { intlTag } from '../i18n/translate';
import { INSTRUMENT_NAME } from '../engine/instrumentRanges';
import { HeText } from './BidiText';
import { STANDARDS } from '../engine/standardsLib';
import { BOUNDARY_DEFAULTS } from '../engine/registry/owner';

type Lang = 'en' | 'he';
const TX = {
  en: {
    phrase: 'Phrase (play it)', phraseOpen: 'Play and assign a phrase', auto: 'Graded automatically', autoHint: 'Each key a student passes is graded by the strictness; tap a mark to override.', override: 'Override',
    dKey: 'Key', anyKey: 'Any key', dMin: 'Session, min (optional)',
    kind: 'What', lesson: 'Path lesson', topic: 'Topic stage', drill: 'Drill stage', chart: 'Chord chart', piece: 'Piece',
    level: 'Stage', strict: 'Strictness', lenient: 'Lenient', moderate: 'Moderate', strictS: 'Strict', bpm: 'Target ♩', note: 'Note to the class',
    due: 'Due', assign: 'Assign', voicing: 'Voicing', rhythm: 'Rhythm', mode: 'Mode', comp: 'Comp', improv: 'Improvise', rules: 'Improvise under rules', challenge: 'Challenge', over: 'Over', pieceText: 'What to practice (piece, bars, tempo…)',
    inbox: 'To grade', inboxEmpty: 'Nothing new to grade.', score: 'score', min: 'min', commentPh: 'A short comment…', great: 'Great', good: 'Good', again: 'Again', send: 'Send',
    heat: 'Class map', heatHint: 'First-try accuracy per skill, 30 days · practice minutes this week', behind: 'behind', minutes: 'min 7d',
    mine: 'Your assignments', progressOf: 'Items closed', open: 'Open', teacherSays: 'Teacher', sent: 'Sent', pass: 'passed', try: 'not yet',
    parent: 'Parent link', parentHint: 'A page for your parent showing how you are doing: this week’s practice, your streak, what you have closed and your teacher’s comments. No account needed. You can turn the link off at any time.', make: 'Make a link for a parent', copy: 'Copy', revoke: 'Turn off', copied: 'Copied',
  },
  he: {
    phrase: 'משפט (לנגן)', phraseOpen: 'לנגן ולהטיל משפט', auto: 'נבדק אוטומטית', autoHint: 'כל סולם שתלמיד עובר נבדק לפי הקפדנות; נגיעה בסימן משנה את הציון.', override: 'לשנות',
    dKey: 'סולם', anyKey: 'כל סולם', dMin: 'סשן, דקות (לא חובה)',
    kind: 'מה', lesson: 'שיעור במסלול', topic: 'שלב בנושא', drill: 'שלב בתרגילים', chart: 'מהלך אקורדים', piece: 'יצירה',
    level: 'שלב', strict: 'קפדנות', lenient: 'מקלה', moderate: 'בינונית', strictS: 'קפדנית', bpm: 'טמפו יעד ♩', note: 'הערה לכיתה',
    due: 'עד', assign: 'להטיל', voicing: 'קולות', rhythm: 'קצב', mode: 'מצב', comp: 'ליווי', improv: 'אלתור', rules: 'אלתור עם כללים', challenge: 'אתגר', over: 'על', pieceText: 'מה לתרגל (יצירה, תיבות, טמפו…)',
    inbox: 'לבדיקה', inboxEmpty: 'אין הגשות חדשות.', score: 'ציון', min: 'דק׳', commentPh: 'הערה קצרה…', great: 'מצוין', good: 'טוב', again: 'שוב', send: 'לשלוח',
    heat: 'מפת הכיתה', heatHint: 'דיוק בניסיון ראשון לכל מיומנות, 30 יום · דקות אימון השבוע', behind: 'מאחר בקצב', minutes: 'דק׳ 7 ימים',
    mine: 'המשימות שלך', progressOf: 'פריטים שנסגרו', open: 'לפתוח', teacherSays: 'המורה', sent: 'הוגש', pass: 'עבר', try: 'עוד לא',
    parent: 'קישור להורים', parentHint: 'דף להורה שמראה איך הולך לכם: האימון השבוע, הרצף, מה כבר נסגר, והערות המורה. ההורה לא צריך חשבון. אפשר לכבות את הקישור בכל רגע.', make: 'ליצור קישור להורה', copy: 'להעתיק', revoke: 'לכבות', copied: 'הועתק',
  },
};

/** A readable title for any assignment. */
export function itemTitle(a: Pick<AssignItem, 'kind' | 'lessonId' | 'ref'>, lang: Lang, t: Strings): string {
  if (a.kind === 'topic') {
    const r = parseTopicRef(a.ref);
    const T = r ? TOPIC_GEN[r.id] : null;
    return T && r ? `${T.title[lang]} · ${T.levels[r.level - 1]?.[lang] ?? r.level}` : a.ref ?? '';
  }
  if (a.kind === 'drill') {
    const dr = parseDrillRef(a.ref);
    // the teacher's key and minutes, when set: "… · in G · 10 min"
    // the key isolated (a Latin note name inside a Hebrew title keeps its place)
    const extra = `${dr.key !== null ? ` · ${lang === 'he' ? 'בסולם ' : 'in '}⁨${keyName(dr.key, false)}⁩` : ''}${dr.minutes ? ` · ⁨${dr.minutes}⁩ ${lang === 'he' ? 'דק׳' : 'min'}` : ''}`;
    for (const f of catalog()) for (const l of f.levels) if (l.id === dr.id) return `${f.title[lang]} · ${l.title[lang]}${extra}`;
    return dr.id + extra;
  }
  if (a.kind === 'chart') {
    if (a.ref?.startsWith('rules:')) return `${rulesRefTitle(a.ref, lang)} · ${TX[lang].rules}`;
    const k = parseChartKind(a.ref ?? '');
    if (!k) return a.ref ?? '';
    const lv = /^lv:(\d+)$/.exec(k.ref);
    const name = lv ? IMPROV_LEVELS.find((x) => x.n === Number(lv[1]))?.title[lang] ?? k.ref : k.ref;
    return `${name} · ${k.mode === 'improv' ? TX[lang].improv : VOICING_NAME[k.voicing]?.[lang] ?? k.voicing}`;
  }
  if (a.kind === 'phrase') {
    const p = decodePhraseRef(a.ref);
    return p ? `${assignTitle(p, lang)} · ${kName(p.homeKey, p.minor)}${p.instrument !== BOUNDARY_DEFAULTS.instrumentDefault ? ` · ${PHRASE_INST[p.instrument][lang]}` : ''}` : TX[lang].phrase;
  }
  if (a.kind === 'piece') {
    // owner 2026-12-07: a section of the teacher's own score ("Minuet · bars 1–8")
    const ts = parseTeacherScoreRef(a.ref);
    if (ts) return `${ts.title || TX[lang].piece} · ${lang === 'he' ? 'תיבות' : 'bars'} ⁦${ts.label || `${ts.from + 1}–${ts.to + 1}`}⁩`;
    // assigned from an item page (itemAssign.ts): a lick ("lick:<id>") or a piece by its key ("rep:<course>:<id>")
    const it = itemOfAssign(a);
    if (it?.k === 'lick') return `${lickById(it.id)?.name[lang] ?? it.id} · ${lang === 'he' ? 'ליק' : 'Lick'}`;
    if (it?.k === 'piece') {
      const r = parsePieceKey(it.key);
      const rp = r?.kind === 'rep' && r.course ? repItem(r.course, r.id) : undefined;
      return rp ? rp.title[lang] : it.key;
    }
    return a.ref ?? TX[lang].piece;
  }
  if (a.kind === 'focus') {
    const f = parseFocusRef(a.ref);
    return f ? `${lang === 'he' ? 'מיקוד סגנון' : 'Style focus'}: ${picksOf(f.focus).map((s) => STYLE_TEXT[s][lang]).join(', ')}` : '';
  }
  return assignmentTitle(a.lessonId, lang, t);
}

// ---------------------------------------------------------------- teacher: assign

export function AssignForm({ classId, lang, t, busy, onAssigned, onError, preset, students }: { classId: string; lang: Lang; t: Strings; busy: boolean; onAssigned: () => void; onError: (e: string) => void; /** SPEC-PATH-TODAY-PRACTICE §5.2: assigned from an item's own page — the item is fixed (no "what" pickers). */ preset?: { kind: AssignKind; ref: string }; /** SPEC-TEACHER-CLASS 1a: the class's students, to send to one of them. */ students?: { userId: string; name: string }[] }) {
  const tx = TX[lang];
  const [to, setTo] = useState('');
  useEffect(() => setTo(''), [classId]);
  const [kindPick, setKind] = useState<AssignKind>('topic');
  const kind = preset?.kind ?? kindPick;
  const [lesson, setLesson] = useState<string>(LESSON_ORDER[0]);
  const topics = useMemo(() => Object.keys(TOPIC_GEN).filter((id) => topicVerified(id)).sort((a, b) => TOPIC_GEN[a].title[lang].localeCompare(TOPIC_GEN[b].title[lang])), [lang]);
  const [topic, setTopic] = useState(topics[0]);
  const [topicLv, setTopicLv] = useState(1);
  const levels = useMemo(() => catalog().flatMap((f) => f.levels.map((l) => ({ id: l.id, title: `${f.title[lang]} · ${l.title[lang]}` }))), [lang]);
  const [drill, setDrill] = useState(levels[0]?.id ?? '');
  // a technique level in one key (and a timed session on it: the coach on that rung for so many minutes)
  const [dKey, setDKey] = useState('');
  const [dMin, setDMin] = useState('');
  // owner 2026-11-27: a timed scale session goes on with forms of the scale after its target, unless "exactly this"
  const [dExact, setDExact] = useState(false);
  const [chartLv, setChartLv] = useState(IMPROV_LEVELS[0].n);
  const [voicing, setVoicing] = useState(VOICINGS[0]);
  const [rhythm, setRhythm] = useState(RHYTHMS[0]);
  const [mode, setMode] = useState<'comp' | 'improv' | 'rules'>('comp');
  const [challenge, setChallenge] = useState(CHALLENGES[0].id);
  const [src, setSrc] = useState('lv:1');
  const [piece, setPiece] = useState('');
  // owner 2026-12-07: the teacher's own score (converted, previewed, a section picked) — or a written instruction
  const [pieceSrc, setPieceSrc] = useState<'score' | 'text'>('score');
  // SPEC-PRACTICE-LOOP §3.6.8 (Q12): challenges in the assigned piece — on by default, the teacher may switch them off
  const [chalOn, setChalOn] = useState(true);
  const [score, setScore] = useState<ScorePick | null>(null);
  // SPEC-STYLE-FOCUS §3: a style focus suggestion (the student approves it)
  const [fCourse, setFCourse] = useState<CourseId>('keys');
  const [focus, setFocus] = useState<StyleFocus>(DEFAULT_FOCUS);
  const [strict, setStrict] = useState<Strictness>('moderate');
  const [bpm, setBpm] = useState('');
  const [note, setNote] = useState('');
  const [due, setDue] = useState('');
  // SPEC-PATH-TODAY-PRACTICE §5.2 (owner): the required channel, minutes a day, and spread / all today
  const [channel, setChannel] = useState<AssignChannel>('free');
  const [perDay, setPerDay] = useState('');
  const [ifShort, setIfShort] = useState<'spread' | 'today'>('spread');
  const ref = preset ? preset.ref :
    kind === 'topic' ? `topic:${topic}:${topicLv}` : kind === 'drill' ? drillRef(drill, dKey === '' ? null : Number(dKey), dKey !== '' && dMin ? Number(dMin) : null, dExact) : kind === 'chart' ? (mode === 'rules' ? rulesRef(challenge, src) : chartKind(`lv:${chartLv}`, voicing, rhythm, mode)) : kind === 'piece' ? piece.trim() : kind === 'focus' ? focusRef(fCourse, focus) : null;
  const byScore = !preset && kind === 'piece' && pieceSrc === 'score';
  const can = !!preset || kind !== 'piece' || (byScore ? !!score : piece.trim().length > 0);
  const [sending, setSending] = useState(false);
  const go = async () => {
    setSending(true);
    try {
      let r = ref;
      let target = bpm ? Number(bpm) : null;
      if (byScore && score) {
        // stored converted (the notation engine's Piece, prepared for the instrument), then assigned by section
        const prepared = pieceInstrument(score.instrument).prepare(score.piece);
        const sid = await putTeacherScore(classId, score.piece.title, score.instrument, prepared);
        // the shared upload's range (ui/ScoreUpload.tsx): the whole piece = all its bars
        const from = score.whole ? 0 : score.from;
        const to = score.whole ? score.piece.bars.length - 1 : score.to;
        r = teacherScoreRef({ id: sid, from, to, instrument: score.instrument, title: score.piece.title, label: sectionLabel(score.piece, from, to), ...(chalOn ? {} : { noChal: true }) });
        target = score.target;
      }
      const id = await assignItem({ classId, kind, lessonId: kind === 'lesson' ? lesson : null, ref: r, dueOn: due || null, strictness: strict, targetBpm: target, note, studentId: to || null });
      if (byScore) setScore(null);
      if (id) await setAssignOpts(id, { channel, minutes: perDay ? Math.max(1, Math.min(180, Number(perDay))) : null, ifShort });
      setNote('');
      setTo('');
      onAssigned();
    } catch (e) {
      onError(String((e as Error).message));
    } finally {
      setSending(false);
    }
  };
  const nT = TOPIC_GEN[topic]?.levels.length ?? 1;
  return (
    <div className="assign-form2" data-assign-form="1">
      {students && students.length > 0 && (
        <label className="af-row">
          <span>{lang === 'he' ? 'למי' : 'To'}</span>
          <select value={to} onChange={(e) => setTo(e.target.value)} data-assign-to="1">
            <option value="">{lang === 'he' ? 'כל הכיתה' : 'The whole class'}</option>
            {students.map((x) => (
              <option key={x.userId} value={x.userId}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {!preset && (<>
      <label className="af-row">
        <span>{tx.kind}</span>
        <select value={kind} onChange={(e) => setKind(e.target.value as AssignKind)} data-assign-kind="1">
          {(['topic', 'lesson', 'drill', 'chart', 'piece', 'phrase', 'focus'] as const).map((k) => (
            <option key={k} value={k}>
              {k === 'focus' ? (lang === 'he' ? 'מיקוד סגנון' : 'Style focus') : tx[k]}
            </option>
          ))}
        </select>
      </label>
      {kind === 'lesson' && (
        <select value={lesson} onChange={(e) => setLesson(e.target.value)} aria-label={tx.lesson}>
          {LESSON_ORDER.map((id, i) => (
            <option key={id} value={id}>
              {i + 1}. {assignmentTitle(id, lang, t)}
            </option>
          ))}
          {EXTRA_ASSIGNABLE.map((id) => (
            <option key={id} value={id}>
              {assignmentTitle(id, lang, t)}
            </option>
          ))}
        </select>
      )}
      {kind === 'topic' && (
        <div className="af-pair">
          <select value={topic} onChange={(e) => (setTopic(e.target.value), setTopicLv(1))} aria-label={tx.topic}>
            {topics.map((id) => (
              <option key={id} value={id}>
                {TOPIC_GEN[id].title[lang]}
              </option>
            ))}
          </select>
          <select value={topicLv} onChange={(e) => setTopicLv(Number(e.target.value))} aria-label={tx.level}>
            {Array.from({ length: nT }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}. {TOPIC_GEN[topic]?.levels[i]?.[lang]}
              </option>
            ))}
          </select>
        </div>
      )}
      {kind === 'drill' && (
        <select value={drill} onChange={(e) => setDrill(e.target.value)} aria-label={tx.drill}>
          {levels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
      )}
      {kind === 'drill' && (
        <div className="af-grid" data-assign-drill-key="1">
          <select value={dKey} onChange={(e) => setDKey(e.target.value)} aria-label={tx.dKey}>
            <option value="">{tx.anyKey}</option>
            {Array.from({ length: 12 }, (_, k) => (
              <option key={k} value={k}>
                {keyName(k, false)}
              </option>
            ))}
          </select>
          {dKey !== '' && <input type="number" inputMode="numeric" min={1} max={120} value={dMin} onChange={(e) => setDMin(e.target.value)} placeholder={tx.dMin} aria-label={tx.dMin} />}
          {dKey !== '' && dMin !== '' && /^scales-\d+$/.test(drill) && (
            <label className="af-check" data-assign-exact="1">
              <input type="checkbox" checked={dExact} onChange={(e) => setDExact(e.target.checked)} />
              <span>{lang === 'he' ? 'בדיוק התרגיל הזה כל הסשן (בלי צורות נוספות של הסולם אחרי היעד)' : 'Exactly this exercise all session (no other forms of the scale after the target)'}</span>
            </label>
          )}
        </div>
      )}
      {kind === 'chart' && (
        <div className="af-grid">
          <select value={mode} onChange={(e) => setMode(e.target.value as 'comp' | 'improv' | 'rules')} aria-label={tx.mode} data-assign-chart-mode="1">
            <option value="comp">{tx.comp}</option>
            <option value="improv">{tx.improv}</option>
            <option value="rules">{tx.rules}</option>
          </select>
          {mode === 'rules' ? (
            <>
              <select value={challenge} onChange={(e) => setChallenge(e.target.value)} aria-label={tx.challenge} data-assign-challenge="1">
                {(Object.keys(CHALLENGE_GROUPS) as Challenge['group'][]).map((g) => (
                  <optgroup key={g} label={CHALLENGE_GROUPS[g][lang]}>
                    {CHALLENGES.filter((c) => c.group === g).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title[lang]}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <select value={src} onChange={(e) => setSrc(e.target.value)} aria-label={tx.over} data-assign-src="1">
                <optgroup label={tx.chart}>
                  {IMPROV_LEVELS.map((l) => (
                    <option key={l.n} value={`lv:${l.n}`}>
                      {l.n}. {l.title[lang]}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={lang === 'he' ? 'סטנדרטים' : 'Standards'}>
                  {STANDARDS.map((s) => (
                    <option key={s.id} value={`std:${s.id}`}>
                      {s.title.en} — {s.part[lang]}
                    </option>
                  ))}
                </optgroup>
              </select>
            </>
          ) : (
            <select value={chartLv} onChange={(e) => setChartLv(Number(e.target.value))} aria-label={tx.chart}>
              {IMPROV_LEVELS.map((l) => (
                <option key={l.n} value={l.n}>
                  {l.n}. {l.title[lang]}
                </option>
              ))}
            </select>
          )}
          {mode !== 'rules' && (
          <>
          <select value={voicing} onChange={(e) => setVoicing(e.target.value as typeof voicing)} aria-label={tx.voicing}>
            {VOICINGS.map((v) => (
              <option key={v} value={v}>
                {VOICING_NAME[v][lang]}
              </option>
            ))}
          </select>
          <select value={rhythm} onChange={(e) => setRhythm(e.target.value as typeof rhythm)} aria-label={tx.rhythm}>
            {RHYTHMS.map((r) => (
              <option key={r} value={r}>
                {RHYTHM_NAME[r][lang]}
              </option>
            ))}
          </select>
          </>
          )}
        </div>
      )}
      {kind === 'phrase' && (
        <button className="btn primary small" onClick={() => (location.hash = `/teach/new/${encodeURIComponent(classId)}`)} data-assign-phrase="1">
          {tx.phraseOpen}
        </button>
      )}
      </>)}
      {kind === 'phrase' ? null : (
      <>
      {kind === 'piece' && !preset && (
        <div className="chips" role="radiogroup" aria-label={tx.piece} data-assign-piece-src={pieceSrc}>
          {(['score', 'text'] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={pieceSrc === k} className={`chip ${pieceSrc === k ? 'on' : ''}`} onClick={() => setPieceSrc(k)} data-piece-src={k}>
              {k === 'score' ? (lang === 'he' ? 'מתווים' : 'From a score') : lang === 'he' ? 'הנחיה בכתב' : 'Written instruction'}
            </button>
          ))}
        </div>
      )}
      {byScore && (
        <Suspense fallback={null}>
          {/* the same upload the learner has in My pieces; the target tempo is its own field */}
          <ScoreUpload lang={lang} value={score} onChange={setScore} instrument="piano" />
        </Suspense>
      )}
      {byScore && (
        <label className="af-check" data-assign-chal={chalOn ? 'on' : 'off'}>
          <input type="checkbox" checked={chalOn} onChange={(e) => setChalOn(e.target.checked)} />
          <span>{lang === 'he' ? 'אתגרים: מדי פעם טייק מהיר יותר מהרגיל' : 'Challenges: now and then a take faster than the climb'}</span>
        </label>
      )}
      {kind === 'piece' && !preset && !byScore && <input value={piece} maxLength={200} onChange={(e) => setPiece(e.target.value)} placeholder={tx.pieceText} aria-label={tx.pieceText} />}
      {kind === 'focus' && !preset && (
        <div className="af-focus" data-assign-focus="1">
          <label className="af-row">
            <span>
              {lang === 'he' ? 'קורס' : 'Course'}
              <BetaPill lang={lang} when={isBetaCourse(fCourse)} />
            </span>
            <select value={fCourse} onChange={(e) => (setFCourse(e.target.value as CourseId), setFocus(DEFAULT_FOCUS))}>
              {COURSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name[lang]}
                </option>
              ))}
            </select>
          </label>
          <StyleChips course={fCourse} lang={lang} focus={focus} onChange={setFocus} title={false} />
        </div>
      )}
      <div className="af-grid">
        <label className="af-row">
          <span>{tx.strict}</span>
          <select value={strict} onChange={(e) => setStrict(e.target.value as Strictness)}>
            <option value="lenient">{tx.lenient}</option>
            <option value="moderate">{tx.moderate}</option>
            <option value="strict">{tx.strictS}</option>
          </select>
        </label>
        {!byScore && (
          <label className="af-row">
            <span>{tx.bpm}</span>
            <input type="number" min={20} max={400} inputMode="numeric" value={bpm} onChange={(e) => setBpm(e.target.value)} dir="ltr" />
          </label>
        )}
        <label className="af-row">
          <span>{tx.due}</span>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        <label className="af-row">
          <span>{lang === 'he' ? 'ערוץ' : 'Channel'}</span>
          <select value={channel} onChange={(e) => setChannel(e.target.value as AssignChannel)} data-assign-channel="1">
            <option value="free">{lang === 'he' ? 'חופשי' : 'Free'}</option>
            <option value="page">{lang === 'he' ? 'מתווים' : 'From the page'}</option>
            <option value="ear">{lang === 'he' ? 'מהאוזן' : 'By ear'}</option>
            <option value="memory">{lang === 'he' ? 'מהזיכרון' : 'From memory'}</option>
          </select>
        </label>
        <label className="af-row">
          <span>{lang === 'he' ? 'דקות ביום' : 'Minutes a day'}</span>
          <input type="number" min={1} max={180} inputMode="numeric" value={perDay} onChange={(e) => setPerDay(e.target.value)} dir="ltr" data-assign-minutes="1" />
        </label>
        <label className="af-row">
          <span>{lang === 'he' ? 'כשאין מספיק זמן היום' : "When today's time is short"}</span>
          <select value={ifShort} onChange={(e) => setIfShort(e.target.value as 'spread' | 'today')} data-assign-ifshort="1">
            <option value="spread">{lang === 'he' ? 'לפזר עד תאריך היעד' : 'Spread until the due date'}</option>
            <option value="today">{lang === 'he' ? 'הכול היום' : 'All today'}</option>
          </select>
        </label>
      </div>
      <input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder={tx.note} aria-label={tx.note} />
      <button className="btn primary small" disabled={busy || sending || !can} onClick={() => void go()} data-assign-go="1">
        {tx.assign}
      </button>
      </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- teacher: inbox and heat map

export function GradingInbox({ detail, lang, t, onChanged }: { detail: ClassDetail; lang: Lang; t: Strings; onChanged: () => void }) {
  const tx = TX[lang];
  // phrase submissions are graded automatically (owner decision §20.9): they leave "to grade" and show below
  const items = inboxOf(detail).filter(({ a }) => a.kind !== 'phrase');
  const autos = autoRows(detail);
  const [text, setText] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const send = async (id: string, mark: Mark | null) => {
    setBusy(id);
    try {
      await commentOn(id, text[id] ?? '', mark);
      onChanged();
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="inbox" data-inbox="1">
      <h3>
        {tx.inbox} {items.length ? `(${items.length})` : ''}
      </h3>
      {!items.length && <p className="field-hint">{tx.inboxEmpty}</p>}
      <ul className="inbox-list">
        {items.slice(0, 30).map(({ a, s }) => (
          <li key={s.id} className={passed(a, s) ? 'ok' : 'low'}>
            <div className="ib-head">
              <b>{s.name}</b>
              <span>{itemTitle(a, lang, t)}</span>
              <small>
                <HeText text={submissionMeta(s, lang, tx.min)} lang={lang} values />
              </small>
            </div>
            <div className="ib-act">
              <input value={text[s.id] ?? ''} maxLength={500} placeholder={tx.commentPh} onChange={(e) => setText({ ...text, [s.id]: e.target.value })} aria-label={tx.commentPh} />
              {(['great', 'good', 'again'] as const).map((m) => (
                <button key={m} className="btn ghost small" disabled={busy === s.id} onClick={() => void send(s.id, m)} data-mark={m}>
                  {tx[m]}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {autos.length > 0 && (
        <>
          <h3>{tx.auto}</h3>
          <small className="field-hint">{tx.autoHint}</small>
          <ul className="inbox-list" data-inbox-auto="1">
            {autos.slice(0, 30).map((r) => (
              <li key={`${r.a.id}:${r.user}`} className={`ib-auto ${r.passed ? 'ok' : 'low'}`} data-auto-mark={r.mark}>
                <div className="ib-head">
                  <b>{r.name}</b>
                  <span>{itemTitle(r.a, lang, t)}</span>
                  <small>
                    <HeText text={`${r.done}/${r.req.length} · ♩${r.bestBpm} · ${r.minutes} ${tx.min}`} lang={lang} values />
                  </small>
                </div>
                <span className="ib-strip" aria-hidden="true">
                  {Array.from({ length: 12 }, (_, k) => (
                    <i key={k} className={`${r.req.includes(k) ? 'req' : ''} ${r.strip.has(k) ? 'd' : ''}`} />
                  ))}
                </span>
                <div className="ib-act">
                  <span className="ib-mark" data-auto-shown={r.shown}>
                    {tx[r.shown]}
                    {r.overridden ? '' : ` · ${tx.auto}`}
                  </span>
                  {(['great', 'good', 'again'] as const)
                    .filter((m) => m !== r.shown)
                    .map((m) => (
                      <button key={m} className="btn ghost small" disabled={busy === r.last.id} onClick={() => void send(r.last.id, m)} data-override={m} aria-label={`${tx.override}: ${tx[m]}`}>
                        {tx[m]}
                      </button>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Phrase assignments in the teacher's inbox: one row per (assignment, student) with the 12-key strip, the automatic
 * mark from the best score per key and the strictness, and the teacher's override (a mark on the latest submission). */
const PHRASE_INST = INSTRUMENT_NAME;

export function autoRows(d: ClassDetail) {
  const out: { a: AssignItem; user: string; name: string; req: number[]; strip: Map<number, { score: number; bpm: number }>; done: number; bestBpm: number; minutes: number; passed: boolean; mark: Mark; shown: Mark; overridden: boolean; last: AssignItem['submissions'][number] }[] = [];
  for (const a of d.assignments) {
    if (a.kind !== 'phrase') continue;
    const p = decodePhraseRef(a.ref);
    if (!p) continue;
    const req = p.plan.keys === 'all' ? Array.from({ length: 12 }, (_, k) => k) : p.plan.keys;
    const byUser = new Map<string, AssignItem['submissions']>();
    for (const s of a.submissions) if (submissionKey(s.metrics)) byUser.set(s.userId ?? '?', [...(byUser.get(s.userId ?? '?') ?? []), s]);
    for (const [user, subs] of byUser) {
      const strip = keyStrip(subs, p.instrument);
      const scores = req.map((k) => strip.get(k)?.score ?? 0);
      const done = req.filter((k) => strip.has(k)).length;
      // the assignment's automatic mark: the weakest required key (missing keys count as not yet)
      const mark = autoMark(done ? Math.min(...scores) : null, a.strictness);
      const last = [...subs].sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0];
      const said = subs.find((s) => s.mark);
      out.push({ a, user, name: last.name ?? '', req, strip, done, bestBpm: Math.max(0, ...[...strip.values()].map((x) => x.bpm)), minutes: subs.reduce((m, s) => m + (s.minutes ?? 0), 0), passed: mark !== 'again', mark, shown: said?.mark ?? mark, overridden: !!said?.mark, last });
    }
  }
  return out.sort((x, y) => y.last.createdAt.localeCompare(x.last.createdAt));
}

/** Students × skills: each cell coloured by first-try accuracy; minutes this week; "behind" when the week is empty. */
export function ClassHeatmap({ c, minutes, lang, t }: { c: TeachingClass; minutes: Record<string, number>; lang: Lang; t: Strings }) {
  const tx = TX[lang];
  const shown = SKILLS.filter((k) => c.students.some((s) => s.skills[k]?.n));
  if (!c.students.length) return null;
  const cell = (s: { n: number; correct: number } | undefined) => {
    if (!s?.n) return { bg: 'transparent', txt: '–' };
    const p = s.correct / s.n;
    const hue = Math.round(p * 120); // red → green
    return { bg: `hsl(${hue} 55% 42% / ${0.25 + Math.min(1, s.n / 20) * 0.55})`, txt: `${Math.round(p * 100)}` };
  };
  return (
    <div className="heat" data-heatmap="1">
      <h3>{tx.heat}</h3>
      <small className="field-hint">{tx.heatHint}</small>
      <div className="roster-wrap">
        <table className="roster heat-table">
          <thead>
            <tr>
              <th>{t.nickname}</th>
              <th>{tx.minutes}</th>
              {shown.map((k) => (
                <th key={k} title={t.skillNames[k]}>
                  {t.skillNames[k]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {c.students.map((s) => {
              const m = minutes[s.userId] ?? 0;
              const behind = !s.weekXp && !m;
              return (
                <tr key={s.userId} className={behind ? 'behind' : ''}>
                  <td>
                    {s.name}
                    {behind && <small className="behind-tag"> · {tx.behind}</small>}
                  </td>
                  <td dir="ltr">{m}</td>
                  {shown.map((k) => {
                    const x = cell(s.skills[k]);
                    return (
                      <td key={k} style={{ background: x.bg }} dir="ltr">
                        {x.txt}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- student

export function MyAssignmentsList({ items, lang, t, onOpen, fresh }: { items: AssignItem[]; lang: Lang; t: Strings; onOpen: (a: AssignItem) => void; /** New since the last visit (SPEC-CLASS-NOTIFICATIONS §4.5). */ fresh?: Set<string> }) {
  const tx = TX[lang];
  if (!items.length) return null;
  return (
    <section className="set-card my-assign" data-my-assignments="1">
      <h2>{tx.mine}</h2>
      <ul className="assign-list">
        {items.map((a) => {
          const last = a.submissions[0];
          const st = assignState(a);
          const ok = st === 'passed';
          const said = a.submissions.find((s) => s.comment || s.mark);
          const he = lang === 'he';
          return (
            <li key={a.id} className={ok ? 'done' : st === 'again' ? 'again' : ''} data-assign-state={st}>
              <div className="ma-main">
                <b>
                  {itemTitle(a, lang, t)}
                  {fresh?.has(a.id) && <span className="new-mark" data-new-assignment={a.id}>{he ? 'חדש' : 'New'}</span>}
                  {a.personal && <span className="tag-mark" data-personal="1">{he ? 'רק לך' : 'Just for you'}</span>}
                  {wasUpdated(a) && <span className="tag-mark">{he ? 'עודכן' : 'Updated'}</span>}
                </b>
                {st === 'again' && <small className="ma-again" data-again="1">{he ? 'המורה ביקש לנגן שוב. ההגשה הבאה נבדקת מחדש.' : 'Your teacher asked for another take. The next one is checked again.'}</small>}
                <small>
                  {a.className}
                  {a.targetBpm ? <> · <bdi dir="ltr">♩={a.targetBpm}</bdi></> : ''}
                  {a.dueOn ? ` · ${t.dueLabel} ${a.dueOn}` : ''}
                  {last && st !== 'again' && !sectionLine(last.metrics, lang) ? ` · ${tx.sent} ${Math.round((last.score ?? 0) * 100)}% (${ok ? tx.pass : tx.try})` : ''}
                </small>
                {last && sectionLine(last.metrics, lang) && <small data-section-line="1">{sectionLine(last.metrics, lang)}</small>}
                {a.note && <small className="ma-note">{a.note}</small>}
                {/* SPEC-PROGRESS-CHARTS §3 (phase 8): the assignment's burn-up — items closed against the due date */}
                {a.kind !== 'focus' && a.kind !== 'piece' && (() => {
                  const b = burnup(a, localDay(new Date()));
                  return b.total > 1 ? <BurnUpRow b={b} kind={a.kind} title={tx.progressOf} lang={lang} /> : null;
                })()}
                {said && (
                  <small className="ma-teacher">
                    {tx.teacherSays}: {said.mark ? `${tx[said.mark]} — ` : ''}
                    {said.comment ?? ''}
                  </small>
                )}
              </div>
              {(a.kind !== 'piece' || isTeacherScoreRef(a.ref)) && (
                <button className="btn ghost small" onClick={() => onOpen(a)} data-open-assignment={a.id}>
                  {tx.open}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The parent link is OFF until rebuilt with sign-in and an expiry (src/engine/safety.ts PARENT_LINK_ON). */
export function ParentLinkCard({ lang }: { lang: Lang }) {
  if (!PARENT_LINK_ON) return null;
  return <ParentLinkCardOn lang={lang} />;
}

function ParentLinkCardOn({ lang }: { lang: Lang }) {
  const tx = TX[lang];
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const tok = await createDigestLink();
      setLink(`${location.origin}${location.pathname}#/digest/${tok}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="set-card parent-link" data-parent-link="1">
      <h2>{tx.parent}</h2>
      <p className="field-hint">{tx.parentHint}</p>
      {link ? (
        <div className="pl-row">
          <input readOnly value={link} dir="ltr" aria-label={tx.parent} onFocus={(e) => e.target.select()} />
          <button
            className="btn ghost small"
            onClick={() => {
              void navigator.clipboard?.writeText(link).then(() => setCopied(true));
            }}
          >
            {copied ? tx.copied : tx.copy}
          </button>
          <button className="btn ghost small" onClick={() => void revokeDigestLink().then(() => setLink(null))}>
            {tx.revoke}
          </button>
        </div>
      ) : (
        <button className="btn ghost small" disabled={busy} onClick={() => void make()} data-make-parent-link="1">
          {tx.make}
        </button>
      )}
    </section>
  );
}

/** The parent page (#/digest/<token>): no sign-in. */
export function DigestScreen({ token, lang, t, onHome }: { token: string; lang: Lang; t: Strings; onHome: () => void }) {
  const [d, setD] = useState<Digest | null | 'none'>(null);
  useEffect(() => {
    // the parent link is off (PARENT_LINK_ON): no token is read; the page says the link is not active
    if (!PARENT_LINK_ON) return setD('none');
    void readDigest(token).then((x) => setD(x ?? 'none'), () => setD('none'));
  }, [token]);
  const he = lang === 'he';
  return (
    <main className="panel-screen digest" data-digest="1">
      <header className="screen-head">
        <h1>{he ? 'סיכום שבועי' : 'Weekly summary'}</h1>
      </header>
      {d === null && <p className="field-hint">…</p>}
      {d === 'none' && <p className="set-card">{he ? 'הקישור לא פעיל.' : 'This link is not active.'}</p>}
      {d && d !== 'none' && (
        <>
          <h2>{d.name}</h2>
          <div className="digest-stats">
            <div>
              <b>{d.days}</b>
              <small>{he ? 'ימי אימון השבוע' : 'days practiced this week'}</small>
            </div>
            <div>
              <b>{d.sessions}</b>
              <small>{he ? 'אימונים' : 'sessions'}</small>
            </div>
            <div>
              <b>{d.streak}</b>
              <small>{he ? 'ימים ברצף' : 'day streak'}</small>
            </div>
            <div>
              <b>{d.xp}</b>
              <small>XP</small>
            </div>
            {d.minutes > 0 && (
              <div>
                <b>{d.minutes}</b>
                <small>{he ? 'דקות במשימות' : 'minutes on assignments'}</small>
              </div>
            )}
          </div>
          {/* SPEC-PROGRESS-CHARTS §4.2: the simple version — tiles, the practice calendar, the week's minutes */}
          <DigestOverTime token={token} lang={lang} />
          {d.mastered.length > 0 && (
            <section className="set-card">
              <h3>{he ? 'נסגר החודש' : 'Closed this month'}</h3>
              <p>{d.mastered.map((k) => t.skillNames[k as keyof Strings['skillNames']] ?? k).join(' · ')}</p>
            </section>
          )}
          {d.comments.length > 0 && (
            <section className="set-card">
              <h3>{he ? 'מהמורה' : 'From the teacher'}</h3>
              <ul className="assign-list">
                {d.comments.map((c, i) => (
                  <li key={i}>
                    <span>{c.comment}</span>
                    <small dir="ltr">{new Date(c.at).toLocaleDateString(intlTag(lang))}</small>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      <button className="btn ghost small" onClick={onHome}>
        {he ? 'לאפליקציה' : 'Open the app'}
      </button>
    </main>
  );
}
