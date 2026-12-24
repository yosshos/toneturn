import { createRoot } from 'react-dom/client';
import { LocaleGate } from './i18n/boot';
import '@fontsource-variable/rubik';
import '@fontsource/secular-one';
import '@fontsource/noto-music';
import './styles.css';
import './ui/crossCredit.css';
import './games.css';
import './menu.css';
import './features.css';
import './vocal.css';
import './tournament.css';
import './arcade.css';
import './stats.css';
import './games2.css';
import './path.css';
import './profile.css';
import './metronome.css';
import './motion.css';
import './peak.css';
import './drills.css';
import './themes.css';
import './desktop.css';
import './onboarding.css';
import './teacher.css';
import './mature.css';
import './desktop2.css';
import './v2.css';
import './drums.css';
import './coursestart.css';
import './pulse.css';
// THE feedback sheet: every right / wrong / almost state from the --fb-* tokens (src/tokens.css); its card, mark and
// answer rules carry :root:root:root, so they win over every later layer (studio, studio-elements, studio-rest).
import './feedback.css';
import './practice.css';
// GUITAR-AUDIT: chord boxes, the tab's finger row, the neck's string names (Paper tones inside).
import './guitar.css';
// SPEC-STYLE-FOCUS: the style chips, the "My styles" strip, the taster and preference cards.
import './stylefocus.css';
// Every screen's stylesheet, in the old cascade order, before App: the screens themselves load on demand.
import './screen-styles';
import { App } from './ui/App';
import { prefetchLikelyScreens } from './ui/lazyScreens';
import { BrandSplash } from './ui/brand/Splash';
// The legal pages (privacy, terms, children's notice): one layer above the app, opened from any screen (Legal.tsx).
import { LegalLayer } from './ui/Legal';
// The one design-token source (scales, theme colours, the older names as aliases): where the studio tokens sat.
import './tokens.css';
// The studio layer (redesign stage 1): after every other stylesheet, including those App's modules import.
import './studio.css';
import { initPwa } from './pwa';
import { installPartner } from './partner';
import { installIconTaps } from './ui/paper/motion';
import { installErrorLog } from './cloud/errlog';
import { installConsoleCapture } from './cloud/bugReport';
import { RootBoundary } from './ui/ErrorBoundary';
import { loadMini } from './content/miniStore';
import { afterFirstScreen } from './ui/lazyNamed';
// Last: the studio screens and the studio game frame.
import './studio-screens.css';
import './studio-games.css';
import './studio-elements.css';
// The remaining screens and the sweep of the base sheets; last, so its by-hand rules win.
import './studio-rest.css';
// The app chrome of IA 2026-12-07 (Today, Practice, Progress, Me, the nav): after the studio sweep, so it wins there.
import './studio-chrome.css';
// The design pass's one component set and chart kit (SPEC-DESIGN-PASS §4): last, after the chrome.
import './kit.css';

// Load speed 2: the mini-lessons chunk (Today shows no lesson; src/content/miniStore.ts). Startup 2026-12-06: it starts
// once the first screen is in the DOM, so its 2.4 MB no longer competes with the first render; a lesson opened
// earlier still waits for it (lazyNamed, App.gate).
afterFirstScreen(() => void loadMini().catch(() => undefined));

// Service worker (app shell, updates, push) only in production builds.
initPwa(import.meta.env.PROD);

// Error reports (scrubbed, rate-limited) to the toneturn-errlog edge function: production builds with a server only.
installErrorLog();

// Report a problem: the last 20 console errors and warnings, scrubbed as they are recorded (attached only if the player ticks it).
installConsoleCapture();

// A partner build (VITE_PARTNER) paints its tokens before the first render; the normal app: no-op.
installPartner();

// Icon micro-animations: pressing a control with an icon plays the icon's motion (one listener; off in exercises).
installIconTaps();

