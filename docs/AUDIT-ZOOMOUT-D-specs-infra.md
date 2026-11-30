# Zoom-out audit D: specs, AI, i18n, server, copy, memory (2026-11-30)

Scope: everything that is not a screen. This is read-only against `redesign-v2`. No code or spec was edited, and nothing was committed. "New set" means PM v10.1, BADGES v13.2, TV v31.1, DA v15, LT v2.1, PL v3.2, SM v7 and DF v12.4. Note that while this audit ran, LT moved to **v2.2** (SPEC-LEVEL-TEST.md:3) and PL to **v3.3** (SPEC-PLACEMENT.md:3).

## 1. Verdict

The new set is coherent inside itself. The rest of the repo still speaks the old language in many places, and nothing marks which document wins.

**The spec library.** Of the 54 older specs, 13 now contradict the new set on a specific line, and 6 are wholly superseded. Not one carries a "superseded" header.
- Only 6 of them are named anywhere in the new set: HOLISTIC-2, EAR-INTELLIGENCE, KEY-SESSION-2, INPUT-SOURCE, PATH-ROLE and TEACHER-CLASS.
- Only one, SCALE-SWITCHING, points forward, and it pins DA v2.
- A builder who opens the wrong spec will build ranks, pp–ff levels, 5★ mastery, grade names or the Ear Index back in.

**The four infrastructure layers have gaps the new set does not cover:**
- **AI.** Prompts and payloads still send the Ear Index, "mastered" (5★) and "T5" tier labels. No new spec owns them, and they sit outside every guard.
- **i18n.** The eight catalogues translate every retired term, and the translator glossary prescribes the retired words. G2 has no non-en/he word lists, and G9.6's per-locale "retired" list is empty.
- **Server.** PM's planned migration filename is already taken by a live migration. The activity CHECK still admits `rank`. The AI cache will serve answers written under the old prompts.
- **Changelog.** PM §8.11 says old changelog entries are never rendered. That is false: Menu renders the whole history.

