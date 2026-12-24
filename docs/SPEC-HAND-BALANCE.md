# SPEC-HAND-BALANCE v0.2 (2026-12-24): every piano drill in a right-hand, left-hand and hands-together form unless it is a real exception; a hand-gap index from the one engine; the weaker hand gets the extra share

Doc status: draft — v0.2: §4.1 is built as one rule of time for every module, practice/handTurn.ts (owner 2026-12-24; SPEC-HAND-LOAD.md §11), no longer a count of takes; v0.1: inventory of every piano Drills kind and its hand forms (1,197 family×kind pairs; 121 symmetric technique kinds, 49 with all three forms, 72 missing a form; 4 exception classes with reasons); expert pedagogy compared (Hanon, Czerny Op. 718, Chang, van Vugt & Altenmüller 2019, Furuya 2013, Jäncke 1997, Pang 2023, Ruddy & Carson 2013); a hand-gap index per sub-area and kind group from per-hand pass entries (no second scorer), counted in sessions; the response is a weaker-hand take share up to 2:1 inside the existing hand-split stage, a lead-then-follow order and per-hand rubato-first, all shadow-first; `LimbPairProfile` seam with a guitar smoke test; display needs a mockup; 5 owner questions (2026-12-24)

## תקציר בעברית

- כל תרגיל טכני בתרגילים (פסנתר) יקבל שלוש צורות: יד ימין, יד שמאל, שתי ידיים. חריגים רק כשהתפקיד שייך ליד אחת מטבעו (בס, סטרייד, קומפינג ביד שמאל; קווי בי־בופ ביד ימין) או כשהתרגיל הוא מרקם של שתי ידיים מעצם הגדרתו.
- היום: 121 סוגי תרגיל טכניים. ל־49 יש את שלוש הצורות. ל־72 חסרה צורה.
- האפליקציה תמדוד את הפער בין הידיים על אותם תרגילים ואותם סולמות: הטמפו הנקי של כל יד, רק כשיש מספיק נתונים בשתיהן. הספירה לפי סשנים, לא ימים.
- היד החלשה מקבלת יותר טייקים (עד 2:1), סדר "יד חזקה מדגימה, יד חלשה חוזרת", ורובאטו קודם בכל יד חדשה. כללי המעבר לא משתנים.
- קודם מודדים בצל ארבעה שבועות (הנתונים היום דלים: 13 זוגות ימין/שמאל בכל החשבונות), ורק אחר כך התגובה נכנסת לפעולה.

## 0. The owner's decision (2026-12-21)

"Every exercise in Drills has a right-hand, a left-hand and a both-hands form, unless there is a real exception; measure the gap between the hands and give priority to the weaker hand; compare with what the experts say." Piano first. LH comping under improvisation (SPEC-LH-COMP-AXIS) is one application of this spec.

What already exists (verified in code at `761999a1d`):

| Mechanism | File | What it does |
|---|---|---|
| Per-hand item ids | `generate.ts` `itemIdOf`; `practice/passHand.ts` `itemHandOf` | `family:kind:key:R|L|RL[:…]`; a pass record carries its hand (owner 2026-12-12); an RL pass covers each hand (`handCovers`). |
| Each-hand steps | `practice/keyState.ts` `eachHand`, `keyNeedsHands`, `keyHandsLeft` | a key is not closed until each hand of an each-hand step has passed. |
| Hand-split speed stage | `drills/keyCoach.ts` `handSplitSpeed`, `handFirst` | a stage with R and L items serves the hand with fewer takes first; `tests/keySessionHands.test.ts` holds "LH ≥ RH measuring takes" (owner 2026-12-13). |
| Hands-separate parts of a two-hand item | `drills/part.ts` (`DrillSpec.part`) | the one mechanism for an LH-alone or RH-alone step of an RL item (SPEC-LH-FOUNDATIONS §3). |
| Both hands on a one-hand step | `drills/bothHands.ts`, `otherHand.ts` | with MIDI, each hand of a take is graded with the one scorer (`analyzeTake`). |
| Per-hand timing inside a take | `TakeMetrics.cvR`, `cvL`, `handsMean` (`types.ts:1237`) | the timing spread of each hand in an RL take, and the gap between hands. |
| Rubato first | `keyCoach.ts:668` (`ks.free = … !rungKinds(…).some((k) => kindClean(items, k))`) | a rung starts untimed until its kind is clean. A fixer is changing this line now so that the clean check is per hand (§4.3). |

## 1. Inventory

### 1.1 Method

Every spec template of `catalog()` (`src/engine/drills/generate.ts:7331`, which also holds the soloPianoDrills levels `k-lh`, `k-tex`, `k-comp`, `k-impro`, the modeScales levels `k-modes`, and every course's piano families through the registry's `instrumentOf`) was dumped with its family, level, kind, option, `hands` and `part`: 4,421 level specs in 59 piano families, 1,197 distinct (family, kind) pairs. The forms of a kind are the union of `hands` over all its levels. The dump script is a throw-away test (not committed); the B0 stage (§8) turns it into a guard test.

