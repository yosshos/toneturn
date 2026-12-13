# IMSLP hand list, 2026-12-14: Level 4 and 5 pieces worth downloading by hand

For the owner. Nothing was downloaded: IMSLP file downloads sit behind a human-verification page (§5b of `docs/REPERTOIRE-GAPS-2026-12-13.md`), so a person has to fetch each scan. The work pages below were only read, to confirm the title, the key and the scans listed.

## How the list was built

- **Pool.** Pieces with a checked board label (ABRSM 2025 and 2026, Trinity from 2023, RCM 2022; rows in `scripts/pdmx/labels45.py`) at app Level 4 or 5, not in the library, and with no legal machine-readable file (§8 "Labelled Level 4 and 5 pieces with no legal file", after §5c).
- **Rights.** Only pieces whose composer died before 1929 and which IMSLP lists with a pre-1929 print (US public domain; the print to take is named in each row). Pieces whose only IMSLP scans are modern editors' typesettings were left out (Berg Op. 3 No. 7, Alcock Gavot, Cimarosa C. 34, Buxtehude BuxWV 236: Heidtmann or tablature files, not a period print).
- **Rank.** By slots closed in the key-by-step matrix of §6 (library after the label moves of 2026-12-14). "Opens a key" = the key has no piece at that level. A level and key counts as filled at 3 different steps (§8).
- **Step.** The step of a piece is known only after its notes are read and the model scores it (§2). The "steps open" column is what the slot still lacks; the likely step is an estimate from the piece's place in its grade list and is marked (est.).
- **Level.** Board precedence ABRSM, then Trinity, then RCM (`pieceLabels.ts`). RCM 2022 levels map through `RCM_TO_LEVEL` (RCM Levels 5, 6 and 7 all give app Level 5).

## The list (13 downloads, 18 pieces)

| # | Download (IMSLP work page) | Pieces, key, label | Slots it closes (steps open) | Print to take |
|---|---|---|---|---|
| 1 | Grieg, Lyric Pieces Op. 12 (Lyriske stykker) <https://imslp.org/wiki/Lyric_Pieces,_Op.12_(Grieg,_Edvard)> | **No. 2 Waltz, A minor**, L4 (ABRSM G4 B1). **No. 3 Watchman's Song, E major**, L5 (RCM L6). **No. 4 Fairy Dance, E minor**, L5 (RCM L7). **No. 5 Folk Song, A major**, L5 (RCM L6). **No. 7 Album Leaf, G major**, L5 (RCM L7; Henle 3 agrees). Keys as the page's incipits give them. | 5 slots, 2 keys opened: L4 a (all 5 steps open); L5 E (all open); L5 e (1, 3, 4); L5 A (1, 2, 4); L5 G (3, 4). One scan serves all five. | Horneman, Copenhagen, [1867], IMSLP #995554 (first edition); or Peters ed. Kretzschmar [1902], #27335. |
| 2 | Beethoven, 11 Bagatelles Op. 119 <https://imslp.org/wiki/11_Bagatelles,_Op.119_(Beethoven,_Ludwig_van)> | **No. 1 Allegretto, G minor**, L5 (ABRSM G5 A5). **No. 4 Andante cantabile, A major**, L5 (RCM L6). | 2 slots, 1 key opened: L5 g (all open); L5 A (1, 2, 4). | Sauer and Leidesdorf [1824], #400446; or Breitkopf Werke Serie 18 [1862-90], #58130. |
| 3 | Schubert, 38 Waltzes, Ländler and Ecossaises D. 145 (Op. 18) <https://imslp.org/wiki/38_Waltzes,_L%C3%A4ndler_and_Ecossaises,_D.145_(Schubert,_Franz)> | **Waltz No. 6, B minor**, L5 (ABRSM G5 B3; RCM L7 agrees). The IMSLP page does not state the key of No. 6: confirm on the scan. | 1 slot, opens L5 b (all open). | Diabelli [1822], #346819; or Breitkopf Werke, ed. Epstein, 1889, #53694. |
| 4 | Heller, 25 Études mélodiques Op. 45 <https://imslp.org/wiki/25_Etudes_Melodiques,_Op.45_(Heller,_Stephen)> | **No. 2 L'avalanche, A minor**, L4 (ABRSM G4 B13). Key from the ABRSM row; the page does not state it. | 1 slot: L4 a gets a second piece beside Grieg No. 2 (est. step 3 to 4, a hard Grade 4 study); the model decides. | Augener, ed. Scholtz, 1897, #932849; or Lemoine [1859], #253722. |
| 5 | Mendelssohn, Songs without Words Op. 30 <https://imslp.org/wiki/Lieder_ohne_Worte,_Op.30_(Mendelssohn,_Felix)> | **No. 3 Consolation, E major**, L5 (RCM L7). Page gives E major. | 1 slot: L5 E gets a second piece beside Grieg No. 3 (steps differ if the model reads it harder; otherwise a duplicate step). | Mori and Lavenu, London [1835], #988419; or Peters ca. 1895, #652. |
| 6 | Mendelssohn, Songs without Words Op. 19b <https://imslp.org/wiki/Lieder_ohne_Worte,_Op.19b_(Mendelssohn,_Felix)> | **No. 4 Moderato, A major**, L5 (RCM L6). The page does not state the key; the A major comes from the RCM row in `labels45.py`: confirm on the scan. | 1 slot: L5 A (1, 2, 4), second piece beside Grieg No. 5 (est. step 2 to 4). | Simrock, Bonn, ca. 1832, #292187. |
| 7 | Kirchner, 5 Sonatinas Op. 70 <https://imslp.org/wiki/5_Sonatinas,_Op.70_(Kirchner,_Theodor)> | **No. 5, iii Andante**, L5 (ABRSM G5 B9). The sonatina is in B-flat, but the Andante is in **E-flat major** (page), so the piece fills E-flat, not B-flat as the label row assumed. | 1 slot: L5 E-flat (1, 2, 3). | Hofmeister, Leipzig, 1883 (reprint 1905), #08146, ed. Vetter. |
| 8 | Pachulski, 6 Preludes Op. 8 <https://imslp.org/wiki/6_Preludes,_Op.8_(Pachulski,_Henryk)> | **No. 1, C minor**, L5 (ABRSM G5 B13). | 1 slot: L5 c (1, 2, 3, 4). | Jurgenson, Moscow [1891], #41116 (all six); or Ashdown, London, 1914, #10668 (No. 1 alone). |
| 9 | Hummel, 6 Pièces très faciles Op. 52 <https://imslp.org/wiki/6_Pi%C3%A8ces_tr%C3%A8s_faciles,_Op.52_(Hummel,_Johann_Nepomuk)> | **No. 4 Romance, G major**, L4 (ABRSM G4 B11 beats RCM L5). | 1 slot: L4 G (1, 2, 3, 5). Est. step 2 to 3. | Breitkopf and Härtel, plate 2326 [1815] (9 pp.). |
| 10 | Kuhlau, Sonatina in G, Op. 55 No. 2 <https://imslp.org/work/780830> (title: Piano Sonatina in G major, Op.55 No.2) | **i Allegretto, G major**, L4 (Trinity G4). | 1 slot: L4 G (1, 2, 3, 5), with Hummel. | Edition listed on the work page: check it is a pre-1929 print (the sister page for No. 3 lists Klee, G. Schirmer, 1893); if only modern engravings exist, drop this row. |
| 11 | Haydn, Keyboard Sonata in C, Hob. XVI:1 (listed on IMSLP as Divertimento) <https://imslp.org/wiki/Divertimento_in_C_major,_Hob.XVI:1_(Haydn,_Joseph)> | **iii Menuet and Trio, C major**, L4 (ABRSM G4 A3). | 1 slot: L4 C (1, 2, 3). Est. step 1 to 2. | Breitkopf and Härtel, 1918, plate J.H. XIV:1, 5 pp. (confirm the Menuet is in the file). |
| 12 | Mozart, The London Sketchbook K. 15a-15ss <https://imslp.org/wiki/The_London_Sketchbook,_K.15a-15ss_(Mozart,_Wolfgang_Amadeus)> | **Rondo in F, K. 15hh**, L4 (ABRSM G4 A16 beats RCM L5). | 1 slot: L4 F (1, 4, 5). Risk: §5c skipped it because its first publication year was not proven; read the imprint year on the scan before it counts as pre-1929. | The sketchbook scan #121702 and the 2-page piece file #108057; note the year printed on them. |
| 13 | Clementi, 6 Sonatinas Op. 36 <https://imslp.org/wiki/Sonatinas,_Op.36_(Clementi,_Muzio)> | **No. 3, i Spiritoso, C major**, L5 (ABRSM G5 A2). | No slot (L5 C has 4 steps); fills the one missing step, 4 (est. step 3 to 4). Also gives No. 4 ii (Trinity G4, key of the movement not checked). | G. Schirmer, ed. Köhler, 1904, #29868 (the scan the library's Op. 36 No. 2 was read from); or Longman and Broderip, 1797, #801193. |

