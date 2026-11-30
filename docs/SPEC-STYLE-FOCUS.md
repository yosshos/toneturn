# Style focus: one setting instead of six, every style open from the start (draft for the owner, 2026-11-22)
Doc status: partly superseded — §4 workout weights → SPEC-DAILY-ALLOCATION §8; the rest stands (2026-11-30)

**What the owner said (2026-11-22):** style focus is the direction, and every style is open from the start. A thorough specification.

**Builds on:** SPEC-JAZZ-NEIGHBOURS (the styles and their content), SPEC-JAZZ-FOLD (jazz folded into the courses), SPEC-DAILY-WORKOUT, SPEC-PATH-TODAY-PRACTICE.

## 0. What exists today: six overlapping settings

| Setting | Where | What it does |
|---|---|---|
| `jazzFocus[]` | per course | jazz first, opens the jazz pack |
| The jazz pack (`jazzOpenWhy`) | per course | jazz content closed until background / climbing / an instrument choice |
| `drills.emphasis` | piano | both / classical / jazz |
| `guitarAddOns` | guitar | genre add-ons (rock, blues, metal, funk, jazz, classical, fingerstyle, flamenco, Latin…) |
| `guitarStyle` | guitar (old, bass still reads it) | a single genre filter |
| `bassTrack` | bass | jazz / prog / both |

The player doesn't understand why something is open or closed, and the code checks six places. Style focus replaces all of them with one model per course.

## 1. The model

```
styleFocus: { [course]: { main: StyleId; also: StyleId[] /* up to 2 */ } }
```

**The styles (StyleId):**

| Style | Courses |
|---|---|
| **jazz** (the default; the app is jazz first) | all |
| **brazil** (bossa, samba, baião) | keys, guitar, bass, drums, voice |
| **afrocuban** (clave, montuno, tumbao, cha-cha, mambo, songo, 6/8; Latin jazz) | keys, guitar, bass, drums |
| **soul** (soul-jazz, gospel, funk-jazz, boogaloo) | keys, guitar, bass, drums, voice |
| **neworleans** (second line, stride, boogie-woogie, the blues) | keys, bass, drums |
| **classical** | keys, guitar, voice |
| **pop** (pop / rock, the on-ramp, as in the positioning) | all |
| **prog** (the existing bass track) | bass, drums |
| Guitar add-ons: **fingerstyle, flamenco, metal, country, reggae** | guitar (as "also" only) |

**The Mediterranean touch** is not a style of its own (owner). It is included in **jazz** as odd meters and the hijaz colour, and the existing drum levels stay as they are.

## 2. "Open from the start" (owner)

- **Every style is open in every course from the first day.** There is no pack that closes content.
- **Difficulty is set by the level, not by locking:**
  - a beginner who chose bossa gets beginner bossa (bass on 1 and 3, two chords);
  - a beginner who chose jazz gets beginner jazz (shells, a slow blues).
- **The jazz pack is removed as a lock.** What decided whether it was open (background, climbing) now only decides **the starting level** in jazz harmony.
- **Focus changes the weight, not the access.** Content in a style that isn't the focus is still visible and playable; it just comes up less in the daily workout and the path.

## 3. Choosing the focus

- **When the player chooses an instrument** (alongside the two self-ratings, ear and reading, 1–5): "What do you want to play?"
  - chips: up to 3 choices; the first is the main style;
  - **jazz pre-selected first,** and it can be changed;
  - for an experienced player, a short explanation beside each style ("bossa nova, samba").
- **In settings:** the same chips, per course, changeable at any time. Progress is never lost; only the weights change.
- **The teacher** can suggest a focus for a student (an assignment "focus: Latin jazz"). The student approves.

## 4. What focus does in each place

**Weights (the main style / an "also" style / everything else):**

