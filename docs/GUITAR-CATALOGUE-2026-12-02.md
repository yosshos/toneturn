# Classical guitar catalogue: Levels 0–8 (2026-12-02)

Guitar companion to docs/CLASSICAL-CATALOGUE-2026-12-01.md (piano). It is the candidate list for the piece coach's
classical guitar library, ready for one approval step. Nothing has been downloaded. The library itself is built and
wired (Practice → Play card on the guitar course, Repertoire link, My pieces), labelled Beta, and lists nothing until the
approved files are imported into `src/content/guitarLibrary.ts`. It runs on the same piece coach as the piano: the only
guitar code is the instrument adapter (`src/engine/piece/instrument.ts`, score-informed microphone grading in
`src/engine/piece/guitarMic.ts`), guarded by `tests/pieceInstrument.test.ts`.

The coach grades by **microphone**. The main tables therefore hold single-line and two-voice pieces, plus arpeggio
studies whose notes are separated in time. Chordal pieces, strummed pieces and fast tremolo are in §4 ("later / not for
the mic").

**Marks**
- **[checked]** = seen this session (2026-12-02):
  - the **ABRSM Guitar syllabus from 2019**, Grades 1–8, lists A/B/C, read from the syllabus PDF
    (copy hosted at newschool.ie, `complete_guitar_syllabus.pdf`);
  - Mutopia listing data, licence lines and FTP folder indexes (see "Sources searched" for how they were reached);
  - IMSLP work-page titles, each confirmed through the IMSLP MediaWiki API (redirects resolved to the final title).
- **[memory]** / **[M]** = from memory. Check before relying on it. This covers:
  - RCM, Trinity and older ABRSM placement, and all placements not marked [checked];
  - first-publication years;
  - which IMSLP scan on a work page is the pre-1930 edition (the work pages exist; the scans were not opened).

**Level scale.** App Level ≈ grade hint: L0 ≈ pre-grade/Initial, L1 ≈ Grade 1 … L8 ≈ Grade 8/diploma entry.
- Placement uses the ABRSM Guitar 2019 syllabus where the piece is on it [checked]. Otherwise it uses common teaching
  placement [memory].
- Guitar syllabi disagree by ±1 grade even more than piano ones. Treat the level as a starting hint that the coach's own
  measurement will refine.

**Rights rule** (same as the piano doc):
- first published in 1930 or earlier, so PD in the US as of 1 Jan 2026;
- **and** the composer died in 1955 or earlier (life + 70);
- **and**, where an arranger's or editor's text is the note source, that person also meets the rule, **or** the Mutopia
  typesetter licensed the file Public Domain or CC BY;
- **and** the note data is PD, CC BY with credit, or our own entry from a pre-1930 edition.
- Not used: no CC BY-SA, no MuseScore community uploads, no files with an unclear licence.
- Villa-Lobos is excluded entirely. Barrios is excluded (per-piece check failed or not possible; see §5).
- Every row below meets the date rule. Rows marked "(verify 1st-print year)" have a first-print year I could not
  confirm, but it is very likely before 1930.

**Sources searched**
- **Mutopia site access.** www.mutopiaproject.org (and its sca.uwaterloo.ca mirror) answered **HTTP 403** to every
  request from this session, so the listing pages could not be read live. The same data was reached four other ways:
  1. **ibiblio.org/mutopia mirror**, `make-table.cgi?Instrument=Guitar` [checked]. It returns all guitar entries on one
     page, but it is a **stale copy** of the catalogue (piece ids up to 1753; newer entries such as the Aguado Op.3/11
     and Sor Op.45 sets are missing). It gives the licence line and the .ly/.mid file links for each entry.
  2. **Mutopia's own source repository** on GitHub (MutopiaProject/MutopiaProject, branch master) [checked]. GitHub
     code search for `instrument Guitar` returned 629 files; the header fields (`license`/`copyright`,
     `mutopiainstrument`, `source`, `maintainer`) of each were read. The live Mutopia page shows the licence from this
     header field.
  3. **Wayback Machine snapshot** of the live listing `make-table.cgi?Instrument=Guitar` (2026-08-23), first page only
     [checked]. Its licence lines match the repository headers.
  4. **Wayback Machine snapshots of the FTP folder indexes** `https://www.mutopiaproject.org/ftp/<Composer>/.../<piece>/`
     for every catalogue row [checked]. File sizes in this doc come from those indexes; the snapshot date is given per
     file in §7.
- **Guitar entry count and licence split:**

  | Source | Guitar entries | Public Domain | CC BY | CC BY-SA | Other |
  |---|---|---|---|---|---|
  | Repository headers (current), all entries with "Guitar" in the instrument field | 406 | 128 | 57 (50 × 3.0, 7 × 4.0) | 221 | 0 |
  | Same, solo guitar only | 365 | 103 | 56 | 206 | 0 |
  | ibiblio mirror listing (stale) | 226 | 113 | 57 (all 3.0) | 55 (29 × 3.0, 13 × 2.5, 9 unversioned, 4 × 2.0) | 1 MutopiaBSD |

  The repository count may miss a few entries whose header sits in an include file that code search did not return.
  All composers in this catalogue were cross-checked against the full repository file tree; no entry for them was missed.
- **What Mutopia covers.** Most of the guitar canon on Mutopia is **CC BY-SA only**, so it is manual entry here:
  - Sor Op.6 (all), Op.35 (all but No.14), Op.60 Nos.1–13, Op.1, Op.2, Op.29 No.13, Op.45, Grande Sonate Op.22;
  - Giuliani Op.1, Op.51, Op.59, Op.78, Op.100;
  - Carcassi Op.60 Nos.2, 4–6, 10–14, 16–25, Op.1, Op.26;
  - Aguado Op.3, Op.4, Op.11; Tárrega Adelita (solo), Capricho árabe.
- **What is clean.** The usable PD / CC BY material is:
  - Giuliani *Le Papillon* Op.50, all 32 (CC BY 3.0);
  - A. Eggers, *Guitar-Skole* (Copenhagen 1900): Mutopia has 24 of its pieces (Carulli, Sor, Mertz, Carcassi, Coste);
    23 are CC BY and one (No.2, Sor Andantino) is CC BY-SA. Eggers died 1919, so his edition meets the rule;
  - Carcassi Op.60 Nos.1, 3, 7, 8, 9, 15 and two Op.59 prelude sets (PD);
  - Horetzky (60 airs), Kníže (studies, monferrine) and Matiegka from the Boije collection (PD);
  - Bach lute works BWV 997 (5 movements) and BWV 999 in guitar settings (PD), Sor Op.35 No.14 and a Mertz étude (PD);
  - Renaissance/Baroque settings: Galilei, Milán, Sanz, Greensleaves (PD).
- **No MusicXML.** No Mutopia guitar entry in this catalogue offers .xml/.musicxml. OpenScore has no guitar repertoire
  (as found for piano).

## 1. Summary

| Level | Pieces | Essential | Mutopia-sourced (PD / CC BY) | Manual entry from PD edition |
|---|---|---|---|---|
| 0 | 10 | 3 | 8 | 2 |
| 1 | 10 | 9 | 7 | 3 |
| 2 | 12 | 10 | 11 | 1 |
| 3 | 14 | 12 | 11 | 3 |
| 4 | 13 | 12 | 12 | 1 |
| 5 | 10 | 9 | 5 | 5 |
| 6 | 10 | 9 | 5 | 5 |
| 7 | 10 | 8 | 2 | 8 |
| 8 | 10 | 9 | 4 | 6 |
| **Total** | **99** | **81** | **65** | **34** |

**What the numbers mean**
- **Mutopia-sourced (65).** 32 rows are **Public Domain**, 33 rows are **CC BY** (Giuliani Op.50 and the Eggers
  *Guitar-Skole* pieces). CC BY rows must show the credit text in §6 wherever the piece appears.
- **Manual entry (34).** Notes are entered from a pre-1930 scan; each row names the edition type and links the IMSLP work
  page. Guitar pieces are short (1–2 pages), so about **1–3 h each**, roughly **50–90 h** in all [M estimate].
- **ABRSM evidence.** 26 of the 99 rows are on the ABRSM Guitar 2019 syllabus [checked]; most of them are manual entry
  because the Mutopia file is CC BY-SA or missing.

**Weak spots**
- **Levels 0–4 are strong** in clean files (Giuliani Op.50, Eggers, Horetzky, Carcassi).
- **Levels 5–8 are thin** in clean files: the upper canon (Sor Op.6/29, Carcassi upper Op.60, Coste Op.38, Tárrega) is
  either CC BY-SA on Mutopia or absent. Level 7 has only 2 Mutopia rows.
- Upper-level guitar repertoire is also more chordal, so even with more sources the mic-suitable choice stays narrower
  than for piano. The upper tables reach 10 only by including several "ok" (melody over held bass) rows.
- A practical build order:
  1. the 65 Mutopia rows (a library at every level);
  2. the ABRSM-checked manual rows (Sor Op.60/35/44, Carcassi Op.60, Tárrega Lágrima);
  3. the rest.

## 2. Piece catalogue, by level (essentials first)

Column notes:
- **Trains** uses guitar technique terms: rest stroke / free stroke, i-m alternation, p-i-m(-a) arpeggio, slurs,
  shifts, bass+melody independence, campanella, barré.
- **Texture**: single-line / two-voice / arpeggio (time-separated broken chords) / chordal. "(+inner)" means an
  occasional third voice.
- **Mic**: good = one or two clearly separated lines; ok = melody over held bass or some chords; poor = chordal,
  strummed or tremolo (poor rows are not in these tables; see §4).
- **Source**: Mutopia file links with sizes from the FTP index, or "manual entry from PD edition" with the IMSLP work page.

### Level 0 (pre-grade / Initial): 10 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Placement / why | Trains | Texture | Mic | Source |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Essential | Carulli (1841) | Waltz, Op.241 No.1 (Eggers Guitar-Skole No.1) | 1825 [M]; Eggers ed. 1900 | [memory] Op.241 waltzes open most 19th-c. methods | free stroke on trebles, open-string bass, 3/8 pulse | two-voice | ok | Mutopia: [guitar-skole-no-01-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-01/guitar-skole-no-01-lys.zip) (10K) + [guitar-skole-no-01.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-01/guitar-skole-no-01.mid) (1.1K); licence: **Creative Commons Attribution 4.0** (credit required, see §6) |
| 2 | Essential | Aguado (1849) | Nuevo método: 2 of the first melodic lessons (pick from scan) | 1843 [M] | [memory] Aguado method is a core 19th-c. beginner source; an Aguado Andantino is on ABRSM G1 [checked] | rest stroke i-m, first position, reading | single-line | good | manual entry from PD edition: Madrid 1843 first edition or 19th-c. reprint scan ([IMSLP](https://imslp.org/wiki/Nuevo_m%C3%A9todo_para_guitarra_(Aguado,_Dionisio))) |
| 3 | Essential | Carcassi (1853) | Méthode complète, Op.59, Part 1: 2 first-position melodic pieces (pick from scan) | 1836 [M] | [memory] Op.59 is the standard beginner method; Op.59 Valse is ABRSM G3 [checked] | i-m alternation, first position, simple bass on open strings | single-line / two-voice | good | manual entry from PD edition: Schott 19th-c. edition scan ([IMSLP](https://imslp.org/wiki/M%C3%A9thode_compl%C3%A8te_pour_la_guitare,_Op.59_(Carcassi,_Matteo))) |
| 4 | Distinctive | Horetzky (1870) | Air No.8, Russian Air (Boije No.268 set) | before 1870 [M] (verify 1st-print year) | [memory] Horetzky airs are miniature first pieces; a Horetzky Andantino is ABRSM G4 [checked] | melody on trebles, occasional open bass | two-voice | good | Mutopia: [horetzky8.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky8/horetzky8.ly) (5.2K) + [horetzky8.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky8/horetzky8.mid) (1.0K); licence: **Public Domain** |
| 5 | Distinctive | Horetzky (1870) | Air No.39 (Boije No.268 set) | before 1870 [M] (verify) | [memory] as above | melody on trebles, rest stroke | two-voice | good | Mutopia: [horetzky39.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky39/horetzky39.ly) (6.0K) + [horetzky39.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky39/horetzky39.mid) (2.9K); licence: **Public Domain** |
| 6 | Distinctive | Horetzky (1870) | Air No.6, Un Noël (Boije No.268 set) | before 1870 [M] (verify) | [memory] as above | melody, steady 4/4 | two-voice | good | Mutopia: [horetzky6.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky6/horetzky6.ly) (5.4K) + [horetzky6.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky6/horetzky6.mid) (1.3K); licence: **Public Domain** |
| 7 | Distinctive | Horetzky (1870) | Air No.5, French Air (Boije No.268 set) | before 1870 [M] (verify) | [memory] as above | melody, 2/4, i-m alternation | two-voice | good | Mutopia: [horetzky5.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky5/horetzky5.ly) (5.6K) + [horetzky5.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky5/horetzky5.mid) (1.6K); licence: **Public Domain** |
| 8 | Distinctive | Horetzky (1870) | Air No.58, Sul margine d'un rio (Boije No.268 set) | before 1870 [M] (verify) | [memory] as above | cantabile melody | two-voice | good | Mutopia: [horetzky58.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky58/horetzky58.ly) (5.4K) + [horetzky58.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky58/horetzky58.mid) (1.8K); licence: **Public Domain** |
| 9 | Distinctive | Horetzky (1870) | Air No.46, C'est l'amour (Boije No.268 set) | before 1870 [M] (verify) | [memory] as above | melody in 6/8 | two-voice | good | Mutopia: [horetzky46.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky46/horetzky46.ly) (5.7K) + [horetzky46.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky46/horetzky46.mid) (1.9K); licence: **Public Domain** |
| 10 | Distinctive | Horetzky (1870) | Air No.10 (untitled, Boije No.268 set) | before 1870 [M] (verify) | [memory] as above | melody in 6/8 with bass | two-voice | ok | Mutopia: [horetzky10.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky10/horetzky10.ly) (5.3K) + [horetzky10.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky10/horetzky10.mid) (1.2K); licence: **Public Domain** |

### Level 1 (about Grade 1): 10 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Placement / why | Trains | Texture | Mic | Source |
|---|---|---|---|---|---|---|---|---|---|
| 11 | Essential | Sor (1839) | Leçon in C, Op.60 No.1 | 1837 [M] | [checked] ABRSM Guitar 2019 G1 List B | melody over bass, first position (bass+melody independence) | two-voice | good | manual entry from PD edition: Mutopia file is CC BY-SA; enter from a 19th-c. Op.60 print ([IMSLP](https://imslp.org/wiki/Introduction_%C3%A0_l%27%C3%A9tude_de_la_guitare,_Op.60_(Sor,_Fernando))) |
| 12 | Essential | Sor (1839) | March, Op.60 No.19 (original, not the ABRSM arrangement) | 1837 [M] | [checked] ABRSM Guitar 2019 G1 List B (arr. Wright) | dotted rhythm, bass+melody | two-voice | good | manual entry from PD edition: 19th-c. Op.60 print; enter Sor's original text ([IMSLP](https://imslp.org/wiki/Introduction_%C3%A0_l%27%C3%A9tude_de_la_guitare,_Op.60_(Sor,_Fernando))) |
| 13 | Essential | Carulli (1841) | Ecossaise, Op.121 No.5 (original) | c.1820 [M] | [checked] ABRSM Guitar 2019 G1 List B (arr. Wright) | i-m melody, open-string bass | two-voice | good | manual entry from PD edition: early 19th-c. Op.121 print scan ([IMSLP](https://imslp.org/wiki/24_Pieces,_Op.121_(Carulli,_Ferdinando))) |
| 14 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.1 | c.1814 [M] | [memory] Op.50 is the standard early-grade Giuliani set (G1-3) | melody with sparse bass, 3/4 | two-voice | good | Mutopia: [giuliani-op50n01.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n01/giuliani-op50n01.ly) (2.5K) + [giuliani-op50n01.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n01/giuliani-op50n01.mid) (1.6K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 15 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.2 | c.1814 [M] | [memory] as above | running melody, i-m alternation | two-voice | good | Mutopia: [giuliani-op50n02.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n02/giuliani-op50n02.ly) (2.8K) + [giuliani-op50n02.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n02/giuliani-op50n02.mid) (2.4K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 16 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.3 | c.1814 [M] | [memory] as above | melody + bass, 2/4 | two-voice | good | Mutopia: [giuliani-op50n03.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n03/giuliani-op50n03.ly) (2.8K) + [giuliani-op50n03.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n03/giuliani-op50n03.mid) (1.6K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 17 | Essential | Carulli (1841) | Waltz, Op.241 No.4 (Eggers Guitar-Skole No.6) | 1825 [M]; Eggers ed. 1900 | [memory] early-grade method waltz | melody + bass in G, 3/8 | two-voice | good | Mutopia: [guitar-skole-no-06-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-06/guitar-skole-no-06-lys.zip) (11K) + [guitar-skole-no-06.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-06/guitar-skole-no-06.mid) (1.1K); licence: **Creative Commons Attribution 4.0** (credit required, see §6) |
| 18 | Essential | Sor (1839) | Allegretto, Op.44 No.2 (Eggers Guitar-Skole No.3) | 1831 [M]; Eggers ed. 1900 | [memory] Op.44 is a G1-4 staple (No.14 is ABRSM G4 [checked]) | two-voice counterpoint, no chords | two-voice | good | Mutopia: [guitar-skole-no-03-lys.zip](https://www.mutopiaproject.org/ftp/SorF/guitar-skole-no-03/guitar-skole-no-03-lys.zip) (4.3K) + [guitar-skole-no-03.mid](https://www.mutopiaproject.org/ftp/SorF/guitar-skole-no-03/guitar-skole-no-03.mid) (1.2K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 19 | Essential | Mertz (1856) | Andante in A minor (Eggers Guitar-Skole No.4) | c.1848 [M]; Eggers ed. 1900 | [memory] Mertz Schule pieces are ABRSM G3-5 [checked] | melody + bass in A minor, 3/4 | two-voice | ok | Mutopia: [guitar-skole-no-04-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-04/guitar-skole-no-04-lys.zip) (4.3K) + [guitar-skole-no-04.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-04/guitar-skole-no-04.mid) (903); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 20 | Distinctive | Traditional | Greensleaves (lute setting) | tune 16th c. [M] | [memory] universal first "real" tune | melody + bass in A minor, 3/4 | two-voice | good | Mutopia: [Greensleaves.ly](https://www.mutopiaproject.org/ftp/Traditional/Greensleaves/Greensleaves.ly) (2.3K) + [Greensleaves.mid](https://www.mutopiaproject.org/ftp/Traditional/Greensleaves/Greensleaves.mid) (1.0K); licence: **Public Domain** |

### Level 2 (about Grade 2): 12 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Placement / why | Trains | Texture | Mic | Source |
|---|---|---|---|---|---|---|---|---|---|
| 21 | Essential | Sor (1839) | Leçon in C, Op.60 No.2 | 1837 [M] | [checked] ABRSM Guitar 2019 G2 List B | bass+melody independence, legato | two-voice | good | manual entry from PD edition: Mutopia file is CC BY-SA; 19th-c. Op.60 print ([IMSLP](https://imslp.org/wiki/Introduction_%C3%A0_l%27%C3%A9tude_de_la_guitare,_Op.60_(Sor,_Fernando))) |
| 22 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.4 | c.1814 [M] | [memory] G2 set | melody in 6/8, G major | two-voice | good | Mutopia: [giuliani-op50n04.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n04/giuliani-op50n04.ly) (2.5K) + [giuliani-op50n04.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n04/giuliani-op50n04.mid) (1.5K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 23 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.8 | c.1814 [M] | [memory] G2 set | melody in 6/8, slurs | two-voice | good | Mutopia: [giuliani-op50n08.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n08/giuliani-op50n08.ly) (2.7K) + [giuliani-op50n08.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n08/giuliani-op50n08.mid) (1.8K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 24 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.11 | c.1814 [M] | [memory] G2 set | running melody, i-m alternation | two-voice | good | Mutopia: [giuliani-op50n11.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n11/giuliani-op50n11.ly) (2.4K) + [giuliani-op50n11.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n11/giuliani-op50n11.mid) (1.3K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 25 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.13 | c.1814 [M] | [memory] G2 set | melody in A minor, 4/4 | two-voice | good | Mutopia: [giuliani-op50n13.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n13/giuliani-op50n13.ly) (2.5K) + [giuliani-op50n13.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n13/giuliani-op50n13.mid) (1.4K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 26 | Essential | Anon. (Anna Magdalena Notebook) | Minuet in G, BWV Anh.114 (guitar setting) | 1894 [M] | [memory] classic G1-2 piece on every instrument | 2-voice counterpoint, i-m melody over thumb | two-voice | good | Mutopia: [anna-magdalena-04-guitar.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04-guitar/anna-magdalena-04-guitar.ly) (3.0K) + [anna-magdalena-04-guitar.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04-guitar/anna-magdalena-04-guitar.mid) (1.8K); licence: **Public Domain** |
| 27 | Essential | Carulli (1841) | Andantino, Op.241 No.5 (Eggers Guitar-Skole No.8) | 1825 [M]; Eggers ed. 1900 | [memory] method piece, G2 | melody + bass, 2/4 | two-voice | good | Mutopia: [guitar-skole-no-08-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-08/guitar-skole-no-08-lys.zip) (10K) + [guitar-skole-no-08.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-08/guitar-skole-no-08.mid) (1.3K); licence: **Creative Commons Attribution 4.0** (credit required, see §6) |
| 28 | Essential | Sor (1839) | Ländler in E (Eggers Guitar-Skole No.18) | before 1839 [M]; Eggers ed. 1900 | [memory] early-grade Sor dance | melody + bass in E, 3/8 | two-voice | good | Mutopia: [guitar-skole-no-18-lys.zip](https://www.mutopiaproject.org/ftp/SorF/guitar-skole-no-18/guitar-skole-no-18-lys.zip) (4.4K) + [guitar-skole-no-18.mid](https://www.mutopiaproject.org/ftp/SorF/guitar-skole-no-18/guitar-skole-no-18.mid) (1.1K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 29 | Essential | Coste (1883) | Menuet "from the 17th century" (Eggers Guitar-Skole No.10) | before 1883 [M]; Eggers ed. 1900 | [memory] a Coste Study in C is ABRSM G2 [checked] | melody + bass in E minor, 3/4 | two-voice | ok | Mutopia: [guitar-skole-no-10-lys.zip](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-10/guitar-skole-no-10-lys.zip) (4.3K) + [guitar-skole-no-10.mid](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-10/guitar-skole-no-10.mid) (853); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 30 | Essential | Mertz (1856) | Andantino in A minor (Eggers Guitar-Skole No.5) | c.1848 [M]; Eggers ed. 1900 | [memory] Mertz Schule level | melody + bass, 4/4 | two-voice | ok | Mutopia: [guitar-skole-no-05-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-05/guitar-skole-no-05-lys.zip) (4.4K) + [guitar-skole-no-05.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-05/guitar-skole-no-05.mid) (1.4K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 31 | Distinctive | V. Galilei (1591) | Saltarello (lute, guitar setting) | 1568/1584 [M] | [memory] Renaissance staple; ABRSM G2-3 List A is Renaissance dances [checked] | 2-voice Renaissance dance | two-voice | good | Mutopia: [saltarello.ly](https://www.mutopiaproject.org/ftp/GalileiV/saltarello/saltarello.ly) (5.6K) + [saltarello.mid](https://www.mutopiaproject.org/ftp/GalileiV/saltarello/saltarello.mid) (1.9K); licence: **Public Domain** |
| 32 | Distinctive | Kníže (1840) | Six Progressive Studies, No.III | before 1840 [M] (verify) | [memory] early-19th-c. progressive study | single-line running notes in C | single-line | good | Mutopia: [SixStudiesC.ly](https://www.mutopiaproject.org/ftp/KnjzeF/SixStudiesC/SixStudiesC.ly) (7.8K) + [SixStudiesC.mid](https://www.mutopiaproject.org/ftp/KnjzeF/SixStudiesC/SixStudiesC.mid) (6.5K); licence: **Public Domain** |

### Level 3 (about Grade 3): 14 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Placement / why | Trains | Texture | Mic | Source |
|---|---|---|---|---|---|---|---|---|---|
| 33 | Essential | Sor (1839) | Andantino, Op.35 No.2 | 1828 [M] | [checked] ABRSM Guitar 2019 G3 List B | bass+melody, legato | two-voice | good | manual entry from PD edition: Mutopia file is CC BY-SA; 19th-c. Op.35 print ([IMSLP](https://imslp.org/wiki/24_Exercices_tr%C3%A8s_faciles,_Op.35_(Sor,_Fernando))) |
| 34 | Essential | Carcassi (1853) | Valse, Op.59 Part 3 No.7 | 1836 [M] | [checked] ABRSM Guitar 2019 G3 List B | waltz bass + melody, shifts | two-voice | ok | manual entry from PD edition: Schott 19th-c. Op.59 scan ([IMSLP](https://imslp.org/wiki/M%C3%A9thode_compl%C3%A8te_pour_la_guitare,_Op.59_(Carcassi,_Matteo))) |
| 35 | Essential | Mertz (1856) | Andante, Schule No.6 | c.1848 [M] | [checked] ABRSM Guitar 2019 G3 List B | cantabile melody over bass | two-voice | ok | manual entry from PD edition: Haslinger c.1848 print scan ([IMSLP](https://imslp.org/wiki/Schule_f%C3%BCr_die_Gitarre_(Mertz,_Johann_Kaspar))) |
| 36 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.12 | c.1814 [M] | [memory] G2-3 | melody in 6/8 | two-voice | good | Mutopia: [giuliani-op50n12.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n12/giuliani-op50n12.ly) (2.3K) + [giuliani-op50n12.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n12/giuliani-op50n12.mid) (1.2K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 37 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.15 | c.1814 [M] | [memory] G3 | A minor 6/8, slurs | two-voice | good | Mutopia: [giuliani-op50n15.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n15/giuliani-op50n15.ly) (2.6K) + [giuliani-op50n15.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n15/giuliani-op50n15.mid) (1.6K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 38 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.19 | c.1814 [M] | [memory] G3 | melody + bass, 3/4 | two-voice | good | Mutopia: [giuliani-op50n19.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n19/giuliani-op50n19.ly) (2.5K) + [giuliani-op50n19.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n19/giuliani-op50n19.mid) (1.7K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 39 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.22 | c.1814 [M] | [memory] G3 | running melody in D | two-voice | good | Mutopia: [giuliani-op50n22.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n22/giuliani-op50n22.ly) (2.7K) + [giuliani-op50n22.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n22/giuliani-op50n22.mid) (1.9K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 40 | Essential | Carcassi (1853) | Allegretto in A (Eggers Guitar-Skole No.15) | before 1853 [M]; Eggers ed. 1900 | [memory] Carcassi method piece, G3 | melody + bass, 3/8, some double stops | two-voice | ok | Mutopia: [guitar-skole-no-15-lys.zip](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-15/guitar-skole-no-15-lys.zip) (4.5K) + [guitar-skole-no-15.mid](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-15/guitar-skole-no-15.mid) (1.7K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 41 | Essential | Carcassi (1853) | Allegretto in F (Eggers Guitar-Skole No.22) | before 1853 [M]; Eggers ed. 1900 | [memory] G3 | F major reading, 3/8 | two-voice | good | Mutopia: [guitar-skole-no-22-lys.zip](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-22/guitar-skole-no-22-lys.zip) (4.5K) + [guitar-skole-no-22.mid](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-22/guitar-skole-no-22.mid) (1.5K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 42 | Essential | Carulli (1841) | Tempo di Valse in D (Eggers Guitar-Skole No.11) | before 1841 [M]; Eggers ed. 1900 | [memory] G3 | waltz in D, position shifts | two-voice | good | Mutopia: [guitar-skole-no-11-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-11/guitar-skole-no-11-lys.zip) (10K) + [guitar-skole-no-11.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-11/guitar-skole-no-11.mid) (1.3K); licence: **Creative Commons Attribution 4.0** (credit required, see §6) |
| 43 | Essential | Coste (1883) | Gavotte "from the 17th century" (Eggers Guitar-Skole No.24) | before 1883 [M]; Eggers ed. 1900 | [memory] G3 | D minor gavotte, 2/2 | two-voice | ok | Mutopia: [guitar-skole-no-24-lys.zip](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-24/guitar-skole-no-24-lys.zip) (4.4K) + [guitar-skole-no-24.mid](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-24/guitar-skole-no-24.mid) (1.0K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 44 | Essential | Mertz (1856) | Andante, "Studies in Style" No.3 (Eggers Guitar-Skole No.7) | c.1848 [M]; Eggers ed. 1900 | [memory] G3 | melody + bass in G | two-voice | ok | Mutopia: [guitar-skole-no-07-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-07/guitar-skole-no-07-lys.zip) (4.3K) + [guitar-skole-no-07.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-07/guitar-skole-no-07.mid) (1.5K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 45 | Distinctive | Sanz (1710) | Preludio (from Instrucción de música) | 1674 [M] | [memory] Sanz is ABRSM G6-7 List A [checked]; this short prelude sits lower | Baroque 2-voice line | two-voice | good | Mutopia: [sanz-1.ly](https://www.mutopiaproject.org/ftp/SanzG/sanz-1/sanz-1.ly) (3.5K) + [sanz-1.mid](https://www.mutopiaproject.org/ftp/SanzG/sanz-1/sanz-1.mid) (2.3K); licence: **Public Domain** |
| 46 | Distinctive | Kníže (1840) | Six Progressive Studies, No.V | before 1840 [M] (verify) | [memory] progressive study | single-line running notes in G | single-line | good | Mutopia: [SixStudiesE.ly](https://www.mutopiaproject.org/ftp/KnjzeF/SixStudiesE/SixStudiesE.ly) (8.2K) + [SixStudiesE.mid](https://www.mutopiaproject.org/ftp/KnjzeF/SixStudiesE/SixStudiesE.mid) (5.4K); licence: **Public Domain** |

### Level 4 (about Grade 4): 13 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Placement / why | Trains | Texture | Mic | Source |
|---|---|---|---|---|---|---|---|---|---|
| 47 | Essential | Sor (1839) | Petite pièce in D, Op.44 No.14 | 1831 [M] | [checked] ABRSM Guitar 2019 G4 List B | bass+melody, D major | two-voice | good | manual entry from PD edition: 19th-c. Op.44 print scan ([IMSLP](https://imslp.org/wiki/24_Petites_pi%C3%A8ces_progressives,_Op.44_(Sor,_Fernando))) |
| 48 | Essential | Mertz (1856) | Adagio in E minor (Eggers Guitar-Skole No.9) | c.1848 [M]; Eggers ed. 1900 | [memory] probably Schule No.9 Romance (Adagio), which is ABRSM G4 List B [checked]; verify identity | cantabile melody, triplets, voicing | two-voice | ok | Mutopia: [guitar-skole-no-09-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-09/guitar-skole-no-09-lys.zip) (4.4K) + [guitar-skole-no-09.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-09/guitar-skole-no-09.mid) (1.9K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 49 | Essential | Carcassi (1853) | Étude in C, Op.60 No.1 | before 1853 [M] | [memory] the standard scale study, usually G4-5 | scales in context, i-m alternation, rest stroke | single-line | good | Mutopia: [carcassi-op60-01.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-01/carcassi-op60-01.ly) (3.8K) + [carcassi-op60-01.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-01/carcassi-op60-01.mid) (3.1K); licence: **Public Domain** |
| 50 | Essential | Sor (1839) | Étude in A minor, Op.35 No.14 (Mutopia numbering) | 1828 [M] | [memory] Op.35 studies are ABRSM G3-5 [checked: Nos.2, 22] | cantabile melody over bass | two-voice | good | Mutopia: [Sor_Etude_Opus35_14.ly](https://www.mutopiaproject.org/ftp/SorF/O35/Sor_Etude_Opus35_14/Sor_Etude_Opus35_14.ly) (3.2K) + [Sor_Etude_Opus35_14.mid](https://www.mutopiaproject.org/ftp/SorF/O35/Sor_Etude_Opus35_14/Sor_Etude_Opus35_14.mid) (1.8K); licence: **Public Domain** |
| 51 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.24 | c.1814 [M] | [memory] upper Op.50 | A major, shifts | two-voice | good | Mutopia: [giuliani-op50n24.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n24/giuliani-op50n24.ly) (2.9K) + [giuliani-op50n24.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n24/giuliani-op50n24.mid) (2.1K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 52 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.29 | c.1814 [M] | [memory] upper Op.50 | running semiquavers in C | two-voice | good | Mutopia: [giuliani-op50n29.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n29/giuliani-op50n29.ly) (3.3K) + [giuliani-op50n29.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n29/giuliani-op50n29.mid) (3.5K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 53 | Essential | Giuliani (1829) | Le Papillon, Op.50 No.32 | c.1814 [M] | [memory] upper Op.50 | A major, scale runs | two-voice | good | Mutopia: [giuliani-op50n32.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n32/giuliani-op50n32.ly) (3.4K) + [giuliani-op50n32.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n32/giuliani-op50n32.mid) (3.1K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 54 | Essential | Carulli (1841) | Poco Allegro in F (Eggers Guitar-Skole No.20) | before 1841 [M]; Eggers ed. 1900 | [memory] G4 | F major, 2 voices | two-voice | good | Mutopia: [guitar-skole-no-20-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-20/guitar-skole-no-20-lys.zip) (11K) + [guitar-skole-no-20.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-20/guitar-skole-no-20.mid) (1.7K); licence: **Creative Commons Attribution 4.0** (credit required, see §6) |
| 55 | Essential | Carcassi (1853) | Allegretto in E (Eggers Guitar-Skole No.19) | before 1853 [M]; Eggers ed. 1900 | [memory] G4 | E major, slurs, 2/4 | two-voice | good | Mutopia: [guitar-skole-no-19-lys.zip](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-19/guitar-skole-no-19-lys.zip) (4.6K) + [guitar-skole-no-19.mid](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-19/guitar-skole-no-19.mid) (2.2K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 56 | Essential | Mertz (1856) | Andantino in A (Eggers Guitar-Skole No.14) | c.1848 [M]; Eggers ed. 1900 | [memory] G4 | melody + bass in A | two-voice | ok | Mutopia: [guitar-skole-no-14-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-14/guitar-skole-no-14-lys.zip) (4.3K) + [guitar-skole-no-14.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-14/guitar-skole-no-14.mid) (1.6K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 57 | Essential | Mertz (1856) | Moderato in A (Eggers Guitar-Skole No.16) | c.1848 [M]; Eggers ed. 1900 | [memory] G4 | melody + bass | two-voice | ok | Mutopia: [guitar-skole-no-16-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-16/guitar-skole-no-16-lys.zip) (4.4K) + [guitar-skole-no-16.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-16/guitar-skole-no-16.mid) (1.5K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 58 | Essential | Coste (1883) | Allegro in D minor (Eggers Guitar-Skole No.23) | before 1883 [M]; Eggers ed. 1900 | [memory] Coste Op.51 No.6 is ABRSM G4 [checked] | running notes in D minor, 4/4 | two-voice | good | Mutopia: [guitar-skole-no-23-lys.zip](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-23/guitar-skole-no-23-lys.zip) (4.6K) + [guitar-skole-no-23.mid](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-23/guitar-skole-no-23.mid) (2.4K); licence: **Creative Commons Attribution 3.0** (credit required, see §6) |
| 59 | Distinctive | Milán (c.1561) | Pavana No.2 (vihuela, guitar setting) | 1536 [M] | [memory] a Milán Pavane is ABRSM G6 List A [checked]; No.2 is lighter | Renaissance 2-voice, 3/2 | two-voice | good | Mutopia: [milan-pavan2.ly](https://www.mutopiaproject.org/ftp/MilanL/milan-pavan2/milan-pavan2.ly) (3.7K) + [milan-pavan2.mid](https://www.mutopiaproject.org/ftp/MilanL/milan-pavan2/milan-pavan2.mid) (1.9K); licence: **Public Domain** |

### Level 5 (about Grade 5): 10 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Placement / why | Trains | Texture | Mic | Source |
|---|---|---|---|---|---|---|---|---|---|
| 60 | Essential | Tárrega (1909) | Prelude "Lágrima" | before 1911 (Alier) [M] (verify 1st-print year) | [checked] ABRSM Guitar 2019 G5 List B | melody on top, held bass, major/minor contrast | two-voice (+inner) | ok | manual entry from PD edition: Ildefonso Alier (Madrid) pre-1930 print; the PD Mutopia file is a 2-guitar duo ([IMSLP](https://imslp.org/wiki/L%C3%A1grima_(T%C3%A1rrega,_Francisco))) |
| 61 | Essential | Sor (1839) | Allegretto in B minor, Op.35 No.22 | 1828 [M] | [checked] ABRSM Guitar 2019 G5 List B | bass+melody independence, shifts | two-voice | good | manual entry from PD edition: Mutopia file is CC BY-SA; 19th-c. Op.35 print ([IMSLP](https://imslp.org/wiki/24_Exercices_tr%C3%A8s_faciles,_Op.35_(Sor,_Fernando))) |
| 62 | Essential | Carcassi (1853) | Étude in F, Op.60 No.16 | before 1853 [M] | [checked] ABRSM Guitar 2019 G5 List B | p-i-m arpeggio with melody | arpeggio | good | manual entry from PD edition: Mutopia file is CC BY-SA; Schott 19th-c. Op.60 scan ([IMSLP](https://imslp.org/wiki/Etudes,_Op.60_(Carcassi,_Matteo))) |
| 63 | Essential | Mertz (1856) | Allegretto, Schule No.15 | c.1848 [M] | [checked] ABRSM Guitar 2019 G5 List B | melody + bass, articulation | two-voice | ok | manual entry from PD edition: Haslinger c.1848 print scan ([IMSLP](https://imslp.org/wiki/Schule_f%C3%BCr_die_Gitarre_(Mertz,_Johann_Kaspar))) |
| 64 | Essential | Carcassi (1853) | Étude in A, Op.60 No.3 | before 1853 [M] | [memory] usually G4-5 | p-i-m triplet arpeggio, melody in the bass | arpeggio | good | Mutopia: [carcassi-op60-03.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-03/carcassi-op60-03.ly) (6.7K) + [carcassi-op60-03.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-03/carcassi-op60-03.mid) (2.6K); licence: **Public Domain** |
| 65 | Essential | Carcassi (1853) | Étude in A (Allegretto grazioso), Op.60 No.9 | before 1853 [M] | [memory] G5 | slurs (hammer-on/pull-off), ornaments | single-line | good | Mutopia: [carcassi-op60-09.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-09/carcassi-op60-09.ly) (5.7K) + [carcassi-op60-09.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-09/carcassi-op60-09.mid) (6.9K); licence: **Public Domain** |
| 66 | Essential | Carcassi (1853) | Two Minor Preludes (Op.59) | 1836 [M] | [memory] method preludes, G4-5 | arpeggio in A and E minor, shifts | arpeggio | ok | Mutopia: [TwoMinorPreludes.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O59/TwoMinorPreludes/TwoMinorPreludes.ly) (8.1K) + [TwoMinorPreludes-mids.zip](https://www.mutopiaproject.org/ftp/CarcassiM/O59/TwoMinorPreludes/TwoMinorPreludes-mids.zip) (2.4K); licence: **Public Domain** |
| 67 | Essential | Mertz (1856) | Étude in A minor | before 1856 [M] (verify) | [memory] G5 | p-i-m-a arpeggio with repeated top note | arpeggio | good | Mutopia: [mertz_etude.ly](https://www.mutopiaproject.org/ftp/MertzJK/mertz_etude/mertz_etude.ly) (3.8K) + [mertz_etude.mid](https://www.mutopiaproject.org/ftp/MertzJK/mertz_etude/mertz_etude.mid) (2.0K); licence: **Public Domain** |
| 68 | Essential | J.S. Bach (1750) | Bourrée, Suite in E minor BWV 996 (own guitar text from the PD source) | 1897 BG [M] | [memory] the most-played Bach on guitar, G5-6 | 2-voice counterpoint (bass+melody independence) | two-voice | good | manual entry from PD edition: Bach-Gesellschaft (1890s) scan; enter at lute/guitar pitch in E minor ([IMSLP](https://imslp.org/wiki/Suite_in_E_minor,_BWV_996_(Bach,_Johann_Sebastian))) |
| 69 | Distinctive | Brahms (1897) | Waltz, Op.39 No.3 (guitar transcription by the Mutopia typesetter) | 1866 [M] | [memory] lyrical G5 transcription | melody + bass, 3/4 | two-voice | ok | Mutopia: [brahms-vals3.ly](https://www.mutopiaproject.org/ftp/BrahmsJ/O39/brahms-vals3/brahms-vals3.ly) (3.7K) + [brahms-vals3.mid](https://www.mutopiaproject.org/ftp/BrahmsJ/O39/brahms-vals3/brahms-vals3.mid) (2.5K); licence: **Public Domain** |

### Level 6 (about Grade 6): 10 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Placement / why | Trains | Texture | Mic | Source |
|---|---|---|---|---|---|---|---|---|---|
| 70 | Essential | Carcassi (1853) | Étude in A, Op.60 No.13 | before 1853 [M] | [checked] ABRSM Guitar 2019 G6 List B | arpeggio with melody, shifts | arpeggio | good | manual entry from PD edition: Mutopia file is CC BY-SA; Schott 19th-c. scan ([IMSLP](https://imslp.org/wiki/Etudes,_Op.60_(Carcassi,_Matteo))) |
| 71 | Essential | Sor (1839) | Andantino, Op.60 No.23 | 1837 [M] | [checked] ABRSM Guitar 2019 G6 List B | voicing, legato | two-voice | ok | manual entry from PD edition: Mutopia file is CC BY-SA; 19th-c. Op.60 print ([IMSLP](https://imslp.org/wiki/Introduction_%C3%A0_l%27%C3%A9tude_de_la_guitare,_Op.60_(Sor,_Fernando))) |
| 72 | Essential | Coste (1883) | Mélancolie, Op.51 No.10 | c.1880 [M] | [checked] ABRSM Guitar 2019 G6 List B | cantabile melody, held bass | two-voice | ok | manual entry from PD edition: pre-1930 Op.51 print scan ([IMSLP](https://imslp.org/wiki/R%C3%A9cr%C3%A9ation_du_guitariste,_Op.51_(Coste,_Napol%C3%A9on))) |
| 73 | Essential | Sanz (1710) | Canarios (own transcription from the 1674 tablature) | 1674 [M] | [checked] ABRSM Guitar 2019 G6 List A (trans. Burley) | Baroque dance, campanella runs | two-voice | ok | manual entry from PD edition: facsimile of Instrucción (1674); do not copy modern transcriptions ([IMSLP](https://imslp.org/wiki/Canarios_(Sanz,_Gaspar))) |
| 74 | Essential | Carcassi (1853) | Étude in A minor, Op.60 No.7 | before 1853 [M] | [memory] G5-6 | repeated-note p-i arpeggio with moving bass | arpeggio | good | Mutopia: [carcassi-op60-07.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-07/carcassi-op60-07.ly) (5.1K) + [carcassi-op60-07.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-07/carcassi-op60-07.mid) (4.0K); licence: **Public Domain** |
| 75 | Essential | Carcassi (1853) | Étude in E, Op.60 No.8 | before 1853 [M] | [memory] G6 | arpeggio + slurs in E major | arpeggio | good | Mutopia: [carcassi-op60-08.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-08/carcassi-op60-08.ly) (4.4K) + [carcassi-op60-08.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-08/carcassi-op60-08.mid) (1.9K); licence: **Public Domain** |
| 76 | Essential | Carcassi (1853) | Étude No.15 (Allegro moderato), Op.60 | before 1853 [M] | [memory] G6 | arpeggio over bass melody, dynamics | arpeggio | good | Mutopia: [carcassi-op60-15.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-15/carcassi-op60-15.ly) (5.4K) + [carcassi-op60-15.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-15/carcassi-op60-15.mid) (5.6K); licence: **Public Domain** |
| 77 | Essential | J.S. Bach (1750) | Prelude in C minor BWV 999 (guitar, in D minor) | 1843 [M] | [memory] standard G6-7 Bach on guitar | p-i-m broken chords, time-separated | arpeggio | good | Mutopia: [Bach_Prelude_BWV999.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV999/Bach_Prelude_BWV999/Bach_Prelude_BWV999.ly) (3.9K) + [Bach_Prelude_BWV999.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV999/Bach_Prelude_BWV999/Bach_Prelude_BWV999.mid) (4.1K); licence: **Public Domain** |
| 78 | Essential | Tárrega (1909) | Adelita (mazurka) | 1902 (Antich y Tena) [M] | [memory] G5-6 | melody with slides, held bass | two-voice (+inner) | ok | manual entry from PD edition: Antich y Tena (Valencia) 1902 print; the PD Mutopia file is a duo ([IMSLP](https://imslp.org/wiki/Adelita_(T%C3%A1rrega,_Francisco))) |
| 79 | Distinctive | Brahms (1897) | Waltz, Op.39 No.9 (guitar transcription by the Mutopia typesetter) | 1866 [M] | [memory] G5-6 | melody + bass in G | two-voice | ok | Mutopia: [brahms-vals9.ly](https://www.mutopiaproject.org/ftp/BrahmsJ/O39/brahms-vals9/brahms-vals9.ly) (3.7K) + [brahms-vals9.mid](https://www.mutopiaproject.org/ftp/BrahmsJ/O39/brahms-vals9/brahms-vals9.mid) (2.3K); licence: **Public Domain** |

### Level 7 (about Grade 7): 10 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Placement / why | Trains | Texture | Mic | Source |
|---|---|---|---|---|---|---|---|---|---|
| 80 | Essential | Sor (1839) | Andante allegro, Op.6 No.9 | 1815 [M] | [checked] ABRSM Guitar 2019 G7 List B | two-voice study, shifts | two-voice | ok | manual entry from PD edition: Mutopia file is CC BY-SA; 19th-c. Op.6 print ([IMSLP](https://imslp.org/wiki/12_Etudes,_Op.6_(Sor,_Fernando))) |
| 81 | Essential | Carcassi (1853) | Étude in A minor, Op.60 No.17 | before 1853 [M] | [checked] ABRSM Guitar 2019 G7 List B | fast arpeggio, shifts | arpeggio | good | manual entry from PD edition: Mutopia file is CC BY-SA; Schott 19th-c. scan ([IMSLP](https://imslp.org/wiki/Etudes,_Op.60_(Carcassi,_Matteo))) |
| 82 | Essential | Tárrega (1909) | Pavana | 1902 [M] (verify 1st-print year) | [checked] ABRSM Guitar 2019 G7 List B | melody over chords, tone colour | two-voice (+chords) | ok | manual entry from PD edition: pre-1930 Spanish print scan ([IMSLP](https://imslp.org/wiki/Pavana_(T%C3%A1rrega,_Francisco))) |
| 83 | Essential | Coste (1883) | Pas redoublé, Op.51 No.13 | c.1880 [M] | [checked] ABRSM Guitar 2019 G7 List B | march, articulation | two-voice | ok | manual entry from PD edition: pre-1930 Op.51 print scan ([IMSLP](https://imslp.org/wiki/R%C3%A9cr%C3%A9ation_du_guitariste,_Op.51_(Coste,_Napol%C3%A9on))) |
| 84 | Essential | J.S. Bach (1750) | Allemande, Suite in E minor BWV 996 | 1897 BG [M] | [checked] ABRSM Guitar 2019 G7 List A (trans. Koonce/Willard) | 2-voice counterpoint, ornaments | two-voice | good | manual entry from PD edition: Bach-Gesellschaft scan; own guitar text, E minor ([IMSLP](https://imslp.org/wiki/Suite_in_E_minor,_BWV_996_(Bach,_Johann_Sebastian))) |
| 85 | Essential | Sanz (1710) | Pavanas (own transcription) | 1674 [M] | [checked] ABRSM Guitar 2019 G7 List A (trans. Burley) | Baroque variations, campanella | two-voice | ok | manual entry from PD edition: facsimile of Instrucción (1674) ([IMSLP](https://imslp.org/wiki/Instrucci%C3%B3n_de_m%C3%BAsica_sobre_la_guitarra_espa%C3%B1ola_(Sanz,_Gaspar))) |
| 86 | Essential | J.S. Bach (1750) | Sarabande, Suite BWV 997 (guitar, A minor) | c.1740 ms.; BG 1890s [M] | [memory] G7 | sustained 2-3 voices, ornaments | two-voice | ok | Mutopia: [bwv997-03sarabande.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-03sarabande/bwv997-03sarabande.ly) (4.8K) + [bwv997-03sarabande.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-03sarabande/bwv997-03sarabande.mid) (4.0K); licence: **Public Domain** |
| 87 | Essential | Tárrega (1909) | Estudio en forma de minueto | before 1909 [M] (verify 1st-print year) | [memory] G6-7 | melody + bass, harmonics | two-voice | ok | manual entry from PD edition: pre-1930 Spanish print scan ([IMSLP](https://imslp.org/wiki/Estudio_en_forma_de_minueto_(T%C3%A1rrega,_Francisco))) |
| 88 | Distinctive | Beethoven / arr. Tárrega (1909) | Claro de Luna (Moonlight Sonata I, Tárrega's setting) | c.1885 (Alier, n.d.) [M] | [memory] popular upper-grade arrangement | triplet arpeggio, melody on top | arpeggio | ok | Mutopia: [claro-de-luna.ly](https://www.mutopiaproject.org/ftp/TarregaF/claro-de-luna/claro-de-luna.ly) (14K) + [claro-de-luna.mid](https://www.mutopiaproject.org/ftp/TarregaF/claro-de-luna/claro-de-luna.mid) (9.0K); licence: **Public Domain** |
| 89 | Distinctive | Tárrega (1909) | Endecha y Oremus (two preludes) | before 1930 [M] (verify 1st-print year) | [memory] G6-7 | expressive melody, vibrato, held bass | two-voice | ok | manual entry from PD edition: pre-1930 Spanish print scan ([IMSLP](https://imslp.org/wiki/Endecha_y_Oremus_(T%C3%A1rrega,_Francisco))) |

### Level 8 (Grade 8 / diploma entry): 10 pieces

| # | Flag | Composer (d.) | Piece | 1st pub. | Placement / why | Trains | Texture | Mic | Source |
|---|---|---|---|---|---|---|---|---|---|
| 90 | Essential | J.S. Bach (1750) | Gigue, Suite BWV 997 (guitar, A minor) | c.1740 ms.; BG 1890s [M] | [checked] ABRSM Guitar 2019 G8 List A (trans. Koonce/Willard) | fast 2-voice 6/8 counterpoint | two-voice | good | Mutopia: [bwv997-04gigue.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-04gigue/bwv997-04gigue.ly) (4.9K) + [bwv997-04gigue.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-04gigue/bwv997-04gigue.mid) (4.1K); licence: **Public Domain** |
| 91 | Essential | Carcassi (1853) | Étude in E, Op.60 No.24 | before 1853 [M] | [checked] ABRSM Guitar 2019 G8 List B | fast arpeggio and scale work | arpeggio | good | manual entry from PD edition: Mutopia file is CC BY-SA; Schott 19th-c. scan ([IMSLP](https://imslp.org/wiki/Etudes,_Op.60_(Carcassi,_Matteo))) |
| 92 | Essential | Coste (1883) | Étude in E minor "Scherzando", Op.38 No.8 | 1873 [M] | [checked] ABRSM Guitar 2019 G8 List B | velocity, slurs | single-line / two-voice | good | manual entry from PD edition: pre-1930 Op.38 print scan ([IMSLP](https://imslp.org/wiki/25_%C3%89tudes,_Op.38_(Coste,_Napol%C3%A9on))) |
| 93 | Essential | Mertz (1856) | Tarantelle (Bardenklänge, Op.13) | 1847-52 [M] | [checked] ABRSM Guitar 2019 G8 List B | velocity in 6/8, p-i-m figures | arpeggio | good | manual entry from PD edition: Haslinger 1847-52 print scan ([IMSLP](https://imslp.org/wiki/Bardenkl%C3%A4nge,_Op.13_(Mertz,_Johann_Kaspar))) |
| 94 | Essential | J.S. Bach (1750) | Double, Suite BWV 997 (guitar, A minor) | c.1740 ms.; BG 1890s [M] | [memory] G8/diploma | continuous single-line semiquavers | single-line | good | Mutopia: [bwv997-05double.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-05double/bwv997-05double.ly) (5.4K) + [bwv997-05double.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-05double/bwv997-05double.mid) (5.4K); licence: **Public Domain** |
| 95 | Essential | J.S. Bach (1750) | Prelude, Suite BWV 997 (guitar, A minor) | c.1740 ms.; BG 1890s [M] | [memory] diploma | free prelude, 2 voices | two-voice | good | Mutopia: [bwv997-01prelude.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-01prelude/bwv997-01prelude.ly) (6.3K) + [bwv997-01prelude.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-01prelude/bwv997-01prelude.mid) (8.0K); licence: **Public Domain** |
| 96 | Essential | J.S. Bach (1750) | Fuga, Suite BWV 997 (guitar, A minor) | c.1740 ms.; BG 1890s [M] | [memory] diploma | 3-voice fugue | two-voice (3 in places) | ok | Mutopia: [bwv997-02fuga.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-02fuga/bwv997-02fuga.ly) (10K) + [bwv997-02fuga.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-02fuga/bwv997-02fuga.mid) (13K); licence: **Public Domain** |
| 97 | Essential | Sor (1839) | Étude in E minor, Op.6 No.11 | 1815 [M] | [memory] G8/diploma | p-i-m-a arpeggio with melody and bass | arpeggio | good | manual entry from PD edition: Mutopia file is CC BY-SA; 19th-c. Op.6 print ([IMSLP](https://imslp.org/wiki/12_Etudes,_Op.6_(Sor,_Fernando))) |
| 98 | Essential | Tárrega (1909) | Capricho árabe | 1902 [M] (verify 1st-print year) | [memory] G8/diploma | expressive melody, slurs, held bass | two-voice (+chords) | ok | manual entry from PD edition: pre-1930 Spanish print scan ([IMSLP](https://imslp.org/wiki/Capricho_%C3%A1rabe_(T%C3%A1rrega,_Francisco))) |
| 99 | Distinctive | Mertz (1856) | Elegie | before 1930 [M] (verify 1st-print year) | [memory] diploma-level Romantic piece | melody + arpeggio, wide shifts | arpeggio | ok | manual entry from PD edition: pre-1930 print scan ([IMSLP](https://imslp.org/wiki/Elegie_(Mertz,_Johann_Kaspar))) |


## 3. Import notes

- **Sounding pitch.** The app stores pitch at **sounding** pitch. Guitar music is written an octave above sounding pitch
  (treble clef with an 8 below). The low E string sounds E2 (MIDI 40); the top of the range used here is about B5
  (MIDI 83).
- **LilyPond files differ in how they encode this**, so the MIDI octave cannot be assumed:
  - files using `\clef "treble_8"` / `"G_8"` (Bach BWV 997/999, Brahms, Mertz étude, Galilei) code notes at sounding
    pitch, so their MIDI is already at sounding pitch;
  - files using `\transposition c` (the Eggers *Guitar-Skole* set, Carcassi Op.60, Sor Op.35 No.14, Milán) code notes at
    written pitch and tell the MIDI writer to drop an octave, so their MIDI should also be at sounding pitch;
  - Kníže uses `\transposition c,` (two octaves) and may come out an octave too low;
  - Giuliani Op.50, the Horetzky airs, Greensleaves, Sanz and the BWV Anh.114 guitar file declare neither, so their MIDI
    is probably at **written** pitch (an octave too high);
  - Carcassi's Two Minor Preludes and Tárrega's Claro de Luna use `\transpose c c'`, so check them by hand.
- **Rule for the converter:** after conversion, check the lowest note. If it is above E3 (MIDI 52) for a piece that
  clearly uses the bass strings, shift the whole piece down 12. If it is below E2 (MIDI 40), shift up 12. Then verify
  against the scan. Store the chosen offset with the piece.
- **Bar-by-bar check** against a pre-1930 scan before shipping, as `classicalPD.ts` does for piano. Store `source`,
  `licence`, `edition`, `checked`, and for CC BY rows the `attribution` string from §6.
- **Editorial layer.** Enter notes only. Our own fingering (p-i-m-a, left-hand numbers, string circles) goes on top. Do
  not copy fingering or editorial markings from any edition after 1930 (Segovia, Pujol, ABRSM arrangements by Wright,
  and so on).
- **MIDI files** are for cross-checking the note conversion only. Do not ship them as audio.
- **Lute/vihuela/Baroque guitar rows** (Bach BWV 996/997/999, Sanz, Milán, Galilei): the Mutopia guitar settings are
  licensed PD by their typesetters. For the manual Sanz rows, transcribe from the 1674 facsimile ourselves.

## 4. Later / not for the mic

Listed so nothing is lost. None of these files is in the download list.

| Composer | Item | Why not for the mic (yet) | Source |
|---|---|---|---|
| Tárrega | Recuerdos de la Alhambra | tremolo (p-a-m-i at speed): notes too fast and repeated for reliable mic onsets | [IMSLP](https://imslp.org/wiki/Recuerdos_de_la_Alhambra_(T%C3%A1rrega,_Francisco)) |
| Tárrega | Sueño (ABRSM G6 List B [checked]) | tremolo study | [IMSLP](https://imslp.org/wiki/Sue%C3%B1o_(T%C3%A1rrega,_Francisco)) |
| Carcassi | Preludes in Progressive Keys, from Op.59 (Mutopia PD) | cadence-and-chord preludes: block chords dominate | Mutopia folder `ftp/CarcassiM/O59/CarcassiMethodPreludes/` |
| Kníže | Twelve Monferrine, Nos.1-12 (Mutopia PD) | melody harmonised in chords on most beats | Mutopia folder `ftp/KnjzeF/knjze12monferA/` |
| Kníže | Six Progressive Studies, Nos.I, II, IV, VI (Mutopia PD) | chord-heavy texture (No.III and No.V are in the main tables) | Mutopia folder `ftp/KnjzeF/SixStudiesA/` |
| Matiegka | Nos.2-5: Rondo, Andante, Menuetto, Siciliano (Mutopia PD, Boije No.345) | chordal accompaniment throughout | Mutopia folder `ftp/MatiegkaWT/Matiegka2/` |
| Worrall / arr. J.T.R. | Spanish Fandango (1882, Mutopia PD) | strummed chords, parlour piece | Mutopia folder `ftp/WorrallH/SpanishFandango1882/` |
| Fauré | Sicilienne Op.78, guitar transcription (Mutopia PD) | chordal transcription | Mutopia folder `ftp/FaureG/O78/faure-sicilienne-guitare-doigtee/` |
| Giuliani | Le Papillon Op.50 Nos.21, 23, 25, 27 (Mutopia CC BY 3.0) | more chords per bar than the rest of the set | Mutopia folder `ftp/GiulianiM/O50/` |
| Horetzky | the other ~50 airs of the set (Mutopia PD) | chords on most beats | Mutopia folder `ftp/HoretzkyF/` |
| Duos (Mutopia PD, arr./ed. J. J. Olson) | Lágrima, Adelita, Moonlight I, Pathétique II, Für Elise, Mozart K.265, WTC I Prelude 1 | two-guitar scores, not solo; could later feed a play-along mode | Mutopia folder `ftp/TarregaF/lagrima-duo/` |
| Giuliani | 120 right-hand arpeggios, Op.1 Part 1 | a drill, not a piece; time-separated patterns could feed the technique track instead | [IMSLP](https://imslp.org/wiki/Studio_per_la_chitarra,_Op.1_(Giuliani,_Mauro)) |

## 5. Rights notes and exclusions

**Rights notes on included rows**
- **Eggers *Guitar-Skole*.** Adolph Julius Eggers (1859–1919), *Guitar-Skole*, Copenhagen: Det Nordiske Forlag (Henrik
  Hennings), 1900 [checked via IMSLP search result]. Any editing by Eggers is PD. Mutopia typesetter Louie van Bommel
  licensed the files CC BY. **Licence version:** the stale mirror listing shows "Creative Commons Attribution 3.0" for
  the CC BY pieces it lists; the current source headers show **CC BY 4.0** for the 7 Carulli pieces and 3.0 for the other 16 (No.2 is CC BY-SA and not used). Use the current
  header (4.0) for Carulli; both versions only require credit.
- **Giuliani Op.50.** Licence "Creative Commons Attribution 3.0" in both the mirror listing and the current header;
  typeset by Stephen Rhen from a copy in the Music Library of Sweden.
- **Boije-collection files** (Horetzky, Kníže, Matiegka): the Mutopia header gives the date as "unk". The Boije prints
  are 19th-century [memory], and the composers died 1870 (Horetzky), 1840 (Kníže) and 1830 (Matiegka). Verify the print
  year of each set before entry.
- **Transcriptions licensed PD by their typesetters:** Brahms Waltzes Op.39 Nos.3, 9 (P. Bozzo), Bach BWV 997 settings
  (David Megginson), BWV 999 (Jakob Bagterp), BWV Anh.114 guitar (Emre Akbas). The composers are long PD; the transcriber
  waived rights by choosing PD.
- **Claro de Luna** is Tárrega's own setting (Madrid: Ildefonso Alier, n.d., c.1885 per the Mutopia header), typeset
  and licensed PD by Jeffrey Olson. The same typesetter's PD **duos** (Lágrima, Adelita, Moonlight) add his own second
  guitar; they are in §4, not used as solo sources.
- **Tárrega first editions.** Only about 19 of his works were printed in his lifetime; many first editions are
  posthumous. Adelita: Antich y Tena 1902 is the earliest edition found this session; Lágrima: Alier, before 1911
  [memory]. For Endecha y Oremus, Estudio en forma de minueto, Pavana and Capricho árabe, confirm a pre-1930 first print
  before entry.
- **Avoid modern editions as note sources.** ABRSM's own books use arrangements by Wright, Batchelar and others (in
  copyright). Enter the composer's original from the old print, even where the ABRSM row is the placement evidence.

**Excluded (listed for the owner, not in the tables)**

| Piece / composer | Why excluded | What would clear it |
|---|---|---|
| Villa-Lobos, all works | Died 1959 (life + 70 fails) | Nothing before 2030 |
| Barrios Mangoré (d.1944), e.g. *La Catedral* (Preludio "Saudade" is ABRSM G8 [checked]), *Un sueño en la floresta*, *Preludio en Mi menor* | Life + 70 is fine, but most Barrios first publications are posthumous or after 1930 [memory]; *La Catedral* was completed in its 3-movement form in 1938/39 [memory]; IMSLP pages exist for some pieces but the first-print year was not verified | Per-piece proof of a ≤1930 first print |
| Ponce (d.1948), Suite in A minor Gavotte (ABRSM G8 [checked]) | Composed c.1929–31 and first printed later [memory]; Segovia-era edition | Confirm a ≤1930 print (unlikely) |
| Sagreras (d.1942), *El colibrí* (ABRSM G8 [checked]); *Las primeras lecciones* | Life + 70 is fine; first-print years not confirmed (some volumes after 1930 [memory]) | Confirm each print year |
| "Romanza" / "Spanish Romance" (anon.) | Authorship and first print unclear; modern editions dominate | A dated pre-1930 print |
| Llobet (d.1938), Catalan folk-song settings | Mostly chordal; print years vary | Per-piece year; would go to §4 anyway |
| Segovia transcriptions/editions (d.1987), Pujol (d.1980), Torroba, Turina's Segovia editions | Editor or composer in copyright | Use only pre-1930 originals |
| ABRSM arrangements (Wright, Batchelar, Burley transcriptions, etc.) | Modern arrangements | Enter the original instead |
| Mutopia CC BY-SA files (Sor Op.60/35/6/29, Giuliani Op.1/51/100, Carcassi Op.60 most, Aguado, Tárrega Adelita/Capricho árabe solo) | Licence not allowed | Manual entry from a PD print (done in the tables where canonical) |

## 6. Credit text for CC BY rows

Show this text wherever the piece is shown (piece info screen and credits page):

- **Creative Commons Attribution 3.0** (rows 14, 15, 16, 22, 23, 24, 25, 36, 37, 38, 39, 51, 52, 53): "Typeset by Stephen Rhen for the Mutopia Project (www.mutopiaproject.org) from a copy in Statens musikbibliotek (Music Library of Sweden). Licensed under CC BY 3.0."
- **Creative Commons Attribution 3.0** (rows 18, 19, 28, 29, 30, 40, 41, 43, 44, 48, 55, 56, 57, 58): "Typeset by Louie van Bommel for the Mutopia Project (www.mutopiaproject.org) from A. Eggers, Guitar-Skole (Copenhagen, 1900; Royal Danish Library). Licensed under CC BY 3.0."
- **Creative Commons Attribution 4.0** (rows 1, 17, 27, 42, 54): "Typeset by Louie van Bommel for the Mutopia Project (www.mutopiaproject.org) from A. Eggers, Guitar-Skole (Copenhagen, 1900; Royal Danish Library). Licensed under CC BY 4.0."

## 7. Download list (one approval step)

**What the approval covers**
- **130 files** from www.mutopiaproject.org: 65 LilyPond sources (.ly or -lys.zip) + 65 MIDI (.mid or
  -mids.zip), for the 65 Mutopia rows.
- **Total about 496 KB (0.48 MB)**, from the FTP folder index sizes as captured by the Wayback Machine (the
  snapshot date is in the last column; a file may have been updated since).
- **Licences:** 64 files are **Public Domain**; 66 files are **CC BY** (3.0 or 4.0) and need the credit text
  in §6. None is CC BY-SA.
- **Every URL** below was seen in the Mutopia mirror listing and/or an FTP folder index snapshot. Mutopia itself refused
  connections from this session (HTTP 403), so the download may need to run from another network, or via the ibiblio
  mirror's FTP area.

**After download (suggested)**
1. Keep the files outside `src/` as source material.
2. Convert the .ly to our format with a script, fixing the octave (§3).
3. Check every bar against a pre-1930 scan before shipping.
4. Store `source`, `licence`, `edition`, `checked` and, for CC BY rows, `attribution` per piece.

**Manual-entry rows** need no download approval for note data: IMSLP scans are only read on screen. Downloading the PDF
scans would be a separate approval, listed per piece on request.

| Row | Level | File | Size | Licence | URL seen in |
|---|---|---|---|---|---|
| 1 | 0 | [CarulliF/guitar-skole-no-01/guitar-skole-no-01-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-01/guitar-skole-no-01-lys.zip) | 10K | Creative Commons Attribution 4.0 | mirror listing id=1656; FTP index (Wayback 2025-07-19) |
| 1 | 0 | [CarulliF/guitar-skole-no-01/guitar-skole-no-01.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-01/guitar-skole-no-01.mid) | 1.1K | Creative Commons Attribution 4.0 | mirror listing id=1656; FTP index (Wayback 2025-07-19) |
| 4 | 0 | [HoretzkyF/horetzky8/horetzky8.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky8/horetzky8.ly) | 5.2K | Public Domain | mirror listing id=1097; FTP index (Wayback 2026-07-14) |
| 4 | 0 | [HoretzkyF/horetzky8/horetzky8.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky8/horetzky8.mid) | 1.0K | Public Domain | mirror listing id=1097; FTP index (Wayback 2026-07-14) |
| 5 | 0 | [HoretzkyF/horetzky39/horetzky39.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky39/horetzky39.ly) | 6.0K | Public Domain | mirror listing id=1129; FTP index (Wayback 2019-09-19) |
| 5 | 0 | [HoretzkyF/horetzky39/horetzky39.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky39/horetzky39.mid) | 2.9K | Public Domain | mirror listing id=1129; FTP index (Wayback 2019-09-19) |
| 6 | 0 | [HoretzkyF/horetzky6/horetzky6.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky6/horetzky6.ly) | 5.4K | Public Domain | mirror listing id=1095; FTP index (Wayback 2026-07-14) |
| 6 | 0 | [HoretzkyF/horetzky6/horetzky6.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky6/horetzky6.mid) | 1.3K | Public Domain | mirror listing id=1095; FTP index (Wayback 2026-07-14) |
| 7 | 0 | [HoretzkyF/horetzky5/horetzky5.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky5/horetzky5.ly) | 5.6K | Public Domain | mirror listing id=1094; FTP index (Wayback 2026-07-14) |
| 7 | 0 | [HoretzkyF/horetzky5/horetzky5.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky5/horetzky5.mid) | 1.6K | Public Domain | mirror listing id=1094; FTP index (Wayback 2026-07-14) |
| 8 | 0 | [HoretzkyF/horetzky58/horetzky58.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky58/horetzky58.ly) | 5.4K | Public Domain | mirror listing id=1155; FTP index (Wayback 2019-09-22) |
| 8 | 0 | [HoretzkyF/horetzky58/horetzky58.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky58/horetzky58.mid) | 1.8K | Public Domain | mirror listing id=1155; FTP index (Wayback 2019-09-22) |
| 9 | 0 | [HoretzkyF/horetzky46/horetzky46.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky46/horetzky46.ly) | 5.7K | Public Domain | mirror listing id=1143; FTP index (Wayback 2019-08-18) |
| 9 | 0 | [HoretzkyF/horetzky46/horetzky46.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky46/horetzky46.mid) | 1.9K | Public Domain | mirror listing id=1143; FTP index (Wayback 2019-08-18) |
| 10 | 0 | [HoretzkyF/horetzky10/horetzky10.ly](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky10/horetzky10.ly) | 5.3K | Public Domain | mirror listing id=1099; FTP index (Wayback 2026-07-14) |
| 10 | 0 | [HoretzkyF/horetzky10/horetzky10.mid](https://www.mutopiaproject.org/ftp/HoretzkyF/horetzky10/horetzky10.mid) | 1.2K | Public Domain | mirror listing id=1099; FTP index (Wayback 2026-07-14) |
| 14 | 1 | [GiulianiM/O50/giuliani-op50n01/giuliani-op50n01.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n01/giuliani-op50n01.ly) | 2.5K | Creative Commons Attribution 3.0 | mirror listing id=1329; FTP index (Wayback 2024-11-12) |
| 14 | 1 | [GiulianiM/O50/giuliani-op50n01/giuliani-op50n01.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n01/giuliani-op50n01.mid) | 1.6K | Creative Commons Attribution 3.0 | mirror listing id=1329; FTP index (Wayback 2024-11-12) |
| 15 | 1 | [GiulianiM/O50/giuliani-op50n02/giuliani-op50n02.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n02/giuliani-op50n02.ly) | 2.8K | Creative Commons Attribution 3.0 | mirror listing id=1330; FTP index (Wayback 2024-06-13) |
| 15 | 1 | [GiulianiM/O50/giuliani-op50n02/giuliani-op50n02.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n02/giuliani-op50n02.mid) | 2.4K | Creative Commons Attribution 3.0 | mirror listing id=1330; FTP index (Wayback 2024-06-13) |
| 16 | 1 | [GiulianiM/O50/giuliani-op50n03/giuliani-op50n03.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n03/giuliani-op50n03.ly) | 2.8K | Creative Commons Attribution 3.0 | mirror listing id=1331; FTP index (Wayback 2025-04-21) |
| 16 | 1 | [GiulianiM/O50/giuliani-op50n03/giuliani-op50n03.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n03/giuliani-op50n03.mid) | 1.6K | Creative Commons Attribution 3.0 | mirror listing id=1331; FTP index (Wayback 2025-04-21) |
| 17 | 1 | [CarulliF/guitar-skole-no-06/guitar-skole-no-06-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-06/guitar-skole-no-06-lys.zip) | 11K | Creative Commons Attribution 4.0 | mirror listing id=1660; FTP index (Wayback 2025-05-21) |
| 17 | 1 | [CarulliF/guitar-skole-no-06/guitar-skole-no-06.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-06/guitar-skole-no-06.mid) | 1.1K | Creative Commons Attribution 4.0 | mirror listing id=1660; FTP index (Wayback 2025-05-21) |
| 18 | 1 | [SorF/guitar-skole-no-03/guitar-skole-no-03-lys.zip](https://www.mutopiaproject.org/ftp/SorF/guitar-skole-no-03/guitar-skole-no-03-lys.zip) | 4.3K | Creative Commons Attribution 3.0 | mirror listing id=1657; FTP index (Wayback 2018-12-13) |
| 18 | 1 | [SorF/guitar-skole-no-03/guitar-skole-no-03.mid](https://www.mutopiaproject.org/ftp/SorF/guitar-skole-no-03/guitar-skole-no-03.mid) | 1.2K | Creative Commons Attribution 3.0 | mirror listing id=1657; FTP index (Wayback 2018-12-13) |
| 19 | 1 | [MertzJK/guitar-skole-no-04/guitar-skole-no-04-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-04/guitar-skole-no-04-lys.zip) | 4.3K | Creative Commons Attribution 3.0 | mirror listing id=1658; FTP index (Wayback 2018-12-13) |
| 19 | 1 | [MertzJK/guitar-skole-no-04/guitar-skole-no-04.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-04/guitar-skole-no-04.mid) | 903 | Creative Commons Attribution 3.0 | mirror listing id=1658; FTP index (Wayback 2018-12-13) |
| 20 | 1 | [Traditional/Greensleaves/Greensleaves.ly](https://www.mutopiaproject.org/ftp/Traditional/Greensleaves/Greensleaves.ly) | 2.3K | Public Domain | mirror listing id=109; FTP index (Wayback 2026-07-12) |
| 20 | 1 | [Traditional/Greensleaves/Greensleaves.mid](https://www.mutopiaproject.org/ftp/Traditional/Greensleaves/Greensleaves.mid) | 1.0K | Public Domain | mirror listing id=109; FTP index (Wayback 2026-07-12) |
| 22 | 2 | [GiulianiM/O50/giuliani-op50n04/giuliani-op50n04.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n04/giuliani-op50n04.ly) | 2.5K | Creative Commons Attribution 3.0 | mirror listing id=1332; FTP index (Wayback 2025-07-20) |
| 22 | 2 | [GiulianiM/O50/giuliani-op50n04/giuliani-op50n04.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n04/giuliani-op50n04.mid) | 1.5K | Creative Commons Attribution 3.0 | mirror listing id=1332; FTP index (Wayback 2025-07-20) |
| 23 | 2 | [GiulianiM/O50/giuliani-op50n08/giuliani-op50n08.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n08/giuliani-op50n08.ly) | 2.7K | Creative Commons Attribution 3.0 | mirror listing id=1336; FTP index (Wayback 2025-04-21) |
| 23 | 2 | [GiulianiM/O50/giuliani-op50n08/giuliani-op50n08.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n08/giuliani-op50n08.mid) | 1.8K | Creative Commons Attribution 3.0 | mirror listing id=1336; FTP index (Wayback 2025-04-21) |
| 24 | 2 | [GiulianiM/O50/giuliani-op50n11/giuliani-op50n11.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n11/giuliani-op50n11.ly) | 2.4K | Creative Commons Attribution 3.0 | mirror listing id=1339; FTP index (Wayback 2025-07-20) |
| 24 | 2 | [GiulianiM/O50/giuliani-op50n11/giuliani-op50n11.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n11/giuliani-op50n11.mid) | 1.3K | Creative Commons Attribution 3.0 | mirror listing id=1339; FTP index (Wayback 2025-07-20) |
| 25 | 2 | [GiulianiM/O50/giuliani-op50n13/giuliani-op50n13.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n13/giuliani-op50n13.ly) | 2.5K | Creative Commons Attribution 3.0 | mirror listing id=1341; FTP index (Wayback 2025-03-28) |
| 25 | 2 | [GiulianiM/O50/giuliani-op50n13/giuliani-op50n13.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n13/giuliani-op50n13.mid) | 1.4K | Creative Commons Attribution 3.0 | mirror listing id=1341; FTP index (Wayback 2025-03-28) |
| 26 | 2 | [BachJS/BWVAnh114/anna-magdalena-04-guitar/anna-magdalena-04-guitar.ly](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04-guitar/anna-magdalena-04-guitar.ly) | 3.0K | Public Domain | mirror listing id=102; FTP index (Wayback 2026-06-11) |
| 26 | 2 | [BachJS/BWVAnh114/anna-magdalena-04-guitar/anna-magdalena-04-guitar.mid](https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04-guitar/anna-magdalena-04-guitar.mid) | 1.8K | Public Domain | mirror listing id=102; FTP index (Wayback 2026-06-11) |
| 27 | 2 | [CarulliF/guitar-skole-no-08/guitar-skole-no-08-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-08/guitar-skole-no-08-lys.zip) | 10K | Creative Commons Attribution 4.0 | mirror listing id=1662; FTP index (Wayback 2025-09-15) |
| 27 | 2 | [CarulliF/guitar-skole-no-08/guitar-skole-no-08.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-08/guitar-skole-no-08.mid) | 1.3K | Creative Commons Attribution 4.0 | mirror listing id=1662; FTP index (Wayback 2025-09-15) |
| 28 | 2 | [SorF/guitar-skole-no-18/guitar-skole-no-18-lys.zip](https://www.mutopiaproject.org/ftp/SorF/guitar-skole-no-18/guitar-skole-no-18-lys.zip) | 4.4K | Creative Commons Attribution 3.0 | mirror listing id=1672; FTP index (Wayback 2018-12-13) |
| 28 | 2 | [SorF/guitar-skole-no-18/guitar-skole-no-18.mid](https://www.mutopiaproject.org/ftp/SorF/guitar-skole-no-18/guitar-skole-no-18.mid) | 1.1K | Creative Commons Attribution 3.0 | mirror listing id=1672; FTP index (Wayback 2018-12-13) |
| 29 | 2 | [CosteN/guitar-skole-no-10/guitar-skole-no-10-lys.zip](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-10/guitar-skole-no-10-lys.zip) | 4.3K | Creative Commons Attribution 3.0 | mirror listing id=1664; FTP index (Wayback 2018-12-13) |
| 29 | 2 | [CosteN/guitar-skole-no-10/guitar-skole-no-10.mid](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-10/guitar-skole-no-10.mid) | 853 | Creative Commons Attribution 3.0 | mirror listing id=1664; FTP index (Wayback 2018-12-13) |
| 30 | 2 | [MertzJK/guitar-skole-no-05/guitar-skole-no-05-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-05/guitar-skole-no-05-lys.zip) | 4.4K | Creative Commons Attribution 3.0 | mirror listing id=1659; FTP index (Wayback 2019-07-23) |
| 30 | 2 | [MertzJK/guitar-skole-no-05/guitar-skole-no-05.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-05/guitar-skole-no-05.mid) | 1.4K | Creative Commons Attribution 3.0 | mirror listing id=1659; FTP index (Wayback 2019-07-23) |
| 31 | 2 | [GalileiV/saltarello/saltarello.ly](https://www.mutopiaproject.org/ftp/GalileiV/saltarello/saltarello.ly) | 5.6K | Public Domain | mirror listing id=110; FTP index (Wayback 2026-05-18) |
| 31 | 2 | [GalileiV/saltarello/saltarello.mid](https://www.mutopiaproject.org/ftp/GalileiV/saltarello/saltarello.mid) | 1.9K | Public Domain | mirror listing id=110; FTP index (Wayback 2026-05-18) |
| 32 | 2 | [KnjzeF/SixStudiesC/SixStudiesC.ly](https://www.mutopiaproject.org/ftp/KnjzeF/SixStudiesC/SixStudiesC.ly) | 7.8K | Public Domain | mirror listing id=1060; FTP index (Wayback 2026-05-13) |
| 32 | 2 | [KnjzeF/SixStudiesC/SixStudiesC.mid](https://www.mutopiaproject.org/ftp/KnjzeF/SixStudiesC/SixStudiesC.mid) | 6.5K | Public Domain | mirror listing id=1060; FTP index (Wayback 2026-05-13) |
| 36 | 3 | [GiulianiM/O50/giuliani-op50n12/giuliani-op50n12.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n12/giuliani-op50n12.ly) | 2.3K | Creative Commons Attribution 3.0 | mirror listing id=1340; FTP index (Wayback 2024-08-15) |
| 36 | 3 | [GiulianiM/O50/giuliani-op50n12/giuliani-op50n12.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n12/giuliani-op50n12.mid) | 1.2K | Creative Commons Attribution 3.0 | mirror listing id=1340; FTP index (Wayback 2024-08-15) |
| 37 | 3 | [GiulianiM/O50/giuliani-op50n15/giuliani-op50n15.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n15/giuliani-op50n15.ly) | 2.6K | Creative Commons Attribution 3.0 | mirror listing id=1343; FTP index (Wayback 2025-05-18) |
| 37 | 3 | [GiulianiM/O50/giuliani-op50n15/giuliani-op50n15.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n15/giuliani-op50n15.mid) | 1.6K | Creative Commons Attribution 3.0 | mirror listing id=1343; FTP index (Wayback 2025-05-18) |
| 38 | 3 | [GiulianiM/O50/giuliani-op50n19/giuliani-op50n19.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n19/giuliani-op50n19.ly) | 2.5K | Creative Commons Attribution 3.0 | mirror listing id=1347; FTP index (Wayback 2025-05-13) |
| 38 | 3 | [GiulianiM/O50/giuliani-op50n19/giuliani-op50n19.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n19/giuliani-op50n19.mid) | 1.7K | Creative Commons Attribution 3.0 | mirror listing id=1347; FTP index (Wayback 2025-05-13) |
| 39 | 3 | [GiulianiM/O50/giuliani-op50n22/giuliani-op50n22.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n22/giuliani-op50n22.ly) | 2.7K | Creative Commons Attribution 3.0 | mirror listing id=1350; FTP index (Wayback 2025-06-20) |
| 39 | 3 | [GiulianiM/O50/giuliani-op50n22/giuliani-op50n22.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n22/giuliani-op50n22.mid) | 1.9K | Creative Commons Attribution 3.0 | mirror listing id=1350; FTP index (Wayback 2025-06-20) |
| 40 | 3 | [CarcassiM/guitar-skole-no-15/guitar-skole-no-15-lys.zip](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-15/guitar-skole-no-15-lys.zip) | 4.5K | Creative Commons Attribution 3.0 | mirror listing id=1669; FTP index (Wayback 2018-12-13) |
| 40 | 3 | [CarcassiM/guitar-skole-no-15/guitar-skole-no-15.mid](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-15/guitar-skole-no-15.mid) | 1.7K | Creative Commons Attribution 3.0 | mirror listing id=1669; FTP index (Wayback 2018-12-13) |
| 41 | 3 | [CarcassiM/guitar-skole-no-22/guitar-skole-no-22-lys.zip](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-22/guitar-skole-no-22-lys.zip) | 4.5K | Creative Commons Attribution 3.0 | mirror listing id=1676; FTP index (Wayback 2018-12-13) |
| 41 | 3 | [CarcassiM/guitar-skole-no-22/guitar-skole-no-22.mid](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-22/guitar-skole-no-22.mid) | 1.5K | Creative Commons Attribution 3.0 | mirror listing id=1676; FTP index (Wayback 2018-12-13) |
| 42 | 3 | [CarulliF/guitar-skole-no-11/guitar-skole-no-11-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-11/guitar-skole-no-11-lys.zip) | 10K | Creative Commons Attribution 4.0 | mirror listing id=1665; FTP index (Wayback 2025-10-15) |
| 42 | 3 | [CarulliF/guitar-skole-no-11/guitar-skole-no-11.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-11/guitar-skole-no-11.mid) | 1.3K | Creative Commons Attribution 4.0 | mirror listing id=1665; FTP index (Wayback 2025-10-15) |
| 43 | 3 | [CosteN/guitar-skole-no-24/guitar-skole-no-24-lys.zip](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-24/guitar-skole-no-24-lys.zip) | 4.4K | Creative Commons Attribution 3.0 | mirror listing id=1678; FTP index (Wayback 2018-12-13) |
| 43 | 3 | [CosteN/guitar-skole-no-24/guitar-skole-no-24.mid](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-24/guitar-skole-no-24.mid) | 1.0K | Creative Commons Attribution 3.0 | mirror listing id=1678; FTP index (Wayback 2018-12-13) |
| 44 | 3 | [MertzJK/guitar-skole-no-07/guitar-skole-no-07-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-07/guitar-skole-no-07-lys.zip) | 4.3K | Creative Commons Attribution 3.0 | mirror listing id=1661; FTP index (Wayback 2018-12-13) |
| 44 | 3 | [MertzJK/guitar-skole-no-07/guitar-skole-no-07.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-07/guitar-skole-no-07.mid) | 1.5K | Creative Commons Attribution 3.0 | mirror listing id=1661; FTP index (Wayback 2018-12-13) |
| 45 | 3 | [SanzG/sanz-1/sanz-1.ly](https://www.mutopiaproject.org/ftp/SanzG/sanz-1/sanz-1.ly) | 3.5K | Public Domain | mirror listing id=380; FTP index (Wayback 2025-06-20) |
| 45 | 3 | [SanzG/sanz-1/sanz-1.mid](https://www.mutopiaproject.org/ftp/SanzG/sanz-1/sanz-1.mid) | 2.3K | Public Domain | mirror listing id=380; FTP index (Wayback 2025-06-20) |
| 46 | 3 | [KnjzeF/SixStudiesE/SixStudiesE.ly](https://www.mutopiaproject.org/ftp/KnjzeF/SixStudiesE/SixStudiesE.ly) | 8.2K | Public Domain | mirror listing id=1062; FTP index (Wayback 2026-05-13) |
| 46 | 3 | [KnjzeF/SixStudiesE/SixStudiesE.mid](https://www.mutopiaproject.org/ftp/KnjzeF/SixStudiesE/SixStudiesE.mid) | 5.4K | Public Domain | mirror listing id=1062; FTP index (Wayback 2026-05-13) |
| 48 | 4 | [MertzJK/guitar-skole-no-09/guitar-skole-no-09-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-09/guitar-skole-no-09-lys.zip) | 4.4K | Creative Commons Attribution 3.0 | mirror listing id=1663; FTP index (Wayback 2018-12-13) |
| 48 | 4 | [MertzJK/guitar-skole-no-09/guitar-skole-no-09.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-09/guitar-skole-no-09.mid) | 1.9K | Creative Commons Attribution 3.0 | mirror listing id=1663; FTP index (Wayback 2018-12-13) |
| 49 | 4 | [CarcassiM/O60/carcassi-op60-01/carcassi-op60-01.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-01/carcassi-op60-01.ly) | 3.8K | Public Domain | mirror listing id=13; FTP index (Wayback 2026-04-14) |
| 49 | 4 | [CarcassiM/O60/carcassi-op60-01/carcassi-op60-01.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-01/carcassi-op60-01.mid) | 3.1K | Public Domain | mirror listing id=13; FTP index (Wayback 2026-04-14) |
| 50 | 4 | [SorF/O35/Sor_Etude_Opus35_14/Sor_Etude_Opus35_14.ly](https://www.mutopiaproject.org/ftp/SorF/O35/Sor_Etude_Opus35_14/Sor_Etude_Opus35_14.ly) | 3.2K | Public Domain | mirror listing id=64; FTP index (Wayback 2018-12-13) |
| 50 | 4 | [SorF/O35/Sor_Etude_Opus35_14/Sor_Etude_Opus35_14.mid](https://www.mutopiaproject.org/ftp/SorF/O35/Sor_Etude_Opus35_14/Sor_Etude_Opus35_14.mid) | 1.8K | Public Domain | mirror listing id=64; FTP index (Wayback 2018-12-13) |
| 51 | 4 | [GiulianiM/O50/giuliani-op50n24/giuliani-op50n24.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n24/giuliani-op50n24.ly) | 2.9K | Creative Commons Attribution 3.0 | mirror listing id=1352; FTP index (Wayback 2025-02-14) |
| 51 | 4 | [GiulianiM/O50/giuliani-op50n24/giuliani-op50n24.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n24/giuliani-op50n24.mid) | 2.1K | Creative Commons Attribution 3.0 | mirror listing id=1352; FTP index (Wayback 2025-02-14) |
| 52 | 4 | [GiulianiM/O50/giuliani-op50n29/giuliani-op50n29.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n29/giuliani-op50n29.ly) | 3.3K | Creative Commons Attribution 3.0 | mirror listing id=1357; FTP index (Wayback 2024-10-14) |
| 52 | 4 | [GiulianiM/O50/giuliani-op50n29/giuliani-op50n29.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n29/giuliani-op50n29.mid) | 3.5K | Creative Commons Attribution 3.0 | mirror listing id=1357; FTP index (Wayback 2024-10-14) |
| 53 | 4 | [GiulianiM/O50/giuliani-op50n32/giuliani-op50n32.ly](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n32/giuliani-op50n32.ly) | 3.4K | Creative Commons Attribution 3.0 | mirror listing id=1360; FTP index (Wayback 2025-01-23) |
| 53 | 4 | [GiulianiM/O50/giuliani-op50n32/giuliani-op50n32.mid](https://www.mutopiaproject.org/ftp/GiulianiM/O50/giuliani-op50n32/giuliani-op50n32.mid) | 3.1K | Creative Commons Attribution 3.0 | mirror listing id=1360; FTP index (Wayback 2025-01-23) |
| 54 | 4 | [CarulliF/guitar-skole-no-20/guitar-skole-no-20-lys.zip](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-20/guitar-skole-no-20-lys.zip) | 11K | Creative Commons Attribution 4.0 | mirror listing id=1674; FTP index (Wayback 2025-09-08) |
| 54 | 4 | [CarulliF/guitar-skole-no-20/guitar-skole-no-20.mid](https://www.mutopiaproject.org/ftp/CarulliF/guitar-skole-no-20/guitar-skole-no-20.mid) | 1.7K | Creative Commons Attribution 4.0 | mirror listing id=1674; FTP index (Wayback 2025-09-08) |
| 55 | 4 | [CarcassiM/guitar-skole-no-19/guitar-skole-no-19-lys.zip](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-19/guitar-skole-no-19-lys.zip) | 4.6K | Creative Commons Attribution 3.0 | mirror listing id=1673; FTP index (Wayback 2020-10-26) |
| 55 | 4 | [CarcassiM/guitar-skole-no-19/guitar-skole-no-19.mid](https://www.mutopiaproject.org/ftp/CarcassiM/guitar-skole-no-19/guitar-skole-no-19.mid) | 2.2K | Creative Commons Attribution 3.0 | mirror listing id=1673; FTP index (Wayback 2020-10-26) |
| 56 | 4 | [MertzJK/guitar-skole-no-14/guitar-skole-no-14-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-14/guitar-skole-no-14-lys.zip) | 4.3K | Creative Commons Attribution 3.0 | mirror listing id=1668; FTP index (Wayback 2018-12-13) |
| 56 | 4 | [MertzJK/guitar-skole-no-14/guitar-skole-no-14.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-14/guitar-skole-no-14.mid) | 1.6K | Creative Commons Attribution 3.0 | mirror listing id=1668; FTP index (Wayback 2018-12-13) |
| 57 | 4 | [MertzJK/guitar-skole-no-16/guitar-skole-no-16-lys.zip](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-16/guitar-skole-no-16-lys.zip) | 4.4K | Creative Commons Attribution 3.0 | mirror listing id=1670; FTP index (Wayback 2018-12-13) |
| 57 | 4 | [MertzJK/guitar-skole-no-16/guitar-skole-no-16.mid](https://www.mutopiaproject.org/ftp/MertzJK/guitar-skole-no-16/guitar-skole-no-16.mid) | 1.5K | Creative Commons Attribution 3.0 | mirror listing id=1670; FTP index (Wayback 2018-12-13) |
| 58 | 4 | [CosteN/guitar-skole-no-23/guitar-skole-no-23-lys.zip](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-23/guitar-skole-no-23-lys.zip) | 4.6K | Creative Commons Attribution 3.0 | mirror listing id=1677; FTP index (Wayback 2018-12-13) |
| 58 | 4 | [CosteN/guitar-skole-no-23/guitar-skole-no-23.mid](https://www.mutopiaproject.org/ftp/CosteN/guitar-skole-no-23/guitar-skole-no-23.mid) | 2.4K | Creative Commons Attribution 3.0 | mirror listing id=1677; FTP index (Wayback 2018-12-13) |
| 59 | 4 | [MilanL/milan-pavan2/milan-pavan2.ly](https://www.mutopiaproject.org/ftp/MilanL/milan-pavan2/milan-pavan2.ly) | 3.7K | Public Domain | mirror listing id=24; FTP index (Wayback 2026-09-25) |
| 59 | 4 | [MilanL/milan-pavan2/milan-pavan2.mid](https://www.mutopiaproject.org/ftp/MilanL/milan-pavan2/milan-pavan2.mid) | 1.9K | Public Domain | mirror listing id=24; FTP index (Wayback 2026-09-25) |
| 64 | 5 | [CarcassiM/O60/carcassi-op60-03/carcassi-op60-03.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-03/carcassi-op60-03.ly) | 6.7K | Public Domain | mirror listing id=14; FTP index (Wayback 2018-12-13) |
| 64 | 5 | [CarcassiM/O60/carcassi-op60-03/carcassi-op60-03.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-03/carcassi-op60-03.mid) | 2.6K | Public Domain | mirror listing id=14; FTP index (Wayback 2018-12-13) |
| 65 | 5 | [CarcassiM/O60/carcassi-op60-09/carcassi-op60-09.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-09/carcassi-op60-09.ly) | 5.7K | Public Domain | mirror listing id=306; FTP index (Wayback 2026-04-15) |
| 65 | 5 | [CarcassiM/O60/carcassi-op60-09/carcassi-op60-09.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-09/carcassi-op60-09.mid) | 6.9K | Public Domain | mirror listing id=306; FTP index (Wayback 2026-04-15) |
| 66 | 5 | [CarcassiM/O59/TwoMinorPreludes/TwoMinorPreludes.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O59/TwoMinorPreludes/TwoMinorPreludes.ly) | 8.1K | Public Domain | FTP index (Wayback 2026-04-15) |
| 66 | 5 | [CarcassiM/O59/TwoMinorPreludes/TwoMinorPreludes-mids.zip](https://www.mutopiaproject.org/ftp/CarcassiM/O59/TwoMinorPreludes/TwoMinorPreludes-mids.zip) | 2.4K | Public Domain | FTP index (Wayback 2026-04-15) |
| 67 | 5 | [MertzJK/mertz_etude/mertz_etude.ly](https://www.mutopiaproject.org/ftp/MertzJK/mertz_etude/mertz_etude.ly) | 3.8K | Public Domain | mirror listing id=111; FTP index (Wayback 2018-12-13) |
| 67 | 5 | [MertzJK/mertz_etude/mertz_etude.mid](https://www.mutopiaproject.org/ftp/MertzJK/mertz_etude/mertz_etude.mid) | 2.0K | Public Domain | mirror listing id=111; FTP index (Wayback 2018-12-13) |
| 69 | 5 | [BrahmsJ/O39/brahms-vals3/brahms-vals3.ly](https://www.mutopiaproject.org/ftp/BrahmsJ/O39/brahms-vals3/brahms-vals3.ly) | 3.7K | Public Domain | mirror listing id=264; FTP index (Wayback 2024-10-07) |
| 69 | 5 | [BrahmsJ/O39/brahms-vals3/brahms-vals3.mid](https://www.mutopiaproject.org/ftp/BrahmsJ/O39/brahms-vals3/brahms-vals3.mid) | 2.5K | Public Domain | mirror listing id=264; FTP index (Wayback 2024-10-07) |
| 74 | 6 | [CarcassiM/O60/carcassi-op60-07/carcassi-op60-07.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-07/carcassi-op60-07.ly) | 5.1K | Public Domain | mirror listing id=300; FTP index (Wayback 2026-04-15) |
| 74 | 6 | [CarcassiM/O60/carcassi-op60-07/carcassi-op60-07.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-07/carcassi-op60-07.mid) | 4.0K | Public Domain | mirror listing id=300; FTP index (Wayback 2026-04-15) |
| 75 | 6 | [CarcassiM/O60/carcassi-op60-08/carcassi-op60-08.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-08/carcassi-op60-08.ly) | 4.4K | Public Domain | mirror listing id=15; FTP index (Wayback 2026-04-15) |
| 75 | 6 | [CarcassiM/O60/carcassi-op60-08/carcassi-op60-08.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-08/carcassi-op60-08.mid) | 1.9K | Public Domain | mirror listing id=15; FTP index (Wayback 2026-04-15) |
| 76 | 6 | [CarcassiM/O60/carcassi-op60-15/carcassi-op60-15.ly](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-15/carcassi-op60-15.ly) | 5.4K | Public Domain | mirror listing id=16; FTP index (Wayback 2018-12-13) |
| 76 | 6 | [CarcassiM/O60/carcassi-op60-15/carcassi-op60-15.mid](https://www.mutopiaproject.org/ftp/CarcassiM/O60/carcassi-op60-15/carcassi-op60-15.mid) | 5.6K | Public Domain | mirror listing id=16; FTP index (Wayback 2018-12-13) |
| 77 | 6 | [BachJS/BWV999/Bach_Prelude_BWV999/Bach_Prelude_BWV999.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV999/Bach_Prelude_BWV999/Bach_Prelude_BWV999.ly) | 3.9K | Public Domain | mirror listing id=60; FTP index (Wayback 2026-04-18) |
| 77 | 6 | [BachJS/BWV999/Bach_Prelude_BWV999/Bach_Prelude_BWV999.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV999/Bach_Prelude_BWV999/Bach_Prelude_BWV999.mid) | 4.1K | Public Domain | mirror listing id=60; FTP index (Wayback 2026-04-18) |
| 79 | 6 | [BrahmsJ/O39/brahms-vals9/brahms-vals9.ly](https://www.mutopiaproject.org/ftp/BrahmsJ/O39/brahms-vals9/brahms-vals9.ly) | 3.7K | Public Domain | mirror listing id=265; FTP index (Wayback 2024-10-07) |
| 79 | 6 | [BrahmsJ/O39/brahms-vals9/brahms-vals9.mid](https://www.mutopiaproject.org/ftp/BrahmsJ/O39/brahms-vals9/brahms-vals9.mid) | 2.3K | Public Domain | mirror listing id=265; FTP index (Wayback 2024-10-07) |
| 86 | 7 | [BachJS/BWV997/bwv997-03sarabande/bwv997-03sarabande.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-03sarabande/bwv997-03sarabande.ly) | 4.8K | Public Domain | mirror listing id=52; FTP index (Wayback 2026-08-15) |
| 86 | 7 | [BachJS/BWV997/bwv997-03sarabande/bwv997-03sarabande.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-03sarabande/bwv997-03sarabande.mid) | 4.0K | Public Domain | mirror listing id=52; FTP index (Wayback 2026-08-15) |
| 88 | 7 | [TarregaF/claro-de-luna/claro-de-luna.ly](https://www.mutopiaproject.org/ftp/TarregaF/claro-de-luna/claro-de-luna.ly) | 14K | Public Domain | FTP index (Wayback 2018-12-13) |
| 88 | 7 | [TarregaF/claro-de-luna/claro-de-luna.mid](https://www.mutopiaproject.org/ftp/TarregaF/claro-de-luna/claro-de-luna.mid) | 9.0K | Public Domain | FTP index (Wayback 2018-12-13) |
| 90 | 8 | [BachJS/BWV997/bwv997-04gigue/bwv997-04gigue.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-04gigue/bwv997-04gigue.ly) | 4.9K | Public Domain | mirror listing id=53; FTP index (Wayback 2026-07-20) |
| 90 | 8 | [BachJS/BWV997/bwv997-04gigue/bwv997-04gigue.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-04gigue/bwv997-04gigue.mid) | 4.1K | Public Domain | mirror listing id=53; FTP index (Wayback 2026-07-20) |
| 94 | 8 | [BachJS/BWV997/bwv997-05double/bwv997-05double.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-05double/bwv997-05double.ly) | 5.4K | Public Domain | mirror listing id=54; FTP index (Wayback 2026-04-14) |
| 94 | 8 | [BachJS/BWV997/bwv997-05double/bwv997-05double.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-05double/bwv997-05double.mid) | 5.4K | Public Domain | mirror listing id=54; FTP index (Wayback 2026-04-14) |
| 95 | 8 | [BachJS/BWV997/bwv997-01prelude/bwv997-01prelude.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-01prelude/bwv997-01prelude.ly) | 6.3K | Public Domain | mirror listing id=50; FTP index (Wayback 2026-08-09) |
| 95 | 8 | [BachJS/BWV997/bwv997-01prelude/bwv997-01prelude.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-01prelude/bwv997-01prelude.mid) | 8.0K | Public Domain | mirror listing id=50; FTP index (Wayback 2026-08-09) |
| 96 | 8 | [BachJS/BWV997/bwv997-02fuga/bwv997-02fuga.ly](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-02fuga/bwv997-02fuga.ly) | 10K | Public Domain | mirror listing id=51; FTP index (Wayback 2026-04-14) |
| 96 | 8 | [BachJS/BWV997/bwv997-02fuga/bwv997-02fuga.mid](https://www.mutopiaproject.org/ftp/BachJS/BWV997/bwv997-02fuga/bwv997-02fuga.mid) | 13K | Public Domain | mirror listing id=51; FTP index (Wayback 2026-04-14) |

**Totals:** 130 files, 496 KB (64 Public Domain, 66 CC BY).

## 8. Import result (2026-12-03)

Built by the piano pipeline, run with `--instrument guitar` (`scripts/mutopia/build.py`, `install.py`; guitar rows in `scripts/mutopia/manifest_guitar.py`, URLs in `scripts/mutopia/guitar-urls.txt`). Output: `src/content/library/guitar/*.musicxml` and `src/content/library/guitarMutopia.ts`. The piano output is unchanged.

**Downloads:** all 130 files from §7, from www.mutopiaproject.org, and nothing else. The GitHub fallback was not needed. MIDI files were used only for the cross-check and are not in the repo.

**Licences:** every file header matched its §7 row.
- Giuliani Op. 50 (Stephen Rhen) and the Eggers Guitar-Skole files: CC BY 3.0.
- The five Carulli Eggers files: CC BY 4.0.
- Everything else: Public Domain.
- No BY-SA, NC or ND licences.

Each CC BY record carries the §6 credit line, with the licence version taken from the file header. The credit shows on the piece's meet page and in Settings, under "Score credits".

**Admitted:** 64 pieces from 63 rows. Row 66, Carcassi Op. 59, holds two preludes; each is its own piece.

| Level | Admitted | Rows (id) |
|---|---|---|
| 0 | 8 | 1 carulli-241-1; 4-10 horetzky-air-08/39/06/05/58/46/10 |
| 1 | 7 | 14-16 giuliani-50-01/02/03; 17 carulli-241-4; 18 sor-44-02; 19 mertz-andante-a-minor; 20 greensleeves-guitar |
| 2 | 10 | 22-25 giuliani-50-04/08/11/13; 26 minuet-g-anh114-guitar; 27 carulli-241-5; 28 sor-landler-e; 29 coste-menuet-e-minor; 30 mertz-andantino-a-minor; 32 knize-study-3 |
| 3 | 11 | 36-39 giuliani-50-12/15/19/22; 40 carcassi-allegretto-a; 41 carcassi-allegretto-f; 42 carulli-valse-d; 43 coste-gavotte-d-minor; 44 mertz-andante-g; 45 sanz-preludio; 46 knize-study-5 |
| 4 | 12 | 48 mertz-adagio-e-minor; 49 carcassi-60-01; 50 sor-35-14; 51-53 giuliani-50-24/29/32; 54 carulli-poco-allegro-f; 55 carcassi-allegretto-e; 56 mertz-andantino-a; 57 mertz-moderato-a; 58 coste-allegro-d-minor; 59 milan-pavana-2 |
| 5 | 6 | 64 carcassi-60-03; 65 carcassi-60-09; 66 carcassi-59-prelude-1, carcassi-59-prelude-2; 67 mertz-etude-a-minor; 69 brahms-39-03-guitar |
| 6 | 5 | 74-76 carcassi-60-07/08/15; 77 bach-prelude-bwv999; 79 brahms-39-09-guitar |
| 7 | 1 | 86 bach-997-sarabande |
| 8 | 4 | 90 bach-997-gigue; 94 bach-997-double; 95 bach-997-prelude; 96 bach-997-fuga |

**Dropped:** 2 rows. Both use drop-D tuning (sixth string to D), which their headers confirm. Their low D2 (MIDI 38) is below the standard-tuning range that the coach and the tab handle. They can be added once scordatura is supported.
- Row 31, Galilei Saltarello (L2).
- Row 88, Tárrega Claro de Luna (L7).

**Octave offsets (§3, sounding pitch, low E = MIDI 40):** each record stores `soundingShift`, and the loader applies it.
- `0` (the file uses a `treble_8` clef, so it is already at sounding pitch), 9 pieces: mertz-etude-a-minor, brahms-39-03-guitar, brahms-39-09-guitar, bach-prelude-bwv999, and the five BWV 997 movements.
- `-12` (a plain treble clef written an octave above the sound), the other 55 pieces.
- Sounding ranges after the shift: lowest notes MIDI 40-48, highest 64-77. Every piece's lowest note is at most MIDI 52.

**MIDI cross-check:** every note matched Mutopia's MIDI, with 0 missing and 0 extra notes.
- Files that set `\transposition c` were compared at a -12 offset, as their MIDI is.
- Kníže's `\transposition c,` file matched at 0.

**Round trip:** all 64 pass, with a MusicXML diff of 0, no zero-length notes, and no import errors.

**Converter changes made for the guitar files, all of which leave the piano output unchanged:**
- one-staff MusicXML;
- right-hand fingering (`\rightHandFinger` and its aliases) and string numbers ignored;
- `\transposition`, `\sequential`, chord and lyric blocks, and the old `\deprecatedcresc` commands handled;
- the folder-named main file chosen;
- a staff created for notes written outside any staff;
- an open tie into a rest (Carcassi Op. 60 No. 15, "a4~ r8") accepted against the MIDI;
- a short bar that ends in a spacer written out as a rest (Sor Ländler, the mid-piece `\partial 8` at its repeat).

**Coach changes:**
- On a one-staff score, the guitar's melody and bass parts now come from the voices; before, the parser split them by pitch at middle C.
- The guitar import check leaves out the piano hand-span rule.

**Still to do: the bar-by-bar scan check.** All 64 records are `qa: 'unchecked'`. Every admitted row above needs the check against a pre-1930 scan before it is marked checked. Two rows need it most:
- Row 26, Anh. 114: the publication year is from memory.
- Row 76, Carcassi Op. 60 No. 15: the tie slip noted above.