Each pair is put in one class, by this rule (first that holds):
1. **EAR**: family `k-ear` (the hand is incidental to an ear skill).
2. **TECH** (symmetric technique; target R + L + RL): families `scales`, `arpeggios`, `fingers`, `k-modes`, `k-switch`, `k-keylick`, `k-first` (except the three first pieces); `advanced` except `polyrhythm`; `control` kinds `five`, `voicing`, `art-group`, `reading`, `scale`; `k-indep` kinds `ind-hold`, `ind-voices`; `jazz` kinds `jscale`, `scale`, `digital`; and any kind the catalogue already teaches in each hand (R and L both present: the catalogue's own judgement that it is symmetric).
3. **TWOHAND** (an inherently two-hand texture; one-hand forms are hands-separate study parts): any kind with a `part` item, and any RL-only kind not caught above.
4. **LH-ROLE**: L and no R.
5. **RH-ROLE**: R and no L.

### 1.2 Counts

| Class | Kinds | Forms today | Verdict |
|---|---|---|---|
| TECH | 121 | all three 49; R+L 55; RL only 10; R+RL 3; R only 3; L+RL 1 | **72 missing a form** (§1.3) |
| TWOHAND | 379 | RL 367; L+RL 11 (part items); L 1 | exception E3: one-hand forms are part items, not new skills (§1.4) |
| LH-ROLE | 541 | L 528; L+RL 13 (416 of them are `k-cadlib` chart cadences, 39 `voicings`, 33 `accomp`) | exception E1 |
| RH-ROLE | 126 | R 111; R+RL 15 | exception E2 (LH form optional, owner Q2) |
| EAR | 30 | R 16, L 4, RL 9, R+L 1 | n/a (E5) |
| **Total** | **1,197** | | |

### 1.3 TECH kinds missing a form

| Family | Kinds | Have | Missing | Fill by |
|---|---|---|---|---|
| fingers | `hanon`, `hanon-1`, `hanon-style`, `scale`, `velocity`, `arp-triad`, `arp-dom7`, `arp-dim7` | RL | R, L | **part items** (`part.ts`), no new generator. The R and L forms of scale and arpeggio already exist in `scales` and `arpeggios`; the `fingers` copies only need part steps when they are served in a speed stage. |
| fingers | `held`, `trill`, `repeated`, `ornament`, `rep-chords`, `rotation`, `tremolo` | R+L | RL | **RL optional** (§1.5 E4): the hands-together form is plain doubling and adds no coordination skill; not required. |
| arpeggios | `arp-maj7`, `arp-m7`, `arp-hd7` | R+RL | L | generator `hands: 'L'` (the generator already writes L for `arp-dom7`). |
| arpeggios | `arp-hoh` | RL | — | exception E6 (hand-over-hand: both hands by definition; each hand already crosses). |
| scales | `jscale` | L+RL | R | the R form of `jscale` exists in family `jazz`; add the `scales` row. |
| control | `voicing`, `five` | R+L | RL | `voicing` (inner voice brought out): RL optional (E4); `five`: add RL (parallel five-finger, a standard first HT exercise). |
| advanced | `double-notes` | R+L | RL | add RL (thirds hands together are standard in scale-in-thirds work); generator. |
| harris | `h2`, `h3`, `h5`, `h6`, `h11`, `h14`, `h16`, `h17` | R+L | RL | add RL in parallel octaves at the level after both hands pass (Harris scale outlines are lines; HT doubling is a technique stage, not the jazz skill). Optional; owner Q2 covers lines. |
| jazz | `scale`, `jscale` | R | L, RL | generator `hands: 'L'` and `'RL'` (the same scale engine as `scales`). |
| jazz | `digital` | R+L | RL | add RL (parallel). |
| k-first | `thumb-under`, `kf-black`, `kf-pos`, `kf-read` | R+L | RL | add RL only for `thumb-under` (contrary-motion C position is the first HT exercise in most methods; the others are orientation steps: RL n/a). |
| k-first | `kf-block` | R | L | add L. |
| k-indep | `ind-hold`, `ind-voices` | R+L | RL | n/a: a one-hand independence figure; the HT independence kinds are the nine RL `ind-*` kinds. |
| k-keylick | 8 kinds `kl-*-3-*` | R+L | RL | add RL as for the other 24 `kl-*` kinds (the generator already does it). |
| k-switch | `sw-degree`, `sw-updown` | R+L | RL | add RL. `sw-par` (RL only): part items. |
| k-ctx, k-harrisline, k-vocab, k-read, k-montuno, k-gig, k-keyx | 20 kinds | R+L | RL | RL optional: these are lines, reading figures or montuno cells already taught in each hand; their RL contexts are separate TWOHAND kinds. |

After B1 (§8): every TECH kind has R and L; RL is present where hands together is a recognised exercise and marked `rlOptional` where it would only double the figure. The guard test lists the `rlOptional` kinds by name, so a new kind must choose.

### 1.4 The exceptions and why each one is genuinely hand-specific

| # | Exception | Kinds (examples) | Why it is hand-specific | Is the mirror taught? |
|---|---|---|---|---|
| E1 | **LH roles**: bass register, stride, walking bass, boogie, Alberti and pop LH patterns, LH comping voicings (shells, rootless, chart comping), the LH cadence library | `k-lh` (12), `accomp` (33), `voicings` (39), `k-comp` (10), `k-cadlib` (416), `k-nola`, `k-souljazz`, `k-sharm hl-*` | The skill is the role, not the finger pattern. Bass register, the stride leap and the walking line are the LH's job in the style; played in the RH it is a different texture with a different purpose, and no method teaches RH stride or RH walking bass. | **Partly.** The broken-chord figure itself (Alberti, broken triads) is taught in the RH by the `arpeggios` `broken` kinds (R form exists). RH comping voicings are their own skill: two-hand comping (`k-comp cp-2hand`) and RH block chords (`k-sharm bw-*`). Stride and walking bass: no RH mirror. |
| E2 | **RH roles**: bebop and Harris lines, phrases by ear, lick vocabulary, RH block-chord melody | `harris` R-only (14), `k-bebop` (9), `k-harrisline` (12), `k-hlfast` (6), `k-phrase` (8), `k-sharm bw-*` (28), `k-tpair` lines (9) | In jazz piano the improvised line is the RH's role over LH comping; the drill trains vocabulary, and the hand is the role's hand. | **Sometimes.** The catalogue already gives L forms to 24 `k-keylick` kinds and 9 `harris` kinds (lines as technique). Playing lines in the LH as technique is practised by some jazz teachers, but no source in §2 was verified for it: **unverified**, so no LH line becomes required. Owner Q2. |
| E3 | **Two-hand textures**: chorale cadences, solo textures, two-hand comping and voicings, reharmonisation, tunes, independence, polyrhythm, balance, pedalling, grand-staff reading, rhythm tapping | `cadences` (28), `k-tex` (30), `k-rbr` (51), `k-sharm` RL (36), `k-tune` (16), `k-indep` RL (9), `k-rhythm` (17), `control balance*`, `melody-alberti`, `pedal` | The skill is the coordination of two different parts. A one-hand form is the hands-separate study of one part, which `part.ts` already makes from the RL item (Chang's HS method, §2.1). It is a step towards the RL item, not a skill of its own. | **Yes, as a role swap** where it is a real skill: `balance-lh` (LH louder, `generate.ts:3426`) is the mirror of the balance kinds. A melody-in-the-LH version of `melody-alberti` exists in the classical repertoire as a texture, but no specific piece was verified here: **unverified**, not proposed. |
| E4 | **One-hand figures whose RL form is only doubling** | `trill`, `ornament`, `tremolo`, `rotation`, `rep-chords`, `held`, `control voicing`, `ind-hold`, `ind-voices` | The figure trains one hand's fingers; HT doubling adds no coordination skill that the RL Hanon and scale kinds do not already train. | n/a: R and L both exist. RL is optional. |
| E5 | **Ear** | `k-ear` | The hand only answers; the skill is hearing. | n/a. The gap index ignores it. |
| E6 | **Hand-over-hand and hand-split voicings** | `arp-hoh`; the hand-split axis (memory hand-split-axis: 1+3, 2+2, 3+1) | Both hands by definition. The mirror is built in: in `arp-hoh` each hand crosses (`generate.ts:1061`); a hand split's mirror is the reversed split (1+3 vs 3+1), which the variation axis rotates. `leaps` option 3 (LH crossing over) has R and L forms of its own. | Yes, inside the item. |

No cross-hand kind other than `arp-hoh` and `leaps` option 3 exists in the catalogue (grep "crossing" in `generate.ts`).

### 1.5 Other instruments

Guitar, bass, drums and voice are out of scope for content (owner 2026-12-21: other courses paused); §6 defines their seam.

## 2. Expert pedagogy

Flags: **V** = the text was read; **S** = seen only quoted or described in another source; **U** = could not be verified (not relied on).

### 2.1 Hands separate vs hands together

| Source | Claim (paraphrased) | Flag |
|---|---|---|
| Chang, *Fundamentals of Piano Practice*, §II.7 — https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.7.html | Technique is built hands separate; hands together is a separate coordination skill learned afterwards. Take difficult passages HS above the final tempo, then combine. Switch hands every 5–15 s. Skip HS for what can already be played HT, and use HS less over the years. | V |
| Brown (1933), *J. Exp. Psychol.* 16:435–441; Rubin-Rabson (1939), *J. Educ. Psychol.* 30:321–345 (via Gaertner, https://trainingthemusicalbrain.blogspot.com/2012/03/hands-together.html) | For trained players, HT learning was more efficient than HS; one HT run was worth about two RH plus two LH runs. Rubin-Rabson noted HS may still give clarity. | S |
| Duke, Simmons & Cash (2009), *JRME* 56(4):310–321 | The best of 17 advanced pianists played HT early in their practice. | S (citation confirmed, finding secondary) |
| van Vugt & Altenmüller (2019), *Adv. Cogn. Psychol.* 15(3):216–224 — https://pmc.ncbi.nlm.nih.gov/articles/PMC6737297 | In 34 right-handed experts playing scales, the LH's timing was more variable than the RH's even alone, and became worse when both hands played; the RH did not change. One-hand and two-hand control are partly shared and partly separate. | V |
| Pang et al. (2023), *Front. Psychol.* 14:1124508 — https://frontiersin.org/articles/10.3389/fpsyg.2023.1124508/full | Opinion article: one-hand training is unlikely to transfer fully to two hands; practise bimanually with extra LH emphasis (LH melody, faster LH). The authors say this still needs testing. | V |
| Wightman & Lintern (1985), *Human Factors* 27(3):267–283 (part-task training) | The review's verdict on "fractionation" (practising simultaneous parts separately) could not be confirmed. | U, not used |

### 2.2 Training the weaker hand

| Source | Claim | Flag |
|---|---|---|
| Hanon, *The Virtuoso Pianist*, preface (Schirmer 1900) — https://archive.org/stream/hanonvirtuosopia00hano/hanonvirtuosopia00hano_djvu.txt | The aim is a left hand as skilful as the right; both hands work through the same difficulties, with mirrored fingering; start at ♩60 and work up to 108. | V |
| Chang, §II.20 "Weak Left Hand; Using One Hand to Teach the Other" — https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.20.html | The LH lags in technique, not strength. HS practice gives the weaker hand more work. Method: play a short segment with the better hand, then at once with the weaker hand; then wean at 2:1, then 3:1 weaker-to-better. | V |
| Czerny, *24 Studies for the Left Hand*, Op. 718 (1843) — https://imslp.org/wiki/24_Piano_Studies_for_the_Left_Hand,_Op.718_(Czerny,_Carl) | Studies written for the LH as the working hand (the RH accompanies). | V (that the work exists, and its scoring); the RH's role: S |
| Godowsky, *Studies on Chopin's Études* — https://en.wikipedia.org/wiki/Studies_on_Chopin%27s_%C3%89tudes | 22 are for the LH alone; others move the RH difficulty into the LH. His preface (purpose) was not read. | V / purpose U |
| Neuhaus, *The Art of Piano Playing*; Bernstein, *With Your Own Two Hands* | No accessible text found for their views on HS practice or the LH. | U, not used |
| Parallel vs contrary motion (Swinnen's bimanual-coordination reviews) | That mirror (contrary) motion is the more stable mode could not be opened (paywalled). | U, not used |

### 2.3 Bilateral transfer

| Source | Claim | Flag |
|---|---|---|
| Furuya, Nakamura & Nagata (2013), *BMC Neurosci.* 14:133 — https://pmc.ncbi.nlm.nih.gov/articles/PMC4228459/ | After 4 days of LH practice of a 12-note sequence, the LH's speed rose and held for 2 months, and transferred to a similar LH sequence; the RH playing the mirror sequence gained nothing. | V |
| Ruddy & Carson (2013), *Front. Hum. Neurosci.* 7:397 — https://pmc.ncbi.nlm.nih.gov/articles/PMC3725409 | Cross-education exists but the untrained limb gets a fraction of the trained limb's gain, depending on the task. | V |
| Sainburg & Wang (2002), *Exp. Brain Res.* 145:437–447 — https://pmc.ncbi.nlm.nih.gov/articles/PMC10704413 | The direction of transfer depends on the feature: speed tends to transfer dominant → non-dominant, accuracy the other way. Earlier studies disagree on direction. | V |
| Jäncke, Schlaug & Steinmetz (1997), *Brain Cogn.* 34:424–432 — https://www.musicianbrain.com/papers/Jancke_hand-skill_BCog_1997.pdf | Right-handed professional musicians have smaller hand-skill asymmetry than non-musicians, mostly through LH gains; the smaller asymmetry goes with an early start, not with years of training. | V |

### 2.4 The sources compared with this design

| Design choice | Sources | Agreement |
|---|---|---|
| Every symmetric technique item in R, L and RL (§1) | Hanon (both hands through the same difficulties), Czerny Op. 718, Godowsky | **Agrees.** |
| Each hand measured and credited on its own; no credit from one hand to the other (§3) | Furuya 2013 (no cross-hand transfer of a trained piano sequence), Ruddy & Carson (partial at best) | **Agrees.** `handCovers` already lets an RL pass cover each hand: that stays, because an RL take really does play each hand's part. |
| Extra takes for the weaker hand, up to 2:1 (§4.1) | Chang (HS gives the weaker hand more work; 2:1 then 3:1 in his teaching method); Pang (LH emphasis) | **Agrees in direction.** No source gives a ratio for whole sessions. Chang's 2:1 is for one segment, so the ratio here is a **guess** (§3.4). |
| The stronger hand leads, the weaker follows at once (§4.2) | Chang §II.20 | **Agrees** (one source; teaching practice, not an experiment). |
| HS for one-hand forms, but every visit ends hands together, and RL is never dropped for the gap (§4.1) | Chang (HS first); Brown, Rubin-Rabson, Duke (HT early is efficient); van Vugt (the controls are partly separate) | **A compromise.** HS alone cannot replace HT (van Vugt), and HT early works well for trained players. So the weaker hand's extra share comes out of HS takes, never the RL takes. |
| The gap inside RL takes is read from `cvL` vs `cvR` (§3.3) | van Vugt 2019 (the LH gets worse when both hands play) | **Agrees.** This signal only shows up in RL takes. |
| Rubato first for each new hand (§4.3) | Furuya (no transfer: the second hand is learning afresh); Hanon (start slow) | **Agrees.** |
| Start LH material early (beginner levels) | Jäncke 1997 (an early start means a smaller asymmetry) | **Agrees.** `k-first` already has R+L forms. |
| Contrary vs parallel motion as a gap lever | no verified source | **Not used.** |
| Which hand to train first | Sainburg & Wang (depends on the feature) | **No rule.** The order is evidence-driven: the owed hand goes first (`handFirst`), with the lead-follow pair inside it. |

## 3. Measurement: the hand-gap index

### 3.1 The evidence unit

A **hand pair** is (variant `v`, key `k`): an item id with its hand segment removed (`passHand.itemHandOf` finds the segment) in one key, which has an R item and an L item. Only TECH kinds count (§1). An RL take's per-hand siblings (`bothHands.takeSiblings`) are part items, not hand pairs, and feed §3.3 only.

A hand's **reach** on a pair is the highest ♩ among that item's `passLog` entries that count towards a level, via `credit.entryCounts`: full click, no lens, no band. These are the same entries that `creditOf` → `axisRankStageA` reads, so no new verdict is introduced. A pair is **usable** when each hand has at least `PAIR_MIN_SESSIONS` sessions with counting entries; sessions are split by `measureSession.sessionsOf` (gap ≥ `COLD_GAP_H` = 2 h).

**Untimed kinds** (voicings, rubato-only, `nps` absent): there is no tempo, so the reach is the **credited tier**: the highest content tier (`contentTier`) whose each-hand step has a counting pass in that hand (`keyState.keyHandAts`).

### 3.2 The index

For a group G (a piano sub-area × kind group, e.g. Scales × `scale`, Arpeggios × 7th chords):

- `r(p) = reachL(p) / reachR(p)` for each usable pair p. Both reaches are tempi of the same variant, so the ratio is independent of note value.
- `gapIndex(G) = 1 − median r(p)` over usable pairs. Positive means the LH is behind, negative the RH. It is defined only when there are ≥ `GAP_MIN_PAIRS` usable pairs across ≥ `GAP_MIN_KEYS` keys; otherwise "not measured" (never 0).
- For untimed groups: `tierGap(G) = tierR − tierL`, in whole tiers.
- The **weaker hand** of G is L when `gapIndex ≥ GAP_ON`, R when `gapIndex ≤ −GAP_ON`, and neither otherwise. Hysteresis: the state clears only once `|gapIndex| < GAP_OFF`.
- The **learner's hand gap** for Progress is the median `gapIndex` over measured groups, weighted by usable pairs. This is a display figure; no rule reads it.

All of this is derived on read from `ItemState` and `passLog`: no new stored field, no new scorer, no new verdict. It goes in one new pure module, `engine/handGap.ts`.

### 3.3 The gap inside hands-together takes (secondary)

For RL items with ≥ 8 notes per hand, `cvL / cvR` per session (median per session, then median over the last `GAP_WINDOW_SESSIONS`). This is a **display and why-line signal only**. It feeds no allocation in v0.1, because its pass is the RL item's own. This follows van Vugt 2019 and catches a learner whose separate hands are even but whose LH falls apart when the hands play together.

### 3.4 Constants

| Constant | Value | Source |
|---|---|---|
| `PAIR_MIN_SESSIONS` | 2 per hand | **guess**: the same two-session rule as the cold-pass evidence (sessions-not-days). |
| `GAP_MIN_PAIRS` | 3 | **guess** |
| `GAP_MIN_KEYS` | 2 | **guess**: one key can be a fingering accident. |
| `GAP_ON` / `GAP_OFF` | 0.10 / 0.05 | **guess**. Hanon's 60→108 range (a factor of 1.8) is the only verified scale, and gives no gap figure. 10 % is roughly two climb steps (SPEC-CLIMB-SYNC `stepCap`). |
| `GAP_FULL` | 0.30 | **guess**: the gap at which the share reaches `RATIO_MAX`. |
| `RATIO_MAX` | 2 (weaker : stronger) | Chang §II.20 (2:1, his first weaning step); a session-level **guess**. |
| `GAP_WINDOW_SESSIONS` | 6 | **guess** |
| `SEED_OTHER_HAND` | none (no seed) | Furuya 2013: no cross-hand transfer, so a new hand's start tempo is its own rubato → probe, never the other hand's tempo × k. |

**Calibration plan.**
1. **Data today.** A read-only query over `toneturn_drill_items` (all accounts, aggregated, no ids) found only **13 R/L pairs** with a clean tempo on both hands: `k-sharm` 8 (median L/R 1.105), `scales` 3 (median 0.90), `arpeggios` 1, `k-keylick` 1. That is far too little to set any threshold.
2. **Shadow first.** Ship B2 (§8) with the index computed and logged on every session end (the debrief's existing log), with no allocation change, for 4 weeks on the two calibration accounts.
3. **Check after shadow.** Compare the index with the owner's own report ("my LH is behind in scales"). Check the distribution of `r` per group: `GAP_ON` should flag about the bottom quartile, not every pair. Run the §7.2 sims.
4. **Then** turn on B3. The skill's step 0 (`churn.py`) verdict on 2026-12-21 was "diminishing returns" for rule changes, which is a second reason not to tune these figures by intuition.

## 4. Response: how practice gives the weaker hand more

### 4.1 The share (key session, by topic, daily workout)

**Built 2026-12-24, in place of what follows** (owner: a count of takes is shallow): the share is practice time, the rule is `practice/handTurn.ts` and every module reads it, `handFirst` is gone. See `SPEC-HAND-LOAD.md` §11. The 2 : 1 cap and the gap figures of §3.4 stand; the gap is read on the exercise's own two items.

There is one hook: the hand-split stage (`keyCoach.handFirst`), used by the key session and by topic (both run `keyCoach`). Whether the daily workout's technique block reaches `handFirst` was not verified (its runner is `src/storage/coachRun.ts`). B3 checks this first; if it does not, the block's item pick calls the same weighted order, with no second rule.

- **Today:** serve the hand with fewer takes in this key, with a tie going to L. This is the owner's rule "LH ≥ RH measuring takes" (2026-12-13, `tests/keySessionHands.test.ts`).
- **New:** `handFirst` compares takes weighted by the target share. The weaker hand W of the stage's group gets `share = 1 + (RATIO_MAX − 1) × min(1, |gapIndex| / GAP_FULL)` takes for every take of the stronger hand. With no measured gap, or "not measured", the share is 1:1 and the tie goes to L: today's rule, unchanged. **Owner Q1:** when the RH is measured weaker, may it get more takes than the LH? The default is yes: the rule becomes "the weaker hand ≥ the stronger", and with no measured gap, LH ≥ RH as now.
- **Hands together is never cut.** The extra takes come out of the stronger hand's HS takes in the stage. RL stages and RL items keep their own slots.
- **Each-hand steps outside a split stage** (a level with R and L items served one after another) take the same weighted order.
- **Every visit ends on an RL take** when the level has an RL item and both hands are clean at the stage's tempo (van Vugt). This is an existing ladder habit; here it becomes a rule, with a test.

### 4.2 Lead-then-follow

When W is set and both hands' items are in the stage, the weaker hand's first take of a visit comes **right after** a take of the stronger hand at the same item and tempo (Chang §II.20). After that it is the share order. This only changes the order: no new item, no new grade. The why-line names it (§5).

### 4.3 Rubato first for a new hand

The memory rule rubato-then-tempo applies per hand. A hand's first item of a kind starts untimed even when the other hand's item of the kind is already clean: there is no cross-hand transfer (Furuya). This is exactly the `keyCoach.ts:668` line (`kindClean(items, k)`), which a fixer is now changing to check the same hand. This spec depends on that fix and adds no second gate. The exit stays open: one clean rubato take opens the timed ladder, as for any item (heart-of-the-app).

### 4.4 What does not change

- **Pass rules are frozen.** Each item keeps its own pass rule. A key still needs each hand (`keyHandsLeft`). The gap never blocks a level, never lowers a rank, and never holds back the stronger hand's climb. Its only lever is take order and share.
- **The challenge keeps rising.** Each hand climbs at its own tempo (key-session-must-develop): a clean take is never repeated at the same tempo, in either hand.

## 5. Display (mockup first; not built)

| Where | What | Notes |
|---|---|---|
| Progress, piano card | One line: "Left hand ≈ 15 % behind the right in scales and arpeggios" / "יד שמאל מאחורי יד ימין בכ־15 % בסולמות ובארפג׳יו" | Shown only when it is measured and past `GAP_ON`. When balanced: "Hands balanced". When not measured, nothing (no zero, no empty). The area names and the percentage each go in their own `<bdi>`, and no isolate holds a list. |
| Session brief | A "Why?" line: "The left hand gets two takes for each right-hand take today: it is behind in this scale." / its Hebrew. Lead-follow: "Right hand first, then the left hand at the same tempo." | One line, in the existing Why expander. |
| Debrief | Nothing new in v0.1. | |

What the mockup must show: the Progress line in its three states (behind, balanced, absent); the brief's Why line with the longest group name, at 390 px in Hebrew and English; and a legend if the line carries a mark. The line mentions only the weaker hand, never an empty RH figure.

## 6. The instrument seam

`LimbPairProfile`, a new interface beside `KnownProfile` (`known.ts:56`) and `LhCompProfile` (SPEC-LH-COMP-AXIS §5):

| Field | Piano | Guitar | Bass | Drums | Voice |
|---|---|---|---|---|---|
| `limbs` | `['R','L']` | `['fret','pick']` | `['fret','pluck']` | `['hands','feet']` | none |
| `pairOf(itemId)` | the hand segment (`itemHandOf`) | none: the two hands play one note together, not separate parts | none | the limb part of a groove (a later content item) | — |
| `symmetric(kind)` | the TECH set (§1.1) | none: no drill exists in a fretting-only form and a picking-only form that could be compared | none | stickings R/L lead (`drumStyles` stickings) | — |
| `canSplit(input)` | MIDI yes, mic no | no | no | an e-kit over MIDI yes (memory drums-tested-on-ekit) | — |
| `gap` | §3 | **n/a**: the gap is not defined (the fretting and picking hands are not interchangeable) | n/a | R-lead vs L-lead stickings (defined; later) | **n/a** |

`handGap.ts` reads only the profile, with no piano literal. **Smoke test (B4):** a guitar profile returns "not measured" for every group, and a stub drums profile with two R-lead and L-lead sticking items gives a computed index. No drums content is built.

## 7. Spec-check (`.claude/skills/spec-check/SKILL.md`)

**Step 0.** `churn.py 7` (2026-12-21) said "diminishing returns". Learner-facing delta: for a learner whose LH is 20 % behind, the hand-split stage gives the LH about 1.7 takes per RH take instead of about 1. That comes to roughly 2 to 4 more LH takes per key session (**guess**; the sim in B3 measures it). Cost: §8, about 15 agent-hours. Safety net: the each-hand key rule (`keyHandsLeft`) already blocks closing a key with one hand missing. Evidence: the owner's own report (2026-12-13, "the left hand was neglected") plus 13 data pairs. Verdict: B1 (coverage) and B2 (shadow) are worth building; B3 waits for the shadow data.

### 7.1 The checklist

1. **Evidence unit:** counting `passLog` entries per hand item (§3.1). "Clean" is the item's own existing rule. No per-level numbers: the gap reads tempi and tiers, it does not set them.
2. **Pass rule:** unchanged (frozen). The index counts sessions (`COLD_GAP_H`).
3. **Memory vs skill:** a TECH item in all 12 keys is not memorisable the way a piece is. Freshness decay is inherited from the pass entries; no new crediting.
4. **One engine:** `creditOf` → `entryCounts` → passLog → `axisRankStageA`. `handGap.ts` only reads them. No second scorer.
5. **Ready → round → level:** unchanged. The promotion round serves its items as today. Open: should the round include the weaker hand's item when a step has each hand? It already does through `eachHand`.
6. **Challenge rises while rank lags:** yes. Each hand climbs on its own; the share only reorders.
7. **Courses:** keys only. Guitar and bass: n/a (§6). Drums: the seam only. Voice and ear: n/a (no two limbs).
8. **Modules:**

| Module | Applies |
|---|---|
| key session | yes (`handFirst`) |
| by topic | yes (same coach) |
| daily workout | yes (technique block; the path is checked in B3, §4.1) |
| licks / Encore | the `k-keylick` R/L items, yes; own licks: n/a (one hand as recorded) |
| piece coach | n/a: pieces keep their own HS/HT flow (piece-spot-fix) |
| level test | n/a: it places; it does not allocate |
| rounds | unchanged |
| My song | n/a |
| games | n/a |

9. **Inputs:** with MIDI, measured. With a mic, the hands cannot be told apart (`bothHands.ts` header). A one-hand item played on the mic still credits that item's hand, because the item names the hand, so the R/L pairs work. §3.3's in-take `cvL/cvR` is MIDI only. With no input: "not measured".
10. **Beginner, day 1:** nothing is measured, so no line shows. The share is today's 1:1 with the tie going to L.
11. **Returner after 2 weeks or 3 months:** the window is sessions, not days, so old evidence still counts. The decay is the pass entries' own. After 3 months the line shows the last measured state until new sessions arrive, with no warning text (open: a staleness mark; default none in v0.1).
12. **Strong player placed high:** a placed level gives no per-hand reach, so the index is "not measured" until each hand has two sessions on three pairs. Nothing slows him down: the share never blocks.
13. **Teacher view:** the same line on the student's piano card (read-only). The mockup covers it.
14. **Offline, reload, device switch:** everything is derived on read from synced `ItemState`, so nothing new is stored.
15. **Gaming:** see §7.2.
16. **Wrongly held back:** the share can delay the stronger hand's climb only by reordering, never by blocking. A mic learner is never shown a guessed gap.
17. **Constants:** §3.4 (all guesses except the two with sources, plus a calibration plan).
18. **Screenshots:** at build B5 (Hebrew and English, 390 px, plus 320 for the Progress line).
19. **Fit:** one line each, with text sized to fit (mockup).
19a. **Long data:** the mockup uses the longest group names ("Dominant and diminished 7th chords") and a 2-digit percentage.
20. **No two layers:** `handFirst`'s take-count rule is replaced in place by the weighted rule, not added beside it. B3's grep proof: no second hand-order function.
21. **Amendments:** §8.1. SPECS-INDEX row added.
22. **Owner principles checked:**
   - all-12-keys (pairs per key);
   - rubato-then-tempo (§4.3);
   - key-session-must-develop and challenge-rises-without-rank (§4.4);
   - heart-of-the-app (no block);
   - sessions-not-days (§3.1);
   - pass-rule-freeze (§4.4);
   - only-verified-theory (§2 flags);
   - unified-engines and engines-instrument-seam (§6);
   - never-bare-not-yet and no-discouraging-zeros (§5);
   - hand-split-axis (E6);
   - lh-comp-axis (§8.1).

### 7.2 Adversarial

| Learner | What happens | Guard |
|---|---|---|
| **Plays one hand only** (RH items, skips the LH) | The key stays open (`keyHandsLeft`). The index is "not measured" for lack of pairs. The share is the 1:1 default with L first, so the coach keeps serving L. | Existing each-hand rule. Test: a 10-session sim with an RH-only player never closes a key and never shows a gap line. |
| **Sandbags the strong hand** (plays the RH slowly to look balanced) | The reach is the **highest** counting tempo over the window, so a slow take does not lower it. | max, not last. |
| **Sandbags the weak hand** (to get more LH takes) | That only gets him more practice of the weak hand, which is harmless. | none needed |
| **Plays both hands on a one-hand step** | `bothHands.ts` grades each hand with the one scorer, and the other hand's part item may pass: that is real evidence. | existing |
| **Mic learner** | Still has R/L pairs (the item names the hand), but no `cvL/cvR`. | §7.1 item 9 |
| **Left-handed learner, RH weaker** | The index goes negative and the RH gets the share (after Q1). | symmetric definition |
| **Lucky take** (one fast clean LH take) | It needs 2 sessions per hand and 3 pairs in 2 keys, and the median damps it. | `PAIR_MIN_SESSIONS`, median |
| **Expert** (both hands clean at target from the first take) | No gap. Both hands pass at once (I25 expert profile). | sim |
| **Wide gap, stuck LH** (the LH fails 3 sessions in a row) | The share is capped at 2:1, so the RH still gets every third take and its climb continues. The existing gentle-miss floor and step-down work per item. | `RATIO_MAX` |

Sims for B3 use the real `keyCoach` and `keySession2.sim` harness: an LH-behind profile (the LH fails above 0.8 × the RH's ♩), an RH-only player, an expert, and the lucky-sloppy p = 0.3 / 0.5 / 0.7 per hand. Gates: the LH-behind profile's LH reach gains ≥ the RH's over 10 sessions, with no stall (practiceNoStall), and the expert is not slowed.

The red-team review (skill step 3) has not run yet. It runs before B3.

## 8. Build stages and amendments

### 8.1 Amendments

| Spec | Amendment |
|---|---|
| SPEC-LH-COMP-AXIS v0.1 | §4: the LH comping rung's credited tier is one input of `tierGap` for the LH harmony group (a two-hand improv take's LH evidence counts as L evidence only through its own part credit, never as an R/L pair). §5: `LhCompProfile` becomes a user of `LimbPairProfile` (`limbs`, `canSplit`). |
| SPEC-KEY-SESSION-2 | §5 (the ladder's stage order): the hand-split stage's order is the weighted share (§4.1) plus lead-follow (§4.2). The rule "LH ≥ RH" is kept as the no-gap default. |
| SPEC-PROGRESS-MODEL v12.19 | §6 (progress screens): one hand-gap line on the piano card (§5). §15 (offer gate): no change; the share orders served items, it does not gate them. |
| SPEC-LH-FOUNDATIONS v0.2 | §3: part items are the R and L forms of TECH kinds that are RL only (§1.3, first row). |

### 8.2 Stages

| Stage | Work | Agent-hours |
|---|---|---|
| **B0 guard** | `tests/handForms.test.ts`: dumps the catalogue's piano kinds, classes them with the §1.1 rule, and fails when a TECH kind lacks R or L, or lacks RL without being in the `rlOptional` list. | 1 |
| **B1 coverage** | The §1.3 fills: generator `hands` for `arp-maj7`/`m7`/`hd7` L, `jazz scale`/`jscale` L and RL, `kf-block` L, RL for `five`, `double-notes`, `digital`, `thumb-under`, the 8 `kl-*-3-*` and `sw-degree`/`sw-updown`; part steps for the fingers RL-only kinds where a speed stage serves them. Tests: each new item generates in 12 keys with the right hand's notes only. | 4 |
| **B2 shadow index** | `engine/handGap.ts` (pure, profile-driven), logged at session end; no behaviour change. Tests: pair building, usable rule, sessions via `COLD_GAP_H`, not measured, hysteresis, and constants referenced, not hard-coded. | 3 |
| **B3 response** (after 4 shadow weeks and Q1) | `handFirst` weighted share, lead-follow, end-on-RL; `keySessionHands.test.ts` extended; §7.2 sims; the engine sweep set (practiceNoStall, keySession2.sim, ownTempoSweep, notYetAndZeroSweep, achievementSweep, areaTierSweep, progressSweep, measureSim). Depends on the `keyCoach.ts:668` fix. | 4 |
| **B4 seam** | `LimbPairProfile`, piano profile, guitar n/a and drums stub smoke test. | 1 |
| **B5 display** (after mockup approval) | The Progress line, the brief's Why line, the teacher card; Hebrew and English screenshots. | 2 |
| **Total** | | **≈ 15** |

## 9. Open questions for the owner (each with a default)

| # | Question | Default |
|---|---|---|
| Q1 | When the RH is measured weaker, may it get more takes than the LH (generalising your 2026-12-13 rule "LH ≥ RH")? | Yes: "the weaker hand ≥ the stronger"; with no measured gap, LH ≥ RH as today. |
| Q2 | Jazz lines (Harris, bebop, phrases): should they get a required LH form, or stay RH with an optional LH form? | Optional: an LH form only where the catalogue already has one (24 key licks, 9 Harris kinds). Lines are the RH's role, and LH-line pedagogy is unverified. |
| Q3 | One-hand finger figures (trills, ornaments, tremolo, rotation, repeated chords, held notes): add a hands-together form? | No: RL marked optional. It only doubles the figure; Hanon and the scales already train HT. |
| Q4 | Maximum extra share for the weaker hand. | 2:1 (Chang's first step), calibrated after 4 shadow weeks. |
| Q5 | Measure in shadow for 4 weeks before the share changes practice? | Yes. Today only 13 R/L pairs have clean tempi in both hands, too few to set thresholds. B1 (missing forms) ships at once. |