// Dev-only: the Paper icon gallery (#/dev/glyphs), outside the app shell.
if (import.meta.env.DEV && location.hash.startsWith('#/dev/glyphs')) {
  void import('./ui/paper/Gallery').then(({ PaperGallery }) => createRoot(document.getElementById('root')!).render(<PaperGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/toni')) {
  // Dev-only: the Paper Toni gallery (#/dev/toni), every state animated, light and dark.
  void import('./ui/ToniGallery').then(({ ToniGallery }) => createRoot(document.getElementById('root')!).render(<ToniGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/phrase')) {
  // Dev-only: the by-ear phrase strip (L-086) on real drills, for screenshots.
  void import('./ui/dev/PhraseGallery').then(({ PhraseGallery }) => createRoot(document.getElementById('root')!).render(<PhraseGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/look')) {
  // Dev-only: the sight-reading look page over a real 8- or 20-bar grand-staff passage (#/dev/look), for the fit proof.
  void import('./ui/dev/LookGallery').then(({ LookGallery }) => createRoot(document.getElementById('root')!).render(<LookGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/marks')) {
  // Dev-only: the performance marks on the shared staff with their legend (#/dev/marks), for screenshots.
  void import('./ui/dev/MarksGallery').then(({ MarksGallery }) => createRoot(document.getElementById('root')!).render(<MarksGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/staff')) {
  // Dev-only: the short lines in question cards drawn by the one score engine (#/dev/staff), for screenshots.
  void import('./ui/dev/StaffGallery').then(({ StaffGallery }) => createRoot(document.getElementById('root')!).render(<StaffGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/along')) {
  // Dev-only: the other hand of a one-hand step, greyed — a scale and a hand-separate piece passage (#/dev/along), for screenshots (owner 2026-12-19).
  void import('./ui/dev/AlongGallery').then(({ AlongGallery }) => createRoot(document.getElementById('root')!).render(<AlongGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/round')) {
  // Dev-only: the promotion round as an exam (owner 2026-12-20): offered, folded, failed (#/dev/round), for screenshots.
  void import('./ui/dev/RoundGallery').then(({ RoundGallery }) => createRoot(document.getElementById('root')!).render(<RoundGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/xp')) {
  // Dev-only: SPEC-XP's take line and bonus moment with the XP switch forced on (#/dev/xp), for screenshots.
  void import('./ui/dev/XpGallery').then(({ XpGallery }) => createRoot(document.getElementById('root')!).render(<XpGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/variants')) {
  // Dev-only: a learned piece's variant offer, its take and report on the real Minuet (#/dev/variants), for screenshots (LBC §6.4).
  void import('./ui/dev/VariantGallery').then(({ VariantGallery }) => createRoot(document.getElementById('root')!).render(<VariantGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/learned')) {
  // Dev-only: the piece coach's learned screen with the credit card and What next (#/dev/learned), for screenshots and the one-screen fit check.
  void import('./ui/dev/LearnedGallery').then(({ LearnedGallery }) => createRoot(document.getElementById('root')!).render(<LearnedGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/expr')) {
  // Dev-only: a two-axis expression take and its axis lines (#/dev/expr), for screenshots (SPEC-VARIATIONS v2).
  void import('./ui/dev/ExprGallery').then(({ ExprGallery }) => createRoot(document.getElementById('root')!).render(<ExprGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/depth')) {
  // Dev-only: the SPEC-PIANO-DEPTH steps on the real drill staff (#/dev/depth?ids=k-indep-14:0), for screenshots.
  void import('./ui/dev/DepthGallery').then(({ DepthGallery }) => createRoot(document.getElementById('root')!).render(<DepthGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/credit')) {
  // Dev-only: the off-plan note on a real EXIT (#/dev/credit), for screenshots (SPEC-CROSS-MODULE-CREDIT §4).
  void import('./ui/dev/CreditGallery').then(({ CreditGallery }) => createRoot(document.getElementById('root')!).render(<CreditGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/improvtx')) {
  // Dev-only: the improvisation line written out (#/dev/improvtx?v=live|strict|loose|play|hands|select|saved|open), for screenshots.
  void import('./ui/dev/ImprovTxGallery').then(({ ImprovTxGallery }) => createRoot(document.getElementById('root')!).render(<ImprovTxGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/improvfold')) {
  // Dev-only: SPEC-IMPROV-FOLD, the take's rules, the picker, an example and a chart take's verdict (#/dev/improvfold), for screenshots.
  void import('./ui/dev/ImprovFoldGallery').then(({ ImprovFoldGallery }) => createRoot(document.getElementById('root')!).render(<ImprovFoldGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/stepdown')) {
  // Dev-only: SPEC-VARIATION-STEPS §6, a step-down moment and an improvisation axis take (#/dev/stepdown), for screenshots.
  void import('./ui/dev/StepDownGallery').then(({ StepDownGallery }) => createRoot(document.getElementById('root')!).render(<StepDownGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/badges')) {
  // Dev-only: SPEC-BADGES v14, the badge card, a queued card and the shelf's v14 tiles (#/dev/badges?v=card|queue|shelf).
  void import('./ui/dev/BadgeGallery').then(({ BadgeGallery }) => createRoot(document.getElementById('root')!).render(<BadgeGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/lesson')) {
  // Dev-only: the real lesson screen on one item (#/dev/lesson?s=play|count|low|flat|rapid&course=keys&lang=he), for screenshots.
  void import('./ui/dev/LessonGallery').then(({ LessonGallery }) => createRoot(document.getElementById('root')!).render(<LessonGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/graph')) {
  // Dev-only: the session graph in the one debrief and the workout map (#/dev/graph?v=piece1|piece6|drill|ear|wm-mid|wm-mid-open|wm-end|wm-end-open&lang=he|en), for screenshots.
  void import('./ui/dev/GraphGallery').then(({ GraphGallery }) => createRoot(document.getElementById('root')!).render(<GraphGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/kit')) {
  // Dev-only: the kit's Stage 0 pieces in every state (#/dev/kit?lang=he|en&theme=light|dark), for screenshots.
  void import('./ui/dev/KitGallery').then(({ KitGallery }) => createRoot(document.getElementById('root')!).render(<KitGallery />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/pausemock')) {
  // Dev-only MOCKUP (owner 2026-12-24): the paused take and the run that was not clean on one strip (#/dev/pausemock?m=piece|drill&s=early|eighth|better|result&lang=he|en), for screenshots; nothing wired.
  void import('./ui/dev/PauseMock').then(({ PauseMock }) => createRoot(document.getElementById('root')!).render(<PauseMock />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/repmock')) {
  // Dev-only MOCKUP (owner 2026-12-24): Repertoire laid out again (#/dev/repmock?v=A|B&tab=classical|jazz&lang=he|en), for screenshots; nothing wired.
  void import('./ui/dev/RepMock').then(({ RepMock }) => createRoot(document.getElementById('root')!).render(<RepMock />));
} else if (import.meta.env.DEV && location.hash.startsWith('#/dev/elements')) {
  // Dev-only: the studio design elements (#/dev/elements), for screenshots.
  void import('./ui/studio/ElementsGallery').then(({ ElementsGallery }) => createRoot(document.getElementById('root')!).render(<ElementsGallery />));
} else {
  // The opening animation is a sibling overlay: the app starts underneath, untouched.
  createRoot(document.getElementById('root')!).render(
    <>
      <RootBoundary>
        <LocaleGate>
          <App />
          <LegalLayer />
        </LocaleGate>
      </RootBoundary>
      <BrandSplash />
    </>,
  );
  // code split (zoom-out D/E): once Today is up and idle, warm the screens a first tap most likely opens
  prefetchLikelyScreens();
}
