// Dev-only (#/dev/kit?lang=he|en&theme=light|dark): the kit's Stage 0 pieces (docs/AUDIT-DESIGN-CONFORMANCE-2026-12-20.md)
// in every state, for screenshots: Toggle, Field (input, select, error), AnswerTile (idle, right, wrong, dim) in an
// AnswerGrid, TakeButton (each state, both sizes), Legend, FeedbackLine (right, almost, wrong with "Why?"). Built from the
// kit only (tests/designConformance.test.ts keeps this file at zero), so it is also the kit's reference page.

import { useEffect, useRef, useState } from 'react';
import { AnswerGrid, AnswerTile, Card, FeedbackLine, Field, Legend, Swatch, TakeButton, Toggle } from '../kit';
import { FeedbackMark } from '../FeedbackMark';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const theme = q.get('theme') === 'dark' ? 'dark' : 'light';

const TX = {
  he: {
    title: 'רכיבי הקיט', toggle: 'מתג', narrator: 'קריינית', narratorHint: 'קוראת את השאלות בקול', metronome: 'מטרונום בכל תרגיל', locked: 'נעול בינתיים',
    field: 'שדה', name: 'שם', nameHint: 'כך יראו אותך בליגה', email: 'אימייל', emailErr: 'חסר @', key: 'סולם', keys: ['דו מז׳ור', 'סול מז׳ור', 'פה מז׳ור'],
    tiles: 'אריחי תשובה', ask: 'איזה תו הוא הטרצה?', take: 'כפתור טייק', legend: 'מקרא', feedback: 'שורת משוב',
    right: 'נכון', wrong: 'טעות', almost: 'כמעט', mine: 'יד ימין: החלק שלך, נבדק', now: 'התיבה עכשיו',
    scale: 'סולם הגדלים', scaleNote: 'הגודל המוצג בפיקסלים, נמדד בדף עצמו', sample: 'אבגד',
    fbRight: 'נכון, רה', fbAlmost: 'קצת גבוה, כמעט', fbWrong: 'לא, זה מי במול', why: 'נוגן E במקום E♭: חצי טון גבוה. נסו שוב בקצב שלכם.',
  },
  en: {
    title: 'Kit pieces', toggle: 'Toggle', narrator: 'Narrator', narratorHint: 'Reads the questions aloud', metronome: 'Metronome in every drill', locked: 'Locked for now',
    field: 'Field', name: 'Name', nameHint: 'How you appear in the league', email: 'Email', emailErr: 'Missing @', key: 'Key', keys: ['C major', 'G major', 'F major'],
    tiles: 'Answer tiles', ask: 'Which note is degree 3?', take: 'Take button', legend: 'Legend', feedback: 'Feedback line',
    right: 'Right', wrong: 'Wrong', almost: 'Almost', mine: 'Right hand: your part, graded', now: 'The bar now',
    scale: 'Type scale', scaleNote: 'Rendered size in px, measured on this page', sample: 'Aa',
    fbRight: 'Right, D', fbAlmost: 'A little sharp, almost', fbWrong: 'No, that was E-flat', why: 'You played E for E♭: a half step high. Try again in your own time.',
  },
} as const;

/** The --fs-* steps, smallest first: the token file's own list (tests/designConformance.test.ts keeps the labels true). */
const FS = ['2xs', 'xs', 'caption', 'sm', 'md', 'base', 'lg', 'xl', '2xl', 'title', '3xl', 'display'] as const;

/** One type step: the sample set in the token, and the size the browser actually rendered it at (rem on the page's root). */
function ScaleRow({ step, sample }: { step: string; sample: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [px, setPx] = useState('');
  useEffect(() => {
    if (ref.current) setPx(`${Math.round(parseFloat(getComputedStyle(ref.current).fontSize) * 100) / 100}`);
  }, []);
  return (
    <p className="k-field-n" data-fs={step} data-px={px}>
      <span ref={ref} style={{ fontSize: `var(--fs-${step})` }}>
        {sample}
      </span>{' '}
      <bdi dir="ltr">
        --fs-{step}: {px} px
      </bdi>
    </p>
  );
}

export function KitGallery() {
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = theme;
    r.lang = lang;
    r.dir = lang === 'he' ? 'rtl' : 'ltr';
  }, []);
  const t = TX[lang];
  const [narr, setNarr] = useState(true);
  const [metro, setMetro] = useState(false);
  const notes = lang === 'he' ? ['סי♭', 'דו', 'רה', 'מי♭', 'פה', 'סול', 'לה'] : ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A'];
  return (
    <main className="panel-screen" dir={lang === 'he' ? 'rtl' : 'ltr'} data-dev-kit={`${lang}-${theme}`}>
      <h1 className="c2-title">{t.title}</h1>
      <Card title={t.toggle}>
        <Toggle checked={narr} onChange={setNarr} label={t.narrator} hint={t.narratorHint} data-kit="toggle-on" />
        <Toggle checked={metro} onChange={setMetro} label={t.metronome} data-kit="toggle-off" />
        <Toggle checked={false} onChange={() => undefined} label={t.locked} disabled />
      </Card>
      <Card title={t.field}>
        <Field label={t.name} hint={t.nameHint} defaultValue={lang === 'he' ? 'יוסי' : 'Sam'} />
        <Field label={t.email} error={t.emailErr} defaultValue="sam.example.com" dir="ltr" />
        <Field label={t.key} options={t.keys.map((k, i) => ({ id: String(i), label: k }))} defaultValue="1" />
      </Card>
      <Card title={t.tiles} caption={t.ask}>
        <AnswerGrid cols={4} label={t.ask}>
          {notes.map((n, i) => (
            <AnswerTile key={n} kbd={i + 1} state={i === 2 ? 'right' : i === 3 ? 'wrong' : i > 4 ? 'dim' : 'idle'}>
              {n}
            </AnswerTile>
          ))}
        </AnswerGrid>
      </Card>
      <Card title={t.take}>
        <div className="k-chips">
          <TakeButton state={{ k: 'play' }} lang={lang} />
          <TakeButton state={{ k: 'stop' }} lang={lang} />
        </div>
        <div className="k-chips">
          <TakeButton state={{ k: 'ready' }} lang={lang} size="sm" />
          <TakeButton state={{ k: 'count', n: 3 }} lang={lang} size="sm" />
        </div>
        <div className="k-chips">
          <TakeButton state={{ k: 'needs' }} lang={lang} size="sm" />
        </div>
      </Card>
      <Card title={t.legend}>
        <Legend
          lang={lang}
          items={[
            { id: 'right', mark: <FeedbackMark tone="right" />, label: t.right },
            { id: 'almost', mark: <FeedbackMark tone="almost" />, label: t.almost },
            { id: 'wrong', mark: <FeedbackMark tone="wrong" />, label: t.wrong },
            { id: 'now', mark: <Swatch color="var(--fb-almost-soft)" />, label: t.now },
          ]}
        />
      </Card>
      <Card title={t.scale} caption={t.scaleNote}>
        {FS.map((n) => (
          <ScaleRow key={n} step={n} sample={t.sample} />
        ))}
      </Card>
      <Card title={t.feedback}>
        <FeedbackLine tone="right" lang={lang}>
          {t.fbRight}
        </FeedbackLine>
        <FeedbackLine tone="almost" lang={lang}>
          {t.fbAlmost}
        </FeedbackLine>
        <FeedbackLine tone="wrong" lang={lang} why={t.why}>
          {t.fbWrong}
        </FeedbackLine>
      </Card>
    </main>
  );
}
