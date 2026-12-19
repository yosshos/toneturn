// 0.37 "night arcade" pieces (docs/ui-redesign.md): tab bar, what's-new gift and the Play hub.

import { RIcon } from './RecIcon';
import { DOMAIN_COLOR, Glyph, type GlyphKind } from './Glyph';
import { PAPER } from './paper';
import { navArt } from './paper/art-core';
import { PaperSvg } from './paper/Paper';
import { useCourse } from './courseContext';
import { ExamPrepSwitch } from './CourseSwitcher';
import { COURSE_GAMES, COURSE_ROWS, courseGames, courseRows } from './courseRows';
import { drillsBlurb } from './drillAreas';
import { hasTracks, soleTrack } from '../engine/tracks';
import { lastPlace, lastPlaceTitle } from './continuePlace';
import { navCtxOf, practiceGroupOf, practicePlaces, practiceTools, PRACTICE_GROUPS, type NavId } from './navRegistry';
import '../practice3.css';
export { COURSE_GAMES, COURSE_ROWS, courseRows };
import type { CourseId } from '../engine/courses';
import type { TrackId } from '../engine/styles';
import { Icon } from './icons';
import { LineIcon } from './LineIcon';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { DomainId } from '../engine/rating';
import type { Strings } from '../i18n/strings';
import { localDay, ratingsOf, type Progress } from '../storage/progress';
import { weekId } from '../engine/adaptive';
import { CHANGELOG } from '../version';
import { Changelog } from './Changelog';
import type { GameKind } from '../game/memoryGame';
import { tierCard, tierInfo, tierKey, tierSpec } from '../engine/gameTiers';
import { TierBadge } from './TierChips';
import { isTypingTarget } from './typingTarget';
import { ReportButton } from './ReportProblem';
import { SingLineChip } from './SingLineTile';
import { useMidiKeyboard } from './midiKeyboard';

const fill = (s: string, v: Record<string, string | number>) => Object.entries(v).reduce((a, [k, x]) => a.replaceAll(`{${k}}`, String(x)), s);

export const DOMAIN_HUE: Record<DomainId, string> = {
  pitch: 'var(--hue-pitch)',
  time: 'var(--hue-time)',
  memory: 'var(--hue-memory)',
  voice: 'var(--hue-voice)',
  reading: 'var(--hue-reading)',
  creative: 'var(--hue-creative)',
  instrument: 'var(--hue-instrument)',
};

/** Light haptics (where supported, never with reduced motion). */
export function buzz(kind: 'good' | 'bad') {
  if (document.documentElement.dataset.motion === 'reduced' || document.documentElement.dataset.haptics === 'off') return;
  try {
    navigator.vibrate?.(kind === 'good' ? 12 : [18, 40, 18]);
  } catch {
    /* not supported */
  }
}

// ---------------------------------------------------------------------------------------------- tab bar

export type TabId = 'home' | 'arcade' | 'skills' | 'friends' | 'me';
// IA 2026-12-07 (owner): Today · Practice · Progress · Community · Me. The path screen is gone; its concept order feeds
// Today and Progress's "What's next" (#/path lands on Progress).
export const TAB_ROUTES: TabId[] = ['home', 'arcade', 'skills', 'friends', 'me'];
/** Each tab's thin line icon (LineIcon.tsx), the one chrome icon style. */
export const TAB_LINE: Record<TabId, string> = { home: 'today', arcade: 'practice', skills: 'progress', friends: 'community', me: 'me' };

/** A nav icon in the Paper language (src/ui/paper), simplified cut: tab bar, sidebar. */
export function NavIcon({ id, size = 24 }: { id: TabId | 'path' | 'tools' | 'badges'; size?: number }) {
  const a = navArt(id);
  return a ? <PaperSvg art={a} cut="small" width={size} className="nav-pp" /> : null;
}