Total if all downloaded: 18 pieces, 17 slots touched plus one missing step (L5 C step 4), 4 keys opened (L4 a; L5 E, g, b).

## Not on the list, and why

- Burgmüller Op. 100 No. 20 (L5): the key of La tarentelle could not be confirmed from IMSLP.
- Scarlatti (K. 34, 42, 63, 80, 149, 274, 322, 440), Tchaikovsky Op. 39, Schumann Op. 68 Nos. 9, 11, 23, 24, 35: keys not checked; worth a second list once these 13 are done.
- Baroque pieces with no period print on IMSLP (Berg, Alcock, Cimarosa, Buxtehude), see above.
- Rows where a slot is already full (Kuhlau Op. 55 No. 3 in C, Hummel Op. 52 No. 2).

## After the owner downloads: what is still needed

A scan is not yet a library piece. The notes must become a checked MusicXML score. Audiveris failed the pilot (§5b: 0 of 4 pieces passed; 343 of 350, 232 of 263, 44 of 58 and 49 of 50 bars wrong). So, per piece:

1. **Manual entry (default).** Read the scan bar by bar by hand into the repository's transcription format (the route used for `scanChecked.ts` and `scanClassical.ts`: single-source hand check, or two editions compared; a text transcription in `scripts/omr/scan-checks/`, then MusicXML). Short pieces (Pachulski, Hummel, Haydn Menuet, Grieg Waltz) are an hour or less; Op. 119 No. 4 and Op. 30 No. 3 are longer.
2. **OMR only as a first draft.** A different engine (for example a trial of another OMR tool on the cleaner 1890s to 1910s engravings) may give a draft, but every bar still needs the bar-sum check and a hand check against the scan; the pilot gives no reason to trust it unreviewed.
3. **Checks before import.** Bar sums, the key and time signature against the scan, the library round trip (`scripts/mutopia/verify.ts`), an edition record (`sourceEdition`, publication year 1929 or earlier, scan URL and IMSLP number), and a second edition where one exists (Grieg Op. 12 and Op. 119 have several).
4. **Then.** Add the label row to `pieceLabels.ts`, regenerate `pieceFacts` and `techSpans` (`PIECE_FACTS_WRITE=1`), re-run the gap matrix (§6, §8) and the plan JSON. Steps are known only at that point.

Scans that are modern typesettings or have an unclear year are not to be used. Where IMSLP shows a scan with a copyright note other than public domain, skip it.
