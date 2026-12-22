# SPEC-SHARED-TRACKS v0.1 (2026-12-22): shared multi-track pieces built by players (MIDI and audio)

Doc status: draft — v0.1: one shared piece = an optional chart + tracks (MIDI or audio) that players from any course replay or add to, staged S1 to S3; awaiting owner (2026-12-22)

Owner idea (2026-12-22): a player records a line, a progression, a comp, a groove, a sung phrase or a guitar solo and shares it. Players from the same or other courses play it again (other tempos, keys and variations), or add a track on top of it. A multi-track piece grows the way TikTok musician chains do. It starts from Encore lines. Owner corrections of the same day are binding: **audio is a first-class track type** (guitar, bass, voice above all); **a piece need not start from a chord chart or MIDI**, and the first track sets the timeline; **transposing, and changing tempo, exist only while the piece is all MIDI** (nothing may sound broken or toy-like).

Internal name **jam**. Product name: owner question Q1.

## 0. What exists already (do not rebuild)

The Encore challenge layer (SPEC-PHRASE-STUDIO §11–§12) is built and on by default (`src/cloud/challenges.ts`, flag `tt.flag.challenges`):
- the share payload, gates and limits (`src/engine/encore/community.ts`: `sharePayload`, `ShareGate`/`gateReason` age gates, `SHARE_MAX_BARS` 8, `SHARES_PER_DAY` 10, the attestation, `CLIP_MAX_S` 20 s audio clip);
- the known-melody check (`encore/knownMelody.ts`);
- the boards, ranked by measurement only (`rankBoard`: keys at the target, then the best clean tempo, then accuracy), with `machineLike` and `implausible` anti-cheat;
- reports with automatic holds;
- the server tables (`supabase/migrations/20261204000000_toneturn_phrase_challenges.sql`: `toneturn_shared_phrases`, `_phrase_results`, `_phrase_reports`, `_phrase_featured`, `_phrase_beats`).

Taking a challenge already runs the full Encore ladder: rubato, then the tempo ladder, then 12 keys (`lickFromShare`). **S1 is therefore an extension of this layer, not a new feature.**

## 1. Data model

New pure module `src/engine/jam/` (types and packing). It reuses the following and duplicates nothing:

| Need | Reused from |
|---|---|
| Notes (pitch from the home tonic, onset beat, length) | `LickNote` (`src/engine/licks.ts`), `BeatNote.vel` (`encore/detect.ts`) |
| Packing (1/24-beat ticks) | `packNotes` and `b64url` in `encore/assign.ts` |
| Chart | `LeadSheet.text` grammar (`src/engine/leadsheet.ts`); `parseChart`, `transposeChart`, `chartBacking` (`src/engine/charts.ts`); `ChartStyle` |
| Drums | `DrumVoice` names (`drills/types.ts`), the same names as the `Groove` lanes (`grooves.ts`) |
| Recordings | `RecTake` (`src/storage/recordings.ts`: `bpm`, `meter`, `t0`, `audioId`, `source`, `backing`) |
| Latency | the per-route offset (`engine/latencyRoute.ts`; `capture.ts` `latencyMs`) |
| Free-time grid and key | `detectGrid`, `detectMeter`, `detectSwing`, `detectKeyChords` (`encore/detect.ts`) |
| Audio to notes (one note at a time) | `encore/audio.ts` |
| Visibility, input, gates, anti-cheat | `Visibility`, `InputSource`, `ShareGate`, `machineLike`, `implausible`, `isShareCode` (`community.ts`) |
| Instruments | registry ids (`inLickInstrument`) plus `'drums'` |

```ts
interface Jam {                    // server: toneturn_jams
  code: string;                    // 8 chars, the same code space as phrase shares (isShareCode)
  title: string; visibility: Visibility; classId: string | null; status: 'live' | 'held' | 'closed' | 'removed';
  timeline: Timeline;              // set by the first track (§3)
  chart: JamChart | null;          // optional; may be added later, by the starter only
  hasAudio: boolean;               // derived: any live audio track → no transpose, no tempo change (§4)
}
interface Timeline {
  grid: { bpm: number; meter: 3 | 4 | 5 | 6; pickup: number; swing: number } | null;   // null = free time
  homeKey: number | null; minor: boolean;   // null = key unknown → never transposed
  lengthMs: number;                          // the first track's length
}
interface JamChart { text: string; style: ChartStyle }      // LeadSheet.text grammar, in the home key
interface JamTrack {               // server: toneturn_jam_tracks
  id: string; jam: string; by: string;
  parent: string | null;           // the track it was played against (null = the start)
  relation: 'start' | 'add' | 'cover';   // add = a new layer; cover = my take of the parent's part
  inst: LickInstrument | 'drums'; role: 'line' | 'melody' | 'comp' | 'bass' | 'groove' | 'vocal';
  events: string | null;           // 'track1:' packed: pitched [semi, tick, dur, vel]; drums [voice, tick, vel]; in ticks
                                   //   on a grid, in ms on a free timeline
  audio: { path: string; ms: number; bytes: number; offsetMs: number; gainDb: number } | null;
  derived: boolean;                // the events were detected from the audio (confidence ≥ the encore/audio.ts floor)
  source: InputSource; takeId: string; digest: string; status: 'live' | 'held' | 'removed';
}
```

