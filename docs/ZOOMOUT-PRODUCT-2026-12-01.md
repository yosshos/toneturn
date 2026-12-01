# Product zoom-out, 2026-12-01: is it finished?

**Short answer: no.**
- **Strong:** the exercise catalogue and the MIDI and microphone graders. On technique and jazz harmony the catalogue goes past RCM, ABRSM and Levine.
- **Missing:**
  - the trust layer: legal pages, account deletion, minors, error monitoring, a gated deploy and backups;
  - the approved progress model, which is specified but not built;
  - real music;
  - any check of measurement against real players;
  - a fast first load;
  - payments.

The five detailed reports, all checked against the code and not only the specs:
- A: docs/ZOOMOUT-PRODUCT-2026-12-01-A-pedagogy.md
- B: docs/ZOOMOUT-PRODUCT-2026-12-01-B-measurement.md
- C: docs/ZOOMOUT-PRODUCT-2026-12-01-C-social-class.md
- D: docs/ZOOMOUT-PRODUCT-2026-12-01-D-ux.md
- E: docs/ZOOMOUT-PRODUCT-2026-12-01-E-platform-business.md

## Launch blockers, grouped
Effort is in agent work; "owner" marks items that need the owner (accounts, money or a decision).

| # | Group | What | Effort | Owner? |
|---|---|---|---|---|
| 1 | Safety and legal | Account deletion with data export; privacy policy, terms and children's notice; age asked at the first social action; parent link off until rebuilt; `shareStats` enforced on the server; classes 13+ only at launch | ≈ 1–1.5 wk | legal text review, 13+ decision |
| 2 | Platform | Netlify deploy gated on tsc and tests; error logging; Supabase Pro (backups) plus the security advisor; overall AI spend cap and restricted AI CORS; bundle split (8.8 MB → per-screen chunks); portrait lock removed; email sign-in | ≈ 1.5–2 wk | Supabase plan, error-tool choice |
| 3 | Progress model ("no two layers") | TV phase 0 pass 2 → Level 0–8 plus the Path ladder → 70 badges → level test and placement → SOCIAL S0/S1 migrations → UI audit. It also removes the second daily goal, the old words, confetti and gems, and the extra themes | ≈ 25–30 agent-days | review gates only |
| 4 | Measurement trust | Latency calibration required before timed takes; a small corpus of real recorded takes (several players, phones, noisy rooms) run as regression tests; AI coach payload aligned with PM §6.28 (no ratings) | ≈ 1 wk + recordings | recordings by real players |
| 5 | Content | Ear content gaps behind honest promotion (§3.4 table), then made a build failure; place `k-switch` (P2); a real-music slice of about 15 region-safe heads plus YouTube embeds; a 20-chart pop starter (chords only plus the official embed) | ≈ 2 wk | heads to verify |
| 6 | UX copy and loop | "10 minutes a day" vs 20–30 min paces; manifest still says "voice-first ear training"; comeback flow (short plan, never "0 minutes"); beginner onboarding reaches music sooner; celebrations and feedback colours; Hebrew card on English Today; push copy in all languages | ≈ 1 wk | — |
| 7 | Payments (owner's launch order) | A payment provider plus webhooks into the existing plans table; USD prices and trial; AI gated by plan | ≈ 1 wk after decisions | provider account, prices, free/paid split |

## Not launch blockers (after launch)
- **Teachers:** the plan teachers would pay for, i.e. hearing student recordings with marks, rubrics, the lesson object and a desktop layout. This blocks *selling* the teacher plan, not the launch.
- **Measurement and adaptivity:**
  - cold-take model (shadow mode first), reliability gate, teacher agreement study;
  - fingering coach, learning rate, spiral returns.
- **Content and community:**
  - Konitz-style melodic improvisation;
  - reading at Levels 7–8 for guitar, bass and voice;
  - composition beyond multiple choice;
  - drum rudiments #30, #36, #37;
  - community challenges, clubs, family plan, ensemble play.
- **Platform:**
  - native wrapper for iOS MIDI (iPhone and iPad are microphone-only until then; say so plainly at launch);
  - Winds as the next instrument.

## My view (where I would cut or change course)
1. **Real users in early December is not realistic for a public launch.**
   - Groups 1–7 together come to roughly 5–7 calendar weeks with agents running in parallel.
   - Group 3 alone is about 25–30 agent-days, plus review rounds.
2. **Do a closed beta first, in about 2 weeks.**
   - It needs groups 1 and 2 plus the group 6 copy fixes: invite-only, 13+, free, no payments.
   - Group 4 *needs* real players: the graders have only ever heard synthetic signals and one keyboard. Five to ten real testers are worth more than any further spec work.
   - Groups 3, 5 and 7 continue during the beta.
3. **Progress-model fallback.** If badges threaten the date, hide the old badge wall at launch rather than ship two badge systems side by side. That is still one layer.
4. **Payments.** A merchant of record (Paddle or Lemon Squeezy) handles VAT and sales tax worldwide. Plain Stripe leaves that to us. I recommend a merchant of record. This needs the owner's account; I never create it.
5. **Error logging.** A small self-hosted logger (errors into a Supabase table via an edge function) avoids a new third-party account and sends no user data outside. It is good enough for a beta; Sentry can come later.

## Owner questions
1. Closed beta in about 2 weeks (invite, 13+, free) before the public launch?
2. Real-music slice plus a 20-chart pop starter as a launch condition?
3. Payments: merchant of record (Paddle / Lemon Squeezy) or Stripe; USD prices; what is free and what is paid?
4. Classes 13+ only at launch, and the parent link off until it is rebuilt with sign-in and expiry?
5. Who reviews abuse reports at launch?
6. The brand: "The 7th Sense" everywhere (one name, a trademark search, an own domain)?
7. After launch: Winds (sax, trumpet, flute) as the next instrument?
