# Research: practise a clip shared from TikTok / Instagram / YouTube (US law)

Date 2026-12-13. Labels: **[F]** fact from a source (URL), **[K]** US law from my own knowledge (cite-check), **[I]** inference. Time-boxed; several sites blocked fetching (Chordify, Moises, Instagram terms).

## 1. Which app, and how it works
- **[F]** "Strum - Play Guitar" (W185 Holdings LLC, (c) 2025): YouTube link or the user's own MP3/WAV/M4A, an "in-house algorithm" for chords, practice loop and speed. The listing does not mention TikTok, Instagram, share targets or solos, and does not say where analysis runs. Privacy label: audio data and photos/videos collected, "not linked to you". https://apps.apple.com/us/app/6749384181
- **[F]** The app that does take TikTok/Instagram/YouTube shares is a different one, "Riff - Play Along with Chords": chords and BPM by AI, no solos. https://apps.apple.com/app/id6763969917 (via search snippet; page itself would not load). Songscription pulls audio from TikTok/Instagram links "without making you download anything" and writes tab; it says nothing on storage or copyright. https://www.songscription.ai/blog/get-guitar-tabs-for-a-song-not-on-ultimate-guitar
- **[F]** Songsterr's AI tab: YouTube videos only; 20 s free. https://heise.de/-10356152
- **Not found:** whether Strum or Riff processes on device or on a server, whether they keep the clip, or whether other users see it. **[I]** Audio at this quality is most likely sent to a server.

## 2. Strum on copyright
- **[F]** Terms (https://strum-app.github.io/strum/terms): the company claims its content is protected; users warrant submissions are licensed and indemnify; contributions "may be visible to other users"; hosted in the US; **no DMCA section or agent**; nothing on audio retention; may analyse in-app conversations to refine its AI.
- **[F]** No licence or label/publisher deal stated; no press, takedown or lawsuit found. **[I]** Silence is not a licence. A "Top Charts" library of trending songs suggests chord data it produces itself (chords are not protected, see below).

## 3. Platform terms
- **[F]** TikTok ToS s.5/7A bar automated collection, downloading, and incorporating the Services into another product. https://www.tiktok.com/legal/page/row/terms-of-service/en. Its developer pages describe only the outbound direction (post to TikTok); I found no API that hands a third party the media behind a shared link. https://developers.tiktok.com/doc/content-sharing-guidelines
- **[F]** YouTube ToS bar downloading and "automated means (robots, scrapers)" without permission. https://www.youtube.com/t/terms. The API Developer Policies bar storing/caching audiovisual content (III.E.1) and separating or isolating the audio or video (III.I.7). https://developers.google.com/youtube/terms/developer-policies
- **[F]** Instagram: terms page did not load; not verified. **[I]** Likely the same as TikTok (no media API for third parties). Meta's oEmbed returns only an embed, not the file.
- **[K]** Platform terms are contract, not copyright. A breach risks account/IP blocks and a contract claim against the app, and the user is the one who shared. Separately, **[F]** whether stream-ripping past YouTube's "rolling cipher" breaches 17 USC 1201 is undecided: Yout v. RIAA is on appeal (2d Cir. 22-2760). https://www.courthousenews.com/wp-content/uploads/2024/02/youts-RIAA-22-2760-appellee-brief.pdf, https://torrentfreak.com/yout-and-riaa-clash-in-court-over-youtubes-alleged-copyright-barriers/

## 4. US law
- **Safe harbour, s.512(c) [K].** Covers storage "at the direction of a user": needs a registered agent, a repeat-infringer policy, takedown on notice, no red-flag knowledge. It protects a host of user uploads. It does not cover the app's own fetching and copying of the media, nor features it builds on it. **[I]** Cleanest if the app never stores or shows anything.
- **Private vs published [K].** Copying and transcribing for one person is still a reproduction/derivative, but with no distribution, display or performance to others the exposure falls to fair use, and a rights holder has no one to sue but the app (secondary liability). Publishing or sharing a transcript adds distribution and display, and the market-substitution factor. Sony v. Universal (1984) protects private time-shifting by users; *Cartoon Network v. CSC* (2d Cir. 2008) treated a per-user copy as the user's act, but cloud services with a central copy fared worse (*Capitol v. ReDigi*, *UMG v. MP3.com*).
- **Fair use [K].** Personal study is favourable on factors 1 and 4 when output is a chord/note sheet, not a substitute for a sheet-music sale. Weak for a full-solo tab (derivative of the composition and possibly the soloist's work). Subscription revenue pushes the other way (*Warhol*, 2023). A defence, not a licence.
- **Comparables.** **[F]** Songsterr states it is licensed by publishers and has a DMCA process (https://www.songsterr.com/a/wa/terms). Chordify/Moises/Yousician: terms blocked or not found; no verified facts. **[F]** Chords.fm says output is for personal study and has a DMCA clause (https://tabthis.vercel.app/terms).

## 5. Safe design (same style as "My song")
1. The user brings the clip; the app holds a link only, never the media. Share target accepts the URL, opens the original page for the user to play (link back, official embed).
2. Analysis only of audio the user plays or supplies: on-device (mic, own file, tab capture on desktop). No server fetch from TikTok/Instagram/YouTube (avoids ToS, YouTube API III.E.1/I.7 and s.1201).
3. Output stays on the user's device or private account locker, owner-only RLS, nothing shared between users, no feed, no public transcripts.
4. Show chords and a rhythm/section plan; for single-note solos give only short practice loops, not a published full tab.
5. Terms: uploader confirms rights; DMCA agent registered; takedown and repeat-infringer flow; delete wipes everything (matches SPEC-MYSONG-IMPORT).
6. Never cache or relay platform media through our servers.

## Recommendation
Build the share target as a **link-in plus on-device analysis**: take the shared URL, open the original, listen through the mic or a user file, transcribe locally, keep results private. Do not fetch media server-side from any of the three platforms. Offer chords first; solos only as private, short, on-device loops. Add the terms, DMCA agent and takedown flow before any public launch.

*Not legal advice. A music/copyright lawyer should confirm, especially s.1201, per-user derivative copies, and any use outside the US.*
