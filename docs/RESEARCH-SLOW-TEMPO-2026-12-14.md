# Very slow tempo as a challenge: research note (2026-12-14)

Input for SPEC-VARIATION-LOAD, the section on the two-sided tempo challenge. The owner asked for it on 2026-12-14.

## Evidence

**Timing**
- **Synchronisation limit.** Above about 1.8 s between beats, prediction degrades. Responses lag, some taps become reactions, and the asynchronies split into two peaks. Fraisse gives the usable range as 200–1800 ms. Source: Repp 2005, *Psychonomic Bulletin & Review* 12(6):969–992, §2. Verified.
- **Variability grows with the interval.** Timing variability rises roughly in proportion to the interval (Weber) from 250 to 2000 ms, and disproportionately beyond 2 s. Sources: Madison 2001 and Getty 1975, via Repp 2005. Verified as Repp's summary.
- **Subdivision.** Subdivision reduces variability unless the subdivided interval falls under 200–250 ms. "The beats of slow music are usually subdivided." Source: Repp 2005, citing Repp 2003b. Verified.
- **Lower rate limit.** About 0.56 Hz, i.e. 1.8 s, in any modality. Source: Repp 2006, *Advances in Cognitive Psychology* 2:163–181. Secondary.
- **Reaction taps.** At intervals of 1.8 s and above, a second asynchrony peak appears 100–200 ms after the click: the player is reacting, not predicting. Source: Bååth 2016, *Behavior Research Methods*. Secondary.
- **Felt beat.** A beat is felt from 200–250 ms up to about 1.5 s (240–40 bpm); the preferred range is 500–700 ms. Source: London, *Hearing in Time*, OUP. Verified (abstract).

**Pedagogy**
- **Sparse clicks.** At ♩48, use the click as beats 2 and 4, or as one per bar. "The longer the time between clicks, the more challenging." Source: Jane Miller, *Premier Guitar*, 2009. Verified.
- **Where the click goes.** Berklee faculty split on placement: Covell 2&4; Schmeling 1&3, then 1 only; Burton 1&3; Morris subdivides mentally. Source: Berklee Today, 2005. Verified.
- **Drummers.** Drum writers say an even feel is often harder slow, and recommend grooves at 40 bpm and Benny Greb's Gap Click. Sources: MusicRadar, Soundbrenner. These are the authors' opinions.
- **Classical.** Chang (§II.17) treats slow play as a learning aid, and a slow clean run as proof the piece is learned. Verified.
- **Not found:** Gruber and Mayer quotes; any exam that tests slow-tempo control. Trinity Rock & Pop Drums G3 has a "slow shuffle feel" (snippet only).

## Judgement (not from sources), for the spec

**What to measure on MIDI**
- Onset error in ms and as a fraction of the beat interval. The window scales with the interval.
- Reaction detection: onsets clustering 100–200 ms after the click. Name it in feedback.
- Subdivision evenness.
- Sustain or legato gaps.
- Drift across click-free bars.

**Slow floor by level**

| Level | Slow floor | Beat interval | Subdivision |
|---|---|---|---|
| 0–2 | none | — | slow is a learning aid only |
| 3 | ♩60 | 1.0 s | — |
| 4–5 | ♩50 | 1.2 s | — |
| 6 | ♩40 | 1.5 s | 8ths shown |
| 7–8 | ♩40, ballads ♩36–40 | ≤ 1.7 s | required |

**Sparse clicks with slow tempo**
- Add one hard thing at a time: steady ♩40 with every beat clicked; then 2&4 at ♩60, then ♩50, then ♩40.
- Never a click on 1 only at ♩40.
- These are challenge settings, not pass rules; the pass rules stay frozen.