export function TabBar({ t, route, onGo, dot }: { t: Strings; route: TabId; onGo: (r: TabId) => void; /** Tabs that have something new. */ dot?: Partial<Record<TabId, boolean>> }) {
  const label: Record<TabId, string> = { home: t.tabHome, skills: t.tabProgress, arcade: t.tabPlay, friends: t.tabFriends, me: t.tabMe };
  return (
    <nav className="tabbar c2-nav" aria-label={t.tabsLabel}>
      {TAB_ROUTES.map((r) => (
        <button key={r} className={`tab ${route === r ? 'on' : ''}`} aria-current={route === r ? 'page' : undefined} onClick={() => onGo(r)} data-tab={r}>
          <span className="tab-icon" aria-hidden="true">
            <LineIcon k={TAB_LINE[r]} size={22} />
            {dot?.[r] && <span className="tab-dot" />}
          </span>
          <span className="tab-label">{label[r]}</span>
        </button>
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------------------------- what's new

/** A small gift in the header instead of a big card after updates; a dot while something is unseen. */
export function WhatsNewButton({ t, lang, unseen, onSeen }: { t: Strings; lang: 'he' | 'en'; unseen: boolean; onSeen: () => void }) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const head = CHANGELOG[0];
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => !isTypingTarget(e) && e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', off);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', off);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div className="gift-wrap" ref={ref}>
      <button
        className={`icon-btn gift-btn ${unseen ? 'unseen' : ''}`}
        aria-label={`${t.whatsNew} ${head.version}`}
        aria-expanded={open}
        onClick={() => {
          setOpen((x) => !x);
          setAll(false);
          if (unseen) onSeen();
        }}
      >
        {/* what is new: the Paper chrome gift (2026-11-16) */}
        <Icon k="gift" size={21} className="gift-icon" />
        {unseen && <span className="gift-dot" />}
      </button>
      {open && (
        <div className="gift-pop" role="dialog" aria-label={t.whatsNew}>
          <div className="gift-head">
            <b>{fill(t.newIn, { v: head.version })}</b>
            <button className="icon-btn small" aria-label={t.done} onClick={() => setOpen(false)}>
              <Icon k="close" />
            </button>
          </div>
          {all ? (
            <div className="gift-all">
              <Changelog lang={lang} entries={CHANGELOG.slice(0, 4)} />
            </div>
          ) : (
            <ul className="gift-list">
              {head[lang].slice(0, 3).map((line, i) => (
                <li key={i}>{line.length > 90 ? `${line.slice(0, 88).trimEnd()}…` : line}</li>
              ))}
            </ul>
          )}
          {!all && (
            <button className="link gift-more" onClick={() => setAll(true)}>
              {t.allChanges} <Icon k="fwd" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------- path

/** One road through every lesson disc, measured after layout (so banners and wrapped titles never break it). */
export function useRoad(ref: React.RefObject<HTMLOListElement | null>, key: string) {
  const [road, setRoad] = useState<{ w: number; h: number; d: string; doneD: string | null } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const pts = Array.from(el.querySelectorAll<HTMLElement>('.node')).map((li) => {
        const r = (li.querySelector('.node-disc, .node-bar') ?? li).getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, done: li.classList.contains('done') };
      });
      if (pts.length < 2) return setRoad(null);
      const seg = (a: (typeof pts)[number], b: (typeof pts)[number]) => {
        const dy = (b.y - a.y) / 2;
        return ` C ${a.x} ${a.y + dy}, ${b.x} ${b.y - dy}, ${b.x} ${b.y}`;
      };
      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) d += seg(pts[i - 1], pts[i]);
      // Lit up to the first lesson not done yet.
      const lastDone = pts.findIndex((p) => !p.done);
      const upto = lastDone === -1 ? pts.length - 1 : lastDone;
      let doneD: string | null = null;
      if (upto > 0) {
        doneD = `M ${pts[0].x} ${pts[0].y}`;
        for (let i = 1; i <= upto; i++) doneD += seg(pts[i - 1], pts[i]);
      }
      setRoad({ w: box.width, h: box.height, d, doneD });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, key]);
  return road;
}

// ---------------------------------------------------------------------------------------------- play

/** The 0.38 games (spec AE §8): route, icon, hue and names. */
export type GameCat = 'ear' | 'rhythm' | 'memory' | 'read' | 'voice' | 'instrument' | 'social';
export const GAME_CATS: { id: GameCat; en: string; he: string }[] = [
  { id: 'ear', en: 'Ear & harmony', he: 'שמיעה והרמוניה' },
  { id: 'rhythm', en: 'Rhythm', he: 'קצב' },
  { id: 'memory', en: 'Memory', he: 'זיכרון' },
  { id: 'read', en: 'Reading & theory', he: 'קריאה ותיאוריה' },
  { id: 'voice', en: 'Voice', he: 'קול' },
  { id: 'instrument', en: 'Instrument & sound', he: 'כלי וסאונד' },
  { id: 'social', en: 'Against others', he: 'מול אחרים' },
];
export const GAMES2: { id: 'drills' | 'highway' | 'flight' | 'melodypuzzle' | 'nametune' | 'tuneup' | 'pitchmemory' | 'rush-chord' | 'rush-note' | 'rush-fretboard' | 'rush-interval' | 'rush-keysig' | 'rush-progression' | 'peakhunter' | 'rush-voicing' | 'rush-scale' | 'rush-standard' | 'reharm' | 'transcribe' | 'bhtime' | 'riffecho' | 'polylock' | 'land' | 'groove-echo' | 'odd-echo' | 'time-lock' | 'ghost-control' | 'rudiment-rush' | 'groove-off' | 'playback' | 'voicingsprint' | 'changerace' | 'walkchanges' | 'rootsear' | 'harmonyhold' | 'singinterval' | 'kitread' | 'namegroove' | 'guidetone' | 'call5432' | 'enclosure' | 'crossword' | 'holdnote' | 'bordercontrol' | 'whichbrother' | 'runcatcher' | 'compcaller' | 'elevator' | 'staffrunner' | 'rootcatch' | 'strumchange' | 'rebound' | 'singback' | 'thirdjump' | 'darkside' | 'whichpair' | 'euclid' | 'mirror' | 'tonnetz' | 'singline'; hue: string; cat: GameCat; en: [string, string]; he: [string, string] }[] = [
  { id: 'rush-chord', hue: 'var(--hue-pitch)', cat: 'read', en: ['Chord Rush', 'Name chords on the neck, keys or staff — 60 seconds.'], he: ['מרוץ אקורדים', 'זהו אקורדים על הצוואר, הקלידים או החמשה — 60 שניות.'] },
  { id: 'rush-note', hue: 'var(--hue-reading)', cat: 'read', en: ['Note Rush', 'Read notes off the staff as fast as you can.'], he: ['מרוץ תווים', 'קראו תווים מהחמשה הכי מהר שאפשר.'] },
  { id: 'rush-keysig', hue: 'var(--hue-reading)', cat: 'read', en: ['Key Signature Rush', 'Sharps and flats → the key, fast.'], he: ['מרוץ סימני מפתח', 'דיאזים ובמולים → הסולם, מהר.'] },
  { id: 'rush-interval', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Interval Sprint', 'Hear two notes, name the distance — beat the clock.'], he: ['ספרינט מרווחים', 'שומעים שני צלילים, קובעים את המרחק — נגד השעון.'] },
  { id: 'rush-progression', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Progression Detective', 'Name the chords of what you hear. Three lives.'], he: ['בלש המהלכים', 'זהו את האקורדים של מה שאתם שומעים. שלושה חיים.'] },
  { id: 'rush-fretboard', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Fretboard Sprint', 'Find the note on the neck — 60 seconds.'], he: ['ספרינט צוואר', 'מצאו את התו על הצוואר — 60 שניות.'] },
  { id: 'peakhunter', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Peak Hunter', 'Find the boosted frequency.'], he: ['צייד הפיקים', 'מצאו את התדר שהוגבר.'] },
  { id: 'highway', hue: 'var(--hue-time)', cat: 'rhythm', en: ['Rhythm Highway', 'Tap the notes as they reach the line.'], he: ['כביש הקצב', 'הקישו על התווים כשהם מגיעים לקו.'] },
  { id: 'flight', hue: 'var(--hue-voice)', cat: 'voice', en: ['Voice Flight', 'Sing or play to fly through the gates.'], he: ['טיסת קול', 'שירו או נגנו כדי לעוף בין השערים.'] },
  { id: 'melodypuzzle', hue: 'var(--hue-memory)', cat: 'memory', en: ['Melody Puzzle', 'Put the notes of what you heard in order.'], he: ['פאזל מנגינה', 'סדרו את התווים של מה ששמעתם.'] },
  { id: 'nametune', hue: 'var(--hue-pitch)', cat: 'memory', en: ['Name That Tune', 'Hear the opening, pick the song — fast.'], he: ['זהו את השיר', 'שומעים את הפתיחה, בוחרים את השיר — מהר.'] },
  { id: 'drills', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Drills', 'Scales, Hanon, Barry Harris, voicings — with a tempo ladder and a MIDI analysis.'], he: ['תרגילים', 'סולמות, האנון, בארי האריס, וויסינגים — עם סולם טמפו וניתוח MIDI.'] },
  { id: 'tuneup', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Tune-up', 'Turn the peg until the beats disappear.'], he: ['כיוון', 'סובבו את המפתח עד שהפעימות נעלמות.'] },
  { id: 'pitchmemory', hue: 'var(--hue-creative)', cat: 'ear', en: ['Pitch Memory', 'Once a day: your note, from memory.'], he: ['זיכרון צליל', 'פעם ביום: הצליל שלכם, מהזיכרון.'] },
  // 0.70: advanced games for jazz and complex music (open at mp).
  { id: 'rush-voicing', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Voicing Spy', 'Hear a chord, name its voicing: close, drop 2, rootless, quartal.'], he: ['מרגל הוויסינגים', 'שומעים אקורד, מזהים את הוויסינג: צפוף, דרופ 2, בלי שורש, קוורטלי.'] },
  { id: 'reharm', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Reharm Spotter', 'Original, then reharmonized: find the bar, name the substitution.'], he: ['גלאי ההרמוניה', 'המקור ואז ההרמוניה החדשה: מוצאים את התיבה, נותנים שם לתחליף.'] },
  { id: 'rush-standard', hue: 'var(--hue-pitch)', cat: 'memory', en: ['Name That Standard', 'Hear the changes, name the tune — 10 rounds.'], he: ['זהו את הסטנדרט', 'שומעים את המהלך, מזהים את השיר — 10 סיבובים.'] },
  { id: 'rush-scale', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Scale & Mode Rush', 'Hear a scale or mode, name it — 60 seconds.'], he: ['מרוץ סולמות ומודוסים', 'שומעים סולם או מודוס, נותנים שם — 60 שניות.'] },
  { id: 'transcribe', hue: 'var(--hue-memory)', cat: 'memory', en: ['Transcription Race', 'Hear a phrase, write it on the keys — fast and right.'], he: ['מרוץ התמלול', 'שומעים משפט, כותבים אותו על הקלידים — מהר ונכון.'] },
  { id: 'bhtime', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Barry Harris in Time', 'Play 8th-note lines over the changes — measured.'], he: ['בארי האריס בזמן', 'מנגנים קווי שמיניות מעל המהלך — במדידה.'] },
  { id: 'riffecho', hue: 'var(--hue-time)', cat: 'rhythm', en: ['Odd-Meter Riff Echo', 'Hear a riff in 5, 7 or 11 — play it back.'], he: ['הד ריפים במשקל אי־זוגי', 'שומעים ריף ב־5, 7 או 11 — מנגנים אותו בחזרה.'] },
  { id: 'polylock', hue: 'var(--hue-time)', cat: 'rhythm', en: ['Polyrhythm Lock', 'Two hands, two pulses: 3 against 2 up to 7 against 4.'], he: ['נעילת פולי־ריתם', 'שתי ידיים, שתי פעימות: 3 נגד 2 ועד 7 נגד 4.'] },
  // Drum games P1 (DRUMS_NICHE_PLAN §3): only in the drums course (COURSE_GAMES).
  { id: 'land', hue: 'var(--hue-time)', cat: 'instrument', en: ['Land It', 'A fill is called one bar ahead — play it, land crash + kick on 1.'], he: ['לנחות על 1', 'מעבר נקרא תיבה מראש — נגנו אותו ונחתו בקראש + קיק על 1.'] },
  { id: 'groove-echo', hue: 'var(--hue-time)', cat: 'rhythm', en: ['Groove Echo', 'Hear a groove, play it back on the kit.'], he: ['הד לגרוב', 'שומעים גרוב ומנגנים אותו בחזרה על המערכת.'] },
  { id: 'odd-echo', hue: 'var(--hue-time)', cat: 'rhythm', en: ['Odd-meter Echo', 'One bar of 7/8 or 9/8 — 2+2+3 or 3+2+2? Play it back.'], he: ['הד במשקל מוזר', 'תיבה של 7/8 או 9/8 — 2+2+3 או 3+2+2? נגנו אותה בחזרה.'] },
  // DRUMS_NICHE_PLAN P2: one surface (a pad by microphone too).
  { id: 'time-lock', hue: 'var(--hue-time)', cat: 'rhythm', en: ['Time Lock', 'The click drops out for longer each round — keep the time.'], he: ['נעילת זמן', 'הקליק נעלם לזמן ארוך יותר בכל סיבוב — שמרו על הזמן.'] },
  { id: 'ghost-control', hue: 'var(--hue-time)', cat: 'instrument', en: ['Ghost Control', 'Accents, normal strokes and ghost notes — each in its band.'], he: ['שליטה ברפאים', 'הדגשות, מכות רגילות ותווי רפאים — כל אחת בעוצמה שלה.'] },
  { id: 'rudiment-rush', hue: 'var(--hue-time)', cat: 'instrument', en: ['Rudiment Rush', 'Two clean bars of a rudiment — faster after every pass.'], he: ['מרוץ רודימנטים', 'שתי תיבות נקיות של רודימנט — מהר יותר אחרי כל מעבר.'] },
  { id: 'groove-off', hue: 'var(--hue-time)', cat: 'social', en: ['Groove-off', 'The same three grooves for you and a friend — measured, at your own time.'], he: ['קרב גרובים', 'אותם שלושה גרובים לכם ולחבר — במדידה, כל אחד בזמנו.'] },
  // 0.76: instrument, voice and drum games (GAMES_TIERS_PLAN §3), measured by MIDI or the microphone.
  { id: 'playback', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Play It Back', 'Hear a phrase, play it back on your instrument.'], he: ['לנגן בחזרה', 'שומעים משפט ומנגנים אותו בחזרה על הכלי שלכם.'] },
  { id: 'voicingsprint', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Voicing Sprint', 'A chord symbol appears — play the voicing. 60 seconds.'], he: ['ספרינט וויסינגים', 'מופיע סימן אקורד — מנגנים את הוויסינג. 60 שניות.'] },
  { id: 'changerace', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Chord Change Race', 'Strum each chord right on its beat.'], he: ['מרוץ החלפות אקורדים', 'פורטים כל אקורד בדיוק על הפעמה שלו.'] },
  { id: 'walkchanges', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Walk the Changes', 'Walk quarter notes over the chart — chord tones on 1 and 3.'], he: ['ללכת על המהלך', 'קו רבעים מעל המהלך — צלילי אקורד ב־1 וב־3.'] },
  { id: 'rootsear', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Roots by Ear', 'Hear the chords, play their roots.'], he: ['שורשים מהאוזן', 'שומעים את האקורדים ומנגנים את השורשים.'] },
  { id: 'harmonyhold', hue: 'var(--hue-voice)', cat: 'voice', en: ['Harmony Hold', 'Sing a chord tone while the chords move.'], he: ['להחזיק הרמוניה', 'שרים צליל של האקורד בזמן שהאקורדים זזים.'] },
  { id: 'singinterval', hue: 'var(--hue-voice)', cat: 'voice', en: ['Interval Sing', 'A note and an interval — sing the other note.'], he: ['ספרינט שירה', 'צליל ומרווח — שרים את הצליל השני.'] },
  { id: 'kitread', hue: 'var(--hue-reading)', cat: 'read', en: ['Kit Read Rush', 'Hear one bar, pick the written bar — fast.'], he: ['מרוץ קריאת תופים', 'שומעים תיבה ובוחרים את התיבה הכתובה — מהר.'] },
  { id: 'namegroove', hue: 'var(--hue-time)', cat: 'rhythm', en: ['Name That Groove', 'Hear a groove, name its style — 10 rounds.'], he: ['זהו את הגרוב', 'שומעים גרוב ומזהים את הסגנון — 10 סיבובים.'] },
  // AUDIT-GAMES §4.2 new games (2026-11-15).
  { id: 'bordercontrol', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Border Control', 'A key change by ear: stamp how it crossed and where it landed.'], he: ['ביקורת גבולות', 'מעבר סולם בשמיעה: חותמים איך עבר ולאן הגיע.'] },
  { id: 'whichbrother', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Which Brother?', 'The family of dominants: hear which one resolves, then play it.'], he: ['איזה אח?', 'משפחת הדומיננטות: שומעים איזה מהם נפתר, ואז מנגנים אותו.'] },
  { id: 'runcatcher', hue: 'var(--hue-voice)', cat: 'voice', en: ['Run Catcher', 'Hear a run, sing it back in time — faster after every clean catch.'], he: ['תופסים ראן', 'שומעים ראן ושרים אותו בחזרה בזמן — מהר יותר אחרי כל תפיסה נקייה.'] },
  { id: 'compcaller', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Comp Caller', 'Comp the called rhythm on the changes, switched on the bar.'], he: ['קורא הליווי', 'מלווים במקצב שנקרא על המהלך, ומחליפים על התיבה.'] },
  { id: 'elevator', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Elevator', 'Echols’s floors on the 6-dim scale: build the voicing, then play it.'], he: ['המעלית', 'הקומות של אקולס בסולם 6־דים: בונים את הוויסינג ומנגנים אותו.'] },
  // AUDIT-GAMES §4.2 new games.
  { id: 'guidetone', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Guide-Tone Runner', 'A 3rd or 7th on every change, in time. One miss ends the run.'], he: ['רץ הצלילים המנחים', 'טרצה או ספטימה על כל החלפה, בזמן. החטאה אחת מסיימת.'] },
  { id: 'call5432', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['5-4-3-2 Call', 'A number is called: play that Barry Harris phrase.'], he: ['קריאת 5-4-3-2', 'נקרא מספר: מנגנים את המשפט של בארי האריס.'] },
  { id: 'enclosure', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Enclosure Target', 'Enclose the chord tone, land it on the beat.'], he: ['מטרת הכיתור', 'מכתרים את צליל האקורד ונוחתים עליו בפעמה.'] },
  { id: 'crossword', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Changes Crossword', 'Hear the bars, fill root, quality and bass.'], he: ['תשבץ המהלכים', 'שומעים את התיבות וממלאים שורש, סוג ובס.'] },
  { id: 'holdnote', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Hold the Note', 'One note, many chords: which keep it? Fast.'], he: ['להחזיק את הצליל', 'צליל אחד, הרבה אקורדים: מי שומר עליו? מהר.'] },
  // AUDIT-7 hole #14: the beginner game per instrument.
  { id: 'staffrunner', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Staff Runner', 'Read the note at the marker, play it on its beat.'], he: ['רץ החמשה', 'קוראים את התו שבסמן ומנגנים אותו על הפעמה.'] },
  { id: 'rootcatch', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Root Catcher', 'Each chord’s root on beat 1, as the chords change.'], he: ['תופס השורשים', 'השורש של כל אקורד בפעמה 1, כשהאקורדים מתחלפים.'] },
  { id: 'strumchange', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Strum Changes', 'Strum the new chord right on beat 1.'], he: ['החלפות בפריטה', 'פורטים את האקורד החדש בדיוק בפעמה 1.'] },
  { id: 'rebound', hue: 'var(--hue-instrument)', cat: 'instrument', en: ['Rebound Ball', 'Even strokes on the click: every bounce the same height.'], he: ['הכדור הקופץ', 'מכות אחידות על הקליק: כל קפיצה באותו גובה.'] },
  { id: 'singback', hue: 'var(--hue-voice)', cat: 'voice', en: ['Sing It Back', 'Hear a short phrase, sing it back in the next bar.'], he: ['שרים בחזרה', 'שומעים משפט קצר ושרים אותו בחזרה בתיבה הבאה.'] },
  // HARMONY-REHARM still-open games.
  { id: 'thirdjump', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Third Jump', 'Jump a 3rd to the chord that keeps the glowing note.'], he: ['קפיצת טרצה', 'קופצים טרצה לאקורד ששומר על הצליל הזוהר.'] },
  { id: 'darkside', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Dark Side', 'Tap the borrowed chord the moment it comes, then name it.'], he: ['הצד האפל', 'מקישים על האקורד השאול ברגע שהוא מגיע, ונותנים לו שם.'] },
  // Triad pairs, deep.
  // Owner 2026-11-19: Euclidean rhythms on a circle.
  { id: 'euclid', hue: 'var(--hue-time)', cat: 'rhythm', en: ['Euclid', 'A circle of pulses loops: set the hits to match the rhythm, then tap it back.'], he: ['אוקלידס', 'מעגל של משבצות מסתובב: מסמנים את המכות לפי המקצב, ואז מקישים אותו בחזרה.'] },
  { id: 'whichpair', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Which Pair?', 'A chord sounds: pick, or play, the triad pair that fits it.'], he: ['איזה זוג?', 'אקורד נשמע: בוחרים, או מנגנים, את זוג המשולשים שמתאים לו.'] },
  // Negative harmony.
  { id: 'mirror', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Mirror', 'Tap the mirror of a note or chord around the key’s axis — fast.'], he: ['מראה', 'מקישים על ההשתקפות של צליל או אקורד סביב הציר — מהר.'] },
  // Symmetry unit.
  { id: 'tonnetz', hue: 'var(--hue-pitch)', cat: 'ear', en: ['Tonnetz', 'Walk the triad grid with P, L, R to the target in the fewest moves.'], he: ['טונץ', 'הולכים ברשת המשולשים, צליל אחד זז בכל מהלך, אל היעד בכמה שפחות מהלכים.'] },
  // SPEC-SING-YOUR-LINE (owner 2026-12-18): sing a line you hear inside, then play it; MIDI keyboard only.
  { id: 'singline', hue: 'var(--hue-voice)', cat: 'instrument', en: ['Sing Your Line', 'Sing a line you hear inside, then play it.'], he: ['שרים ומנגנים', 'שרים קו ששומעים בפנים, ואז מנגנים אותו.'] },
];

/** The games list's head and the tools strip's name (the places' and tools' words live in navRegistry.ts). */
/** Each place's thin line icon (IA 2026-12-07; the Licks row is Encore's card). */
// Icon audit 2026-12-09: every tile of the page its own drawing (tests/iconUnique.test.ts); the Styles row is 'styles'.
export const PLACE_LINE: Record<string, string> = { repertoire: 'rep', improv: 'improv', drills: 'drills', licks: 'encore', games: 'games', lessons: 'lessons', exams: 'exams', puzzle: 'puzzle', classical: 'classical' };
/** The Styles row's icon (App builds the row under Play). */
export const STYLES_LINE = 'styles';
const HUB_TX = {
  tools: { en: 'Tools', he: 'כלים' },
  games: { en: ['Games', 'By type, topic and difficulty'], he: ['משחקים', 'לפי סוג, נושא וקושי'] },
};

/** The Practice page (SPEC-IA-2, owner 2026-11-09): four groups by what you do — play, train, study — and the tools. */
export { PRACTICE_GROUPS } from './navRegistry';
/** An instrument course's own words on shared game cards (the shared text is the piano's: Hanon, Barry Harris, MIDI). */
const COURSE_BLURB: Record<CourseId, Record<string, { en: string; he: string }> | null> = {
  guitar: { drills: { en: 'Scales, chords, picking and legato — measured on your guitar.', he: 'סולמות, אקורדים, פריטה ולגאטו — נמדדים בגיטרה שלכם.' } },
  bass: { drills: { en: 'Grooves, scales and walking lines — measured on your bass.', he: 'גרובים, סולמות וקווי הליכה — נמדדים בבס שלכם.' } },
  ear: null,
  voice: null,
  keys: null,
  drums: null,
};
/** The drums course's own words on shared game cards. */
const DRUMS_BLURB: Record<string, { en: string; he: string }> = {
  drills: { en: 'Strokes, rudiments, grooves and fills — measured on your kit.', he: 'מכות, רודימנטים, גרובים ומעברים — נמדדים על המערכת שלכם.' },
  highway: { en: 'Kit lanes: hi-hat, snare, kick, tom, cymbal.', he: 'מסלולים של מערכת: היי־האט, סנר, קיק, טום, מצילה.' },
};
/** The bass course's own words on shared game cards and rows (final bass check). */
const BASS_BLURB: Record<string, { en: string; he: string }> = {
  drills: { en: 'Plucking, groove, walking and reading — measured on your bass.', he: 'פריטה, גרוב, בס מהלך וקריאה — נמדדים על הבס שלכם.' },
  'rush-fretboard': { en: 'Find the note on the bass neck — 60 seconds.', he: 'מצאו את התו על צוואר הבס — 60 שניות.' },
  'rush-note': { en: 'Read bass-clef notes as fast as you can.', he: 'קראו תווים במפתח פה הכי מהר שאפשר.' },
  tuneup: { en: 'Tune the four bass strings by ear.', he: 'מכוונים את ארבעת מיתרי הבס בשמיעה.' },
};
/** A game card's one line for this course and learner: the course's own words, and for a piano learner with ONE track the Drills card
 *  names that track's material (the shared text is the piano's: Hanon, Barry Harris, MIDI; owner 2026-12-19). */
export function gameBlurb(g: { id: string; en: readonly [string, string]; he: readonly [string, string] }, course: CourseId, tracks: readonly TrackId[] | undefined, lang: 'he' | 'en'): string {
  if (g.id === 'drills' && hasTracks(course) && soleTrack(tracks)) return drillsBlurb('keys', tracks)[lang];
  if (course === 'drums' && DRUMS_BLURB[g.id]) return DRUMS_BLURB[g.id][lang];
  if (course === 'bass' && BASS_BLURB[g.id]) return BASS_BLURB[g.id][lang];
  return COURSE_BLURB[course]?.[g.id]?.[lang] ?? g[lang][1];
}
/** The weekly puzzle and the live quiz rooms are ear & theory things. */
const COURSE_SOCIAL: CourseId[] = ['ear'];
/** The games list opens on the course's own category. */
export const COURSE_GAME_CAT: Record<CourseId, GameCat> = { ear: 'ear', voice: 'voice', keys: 'instrument', guitar: 'instrument', bass: 'instrument', drums: 'instrument' };
/** Each game's note-head symbol and its category colour (0.61, SPEC-REDESIGN: no emoji). */
export const GAME_GLYPH: Record<string, GlyphKind> = {
  melody: 'echo', rhythm: 'rhythm', truefalse: 'theory', ghost: 'ghost', duel: 'duel', daily: 'calendar', 'rush-chord': 'chords', 'rush-note': 'sight', 'rush-keysig': 'keysig', 'rush-interval': 'intervals',
  'rush-progression': 'prog', 'rush-fretboard': 'fretboard', peakhunter: 'eq', highway: 'highway', flight: 'sing', melodypuzzle: 'puzzle', nametune: 'name', drills: 'scales', tuneup: 'tuneup', pitchmemory: 'memory', groove: 'groove',
  'rush-voicing': 'voicingspy', reharm: 'reharmspot', 'rush-standard': 'standard', 'rush-scale': 'scalerush', transcribe: 'transcribe', bhtime: 'bhtime', riffecho: 'riff', polylock: 'polylock',
  'rudiment-rush': 'rudrush', 'groove-off': 'grooveoff', land: 'landit', 'groove-echo': 'grooveecho', 'odd-echo': 'oddecho', 'time-lock': 'timelock', 'ghost-control': 'ghostctl',
  playback: 'playback', voicingsprint: 'vsprint', changerace: 'changerace', walkchanges: 'walkchanges', rootsear: 'rootsear', harmonyhold: 'harmonyhold', singinterval: 'singinterval', kitread: 'kitread', namegroove: 'namegroove',
  // AUDIT-GAMES §4.2 new games (2026-11-15).
  bordercontrol: 'bordercontrol', whichbrother: 'whichbrother', runcatcher: 'runcatcher', compcaller: 'compcaller', elevator: 'elevator',
  guidetone: 'guidetone', call5432: 'call5432', enclosure: 'enclosure', crossword: 'crossword', holdnote: 'holdnote',
  staffrunner: 'staffrunner', rootcatch: 'rootcatch', strumchange: 'strumchange', rebound: 'rebound', singback: 'singback',
  thirdjump: 'thirdjump', darkside: 'darkside', whichpair: 'whichpair', euclid: 'euclid', mirror: 'mirror',
  singline: 'singline',
};
const CAT_COLOR: Record<string, string> = { ear: DOMAIN_COLOR.ear, rhythm: DOMAIN_COLOR.rhythm, memory: DOMAIN_COLOR.harmony, read: DOMAIN_COLOR.theory, voice: DOMAIN_COLOR.voice, instrument: DOMAIN_COLOR.play, social: '#EDE6F7' };

export function PlayScreen({ t, progress, onGame, onTrueFalse, onDuel, onOnline, onGhost, onDaily, onPuzzle, onGame2, onBoard, lang = 'en', hub, playExtra }: { /** §6.2: the Styles row, last under Play (App builds it; absent when the style card has nothing). */ playExtra?: React.ReactNode; onBoard?: () => void; status?: Partial<Record<string, string>>; t: Strings; progress: Progress; onGame: (k: GameKind) => void; onTrueFalse: () => void; onDuel: () => void; onOnline: () => void; onGhost: () => void; onDaily: () => void; onPuzzle: () => void; onGame2?: (id: (typeof GAMES2)[number]['id']) => void; lang?: 'he' | 'en'; /** The Practice hub (owner 2026-11-08): opens a place or a tool by its registry id (App's navOpen, the side menu's opener too); without it the page is the games list only. */ hub?: (id: NavId) => void }) {
  const courseNow = useCourse();
  const { active: course, examPrep, setExamPrep, jazzOn, tracks: ownTracks } = courseNow;
  // 2026-12-04: the places and tools come from the navigation registry, the side menu's own lists.
  const navCtx = useMemo(() => navCtxOf(courseNow), [courseNow.active, courseNow.examPrep, courseNow.jazzOn, courseNow.jazzFocus, courseNow.tracks?.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const places = useMemo(() => practicePlaces(navCtx), [navCtx]);
  const tools = useMemo(() => practiceTools(navCtx), [navCtx]);
  // SPEC-JAZZ-FOLD: the jazz games only while the jazz pack is open in the course.
  const gamesHere = courseGames(course, jazzOn, ownTracks);
  // Status of the weekly puzzle and the daily challenge (moved here from the old Home tools, 0.41).
  const daily = progress.daily?.[localDay(new Date())];
  const pz = progress.puzzles?.[weekId(new Date())];
  const puzzleStatus = !pz ? null : pz.medal === 'gold' ? t.puzzleGold : pz.medal === 'silver' ? t.puzzleSilver : t.puzzleTried;
  const best = (n: number | undefined) => (n ? <span className="best-chip">{t.personalBest}: {n}</span> : null);
  // Practice tab (owner 2026-11-08): the hub first; "Games" opens the games list (kept while you play a game and come back).
  const [games, setGames] = useState<boolean>(() => {
    try {
      return !hub || sessionStorage.getItem('toneturn.practice') === 'games';
    } catch {
      return !hub;
    }
  });
  const showGames = (on: boolean) => {
    setGames(on);
    try {
      sessionStorage.setItem('toneturn.practice', on ? 'games' : 'hub');
    } catch {
      /* fine */
    }
  };
  const [cat, setCat] = useState<GameCat | 'all'>(() => {
    try {
      return (sessionStorage.getItem('toneturn.playcat') as GameCat | 'all' | null) ?? COURSE_GAME_CAT[course];
    } catch {
      return COURSE_GAME_CAT[course];
    }
  });
  const pickCat = (c: GameCat | 'all') => {
    setCat(c);
    try {
      sessionStorage.setItem('toneturn.playcat', c);
    } catch {
      /* ignore */
    }
  };
  // "Continue where I stopped" (continuePlace.ts): read when the page opens — this course's last place only.
  const last = useMemo(() => (hub ? lastPlace(course) : null), [hub ? 1 : 0, course]); // eslint-disable-line react-hooks/exhaustive-deps
  const CAT_OF: Record<string, GameCat> = { melody: 'memory', rhythm: 'rhythm', truefalse: 'read', ghost: 'social', duel: 'social', daily: 'social' };
  // "Your level · next" on every game card (GAMES_TIERS_PLAN §2.2); social sets use the course level instead.
  const { mine } = useCourse();
  const ratingsNow = ratingsOf(progress);
  // SPEC-SING-YOUR-LINE §2.1: its card shows its own level and stage (a ladder, not a tier bar), or "Needs a MIDI
  // keyboard" without one, and then sits after the playable cards.
  const kb = useMidiKeyboard();
  const tierChip = (key: string) => {
    if (key === 'singline') return <SingLineChip lang={lang} ladder={progress.gameTiers?.[tierKey(key)]?.ladder} tier={tierInfo(key, ratingsNow, progress.gameTiers?.[tierKey(key)], course, mine)} midiOn={kb.on} size="card" />;
    if (!tierSpec(key) || key === 'duel' || key === 'daily' || key === 'ghost') return null;
    const st = progress.gameTiers?.[tierKey(key)];
    const c = tierCard(tierInfo(key, ratingsNow, st, course, mine), st);
    return <TierBadge lang={lang} tier={c.tier} next={c.next} into={c.into} isNew={c.isNew} />;
  };
  const cards: { key: string; hue: string; title: string; blurb: string; extra?: React.ReactNode; onClick: () => void; cat?: GameCat }[] = [
    { key: 'melody', hue: 'var(--hue-memory)', title: t.echoChain, blurb: t.echoChainBlurb, extra: best(progress.games?.melody), onClick: () => onGame('melody') },
    { key: 'rhythm', hue: 'var(--hue-time)', title: t.beatEcho, blurb: t.beatEchoBlurb, extra: best(progress.games?.rhythm), onClick: () => onGame('rhythm') },
    { key: 'truefalse', hue: 'var(--hue-pitch)', title: t.trueFalse, blurb: t.tfBlurb, extra: progress.tfBest && Object.keys(progress.tfBest).length ? best(Math.max(...Object.values(progress.tfBest))) : undefined, onClick: onTrueFalse },
    { key: 'ghost', hue: 'var(--hue-creative)', title: t.ghostRace, blurb: t.ghostBlurb, onClick: onGhost },
    ...(onGame2 ? GAMES2.map((g) => ({ key: g.id, cat: g.cat, hue: g.hue, title: g[lang][0], blurb: gameBlurb(g, course, ownTracks, lang), extra: progress.bests?.[g.id] && g.id !== 'singline' ? best(progress.bests[g.id]) : undefined, onClick: () => onGame2(g.id) })) : []),
    // The groove trainer (fading click, pocket, swing) is a drums-course game too (0.65).
    ...(hub ? [{ key: 'groove', cat: 'rhythm' as GameCat, hue: 'var(--hue-time)', title: lang === 'he' ? 'מאמן הגרוב' : 'Groove trainer', blurb: lang === 'he' ? 'קליק שנעלם, כיס וסווינג — האם הזמן נשאר שלכם?' : 'A fading click, the pocket, swing — does the time stay yours?', onClick: () => hub('groove') }] : []),
    { key: 'duel', hue: 'var(--hue-voice)', title: t.duel, blurb: t.duelBlurb, onClick: onDuel },
    { key: 'daily', hue: 'var(--hue-reading)', title: t.dailyChallenge, blurb: daily ? `✓ ${t.dailyDone} · ${daily.points.toLocaleString()} ${t.points}` : t.dailyBlurb, onClick: onDaily },
  ].filter((c) => gamesHere.includes(c.key));
  // A category remembered from another course that has no games here shows them all.
  const catNow: GameCat | 'all' = cat !== 'all' && !cards.some((x) => (x.cat ?? CAT_OF[x.key] ?? 'social') === cat) ? 'all' : cat;
  return (
    <main className="play-screen">
      {hub && games ? (
        <header className="screen-head">
          <button className="icon-btn" onClick={() => showGames(false)} aria-label={t.back}>
            <Icon k="back" />
          </button>
          <h1>{HUB_TX.games[lang][0]}</h1>
          {onBoard && (
            <button className="icon-btn" onClick={onBoard} aria-label={lang === 'he' ? 'לוח המשחקים' : 'Game board'} title={lang === 'he' ? 'לוח המשחקים' : 'Game board'} data-open-board>
              <Glyph kind="board" color="#EDE6F7" size={30} />
            </button>
          )}
          <ReportButton />
        </header>
      ) : (
        <>
          <div className="pt-title-row">
            <h1 className="screen-title">{t.playTitle}</h1>
            {/* SPEC-PHRASE-STUDIO §17: My recordings, one tap from Practice. */}
            {hub && (
              <a className="icon-btn small pt-rec" href="#/recordings" aria-label={lang === 'he' ? 'ההקלטות שלי' : 'My recordings'} title={lang === 'he' ? 'ההקלטות שלי' : 'My recordings'} data-open-recordings="practice">
                <RIcon k="voice" />
              </a>
            )}
          </div>
          {!hub && <p className="field-hint">{t.playHint}</p>}
          {hub && course === 'ear' && (
            <div className="exam-head-row">
              <ExamPrepSwitch on={examPrep} lang={lang} onChange={setExamPrep} />
            </div>
          )}
        </>
      )}
      {hub && !games && (
        <section className="practice-hub c2-hub" data-practice-hub="1">
          {/* IA 2026-12-07 (owner, ia-preview.html): quiet groups — Play, Train, Study — each place a tile with a thin
              line icon in a soft square, its name and one hint line; the tools a small strip. The order and the entries
              are the registry's (the side menu's Practice lists the same). */}
          {last && (
            <button type="button" className="c2-tile c2-continue" onClick={() => (location.hash = last.hash.replace(/^#/, ''))} data-continue-place={last.place} data-continue-go="1">
              <span className="c2-g">
                <LineIcon k="next" />
              </span>
              <span className="c2-txt">
                <b dir="auto">{lastPlaceTitle(last, lang)}</b>
                <small>{lang === 'he' ? 'להמשיך מאיפה שעצרתי' : 'Continue where I stopped'}</small>
              </span>
              <LineIcon k="chev" size={16} className="c2-chev" />
            </button>
          )}
          <div className="c2-places pt-places">
          {/* the groups in the order the places come (practicePlaces sorts them; exam prep leads with Study) */}
          {[...new Set(places.map((p) => practiceGroupOf(p.hub!)))].map((id) => PRACTICE_GROUPS.find((g) => g.id === id)!).map((g) => {
            const inGroup = places.filter((p) => practiceGroupOf(p.hub!) === g.id);
            if (!inGroup.length) return null;
            return (
              <div key={g.id} className="c2-group" data-hub-group={g.id}>
                <div className="c2-gt">{g.name[lang]}</div>
                {inGroup.map((p) => {
                  const k = p.hub!;
                  return (
                    <button
                      key={k}
                      type="button"
                      className="c2-tile c2-place"
                      onClick={p.id === 'gamelist' ? () => showGames(true) : () => hub(p.id)}
                      data-hub={k}
                      {...(k === 'classical' ? { 'data-hub-classical': '1' } : {})}
                    >
                      <span className="c2-g">
                        <LineIcon k={PLACE_LINE[k] ?? 'practice'} />
                      </span>
                      <span className="c2-txt">
                        <span className="c2-name"><b>{p.label[lang]}</b></span>
                        <small>{p.blurb?.[lang]}</small>
                      </span>
                      <LineIcon k="chev" size={16} className="c2-chev" />
                    </button>
                  );
                })}
                {g.id === 'play' && playExtra}
              </div>
            );
          })}
          </div>
          <section className="pt-tools" aria-label={HUB_TX.tools[lang]} data-hub-group="tools">
            <div className="c2-gt">{HUB_TX.tools[lang]}</div>
            <div className="c2-tools">
              {tools.map((e) => (
                <button key={e.id} type="button" className="c2-tool" onClick={() => hub(e.id)} data-hub={e.id} aria-label={(e.short ?? e.label)[lang]} title={(e.short ?? e.label)[lang]}>
                  <LineIcon k={e.id} size={22} />
                  <small>{(e.short ?? e.label)[lang]}</small>
                </button>
              ))}
            </div>
          </section>
        </section>
      )}
      {(!hub || games) && (
      <>
      {COURSE_SOCIAL.includes(course) && (
      <button className="play-hero plain" onClick={onPuzzle}>
        <span className="ph-icon" aria-hidden="true">
          <CatIcon k="puzzle" />
        </span>
        <span className="ph-text">
          {puzzleStatus && <small>{puzzleStatus}</small>}
          <b>{t.weeklyPuzzle}</b>
        </span>
        <span className="play-hero-go" aria-hidden="true">
          <Icon k="fwd" />
        </span>
      </button>
      )}
      <div className="play-cats" role="tablist" aria-label={lang === 'en' ? 'Game categories' : 'קטגוריות משחקים'}>
        <button role="tab" aria-selected={catNow === 'all'} className={`chip ${catNow === 'all' ? 'on' : ''}`} data-cat="all" onClick={() => pickCat('all')}>
          {lang === 'en' ? 'All' : 'הכול'}
        </button>
        {GAME_CATS.filter((c) => cards.some((x) => (x.cat ?? CAT_OF[x.key] ?? 'social') === c.id)).map((c) => (
          <button key={c.id} role="tab" aria-selected={catNow === c.id} className={`chip ${catNow === c.id ? 'on' : ''}`} data-cat={c.id} onClick={() => pickCat(c.id)}>
            {c[lang]}
          </button>
        ))}
      </div>
      {GAME_CATS.filter((c) => catNow === 'all' || catNow === c.id).map((gc) => {
        const list = cards.filter((c) => (c.cat ?? CAT_OF[c.key] ?? 'social') === gc.id).sort((x, y) => (kb.on ? 0 : Number(x.key === 'singline') - Number(y.key === 'singline')));
        if (!list.length) return null;
        return (
          <section key={gc.id} className="play-section" aria-label={gc[lang]}>
            {catNow === 'all' && (
              <h2 className="play-cat-h">
                {gc[lang]}
              </h2>
            )}
            <div className="play-grid">
              {list.map((c) => (
                <button key={c.key} className={`play-card game-card ${c.key}`} style={{ ['--hue' as string]: c.hue }} onClick={c.onClick}>
                  <span className="pc-icon" aria-hidden="true">
                    <Glyph kind={course === 'drums' && c.key === 'drills' ? 'sticks' : course === 'bass' && c.key === 'drills' ? 'pluck' : course === 'bass' && c.key === 'rush-fretboard' ? 'fretboard' : (GAME_GLYPH[c.key] ?? 'contour')} color={CAT_COLOR[c.cat ?? CAT_OF[c.key] ?? 'social']} size={52} />
                  </span>
                  <b>{c.title}</b>
                  <small>{c.blurb}</small>
                  {c.extra}
                  {tierChip(c.key)}
                </button>
              ))}
            </div>
          </section>
        );
      })}
      {COURSE_SOCIAL.includes(course) && (
      <button className="live-card" onClick={onOnline}>
        <span className="live-icon" aria-hidden="true">
          <span className="live-ping" />
          <Icon k="live" size={22} />
        </span>
        <span className="live-text">
          <b>{t.online}</b>
          <small>{t.onlineBlurb}</small>
        </span>
        <span className="live-go">{t.liveRoom}</span>
      </button>
      )}
      </>
      )}
    </main>
  );
}

/** The Play tab's category mark (only the daily puzzle is left): its Paper glyph. */
function CatIcon({ k }: { k: string }) {
  if (k === 'puzzle' && PAPER.puzzle) return <PaperSvg art={PAPER.puzzle} cut="small" width={24} />;
  return <Icon k="quaver" size={22} />;
}
