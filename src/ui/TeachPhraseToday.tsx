// The teacher's phrase on Today (SPEC-TEACHER-CLASS): the card and the small reads it shares with the student's
// assignment page. Kept apart from TeachPhrase.tsx (startup 2026-12-06) so Today does not pull the teacher's sheet and
// the assignment screen into the first chunk; its styles (encore.css, teachphrase.css) are imported up front.
import { useEffect, useState } from 'react';
import type { ItemState } from '../engine/drills/types';
import type { Lick, LickBook } from '../engine/licks';
import { courseOfPlayed } from '../engine/courses';
import { assignTitle, phraseInstOf, requiredKeys } from '../engine/encore/assign';
import { finalHand, keyOrder, nextKey, passedKeys, planOf } from '../engine/encore/phrase';
import { cachedTeacherPhrases, sentKeysOf, subscribeTeacherPhrases, type CachedPhraseAssign } from './teacherPhraseSync';
import { Bi, type Lang } from './encore/bits';
import { intlTag } from '../i18n/translate';

const TX = {
  en: { fromTeacher: 'From the teacher', of: 'of', until: 'due' },
  he: { fromTeacher: 'מהמורה', of: 'מתוך', until: 'עד' },
};

/** The teacher phrases cached on this device, live. */
export function useCached(): CachedPhraseAssign[] {
  const [list, setList] = useState(cachedTeacherPhrases);
  useEffect(() => subscribeTeacherPhrases(() => setList(cachedTeacherPhrases())), []);
  return list;
}
export const dueText = (iso: string | null, lang: Lang) => {
  if (!iso) return '';
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(intlTag(lang === 'he' ? 'he' : 'en', 'en-GB'), { weekday: 'short', day: 'numeric', month: 'numeric' });
};

/** Progress of a teacher phrase: required keys, passed among them, the next key. */
export function progressOf(l: Lick | undefined, items: Record<string, ItemState>, sent: number[]) {
  if (!l) return null;
  const req = requiredKeys(l);
  const passed = new Set([...passedKeys(l, items, phraseInstOf(l), finalHand(l)), ...sent]);
  const done = req.filter((k) => passed.has(k));
  const order = keyOrder(l, planOf(l), phraseInstOf(l)).filter((k) => req.includes(k));
  const next = order.find((k) => !passed.has(k)) ?? nextKey(l, items, phraseInstOf(l));
  return { req, done, next, all: done.length >= req.length };
}

/** Today: the teacher's phrase first while it is due ("From the teacher: ii–V in F · due Thu"), in its course only. */
export function TeacherPhraseTodayCard({ lang, book, items, onOpen, course }: { lang: Lang; book: LickBook | undefined; items: Record<string, ItemState>; onOpen: (hash: string) => void; course: string }) {
  const tx = TX[lang];
  const list = useCached();
  const open = list
    // course separation (owner 2026-12-05): the teacher locks the phrase's instrument, so it is that course's homework
    .filter((c) => courseOfPlayed(c.a.instrument) === course)
    .map((c) => ({ c, l: book?.own?.find((x) => x.id === c.phraseId), sent: sentKeysOf(c.id) }))
    .map((x) => ({ ...x, p: progressOf(x.l, items, x.sent) }))
    .filter((x) => !x.p?.all)
    .sort((x, y) => (x.c.dueOn ?? '9999').localeCompare(y.c.dueOn ?? '9999'));
  const first = open[0];
  if (!first) return null;
  const { c, p } = first;
  return (
    <button type="button" className="tc-card tc-encore tp-today" onClick={() => onOpen(`/teach/a/${c.id}`)} data-today-teacher={c.id}>
      <span className="enc-pill ac tp-pill">{tx.fromTeacher}</span>
      <span className="grow" style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <b>
          <Bi text={assignTitle(c.a, lang)} />
        </b>
        <small className="tc-hint">
          {p ? (
            <>
              <bdi dir="ltr">{p.done.length}</bdi> {tx.of} <bdi dir="ltr">{p.req.length}</bdi>
            </>
          ) : null}
          {c.dueOn ? (
            <>
              {' · '}
              {tx.until} <bdi>{dueText(c.dueOn, lang)}</bdi>
            </>
          ) : null}
        </small>
      </span>
    </button>
  );
}
