// Dev-only (#/dev/graph?v=piece1|piece6|drill|ear|wm-mid|wm-mid-open|wm-end|wm-end-open&lang=he|en&theme=light|dark):
// the session graph in the one debrief and the workout map, with the mockups' long, real-like data
// (docs/mockups/session-graph.html, docs/mockups/workout-map.html), for screenshots. Not in the app's flow.
import { useEffect } from 'react';
import type { Bi, Frame, FrameTake, FrameUnit } from '../../engine/sessionFrame/model';
import { lessonFrame, paceGoalLine, summaryFrame, workoutFrame } from '../../engine/sessionFrame/summary';
import { SessionFrame } from '../session/SessionFrame';
import { WorkoutMap, type MapBlock } from '../WorkoutMap';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const theme = q.get('theme') === 'dark' ? 'dark' : 'light';
const v = q.get('v') ?? 'piece1';
const MAP_VIEWS = ['wm-mid', 'wm-mid-open', 'wm-end', 'wm-end-open'];
const bi = (en: string, he: string): Bi => ({ en, he });
const at = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();

const R = { c: 'clean', a: 'almost', m: 'miss' } as const;
const res = (s: string) => [...s].map((k) => R[k as 'c' | 'a' | 'm']);

function units(day6: boolean): FrameUnit[] {
  return Array.from({ length: 32 }, (_, i) => {
    const u = (state: FrameUnit['state'], best: number, today?: FrameUnit['today']): FrameUnit => ({ id: String(i), label: String(i + 1), best, target: 88, state, ...(today ? { today } : {}) });
    if (!day6) return i < 8 ? u('clean', 66 + (i % 3) * 6, 'new') : i < 12 ? u('clean', 50, 'new') : i < 16 ? u('learning', 0, 'new') : u('none', 0);
    return i < 6 ? u('target', 88) : i < 9 ? u('target', 88, 'up') : i < 16 ? u('clean', 76, i === 13 ? 'down' : i < 12 ? 'up' : undefined) : i < 20 ? u('clean', 50, 'new') : i < 24 ? u('learning', 0) : u('none', 0);
  });
}

function piece(day6: boolean): Frame {
  const bars = [4, 4, 4, 6, 6, 6, 8, 8, 8, 8, 12, 12, 12, 12, 16, 16, 16, 16];
  const tempo = [60, 60, 63, 60, 63, 66, 60, 63, 66, 69, 60, 63, 66, 69, 63, 66, 69, 72];
  const r = res('accmacacmaccmaaccc');
  const list: FrameTake[] = bars.map((b, i) => ({ bars: day6 ? b + 16 : b, tempo: tempo[i] + (day6 ? 8 : 0), res: r[i] }));
  const base = summaryFrame({ module: 'key', title: bi('Minuet in G major, BWV Anh. 114', 'מינואט בסול מז׳ור, BWV Anh. 114'), head: day6 ? [bi('+4 bars', '+4 תיבות'), bi('♩72 → ♩80', '♩72 ← ♩80'), bi('+3 at target', '+3 ביעד')] : [bi('+16 bars', '+16 תיבות'), bi('♩60 → ♩72', '♩60 ← ♩72')], effort: { minutes: day6 ? 27 : 24, takes: day6 ? 21 : 18, clean: day6 ? 14 : 9 } });
  const sessions = day6 ? [0.12, 0.24, 0.31, 0.44, 0.55, 0.64].map((ready, i) => ({ i: i + 1, at: at(5 - i), ready, minutes: 24 })) : [{ i: 1, at: at(0), ready: 0.12, minutes: 24 }];
  return {
    ...base,
    module: 'piece',
    scope: bi('Whole piece at ♩88', 'כל היצירה ב־♩88'),
    target: 88,
    layout: { kind: 'bars', per: 4 },
    units: units(day6),
    sessions,
    totals: { sessions: sessions.length, minutes: day6 ? 141 : 24 },
    session: sessions.length,
    left: { toLearn: day6 ? 8 : 16, belowTarget: day6 ? 23 : 32 },
    goals: day6
      ? [{ text: bi('Bars 7–9 at ♩88', 'תיבות ⁨7–9⁩ ב־♩88'), state: 'met', value: bi('3 of 3', '3 מתוך 3') }, { text: bi('Open bars 17–24', 'לפתוח תיבות ⁨17–24⁩'), state: 'part', value: bi('4', '4') }]
      : [{ text: bi('Open bars 1–16', 'לפתוח תיבות ⁨1–16⁩'), state: 'met', value: bi('16', '16') }, { text: bi('Bars 1–8 clean at ♩72', 'תיבות ⁨1–8⁩ נקיות ב־♩72'), state: 'part', value: bi('♩69', '♩69') }],
    next: day6 ? bi('Next time: bar 14 back to ♩80, then open 21–24', 'בפעם הבאה: תיבה 14 חזרה ל־♩80, ואז לפתוח ⁨21–24⁩') : bi('Next time: bars 13–16 at ♩66, then open 17–20', 'בפעם הבאה: תיבות ⁨13–16⁩ ב־♩66, ואז לפתוח ⁨17–20⁩'),
    takes: { axis: 'take', list },
  };
}

