# Research: jazz standards, melodies and rights (US law)

Date 2026-12-13. Builds on docs/research/STANDARDS_LEGAL.md and the memory notes us-copyright-law and my-songs-legal. Label key: **[F]** = fact found in a source, **[K]** = settled US law from my own knowledge (case names, to be cite-checked), **[I]** = inference.

## 1. What the companies say publicly

- **Open Studio.** **[F]** Its Terms (openstudiojazz.com/terms) say content is streaming-only, personal and non-commercial, no public performance, and that it has a DMCA agent and a repeat-infringer policy. They say nothing about publishers, "used by permission" or composition licences. Its help centre has no article on copyright. Classroom use is sold per-student. **I found no public licence statement and no takedown or lawsuit.** **[I]** Silence is not evidence of a licence or of freedom to use the works. A company can pay quietly, rely on teaching-video framing, or be tolerated. Nobody outside can tell which.
- **Learn Jazz Standards.** **[F]** Public pages show chord charts, backing tracks, playlists and videos, and no licence notes. **[I]** Chord-chart plus original-recording playlists is the low-risk pattern.
- **Jazz Lessons / jazzlessonvideos, PianoGroove.** I could not retrieve licence text for either. Treat as unknown.
- **iReal Pro.** **[F]** Its App Store listing says it cannot include melodies and lyrics "because of copyright laws" and suggests playing the melody yourself over the chart. So the stated reason is copyright, as a developer policy, not a court finding. User-made charts are shared by users.
- **Hal Leonard / Real Book.** **[F]** The Real Book is sold as a licensed Hal Leonard product, and Sheet Music Direct is Hal Leonard's storefront (App Store listing). Hal Leonard runs a permissions portal (sl.halleonard.com) and a retailer programme for licensed digital sheet music. **[K]** The original 1970s Real Book was unlicensed (Berklee students); the licensed edition came later. That history shows enforcement is slow, not that copying is allowed.
- **Takedowns and lawsuits.** **[F]** I found none against jazz education sites. Publishers' recent suits (for example against Anthropic, 2026) show active enforcement of Hal Leonard and Alfred titles. Hal Leonard also has a contract dispute with Wise Music (London) over a sheet-music licence, which shows how licences are structured but is not a copyright case.
- **Answer to the owner.** **[I]** Jazz is not legally more open than pop. Standards by Gershwin, Porter, Kern, Monk, Parker, Coltrane and the rest have the same protection as pop. What differs is enforcement and culture: small teaching sites are low-priority targets, and teachers use "chart plus recording" patterns that are legally lighter.

## 2. US law by use

| Use | Right engaged | Position |
|---|---|---|
| (a) Melody as notation in an app | Reproduction and display of the musical work. **Print licence** from the publisher; lyrics, if shown, are separate. | Infringing without a licence if the song is in copyright (**[K]** 17 USC 106(1),(5)). Not a compulsory licence. |
| (b) Melody played back as audio/MIDI | Reproduction and public performance. **Mechanical** (17 USC 115 compulsory covers audio-only phonorecords and interactive streams, via the MLC) plus **public performance** (ASCAP/BMI/SESAC, usually the platform's blanket licence). | **[I]** Synthesised playback inside a teaching app is an uncharted fit for a §115 licence; the safer view is that a direct licence is needed. |
| (c) Teacher performs it in a lesson video | **Sync** (negotiated with publisher, no compulsory licence), plus performance on streaming. | Infringing without sync licence, though often unenforced. A teacher playing a short phrase to illustrate is weaker for the rights holder than a full chorus. |
| (d) Chord changes only | None for the progression itself. | **[K]** Basic building blocks such as common progressions are not protected (Compendium (Third) 802.5(A); *Structured Asset Sales v. Sheeran*, 2d Cir. 2024). Caveat: a distinctive selection and arrangement, or one that includes the melody or riff, can be protected. |
| (e) Short licks from recorded solos | Composition (if the lick quotes the melody) and sound recording (if sampled). | Generic bebop vocabulary and scale patterns are not protected. A signature phrase can be. **[K]** De minimis is a defence for trivial copying (*Newton v. Diamond*, 9th Cir. 2004 for compositions; *VMG Salsoul v. Ciccone*, 9th Cir. 2016 for recordings). The Sixth Circuit, in *Bridgeport v. Dimension*, rejects de minimis for sampled recordings, so it is unsafe for audio. |
| (f) Full transcribed solo | A **derivative work** of the underlying composition (publisher's print/derivative rights), and the improvisation may itself be the soloist's copyrightable work, fixed by the recording. | **[K]** Not owned by the transcriber. Needs the soloist's estate and the song's publisher. For pre-1978 records the solo may be unpublished (§303(b)), as in my earlier notes. |

**Fair use (17 USC 107).** **[K]** Education helps but does not decide. A commercial app showing a whole melody fails the usual factors: *Campbell v. Acuff-Rose* (1994) wants transformation, *Warhol v. Goldsmith* (2023) narrows "transformative" where the use has the same purpose as the original, and *Hachette v. Internet Archive* (2d Cir. 2024) rejected a non-profit's educational-style fair use of whole books that substitute for the market. A paid course that substitutes for buying the sheet music loses on factors one and four. Short quoted fragments with commentary fare better (cf. *Fox News v. TVEyes*, 2d Cir. 2018, shows commercial redistribution weighs against). Fair use is a case-by-case defence, not a licence.

## 3. Licensing routes

- **Hal Leonard (permissions portal, and ArrangeMe for your own arrangements).** **[F]** Permissions are priced per request; I found no public rate for an in-app melody licence. Expect negotiated flat fees, typically with minimums, and a catalogue deal is harder than a per-title one. **[I]** Not realistic for a solo owner pre-revenue, except for a few titles.
- **Alfred, Musicnotes, Sheet Music Direct.** These are retailers and publishers selling licensed copies to end users. They do not sub-license reuse inside another app. Hal Leonard's Connect programme resells their licensed scores through retail partners, which could be a lead for an affiliate or embed model (**[I]**).
- **Easy Song Licensing.** **[F]** Its help centre says showing lyrics or notes needs a print licence, negotiated directly with the rights holder. Its published prices cover mechanical covers (about $17-$20 per song plus royalties) and a $299 "custom" tier for YouTube/film/ads. **[I]** It is a clearing broker, not a way to get app-display rights cheaply.
- **Direct publisher deals** (Sony/ATV, Universal, Concord, Hal Leonard Wise-type catalogues). Cost unknown; typical structure is an advance plus a revenue share. They generally want a proven audience first.

## 4. Safer patterns

1. Chord-only charts we write ourselves, no melody, lyric or signature riff (our shipped Tier 2).
2. Public domain only, with US test (published before 1929 now, per the 12-09 decision), transcribed from period sheet music.
3. The user's own lead sheet or score, uploaded to their private account, with terms of use and a DMCA agent (matches our SPEC-MYSONG-IMPORT).
4. Recordings the user owns or streams themselves, analysed on device. We do not host them.
5. Original contrafacts and our own generated exercises. Pattern vocabulary (ii-V-I, bebop scales) is free to teach.
6. Link out to licensed sources rather than embedding them.

## Recommendation

Do not ship copyrighted melodies, solos or lesson videos that play a protected melody. Keep standards as our own chord charts plus the owner's PD melodies, original contrafacts and user-uploaded material. Teach vocabulary as patterns we generate. Approach Hal Leonard for a small pilot only if the product shows demand. Add the DMCA agent and terms before launch.

*This is not legal advice. A music/copyright lawyer should confirm before launch, especially the §115 question for app playback, the transcribed-solo position, and any use outside the US.*
