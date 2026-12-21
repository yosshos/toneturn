// Dev-only (#/dev/lesson?lang=he|en&s=...&course=ear|keys|voice|guitar, with ?sim in the page's query): the real lesson screen
// on one item, for screenshots of the ear lesson frame (owner 2026-12-20). The scenarios open the same LessonScreen the
// path and the daily workout's ear block use — no copy of the screen:
//   count    a timed sung line (the shared count-in, then the take)
//   low      a sung note in a low voice (E-flat), the trace inside the view
//   flat     a note name asked in B-flat, buttons (a miss shows a flat name in the feedback)
//   rapid    find the note on the staff and play it (rapid-fire)
//   play     "the 3rd, 2nd and 1st degrees of D major": played in the keys course, sung in the Voice course
//   playone  a heard note, answered by playing it
//   degree   a degree question (still said or tapped in every course)
//   beat     the shared count-in mark on its own (every beat of a one-bar and a two-bar count-in; the headless sim does not run the beat clock)
//   gate     the lesson gate sheet over the lesson (a new concept; `known=1` for the known-from-playing one)
import { useEffect, useMemo } from 'react';
import { COURSE_DEFS } from '../../engine/registry';
import { absNoteQuestion, degreeQuestion, degrees135, nameSeqQuestion, noteNameQuestion, singQuestion, singSeqQuestion, type LessonDef, type Question } from '../../engine/lesson';
import { pc } from '../../engine/pitch';
import { genTopic } from '../../engine/topicKit';
import '../../engine/topicsInstrument';
import type { CourseId } from '../../engine/courses';
import { STRINGS } from '../../i18n/strings';
import { DEFAULT_SETTINGS, type Settings } from '../../storage/progress';
import { LessonScreen } from '../Lesson';
import { CountInBeat } from '../PulseNotes';
import { LessonGate } from '../LessonGate';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const scenario = q.get('s') ?? 'play';
const course = (q.get('course') ?? (scenario === 'play' || scenario === 'playone' ? 'keys' : 'ear')) as CourseId;
const mode = q.get('mode') === 'buttons' ? 'buttons' : 'voice';

function questionsOf(): Question[] {
  switch (scenario) {
    case 'count':
      return [singSeqQuestion('g1', pc('D'), [1, 3, 5])];
    case 'low':
      return [singQuestion('g1', { letter: 'E', acc: -1 }, 1)];
    case 'flat':
      return [noteNameQuestion('g1', { letter: 'B', acc: -1 }, 3, false), noteNameQuestion('g2', { letter: 'B', acc: -1 }, 7, true)];
    case 'rapid':
      return [0, 1, 2, 3, 4].map((i) => genTopic('key-read', 100 + i, 1, `g${i}`) as Question);
    case 'playone':
      return [noteNameQuestion('g1', pc('G'), 5, true), absNoteQuestion('g2', 'F', () => 0.4, ['C', 'D', 'E', 'F', 'G', 'A'], 1200)];
    case 'degree':
      return [degreeQuestion('g1', pc('D'), 3, [1, 2, 3, 4, 5, 6, 7])];
    default:
      return [nameSeqQuestion('g1', pc('D'), [3, 2, 1], 'degrees'), nameSeqQuestion('g2', { letter: 'B', acc: -1 }, [1, 4, 7], 'degrees')];
  }
}

function BeatGallery() {
  return (
    <div className="app">
      <main className="lesson" style={{ display: 'grid', gap: 18, justifyItems: 'center', padding: 24 }}>
        {[[4, 4], [3, 4], [2, 4], [1, 4], [8, 8], [5, 8], [1, 8]].map(([left, total]) => (
          <CountInBeat key={`${left}-${total}`} left={left} total={total} lang={lang} />
        ))}
      </main>
    </div>
  );
}

export function LessonGallery() {
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    // the app's theme attribute (App sets it; the gallery has no App): the pictures and tiles read their themed rules
    document.documentElement.dataset.theme = q.get('theme') === 'dark' || (!q.get('theme') && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }, []);
  const def = useMemo<LessonDef>(() => ({ id: "review", version: 1, skill: 'notes', scoring: { ...degrees135(1).scoring, attemptLimit: 3 }, intro: [], questions: questionsOf() }) as unknown as LessonDef, []);
  if (scenario === 'beat') return <BeatGallery />;
  const sungInst = COURSE_DEFS[course].modes[0].instrument;
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    uiLang: lang,
    outputLang: lang,
    mode,
    activeCourse: course,
    courses: [course],
    instrument: sungInst === 'voice' ? 'voice' : 'keys',
    voiceRange: scenario === 'low' ? { low: 40, high: 55 } : DEFAULT_SETTINGS.voiceRange,
  };
  const gate = scenario === 'gate' ? { title: lang === 'he' ? 'מרווחים' : 'Intervals', known: q.get('known') === '1', lesson: () => {}, practice: () => {}, skip: () => {} } : null;
  return (
    <div className="app with-side">
    {gate && <LessonGate lang={lang} spec={gate} onClose={() => {}} />}
    <LessonScreen
      t={STRINGS[lang]}
      lessonId="topic"
      lessonDef={def}
      settings={settings}
      autoStart
      playerName={null}
      onMode={() => {}}
      onExit={() => {}}
      onAgain={() => {}}
      onNext={null}
      onProgress={() => {}}
    />
    </div>
  );
}