function drill(): Frame {
  const tempo = [0, 0, 96, 96, 100, 100, 104, 100, 104, 104, 108, 104, 0, 92, 96, 100, 100, 104, 104, 108, 108, 104, 108, 108];
  const r = res('aaccacmcaacmccacccacccccc');
  const base = summaryFrame({ module: 'key', title: bi('Major scales, hands together', 'סולמות מז׳ור, שתי ידיים'), head: [bi('♩96 → ♩108', '♩96 ← ♩108'), bi('+3 at target', '+3 תרגילים ביעד')], effort: { minutes: 18, takes: 24, clean: 15 } });
  const cols = ['E♭', 'A♭', 'D♭', 'F'];
  const rows = ['scale', 'arp', 'cadence'];
  const us: FrameUnit[] = rows.flatMap((row, ri) => cols.map((col, ci) => ({ id: `${row}:${col}`, row, col, best: [104, 108, 96, 0][ci] - ri * 4, target: 104, state: ci === 3 ? 'learning' : ci === 2 ? 'clean' : 'target', ...(ci < 2 ? { today: 'up' as const } : {}) })));
  return {
    ...base,
    module: 'key',
    scope: bi('E♭ major at level target', 'מי♭ מז׳ור ביעד הרמה'),
    target: null,
    layout: { kind: 'grid', rows, cols, rowLabels: [bi('Scale', 'סולם'), bi('Arpeggio', 'ארפג׳יו'), bi('Cadence', 'קדנצה')] },
    units: us,
    sessions: [{ i: 9, at: at(0), ready: 0.62, minutes: 18 }],
    totals: { sessions: 9, minutes: 160 },
    session: 9,
    left: { toLearn: 0, belowTarget: 3 },
    goals: [{ text: bi('E♭ and A♭ at ♩104', 'E♭ ו־A♭ ב־♩104'), state: 'met', value: bi('♩108', '♩108') }, { text: bi('D♭ clean, untimed then in time', 'D♭ נקי, בלי קצב ואז בקצב'), state: 'part', value: bi('♩100', '♩100') }],
    next: bi('Next time: D♭ at ♩104, then B major untimed', 'בפעם הבאה: D♭ ב־♩104, ואז B מז׳ור בלי קצב'),
    takes: { axis: 'take', list: tempo.map((t, i) => ({ tempo: t, res: r[i] })) },
  };
}