A track has events, or audio, or both. An audio track can carry detected events. Those events are used only for the chord check and the known-melody check; they are never played instead of the audio. A track's `takeId` must be a `RecTake` recorded in the app. Imported files are not accepted (§6).

**One layer.** In S2, `toneturn_shared_phrases` becomes a jam with one MIDI track, and a phrase board becomes a board on that track: the results table is keyed by track id. The migration moves the rows and drops the old table. The report states grep proof that no reader of `toneturn_shared_phrases` remains. `Lick.shared.code` keeps pointing at the same code.

## 2. Lock the format now (so current engine work stays compatible)

- **F1. Beat time.** Notes are in beats from the start, with `pickup`, as `Lick` stores them, in 1/24-beat ticks (`assign.ts` `TICKS`). Never seconds on a gridded timeline.
- **F2. Pitch relative to the home tonic** (`LickNote` semi) plus `homeKey`.
- **F3. Velocity is kept.** *Seam now:* `encodePhraseRef` drops velocity today. Add optional velocity lanes `rv` and `lv` (a byte a note; absent means the current default). Old refs still decode. About 20 lines plus a round-trip test.
- **F4. Every take recorded to a click** stores `bpm`, `meter`, `t0` after route-latency compensation. *Seam now:* add `latMs?` and `route?` to `RecTake`, so alignment is never recomputed from today's calibration.
- **F5. An audio take records where its sample 0 sits on the take timeline** (`audioStartMs`). *Seam now:* verify, and add it if absent.
- **F6. Drums as `DrumVoice` names**, never kit note numbers (kits map them differently).
- **F7. Instruments as registry ids**; a chart only in the `LeadSheet.text` grammar.

F3 to F5 are small and local, and the fixer can do them now. Everything else waits for the owner.

## 3. Timeline: the first track sets it

- **Recorded to a click** (the default when a click or band is on): a grid of `bpm`, `meter`, `pickup` and `swing` from the take. The key comes from `detectKeyChords` on its notes, which the starter confirms or sets.
- **Free-time start** (a sung phrase, a rubato solo): `detectGrid`, `detectMeter` and `detectSwing` propose a tempo. The starter can:
  - accept it;
  - tap it (two bars);
  - keep the piece **free time** (`grid = null`).

  A key is proposed the same way, or left unknown.
- **Changing the grid or key** is allowed only while the piece has one track; it is fixed once a second track exists.
- **A chart is optional.** The starter can type one, paste a lead sheet, or accept a suggestion from `detectKeyChords` (shown as a suggestion, never added on its own). A free-time piece has no chart.

## 4. Replay, transposing and tempo (owner hard rule)

- **The whole piece is all MIDI** (`hasAudio = false`, a grid and a key are known): the listener and the player choose any of the 12 keys and any tempo inside the ladder. Every track renders through `NoteEvent` on the app's instruments. Drums change tempo only. A transposed track stays in its instrument's range (`phrasePitches` with the range, and `keysInRange` for voice).
- **Any live audio track** (from the start, or added later): **the key and tempo controls are not shown.** The piece plays only in its home key and at its recorded tempo. No pitch-shifting and no time-stretching are ever used. The same holds for a free-time piece and for an unknown key.
- **When the first audio track lands on an all-MIDI piece:** the **MIDI version stays**. It holds every gridded MIDI track of the piece, including MIDI tracks added later, and it can still be practised and replayed in 12 keys and at any tempo. Encore progress and boards stay on it, unchanged. The audio version is a layer on top, in the original key and tempo. The piece page shows two tabs, "MIDI version" and "With audio". Nobody loses keys they have passed.
- **Practise this line** (any MIDI track) turns that track into an Encore phrase. It runs the normal ladder in 12 keys and takes the line's own board. This is the "challenge" side, with variations at other tempos and in other keys. For an audio track, practising happens in the original key, by ear, with a play-along loop; there is no 12-key ladder (Q7).

## 5. Flows

