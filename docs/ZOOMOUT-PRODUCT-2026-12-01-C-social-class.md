# Zoom-out C: social, community, classroom and teacher (2026-12-01)

**Owner question:** "Before we declare the product finished, are we there?"
**Angle:** friends, leagues, duets, sharing, community safety, teacher studio, parents.
**Method:** read only. Branch redesign-v2 at HEAD 89c50bb4. I read src/ui, src/cloud, src/engine/privacy.ts, supabase/migrations (50 files, highest `20261230000000`) and supabase/functions. Specs: SPEC-SOCIAL v2.7, SPEC-TEACHER-VIEW v32.5, SPEC-TEACHER-CLASS.he v2, SPEC-CLASS-NOTIFICATIONS.he and AUDIT-ZOOMOUT-B. Nothing was changed or committed.
**Legend:** **LIVE** = in code and in an applied migration. **SPEC** = specified and review-clean, not built. **—** = neither.

## 1. Verdict

**Not finished. Two things decide it.**

1. **Safety and legal floor (blocks launch).** The audit found:
   - no account deletion;
   - no privacy policy or terms;
   - no age gate at the first social action;
   - client and server disagree on what an unknown age means;
   - "Share my stats" is not enforced on the server;
   - the parent link is anonymous, never expires, and shows XP plus every teacher's comments.

   All of this is specified (SOCIAL S0/S1, TV phase 0) or legally required, and none of it is built.
2. **Teacher adoption (blocks the teacher plan, which is priced at 59/449).** What is LIVE is a capable phase-1a assignment loop. The things teachers actually pay for in this category are missing: hearing student recordings, voice and rubric feedback, the lesson object, a parent view, a server library, and a desktop layout.

Social retention features are broad, wider than most music apps. They are mostly LIVE, though they still run on the old data contract.

## 2. What exists: live vs specified vs missing

### 2.1 Social and community

| Feature | State | Evidence / note |
|---|---|---|
| Friends (code, requests, list, weekly board) | LIVE | Friends.tsx, `toneturn_friends` (20261219). It still serves rating, `lessons_done` and `last_active` to friends. SOCIAL §3.1 final body is SPEC (S1) |
| "Share my stats" (levels / activity / nothing) | **client-only** | storage/progress.ts:467, Settings. The server never receives it, so friends always see XP and streak. SOCIAL D8 `share_stats` column is SPEC (S0) |
| Weekly league + per-course XP line | LIVE | `toneturn_league` (20261221 nicknames, 20261230 unknown age = young). D7 (LeagueMove without confetti) is SPEC |
| Duels, groove duels, challenge links | LIVE | Compete.tsx, 20261118, 20261129; 8-character links, 14 days, 50 opens (20261130120000) |
| Duet streaks | LIVE (old rule) | Duets.tsx (both practised that day). C6 "both streaks alive" via `toneturn_day_state` is SPEC (S1) |
| Nudges, cheers, gifts | LIVE | socialPush.ts (1 merged push a day, quiet hours), 20261205 gifts |
| Friend quest (co-op) | LIVE | `toneturn_quest_view` measures items ÷ 3. Measured minutes are SPEC |
| Activity feed | LIVE (old kinds) | socialRound.ts. The CHECK still allows `rank`. The kind/privacy table (D3) is SPEC |
| Online rooms | LIVE | Online.tsx. Room state still serves rating to strangers; the server-named players (D12) are SPEC |
| Ear Bingo (class/room game) | **dead code** | BingoHost/BingoCard are imported nowhere. C4 is SPEC |
| Profile: nickname, flag, icon/photo, privacy presets | LIVE | 20261122/23, 20261206. The profile card (3 pins + duet count, C3) is SPEC |
| Share card, lick share, Encore challenges | LIVE | ShareCards.tsx, LickShare.tsx, encore/Challenge.tsx (with its own report sheet) |
| Block / report / admin queue / auto-actions | LIVE | `toneturn_report_v2`, `toneturn_reports_open/resolve` (20261130120000), Community.tsx ReportSheet |
| Young-player mode (<13, EU <16) | LIVE, **leaky** | privacy.ts:58 treats an unknown age as **not young**. The birth year is asked only in Settings and on class join. The server league treats an unknown age as young (20261230) |
| Support request / admin birth-year fix | SPEC | SOCIAL §2.6 (S0) |
| Account deletion, data export | **—** | No RPC, no screen. freshStart wipes progress only |
| Privacy policy, terms, COPPA notice | **—** | Nothing in public/ or src/ |

