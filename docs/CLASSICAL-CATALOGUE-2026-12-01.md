# Classical piano catalogue: Levels 0–8 (2026-12-01)

Owner decision (2026-12-01): build a real classical piano library of about 10 pieces per level for Levels 0–8. Start with
the essential teaching canon, mostly popular pieces plus some distinctive ones, with Chopin and similar composers at the
top. This file is the candidate list, ready for one approval step. Nothing has been downloaded and no code has changed.
Read it with docs/RESEARCH-CLASSICAL-PIECES-2026-12-01.md (rights rule, pipeline, flow).

**Marks**
- **[checked]** = seen this session:
  - The ABRSM Piano Syllabus 2025–2026 lists A/B/C, grades 1–8, read on 2026-12-01 from the Just Flutes exam-music
    finder ([G1 example](https://www.justflutes.com/apps/exam-music-finder/abrsm-piano-grade-1-syllabus-2025-2026),
    same URL pattern for grades 2–8, tabs for lists B and C).
  - Mutopia listing pages and FTP folder indexes (licence lines and file sizes).
  - IMSLP page titles, each confirmed through the IMSLP MediaWiki API.
- **[memory]** / **[M]** = from memory. Check before relying on it. This covers:
  - RCM, Trinity and earlier-ABRSM placement;
  - first-publication years;
  - bar counts.

**Level scale.** App Level ≈ ABRSM grade hint: L0 ≈ pre-grade/Initial, L1 ≈ G1 … L8 ≈ G8/diploma entry.
- Placement uses ABRSM 2025–26 where the piece is on it [checked]. Otherwise it uses common syllabus placement [memory].
- Syllabi disagree by ±1 grade for many pieces (Für Elise, Gymnopédie, K.545). Treat the level as a starting hint that
  the coach's own measurement will refine.

**Rights rule** (from the research doc, unchanged):
- first published in 1930 or earlier, so PD in the US as of 1 Jan 2026;
- **and** the composer died in 1955 or earlier (life + 70);
- **and** the note data is PD/CC0, CC BY with credit, or our own entry from a PD edition.
- Not used: no CC BY-SA, no MuseScore community uploads, no KernScores/MuseData.
- Every row below meets the date rule. Rows marked "(verify 1st-print year)" have a first-print year I could not confirm
  this session, but it is very likely before 1930. Check each one before entry.
- Items with a real doubt are **not** in the main tables; they are in §5.

**Sources searched**
- **Mutopia.** Every piano, pianoforte, keyboard and harpsichord listing for ~60 composers was read on 2026-12-01: 757
  entries, of which 419 are PD, 14 CC BY and 195 CC BY-SA.
  - Each Mutopia row gives the licence line as the listing states it.
  - It also gives the .ly (or -lys.zip) and .mid (or -mids.zip) file sizes from the FTP folder index.
  - Mutopia has **no** files for Türk, Gurlitt, Heller, Duvernoy, Köhler, Beyer or most Grieg Lyric Pieces.
- **OpenScore.** Its GitHub organisation has only two repos, **Lieder** and **StringQuartets**: no solo piano [checked].
  OpenScore therefore supplies nothing here, though it stays useful later for voice and accompaniment.
- **No MusicXML.** No PD/CC0 MusicXML source turned up for the piano canon. Mutopia LilyPond (+MIDI) is the best clean
  digital source; everything else is manual entry from a pre-1930 scan.
- **Popular pieces only on BY-SA.** Several of the most popular pieces exist on Mutopia **only as CC BY-SA**, so they are
  set to manual entry:
  - Moonlight I, K.545, Invention 1, Chopin Nocturne Op.9/2;
  - Schumann Op.68 (all), Rachmaninoff C♯ minor Prelude, Debussy Préludes I, most Chopin Preludes, Satie Gnossiennes.

**Bars** are approximate [M], for planning only. The true count comes from the file or scan at entry time.

## 1. Summary

| Level | Pieces | Essential | Distinctive | Clean digital source (Mutopia PD) | Manual entry from PD edition |
|---|---|---|---|---|---|
| 0 | 10 | 10 | 0 | 1 | 9 |
| 1 | 10 | 9 | 1 | 5 | 5 |
| 2 | 13 | 11 | 2 | 9 | 4 |
| 3 | 13 | 12 | 1 | 6 | 7 |
| 4 | 12 | 11 | 1 | 5 | 7 |
| 5 | 14 | 14 | 0 | 8 | 6 |
| 6 | 13 | 11 | 2 | 8 | 5 |
| 7 | 16 | 14 | 2 | 7 | 9 |
| 8 | 23 | 20 | 3 | 14 | 9 |
| **Total** | **124** | **112** | **12** | **63** | **61** |

**Canon evidence**
- 54 of the 124 pieces are on the current ABRSM 2025–26 syllabus [checked].
- The rest are standard teaching repertoire from RCM/Trinity, earlier ABRSM syllabi and the usual anthologies:
  Anna Magdalena Notebook, Album für die Jugend, Burgmüller Op.100, sonatina albums, Bach Inventions/WTC. These are
  marked [memory].

**What the numbers mean**
- **Clean digital source (63).** Every one is a Mutopia file whose listing says **Public Domain**. Import and verify
  bar by bar against a scan, as `classicalPD.ts` already does.
- **No CC BY files used.** CC BY 3.0 files exist and could be added with credit:
  - Kinderszenen Nos.2, 3, 4, 6;
  - Liszt Consolations 1, 3, 4;
  - Mendelssohn Op.19 No.6;
  - Chopin Mazurkas Op.6/1, Op.33/1.
- **Manual entry (61).** Notes are entered from a pre-1930 scan. Each row names the edition and gives the IMSLP work page.
  By the research doc's estimate this is about 1–3 h for a one-page piece and 4–8 h for 3–5 pages, so roughly
  **150–250 h** for the manual rows [M estimate].

**Weak spots**
- **Level 0** is mostly manual: Mutopia has no beginner-method composers.
- **Level 8** has the most clean files.
- A practical build order:
  1. the 63 clean rows (a library at every level, L0 aside);
  2. the L0–L2 manual rows (Türk, Beyer, Gurlitt, Köhler, Schumann Op.68);
  3. the rest.

## 2. Piece catalogue, by level (essentials first)

Technique names follow the app's keys families:
- **scales / arpeggios / cadences**;
- **fingers** (finger independence: five-finger, held notes, trills, repeated notes, thumb-under);
- **control** (portato/staccato L2, melody over Alberti L7, balance L8, pedalling L10, dynamics L13–14);
- **advanced** (octaves L1, polyrhythm L2/6/11, double notes L4, leaps L5, hand crossing L8);
- **accomp** (Alberti L1, stride L3+);
- **k-indep**, **k-pedal**, **k-read**, **k-tex**, **k-rhythm**, **k-sharm** (broken thirds), **k-classic** (current
  excerpts), **k-first**.


### Level 0 (pre-grade / Initial) — 10 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Rights | Why canonical | Trains (app family) | Bars | Candidate source |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Essential | Beethoven (theme) (1827) | Ode to Joy theme (from Symphony No.9, Op.125), simple setting | 1826 [M] | safe | [memory] universal first tune; already in app (k-classic) | five-finger, C/G position, steady pulse (k-first, fingers L1) | 16 [M] | Mutopia: [ode.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/ode/ode.ly) (2.8K) + [ode.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/ode/ode.mid) (2.1K); licence on page: **Public Domain** |
| 2 | Essential | Türk (1813) | 120 Handstücke: 2–3 of the easiest nos. (pick from scan) | 1792 [M] | safe | [memory] Türk is an Initial/G1 staple (Arioso No.1 is on ABRSM 2025-26 G1 [checked]) | five-finger, 2-voice reading, legato/staccato (k-read, fingers) | 8–16 [M] | manual entry from PD edition: 1792 first edition (Leipzig/Halle) scan — [IMSLP](https://imslp.org/wiki/120_Handst%C3%BCcke_f%C3%BCr_angehende_Klavierspieler_(T%C3%BCrk,_Daniel_Gottlob)) |
| 3 | Essential | Beyer (1863) | Vorschule im Klavierspiel, Op.101: melodic solo nos. (about Nos.20–40) | 1851 [M] | safe | [memory] the most-used beginner method in Europe/Asia; No.39 is on ABRSM 2025-26 G1 [checked] | C position, hand alternation, quarter/half rhythms (k-first, k-read) | 8–16 [M] | manual entry from PD edition: 19th-c. Schott edition scan — [IMSLP](https://imslp.org/wiki/Vorschule_im_Klavierspiel,_Op.101_(Beyer,_Ferdinand)) |
| 4 | Essential | Gurlitt (1901) | Anfangs-Stunden (First Lessons), Op.117: Nos.1–6 selection | 1890 [M] | safe | [memory] Op.117 is an Initial/G1 staple; No.15 is on ABRSM 2025-26 G1 [checked] | five-finger, contrary/parallel motion (k-read) | 8–16 [M] | manual entry from PD edition: pre-1930 print on IMSLP — [IMSLP](https://imslp.org/wiki/Anfangs-Stunden,_Op.117_(Gurlitt,_Cornelius)) |
| 5 | Essential | Köhler (1886) | Die allerleichtesten Übungsstücke, Op.190: early nos. | 1880 [M] | safe | [memory] beginner classic; No.27 is on ABRSM 2025-26 G1 [checked] | melody over held bass, phrasing (k-read, control) | 8–16 [M] | manual entry from PD edition: pre-1930 print on IMSLP — [IMSLP](https://imslp.org/wiki/Die_allerleichtesten_%C3%9Cbungsst%C3%BCcke,_Op.190_(K%C3%B6hler,_Louis)) |
| 6 | Essential | Bartók (1945) | For Children, Vol.I No.1 (original 1909 numbering) | 1909 [M] | safe | [memory] early-grade core (ABRSM 2025-26 lists For Children pieces at G2, G3, G5 [checked]) | five-finger, modal melody, hand alternation (k-read) | ~20 [M] | manual entry from PD edition: Rozsnyai 1909–10 first edition ONLY (the 1946 revision is protected) — [IMSLP](https://imslp.org/wiki/For_Children,_Sz.42_(Bart%C3%B3k,_B%C3%A9la)) |
| 7 | Essential | Bartók (1945) | For Children, Vol.I No.3 (original 1909 numbering) | 1909 [M] | safe | [memory] as above | legato, parallel motion (k-read) | ~16 [M] | manual entry from PD edition: Rozsnyai 1909 first edition ONLY — [IMSLP](https://imslp.org/wiki/For_Children,_Sz.42_(Bart%C3%B3k,_B%C3%A9la)) |
| 8 | Essential | Reinagle (1809) | 24 Short and Easy Pieces, Op.1: 2 nos. (pick from scan) | 1789 [M] | safe | [memory] frequent in RCM Prep/Level 1 and US methods | five-finger, simple broken-chord LH (k-read, accomp L1 prep) | 8–16 [M] | manual entry from PD edition: 1789 Philadelphia first edition scan — [IMSLP](https://imslp.org/wiki/24_Short_and_Easy_Pieces_for_Keyboard,_Op.1_(Reinagle,_Alexander)) |
| 9 | Essential | Le Couppey (1887) | L'Alphabet, Op.17: 2 nos. (pick from scan) | 1860 [M] | safe | [memory] French beginner staple | five-finger patterns, legato (fingers L1) | 16–24 [M] | manual entry from PD edition: 19th-c. Paris edition scan — [IMSLP](https://imslp.org/wiki/L'alphabet,_Op.17_(Le_Couppey,_F%C3%A9lix)) |
| 10 | Essential | Mozart (1791) | Andante in C, K.1a | 1828 [M] | safe | [memory] first-pieces staple; first printed in Nissen 1828 [memory] | 2-voice reading, slurs (k-read) | ~10 [M] | manual entry from PD edition: Alte Mozart-Ausgabe (B&H 1877–1910) scan — [IMSLP](https://imslp.org/wiki/Andante_in_C_major,_K.1a_(Mozart,_Wolfgang_Amadeus)) |

### Level 1 (≈ Grade 1) — 10 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Rights | Why canonical | Trains (app family) | Bars | Candidate source |
|---|---|---|---|---|---|---|---|---|---|
| 11 | Essential | Türk (1813) | Arioso in F (No.1 of 12 Handstücke) | 1792 [M] | safe | [checked] ABRSM 2025-26 G1 List A | cantabile RH over simple LH (control, k-read) | 16 [M] | manual entry from PD edition: 1792 first edition scan — [IMSLP](https://imslp.org/wiki/120_Handst%C3%BCcke_f%C3%BCr_angehende_Klavierspieler_(T%C3%BCrk,_Daniel_Gottlob)) |
| 12 | Essential | Petzold (formerly attr. Bach) (1733) | Minuet in G, BWV Anh.114 (full) | 1894 [M] | safe | [memory] the most common G1 classical piece across syllabi and methods; excerpt in app | 2-voice counterpoint, mordents (k-classic, k-indep) | 32 [M] | Mutopia: [anna-magdalena-04.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04/anna-magdalena-04.ly) (3.8K) + [anna-magdalena-04.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04/anna-magdalena-04.mid) (1.9K); licence on page: **Public Domain** |
| 13 | Essential | Petzold (1733) | Minuet in G minor, BWV Anh.115 | 1894 [M] | safe | [memory] standard companion to Anh.114 (RCM L2 / ABRSM G1–2) | 2-voice, minor key, articulation (k-indep) | 32 [M] | Mutopia: [anna-magdalena-05.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh115/anna-magdalena-05/anna-magdalena-05.ly) (3.3K) + [anna-magdalena-05.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh115/anna-magdalena-05/anna-magdalena-05.mid) (1.9K); licence on page: **Public Domain** |
| 14 | Essential | Anon. (Anna Magdalena Notebook) (—) | Minuet in F, BWV Anh.113 | 1894 [M] | safe | [memory] AMB Notebook pieces appear in all syllabi | 2-voice, steady 3/4 (k-indep) | 24 [M] | Mutopia: [anna-magdalena-03.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh113/anna-magdalena-03/anna-magdalena-03.ly) (3.0K) + [anna-magdalena-03.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh113/anna-magdalena-03/anna-magdalena-03.mid) (2.4K); licence on page: **Public Domain** |
| 15 | Essential | Anon. (Anna Magdalena Notebook) (—) | Musette in D, BWV Anh.126 | 1894 [M] | safe | [memory] AMB staple, RCM L2 / ABRSM G1–2 | LH octave leaps, drone, position shifts (k-read, advanced L5 prep) | ~28 [M] | Mutopia: [anna-magdalena-22.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh126/anna-magdalena-22/anna-magdalena-22.ly) (2.8K) + [anna-magdalena-22.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh126/anna-magdalena-22/anna-magdalena-22.mid) (1.6K); licence on page: **Public Domain** |
| 16 | Essential | Köhler (1886) | Melody in F, Op.190 No.27 | 1880 [M] | safe | [checked] ABRSM 2025-26 G1 List A | melody vs accompaniment balance (control L8) | 16 [M] | manual entry from PD edition: pre-1930 print — [IMSLP](https://imslp.org/wiki/Die_allerleichtesten_%C3%9Cbungsst%C3%BCcke,_Op.190_(K%C3%B6hler,_Louis)) |
| 17 | Essential | Gurlitt (1901) | The Hunt, Op.117 No.15 | 1890 [M] | safe | [checked] ABRSM 2025-26 G1 List A | staccato, hand alternation (control L2) | ~16 [M] | manual entry from PD edition: pre-1930 print — [IMSLP](https://imslp.org/wiki/Anfangs-Stunden,_Op.117_(Gurlitt,_Cornelius)) |
| 18 | Essential | Beyer (1863) | Melody in G, Op.101 No.39 | 1851 [M] | safe | [checked] ABRSM 2025-26 G1 (retailer listing) | legato melody, LH chords (k-read) | 16 [M] | manual entry from PD edition: 19th-c. Schott edition — [IMSLP](https://imslp.org/wiki/Vorschule_im_Klavierspiel,_Op.101_(Beyer,_Ferdinand)) |
| 19 | Essential | Purcell (1695) | Minuet in A minor, Z.649 | 1696 [M] | safe | [checked] ABRSM 2025-26 G1 List A | 2-voice Baroque dance, ornaments (k-indep) | ~16 [M] | manual entry from PD edition: A Choice Collection of Lessons (1696) or Purcell Society pre-1930 scan — [IMSLP](https://imslp.org/wiki/Minuet_in_A_minor,_Z.649_(Purcell,_Henry)) |
| 20 | Distinctive | Mozart (1791) | Minuet in F, K.2 | 1828 [M] | safe | [memory] Nannerl-book minuet, common G1 | 2-voice, 3/4 phrasing (k-indep) | ~12 [M] | Mutopia: [menuet_k2.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV2/menuet_k2/menuet_k2.ly) (4.8K) + [menuet_k2.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV2/menuet_k2/menuet_k2.mid) (1.4K); licence on page: **Public Domain** |

### Level 2 (≈ Grade 2) — 13 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Rights | Why canonical | Trains (app family) | Bars | Candidate source |
|---|---|---|---|---|---|---|---|---|---|
| 21 | Essential | Burgmüller (1874) | La Candeur, Op.100 No.1 (full) | 1851 [M] | safe | [memory] Op.100 is the most-taught intermediate set; excerpt in app | RH melody over LH chords, legato (control, k-classic) | 22 [M] | Mutopia: [25EF-01.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-01/25EF-01.ly) (3.5K) + [25EF-01.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-01/25EF-01.mid) (2.5K); licence on page: **Public Domain** |
| 22 | Essential | Burgmüller (1874) | Arabesque, Op.100 No.2 | 1851 [M] | safe | [memory] one of the most-assigned G2–3 pieces | fast five-finger runs, staccato chords (fingers, control) | ~30 [M] | Mutopia: [25EF-02.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-02/25EF-02.ly) (3.8K) + [25EF-02.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-02/25EF-02.mid) (2.6K); licence on page: **Public Domain** |
| 23 | Essential | Burgmüller (1874) | Pastorale, Op.100 No.3 | 1851 [M] | safe | [memory] common G2 | legato thirds, turns (k-sharm thirds, control) | ~24 [M] | Mutopia: [25EF-03.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-03/25EF-03.ly) (4.0K) + [25EF-03.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-03/25EF-03.mid) (3.3K); licence on page: **Public Domain** |
| 24 | Essential | Burgmüller (1874) | Innocence, Op.100 No.5 | 1851 [M] | safe | [memory] common G2 | legato runs in 3/4 (scales in context) | ~24 [M] | Mutopia: [25EF-05.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-05/25EF-05.ly) (3.2K) + [25EF-05.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-05/25EF-05.mid) (2.1K); licence on page: **Public Domain** |
| 25 | Essential | attrib. Beethoven (1827) | Sonatina in G, Anh.5 No.1: I Moderato (+ II Romanze) | 1909 [M] | safe (verify 1st-print year) | [checked] ABRSM 2025-26 G2 List A (mvt I) | broken-chord LH, phrasing (accomp L1) | ~30 + ~40 [M] | manual entry from PD edition: pre-1930 print (first printed c.1909? [memory] — verify) — [IMSLP](https://imslp.org/wiki/2_Sonatinas_for_Piano,_Anh.5_(Beethoven,_Ludwig_van)) |
| 26 | Essential | Mozart (1791) | Minuet in D, K.7 (keyboard part of Violin Sonata K.7) | 1764 [M] | safe | [checked] ABRSM 2025-26 G2 List A | 2-voice, ornaments (k-indep) | ~24 [M] | manual entry from PD edition: Paris 1764 first edition / Alte Mozart-Ausgabe scan — [IMSLP](https://imslp.org/wiki/Violin_Sonata_in_D_major,_K.7_(Mozart,_Wolfgang_Amadeus)) |
| 27 | Essential | Schumann (1856) | Melodie, Op.68 No.1 | 1848 [M] | safe | [memory] Album für die Jugend is core G1–7 (No.8 is ABRSM 2025-26 G3, No.30 G7 [checked]) | melody over moving LH (control L8, k-tex) | 20 [M] | manual entry from PD edition: Schuberth 1848 first ed. / Clara Schumann B&H GA (1879–93) scan; the Mutopia file is CC BY-SA — [IMSLP](https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)) |
| 28 | Essential | Schumann (1856) | Soldatenmarsch, Op.68 No.2 | 1848 [M] | safe | [memory] classic G2 | dotted rhythm, staccato chords (control L2, k-rhythm) | 24 [M] | manual entry from PD edition: Schuberth 1848 / B&H GA scan — [IMSLP](https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)) |
| 29 | Essential | Tchaikovsky (1893) | Morning Prayer, Op.39 No.1 | 1878 [M] | safe | [memory] Op.39 is core G2–4 (No.15 on ABRSM 2025-26 G3 [checked]) | 4-voice chorale legato (k-indep held notes) | 24 [M] | Mutopia: [01MorningPrayer.ly](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/01MorningPrayer/01MorningPrayer.ly) (4.5K) + [01MorningPrayer.mid](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/01MorningPrayer/01MorningPrayer.mid) (2.6K); licence on page: **Public Domain** |
| 30 | Essential | Tchaikovsky (1893) | March of the Wooden Soldiers, Op.39 No.5 | 1878 [M] | safe | [memory] common G2–3 | dotted rhythm, staccato chords (control L2) | ~40 [M] | Mutopia: [05MarchOfTheWoodenSoldiers.ly](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/05MarchOfTheWoodenSoldiers/05MarchOfTheWoodenSoldiers.ly) (3.6K) + [05MarchOfTheWoodenSoldiers.mid](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/05MarchOfTheWoodenSoldiers/05MarchOfTheWoodenSoldiers.mid) (2.9K); licence on page: **Public Domain** |
| 31 | Essential | Anon. (AMB Notebook) (—) | Polonaise in G minor, BWV Anh.119 | 1894 [M] | safe | [memory] AMB staple G2 | 2-voice, dotted rhythm (k-indep) | ~24 [M] | Mutopia: [BWV-119.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh119/BWV-119/BWV-119.ly) (3.5K) + [BWV-119.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh119/BWV-119/BWV-119.mid) (1.4K); licence on page: **Public Domain** |
| 32 | Distinctive | Anon. (AMB Notebook) (—) | Minuet in A minor, BWV Anh.120 | 1894 [M] | safe | [memory] AMB staple G2 | 2-voice in minor (k-indep) | ~16 [M] | Mutopia: [BWV-120.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh120/BWV-120/BWV-120.ly) (4.2K) + [BWV-120.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh120/BWV-120/BWV-120.mid) (1.6K); licence on page: **Public Domain** |
| 33 | Distinctive | Anon. (AMB Notebook) (—) | Minuet in C minor, BWV Anh.121 | 1894 [M] | safe | [memory] AMB staple G2 | 2-voice, LH lead (k-indep) | ~24 [M] | Mutopia: [BWV-121.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh121/BWV-121/BWV-121.ly) (4.2K) + [BWV-121.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh121/BWV-121/BWV-121.mid) (1.5K); licence on page: **Public Domain** |

### Level 3 (≈ Grade 3) — 13 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Rights | Why canonical | Trains (app family) | Bars | Candidate source |
|---|---|---|---|---|---|---|---|---|---|
| 34 | Essential | Clementi (1832) | Sonatina in C, Op.36 No.1 (all 3 movements) | 1797 [M] | safe | [memory] the archetypal sonatina, G3 for decades; excerpt in app | Alberti bass, scales in context, sonata form (accomp L1, scales) | 38 + 16 + ~60 [M] | Mutopia: [sonatina-1.ly](https://www.mutopiaproject.org/ftp/ClementiM/O36/sonatina-1/sonatina-1.ly) (12K) + [sonatina-1-mids.zip](https://www.mutopiaproject.org/ftp/ClementiM/O36/sonatina-1/sonatina-1-mids.zip) (2.5K); licence on page: **Public Domain** |
| 35 | Essential | Mozart (1791) | Allegro in F, K.15a (London Sketchbook) | 1909 [M] | safe (verify 1st-print year) | [checked] ABRSM 2025-26 G3 List A; first printed by Schünemann 1909 [memory] | 2-voice, broken chords (k-indep) | ~30 [M] | manual entry from PD edition: Schünemann ed. (B&H 1909) if on IMSLP — verify date — [IMSLP](https://imslp.org/wiki/The_London_Sketchbook,_K.15a-15ss_(Mozart,_Wolfgang_Amadeus)) |
| 36 | Essential | Mozart (1791) | Allegro in B♭, K.3 | 1828 [M] | safe | [checked] ABRSM 2025-26 G3 List A | 2-voice, 3/4 lightness (k-indep) | ~24 [M] | manual entry from PD edition: Alte Mozart-Ausgabe scan — [IMSLP](https://imslp.org/wiki/Allegro_in_B-flat_major,_K.3_(Mozart,_Wolfgang_Amadeus)) |
| 37 | Essential | Schumann (1856) | Wilder Reiter, Op.68 No.8 | 1848 [M] | safe | [checked] ABRSM 2025-26 G3 List A | staccato melody passing between hands (control L2) | 24 [M] | manual entry from PD edition: Schuberth 1848 / B&H GA scan (Mutopia is BY-SA) — [IMSLP](https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)) |
| 38 | Essential | Schumann (1856) | Fröhlicher Landmann, Op.68 No.10 | 1848 [M] | safe | [memory] classic G3 | LH melody under RH chords (control L8) | 20 [M] | manual entry from PD edition: B&H GA scan — [IMSLP](https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)) |
| 39 | Essential | Tchaikovsky (1893) | Chanson italienne, Op.39 No.15 | 1878 [M] | safe | [checked] ABRSM 2025-26 G3 List B | waltz LH leaps, melody shaping (advanced L5 prep) | ~40 [M] | manual entry from PD edition: Jurgenson 1878 first edition scan — [IMSLP](https://imslp.org/wiki/Children's_Album,_Op.39_(Tchaikovsky,_Pyotr)) |
| 40 | Essential | Tchaikovsky (1893) | Old French Song, Op.39 No.16 | 1878 [M] | safe | [memory] very common G3 | singing tone, LH held notes (k-indep, control) | ~40 [M] | Mutopia: [16OldFrenchSong.ly](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/16OldFrenchSong/16OldFrenchSong.ly) (5.6K) + [16OldFrenchSong.mid](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/16OldFrenchSong/16OldFrenchSong.mid) (1.9K); licence on page: **Public Domain** |
| 41 | Essential | J.S. Bach (1750) | Little Prelude in C, BWV 939 | 1843 [M] | safe | [memory] Little Preludes are core G3–4 Baroque | broken chords in both hands (arpeggios in context) | ~16 [M] | manual entry from PD edition: Bach-Gesellschaft Bd.36 (1890) scan — [IMSLP](https://imslp.org/wiki/5_Kleine_Pr%C3%A4ludien,_BWV_939-943_(Bach,_Johann_Sebastian)) |
| 42 | Essential | J.S. Bach (1750) | Little Prelude in D minor, BWV 926 | 1843 [M] | safe | [memory] common G3–4 | arpeggiated RH, LH pedal points (arpeggios, k-indep) | ~50 [M] | Mutopia: [bach-praeludium-02.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV926/bach-praeludium-02/bach-praeludium-02.ly) (5.2K) + [bach-praeludium-02.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV926/bach-praeludium-02/bach-praeludium-02.mid) (3.8K); licence on page: **Public Domain** |
| 43 | Essential | J.S. Bach (1750) | Little Prelude in C minor, BWV 999 | 1843 [M] | safe | [memory] very common G3–4 | RH broken chords over LH bass (arpeggios) | 43 [M] | manual entry from PD edition: Bach-Gesellschaft Bd.36 (1890) scan — [IMSLP](https://imslp.org/wiki/Prelude_in_C_minor,_BWV_999_(Bach,_Johann_Sebastian)) |
| 44 | Essential | Burgmüller (1874) | Progrès, Op.100 No.6 | 1851 [M] | safe | [memory] G3 | thirds/sixths across hands (scales, k-sharm) | ~30 [M] | Mutopia: [25EF-06.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-06/25EF-06.ly) (3.2K) + [25EF-06.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-06/25EF-06.mid) (2.1K); licence on page: **Public Domain** |
| 45 | Essential | Burgmüller (1874) | La Bergeronnette, Op.100 No.11 | 1851 [M] | safe | [memory] popular G3 | fast RH triplets, staccato LH (fingers) | ~30 [M] | Mutopia: [25EF-11.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-11/25EF-11.ly) (3.9K) + [25EF-11.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-11/25EF-11.mid) (2.4K); licence on page: **Public Domain** |
| 46 | Distinctive | Kuhlau (1832) | Sonatina in C, Op.20 No.1: III Rondo | 1820 [M] | safe | [memory] Kuhlau sonatinas are G3–5 staples | scales in context, Alberti LH (scales, accomp L1) | ~80 [M] | Mutopia: [sonatine-1-rondo.ly](https://www.mutopiaproject.org/ftp/KuhlauF/O20/sonatine-1-rondo/sonatine-1-rondo.ly) (10K) + [sonatine-1-rondo.mid](https://www.mutopiaproject.org/ftp/KuhlauF/O20/sonatine-1-rondo/sonatine-1-rondo.mid) (15K); licence on page: **Public Domain** |

### Level 4 (≈ Grade 4) — 12 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Rights | Why canonical | Trains (app family) | Bars | Candidate source |
|---|---|---|---|---|---|---|---|---|---|
| 47 | Essential | Burgmüller (1874) | Ballade, Op.100 No.15 | 1851 [M] | safe | [checked] ABRSM 2025-26 G4 List A | LH melody, RH staccato chords, dynamics (control L8) | ~60 [M] | Mutopia: [25EF-15.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-15/25EF-15.ly) (6.0K) + [25EF-15.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-15/25EF-15.mid) (6.7K); licence on page: **Public Domain** |
| 48 | Essential | Burgmüller (1874) | La Chasse, Op.100 No.9 | 1851 [M] | safe | [memory] popular G4 | hand crossing, repeated chords (advanced L8, control) | ~50 [M] | Mutopia: [25EF-09.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-09/25EF-09.ly) (5.4K) + [25EF-09.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-09/25EF-09.mid) (5.0K); licence on page: **Public Domain** |
| 49 | Essential | Burgmüller (1874) | Inquiétude, Op.100 No.18 | 1851 [M] | safe | [memory] G4 | RH broken-chord figures, LH staccato (arpeggios, fingers) | ~30 [M] | Mutopia: [25EF-18.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-18/25EF-18.ly) (3.9K) + [25EF-18.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-18/25EF-18.mid) (2.9K); licence on page: **Public Domain** |
| 50 | Essential | attrib. Beethoven (1827) | Sonatina in F, Anh.5 No.2: I Allegro assai | 1909 [M] | safe (verify 1st-print year) | [checked] ABRSM 2025-26 G4 List A | Alberti bass, scales (accomp L1, scales) | ~40 [M] | manual entry from PD edition: pre-1930 print (verify first-print year) — [IMSLP](https://imslp.org/wiki/2_Sonatinas_for_Piano,_Anh.5_(Beethoven,_Ludwig_van)) |
| 51 | Essential | Grieg (1907) | Waltz, Op.12 No.2 | 1867 [M] | safe | [checked] ABRSM 2025-26 G4 List B | waltz LH, staccato/legato contrast (advanced L5) | ~70 [M] | manual entry from PD edition: Peters 1867 or later Peters scan — [IMSLP](https://imslp.org/wiki/Lyric_Pieces,_Op.12_(Grieg,_Edvard)) |
| 52 | Essential | Grieg (1907) | Arietta, Op.12 No.1 | 1867 [M] | safe | [memory] very common G4–5 | melody over shared-hand accompaniment, voicing, pedal (control L8, k-pedal) | 23 [M] | manual entry from PD edition: Peters scan — [IMSLP](https://imslp.org/wiki/Lyric_Pieces,_Op.12_(Grieg,_Edvard)) |
| 53 | Essential | Haydn (1809) | Sonata in C, Hob.XVI:1: III Menuet and Trio | 1909 [M] | safe (verify 1st-print year) | [checked] ABRSM 2025-26 G4 List A | Classical phrasing, 2-voice (k-indep) | ~40 [M] | manual entry from PD edition: pre-1930 print (verify first-print year) — [IMSLP](https://imslp.org/wiki/Divertimento_in_C_major,_Hob.XVI:1_(Haydn,_Joseph)) |
| 54 | Essential | J.S. Bach (1750) | Invention No.1 in C, BWV 772 | 1801 [M] | safe | [memory] the most-taught Invention, G4–5 | 2-voice imitation, ornaments (k-indep) | 22 [M] | manual entry from PD edition: Bach-Gesellschaft Bd.3 (1853) scan (Mutopia file is CC BY-SA) — [IMSLP](https://imslp.org/wiki/Inventions_and_Sinfonias,_BWV_772-801_(Bach,_Johann_Sebastian)) |
| 55 | Essential | J.S. Bach (1750) | Little Prelude in F, BWV 928 | 1843 [M] | safe | [memory] G4 | 2-voice running 16ths (scales in context, k-indep) | ~20 [M] | Mutopia: [bach-praeludium-10.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV928/bach-praeludium-10/bach-praeludium-10.ly) (5.5K) + [bach-praeludium-10.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV928/bach-praeludium-10/bach-praeludium-10.mid) (5.4K); licence on page: **Public Domain** |
| 56 | Essential | Kuhlau (1832) | Sonatina in C, Op.20 No.1: I Allegro | 1820 [M] | safe | [memory] G4 | scales in context, Alberti (scales, accomp L1) | ~70 [M] | Mutopia: [sonatine-1-allegro.ly](https://www.mutopiaproject.org/ftp/KuhlauF/O20/sonatine-1-allegro/sonatine-1-allegro.ly) (6.2K) + [sonatine-1-allegro.mid](https://www.mutopiaproject.org/ftp/KuhlauF/O20/sonatine-1-allegro/sonatine-1-allegro.mid) (9.3K); licence on page: **Public Domain** |
| 57 | Essential | Schumann (1856) | Erster Verlust, Op.68 No.16 | 1848 [M] | safe | [memory] G4 | legato melody between hands, voicing (control L8) | ~24 [M] | manual entry from PD edition: B&H GA scan — [IMSLP](https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)) |
| 58 | Distinctive | Liszt (1886) | La cloche sonne, S.238 | 1871 [M] | safe (verify 1st-print year) | [checked] ABRSM 2025-26 G4 List B; pub. year [memory] | bell sonorities, pedal (k-pedal) | ~40 [M] | manual entry from PD edition: pre-1930 print (verify first-print year) — [IMSLP](https://imslp.org/wiki/La_cloche_sonne,_S.238_(Liszt,_Franz)) |

### Level 5 (≈ Grade 5) — 14 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Rights | Why canonical | Trains (app family) | Bars | Candidate source |
|---|---|---|---|---|---|---|---|---|---|
| 59 | Essential | J.S. Bach (1750) | Invention No.8 in F, BWV 779 | 1801 [M] | safe | [checked] ABRSM 2025-26 G5 List A; excerpt in app | 2-voice canon, broken chords (k-indep, arpeggios) | 34 [M] | Mutopia: [bach-invention-08.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV779/bach-invention-08/bach-invention-08.ly) (5.8K) + [bach-invention-08.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV779/bach-invention-08/bach-invention-08.mid) (5.0K); licence on page: **Public Domain** |
| 60 | Essential | J.S. Bach (1750) | Invention No.4 in D minor, BWV 775 | 1801 [M] | safe | [memory] common G5 | 2-voice, scale runs (scales in context) | 52 [M] | Mutopia: [bach-invention-04.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV775/bach-invention-04/bach-invention-04.ly) (5.7K) + [bach-invention-04.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV775/bach-invention-04/bach-invention-04.mid) (3.7K); licence on page: **Public Domain** |
| 61 | Essential | J.S. Bach (1750) | Invention No.13 in A minor, BWV 784 | 1801 [M] | safe | [memory] common G5–6; excerpt in app | broken chords in both hands (arpeggios, k-indep) | 25 [M] | Mutopia: [bach-invention-13.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV784/bach-invention-13/bach-invention-13.ly) (5.7K) + [bach-invention-13.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV784/bach-invention-13/bach-invention-13.mid) (4.7K); licence on page: **Public Domain** |
| 62 | Essential | Clementi (1832) | Sonatina in C, Op.36 No.3: I Spiritoso | 1797 [M] | safe | [checked] ABRSM 2025-26 G5 List A | scales, broken octaves (scales, accomp) | ~60 [M] | manual entry from PD edition: early 19th-c. edition scan — [IMSLP](https://imslp.org/wiki/6_Piano_Sonatinas,_Op.36_(Clementi,_Muzio)) |
| 63 | Essential | Kuhlau (1832) | Sonatina in C, Op.55 No.3: I Allegro con spirito | 1823 [M] | safe | [checked] ABRSM 2025-26 G5 List A | scales/arpeggios in context | ~60 [M] | manual entry from PD edition: 19th-c. edition scan — [IMSLP](https://imslp.org/wiki/Sonatina_in_C_major,_Op.55_No.3_(Kuhlau,_Friedrich)) |
| 64 | Essential | Beethoven (1827) | Bagatelle in G minor, Op.119 No.1 | 1823 [M] | safe | [checked] ABRSM 2025-26 G5 List A | phrasing, voicing in 3/4 (control) | ~70 [M] | manual entry from PD edition: Breitkopf GA (1862–90) scan — [IMSLP](https://imslp.org/wiki/11_Bagatelles,_Op.119_(Beethoven,_Ludwig_van)) |
| 65 | Essential | Mozart (1791) | 12 Variations on "Ah vous dirai-je, maman", K.265: Theme, Var.1, Var.5 | 1785 [M] | safe | [checked] ABRSM 2025-26 G5 List A | RH 16th runs, hand independence (fingers, scales) | 24 each [M] | manual entry from PD edition: Alte Mozart-Ausgabe scan — [IMSLP](https://imslp.org/wiki/12_Variations_on_'Ah,_vous_dirai-je_maman',_K.265%2F300e_(Mozart,_Wolfgang_Amadeus)) |
| 66 | Essential | Haydn (1809) | Sonata in G, Hob.XVI:G1: I Allegro | 1909 [M] | safe (verify 1st-print year) | [checked] ABRSM 2025-26 G5 List A | Classical runs, ornaments (scales, fingers trill) | ~50 [M] | manual entry from PD edition: pre-1930 print (verify first-print year) — [IMSLP](https://imslp.org/wiki/Keyboard_Sonata_in_G_major,_Hob.XVI:G1_(Haydn,_Joseph)) |
| 67 | Essential | Schumann (1856) | Von fremden Ländern und Menschen, Op.15 No.1 | 1839 [M] | safe | [checked] ABRSM 2025-26 G5 List B | 3-voice texture, melody over triplets (k-indep, control L8) | 22 [M] | Mutopia: [SchumannOp15No01.ly](https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No01/SchumannOp15No01.ly) (9.1K) + [SchumannOp15No01.mid](https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No01/SchumannOp15No01.mid) (2.2K); licence on page: **Public Domain** |
| 68 | Essential | Satie (1925) | Gymnopédie No.1 | 1888 [M] | safe | [memory] among the most-requested pieces; ~G5 | LH leaps, pedal per harmony, flexible time (k-pedal, advanced L5) | 78 [M] | Mutopia: [gymnopedie_1.ly](https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_1/gymnopedie_1.ly) (5.5K) + [gymnopedie_1.mid](https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_1/gymnopedie_1.mid) (2.8K); licence on page: **Public Domain** |
| 69 | Essential | Chopin (1849) | Prelude in A, Op.28 No.7 | 1839 [M] | safe | [memory] standard G5 Chopin | chord voicing, pedal (k-pedal, control L8) | 16 [M] | Mutopia: [Chop-28-7-lys.zip](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-7/Chop-28-7-lys.zip) (3.4K) + [Chop-28-7.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-7/Chop-28-7.mid) (1.7K); licence on page: **Public Domain** |
| 70 | Essential | Chopin (1849) | Prelude in E minor, Op.28 No.4 | 1839 [M] | safe | [memory] standard G5–6 | LH repeated chords pp under the line, pedal (control, k-pedal) | 25 [M] | Mutopia: [Chop-28-4.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-4/Chop-28-4.ly) (9.1K) + [Chop-28-4.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-4/Chop-28-4.mid) (5.3K); licence on page: **Public Domain** |
| 71 | Essential | Chopin (1849) | Prelude in C minor, Op.28 No.20 | 1839 [M] | safe | [memory] standard G5 | chordal voicing, dynamics (control L8) | 13 [M] | Mutopia: [Chop-28-20.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-20/Chop-28-20.ly) (7.3K) + [Chop-28-20.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-20/Chop-28-20.mid) (2.6K); licence on page: **Public Domain** |
| 72 | Essential | Mozart (1791) | Sonata in C, K.545: I Allegro | 1805 [M] | safe | [memory] universally taught, ~G5–6 | Alberti bass, scales (accomp L1, scales) | 73 [M] | manual entry from PD edition: first ed. 1805 / Alte Mozart-Ausgabe scan (Mutopia files are CC BY-SA) — [IMSLP](https://imslp.org/wiki/Piano_Sonata_No.16_in_C_major,_K.545_(Mozart,_Wolfgang_Amadeus)) |

### Level 6 (≈ Grade 6) — 13 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Rights | Why canonical | Trains (app family) | Bars | Candidate source |
|---|---|---|---|---|---|---|---|---|---|
| 73 | Essential | Beethoven (1827) | Für Elise, WoO 59 (full) | 1867 [M] | safe | [memory] the most-requested classical piece, ~G5–6; opening in app | arpeggio LH, pedal, repeated-note episode (arpeggios, k-pedal) | 103 [M] | Mutopia: [fur_Elise_WoO59.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.ly) (8.6K) + [fur_Elise_WoO59.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.mid) (7.4K); licence on page: **Public Domain** |
| 74 | Essential | Chopin (1849) | Waltz in B minor, Op.69 No.2 | 1855 [M] | safe | [memory] common G6–7 | waltz LH, ornamented melody, rubato (advanced L5, k-pedal) | ~130 [M] | Mutopia: [w10-h-moll-cfi.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O69/w10-h-moll-cfi/w10-h-moll-cfi.ly) (37K) + [w10-h-moll-cfi.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O69/w10-h-moll-cfi/w10-h-moll-cfi.mid) (16K); licence on page: **Public Domain** |
| 75 | Essential | Schubert (1828) | Moment musical in F minor, D.780 No.3 | 1828 [M] | safe | [checked] ABRSM 2025-26 G6 List A | staccato, LH chords, dynamics (control L2) | ~54 [M] | Mutopia: [MomentsNo3.ly](https://www.mutopiaproject.org/ftp/SchubertF/D780/MomentsNo3/MomentsNo3.ly) (9.1K) + [MomentsNo3.mid](https://www.mutopiaproject.org/ftp/SchubertF/D780/MomentsNo3/MomentsNo3.mid) (8.9K); licence on page: **Public Domain** |
| 76 | Essential | J.S. Bach (1750) | Invention No.14 in B♭, BWV 785 | 1801 [M] | safe | [checked] ABRSM 2025-26 G6 List A | 2-voice, 32nd figures (k-indep, fingers) | ~23 [M] | Mutopia: [bach-invention-14.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV785/bach-invention-14/bach-invention-14.ly) (6.3K) + [bach-invention-14.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV785/bach-invention-14/bach-invention-14.mid) (4.9K); licence on page: **Public Domain** |
| 77 | Essential | J.S. Bach (1750) | Invention No.6 in E, BWV 777 | 1801 [M] | safe | [checked] ABRSM 2025-26 G6 List A | syncopated 2-voice (k-indep, k-rhythm) | ~62 [M] | manual entry from PD edition: Bach-Gesellschaft Bd.3 (1853) scan (Mutopia is BY-SA) — [IMSLP](https://imslp.org/wiki/Inventions_and_Sinfonias,_BWV_772-801_(Bach,_Johann_Sebastian)) |
| 78 | Essential | C.P.E. Bach (1788) | Solfeggietto in C minor, Wq.117/2 (H.220) | 1770 [M] | safe | [checked] ABRSM 2025-26 G6 List A | hand-alternating 16ths (scales/arpeggios in context) | ~35 [M] | manual entry from PD edition: 18th/19th-c. edition scan — [IMSLP](https://imslp.org/wiki/Solfeggio_in_C_minor,_H.220_(Bach,_Carl_Philipp_Emanuel)) |
| 79 | Essential | Scarlatti (1757) | Sonata in A, K.208 | 1906 [M] | safe | [checked] ABRSM 2025-26 G6 List A | ornamented cantabile, 2-voice (k-indep) | ~30 [M] | manual entry from PD edition: Longo ed. (Ricordi 1906–08) or 18th-c. manuscript copy scan — [IMSLP](https://imslp.org/wiki/Keyboard_Sonata_in_A_major,_K.208_(Scarlatti,_Domenico)) |
| 80 | Essential | Mendelssohn (1847) | Venetian Gondola Song, Op.30 No.6 | 1835 [M] | safe | [memory] common G6–7 | melody over barcarolle LH, voicing, pedal (control L8, k-pedal) | ~50 [M] | Mutopia: [LiederOhneWorte_-_Op30_No6.ly](https://www.mutopiaproject.org/ftp/Mendelssohn-BartholdyF/O30/LiederOhneWorte_-_Op30_No6/LiederOhneWorte_-_Op30_No6.ly) (8.8K) + [LiederOhneWorte_-_Op30_No6.mid](https://www.mutopiaproject.org/ftp/Mendelssohn-BartholdyF/O30/LiederOhneWorte_-_Op30_No6/LiederOhneWorte_-_Op30_No6.mid) (5.6K); licence on page: **Public Domain** |
| 81 | Essential | Schumann (1856) | Träumerei, Op.15 No.7 | 1839 [M] | safe | [memory] iconic; ~G6–7 | 4-voice voicing, pedal, rubato (k-pedal, k-indep) | 24 [M] | Mutopia: [SchumannOp15No07.ly](https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No07/SchumannOp15No07.ly) (10K) + [SchumannOp15No07.mid](https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No07/SchumannOp15No07.mid) (3.6K); licence on page: **Public Domain** |
| 82 | Essential | Beethoven (1827) | Sonata in G, Op.49 No.2: I Allegro ma non troppo | 1805 [M] | safe | [memory] the standard first full sonata movement, ~G6 | triplet runs, Alberti, sonata form (scales, accomp L1) | 122 [M] | Mutopia: [LVB_Sonate_49no2_1.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/O49/LVB_Sonate_49no2_1/LVB_Sonate_49no2_1.ly) (11K) + [LVB_Sonate_49no2_1.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/O49/LVB_Sonate_49no2_1/LVB_Sonate_49no2_1.mid) (15K); licence on page: **Public Domain** |
| 83 | Essential | Schumann (1856) | Einsame Blumen, Op.82 No.3 | 1851 [M] | safe | [checked] ABRSM 2025-26 G6 List B | inner-voice syncopation, voicing (k-indep, control) | ~40 [M] | manual entry from PD edition: B&H GA scan — [IMSLP](https://imslp.org/wiki/Waldszenen,_Op.82_(Schumann,_Robert)) |
| 84 | Distinctive | Joplin (1917) | The Entertainer | 1902 [M] | safe | [memory] hugely popular (Maple Leaf Rag is ABRSM 2025-26 G8 [checked]) | stride LH, syncopation (accomp L3, k-rhythm) | ~90 [M] | Mutopia: [entertainer.ly](https://www.mutopiaproject.org/ftp/JoplinS/entertainer/entertainer.ly) (11K) + [entertainer.mid](https://www.mutopiaproject.org/ftp/JoplinS/entertainer/entertainer.mid) (22K); licence on page: **Public Domain** |
| 85 | Distinctive | Albéniz (1909) | Tango, Op.165 No.2 (España) | 1890 [M] | safe | [checked] ABRSM 2025-26 G6 List B | habanera rhythm, voicing (k-rhythm, control) | ~50 [M] | manual entry from PD edition: 1890s edition scan — [IMSLP](https://imslp.org/wiki/Espa%C3%B1a,_Op.165_(Alb%C3%A9niz,_Isaac)) |

### Level 7 (≈ Grade 7) — 16 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Rights | Why canonical | Trains (app family) | Bars | Candidate source |
|---|---|---|---|---|---|---|---|---|---|
| 86 | Essential | Debussy (1918) | The Little Shepherd (Children's Corner No.5) | 1908 [M] | safe | [checked] ABRSM 2025-26 G7 List B | tone colour, rubato, una corda (control, k-pedal) | 31 [M] | manual entry from PD edition: Durand 1908 first edition scan — [IMSLP](https://imslp.org/wiki/Children's_Corner,_CD_119_(Debussy,_Claude)) |
| 87 | Essential | Mendelssohn (1847) | Song without Words, Op.19 No.1 | 1832 [M] | safe | [checked] ABRSM 2025-26 G7 List B | melody over shared-hand arpeggios (control L8, k-pedal) | ~55 [M] | manual entry from PD edition: Simrock 1833 / B&H GA scan — [IMSLP](https://imslp.org/wiki/Lieder_ohne_Worte,_Op.19b_(Mendelssohn,_Felix)) |
| 88 | Essential | Schumann (1856) | Kind im Einschlummern, Op.15 No.12 | 1839 [M] | safe | [checked] ABRSM 2025-26 G7 List B | inner voices, pedal (k-indep, k-pedal) | ~32 [M] | manual entry from PD edition: B&H GA scan — [IMSLP](https://imslp.org/wiki/Kinderszenen,_Op.15_(Schumann,_Robert)) |
| 89 | Essential | Schumann (1856) | *** (No.30), Op.68 | 1848 [M] | safe | [checked] ABRSM 2025-26 G7 List B | chorale voicing, legato (k-indep) | ~36 [M] | manual entry from PD edition: B&H GA scan — [IMSLP](https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)) |
| 90 | Essential | Liszt (1886) | Consolation No.5 in E, S.172 | 1850 [M] | safe | [checked] ABRSM 2025-26 G7 List B | melody across hands, pedal (control L8, k-pedal) | ~45 [M] | manual entry from PD edition: B&H 1850 scan (Mutopia has Nos.1, 3, 4 only, CC BY 3.0) — [IMSLP](https://imslp.org/wiki/Consolations,_S.172_(Liszt,_Franz)) |
| 91 | Essential | Grieg (1907) | Butterfly, Op.43 No.1 | 1886 [M] | safe | [checked] ABRSM 2025-26 G7 List C | fast chromatic arpeggio figures, pedal (arpeggios, k-pedal) | ~45 [M] | manual entry from PD edition: Peters 1886 scan — [IMSLP](https://imslp.org/wiki/Lyric_Pieces,_Op.43_(Grieg,_Edvard)) |
| 92 | Essential | Mozart (1791) | Gigue in G, K.574 | 1789 [M] | safe | [checked] ABRSM 2025-26 G7 List A | chromatic counterpoint (k-indep) | ~38 [M] | Mutopia: [k574.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV574/k574/k574.ly) (5.6K) + [k574.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV574/k574/k574.mid) (4.1K); licence on page: **Public Domain** |
| 93 | Essential | Rameau (1764) | Les Sauvages | 1728 [M] | safe | [checked] ABRSM 2025-26 G7 List A | hand alternation, ornaments (fingers, k-indep) | ~50 [M] | Mutopia: [sauvages.ly](https://www.mutopiaproject.org/ftp/RameauJP/sauvages/sauvages.ly) (6.0K) + [sauvages.mid](https://www.mutopiaproject.org/ftp/RameauJP/sauvages/sauvages.mid) (7.0K); licence on page: **Public Domain** |
| 94 | Essential | Beethoven (1827) | Sonata in A, Op.2 No.2: III Scherzo | 1796 [M] | safe | [checked] ABRSM 2025-26 G7 List A | staccato leaps, crisp articulation (control L2, advanced L5) | ~90 [M] | manual entry from PD edition: Breitkopf GA (1862–90) scan — [IMSLP](https://imslp.org/wiki/Piano_Sonata_No.2,_Op.2_No.2_(Beethoven,_Ludwig_van)) |
| 95 | Essential | Scarlatti (1757) | Sonata in E, K.380 | 1906 [M] | safe | [checked] ABRSM 2025-26 G7 List A | repeated notes, trills, leaps (fingers, advanced) | ~80 [M] | manual entry from PD edition: Longo ed. (Ricordi 1906–08) scan — [IMSLP](https://imslp.org/wiki/Keyboard_Sonata_in_E_major,_K.380_(Scarlatti,_Domenico)) |
| 96 | Essential | Debussy (1918) | Arabesque No.1, L.66/1 | 1891 [M] | safe | [memory] staple ~G7–8 | 2-against-3, flowing triplets, pedal (advanced L2, k-pedal) | 107 [M] | Mutopia: [debussy_Arabesque_1.ly](https://www.mutopiaproject.org/ftp/DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1.ly) (16K) + [debussy_Arabesque_1.mid](https://www.mutopiaproject.org/ftp/DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1.mid) (13K); licence on page: **Public Domain** |
| 97 | Essential | Chopin (1849) | Nocturne in E♭, Op.9 No.2 | 1832 [M] | safe | [memory] the most-requested nocturne, ~G7–8 | ornamented cantabile, wide LH, rubato (advanced L5, k-pedal) | 34 [M] | manual entry from PD edition: Kistner 1832 / Mikuli (Kistner 1879) scan (Mutopia is BY-SA) — [IMSLP](https://imslp.org/wiki/Nocturnes,_Op.9_(Chopin,_Fr%C3%A9d%C3%A9ric)) |
| 98 | Essential | J.S. Bach (1750) | WTC I: Prelude in C, BWV 846 (full) | 1801 [M] | safe | [memory] universal; excerpt in app | broken-chord evenness, harmonic awareness (arpeggios) | 35 [M] | Mutopia: [wtk1-prelude1.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.ly) (6.3K) + [wtk1-prelude1.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.mid) (4.6K); licence on page: **Public Domain** |
| 99 | Essential | J.S. Bach (1750) | WTC I: Prelude in C minor, BWV 847 (full) | 1801 [M] | safe | [memory] ~G7–8; excerpt in app | hand-alternating 16ths at speed (fingers, k-hlfast) | 38 [M] | Mutopia: [bwv847a.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV847/bwv847a/bwv847a.ly) (7.4K) + [bwv847a.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV847/bwv847a/bwv847a.mid) (8.9K); licence on page: **Public Domain** |
| 100 | Distinctive | Chopin (1849) | Prelude in D♭ "Raindrop", Op.28 No.15 | 1839 [M] | safe | [memory] popular ~G7–8 | repeated-note pedal point, voicing (control, k-pedal) | 89 [M] | Mutopia: [Chop-28-15-lys.zip](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-15/Chop-28-15-lys.zip) (8.3K) + [Chop-28-15.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-15/Chop-28-15.mid) (14K); licence on page: **Public Domain** |
| 101 | Distinctive | Grieg (1907) | March of the Dwarfs, Op.54 No.3 | 1891 [M] | safe | [memory] popular recital piece | staccato chords, leaps (control, advanced L5) | ~130 [M] | Mutopia: [Troldtog.ly](https://www.mutopiaproject.org/ftp/GriegE/O54/Troldtog/Troldtog.ly) (25K) + [Troldtog.mid](https://www.mutopiaproject.org/ftp/GriegE/O54/Troldtog/Troldtog.mid) (19K); licence on page: **Public Domain** |

### Level 8 (Grade 8 / diploma entry) — 23 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Rights | Why canonical | Trains (app family) | Bars | Candidate source |
|---|---|---|---|---|---|---|---|---|---|
| 102 | Essential | Beethoven (1827) | Sonata "Pathétique", Op.13: II Adagio cantabile | 1799 [M] | safe | [checked] ABRSM 2025-26 G8 List B | 3-voice voicing, legato, pedal (k-indep, k-pedal) | 73 [M] | Mutopia: [pathetique-2.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-2/pathetique-2.ly) (17K) + [pathetique-2.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-2/pathetique-2.mid) (13K); licence on page: **Public Domain** |
| 103 | Essential | Schubert (1828) | Impromptu in A♭, D.935 No.2 | 1839 [M] | safe | [checked] ABRSM 2025-26 G8 List B | chordal voicing, triplet trio (control L8) | ~150 [M] | Mutopia: [SchubertF-D935-2-Impromptu.ly](https://www.mutopiaproject.org/ftp/SchubertF/D935/SchubertF-D935-2-Impromptu/SchubertF-D935-2-Impromptu.ly) (36K) + [SchubertF-D935-2-Impromptu.mid](https://www.mutopiaproject.org/ftp/SchubertF/D935/SchubertF-D935-2-Impromptu/SchubertF-D935-2-Impromptu.mid) (27K); licence on page: **Public Domain** |
| 104 | Essential | Schumann (1856) | Romanze in F♯, Op.28 No.2 | 1840 [M] | safe | [checked] ABRSM 2025-26 G8 List B | middle-voice melody shared between thumbs (k-indep, k-tex) | ~45 [M] | Mutopia: [romanze-op28-2-lys.zip](https://www.mutopiaproject.org/ftp/SchumannR/O28/romanze-op28-2/romanze-op28-2-lys.zip) (6.0K) + [romanze-op28-2.mid](https://www.mutopiaproject.org/ftp/SchumannR/O28/romanze-op28-2/romanze-op28-2.mid) (6.4K); licence on page: **Public Domain** |
| 105 | Essential | Chopin (1849) | Mazurka in A minor, Op.17 No.4 | 1834 [M] | safe | [checked] ABRSM 2025-26 G8 List B | mazurka rhythm, rubato, chromatic voicing (k-rhythm, k-pedal) | ~130 [M] | manual entry from PD edition: Kistner 1834 / Mikuli 1879 scan — [IMSLP](https://imslp.org/wiki/Mazurkas,_Op.17_(Chopin,_Fr%C3%A9d%C3%A9ric)) |
| 106 | Essential | Tchaikovsky (1893) | January "By the Fireside", The Seasons Op.37a No.1 | 1876 [M] | safe | [checked] ABRSM 2025-26 G8 List B | inner voices, rubato (k-indep, k-pedal) | ~100 [M] | Mutopia: [Tschaikowsky-op37.1.ly](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O37/Tschaikowsky-op37.1/Tschaikowsky-op37.1.ly) (17K) + [Tschaikowsky-op37.1.mid](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O37/Tschaikowsky-op37.1/Tschaikowsky-op37.1.mid) (13K); licence on page: **Public Domain** |
| 107 | Essential | Debussy (1918) | La fille aux cheveux de lin (Préludes I No.8) | 1910 [M] | safe | [checked] ABRSM 2025-26 G8 List B | tone colour, pentatonic voicing, pedal (control, k-pedal) | 39 [M] | manual entry from PD edition: Durand 1910 first edition scan (Mutopia is BY-SA) — [IMSLP](https://imslp.org/wiki/Pr%C3%A9ludes,_Livre_1,_CD_125_(Debussy,_Claude)) |
| 108 | Essential | Liszt (1886) | Consolation No.2 in E, S.172 | 1850 [M] | safe | [checked] ABRSM 2025-26 G8 List B | melody + accompaniment in one hand, pedal (k-tex, k-pedal) | ~80 [M] | manual entry from PD edition: B&H 1850 scan — [IMSLP](https://imslp.org/wiki/Consolations,_S.172_(Liszt,_Franz)) |
| 109 | Essential | Joplin (1917) | Maple Leaf Rag | 1899 [M] | safe | [checked] ABRSM 2025-26 G8 List C | stride LH, syncopation, octaves (accomp L3, advanced L1) | ~85 [M] | Mutopia: [maple.ly](https://www.mutopiaproject.org/ftp/JoplinS/maple/maple.ly) (10K) + [maple.mid](https://www.mutopiaproject.org/ftp/JoplinS/maple/maple.mid) (21K); licence on page: **Public Domain** |
| 110 | Essential | Mozart (1791) | Sonata in A, K.331: III Alla Turca | 1784 [M] | safe | [checked] ABRSM 2025-26 G8 List A | broken octaves, arpeggiated chords (advanced L1, fingers) | ~127 [M] | Mutopia: [KV331_3_RondoAllaTurca-lys.zip](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_3_RondoAllaTurca/KV331_3_RondoAllaTurca-lys.zip) (3.6K) + [KV331_3_RondoAllaTurca.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_3_RondoAllaTurca/KV331_3_RondoAllaTurca.mid) (13K); licence on page: **Public Domain** |
| 111 | Essential | Mozart (1791) | Sonata in A, K.331: I Theme and Variations 1–6 (7 Mutopia files) | 1784 [M] | safe | [checked] ABRSM 2025-26 G8 List A | ornaments, hand crossing, octaves (fingers, advanced L8) | 18 per var. [M] | Mutopia: [KV331_1_1_tema.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_1_tema/KV331_1_1_tema.ly) (5.0K) + [KV331_1_1_tema.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_1_tema/KV331_1_1_tema.mid) (4.5K); licence on page: **Public Domain** |
| 112 | Essential | J.S. Bach (1750) | Partita No.2 in C minor, BWV 826: Sarabande and Rondeaux | 1727 [M] | safe | [checked] ABRSM 2025-26 G8 List A | Baroque ornament, 2-voice drive (k-indep) | ~32 + ~100 [M] | Mutopia: [2-Partita-lys.zip](https://www.mutopiaproject.org/ftp/BachJS/BWV826/2-Partita/2-Partita-lys.zip) (10K) + [2-Partita-mids.zip](https://www.mutopiaproject.org/ftp/BachJS/BWV826/2-Partita/2-Partita-mids.zip) (5.3K); licence on page: **Public Domain** |
| 113 | Essential | J.S. Bach (1750) | WTC II: Prelude and Fugue in G, BWV 884 | 1801 [M] | safe | [checked] ABRSM 2025-26 G8 List A | 3-voice fugue, hand independence (k-indep) | ~70 + ~70 [M] | manual entry from PD edition: Bach-Gesellschaft Bd.14 (1866) scan — [IMSLP](https://imslp.org/wiki/Well-Tempered_Clavier_Book_2,_BWV_870-893_(Bach,_Johann_Sebastian)) |
| 114 | Essential | Beethoven (1827) | Sonata "Pathétique", Op.13: I and III | 1799 [M] | safe | [memory] universal diploma-entry repertoire | tremolo octaves, scales (advanced L1, scales) | ~310 + ~210 [M] | Mutopia: [pathetique-1.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-1/pathetique-1.ly) (31K) + [pathetique-1.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-1/pathetique-1.mid) (37K); licence on page: **Public Domain** |
| 115 | Essential | Beethoven (1827) | Sonata "Moonlight", Op.27 No.2: I Adagio sostenuto | 1802 [M] | safe | [memory] the most-requested sonata movement | even triplets under a top melody, pedal (k-indep, k-pedal) | 69 [M] | manual entry from PD edition: Cappi 1802 first ed. / Breitkopf GA scan (Mutopia is BY-SA) — [IMSLP](https://imslp.org/wiki/Piano_Sonata_No.14,_Op.27_No.2_(Beethoven,_Ludwig_van)) |
| 116 | Essential | Chopin (1849) | Fantaisie-Impromptu, Op.66 | 1855 [M] | safe | [memory] iconic diploma-entry piece | 4 against 3, RH velocity (advanced L2/L11, fingers) | ~138 [M] | Mutopia: [chopin_fantaisie-impromptu.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O66/chopin_fantaisie-impromptu/chopin_fantaisie-impromptu.ly) (15K) + [chopin_fantaisie-impromptu.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O66/chopin_fantaisie-impromptu/chopin_fantaisie-impromptu.mid) (30K); licence on page: **Public Domain** |
| 117 | Essential | Chopin (1849) | Étude in E, Op.10 No.3 | 1833 [M] | safe | [memory] canonical recital étude | melody + inner voices in one hand (k-indep, control) | 77 [M] | manual entry from PD edition: Kistner/Schlesinger 1833 / Mikuli 1879 scan — [IMSLP](https://imslp.org/wiki/%C3%89tudes,_Op.10_(Chopin,_Fr%C3%A9d%C3%A9ric)) |
| 118 | Essential | Debussy (1918) | Clair de lune (Suite bergamasque) | 1905 [M] | safe | [memory] iconic, ~G8 | pp chords, voicing, half-pedal (k-pedal, control) | 72 [M] | Mutopia: [debussy_Ste_Bergamesq_Clair.ly](https://www.mutopiaproject.org/ftp/DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.ly) (18K) + [debussy_Ste_Bergamesq_Clair.mid](https://www.mutopiaproject.org/ftp/DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.mid) (12K); licence on page: **Public Domain** |
| 119 | Essential | Schubert (1828) | Impromptu in G♭, D.899 No.3 | 1857 [M] | safe | [memory] diploma staple | melody over continuous triplets in one hand (k-tex, k-pedal) | ~86 [M] | Mutopia: [SchubertF-D899-3-Impromptu.ly](https://www.mutopiaproject.org/ftp/SchubertF/D899/SchubertF-D899-3-Impromptu/SchubertF-D899-3-Impromptu.ly) (48K) + [SchubertF-D899-3-Impromptu.mid](https://www.mutopiaproject.org/ftp/SchubertF/D899/SchubertF-D899-3-Impromptu/SchubertF-D899-3-Impromptu.mid) (40K); licence on page: **Public Domain** |
| 120 | Essential | Brahms (1897) | Intermezzo in A, Op.118 No.2 | 1893 [M] | safe | [memory] diploma staple | inner-voice voicing, rubato (k-indep, k-pedal) | ~116 [M] | Mutopia: [intermezzo.ly](https://www.mutopiaproject.org/ftp/BrahmsJ/O118/intermezzo/intermezzo.ly) (23K) + [intermezzo.mid](https://www.mutopiaproject.org/ftp/BrahmsJ/O118/intermezzo/intermezzo.mid) (14K); licence on page: **Public Domain** |
| 121 | Essential | Rachmaninoff (1943) | Prelude in C♯ minor, Op.3 No.2 | 1893 [M] | safe | [memory] iconic recital piece | big chords, layered voicing (advanced, control) | 62 [M] | manual entry from PD edition: Gutheil 1893 first edition scan (Mutopia is BY-SA) — [IMSLP](https://imslp.org/wiki/Morceaux_de_fantaisie,_Op.3_(Rachmaninoff,_Sergei)) |
| 122 | Distinctive | Rachmaninoff (1943) | Moment musical in D♭, Op.16 No.5 | 1897 [M] | safe | [checked] ABRSM 2025-26 G8 List B | layered texture, pedal (k-tex, k-pedal) | ~40 [M] | manual entry from PD edition: Gutheil 1897 scan — [IMSLP](https://imslp.org/wiki/Moments_musicaux,_Op.16_(Rachmaninoff,_Sergei)) |
| 123 | Distinctive | Debussy (1918) | Rêverie | 1891 [M] | safe | [checked] ABRSM 2025-26 G8 List C; pub. year [memory] | melody over arpeggios, pedal (k-pedal, control) | ~100 [M] | manual entry from PD edition: Choudens/Fromont pre-1930 scan — [IMSLP](https://imslp.org/wiki/R%C3%AAverie,_CD_76_(Debussy,_Claude)) |
| 124 | Distinctive | Grieg (1907) | Wedding Day at Troldhaugen, Op.65 No.6 | 1896 [M] | safe | [memory] popular recital piece | marcato chords, leaps, voicing (advanced L5, control) | ~180 [M] | Mutopia: [troldhaugen.ly](https://www.mutopiaproject.org/ftp/GriegE/O65/troldhaugen/troldhaugen.ly) (27K) + [troldhaugen.mid](https://www.mutopiaproject.org/ftp/GriegE/O65/troldhaugen/troldhaugen.mid) (34K); licence on page: **Public Domain** |

## 3. Études track (parallel, mapped to technique families)

Each étude becomes a "transfer form" item of the family it trains, as proposed in the research doc §6. All composers
died before 1955, and every set was published in the 19th century [M].

| Levels | Composer (d.) | Set | 1st pub. | Trains (app family) | Candidate source |
|---|---|---|---|---|---|
| 0–1 | Czerny (1857) | Op.599 Erster Wiener Lehrmeister: selected nos. | 1836 [M] | five-finger, thumb-under, scales (k-first, fingers L1, scales) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/Erster_Wiener_Lehrmeister_im_Pianoforte-Spiel,_Op.599_(Czerny,_Carl)) |
| 0–2 | Czerny (1857) | Op.821 160 Eight-Measure Exercises: Nos.1–19 | 1850 [M] | short velocity/finger cells (fingers, scales) | Mutopia: [Czerny_Op_821_No_001.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_001/Czerny_Op_821_No_001.ly) (3.4K) + [Czerny_Op_821_No_001.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_001/Czerny_Op_821_No_001.mid) (1.6K); licence on page: **Public Domain** — first file of the set; full set in the download list |
| 1–3 | Czerny (1857) | Op.840 50 Melodische Übungsstücke: Nos.1–10 | 1850 [M] | melody + accompaniment studies (control L7–8, accomp) | Mutopia: [op840-1-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-1/op840-1-lys.zip) (5.0K) + [op840-1.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-1/op840-1.mid) (4.1K); licence on page: **Public Domain** — first file of the set; full set in the download list |
| 1–4 | Czerny (1857) | Op.139 100 Übungsstücke (selection) | 1833 [M] | scales, broken chords (scales, arpeggios) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/100_%C3%9Cbungsst%C3%BCcke,_Op.139_(Czerny,_Carl)) |
| 1–3 | Lemoine (1854) | Op.37 Études enfantines (selection) | 1840 [M] | velocity in five-finger position, staccato (fingers, control L2) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/%C3%89tudes_enfantines,_Op.37_(Lemoine,_Henry)) |
| 1–3 | Duvernoy (1880) | Op.176 École primaire: selection | 1860 [M] | legato/staccato, hand independence (fingers, k-indep) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/%C3%89cole_primaire,_Op.176_(Duvernoy,_Jean-Baptiste)) |
| 2–4 | Burgmüller (1874) | Op.100 25 études faciles: Nos.1–18 on Mutopia (PD); 19–25 manual | 1851 [M] | each étude has a named focus (scales, thirds, crossing, staccato) | Mutopia: [25EF-01.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-01/25EF-01.ly) (3.5K) + [25EF-01.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-01/25EF-01.mid) (2.5K); licence on page: **Public Domain** — first file of the set; full set in the download list |
| 3–5 | Duvernoy (1880) | Op.120 École du mécanisme (15 études) | 1860 [M] | velocity, evenness (fingers, scales) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/%C3%89cole_du_m%C3%A9canisme,_Op.120_(Duvernoy,_Jean-Baptiste)) |
| 3–5 | Heller (1888) | Op.45 25 Études mélodiques (No.2 on ABRSM 2025-26 G4 [checked]) | 1844 [M] | expressive études: voicing, phrasing (control, k-indep) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/25_Etudes_m%C3%A9lodiques,_Op.45_(Heller,_Stephen)) |
| 4–6 | Heller (1888) | Op.46 30 Études progressives (No.7 on ABRSM 2025-26 G5 [checked]) | 1844 [M] | arpeggio and melodic études (arpeggios, control) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/30_Etudes_progressives,_Op.46_(Heller,_Stephen)) |
| 4–6 | Heller (1888) | Op.47 25 Études (rhythm and expression) (No.15 on ABRSM 2025-26 G5 [checked]) | 1849 [V IMSLP: Schlesinger, plate S.3535; corrected 2026-12-18, was 1844] | rhythm and expression (k-rhythm, control) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/25_Etudes,_Op.47_(Heller,_Stephen)) |
| 4–6 | Burgmüller (1874) | Op.105 12 Études brillantes et mélodiques | 1854 [M] | brilliance at moderate tempo (scales, arpeggios) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/12_%C3%89tudes,_Op.105_(Burgm%C3%BCller,_Friedrich)) |
| 5–7 | Burgmüller (1874) | Op.109 18 Études caractéristiques (No.10 on ABRSM 2025-26 G6 [checked]) | 1858 [M] | velocity, tremolo, legato (fingers, scales, advanced) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/18_%C3%89tudes,_Op.109_(Burgm%C3%BCller,_Friedrich)) |
| 5–7 | Czerny (1857) | Op.849 30 Études de mécanisme | 1856 [M] | scales/arpeggios at speed (scales, arpeggios, k-hlfast) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/30_%C3%89tudes_de_m%C3%A9canisme,_Op.849_(Czerny,_Carl)) |
| 6–8 | Czerny (1857) | Op.299 Die Schule der Geläufigkeit (40 études) | 1833 [M] | velocity: scales, broken chords, thumb-under at tempo | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/Die_Schule_der_Gel%C3%A4ufigkeit,_Op.299_(Czerny,_Carl)) |
| 7–8+ | Cramer (sel. Bülow) (1858) | 60 Selected Studies (selection) | 1804 [M] | evenness, voice independence (k-indep, fingers) | manual entry from PD edition: enter notes from the 1804–10 original; Bülow (1868) adds an editorial layer — [IMSLP](https://imslp.org/wiki/60_Studies_selected_by_B%C3%BClow_(Cramer,_Johann_Baptist)) |
| 8+ | Czerny (1857) | Op.740 Die Kunst der Fingerfertigkeit (50 études) | 1844 [M] | virtuoso velocity (fingers, scales, octaves) | manual entry from PD edition: 19th-c. edition — [IMSLP](https://imslp.org/wiki/Die_Kunst_der_Fingerfertigkeit,_Op.740_(Czerny,_Carl)) |
| all | Brahms (1897) | 51 Exercises, WoO 6 | 1893 [M] | held notes + moving fingers, thumb crossings, double notes (k-indep, advanced L4, fingers) | manual entry from PD edition: Simrock 1893 first edition scan — [IMSLP](https://imslp.org/wiki/51_Exercises,_WoO_6_(Brahms,_Johannes)) |
| all | Hanon (1900) | The Virtuoso Pianist (Part I Nos.1–20, then II–III) | 1873 [M] | finger independence, scales, arpeggios, repeated notes (fingers hanon-style, scales, arpeggios) | manual entry from PD edition: 1873 first edition / Schirmer 1900 scan (Mutopia Part I is CC BY-SA) — [IMSLP](https://imslp.org/wiki/The_Virtuoso_Pianist_(Hanon,_Charles-Louis)) |
| 8+ | Chopin (1849) | Études Op.10 Nos.1, 2, 5, 9, 12 and Op.25 Nos.1, 2 (Mutopia PD) | 1833 [M] | arpeggio extension, chromatic weak fingers, black-key velocity, LH velocity (arpeggios, fingers, scales) | Mutopia: [chp-10-01-lys.zip](https://www.mutopiaproject.org/ftp/ChopinFF/O10/chp-10-01/chp-10-01-lys.zip) (25K) + [chp-10-01.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O10/chp-10-01/chp-10-01.mid) (18K); licence on page: **Public Domain** — first file of the set; full set in the download list |

Notes on études:
- Op.100 Nos.1–18 are in the piece tables too. The étude track reuses the same files.
- Hanon and Brahms WoO 6 are pattern books. The app's own generated drills (fingers / `hanon-style`, `held`) already
  cover their content, so enter only a few model exercises for the "real étude" label.
- Cramer: enter from the original editions. Bülow's 1868 selection adds fingering and commentary, which is still PD
  (Bülow d.1894) but is an editorial layer we do not need.

## 4. Rights notes on included rows

- **Bartók *For Children*:** use only the **1909–10 Rozsnyai first edition**. The 1946 revision (Boosey) is protected,
  and it renumbers volume 2. ABRSM 2025–26 cites the revised numbering (Vol.2 Nos.2, 3, 7 at G2–3), so map those pieces
  to their 1909 numbers before entry.
- **Rows marked "(verify 1st-print year)":** Beethoven Anh.5 sonatinas, Haydn Hob.XVI:1 and XVI:G1, Mozart K.15a
  (Schünemann 1909 [M]) and Liszt S.238. They are very likely printed before 1930, but I did not confirm it.
  - If any turns out to have been **first published 1978–2002**, US §303(a) protects it until the end of 2047. Then it
    moves to §5.
- **Mozart K.1a/K.2/K.3:** first printed in Nissen's 1828 biography [memory].
- **Scarlatti:** complete Longo edition 1906–08, so every sonata was in print by then.
- **Editorial layer:** enter notes only. No fingering, pedalling or realised ornaments from any modern edition.
  - IMSLP scans of pre-1930 editions are fine as the note source.
  - Our own fingering goes on top.

## 5. Excluded for rights doubt (listed for the owner, not in the tables)

| Piece | Why it is doubtful | What would clear it |
|---|---|---|
| Chopin, Waltz in A minor, B.150 (KK IVb/11): ABRSM 2025–26 G6 [checked] | First published 1955 (La Revue musicale) [memory]. The US status of a 1955 first publication is unclear (renewal / URAA restoration) | US Copyright Office renewal search, or a lawyer's view |
| L. Mozart, Minuet in F (Nannerl-Notenbuch No.6): ABRSM G1 [checked] | First-publication year of the Nannerl book's Leopold pieces is unknown (the manuscript dates from 1759; a complete edition may be 20th-century) | Find the first printed edition and its year |
| attrib. L. Mozart, Bourlesq and Angloise (Notebook for Wolfgang): ABRSM G2/G3 [checked] | The Wolfgang Notebook is attribution-doubtful and may first have been published in the 1950s [memory] | As above |
| Bartók For Children pieces **in the 1946 revised version** | The revision is protected; only the 1909–10 text is PD | Use the 1909 text (see §4) |
| Granados, *Cuentos de la juventud*, Op.1 (Dedicatoria G4, La huérfana G5) [checked] | Granados d.1916 is fine, but the first-print year was not confirmed | Confirm a pre-1930 print, then add at L4–L5 |
| Hensel: Bagatelle in F, Andante cantabile in D♭ (ABRSM G6/G8) | Several Hensel piano works were first printed late in the 20th century (§303 trap) [memory] | Per-piece first-print check. Op.4/2 Mélodie (1846) is probably fine |
| Bonis (d.1937): *Il pleut*, Interlude, Douce amie | Life + 70 is fine, but some works were published posthumously [memory] | Per-piece first-print check |
| Maykapar (d.1938), At the Smithy Op.8 No.5 (ABRSM G4) | Probably fine (Op.8 c.1900s [M]); not checked | Confirm the Jurgenson date, then add at L4 |
| Turina (d.1949), *Miniaturas* Op.52 (ABRSM G7) | Published c.1930–31 [M], on the US 1930 edge | Confirm the year; exclude if after 1930 |

**Not PD under our rule** (do not add):
- Composers who died after 1955: Kabalevsky, Khachaturian, Prokofiev (Op.65), Shostakovich, Glière (d.1956),
  Grechaninov (d.1956), Villa-Lobos, Ginastera, Mompou, Ibert, Tailleferre, Ireland, Gillock, Pärt and all living
  composers.
- Bartók *Mikrokosmos*: first published 1940.
- These fill much of ABRSM's lists B/C, which is why our library leans on lists A/B and the older canon.

## 6. Download list (one approval step)

**What the approval covers**
- **230 files** from www.mutopiaproject.org: 115 LilyPond sources (.ly or -lys.zip) + 115 MIDI (.mid or -mids.zip).
- **Total about 1.9 MB** (sizes as shown in Mutopia's FTP folder indexes on 2026-12-01).
- **Every file's listing states "Public Domain".** None is CC BY or CC BY-SA.
- The 115 sources cover:
  - the 63 clean piece rows;
  - the 6 extra Mozart K.331 variations;
  - Pathétique III;
  - the étude sets (Czerny Op.821 Nos.1–19 and Op.840 Nos.1–10, Burgmüller Op.100 Nos.1–18 including the 9 already in
    the piece tables, and Chopin Études Op.10/1, 2, 5, 9, 12 and Op.25/1, 2).

**After download (suggested)**
1. Keep the files outside `src/` as source material.
2. Convert the .ly to our format with a script.
3. Check every bar against a pre-1930 scan before shipping.
4. Store `source`, `licence: 'Public Domain'`, `edition` and `checked` per piece, as `classicalPD.ts` does today.

**MIDI files:** useful as a cross-check of the note conversion. Do not ship them as audio.

**Manual-entry rows** need no download approval for note data: IMSLP scans are only read on screen. Downloading the PDF
scans would be a separate approval, listed per piece on request.


**A. Piece library, Level 0**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [BeethovenLv/ode/ode.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/ode/ode.ly) | 2.8K | [ode.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/ode/ode.mid) | 2.1K | Public Domain |

**A. Piece library, Level 1**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [BachJS/BWVAnh114/anna-magdalena-04/anna-magdalena-04.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04/anna-magdalena-04.ly) | 3.8K | [anna-magdalena-04.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04/anna-magdalena-04.mid) | 1.9K | Public Domain |
| [BachJS/BWVAnh115/anna-magdalena-05/anna-magdalena-05.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh115/anna-magdalena-05/anna-magdalena-05.ly) | 3.3K | [anna-magdalena-05.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh115/anna-magdalena-05/anna-magdalena-05.mid) | 1.9K | Public Domain |
| [BachJS/BWVAnh113/anna-magdalena-03/anna-magdalena-03.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh113/anna-magdalena-03/anna-magdalena-03.ly) | 3.0K | [anna-magdalena-03.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh113/anna-magdalena-03/anna-magdalena-03.mid) | 2.4K | Public Domain |
| [BachJS/BWVAnh126/anna-magdalena-22/anna-magdalena-22.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh126/anna-magdalena-22/anna-magdalena-22.ly) | 2.8K | [anna-magdalena-22.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh126/anna-magdalena-22/anna-magdalena-22.mid) | 1.6K | Public Domain |
| [MozartWA/KV2/menuet_k2/menuet_k2.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV2/menuet_k2/menuet_k2.ly) | 4.8K | [menuet_k2.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV2/menuet_k2/menuet_k2.mid) | 1.4K | Public Domain |

**A. Piece library, Level 2**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [BurgmullerJFF/O100/25EF-01/25EF-01.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-01/25EF-01.ly) | 3.5K | [25EF-01.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-01/25EF-01.mid) | 2.5K | Public Domain |
| [BurgmullerJFF/O100/25EF-02/25EF-02.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-02/25EF-02.ly) | 3.8K | [25EF-02.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-02/25EF-02.mid) | 2.6K | Public Domain |
| [BurgmullerJFF/O100/25EF-03/25EF-03.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-03/25EF-03.ly) | 4.0K | [25EF-03.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-03/25EF-03.mid) | 3.3K | Public Domain |
| [BurgmullerJFF/O100/25EF-05/25EF-05.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-05/25EF-05.ly) | 3.2K | [25EF-05.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-05/25EF-05.mid) | 2.1K | Public Domain |
| [TchaikovskyPI/O39/01MorningPrayer/01MorningPrayer.ly](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/01MorningPrayer/01MorningPrayer.ly) | 4.5K | [01MorningPrayer.mid](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/01MorningPrayer/01MorningPrayer.mid) | 2.6K | Public Domain |
| [TchaikovskyPI/O39/05MarchOfTheWoodenSoldiers/05MarchOfTheWoodenSoldiers.ly](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/05MarchOfTheWoodenSoldiers/05MarchOfTheWoodenSoldiers.ly) | 3.6K | [05MarchOfTheWoodenSoldiers.mid](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/05MarchOfTheWoodenSoldiers/05MarchOfTheWoodenSoldiers.mid) | 2.9K | Public Domain |
| [BachJS/BWVAnh119/BWV-119/BWV-119.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh119/BWV-119/BWV-119.ly) | 3.5K | [BWV-119.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh119/BWV-119/BWV-119.mid) | 1.4K | Public Domain |
| [BachJS/BWVAnh120/BWV-120/BWV-120.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh120/BWV-120/BWV-120.ly) | 4.2K | [BWV-120.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh120/BWV-120/BWV-120.mid) | 1.6K | Public Domain |
| [BachJS/BWVAnh121/BWV-121/BWV-121.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh121/BWV-121/BWV-121.ly) | 4.2K | [BWV-121.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh121/BWV-121/BWV-121.mid) | 1.5K | Public Domain |

**A. Piece library, Level 3**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [ClementiM/O36/sonatina-1/sonatina-1.ly](https://www.mutopiaproject.org/ftp/ClementiM/O36/sonatina-1/sonatina-1.ly) | 12K | [sonatina-1-mids.zip](https://www.mutopiaproject.org/ftp/ClementiM/O36/sonatina-1/sonatina-1-mids.zip) | 2.5K | Public Domain |
| [TchaikovskyPI/O39/16OldFrenchSong/16OldFrenchSong.ly](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/16OldFrenchSong/16OldFrenchSong.ly) | 5.6K | [16OldFrenchSong.mid](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/16OldFrenchSong/16OldFrenchSong.mid) | 1.9K | Public Domain |
| [BachJS/BWV926/bach-praeludium-02/bach-praeludium-02.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV926/bach-praeludium-02/bach-praeludium-02.ly) | 5.2K | [bach-praeludium-02.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV926/bach-praeludium-02/bach-praeludium-02.mid) | 3.8K | Public Domain |
| [BurgmullerJFF/O100/25EF-06/25EF-06.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-06/25EF-06.ly) | 3.2K | [25EF-06.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-06/25EF-06.mid) | 2.1K | Public Domain |
| [BurgmullerJFF/O100/25EF-11/25EF-11.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-11/25EF-11.ly) | 3.9K | [25EF-11.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-11/25EF-11.mid) | 2.4K | Public Domain |
| [KuhlauF/O20/sonatine-1-rondo/sonatine-1-rondo.ly](https://www.mutopiaproject.org/ftp/KuhlauF/O20/sonatine-1-rondo/sonatine-1-rondo.ly) | 10K | [sonatine-1-rondo.mid](https://www.mutopiaproject.org/ftp/KuhlauF/O20/sonatine-1-rondo/sonatine-1-rondo.mid) | 15K | Public Domain |

**A. Piece library, Level 4**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [BurgmullerJFF/O100/25EF-15/25EF-15.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-15/25EF-15.ly) | 6.0K | [25EF-15.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-15/25EF-15.mid) | 6.7K | Public Domain |
| [BurgmullerJFF/O100/25EF-09/25EF-09.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-09/25EF-09.ly) | 5.4K | [25EF-09.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-09/25EF-09.mid) | 5.0K | Public Domain |
| [BurgmullerJFF/O100/25EF-18/25EF-18.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-18/25EF-18.ly) | 3.9K | [25EF-18.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-18/25EF-18.mid) | 2.9K | Public Domain |
| [BachJS/BWV928/bach-praeludium-10/bach-praeludium-10.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV928/bach-praeludium-10/bach-praeludium-10.ly) | 5.5K | [bach-praeludium-10.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV928/bach-praeludium-10/bach-praeludium-10.mid) | 5.4K | Public Domain |
| [KuhlauF/O20/sonatine-1-allegro/sonatine-1-allegro.ly](https://www.mutopiaproject.org/ftp/KuhlauF/O20/sonatine-1-allegro/sonatine-1-allegro.ly) | 6.2K | [sonatine-1-allegro.mid](https://www.mutopiaproject.org/ftp/KuhlauF/O20/sonatine-1-allegro/sonatine-1-allegro.mid) | 9.3K | Public Domain |

**A. Piece library, Level 5**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [BachJS/BWV779/bach-invention-08/bach-invention-08.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV779/bach-invention-08/bach-invention-08.ly) | 5.8K | [bach-invention-08.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV779/bach-invention-08/bach-invention-08.mid) | 5.0K | Public Domain |
| [BachJS/BWV775/bach-invention-04/bach-invention-04.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV775/bach-invention-04/bach-invention-04.ly) | 5.7K | [bach-invention-04.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV775/bach-invention-04/bach-invention-04.mid) | 3.7K | Public Domain |
| [BachJS/BWV784/bach-invention-13/bach-invention-13.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV784/bach-invention-13/bach-invention-13.ly) | 5.7K | [bach-invention-13.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV784/bach-invention-13/bach-invention-13.mid) | 4.7K | Public Domain |
| [SchumannR/O15/SchumannOp15No01/SchumannOp15No01.ly](https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No01/SchumannOp15No01.ly) | 9.1K | [SchumannOp15No01.mid](https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No01/SchumannOp15No01.mid) | 2.2K | Public Domain |
| [SatieE/gymnopedie_1/gymnopedie_1.ly](https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_1/gymnopedie_1.ly) | 5.5K | [gymnopedie_1.mid](https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_1/gymnopedie_1.mid) | 2.8K | Public Domain |
| [ChopinFF/O28/Chop-28-7/Chop-28-7-lys.zip](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-7/Chop-28-7-lys.zip) | 3.4K | [Chop-28-7.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-7/Chop-28-7.mid) | 1.7K | Public Domain |
| [ChopinFF/O28/Chop-28-4/Chop-28-4.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-4/Chop-28-4.ly) | 9.1K | [Chop-28-4.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-4/Chop-28-4.mid) | 5.3K | Public Domain |
| [ChopinFF/O28/Chop-28-20/Chop-28-20.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-20/Chop-28-20.ly) | 7.3K | [Chop-28-20.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-20/Chop-28-20.mid) | 2.6K | Public Domain |

**A. Piece library, Level 6**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.ly) | 8.6K | [fur_Elise_WoO59.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.mid) | 7.4K | Public Domain |
| [ChopinFF/O69/w10-h-moll-cfi/w10-h-moll-cfi.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O69/w10-h-moll-cfi/w10-h-moll-cfi.ly) | 37K | [w10-h-moll-cfi.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O69/w10-h-moll-cfi/w10-h-moll-cfi.mid) | 16K | Public Domain |
| [SchubertF/D780/MomentsNo3/MomentsNo3.ly](https://www.mutopiaproject.org/ftp/SchubertF/D780/MomentsNo3/MomentsNo3.ly) | 9.1K | [MomentsNo3.mid](https://www.mutopiaproject.org/ftp/SchubertF/D780/MomentsNo3/MomentsNo3.mid) | 8.9K | Public Domain |
| [BachJS/BWV785/bach-invention-14/bach-invention-14.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV785/bach-invention-14/bach-invention-14.ly) | 6.3K | [bach-invention-14.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV785/bach-invention-14/bach-invention-14.mid) | 4.9K | Public Domain |
| [Mendelssohn-BartholdyF/O30/LiederOhneWorte_-_Op30_No6/LiederOhneWorte_-_Op30_No6.ly](https://www.mutopiaproject.org/ftp/Mendelssohn-BartholdyF/O30/LiederOhneWorte_-_Op30_No6/LiederOhneWorte_-_Op30_No6.ly) | 8.8K | [LiederOhneWorte_-_Op30_No6.mid](https://www.mutopiaproject.org/ftp/Mendelssohn-BartholdyF/O30/LiederOhneWorte_-_Op30_No6/LiederOhneWorte_-_Op30_No6.mid) | 5.6K | Public Domain |
| [SchumannR/O15/SchumannOp15No07/SchumannOp15No07.ly](https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No07/SchumannOp15No07.ly) | 10K | [SchumannOp15No07.mid](https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No07/SchumannOp15No07.mid) | 3.6K | Public Domain |
| [BeethovenLv/O49/LVB_Sonate_49no2_1/LVB_Sonate_49no2_1.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/O49/LVB_Sonate_49no2_1/LVB_Sonate_49no2_1.ly) | 11K | [LVB_Sonate_49no2_1.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/O49/LVB_Sonate_49no2_1/LVB_Sonate_49no2_1.mid) | 15K | Public Domain |
| [JoplinS/entertainer/entertainer.ly](https://www.mutopiaproject.org/ftp/JoplinS/entertainer/entertainer.ly) | 11K | [entertainer.mid](https://www.mutopiaproject.org/ftp/JoplinS/entertainer/entertainer.mid) | 22K | Public Domain |

**A. Piece library, Level 7**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [MozartWA/KV574/k574/k574.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV574/k574/k574.ly) | 5.6K | [k574.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV574/k574/k574.mid) | 4.1K | Public Domain |
| [RameauJP/sauvages/sauvages.ly](https://www.mutopiaproject.org/ftp/RameauJP/sauvages/sauvages.ly) | 6.0K | [sauvages.mid](https://www.mutopiaproject.org/ftp/RameauJP/sauvages/sauvages.mid) | 7.0K | Public Domain |
| [DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1.ly](https://www.mutopiaproject.org/ftp/DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1.ly) | 16K | [debussy_Arabesque_1.mid](https://www.mutopiaproject.org/ftp/DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1.mid) | 13K | Public Domain |
| [BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.ly) | 6.3K | [wtk1-prelude1.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.mid) | 4.6K | Public Domain |
| [BachJS/BWV847/bwv847a/bwv847a.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV847/bwv847a/bwv847a.ly) | 7.4K | [bwv847a.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV847/bwv847a/bwv847a.mid) | 8.9K | Public Domain |
| [ChopinFF/O28/Chop-28-15/Chop-28-15-lys.zip](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-15/Chop-28-15-lys.zip) | 8.3K | [Chop-28-15.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-15/Chop-28-15.mid) | 14K | Public Domain |
| [GriegE/O54/Troldtog/Troldtog.ly](https://www.mutopiaproject.org/ftp/GriegE/O54/Troldtog/Troldtog.ly) | 25K | [Troldtog.mid](https://www.mutopiaproject.org/ftp/GriegE/O54/Troldtog/Troldtog.mid) | 19K | Public Domain |

**A. Piece library, Level 8**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [BeethovenLv/O13/pathetique-2/pathetique-2.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-2/pathetique-2.ly) | 17K | [pathetique-2.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-2/pathetique-2.mid) | 13K | Public Domain |
| [SchubertF/D935/SchubertF-D935-2-Impromptu/SchubertF-D935-2-Impromptu.ly](https://www.mutopiaproject.org/ftp/SchubertF/D935/SchubertF-D935-2-Impromptu/SchubertF-D935-2-Impromptu.ly) | 36K | [SchubertF-D935-2-Impromptu.mid](https://www.mutopiaproject.org/ftp/SchubertF/D935/SchubertF-D935-2-Impromptu/SchubertF-D935-2-Impromptu.mid) | 27K | Public Domain |
| [SchumannR/O28/romanze-op28-2/romanze-op28-2-lys.zip](https://www.mutopiaproject.org/ftp/SchumannR/O28/romanze-op28-2/romanze-op28-2-lys.zip) | 6.0K | [romanze-op28-2.mid](https://www.mutopiaproject.org/ftp/SchumannR/O28/romanze-op28-2/romanze-op28-2.mid) | 6.4K | Public Domain |
| [TchaikovskyPI/O37/Tschaikowsky-op37.1/Tschaikowsky-op37.1.ly](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O37/Tschaikowsky-op37.1/Tschaikowsky-op37.1.ly) | 17K | [Tschaikowsky-op37.1.mid](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O37/Tschaikowsky-op37.1/Tschaikowsky-op37.1.mid) | 13K | Public Domain |
| [JoplinS/maple/maple.ly](https://www.mutopiaproject.org/ftp/JoplinS/maple/maple.ly) | 10K | [maple.mid](https://www.mutopiaproject.org/ftp/JoplinS/maple/maple.mid) | 21K | Public Domain |
| [MozartWA/KV331/KV331_3_RondoAllaTurca/KV331_3_RondoAllaTurca-lys.zip](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_3_RondoAllaTurca/KV331_3_RondoAllaTurca-lys.zip) | 3.6K | [KV331_3_RondoAllaTurca.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_3_RondoAllaTurca/KV331_3_RondoAllaTurca.mid) | 13K | Public Domain |
| [MozartWA/KV331/KV331_1_1_tema/KV331_1_1_tema.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_1_tema/KV331_1_1_tema.ly) | 5.0K | [KV331_1_1_tema.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_1_tema/KV331_1_1_tema.mid) | 4.5K | Public Domain |
| [BachJS/BWV826/2-Partita/2-Partita-lys.zip](https://www.mutopiaproject.org/ftp/BachJS/BWV826/2-Partita/2-Partita-lys.zip) | 10K | [2-Partita-mids.zip](https://www.mutopiaproject.org/ftp/BachJS/BWV826/2-Partita/2-Partita-mids.zip) | 5.3K | Public Domain |
| [BeethovenLv/O13/pathetique-1/pathetique-1.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-1/pathetique-1.ly) | 31K | [pathetique-1.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-1/pathetique-1.mid) | 37K | Public Domain |
| [ChopinFF/O66/chopin_fantaisie-impromptu/chopin_fantaisie-impromptu.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O66/chopin_fantaisie-impromptu/chopin_fantaisie-impromptu.ly) | 15K | [chopin_fantaisie-impromptu.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O66/chopin_fantaisie-impromptu/chopin_fantaisie-impromptu.mid) | 30K | Public Domain |
| [DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.ly](https://www.mutopiaproject.org/ftp/DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.ly) | 18K | [debussy_Ste_Bergamesq_Clair.mid](https://www.mutopiaproject.org/ftp/DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.mid) | 12K | Public Domain |
| [SchubertF/D899/SchubertF-D899-3-Impromptu/SchubertF-D899-3-Impromptu.ly](https://www.mutopiaproject.org/ftp/SchubertF/D899/SchubertF-D899-3-Impromptu/SchubertF-D899-3-Impromptu.ly) | 48K | [SchubertF-D899-3-Impromptu.mid](https://www.mutopiaproject.org/ftp/SchubertF/D899/SchubertF-D899-3-Impromptu/SchubertF-D899-3-Impromptu.mid) | 40K | Public Domain |
| [BrahmsJ/O118/intermezzo/intermezzo.ly](https://www.mutopiaproject.org/ftp/BrahmsJ/O118/intermezzo/intermezzo.ly) | 23K | [intermezzo.mid](https://www.mutopiaproject.org/ftp/BrahmsJ/O118/intermezzo/intermezzo.mid) | 14K | Public Domain |
| [GriegE/O65/troldhaugen/troldhaugen.ly](https://www.mutopiaproject.org/ftp/GriegE/O65/troldhaugen/troldhaugen.ly) | 27K | [troldhaugen.mid](https://www.mutopiaproject.org/ftp/GriegE/O65/troldhaugen/troldhaugen.mid) | 34K | Public Domain |

**B. Études and multi-file sets**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [BurgmullerJFF/O100/25EF-04/25EF-04.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-04/25EF-04.ly) | 4.2K | [25EF-04.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-04/25EF-04.mid) | 3.8K | Public Domain |
| [BurgmullerJFF/O100/25EF-07/25EF-07.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-07/25EF-07.ly) | 3.9K | [25EF-07.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-07/25EF-07.mid) | 2.2K | Public Domain |
| [BurgmullerJFF/O100/25EF-08/25EF-08.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-08/25EF-08.ly) | 3.7K | [25EF-08.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-08/25EF-08.mid) | 2.9K | Public Domain |
| [BurgmullerJFF/O100/25EF-10/25EF-10.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-10/25EF-10.ly) | 3.7K | [25EF-10.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-10/25EF-10.mid) | 2.7K | Public Domain |
| [BurgmullerJFF/O100/25EF-12/25EF-12.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-12/25EF-12.ly) | 5.2K | [25EF-12.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-12/25EF-12.mid) | 5.8K | Public Domain |
| [BurgmullerJFF/O100/25EF-13/25EF-13.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-13/25EF-13.ly) | 4.0K | [25EF-13.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-13/25EF-13.mid) | 2.7K | Public Domain |
| [BurgmullerJFF/O100/25EF-14/25EF-14.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-14/25EF-14.ly) | 5.0K | [25EF-14.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-14/25EF-14.mid) | 3.2K | Public Domain |
| [BurgmullerJFF/O100/25EF-16/25EF-16.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-16/25EF-16.ly) | 3.9K | [25EF-16.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-16/25EF-16.mid) | 2.5K | Public Domain |
| [BurgmullerJFF/O100/25EF-17/25EF-17.ly](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-17/25EF-17.ly) | 3.8K | [25EF-17.mid](https://www.mutopiaproject.org/ftp/BurgmullerJFF/O100/25EF-17/25EF-17.mid) | 2.6K | Public Domain |
| [ChopinFF/O10/10-02-i/10-02-i.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O10/10-02-i/10-02-i.ly) | 35K | [10-02-i.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O10/10-02-i/10-02-i.mid) | 12K | Public Domain |
| [ChopinFF/O10/chopin-op-10-09-wfi/chopin-op-10-09-wfi.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O10/chopin-op-10-09-wfi/chopin-op-10-09-wfi.ly) | 35K | [chopin-op-10-09-wfi.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O10/chopin-op-10-09-wfi/chopin-op-10-09-wfi.mid) | 11K | Public Domain |
| [ChopinFF/O10/chp-10-01/chp-10-01-lys.zip](https://www.mutopiaproject.org/ftp/ChopinFF/O10/chp-10-01/chp-10-01-lys.zip) | 25K | [chp-10-01.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O10/chp-10-01/chp-10-01.mid) | 18K | Public Domain |
| [ChopinFF/O10/chp-10-05/chp-10-05-lys.zip](https://www.mutopiaproject.org/ftp/ChopinFF/O10/chp-10-05/chp-10-05-lys.zip) | 27K | [chp-10-05.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O10/chp-10-05/chp-10-05.mid) | 19K | Public Domain |
| [ChopinFF/O10/op-10-12-wfi/op-10-12-wfi.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O10/op-10-12-wfi/op-10-12-wfi.ly) | 33K | [op-10-12-wfi.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O10/op-10-12-wfi/op-10-12-wfi.mid) | 20K | Public Domain |
| [ChopinFF/O25/PS-chopin-25-02/PS-chopin-25-02-lys.zip](https://www.mutopiaproject.org/ftp/ChopinFF/O25/PS-chopin-25-02/PS-chopin-25-02-lys.zip) | 35K | [PS-chopin-25-02.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O25/PS-chopin-25-02/PS-chopin-25-02.mid) | 12K | Public Domain |
| [ChopinFF/O25/chopin-op-25-01/chopin-op-25-01.ly](https://www.mutopiaproject.org/ftp/ChopinFF/O25/chopin-op-25-01/chopin-op-25-01.ly) | 39K | [chopin-op-25-01.mid](https://www.mutopiaproject.org/ftp/ChopinFF/O25/chopin-op-25-01/chopin-op-25-01.mid) | 19K | Public Domain |
| [CzernyC/O840/op840-1/op840-1-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-1/op840-1-lys.zip) | 5.0K | [op840-1.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-1/op840-1.mid) | 4.1K | Public Domain |
| [CzernyC/O840/op840-10/op840-10-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-10/op840-10-lys.zip) | 5.7K | [op840-10.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-10/op840-10.mid) | 5.7K | Public Domain |
| [CzernyC/O840/op840-2/op840-2-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-2/op840-2-lys.zip) | 5.2K | [op840-2.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-2/op840-2.mid) | 4.4K | Public Domain |
| [CzernyC/O840/op840-3/op840-3-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-3/op840-3-lys.zip) | 5.2K | [op840-3.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-3/op840-3.mid) | 3.6K | Public Domain |
| [CzernyC/O840/op840-4/op840-4-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-4/op840-4-lys.zip) | 5.2K | [op840-4.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-4/op840-4.mid) | 5.1K | Public Domain |
| [CzernyC/O840/op840-5/op840-5-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-5/op840-5-lys.zip) | 5.5K | [op840-5.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-5/op840-5.mid) | 5.0K | Public Domain |
| [CzernyC/O840/op840-6/op840-6-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-6/op840-6-lys.zip) | 5.9K | [op840-6.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-6/op840-6.mid) | 4.7K | Public Domain |
| [CzernyC/O840/op840-7/op840-7-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-7/op840-7-lys.zip) | 6.2K | [op840-7.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-7/op840-7.mid) | 4.9K | Public Domain |
| [CzernyC/O840/op840-8/op840-8-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-8/op840-8-lys.zip) | 5.1K | [op840-8.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-8/op840-8.mid) | 3.4K | Public Domain |
| [CzernyC/O840/op840-9/op840-9-lys.zip](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-9/op840-9-lys.zip) | 5.7K | [op840-9.mid](https://www.mutopiaproject.org/ftp/CzernyC/O840/op840-9/op840-9.mid) | 4.6K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_001/Czerny_Op_821_No_001.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_001/Czerny_Op_821_No_001.ly) | 3.4K | [Czerny_Op_821_No_001.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_001/Czerny_Op_821_No_001.mid) | 1.6K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_002/Czerny_Op_821_No_002.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_002/Czerny_Op_821_No_002.ly) | 3.1K | [Czerny_Op_821_No_002.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_002/Czerny_Op_821_No_002.mid) | 1.2K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_003/Czerny_Op_821_No_003.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_003/Czerny_Op_821_No_003.ly) | 4.5K | [Czerny_Op_821_No_003.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_003/Czerny_Op_821_No_003.mid) | 2.2K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_004/Czerny_Op_821_No_004.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_004/Czerny_Op_821_No_004.ly) | 4.2K | [Czerny_Op_821_No_004.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_004/Czerny_Op_821_No_004.mid) | 1.5K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_005/Czerny_Op_821_No_005.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_005/Czerny_Op_821_No_005.ly) | 4.5K | [Czerny_Op_821_No_005.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_005/Czerny_Op_821_No_005.mid) | 1.4K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_006/Czerny_Op_821_No_006.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_006/Czerny_Op_821_No_006.ly) | 4.3K | [Czerny_Op_821_No_006.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_006/Czerny_Op_821_No_006.mid) | 1.8K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_007/Czerny_Op_821_No_007.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_007/Czerny_Op_821_No_007.ly) | 4.8K | [Czerny_Op_821_No_007.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_007/Czerny_Op_821_No_007.mid) | 1.2K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_008/Czerny_Op_821_No_008.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_008/Czerny_Op_821_No_008.ly) | 4.2K | [Czerny_Op_821_No_008.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_008/Czerny_Op_821_No_008.mid) | 1.4K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_009/Czerny_Op_821_No_009.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_009/Czerny_Op_821_No_009.ly) | 3.9K | [Czerny_Op_821_No_009.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_009/Czerny_Op_821_No_009.mid) | 1.3K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_010/Czerny_Op_821_No_010.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_010/Czerny_Op_821_No_010.ly) | 3.8K | [Czerny_Op_821_No_010.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_010/Czerny_Op_821_No_010.mid) | 1.7K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_011/Czerny_Op_821_No_011.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_011/Czerny_Op_821_No_011.ly) | 4.5K | [Czerny_Op_821_No_011.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_011/Czerny_Op_821_No_011.mid) | 2.5K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_012/Czerny_Op_821_No_012.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_012/Czerny_Op_821_No_012.ly) | 4.2K | [Czerny_Op_821_No_012.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_012/Czerny_Op_821_No_012.mid) | 1.5K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_013/Czerny_Op_821_No_013.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_013/Czerny_Op_821_No_013.ly) | 4.3K | [Czerny_Op_821_No_013.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_013/Czerny_Op_821_No_013.mid) | 1.6K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_014/Czerny_Op_821_No_014.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_014/Czerny_Op_821_No_014.ly) | 4.8K | [Czerny_Op_821_No_014.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_014/Czerny_Op_821_No_014.mid) | 1.7K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_015/Czerny_Op_821_No_015.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_015/Czerny_Op_821_No_015.ly) | 3.5K | [Czerny_Op_821_No_015.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_015/Czerny_Op_821_No_015.mid) | 1.7K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_016/Czerny_Op_821_No_016.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_016/Czerny_Op_821_No_016.ly) | 4.2K | [Czerny_Op_821_No_016.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_016/Czerny_Op_821_No_016.mid) | 1.4K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_017/Czerny_Op_821_No_017.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_017/Czerny_Op_821_No_017.ly) | 3.7K | [Czerny_Op_821_No_017.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_017/Czerny_Op_821_No_017.mid) | 1.4K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_018/Czerny_Op_821_No_018.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_018/Czerny_Op_821_No_018.ly) | 3.6K | [Czerny_Op_821_No_018.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_018/Czerny_Op_821_No_018.mid) | 1.6K | Public Domain |
| [CzernyC/Op_821/Czerny_Op_821_No_019/Czerny_Op_821_No_019.ly](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_019/Czerny_Op_821_No_019.ly) | 4.3K | [Czerny_Op_821_No_019.mid](https://www.mutopiaproject.org/ftp/CzernyC/Op_821/Czerny_Op_821_No_019/Czerny_Op_821_No_019.mid) | 1.6K | Public Domain |

**C. Extra movements of pieces already listed**

| File (source) | Size | MIDI | Size | Licence |
|---|---|---|---|---|
| [BeethovenLv/O13/pathetique-3/pathetique-3.ly](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-3/pathetique-3.ly) | 16K | [pathetique-3.mid](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-3/pathetique-3.mid) | 21K | Public Domain |
| [MozartWA/KV331/KV331_1_2_var1/KV331_1_2_var1.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_2_var1/KV331_1_2_var1.ly) | 5.8K | [KV331_1_2_var1.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_2_var1/KV331_1_2_var1.mid) | 5.9K | Public Domain |
| [MozartWA/KV331/KV331_1_3_var2/KV331_1_3_var2.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_3_var2/KV331_1_3_var2.ly) | 8.5K | [KV331_1_3_var2.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_3_var2/KV331_1_3_var2.mid) | 7.8K | Public Domain |
| [MozartWA/KV331/KV331_1_4_var3/KV331_1_4_var3.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_4_var3/KV331_1_4_var3.ly) | 6.3K | [KV331_1_4_var3.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_4_var3/KV331_1_4_var3.mid) | 7.9K | Public Domain |
| [MozartWA/KV331/KV331_1_5_var4/KV331_1_5_var4.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_5_var4/KV331_1_5_var4.ly) | 7.5K | [KV331_1_5_var4.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_5_var4/KV331_1_5_var4.mid) | 8.2K | Public Domain |
| [MozartWA/KV331/KV331_1_6_var5/KV331_1_6_var5.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_6_var5/KV331_1_6_var5.ly) | 12K | [KV331_1_6_var5.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_6_var5/KV331_1_6_var5.mid) | 10K | Public Domain |
| [MozartWA/KV331/KV331_1_7_var6/KV331_1_7_var6.ly](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_7_var6/KV331_1_7_var6.ly) | 8.7K | [KV331_1_7_var6.mid](https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_1_7_var6/KV331_1_7_var6.mid) | 8.0K | Public Domain |