**S1: share a line, others play it.** This is the built Encore challenge flow, plus four changes:
- **a. Start from audio.** A voice, guitar or bass player shares a take recorded in the app as a line. `encore/audio.ts` detects notes, which feed the known-melody check and the chord check only. The audio is the line: it gets its own board only when the mic pipeline can grade it (§7), and is otherwise play-along only.
- **b. My instrument.** The person taking the line picks their own course's instrument (the share's instrument is a default, not a lock); ranges come from `phrasePitches`.
- **c. My version.** From the challenge page, "Record my version" records a take of the line (another tempo or key for MIDI, phrasing, an ornament). It posts as a `cover` reply under the line, visible to the share's audience.
- **d. Free-time lines** have no tempo board; only "played it through" is shown.

**S2: multi-track for friends and the class.**
- **Open a piece.** The stack plays with per-track mute and solo. The empty roles are filled by the app band (`chartBacking`) when a chart exists, so one track already sounds full.
- **"Add a track":**
  1. Choose the instrument and role (any course).
  2. Choose which tracks to hear.
  3. Hear a count-in (from the grid, or the first 2 s of the starter's audio on a free timeline).
  4. Record. **Headphones are required for audio** (otherwise the stack bleeds into the mic). The app checks for bleed by correlating the stack with the mic and warns if it hears it. MIDI may use speakers.
  5. Review: nudge the alignment (±1 tick for events, ±5 ms for audio).
  6. Run the chord check, the known-melody check and the attestation.
  7. Post.
- **Cover** works the same way, with `relation = 'cover'`. On playback a cover can stand in for its parent's part.
- **Limits** are in Q3. Posting is a new irreversible action, so a confirmation sheet comes first.

**S3: public pieces and public audio** (once there are users), in the same model, behind the moderation plan (§6).

**Chord check** (information only; it grades nothing). It shows the share of a track's on-beat notes that are chord tones or tensions of the chart's chords (`LICK_Q` classification, the improv `classifyNotes` path). With no chart, it checks against the key from `detectKeyChords`. It shows one line ("82 % of beat notes fit the chords"), and on audio only when notes were detected. Below 50 % (**guess**), the review asks "Wrong key?" before posting.

## 6. Privacy, safety, legal

**Audience and age** (the existing gates, unchanged):
- A track inherits its piece's visibility, and a track can never be wider than its piece.
- Under 13: no audio at all, friends and class only, no public pieces, no external share sheet.
- Audio from 13 for friends and class; public audio from 16 (`gateReason` `audio-13` and `audio-16`).
- Voice audio has a one-time consent line: "Your voice will be heard by …".

**Report and block:**
- One report sheet (SPEC-SOCIAL §10.1) on every track and piece. New reasons: "not their own" (exists), "inappropriate audio" (speech or noise in a track).
- Automatic holds: 2 distinct reporters hold an audio track; the existing counts apply to boards.
- Block: the blocked player's tracks are hidden from me and mine from them, neither can add to the other's pieces, and the mix plays without the hidden tracks.
- A class piece can be moderated by its teacher.

**Delete:**
- A player can always delete their own track: the audio is erased from storage and the events are dropped.
- Tracks recorded against it stay, with a quiet line "the track this was played over was removed". They hold their own data, so nothing else breaks.
- If the start track is deleted, the piece stays as long as other tracks exist. The timeline and chart are piece data and are kept, and the piece's owner passes to the next-oldest track's author.
- The starter can **remove another player's track from their piece**: it is hidden from the piece but stays in that player's own library (Q4). The starter can close the piece to new tracks.
- Deleting an account cascades every own track and audio file.

**Legal:**
- Only the player's own playing, recorded in the app (never imported files; existing §11.6).
- **Covers are allowed (owner 2026-12-22, replaces the public-domain-only rule for USER uploads):** a player may share their own performance of an existing song, sung or played, as on other platforms. The app itself never uploads, bundles or promotes such content (starter pieces and featured picks stay original or public domain). Conditions before any user upload is visible to others: a registered DMCA agent, a notice-and-takedown route, a repeat-infringer rule and matching terms (US 17 USC 512). Platforms like TikTok and YouTube also hold publisher licences, which we do not; a lawyer checks this before S3 (public). The known-melody check no longer blocks a friends or class share; it still keeps a share out of the featured line. Today's built Encore check is unchanged until S1 ships with takedown in place.
- Chord progressions alone may be shared freely. No legal claim beyond common practice: the owner confirms (Q8).
- A melody known to the app goes to friends and class only, as an events quote of at most 8 bars, **never as audio** (a recorded performance of a protected song is a cover that needs a licence).
- Sung words follow the same rule as melodies: the player's own choice and responsibility, under the terms and takedown above (owner 2026-12-22).
- Posting grants other players the right to play, practise and add to the track inside the app. The terms need one new paragraph, reviewed by the owner before S2.

## 7. Sync, latency, grading; storage

**Alignment by beat, not real time.**
- On a grid, events are stored in ticks and audio carries `offsetMs` mapping its sample 0 to beat 0. Playback schedules by beat.
- On a free timeline, everything is in ms from the start track's sample 0.
- On recording, the route's offset (`latencyRoute.ts`, input × output) is subtracted.
- Bluetooth output (the owner's setup) needs a measured route first: a short calibration is offered. Without one, audio recording is allowed but marked "not aligned", and the nudge is shown first.
- The output wake-up in `takeStart.ts` also applies here.

**Grading** (only where the pipeline really measures; otherwise it shows "not measured", never a guess):

| Track | Graded? |
|---|---|
| MIDI events | the drill grader (`phraseDrill`) |
| Voice | the mic pipeline under SPEC-SUNG-TIME |
| One-note-at-a-time guitar or bass by mic | the `encore/audio.ts` notes |
| Strummed or chordal audio | not measured |
| Drums by mic | not measured (drums on an e-kit over MIDI are graded) |

Boards show only measured takes, with a MIDI or mic badge.

**Mix.** Loudness is measured at upload (`gainDb`) so tracks sit level. Per-track volume is a local listener setting.

**Storage and cost (estimates, to check against the live Supabase plan):**

| What | Size |
|---|---|
| MIDI track | about 5–6 B a note; 8 bars ≈ 1–2 KB |
| Audio track (AAC-LC mono, about 64 kbps, as the existing `.m4a` clips; records natively on iOS) | ≈ 8 KB/s: 30 s ≈ 240 KB; the 60 s cap ≈ 480 KB |
| Piece of 8 tracks, half audio | ≈ 1–2 MB |

- Storage: about US$0.02 per GB a month, so 1,000 such pieces ≈ 1.5 GB ≈ US$0.03 a month.
- Egress dominates: about US$0.09 per GB past the quota, so 20,000 full plays ≈ 30 GB ≈ US$3.
- Pieces are cached on the device after the first play.
- Per-player audio upload cap: 20 MB a week (**guess**).

## 8. The empty network

A chain needs a first link, so:
- **Friends and class first.** A teacher posts a piece as a class assignment (the existing assignment flow); the class adds tracks.
- **The app band fills the missing roles**, so a single track never sounds empty.
- **Starter pieces:** about 12, recorded by the owner on real instruments over public-domain heads and study forms (no Claude-composed music). One featured piece a week (the existing `toneturn_phrase_featured`).
- **Invite links** open for non-users (existing §11.7).
- **What the screen shows when empty:** never a blank feed. Show the starters, then "Start a piece". The page is finite and ends.

## 9. Measurement and stages

- **Nothing social moves a level.** Practising a shared line is ordinary Encore practice: its XP, its daily cap and its rank, as built.
- Posting, reactions, the track count and board place give no XP and no level.
- Boards rank only keys, tempo and accuracy (`rankBoard`).
- An added track that was measured counts as an ordinary free take of its kind (Q10).

**Stages:**

| Stage | Contents | Gate |
|---|---|---|
| S1 | §5 S1 a–d on the built layer; seams F3–F5 | the owner approves this spec |
| S2 | tables and the merge (§1); multi-track; MIDI and audio for friends and class (13+) | Q2; the terms paragraph |
| S3 | public pieces and public audio (16+) | real users, a moderation queue with a reviewer, the S2 report numbers |

**Why audio rolls out as it does:** S2 has audio for friends and class only, because of storage cost, moderating speech, minors, and voice consent. This is not a lower priority: audio is in the model and in S1 from the start.

## 10. Spec-check (`.claude/skills/spec-check`)

1–6 (measurement): n/a. Nothing here moves a level, a tempo ladder or a badge. Shared lines use the existing Encore ladder and pass rule unchanged (§9).

7. **Courses:** piano and guitar (MIDI or audio); bass (audio, plus MIDI where a controller exists); voice (audio); drums (e-kit MIDI; mic drums play but are not graded); Ear: n/a, nothing is played into it.

8. **Modules:** Encore (the source and the practice path), My recordings (the takes), the class (assignments). The key session, workouts, level test, rounds, piece coach and games are untouched. A shared line enters the workout only as an Encore phrase, through the existing offer gate.

9. **Inputs:** MIDI is graded. Mic is graded where §7 says so, and otherwise shows "not measured". A screen-keys input is allowed for listening and practice, with no board row (existing).

10. **Day 1:** the starters and "Start a piece"; no empty feed and no zeros.

11. **Returner:** pieces are cached, new tracks since the last visit are marked, and nothing expires.

12. **Strong player:** any tempo and keys on MIDI pieces; the boards show the top.

13. **Teacher:** class pieces, removing tracks from a class piece, and a submission view through the existing assignment strip.

14. **Offline or reload:** a recorded track is kept locally (`RecTake`) and posts when online. Back returns to the review.

15. **Gaming:**
    - sequencer uploads: an in-app `takeId` is required, plus `machineLike`;
    - result spam: `implausible` and the rate limits;
    - track spam: 10 posts a day and the weekly audio cap.

16. **Held back wrongly:** a mic player is never ranked against a guess ("not measured"). An uncalibrated Bluetooth route can still record, with a nudge.

17. **Constants:** the guesses (chord-check 50 %, caps in Q3, the 20 MB a week, the bleed threshold) are calibrated on the S2 friends-and-class data. The cost figures are estimates.

18–19a. **Display:** a mockup comes first, then Hebrew and English screenshots at 390 px and 1280 px with long titles and 8 tracks. The track list must not need scrolling inside a take (the take screen shows only the chosen tracks).

20. **No two layers:** `toneturn_shared_phrases` merges into the jam tables in S2 (§1), with grep proof.

21. **Amendments:**
    - SPEC-SOCIAL §10.4 "raw-audio sharing" in *Not doing* becomes: "in-app recorded tracks are allowed to friends and class (13+) and public (16+, S3)".
    - SPEC-PHRASE-STUDIO §11.6 and §11.8: the 20 s clip becomes a track (Q3); the server model moves into the jam tables.
    - SPEC-SOCIAL §10.1: the new report reason.

22. **Owner principles checked:** no Claude-composed music (§8), US public-domain law (§6), never lose progress (§4 MIDI version, §10.14), "not measured" over a guess, the finite page (no infinite feed), and the quality rule (§4).

## 11. Adversarial pass (own; fixed in the text above)

- **A grid declared after others recorded would shift every track.** Fixed: it is frozen after the second track (§3).
- **Audio added to a MIDI piece wipes out 12-key progress.** Fixed: the MIDI version is kept (§4).
- **A MIDI track recorded over free-time audio cannot join the MIDI version.** By rule: the MIDI version holds only gridded MIDI tracks (§4).
- **Bleed doubles the stack in an audio track.** Fixed: headphones are required, plus a bleed check (§5).
- **A starter deletes the start track and orphans the piece.** Fixed: the timeline is piece data and ownership passes on (§6).
- **A track wider than its piece leaks a class piece.** Fixed: a track inherits the piece's visibility (§6).
- **A copyrighted song as audio for friends** would need a licence. Fixed: never audio (§6).
- **A child's voice.** Fixed: no audio under 13 (§6).
- **Detected notes from audio used to "transpose" audio by synth** would break the owner's rule in spirit. Fixed: detected notes are for checks only (§1).
- **Open:** speech in public audio cannot be screened automatically. S3 waits for a human review queue (§9).

## 12. Owner questions (decided 2026-12-22: all defaults accepted, except Q5 and the melody rule, see §6)

- **Q1. Product name.** Default: "Jam / ג'אם".
- **Q2. Audio rollout.** Default: audio in S1 for one's own line (friends and class, 13+), multi-track audio in S2 for friends and class, public audio only in S3 (16+).
- **Q3. Limits.** Default: up to 8 tracks a piece, an audio track up to 60 s and 500 KB, a piece up to 16 bars (Encore lines stay at 8).
- **Q4. Can the starter remove someone else's track from their piece?** Default: yes. It is hidden from the piece and stays in that player's library.
- **Q5. Sung words and covers.** Decided by the owner 2026-12-22: allowed, the sharer's responsibility (see §6).
- **Q6. Tempo change on a piece with audio.** Default: **no**, the same as key, per the quality rule.
- **Q7. 12-key practice of an audio line from its detected notes**, played back by the app's instrument for practice only (not the piece). Default: **no**. Practise it by ear in its own key.
- **Q8. Progressions shared freely, and the one terms paragraph** (others may play and add to your track inside the app). Default: yes, the owner reviews the text before S2.
- **Q9. Starter pieces.** Default: the owner records about 12 over public-domain heads and study forms before S2 opens.
- **Q10. XP for an added track.** Default: as an ordinary measured free take; no posting bonus. The existing sharer bonus (+5 when someone masters your line, at most 50 a week) stays.