| Place | Effect |
|---|---|
| **The daily workout** | Within technique, the style block (§5) draws about **60%** from the main style, **30%** from the "also" styles and **10%** from the rest (exposure). Within the improvisation share: the band and the tune in the main style in about 60% of sessions. (The jazz core is not weighted at all: it is the backbone of the path for everyone, §8.3.) |
| **Technique** | The per-key matrix gets **a style block (H)**: comping patterns and grooves of the focus styles in every key. "Weakest first" weights by the shares above. |
| **Repertoire** | The default tab opens on the main style; the next-goal card follows it ("your third bossa"); "All styles" is one tap away. |
| **Improvise** | The band's default style = the main style; improvisation levels and rules by style ("on the clave", "a samba phrase"); "today's improvisation" in the main style. |
| **Licks** | The context filter opens on the main style; "today's lick" prefers the focus styles. |
| **Path** | The core units stay in their order. **Style units** of the main style are interleaved every 2–3 core units; the "also" styles come later; the rest stay open in Practice and are not pushed in the path. |
| **Ear** | The style-recognition game focuses on the focus styles (and every style appears now and then). |
| **Level test** | The core as today, plus one short check in the main style (a groove / comping pattern) to place the starting level in it. |
| **Skill map** | No new axis (styles aren't skills). Instead, **a "My styles" strip:** each focus style with its status (cells closed in its block, pieces closed). |
| **Leagues / XP** | Unchanged. XP is the same in every style. |

## 5. The style block in the per-key matrix (H)

- **Each style brings rungs** like the other blocks:
  - bossa comping in the key;
  - a montuno on the key's ii–V;
  - a tumbao on the key's I–IV–V;
  - a gospel progression in the key.
- **Open at the tier** like everything else (beginner style rungs exist from T0).
- **Not every style suits every instrument.** Each rung is in the courses where it makes sense (montuno on piano and guitar; tumbao on bass).
- **Drums have no keys.** On drums the style block is the grooves by tempo, under the same weighting.

## 6. Migrating the old settings (no users yet; the owner only)

| Old | New |
|---|---|
| `jazzFocus` includes the course | main: jazz |
| `emphasis: 'classical'` | main: classical, also: jazz |
| `emphasis: 'both'` | main: jazz, also: classical |
| `guitarAddOns` | also: up to 2 of them (the rest stay open, unweighted) |
| `bassTrack: 'prog'` | main: prog, also: jazz |
| The jazz pack open by background / climbing | the starting level in jazz (§2) |

The old fields are kept read-only for one version, then removed.

## 7. Order of work (inside the styles stage, after BUILD-PLAN-2026-11)

1. The model, the migration, and one function `styleWeight(course, style)` that every place reads. Remove the locks (the jazz pack as a lock).
2. The choice at the instrument (chips) and in settings; the teacher's suggestion.
3. The weights in the daily workout, the path (interleaving) and the default in each place.
4. The style block (H) in the matrix, filled as the styles are built (Brazilian and Afro-Cuban first).
5. The "My styles" strip on the skill map; the check in the level test; the recognition game.

## 8. Owner's answers (2026-11-22)

1. **No locks** ("I don't believe in locking"). The jazz pack is removed as a lock in every course. What used to open it (background, climbing) only sets the starting level in jazz harmony. This supersedes SPEC-JAZZ-FOLD §2–3 on gating.
2. **A main style and up to 2 more.**
3. **"Jazz first" without a percentage floor** (owner's view; I agree).
   - **Why:** the neighbour styles are jazz-adjacent, so their content already rests on jazz harmony. A bossa standard is ii–V–I, a montuno sits on ii–V, soul-jazz rests on the blues. A separate floor would only duplicate what is already there.
   - **The jazz core is the backbone of the shared curriculum for everyone:** ii–V–I, guide tones, voicings, ear for jazz harmony. These are the core units of the path, and they are not weighted by focus.
   - **The focus weights (§4) apply only to style-specific content:** comping patterns, grooves, tunes, the band, style licks.
   - So there is no 25% floor in improvisation. A player with a classical or pop main style still meets the jazz core through the path.


## 9. Exposure to styles the player didn't choose (owner, 2026-11-22)

**The principle (owner):** exposure to every one of the jazz-adjacent styles serves the player. The focus tailors the path; it is not a wall. So exposure is a **lasting service** throughout use, not a one-off sales offer:
- **Every style a player didn't choose is tasted at least once a quarter.** The rotation in §9.2 sets the order, not whether it happens.
- **The 10% exposure in the daily workout never drops to zero,** even for a player who turned down everything (a style turned down only comes up less).
- **The core units of the path include a moment from a neighbour style.** For example, the ii–V–I unit has a version over bossa and a version over a montuno, so the jazz core itself shows the styles.
- **Turning a style down ("don't offer") stops only the offer to add it,** not the occasional taste in the workout.

**The problem:** a player who chose a focus a year ago may forget there are other styles. From each style they would get tools: a straight-ahead jazz player gets voicings and inner-voice movement from gospel, and groove and language from Latin.

### 9.1 "A style taster": a purposeful taste, not random

- **About once every two weeks,** one short taste (about 5 minutes) of a style outside the focus, as a card in Today or at the end of a session. Never inside an exercise.
- **The taste has three parts:**
  1. one groove or comping pattern;
  2. one lick in the style;
  3. 8 bars over the band in the style.
- **Above the taste, one sentence on what this player gains,** relative to their main style (table §9.3). For example: "From gospel: the move from IV to I and the inner voices — straight into your ballads."
- **At the end, one question:** "Add gospel to your styles?" with three answers:
  - **add** (as an "also" style; if there are already 3, choose one to swap out);
  - **not now;**
  - **don't offer this style** for 6 months.

### 9.2 Which style, when

- **Rotation** over the styles not chosen, in order of:
  1. relevance to the main style (§9.3);
  2. **the player's weak area.** Weak timing → a groove style (Afro-Cuban, funk). Weak voicings → gospel. Weak melody → bossa;
  3. the longest since a taste.
- **No more than one question every two weeks.** A style the player turned down doesn't return for 6 months.
- **The weekly coach (AI)** may suggest a style taster with a reason taken from the data ("your syncopation is weak: try a montuno").
- **The 10% "exposure" in the daily workout (§4)** comes mostly from the styles that were tasted and not turned down.

### 9.3 What each style gives (a sentence for the card; each claim is common teaching practice, checked during the styles research)

| Main style | Recommended neighbour | What it gives |
|---|---|---|
| Jazz | gospel / soul | plagal (IV–I) motion, moving inner voices, the blues feel, call and response |
| Jazz | Afro-Cuban | clave and syncopation, the montuno as rhythmic comping, Latin-jazz language |
| Jazz | Brazilian | bossa harmony and comping, the samba feel, long lines over moving harmony |
| Jazz | New Orleans | stride and the roots of jazz piano, the 2-feel, second-line groove |
| Jazz | classical | voice leading, touch and dynamics, reading |
| Brazilian / Afro-Cuban | jazz | ii–V–I, guide tones, improvisation over changes |
| Soul / funk | jazz, Afro-Cuban | richer harmony; syncopation and groove |
| Classical | jazz, Brazilian | improvisation, comping from chord symbols, rhythmic freedom |
| Pop / rock | soul, jazz, Brazilian | a richer groove, 7th chords and voicings, a first step into improvisation |

### 9.4 A periodic look at the preferences

- **Every 6 months,** a short card: "Your styles: jazz, bossa. Do they still suit you?" It shows how much time went to each style in those months, and which styles were tasted and liked. One tap to change, and the rest stays as it is.
- **A player who practises a lot in a style outside the focus** (more than 20% of improvisation or repertoire time over a month) gets "add bossa to your styles?" right away, because that's what they're doing anyway.

### 9.5 Order of work

Inside the styles stage, after the focus model (§7):
- the style taster (card, three parts, a sentence, a question);
- the rotation by relevance and weakness;
- the "every 6 months" check, and the trigger for extensive practice;
- the AI coach's suggestion (after the coach's tilt in phase 8).
