# Zoom-out E: platform, new instruments, business and launch readiness (2026-12-01)

Doc status: historical audit (read-only, against `redesign-v2` at 0.152.0). Nothing was edited or committed, and the production DB was not queried.

**Owner's question:** "Are we there? Is the product finished, so that only tests and tweaks remain?"

**Answer from this angle: not yet.** The learning product is deep. But the things that let a stranger pay for it, trust it and keep using it are still thin. That means billing, legal pages, account deletion, error visibility, first-load weight and iOS coverage. None of them is a content gap. Most are S–M effort, and together they are about 2–3 weeks of work before strangers can be invited. Your launch order puts "pricing/payments control" second, and that step is about one-third built (see §2).

---

## 1. Instruments

### 1.1 What exists

| Course | Input | Maturity | Notes |
|---|---|---|---|
| Ear & theory | Taps, voice | Mature (placement, exam-prep mode, jazz on top) | Strongest course |
| Piano & keys | Web MIDI, computer keys, mic | Mature (technique T0–T8, fingering, key sessions, piece coach) | Best on MIDI. **There is no Web MIDI on iOS Safari**, so iPhone/iPad users have only the mic or taps |
| Guitar | Mic (pitch and chord recognition), on-screen neck, MIDI | Mature (tuner, lefty, calibration, rhythm/lead) | Mic calibration is per device |
| Bass | Mic, neck | Out of beta since 0.66 (`courses.ts:35`). T0 and the top tiers were added recently | Shares the guitar engine |
| Voice | Mic pitch | Good (timing first, 60¢ pass) | Its Technique area is 0% (MORNING-QUESTIONS #1) |
| Drums | MIDI e-kit, plus acoustic mic onset (`drumAcoustic.ts`) | Out of beta since 0.96 | "Best with an e-kit". The acoustic path has had little testing |

### 1.2 Candidates for a jazz/theory-leaning universal app

| Candidate | Input feasibility | Reuse | Fit with positioning | Effort | Recommendation |
|---|---|---|---|---|---|
| **Sax / trumpet / trombone / flute** (one "Winds" course with a transposition setting: C, B♭, E♭, F) | High. These are monophonic, so the existing mic pitch pipeline (voice) works. Breath noise and overblown partials need a calibration pass | Ear, licks, all-12-key generators, Harris material, improv scoring | **Highest.** Horn players are the core of the jazz market (Open Studio, Barry Harris) | L: transposed display, range per instrument, articulation/tonguing timing, tone-quality heuristics, level-test content | **Build next after launch.** First thing to add for the jazz audience |
| Vibraphone / mallets | MIDI mallet controllers are rare. The mic is polyphonic with a long sustain, which makes it hard | Keys content | Niche jazz | M | Later: "keys content, mallet sticking hints" |
| Violin / viola / cello (and jazz violin) | Monophonic mic is feasible. Intonation and vibrato analysis already exist for voice | Voice intonation engine | Mostly classical, with a small jazz niche | L: bowing has no measurable input | After winds |
| Ukulele | Same as guitar (4 strings, GCEA) | Guitar engine, neck, chords | Pop on-ramp, off-positioning | S–M | Cheap reach. Optional |
| Composition / songwriting / arranging (no instrument) | No input problem: the work is notation and symbol input | Theory, progression engine, voice leading, reharm | **Good** (jazz/theory lean, "sophisticated music") | M | Strong candidate as a Theory branch: reharm, voicing, 4-part writing, tune analysis |
| Music production / DAW skills | Not measurable in a browser except for ear (EQ, compression ear training) | Little | Off-positioning | M | Keep only an "audio engineering ear" game, if anything |

**Rule for any new instrument (memory):** run the course change checklist, use all 12 keys, give every step its own glyph, start every item rubato and then put it on a tempo ladder, and make sure it feeds every level surface.

---

## 2. Monetisation

### 2.1 What exists (0.54, migration `20261126000000_toneturn_pricing.sql`, `src/cloud/pricing.ts`, `src/ui/Plans.tsx`)

| Piece | State |
|---|---|
| Plans table `toneturn_entitlements` (free / plus / teacher / lifetime, `until`, source grant / checkout / promo) | Present. RLS is on and access goes only through security-definer functions |
| Admin screen: prices, sale percent and end date, free-tier daily minutes, checkout links, grant a plan by email | Present |
| Paywall | Only a **cool-down sheet** after N free minutes a day (`coolDown`). It is **off** (`limitOn: false`) |
| Checkout | External links typed into the admin screen. All are empty now |
| Provider integration (Stripe, Paddle, LemonSqueezy, RevenueCat, app-store billing) | **None.** There are no webhooks, so a payment does not create an entitlement. You would grant each plan by hand |
| Currency | **ILS** (29/199 plus, 59/449 teacher). Your stated market is mainly the US |

### 2.2 Missing

| Item | Blocker? | Effort |
|---|---|---|
| A merchant of record (**Paddle or LemonSqueezy** handle global VAT and sales tax; with Stripe you collect tax yourself), plus a webhook edge function → `toneturn_entitlements` (renewal, cancel, refund, expiry) | **Yes**, before charging | M |
| USD (plus EUR/GBP) pricing, and price localisation for the 10 languages | Yes | S |
| A product decision on the free/paid split: which courses, AI, teacher tools, social and level tests sit behind the paywall. **AI is not plan-gated today**: any signed-in free user gets the full daily caps | Yes (owner question) | S to decide, S to gate |
| Free trial (for example 7 days of Plus), restore purchases, "manage subscription" link, receipts | Yes | S–M |
| Teacher plan seat model (teacher pays for students? per class?) and a family plan | Later (teacher beta can be granted by hand) | M |
| App-store billing if wrapped (Apple IAP via StoreKit or RevenueCat; Google Play Billing). Apple takes 15–30%, and its anti-steering rules apply | Later, only if you go native | L |
| Promo codes, education discount, Open Studio partner codes | Later | S |

---

## 3. Platform

| Area | Present | Missing / risk | Launch blocker? | Effort |
|---|---|---|---|---|
| PWA shell | Service worker precaches built files (`vite.config.ts`), install prompt, iOS "Add to Home Screen" hint, update prompt, push (VAPID) | iOS web push works only from an installed PWA (iOS 16.4+) | No | — |
| Native wrappers | None (no Capacitor or TWA). SPEC-0.48 deferred them | A TWA for Google Play is cheap. iOS needs Capacitor plus a native MIDI plugin. Wrapping triggers the store rules below (Sign in with Apple, in-app deletion, IAP, UGC moderation) | No (web-first launch) | TWA S; iOS L |
| iOS limits | Mic works in Safari | **No Web MIDI on iOS**, so iPad pianists and e-kit drummers are locked out. Safari audio-context unlock and latency quirks. **Playwright has no WebKit project** (only Chrome desktop/Pixel), so iOS Safari is untested in CI | Partly: test on a real iPhone before launch; add a WebKit e2e project | S (WebKit project), L (native MIDI) |
| First-load performance | Lazy chunks exist for kokoro TTS, vexflow and the generator | **The main bundle `index-*.js` is 8.8 MB** (only 2 `lazy()` imports in App.tsx). That is a slow first open on mid-range phones and mobile data | **Yes** (first impression, splash target ≤2.5 s) | M (route-level code split) |
| Offline | Built assets precached; progress kept locally, with patch-only cloud sync | Large sample and voice sets are not checked for offline completeness | No | S (audit) |
| Error monitoring | None: no Sentry or equivalent, no global `error` / `unhandledrejection` handler, and one ErrorBoundary (Drills) | You will not see crashes from real users | **Yes** | S (Sentry free tier, or a small edge-function log table) |
| Product analytics | None (no PostHog, Plausible or similar). Measurement data is pedagogical, not funnel data | You will not see onboarding drop-off, conversion or retention | **Yes** for the marketing phase; strongly advised at launch | S (privacy-friendly: Plausible/PostHog EU, consent-aware) |
| Auth | Google OAuth only (`cloud.ts:56`) | No email/magic link and no Apple sign-in. Some users have no Google account, and the App Store requires Sign in with Apple if you wrap | Yes (email link at least) | S |
| Supabase RLS | All 60 tables enable RLS; security-definer RPCs use `search_path=''`; 3 storage buckets with size and MIME limits; 87 `on delete cascade` | No recorded run of the Supabase security advisor / independent RLS review. Run `get_advisors` (security + performance) before launch | Review = yes | S |
| Rate limits / AI cost | Per-user daily caps per kind (card 30, explain 20, hint 30, weekly 3 → HTTP 429); first-turn cache; `max_tokens` per kind; signed-in only | **No global spend ceiling.** Opus is used for weekly summaries and jazz explanations. Free users get the same caps as paid ones. AI CORS is `*`. Other RPCs (social, challenges) have no throttle beyond RLS | Partly: set a monthly spend limit in the Anthropic console and plan-gate or shrink the free caps | S |
| Backups | Supabase managed | Unknown plan tier. The free tier has no point-in-time recovery, and it pauses inactive projects. Move to Pro (daily backups) before real users arrive | **Yes** | S (billing) |
| Edge-function monitoring | Probe endpoint in toneturn-ai | No alert on failures or spend; streak-reminder cron failures go unnoticed | No (do it in week 1) | S |

---

## 4. Privacy, minors, legal pages

| Item | Present | Missing | Blocker? | Effort |
|---|---|---|---|---|
| Privacy policy / Terms of use pages | **None in the app** (no route, no link at sign-in) | Both, linked at sign-in and in Settings. They must cover AI processing (data sent to Anthropic), push, recordings on device, class/teacher data and the processors list (Supabase, Netlify, Google, Anthropic) | **Yes** | S to draft, plus a lawyer's glance |
| Data export | "Download my data (JSON)" in Settings | It covers local data. Check that it also includes server rows (results, social, class) | No | S |
| Account deletion | Cascades exist on `auth.users` | **No self-serve "Delete my account"** (GDPR erasure; Apple and Google require it in-app for store apps). Today you would delete by hand in the dashboard | **Yes** | S (edge function using the service role + confirm screen) |
| Minors (COPPA / GDPR-K) | Young-player mode from year of birth (under 13; 16 in the EU) caps photo, sharing, feed and messages. Unknown age is restricted on public boards (`20261230…league_unknown_age`). Classes require a birth year | No age question at sign-up. **COPPA:** if under-13s may sign up, collecting their data needs verifiable parental consent. The simplest launch stance is "13+ (16+ EU) unless invited by a teacher", with school use handled as teacher consent | Yes (a stance plus terms text) | S |
| Consent banner | — | Needed only if non-essential cookies or analytics are added | With analytics | S |
| UGC moderation | Privacy presets, blocks | No report-abuse flow for photos, nicknames and shared licks/challenges. App stores require one for UGC; the risk is also real on the web | Before opening public sharing | S–M |

---

## 5. Operations

| Area | Present | Gap | Effort |
|---|---|---|---|
| CI | GitHub Pages workflow runs `tsc -b`, then `vitest run`, then build | **Netlify (the main URL) builds from `main` separately and runs no tests.** A red test still ships to 7sense.netlify.app. There is no `netlify.toml`, so build settings live only in the dashboard | S: add `netlify.toml` with `command = "npx tsc -b && npx vitest run && npx vite build"`, or deploy Netlify from the GH Action |
| Tests | 509 unit/guard test files, 148 Playwright specs, 0 `.skip`/`.todo`. Strong guard culture (specs index, retired words) | e2e runs locally only (not in CI); no WebKit; the full suite was not run for this audit | S–M |
| Migrations | 50 versioned migrations, "safe to re-run" style, dry-run discipline | Versions are dated ahead (up to `20261230…`), and one collision has already happened (AUDIT-D S1). Loose SQL outside `migrations/` (`APPLY-0.22-0.25.sql`, `cron_*.sql`) can drift | S: rule "next version = max+1", move cron SQL into migrations |
| Release hygiene | Version file, changelog, fresh-start epoch | No staging environment: every push to `main` is live. A branch or preview deploy plus a Supabase branch would protect real users | S–M |
| Secrets | Publishable key only in the build; AI and TTS keys as Supabase secrets; `.env.local` gitignored | The owner's email is hard-coded in the pricing migration (admin seed). That is acceptable, but note it | — |

---

## 6. Legal: music and name

| Item | State | Action | Blocker? |
|---|---|---|---|
| Melodies | PD-worldwide standards only (owner 2026-11-14); US PD-only tunes wait for a lawyer | Keep it that way. Ask the lawyer about the "US-only PD" list | No |
| Chord charts | Progressions are not copyrightable (owner 2026-11-27); many variations per tune | Fine. Never name the library "Real Book" / "iReal" / "Fake Book" (STANDARDS_LEGAL:33,160) | No |
| Etudes / solos | PD sources only. Beware pre-1978 recorded solos (§303(b)) | Keep a provenance record per lick or etude in the content (source, year, PD basis), and add a guard test that every lick has one | S, before launch (provenance gaps are a takedown risk) |
| "Barry Harris" naming | Method content is verified only | Use his name descriptively ("in the Barry Harris tradition"), not as endorsement. A partner deal with Open Studio needs a written licence | No |
| My-song / YouTube | Own audio is analysed on device; YouTube only through the official embed | Before charging: short lawyer review (MUSIC_SOURCES_LEGAL) | Before paid launch |
| **Trademark "The 7th Sense"** | **No clearance search on file** (no doc mentions trademark for the name). There is also a split identity: package/repo "ToneTurn", brand "The 7th Sense" | Run a USPTO/EUIPO/WIPO knockout search in classes 9 and 41 (similar names are likely in music and education). Secure the domain (still on `*.netlify.app`) and the store and social handles | **Yes**, before marketing spend; S–M |
| Domain | `7sense.netlify.app` and GitHub Pages | Buy a domain, point Supabase `site_url` and OAuth redirects to it, and retire the duplicate Pages deploy (or make it staging) | Yes (trust, OAuth consent screen, email deliverability); S |

---

## 7. Ranked list

### Launch blockers (before inviting strangers)

| # | Item | Effort |
|---|---|---|
| 1 | Privacy policy and Terms pages, linked at sign-in and in Settings | S |
| 2 | Self-serve account deletion, plus checking that the data export includes server data | S |
| 3 | Error monitoring (Sentry or equivalent, global handlers) | S |
| 4 | Netlify deploy gated by typecheck and tests (`netlify.toml`) | S |
| 5 | Supabase Pro (backups, no pausing), plus a security advisor run and RLS review | S |
| 6 | AI spend ceiling (Anthropic console limit), plus a decision on free-tier AI caps | S |
| 7 | Age stance (13+/16+ EU; teacher-invited minors) in onboarding and terms | S |
| 8 | Code-split the 8.8 MB main bundle, and test first open on a mid-range phone | M |
| 9 | A real iPhone/iPad pass (mic, audio unlock, no-MIDI messaging), plus a WebKit Playwright project | S–M |
| 10 | Email (magic link) sign-in in addition to Google | S |
| 11 | Own domain, and moving OAuth/site_url to it | S |

### Before charging money (launch-order step 2)

| # | Item | Effort |
|---|---|---|
| 12 | Merchant of record (Paddle or LemonSqueezy) plus a webhook → entitlements | M |
| 13 | Owner decision: free/paid split (courses, AI, teacher, level tests), trial length, USD prices | S |
| 14 | Trial, manage/cancel, refund path, receipts | S–M |
| 15 | Trademark knockout search, and a lawyer review of the terms, My-song and the US-only PD tunes | S–M (external) |
| 16 | Lick/etude provenance field plus a guard test | S |

### Week 1 after launch / later

| Item | Effort |
|---|---|
| Product analytics (consent-aware) for funnel and retention | S |
| Report-abuse flow for UGC (photos, nicknames, shared licks) before public sharing grows | S–M |
| Staging deploy plus a Supabase branch; Playwright in CI | S–M |
| Edge-function and cron alerts | S |
| Teacher seat and family plans | M |
| Winds course (sax/trumpet/trombone/flute, transposing) | L |
| Composition/arranging branch of Theory | M |
| Google Play TWA | S |
| iOS native wrapper (Capacitor plus a MIDI plugin, IAP, Sign in with Apple) | L |
| Ukulele (guitar engine) | S–M |
| Strings | L |

## 8. Owner questions raised (product, not technical)

1. What is behind the paywall: the AI coach, teacher tools, level tests, certain courses, or minutes per day only?
2. Prices in USD, a trial length, and whether to offer a lifetime plan at launch.
3. Age policy: 13+ only, or minors only through a teacher's class?
4. A new instrument after launch: is a Winds course (with transposition) the first choice, given the jazz audience?
5. Brand name: keep "The 7th Sense" (subject to a trademark search) and retire "ToneTurn" everywhere visible?
