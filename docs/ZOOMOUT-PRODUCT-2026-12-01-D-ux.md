# Zoom-out D: UX, design, onboarding, retention and polish (2026-12-01)

**Question (owner):** "Before we declare the product finished — are we there?"
**Short answer:** the core loop is solid. The welcome, the taste and the course start are calm, mature and on-brand. **It is not launch-finished on the outside.** Three things block a public launch: first-load weight, two design and workout layers that still coexist, and retention channels that reach only he/en users who installed the app. A fourth gap, iPad MIDI, is a strategic limit rather than a blocker for a web launch.

**Method.** I read the code on `redesign-v2` (0.152.0) and the built `dist/` (built 27 Nov, which is representative). I opened the live site at 7sense.netlify.app as a guest, at phone width, without signing in. I got through Welcome, Taste, Course pick, Course start and Self-rating, then stopped: the shared browser pane was taken over by another session's localhost tab. I made no code edits.

---

## 1. What is strong

| Area | Evidence |
|---|---|
| **First minute** | Research-based order: splash, then one promise, then a **real sound task before any question** (two notes, which is higher), then course pick, then course start. No level test before music (Onboarding.tsx:1-10). Live: clean Paper welcome, Toni with headphones, language picker and Install on screen 1. |
| **Visual language (live)** | The welcome and course-start screens are mature: no emoji, small chrome and one primary CTA. Course-start lists the course arc (Roots, Blues, Standards, Jazz piano). |
| **Emoji discipline** | 285 emoji are left in content data, but `Glyph.tsx:2036` maps every one to a Paper glyph, so none render. |
| **iOS audio** | Unlock with a timeout and a "sound blocked" state (piano.ts:1286-1306). One shared mic capture, because iOS refuses a second getUserMedia (speech/captureTap.ts:2). Clear "no MIDI on iPhone/iPad" copy (strings.ts:915, SettingsScreen.tsx:992). |
| **PWA basics** | SW precache with versioned caches; the 21 MB TTS WASM is excluded (vite.config.ts:19-35). Install button with manual iOS steps (brand/InstallButton.tsx). Maskable icon, OG card. |
| **Theming / a11y plumbing** | Follows OS dark mode (App.tsx:886-930). Contrast and OLED themes. Reduced-motion setting plus OS query (App.tsx:850; 27 CSS files). About 1,600 aria attributes across src/ui. contrast.mjs and yellow.mjs sweeps exist. |
| **Desktop** | Sidebar, desktop.css and desktop2.css, and e2e/desktop.spec.ts. |
| **Streak mechanics** | At Duolingo parity or better: weekly free freeze, bought freeze, **repair window**, gifted "fermata" freezes, milestones (engine/streak.ts:1-130). |
| **Push** | Hourly reminder at the player's chosen hour. Quiet hours. One merged social push a day. Copy is plan-framed and loss-aversion-free (supabase/functions/toneturn-streak-reminder/index.ts:1-31). |
| **i18n reach** | 8 catalogs at **99.1 %** of the 19,450 source strings (public/i18n/*.json). RTL and LTR switch on `<html>` (App.tsx:847). |
| **Guards** | 148 e2e specs, including fit-one-screen specs (e.g. adv-games-fit). |

---

## 2. Top gaps, ranked by user impact

| # | Gap | Evidence | Impact | Effort | Blocks launch? |
|---|---|---|---|---|---|
| 1 | **First load is heavy: one 8.8 MB JS chunk (2.7 MB gzip) plus 809 KB CSS** | dist/assets/index-*.js 8,849,986 B, gzip 2,817,889 B. CSS: 85 source files (1.1 MB), built 809 KB (153 KB gz). Live: **FCP ≈ 6.9 s, DCL 6.1 s on a desktop connection**; a purple blank screen until then. 287 screens and no route-level `lazy()`. The SW then precaches every JS/CSS file (≈ 12 MB raw) on first visit. | On a mid-range Android over 4G, expect 10-20 s of blank purple. Every marketing click pays this. | M (route-split Stats, Teacher, Classes, Studio, games, VexFlow and the generators; render the splash from inline HTML) | **Yes** |
| 2 | **Two layers live at once** | (a) **Daily workout:** new DA workout on piano, guitar and bass; classic on Ear, Voice and Drums, with a "Classic" switch (MORNING-QUESTIONS 0.151.2). (b) **Old progress language** on about 12 screens: Elo domains, pp–ff, best-ever, confetti (`Streak.tsx:183`), gem shop (`Streak.tsx:125`); see AUDIT-ZOOMOUT-A §2. (c) **Two daily goals:** XP goal `DAILY_GOAL_XP = 30` (Home.tsx:66) beside the minutes goal. (d) **7 themes** (light, dark, violet, studio, calm, oled, contrast) over stacked override sheets (v2, mature, paper, studio*). | The owner's own "no two layers" rule. A learner sees two goals, two workouts and two scales. | L (already planned: PM/DA build plus the UI audit) | **Yes** |
| 3 | **Promise vs plan mismatch** | Welcome promises "ten minutes a day" (Onboarding.tsx:198). The paces are piano 5 × 20, daily preset 30, Ear 12-15 (MORNING-QUESTIONS). The level test is "about 10 minutes" (:50). Manifest and meta still say "Voice-first ear training: hear it, say it, sing it" (public/manifest.webmanifest, index.html:7, package.json). That contradicts the jazz/instrument, universal positioning. | First-week trust; store and share copy undersells the product. | S | **Yes** (copy) |
| 4 | **Re-engagement reaches only he/en users who installed and allowed push** | Push text exists **only in en/he** (streak-reminder/index.ts:17-31) while 8 UI locales are offered. iOS web push works only after Add to Home Screen (16.4+). **No email channel** (no email edge function). | For most non-Hebrew, non-installed users, nothing ever brings them back on day 2. | M (catalog the push strings; transactional email for day-1/3/7, weekly recap and comeback; ask for install after the first win, not on the welcome) | **Yes** for an international launch |
| 5 | **No comeback flow** | There is no "days away" detection that shortens the next session or re-places the learner. CatchUp.tsx only resumes unfinished items. Weekly summary and Month in review are in-app only, and the weekly card can headline a drop or "0 minutes on 0 practice days" (AUDIT-ZOOMOUT-A, progressSeries.ts:310-316). | Lapsed users come back to a full-length plan and a negative card. Duolingo, Yousician and Melodics all soften re-entry. | S-M | Recommended before launch |
| 6 | **Onboarding friction for true beginners** | Live: after "Completely new" the learner still gets **two 1-5 self-ratings plus a style-chip list** before any music in the course. The taste task moves on after a miss with no win. | Drop-off before the first measured success. The "first win within minutes" promise is at risk. | S (skip the self-ratings for "new"; default the style; repeat the taste until one right answer) | Recommended |
| 7 | **iPad/iPhone cannot use MIDI; PWA only** | No Web MIDI in any iOS browser (midi.ts:92). No Capacitor/TWA wrapper in the repo. The installed PWA forces `"orientation": "portrait"` (manifest), which is wrong for a tablet on a piano stand. | iPad is the default practice screen for piano, and Simply Piano, Melodics and Yousician are native. Store absence also means no search discovery. | Orientation: S. Wrapper + native MIDI plugin: L | Orientation: yes. Wrapper: strategic, not for a web launch |
| 8 | **Accessibility not verified end-to-end** | 236 `font-size:px` and 62 sub-12px/sub-0.7rem declarations in CSS. Neither honours iOS Dynamic Type. There is no screen-reader pass over exercises (SVG staff, PulseNotes, keyboards). Colour-blind safety of the right/wrong colours (the pending "feedback colours" element) is unchecked. | Font scaling and VoiceOver users can't finish exercises. Also a store-review risk. | M (rem sweep, VoiceOver/TalkBack script, CVD simulation of feedback states) | Partial: fix tiny text; audit before stores |
| 9 | **Pending design elements** (owner list) | Badges: spec clean, build pending. Celebrations: still confetti and gems. Feedback colours, share card refresh, marketing set: not built. Splash and openers exist (Splash.tsx, Opener.tsx). Profile icons: done (3D dropped). | Celebrations and badges carry the emotional peak of every session. | M each | Celebrations + feedback colours: yes. Marketing/share: before the marketing phase |
| 10 | **i18n quality and weight** | Catalogs are machine-made and flagged `beta: true` (locales.ts:27-34), with no native review recorded. Each locale downloads **2.5-3 MB JSON** (not precached, so a non-en user who goes offline loses the language). Known bug: a Hebrew style-taster card on the English Today (MORNING-QUESTIONS). | Quality in the jazz markets (ja, pt-BR, fr) where the brand must feel sophisticated. | M (split catalogs per screen; native review of the top 300 strings and the glossary) | Launch the 8 as "beta"; fix the Hebrew leak (S) |
| 11 | **Store/SEO presence** | One SPA with hash routes (`#/welcome`). No landing page; the PWA itself is the landing. The OG text is bilingual he/en. | Nothing ranks; links in non-Hebrew markets show Hebrew. | S (static landing page + localized OG) | Before marketing |

---

## 3. Retention benchmark

| Mechanic | Duolingo | Yousician | Simply Piano | Melodics | **7th Sense** |
|---|---|---|---|---|---|
| Daily goal | XP | minutes/stars | minutes | minutes | **XP 30 *and* minutes, so two goals** (gap 2) |
| Streak freeze | yes | – | – | streak | **yes, plus gifted fermatas** |
| Streak repair | paid | – | – | – | **yes, repair window** |
| Reminders | push + email, smart time | push + email | push + email | push + email | **push only, en/he only, install-gated on iOS** |
| Weekly recap | email + in-app | email | email | in-app | in-app card (can headline a drop) |
| Comeback flow | "welcome back" + easier lesson | – | re-placement | session soften | **none** |
| Social | leagues, friends | challenges | – | – | leagues, duels, nudges, quests (SPEC-SOCIAL v2) |
| First win | < 1 min | < 2 min (mic) | < 1 min (mic) | < 2 min (MIDI) | taste < 1 min; first *measured* win after course-start questions |
| Native/store | yes | yes | yes | yes | **PWA only** |

---

## 4. Verdict per launch gate

- **Blocks launch (fix first):**
  - #1 bundle split;
  - #2 one workout, one goal, one progress language;
  - #3 copy and manifest;
  - #4 localized push plus an email channel;
  - #7 orientation;
  - celebrations and feedback colours from #9;
  - the Hebrew leak from #10.
- **Before marketing:** #5 comeback flow, #6 beginner path, #8 a11y pass, #11 landing page and OG, share card.
- **Strategic (after web launch):** a native wrapper for iOS MIDI and store discovery.