**Memory decisions.** Most are honoured or superseded on purpose by the owner's 2026-11-29 decisions. Three are dropped or changed silently:
- "a hinted item counts as almost" (ai-decisions-2026-11-14);
- "leave out by area or mode" (learning-path-design #4);
- the per-course XP breakdown on the league card (leagues-per-course).

**Two-layer risk.** It is real but fixable before any build starts:
1. a status header on every spec plus docs/SPECS-INDEX.md;
2. an AI section in PM;
3. per-locale retired-word lists;
4. three server lines;
5. two PM factual corrections.

## 2. Spec status table

Classes:
- **C**: canonical and consistent.
- **P**: partly superseded.
- **S**: fully superseded.
- **X**: contradicts the new set (the line is quoted).

"Named" means a new-set spec names the file.

| Spec | Class | What and where | Named | Proposed header |
|---|---|---|---|---|
| SPEC-0.38 | P | 0.38:17, :256–262 "domains" become SM v7 axes. Topic "levels" 1–6 (:128–221) are Stages | no | HISTORICAL. Domains → SM v7; words → PM D1 |
| SPEC-0.39 | S, X | :16 "A rank per area … (Bronze III … Diamond I, Master)" vs PM:46 (P7). :17–18 the generated badge catalogue vs PM:49 / BADGES. :38–44 is replaced by LT / PL | no | SUPERSEDED by PM §1–2, BADGES, LT, PL |
| SPEC-0.48 | P | :71–72 teacher sees "rank" → TV v31.1. :85 Bagrut mocks → Ear exam mode | no | HISTORICAL |
| SPEC-CLIMB-SYNC | X (one line) | :60, :78 `newLevel` "That's your level now." uses "level" for a tempo, vs PM:59 D1 and G7 | no | CANONICAL (climb); copy per PM D1 |
| SPEC-COACH | S | :13 "first level that is not solid … starts at level 1" → COACH-2 → KS2 → CLIMB-SYNC | no | SUPERSEDED |
| SPEC-COACH-2 | P, X | :74 "`new` → T0, `bit` → T2, `well` → T4" vs LT:85, :87 (`SELF_REPORT_WELL_TIER = 2`). :149, :154 tier names on cards vs PM:1792, :1305. §1/§3/§4 → KS2 (KS2:16) | no | PARTLY SUPERSEDED |
| SPEC-COURSE-SECTIONS | S | :3–5, :18–22 sections drive the radar and the map → SM v7 axes (SM:339). courseSections.ts → axes.ts (PM:1286) | indirectly | SUPERSEDED by SM v7 |
| SPEC-COURSE-START | P, X | :59 "the ear level is reused … (ratings are shared)" vs PM:50 (P11, never copied). :156 "`special:first:<course>` (… bronze …)" vs BADGES D10 / F01. :37, :52 Jazz course | no | PARTLY SUPERSEDED |
| SPEC-COURSES | X | :49 "Rank (pp–ff) and placement test" vs PM:46. :98–104 path placement by `G(grade) = 700 + 90·grade` vs PM §5.0. :40 Jazz/Bagrut courses | no | PARTLY SUPERSEDED (course split stands) |
| SPEC-DAILY-WORKOUT | P | §4 :50–62 85/15 window split → DA §3/§9. §1–3 matrix stands | no | PARTLY SUPERSEDED by DA v15 |
| SPEC-DESKTOP | X (one line) | :81 "Insights summary (Ear Index, top 3 findings)" vs PM:43, :1209–1210 | no | CANONICAL (layout) |
| SPEC-EAR-AND-READING | C | channels fit SM / PM §3A. :86, :157 lick "levels" = Stage | no | CANONICAL |
| SPEC-EAR-INTELLIGENCE.he | P, X | :120, :125, :216 "כיתה 5–6", "כיסית את תוכן כיתה X" vs PM:41 (P1). :215 "הכוכב החמישי" vs P6 / A-EI-2 (PM:1839). §4.5 round length → A-EI-1 | yes (PM:1838–1842) | AMENDED by PM A-EI-1…4 |
| SPEC-FINGERING | C | :811, :895 no XP, rank or badge from reports. "rank" = area level | no | CANONICAL |
| SPEC-GUITAR-TECHNIQUE | P, X | §11 :360–364 "each unit gets one step: the next item …" (served technique node) vs DA:12. §12 :371–386 "T4 / T7" badges vs BADGES and PM:1792. §10 → LT | no | PARTLY SUPERSEDED |
| SPEC-HOLISTIC-2 | P, X | :95, :438–451 "Course DYN …", "Friend level = the course DYN" vs A-H2-1 (PM:1791). :102, :182, :436 "placed: T5". :494 Ear Index | yes | AMENDED by PM A-H2-1…8 |
| SPEC-I18N | C | needs a pointer to PM D8 and to the glossary fix (§3.3 below) | no | CANONICAL |
| SPEC-IA-2 | C | navigation only | no | CANONICAL |
| SPEC-INPUT-SOURCE | C | — | yes (SM) | CANONICAL |
| SPEC-JAZZ-FOLD | X | :39 "a course's level (courseSocial `courseLevel`, the pp–ff dynamics) reaches mf (rating ≥ 1100)" vs PM:46, :43, P2. :41 "'developing' section (`sectionOf` < 1150)". §2–3 already superseded by STYLE-FOCUS:111 without a note | no | PARTLY SUPERSEDED |
| SPEC-JAZZ-NEIGHBOURS | C | content only | no | CANONICAL |
| SPEC-KEY-SESSION | P | §2–3 :126–142 climb rules → KS2, CLIMB-SYNC. Content A–F stands | no | PARTLY SUPERSEDED |
| SPEC-KEY-SESSION-2 | P, X | :138–141 "new → T0; 'a bit' → T2; 'well' → T4" vs LT:85, :87, :574. D3 → CLIMB-SYNC §1 | yes (DA) | CANONICAL (ladder); start → LT |
| SPEC-LICKS-IN-IMPROV | C | :30 column "Level" = Stage | no | CANONICAL |
| SPEC-LICKS-TRANSCRIPTION | P | :31–33, :46 a lick 5-star scale "(max 5)": P6 is silent on licks (Q2). :62–63 badges → BADGES F12 / D03 / D08 | no | PARTLY SUPERSEDED |
| SPEC-MY-SONG | C | — | no | CANONICAL |
| SPEC-P-S.he | S, X | old brand (:1). :99 "ליגות … לפי רמה" vs PM:44 (P5), :874–876 | no | HISTORICAL |
| SPEC-PARTNER-PITCH | C (not product) | :7, :31 "mastery" is pitch prose | no | PITCH (no product rules) |
| SPEC-PATH-ROLE | X | :20 "stars 4–5". :84 "5★ … mastered". :90 "full gold ring". :24, :47–55 "Passing the checkpoint raises the rank". :105 "bonus XP, league points and a badge", vs PM:45, :900, :916–929 | yes (PM:1836) | SUPERSEDED in §2, §4, §8 by PM §5 / DA A+; §1 stands |
| SPEC-PATH-TODAY-PRACTICE | P | :28, :116 status "almost" vs PM:46, :1227. Split → DA | no | PARTLY SUPERSEDED |
| SPEC-PATH | S, X | :237 "sections by band: Beginner (< 900), Developing …". :139 "Mastered ★ (gold)". :84, :108 frontier = rating, vs PM §5 and DA §3.6 | no | SUPERSEDED (history only) |
| SPEC-PHRASE-STUDIO | X | :560–591, :1359 "ranks pp → ff". :829–830 "דרגה 7 · 1330". :631 "≈ grade 6". :611, :735 "promotion bonuses", vs P7, PM:1291, :1412, P4, PM:879. :3 header "Nothing here is built" is stale | no | BUILT; ranks/badge/grade per PM |
| SPEC-PIECE | C | — | no | CANONICAL |
| SPEC-PRACTICE-IA-3 | C | the "Advanced" tab is allowed (PM:1543) | no | CANONICAL |
| SPEC-PRACTICE-INTELLIGENCE.he | P | :119 proposed copy "במהירות של כיתה 6" vs PM:41 | no | APPROVED v3; grade copy per PM P1 |
| SPEC-PRACTICE-KEYS | C | T-tiers internal | no | CANONICAL |
| SPEC-PRACTICE-SESSION | P, X | :76 shares → DA. :233, :255 "player level" vs PM:869–873. :292, :304 "A rank promotion \| +100" vs PM:878–880 (`levelUpBonus`). :239, :270 "almost". Stretch bands (§11.3) stand | yes (DA:23) | PARTLY SUPERSEDED |
| SPEC-PROGRESS-CHARTS | P | :27, :57 "almost". :61 path/tech/improv split → DA. :5 rating trends (PM:1311) | yes (TV:1702) | PARTLY SUPERSEDED |
| SPEC-RBI-ROTATION | C | — | no | CANONICAL |
| SPEC-REDESIGN | X (one line) | :24 "levels are dynamics pp–ff" vs PM:46 | no | APPROVED v2; level motif retired |
| SPEC-REPERTOIRE | P | :71–76 rankBadges.ts specials → BADGES F13 / R01 / R02 (PM:1269 deletes the file) | no | BUILT; badges → BADGES |
| SPEC-SCALE-SWITCHING | C (stale pins) | :12 pins "DA v2" (DA is v15). DA:23 cites SS "v2" (SS is v6.1) | yes (DA) | re-pin |
| SPEC-SOCIAL | X | :118 "Gold III in Rhythm & time". :122 "rank crest". :233 "a new course level (pp … ff), a new rank tier, … gold and up", vs P7, PM:1127–1128, D4 | no | PARTLY SUPERSEDED by PM §6.13, BADGES |
| SPEC-SPIRAL-PRACTICE | P | :782–799 points to H2 v14 (H2 is v20). :149, :786 "Rank comes from …" | yes (DA) | AMENDED by H2 v20 / PM |
| SPEC-STATS | S, X | :10–11, :109 rating graph and percentile. :18, :38 "overall level". :15, :64, :80 metal awards. :126–135 "Bronze → Diamond … Master", vs P4, P7, D4, PM:1309–1311 | no | SUPERSEDED (time-frame picker §1 stands) |
| SPEC-STYLE-FOCUS | P (light) | :66 workout weights → DA §8 (DA:708) | no | CANONICAL; workout per DA |
| SPEC-TEACHER-CLASS.he | P | :142 principle 2 amended by TV §10 (TV:1711). :297 "קביעת … רמה … לתלמיד" (teacher sets level?) vs PM P1 (Q3). :40 "רמת חומרה" → קפדנות. :3 header stale | yes (TV) | APPROVED; §3 p.2 per TV §10 |
| SPEC-TECHNIQUE | P | :418 "the technique rank and the technique badges". :415 path game step `drills` (served) vs DA:12 | yes (PL:263) | PARTLY SUPERSEDED |
| SPEC-TODAY | S | :31 "Player strip (XP level)". :34 "area tiles (rank + bar)" vs PM:871 | no | HISTORICAL |
| SPEC-WEEK-PLAN-TILT | P | :65 ±5/±10 tilt → DA:709 factor 1 ± 0.5 | no | APPROVED; tilt per DA §8 |
| SPEC-WORKOUT | S | :43 "Path gets 40 % … by goal × rank". :183 "±50 rating" → PRACTICE-SESSION → DA | no | SUPERSEDED |
| SPEC-CLASS-NOTIFICATIONS.he | C | 0 retired terms. :3 header "before owner decisions" is stale | adopted by TV:27 | APPROVED |
| SPEC-AI.md | C (minor) | :33–34 "level in that key" = Stage | no | CANONICAL |
| SPEC-AI.he | P, X | :3 "הצעה להחלטה" is stale, and the models at :66 differ from the decisions. :51 sends "הדירוג לכל כישור ושינוי ב-7 ימים". :244 "מדד אוזן". :285, :294 hinted = "כמעט" "לקידום דרגה", vs PM P4, PM:1209, :1481 | no | DECIDED 2026-11-14; payload/terms per PM §AI (new) |

**Also inside the new set.**
- DA:23 still pins "SPEC-PROGRESS-MODEL v9 … re-pinned when it lands" while PM is v10.1.
- BADGES:222 says "`toneturn_practised_on` dropped", but TV:549 rewrites it, and `toneturn_due_reminders` calls it (20261214000000_toneturn_class_push.sql:290). Decide which spec owns it.

### 2.1 Proposed doc-status scheme

1. **One header line per spec, line 3, fixed vocabulary:**
   `**Doc status:** CANONICAL | AMENDED-BY <spec §> | PARTLY SUPERSEDED (<§§> → <spec §>) | SUPERSEDED-BY <spec> | HISTORICAL | PROPOSAL — as of <date>, pins <spec vN>…`.
   - "CANONICAL" means a builder may follow every line.
   - Anything else means reading the named sections in the new spec first.
2. **docs/SPECS-INDEX.md**:
   - one row per spec with status, version, the canonical home for each topic (levels → PM; badges → BADGES; data layer → TV §4.2; daily split → DA; tests → LT / PL; axes → SM; feedback → DF; climb → CLIMB-SYNC; AI → PM §AI or SPEC-AI v2), and its pins;
   - a short "who owns what" list, so an agent brief can say "follow SPECS-INDEX".
3. **Inline banners** at each X line in a spec that stays partly canonical, for example `> Superseded: see PM §5.1`, so a builder who jumps to a section sees it.
4. **A guard test**, `tests/specIndex.test.ts`:
   - every docs/SPEC-*.md has a `Doc status:` line;
   - every spec is in the index;
   - every pinned version equals the target's current header version;
   - no CANONICAL spec contains PM G2 words outside quotes or code (report mode).
5. **Agent briefs** name the index, and memory gets one line pointing to it.

## 3. Gap list per area

### 3.1 AI

| # | Gap | Evidence | Conflicts with |
|---|---|---|---|
| A1 | The Ear Index (an Elo delta) reaches the model | analysis/profile.ts:209 builds "Ear Index up {d} in four weeks" from `earIndexHistory`. It goes into `profileDigest`, sent by Recap.tsx:187–200 (card) and Insights.tsx:401 (weekly) | PM P4 (:43), G2-g (:1548). PM deletes the text (:1210, :1293) but never names the AI path |
| A2 | `nearMastery` sends "n/m mastered" counted on 5★ | pathMastery.ts:192–203 (`MASTER_STARS` at :198), via profileDigest (profile.ts:290–301). The weekly prompt asks for "path units close to mastery" (toneturn-ai/index.ts:49) | PM §1.1 (:333), P6, G1-g |
| A3 | The technique card sends `tier: 'T'+n` | Drills.tsx:74–77 (`tier: tier >= 0 ? \`T${tier}\``) | G1-l (:1533, no T0–T8 on screen); the model may echo it |
| A4 | Prompt wording invites retired words | weekly "what improved or what is solid" (index.ts:49). Scripted sim "Close to mastery" / "קרוב לשליטה" (cloud/ai.ts:49). hintNote 'counts as "almost"' (AiExplain.tsx:12–13, covered by PM:1481) | P7, G2-a2 |
| A5 | The cache outlives prompt changes | key = `kind\|model\|lang\|naming\|context` (index.ts:110–115). Table 20261201000000_toneturn_ai.sql:4–9 has no prompt version and no expiry | old explanations and hints keep old words after the rename |
| A6 | No new spec owns AI payloads or prompts, and no guard scans them | PM §9 scope = `src/**` + public/i18n (PM:1508); supabase/functions is excluded. Zero hits for `toneturn-ai` / `profileDigest` in PM, BADGES, TV and DA | — |
| A7 | SPEC-AI.he is stale on payload and terms | :51 per-skill rating + 7-day change; :244 Ear Index; :285 hinted = "כמעט" for "קידום דרגה" | P4, P7 |

The explain and hint payloads are clean: `{mode, topic, about, question, kind, options, answer, given}` (Lesson.tsx:483–495). Tilt and taster send reasons, not numbers (aiTilt.ts:103–106, :130–132).

### 3.2 i18n

| # | Gap | Evidence |
|---|---|---|
| I1 | Every retired en key has a twin in all 8 catalogues | public/i18n/{de,es,fr,it,ja,ko,pt,zh}.json, about 19,277 entries each. All 8 are OFFERED (src/i18n/locales.ts:41). The en source.json counts: metal 15, rank 23, master 29, band 5, xp-level 8, rating / Ear Index 25, grade 23, ear degree 2, pp–ff 31, almost 6, first steps 14 |
| I2 | The translator glossary prescribes retired words | i18n/GLOSSARY.md:87 `level (rank) \| … \| Stufe \| … \| 等级`, vs PM D8 (de "Level", zh "Level"). SPEC-I18N:53, :59 bind translators to it. PM never mentions the glossary, so S.4 re-translations will follow the wrong row |
| I3 | Retired words that PM's scans miss | ko 등급 in 27 values (for rating, grade, rank, tier, e.g. "Rating" → "등급", "Free tier" → "무료 등급"); PM S.4 shows ko = 0 because it scans only 레벨. zh 已掌握 / 大师 (master), 4 values; zh 排名 / 段位. fr "maîtrisé" for en "closed". fr "classement" ×4 for en "rating" |
| I4 | G2 has en/he patterns only; it does not run per locale | PM:1541–1549. G2-b is keyed on object keys (PM:1543), which catalogues do not have |
| I5 | G9.6 "retired words per locale" is an empty slot | PM:1641 "from `LEVEL_TERMS[loc].retired`, native list". The list is never given. No band, grade, almost, first-steps or pp–ff words are planned per locale. It flags only values that add a word, not translations of retired keys |
| I6 | Stale value under an unchanged key | "Level {0}" → de "Stufe {0}", zh "等级 {0}". translate.ts reuses pattern and part values (:57, :140). G9.2 catches this only for `LEVEL_WORDS` keys |
| I7 | Staleness (G2-j) is undefined | PM:1552 has an empty check column. The extractor rewrites only i18n/source.json; old keys leave a catalogue only at `i18n-merge.mjs <loc>` (:47). Today each catalogue keeps 6 orphans. 363 texts are untranslated per locale, and 2 new en texts already carry old words ("…each area shows its rank…") |
| I8 | The changelog is excluded from G2 but extracted and translated | PM:1508 excludes version.ts. scripts/i18n-extract.mjs includes it, so its retired words appear in every JSON |
| I9 | Files no guard scans | supabase/functions/** (classPush.ts:110 'רמה בנושא' / 'Topic level' = Stage), src/sw-template.js (`.js`), i18n/GLOSSARY.md, index.html, the manifest. scripts/i18n-extract.mjs:12 SKIP holds a dead `i18n/catalogs` entry |
| I10 | No guard exists yet | there is no tests/guards/ or tests/levelTermsLocale.test.ts. tests/auditLeftovers.test.ts:32–36 reads 3 files on other topics |

### 3.3 Server

| # | Gap | Evidence | Owner spec |
|---|---|---|---|
| S1 | **Migration filename collision** | PM §10.2 (:1673) plans `20261220000000_toneturn_progress_model.sql`, but `20261220000000_toneturn_lesson_id_prefixes.sql` exists and is live (TV:1383). Supabase keys by version, so the new file would be rejected or skipped | PM §10.2 |
| S2 | The activity CHECK still admits `rank`, and `level` has no payload check | 20261203120000_toneturn_phrase_feed.sql:9–11. PM step 6 deletes the rows but leaves the CHECK, so an old client (socialRound.ts:104) can write new ones | PM §10.2 |
| S3 | The phrase feed payload key is `grade`; shared-phrase columns are `level` 1–5 and `grade` 0–20, returned by the RPC | community.ts:126; 20261204000000:56, :64, :192–193 | PM §8.5 (ids, but the RPC keys feed the UI; state whether internal) |
| S4 | Puzzle band CHECK stores band words | 20261118000000:184 `band in ('beginner','developing','solid','advanced')`. PM:451 keeps `puzzleBand` internal, so this is fine only if never displayed | PM §7 (list as an internal key) |
| S5 | `toneturn_digest` returns `'mastered'` and xp, streak and sessions | 20261219000000:62–75. TV §4.3 says `closed` and none of the three | TV §4.3 (covered; verify in the build) |
| S6 | Hard-coded XP-only lists miss `unit-mastered`, `improv-vocab`, `xp-carry`, `test-xp`; tests count as lessons | 20261219000000:18, :64, :112, :179 | TV §4.3 `toneturn_result_kind` (covered) |
| S7 | The server streak counts every row | 20261116000000:38–64 (`toneturn_streak`, `toneturn_practised_on`). TV §4.3 changes it (TV:549), but BADGES:222 says practised_on is "dropped" while due_reminders uses it (20261214000000:290) | TV vs BADGES: reconcile |
| S8 | `my_classes.week_xp` is a rolling 7 days; class board `days` excludes only `log:%` | 20261219000000:113; 20261216000000:415–416 | TV §4.3 (check covered) |
| S9 | League seeding from rating, daily peers ±100 rating, rating in friends (visible to pending strangers too), rooms, classes | 20261121000000:37–39; 20261118000000:212–227; 20261219000000:153, :183–184, :110; 20261117000000:60–61 | PM §10.2 steps 4, 5, 7 (covered; note the stranger exposure) |
| S10 | `course_levels` v1 cleaner (pp–ff, jazz/exam, no drums), 512 B CHECK, one-UPDATE save | 20261127000000:16–28, :33–64 | PM §10.2 steps 2–3, 2b (covered) |

G1-j passes today: lesson_id_prefixes.sql:4–6 reads no rating.

### 3.4 Notifications, share cards, marketing, onboarding, changelog, service worker, splash

| # | Gap | Evidence |
|---|---|---|
| N1 | **PM §8.11 / m15 is false: the full changelog is rendered** | Menu.tsx:198–202 renders `CHANGELOG.slice(1)` behind "All versions". The history holds rating ×5, Ear Index ×3 (version.ts:1042, :1670–1671), rank ×7 (:768, :952), "mastered" / "4★" (:952), Bronze, grade ×10, דרגה ×17, דירוג ×7, מדד האוזן ×3 |
| N2 | One retired use inside the rendered top 4 | version.ts:29 en "passed levels" for vocal stages (the he twin says שלבים) |
| N3 | Server push copy is outside every guard | classPush.ts:110 "Topic level" (→ Stage). The streak reminder says "Five measured minutes make a practice day" (toneturn-streak-reminder/index.ts:22, :28) while the server counts any row (S7) |
| N4 | The service worker fallback is loss-framed | sw-template.js:163 "Keep your streak alive — one short lesson." No PM word, but it goes against the reminder's own framing (streak-reminder/index.ts:16) |
| N5 | Share cards | ShareCards.tsx:65 "בלי דירוג"; studio/shareCard.tsx:81, LickShare.tsx:53 "Level {n}" for a challenge stage. All are covered by PM (:1417, :1180). Splash is clean |
| N6 | Onboarding | Onboarding.tsx:34, :49, :58, :73 "at your level", "Find my level", "בדיקת רמה" are inventoried in PM §6.15. Intake `'rank'` is an id only |
| N7 | Marketing and meta | There is no marketing folder or landing page. index.html:17 lists "jazz" as a course (folded). README:85 "everyone in your band", :98 "your rank" are developer docs |

### 3.5 Memory decisions (made before 2026-11-29)

**Classes:**
- **H**: honoured.
- **SP**: superseded on purpose (owner 2026-11-29 decisions, P1–P14).
- **L**: lost or silently changed.

| Memory | Class | Evidence |
|---|---|---|
| technique-star-scale (5★; 3 keys opens the next step) | SP | P6 (PM:45) retires stars 4–5, and A-EI-2 (PM:1840) says so. The 12-key goal survives as `keys12` in the strengthen queue (PM:925, U17 :1767) and BADGES F09 / D01 (:533, :582). **The memory file still says "implement 5 stars", so update it** |
| promotion-not-full-bars | H (renamed) | level never falls (P1); bars ≤ 92 % below the top (D3, PM:61); level-up moment (P8); "Master" becomes Level 8 |
| leagues-per-course | H / SP / **L** | One league is honoured (PM §4). "Rank (pp…ff) per course" is SP (P7, Level per course). Course friends is honoured (PM §6.13). Badges carry their courses (BADGES). **The league card's per-course XP breakdown is in no new spec** (0 hits) |
| practice-session-rewards | H / SP | Stretch bands and caps are not retired (PM:754 keeps stretch for novel takes), but no new spec restates them. "Rank promotion +100" becomes `levelUpBonus` (PM:878–880) = SP. Shares → DA = SP |
| hands-free-practice | H, with one deviation | DA:689 Ready by a tap, a key or a MIDI note. DF:598 "on the mic a tap is needed", but the memory says a sung or played note continues |
| timing-cue-always | H | DA:689 count-in; LT and DF count-in rules. Not restated as a cross-spec rule |
| singing-timing-first | H by silence | no new spec touches the 60/65 ¢ bands or the timing-first grade. The voice level (≤ 7, PM §2) must read those graders. Not stated |
| rubato-then-tempo | H | DA:430 warm-up `rubato` segment; rubato takes do not count as measured passes (SM / H2) |
| all-12-keys | H | PM:925, BADGES F09 / D01 |
| challenge-rises-without-rank | H implicitly | Elo stays for "how hard next" (PM:315); SM:688 "working edge". **PM has no explicit line and no harness check for "difficulty rises while the Level is flat"** |
| key-session-must-develop | H | DA "Repeats flow" (:689); CLIMB-SYNC stays canonical |
| learning-path-design #4 (leave out by area, pack, mode such as no singing or no mic) | **L** | DA:4 "practises every axis"; 0 hits for leave-out in all 8 new specs. `leaveOut: DomainId[]` lives on old domains (path.ts:206, courses.ts:230), which SM axes replace |
| learning-path-design #3 (cautious ✓) | H | PM §5.1 `secured` (EWMA ≥ 0.85, ≥ 5 answers, ≥ 2 sessions 3 days apart) |
| learning-path-design #5 (sections skeleton) | SP | level sections (P6) |
| ai-decisions-2026-11-14 ("a hinted item counts as almost, not clean") | **L** | Changed only inside a guard fixture: PM:1549 says "a hinted item no longer counts in Ear readiness, §3.2", but §3.2 (PM:539–566) holds no such rule. PM:1481 rewrites the copy to "does not count toward your level". There is no owner decision row |
| level-test-rules | H | LT v2.x is the canonical home |
| everything-connects (6-point) | H | PM / DA / BADGES / LT cover map, XP, path, workout, test, awards |
| path-step-symbols | H by silence | the PM §5 level sections keep nodes. Not restated for new families |
| no-discouraging-zeros | H | BADGES "no x / total zeros"; TV §5.3 |
| no-active-users (no change notices) | H | PM §10.1 "no users, no notices" |
| jazz-folded / exam-as-ear-mode | H | PM §10.2 drops `jazz`, `exam` (but N7 index.html) |
| ear-overlap, skill-map, badge, top-tiers decisions | H | PM §3A, SM v7, BADGES v13.2 |

## 4. Recommended fixes, by owning spec

| Fix | Spec |
|---|---|
| Add `Doc status:` headers to all 54 specs (table §2) and create docs/SPECS-INDEX.md plus tests/specIndex.test.ts (§2.1) | new: SPECS-INDEX (owner: coordinator) |
| Inline banners at the X lines: PATH-ROLE :20, :84–105; PATH :139, :237; STATS :10–135; SOCIAL :118, :122, :233; PHRASE-STUDIO :560–591, :829–830; COURSES :49, :98–104; JAZZ-FOLD :39–41; REDESIGN :24; DESKTOP :81; CLIMB-SYNC :60, :78; COURSE-START :59, :156; GUITAR-TECHNIQUE §11–12; PRACTICE-SESSION :233, :292, :304; EI.he :120, :215–216; SPEC-AI.he :51, :244, :285 | each spec |
| Fix the self-report start in COACH-2:74 and KS2:138–141 to match LT:85, :87 | COACH-2, KS2 (pointer to LT §3) |
| **New PM section "AI payloads and prompts"**: drop the Ear Index from profileDigest; `nearMastery` → sealed / closed on 3★; `tier` → a Stage or nothing; reword "solid" and "close to mastery"; a prompt version in the cache key, or purge `toneturn_ai_cache` at release; add supabase/functions/** to G2 / G7 scope | PM §9 + new §6.19 (or SPEC-AI v2) |
| Replace `20261220000000_toneturn_progress_model.sql` with a free version (e.g. `20261221000000_…`). State that the TV phase-0 migration takes its own later version | PM §10.2 |
| Add step 6b: the activity CHECK drops `'rank'` and adds `kind <> 'level' or payload->>'level' ~ '^[0-8]$'` | PM §10.2 |
| List `puzzle_results.band`, `shared_phrases.level` / `grade` and the phrase payload `grade` as internal keys (never rendered), or rename the RPC keys | PM §7, §8.5 |
| Reconcile `toneturn_practised_on`: dropped (BADGES:222) vs rewritten (TV:549); due_reminders depends on it | TV §4.3 (canonical) + BADGES pointer |
| Correct §8.11 / m15: Menu.tsx:202 renders all history. Either the build trims Menu to the PM-era entries, or G2 / G7 scan the whole rendered changelog | PM §8.11 |
| Fix version.ts:29 "passed levels" → "passed stages" in the PM release entry pass | PM §8.11 |
| Per-locale retired-word lists (metal, rank, master, rating, band, grade, almost, first steps) in `LEVEL_TERMS[loc].retired`, including ko 등급, zh 已掌握 / 大师 / 段位 / 排名(rating sense), fr maîtris\* / classement (rating sense) | PM §9.9 G9.6, App. S.4 |
| Define G2-j: an in-memory extract, then a merge-prune of all 8 catalogues; fail on orphan keys and on unchanged keys whose sense changed (`Level {0}`) | PM §9.2 |
| Fix i18n/GLOSSARY.md:87 to the D8 table and add it to G9's scan; point SPEC-I18N to PM D8 | PM D8 + SPEC-I18N |
| Add sw-template.js, supabase/functions/_shared/*Push.ts and the streak reminder to G2 / G7 scope; classPush.ts:110 → "Topic stage" / "שלב בנושא" | PM §9 |
| Re-pins: DA:23 → PM v10.1; SCALE-SWITCHING:12 → DA v15; DA:23 → SS v6.1; SPIRAL:782 → H2 v20; the brief / PM pins → LT v2.2, PL v3.3 | DA, SS, SPIRAL, PM |
| An explicit "challenge rises while the Level is flat" rule plus a harness check | PM §2 (cite memory challenge-rises-without-rank) |
| Restate the stretch bands and caps as unchanged effort rules (one line) | PM §4 |
| Update memory: technique-star-scale (superseded by P6), ai-decisions (hint rule, pending Q1), leagues-per-course (pp–ff gone) | memory |

## 5. Product questions for the owner

1. **Hints.** On 2026-11-14 you decided that a question answered after a hint counts as "almost", not clean. The new model has no "almost" status, and PM's draft says a hinted answer does not count toward your level at all. Which do you want?
   - **Recommendation:** it does not count toward the level, but it does count as practice (XP, minutes). That is the stricter, honest reading of "trust measured grading". PM should then carry it as a decision row in §3.2, not only in a guard fixture.
2. **Lick stars.** The lick trainer has its own 5-star scale ("4 = six keys, 5 = all 12"; LICKS-TRANSCRIPTION:31–33). Should it drop to 3 stars like the path?
   - **Recommendation:** yes. Show the 12-key work as the `keys12` status and the "All Twelve Keys" badge, so that "star" means one thing app-wide.
3. **Teacher setting a level.** TEACHER-CLASS lets the teacher set a student's course and "level" (:297). In the new model a level rises only from measured play.
   - **Recommendation:** the teacher sets a start point, shown as "Placed: Level N" (hollow, confirmed by play), never the level itself.
4. **Leaving things out.** On 2026-11-07 you approved leaving out an area, a pack or a mode (for example no singing, no microphone). The new daily allocation covers every area.
   - **Recommendation:** keep leave-out for modes and hardware (no mic, no singing). For a whole area, use the existing pace or focus rather than removing it from the level. DA should add this as a rule.
5. **League card.** You approved one league with a per-course XP breakdown on its card. The new specs do not mention the breakdown.
   - **Recommendation:** keep it. It is effort-only, cheap, and matches "a guitarist's effort reads as guitar". Add one row to PM §4.
6. **AI and the internal rating.** Should the AI still receive internal ratings at all?
   - **Recommendation:** no. Send area Levels, item statuses, error tags and minutes only. Then the model cannot echo a number the app never shows.
7. **Old specs.** Mark them superseded, or delete them?
   - **Recommendation:** keep them with a status header and the index. They hold your earlier reasoning, and deleting loses the history behind decisions.