### 2.2 Teacher and classroom

| Feature | State | Evidence / note |
|---|---|---|
| Classes, join code (rotate, expiry), studio vs group kind | LIVE | 20261114, teacher_1a (20261216/17) |
| Roster, single-student assignment, edit, archive, private note, lesson weekday | LIVE | `toneturn_teacher_students`. The roster still shows rating and "lessons" (TV V1) |
| Assignments: 7 kinds (lesson, topic, drill+key+minutes, chart, piece, phrase, style focus); strictness, ♩, due date | LIVE | TeacherLoop.tsx. Assign from an item page: ItemHead.tsx |
| Auto-grade + teacher mark (excellent/good/again), 500-character comment, "again" reopens | LIVE | derived from submissions (deviation from `assignment_status`) |
| Heatmap, class charts, anonymous median, per-assignment progress | LIVE (with privacy faults) | TV §1.3 P1–P9: pre-join snapshots, students who left, exact times, `search_path=public` |
| Class push, teacher digest, bell | LIVE | class_push (20261214/15), classPush.ts. It still says "Topic level" (D6) |
| Weekly plans (templates) | LIVE (device/settings only) | not a server library |
| Class board (effort, neighbours, hide me) | LIVE (old) / SPEC | it ranks by minutes (20261216:408). C5 is SPEC (S1) |
| Teacher view rebuild (overview, student page, insights, sessions, no XP on teacher screens) | SPEC (TV v32.5, 34 rounds, CLEAN) | phase-0 migration `20270102000000` is not present |
| Lesson object ("before/after the lesson", Today screen, cancelled lesson) | SPEC (TC phase 1b) | — |
| Parent link | LIVE, **unsafe** | `toneturn_digest`: anonymous, never expires, hashed token, shows XP and all teachers' comments (TV P5). Expiring per-teacher link is SPEC (1b) |
| Student recording to teacher, waveform with error marks, voice reply | SPEC (TC §4.5, phase 2) | only the teacher's phrase demo (≤300 KB) exists. The bucket `toneturn-assign-audio` can be read class-wide |
| Rubric (time feel, vocabulary, voice leading, 1–4), comment bank | SPEC (TC §4.8, phases 2/4) | — |
| Server library, recurring/scheduled assignments, per-student adaptation | SPEC (phase 2) | — |
| Group announcement, assignment thread | SPEC (phase 2; minors need parent consent) | — |
| Co-teacher, CSV export, preview as student, transfer | SPEC (phase 4) | — |
| Parental-consent spec (COPPA 2025 rule) | **—** (named as a pre-launch prerequisite, TC §6.4) | blocks recordings and threads for minors |
| Teacher identity (verified email + "report teacher") | SPEC (TC §6.4) | anyone can open a class that minors join |
| Desktop / web teacher layout | **—** | same phone PWA; no wide layout |
| Family plan (parent + kids) | **—** | pricing.ts: free / plus / teacher / lifetime |

## 3. Benchmark (what users expect in this category)

| Benchmark | Their retention or teacher hook | Us |
|---|---|---|
| Duolingo | leagues, friend streaks, friend quests, Streak Society, kudos | **at par**: league, duets, quest, cheers. Missing: a streak milestone club; friend streak up to 5 partners (ours is 1 per pair, which is fine) |
| Strava | kudos, clubs, segments, monthly challenges | cheers = kudos. **No clubs or time-boxed community challenges** beyond Encore lick challenges |
| Yousician / Simply Piano | family plan (up to 5 profiles) | **missing**. Kids plus parent is a large share of the market |
| Open Studio | community, live/recorded lessons, feedback on submissions | no community space; no human feedback on audio (the partnership idea is open) |
| Tonara (closed), Practice Space, Vivid, Better Practice | assignment library, teacher recording in the assignment, student recordings, parent view, practice log | assignment loop yes; **recordings, library, parent view no** |
| SmartMusic / MusicFirst / Flat | assessment from audio, rubrics, gradebook export, LMS/Google Classroom, desktop dashboard | auto-grade yes (MIDI/mic metrics); **no audio review, rubric, export, LMS or desktop** |
| Discord-style community | channels, moderation | deliberately out (no free chat, SOCIAL §10.4). Correct for minors |

## 4. Ranked gaps

Effort: **S** ≤ 1 day, **M** 2–5 days, **L** > 1 week. **Block** = must close before real users (≈ early Dec 2026).