function ear(): Frame {
  const r = res('ccaccmccccacccccmacccccccccacc');
  const base = lessonFrame({
    title: bi('Intervals by ear', 'מרווחים מהשמיעה'),
    done: bi('Lesson complete', 'השיעור הושלם'),
    score: 91,
    stars: 3,
    firstTry: 24,
    total: 30,
    xp: 45,
    medianMs: 2100,
    labels: { score: bi('Score', 'ציון'), stars: bi('Stars', 'כוכבים'), accuracy: bi('Right first time', 'נכון מיד'), xp: bi('XP', 'XP'), time: bi('Answer time', 'זמן תשובה') },
    small: bi(paceGoalLine('Pace goal', 2500, 26, 30, false), paceGoalLine('יעד קצב', 2500, 26, 30, true)),
    takes: { axis: 'question', list: r.map((x) => ({ res: x })) },
  });
  return { ...base, next: bi('Next time: minor 6th against major 6th, sung back', 'בפעם הבאה: סקסטה קטנה מול גדולה, עם שירה חוזרת') };
}

const BLOCKS: MapBlock[] = [
  { id: 't', area: 'Technique', subs: lang === 'he' ? ['סולמות', 'ארפג׳יו'] : ['Scales', 'Arpeggios'], minutes: 6 },
  { id: 'h', area: 'Harmony', subs: lang === 'he' ? ['בניית אקורדים', 'חיבור אקורדים'] : ['Building chords', 'Connecting chords'], minutes: 6 },
  { id: 'e', area: 'By ear', subs: lang === 'he' ? ['מנגינה מהשמיעה', 'טרנספוזיציה'] : ['Melody by ear', 'Transposition'], minutes: 7 },
  { id: 's', area: 'Sight-reading', subs: lang === 'he' ? ['קריאה מהדף'] : ['Sight-reading'], minutes: 5 },
  { id: 'i', area: 'Improvisation', subs: lang === 'he' ? ['בניית קווים', 'אוצר מילים'] : ['Lines', 'Vocabulary'], minutes: 6 },
  { id: 'r', area: 'Repertoire', subs: lang === 'he' ? ['מינואט בסול'] : ['Minuet in G'], minutes: 8 },
];

export function GraphGallery() {
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = theme;
    r.lang = lang;
    r.dir = lang === 'he' ? 'rtl' : 'ltr';
  }, []);
  const none = () => {};
  if (MAP_VIEWS.includes(v)) {
    const end = v === 'wm-end' || v === 'wm-end-open';
    const open = v === 'wm-mid-open' || v === 'wm-end-open';
    return (
      <div className="app" data-dev-graph={v}>
        <WorkoutMap lang={lang} blocks={BLOCKS} at={end ? BLOCKS.length : 2} {...(end ? {} : { leftMs: () => 252_000, plannedMs: 420_000 })} defaultOpen={open} />
        {end ? (
          <SessionFrame mode="exit" frame={workoutFrame({ minutes: 38, parts: [bi('E♭ major at ♩108', 'מי♭ מז׳ור ב־♩108'), bi('+4 bars in the Minuet', '+4 תיבות במינואט')], ring: { nowMin: 142, goalMin: 150, upMin: 12, days: 12 }, momentum: 74, next: bi('Tomorrow: Technique leads, Repertoire picks up at bar 21', 'מחר: Technique פותח, Repertoire ממשיך מתיבה 21') })} lang={lang} onBack={none} onDone={none} ownLevelUp />
        ) : (
          <main className="wk-run" dir={lang === 'he' ? 'rtl' : 'ltr'}>
            <h1>{lang === 'he' ? 'מנגינה מהשמיעה' : 'Melody by ear'}</h1>
            <p className="field-hint">{lang === 'he' ? 'הבלוק עצמו (המסך שלו) מתחת למפה' : "The block's own screen sits under the map"}</p>
          </main>
        )}
      </div>
    );
  }
  const f = v === 'piece6' ? piece(true) : v === 'drill' ? drill() : v === 'ear' ? ear() : piece(false);
  return (
    <div className="app" data-dev-graph={v}>
      <SessionFrame mode="exit" frame={f} lang={lang} onBack={none} onDone={none} ownLevelUp practise={v === 'piece1' || v === 'piece6' ? { label: bi('Practise bar 14', 'לתרגל תיבה 14'), go: none } : null} />
    </div>
  );
}
