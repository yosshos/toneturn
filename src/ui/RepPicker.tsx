// The daily workout's Repertoire picker (docs/SPEC-WORKOUT-PICKER.md §3, mockup docs/mockups/workout-picker.html): one
// sheet (a bottom sheet at 390, a centred dialog on wide: the kit Sheet), three suggestions from the one need engine
// (engine/workoutPick.ts → progressView pieceShelf → repLadder shelfOf), the need line in the library's words
// (pieceNeed.tsx), one primary button. Words only here; nothing is ranked or computed. No emoji, never a zero.

import { useState } from 'react';
import { libraryItem } from '../content/classicalLibrary';
import { standardById } from '../engine/standardsLib';
import { hasPdMelody } from '../engine/tunes/rank';
import { etudePartOfLib, ETUDE_PART_NAME } from '../engine/etudes';
import { levelLabel } from '../engine/levelLabel';
import type { Fill, PieceNeed } from '../engine/repLadder';
import { preselectRole, type PickSub, type PickerView, type WorkoutPick } from '../engine/workoutPick';
import { Icon } from './icons';
import { Segmented, Sheet } from './kit';
import { ComposerPortrait } from './ComposerPortrait';
import { CLS, needKindText, TUNE_CLS, TUNE_FILL } from './pieceNeed';
import { tuneRoleName } from './tuneRoleName';
import { clsName, PERIOD } from './RepShelf';
import type { Period } from '../engine/library/schema';

type Lang = 'en' | 'he';

const TX = {
  en: { title: 'Repertoire', sub: 'What to play today', tabs: { pieces: 'Pieces', etudes: 'Études', standards: 'Standards' }, calm: 'Everything for the next level is in place. Pieces at your level:', calmTunes: 'Everything for the next level is in place. Tunes at your level:', fills: 'Fills it', legend: 'closes the need named above.', role: 'Role', start: 'Choose and start', notePiece: 'It stays your Repertoire piece until you finish it. You can change it any time.', noteEtude: 'It stays your Repertoire étude until you finish it. You can change it any time.', noteTune: 'It stays your Repertoire tune until it counts or you change it.', browse: { pieces: 'Browse the whole library', etudes: 'Browse all études', standards: 'Browse all standards' }, now: 'Now', bars: 'bars', toward: 'Toward', newKey: 'a new key' },
  he: { title: 'רפרטואר', sub: 'מה לנגן היום', tabs: { pieces: 'יצירות', etudes: 'אטיודים', standards: 'סטנדרטים' }, calm: 'כל מה שהרמה הבאה דורשת כבר בידיכם. יצירות ברמה שלכם:', calmTunes: 'כל מה שהרמה הבאה דורשת כבר בידיכם. שירים ברמה שלכם:', fills: 'משלים', legend: 'זה סוגר את הצורך שנקוב מעליו.', role: 'תפקיד', start: 'לבחור ולהתחיל', notePiece: 'זה נשאר היצירה שלכם ברפרטואר עד שתסיימו. אפשר להחליף בכל עת.', noteEtude: 'זה נשאר האטיוד שלכם ברפרטואר עד שתסיימו. אפשר להחליף בכל עת.', noteTune: 'זה נשאר השיר שלכם ברפרטואר עד שייספר או עד שתחליפו.', browse: { pieces: 'לכל הספרייה', etudes: 'לכל האטיודים', standards: 'לכל הסטנדרטים' }, now: 'עכשיו', bars: 'תיבות', toward: 'לקראת', newKey: 'סולם חדש' },
};

