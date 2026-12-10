# MusicXML import fixtures (SPEC-MYSONG-IMPORT P3)

Real MusicXML files from outside this app, used by `tests/importFile.real.test.ts`. Every file here may be
redistributed; the music in each is public domain or a short technical test.

| File | Source | Exported by | Licence | Music |
|---|---|---|---|---|
| `tutorial-chopin-prelude.musicxml` | W3C MusicXML repository, `docs/src/data/examples/musicxml/` (https://github.com/w3c/musicxml) | Finale v28.0 for Mac | W3C Community Contributor License Agreement (CLA): a perpetual, royalty-free copyright licence to reproduce, distribute and make derivative works (https://www.w3.org/community/about/agreements/cla/) | Chopin, Prelude Op. 28 No. 20, first bar (public domain) |
| `tutorial-apres-un-reve.musicxml` | same | Finale v27.0 for Mac + manual changes | W3C CLA, as above (the file's `<rights>` reads "Copyright © 2002 MakeMusic, Inc."; MakeMusic contributed MusicXML and its examples to the W3C Community Group) | Fauré, Après un rêve, opening (published 1878; public domain) |
| `tutorial-tablature.musicxml` | same | Finale v28.0 for Mac | W3C CLA, as above | A one-bar tablature example (a guitar part and its linked TAB part) |
| `72a-TransposingInstruments.xml` | Reinhold Kainhofer's unofficial MusicXML test suite, in LilyPond's repository `input/regression/musicxml/` (https://gitlab.com/lilypond/lilypond) | hand-written test file | MIT, Copyright (c) 2008–2026 Reinhold Kainhofer (full text: `LICENSE-musicxml-test-suite.txt`) | A scale for B♭ trumpet, E♭ horn and piano |
| `71e-TabStaves.xml` | same | same | MIT, as above | TAB staves only (guitars, bass, banjo, lute, ukulele) |
| `31c-MetronomeMarks.xml` | same | same | MIT, as above | Metronome marks (dotted, metric modulation) |
| `45d-Repeats-MultipleEndings.xml` | same | same | MIT, as above | Repeats with endings 1 to 8 |
| `73a-Percussion.xml` | same | same | MIT, as above | Timpani, cymbals, triangle |
| `90a-Compressed-MusicXML.mxl` | same | same | MIT, as above | A compressed file whose container also lists a PDF rendering |

Not here: MuseScore, Sibelius, Dorico or flat.io exports (no notation app on the build machine). The D.C. / D.S. / Coda,
cue, ossia, TAB-in-one-part and multi-movement cases are built inside the test in the dialects those apps write
(MuseScore 4: sign + `<sound>`; Finale: words and signs with no `<sound>`), and the multi-movement MXL is zipped from
the library's own Clementi Op. 36 No. 1 files. Real exports from the other apps are an open point of P3.