| # | Gap | Why it matters | Effort | Block? |
|---|---|---|---|---|
| 1 | **Account deletion + data export** (auth user, profiles, results, avatars, takes) | GDPR/UK Art. 17, app-store rule, COPPA parental deletion right | M | **Yes** |
| 2 | **Privacy policy, terms, children's notice** linked from sign-up/Settings | required for any sign-up, push and photo upload; COPPA direct notice | S (text needs owner/legal) | **Yes** |
| 3 | **Age gate at the first social action and at sign-up**; client treats an unknown age as young (match server 20261230 and SOCIAL D9) | today an unknown age gets feed, external share and photo on the client | S | **Yes** |
| 4 | **Parent link**: sign-in or expiring (30 days), per teacher, no XP, no other teachers' comments (TV P5 / TC 1b) | anonymous link to a minor's data and teacher comments | S–M | **Yes** (0 live links today, so turning it off works as a stopgap) |
| 5 | **Build SOCIAL S0 + TV phase 0 + S1** (share_stats enforced, week XP, league names, feed CHECK, teacher privacy P1–P9, rating removed from friends/rooms) | the specs are CLEAN; live privacy faults sit on both the friend and teacher sides | L | **Yes** (the privacy parts) |
| 6 | **Parental-consent spec + teacher identity** (verified email, "report teacher", class-join consent for <13) | any account can open a class that minors join; prerequisite for recordings and threads | M spec + M build | **Yes for minors in classes**; launch can say "adult/13+ classes only" |
| 7 | Moderation ops: who works the report queue, response SLA, logging; teacher free text (500-character comment, phrase names) not filtered | three reports reset a nickname, but teacher-to-minor text has no review path | S (process) + S | Soft block |
| 8 | **Student recording → teacher review** (waveform + analysis marks, voice/chip reply, 90-day retention, private bucket) | the #1 teacher need (TC §0, §2.1); "evidence is sound" | L | Blocks the **teacher plan** sale, not launch |
| 9 | **Lesson object + Today screen + student card** (TC 1b) | the weekly 2-minute before/after loop that private teachers live in | M–L | Blocks the teacher plan |
| 10 | Desktop teacher layout (wide roster, student page, inbox) | teachers plan on a laptop; SmartMusic/MusicFirst are web-first | M | Blocks the teacher plan |
| 11 | Server assignment library, comment bank, rubric (1–4), recurring assignments | Tonara's most praised feature; jazz improvisation needs teacher judgment | M–L | No |
| 12 | Family plan / parent account (several kids, one bill, parent dashboard) | standard in the category; turns the parent link into a product | M (+ payments) | No; launch order puts pricing next |
| 13 | Class board rebuild: practice days → clean takes, neighbours only, hide me (C5) | today it ranks by minutes, against the approved rule | S (inside S1) | No (off by default) |
| 14 | LeagueMove: no confetti, card host (D7); feed old kinds; "Topic level" push copy | "no two layers" / mature UI | S | No |
| 15 | Ear Bingo wired as a class/room game (C4), or deleted | dead code, outside "everything connects" | S–M | No |
| 16 | Community challenges (time-boxed, Strava-style; e.g. "12 keys in December") + clubs per style | the main retention lever we lack beyond the league | M | No |
| 17 | Ensemble / duet play (two players, one tune, latency-tolerant: take-based, not live) | music-specific social; rooms are quiz-only today | L | No |
| 18 | Co-teacher, CSV export, LMS / Google Classroom roster | school adoption (studio-first says later) | M each | No |

## 5. Recommended order

1. **Launch floor (≈ 1–1.5 weeks).** Items 1–4 now: deletion, legal text, age gate, parent link off or fixed. Then 5: S0 → TV phase 0 → S1, as SOCIAL §6 orders. Decide 6 by scope: either "classes for 13+ only at launch" (S) or the consent spec.
2. **Teacher-plan floor.** Items 9 → 8 → 10: the lesson object first (no consent dependency for adult students), then recordings for 13+ and adults, then the desktop layout. Until then, do not sell the teacher plan; offer it free to beta teachers.
3. **Retention.** Items 16, 12 and 11. Item 17 is a research spike.

## 6. Owner questions

1. Launch classes as **13+ only** (no consent flow yet), or write the parental-consent spec first?
2. Turn the **parent link off** until 1b, or ship the expiring per-teacher version first?
3. Hold the **teacher plan price** until recordings and lessons ship (free beta for teachers)?
4. Who reviews reports, and within what time? Is the owner alone acceptable at launch?
5. A **family plan**: yes or no, and in which pricing round?