/** The title up to its first parenthesis (§3.3: the full title is on the piece page). */
export const shortTitle = (t: string): string => t.replace(/\s*\(.*$/, '').trim() || t;

/** A Role's one line (§3.4): what it plays, rights decide melody or improvisation, and whether it closes the need. */
function roleHint(role: string, melody: boolean, closes: boolean, lang: Lang): string {
  const he = lang === 'he';
  const tail = closes ? (he ? ' זה סוגר את הצורך שלמעלה.' : ' It closes the need above.') : '';
  if (role === 'solo') return (melody ? (he ? 'תבנית ביד שמאל, והמנגינה ביד ימין.' : 'a left-hand pattern, and the melody in your right hand.') : he ? 'תבנית ביד שמאל, ויד ימין מאלתרת (לשיר הזה לא מוגשת מנגינה).' : 'a left-hand pattern, and your right hand improvises (no melody is served for this tune).') + tail;
  if (role === 'comp') return (he ? 'האקורדים בקצב ליווי. נספר בליווי.' : 'the chords in a comping rhythm. It counts in Comping.') + tail;
  return (he ? 'קו מאולתר על המהלך. נספר באלתור.' : 'a line over the changes. It counts in Improvisation.') + tail;
}

/** One thing a pick fills, in the picker's words (a period names the piece's own period, a tune's class its form kind). */
function fillWord(f: Fill, sub: PickSub, target: number, lang: Lang, period?: string): string {
  const he = lang === 'he';
  if (f === 'level') return levelLabel(target, lang);
  if (f === 'key') return TX[lang].newKey;
  if (f === 'fingers' || f === 'figures') return ETUDE_PART_NAME[f][lang];
  if (f === 'period') return period && period in PERIOD ? PERIOD[period as Period][lang] : he ? 'תקופה אחרת' : 'another period';
  if (f === 'improv-rh' || f === 'melody') return TUNE_FILL[f][lang];
  if (sub === 'standards') return TUNE_CLS[f][lang];
  if (f === 'C' && period && period in PERIOD) return PERIOD[period as Period][lang];
  return he ? CLS[f].he : CLS[f].en.toLowerCase();
}

export interface RepPickerProps {
  lang: Lang;
  view: PickerView;
  /** The roles of the learner's tunes track (ids, in order) and the realisation Role (Solo). */
  roles: string[];
  realisation: string | null;
  /** The item in progress, when the sheet was opened by Change (§3.5: marked "Now"). */
  current?: string | null;
  onTab: (sub: PickSub) => void;
  onChoose: (pick: WorkoutPick, role: string | null) => void;
  onBrowse: (sub: PickSub) => void;
  onClose: () => void;
}

export function RepPicker({ lang, view, roles, realisation, current, onTab, onChoose, onBrowse, onClose }: RepPickerProps) {
  const tx = TX[lang];
  const he = lang === 'he';
  const { sub, need, picks, tabs } = view;
  const target = view.target ?? 0;
  const [sel, setSel] = useState<string | null>(null);
  const chosen = picks.find((p) => p.exId === sel) ?? picks.find((p) => p.exId !== current) ?? picks[0] ?? null;
  // §3.4 the Role that closes the need (a direction the realisation Role gives), else the first Role (Comp)
  const pre = preselectRole(need, roles.map((id) => ({ id, ...(id === realisation ? { credit: 'realisation' } : {}) })));
  const closing = pre.closes ? pre.role : null;
  const [role, setRole] = useState<string | null>(null);
  const roleNow = sub === 'standards' ? (role ?? pre.role) : null;
  const anyFills = picks.some((p) => p.fills.length > 0);
  const needLine = (n: PieceNeed) => `${tx.toward} ${levelLabel(n.target, lang)}: ${needKindText(n.kind, n, lang, sub)}`;
  const tune = (p: WorkoutPick) => (p.ref.kind === 'tune' ? standardById(p.ref.tuneId) : undefined);
  const row = (p: WorkoutPick) => {
    const on = chosen?.exId === p.exId;
    const isNow = current === p.exId;
    let title = p.exId;
    let hint: React.ReactNode = null;
    let period: string | undefined;
    let portrait: React.ReactNode = null;
    if (p.ref.kind === 'piece') {
      const it = libraryItem(p.ref.libId);
      if (it) {
        title = shortTitle(it.title[lang]);
        period = it.period;
        const part = etudePartOfLib(it.id);
        const kind = part ? ETUDE_PART_NAME[part][lang] : clsName(p.cls ?? it.character, lang, it.period);
        hint = (
          <>
            <bdi>{shortTitle(it.composer[lang])}</bdi>
            {it.catalogue && (
              <>
                {' · '}
                <bdi dir="ltr">{it.catalogue}</bdi>
              </>
            )}
            {!p.fills.length || !part ? <> · {kind}</> : null}
          </>
        );
        portrait = <ComposerPortrait k={it.composerKey} size={40} />;
      }
    } else {
      const rec = tune(p);
      if (rec) {
        title = rec.title.en;
        const form = rec.form.name === 'blues' ? (he ? 'בלוז' : 'Blues') : rec.form.name === 'through' || rec.form.name === 'other' || rec.form.name === 'rhythm' ? null : rec.form.name;
        hint = (
          <>
            {form && (form === 'Blues' || form === 'בלוז' ? form : <bdi dir="ltr">{form}</bdi>)}
            {form && ' · '}
            {rec.form.bars} {tx.bars}
          </>
        );
      }
    }
    return (
      <button key={p.exId} type="button" role="radio" aria-checked={on} className={`rp-cand ${on ? 'sel' : ''}`} onClick={() => setSel(p.exId)} data-rp-pick={p.exId} data-rp-fills={p.fills.join(' ') || undefined}>
        <span className="rp-radio" aria-hidden="true" />
        {portrait}
        <span className="rp-tx">
          <b dir={he ? 'rtl' : 'ltr'}>{p.ref.kind === 'tune' ? <bdi>{title}</bdi> : title}</b>
          {hint && <small dir={he ? 'rtl' : 'ltr'}>{hint}</small>}
          {p.fills.length > 0 && (
            <small className="rp-fills" dir="auto">
              {tx.fills}: {p.fills.map((f) => fillWord(f, sub, target, lang, period)).join(he ? ', ' : ', ')}
            </small>
          )}
        </span>
        <span className="rp-lv">{isNow ? tx.now : levelLabel(p.tier, lang)}</span>
      </button>
    );
  };
  const rec = chosen ? tune(chosen) : undefined;
  const melody = !!rec && hasPdMelody(rec);
  const note = sub === 'standards' ? tx.noteTune : sub === 'etudes' ? tx.noteEtude : tx.notePiece;
  return (
    <Sheet
      lang={lang}
      onClose={onClose}
      data-rep-picker={sub}
      title={
        <span className="rp-title">
          {tx.title}
          <small>{tx.sub}</small>
        </span>
      }
      actions={
        <>
          <button type="button" className="btn primary rp-start" disabled={!chosen} onClick={() => chosen && onChoose(chosen, roleNow)} data-rp-start="1">
            <Icon k="play" size={18} />
            <span>{tx.start}</span>
          </button>
          <p className="rp-note" dir="auto">
            {note}
          </p>
          <button type="button" className="link rp-browse" onClick={() => onBrowse(sub)} data-rp-browse={sub}>
            {tx.browse[sub]}
          </button>
        </>
      }
    >
      <div className="rp-body">
        {tabs.length > 1 && <Segmented value={sub} options={tabs.map((x) => ({ id: x, label: tx.tabs[x] }))} onChange={(x) => (setSel(null), onTab(x))} label={tx.title} data-rp-tabs="1" />}
        <p className={`rp-need ${need ? '' : 'calm'}`} dir="auto" data-rp-need={need?.kind ?? 'none'}>
          <Icon k="target" size={17} />
          <span>{need ? needLine(need) : sub === 'standards' ? tx.calmTunes : tx.calm}</span>
        </p>
        <div className="rp-cands" role="radiogroup" aria-label={tx.sub}>
          {picks.map(row)}
        </div>
        {sub === 'standards' && roles.length > 0 && roleNow && (
          <div className="rp-roles">
            <span className="rp-lab">{tx.role}</span>
            <div className="rp-rchips" role="radiogroup" aria-label={tx.role}>
              {roles.map((r) => (
                <button key={r} type="button" role="radio" aria-checked={roleNow === r} className={`rp-rchip ${roleNow === r ? 'on' : ''}`} onClick={() => setRole(r)} data-rp-role={r}>
                  <bdi>{tuneRoleName(r)}</bdi>
                </button>
              ))}
            </div>
            <p className="rp-rhint" dir="auto">
              <bdi>{tuneRoleName(roleNow)}</bdi>: {roleHint(roleNow, melody, roleNow === closing, lang)}
            </p>
          </div>
        )}
        {anyFills && (
          <p className="rp-leg" dir="auto" data-rp-legend="1">
            <b>{tx.fills}</b> <span>{tx.legend}</span>
          </p>
        )}
      </div>
    </Sheet>
  );
}
