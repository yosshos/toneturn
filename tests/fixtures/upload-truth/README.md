# Upload ground truth (tests/uploadGroundTruth.test.ts)

Mutopia Project files of three pieces already in the library (records in src/content/library/mutopia.ts, licence Public
Domain in each). Downloaded 2026-12-14 from https://www.mutopiaproject.org/ftp/ (same folder as each record's sourceUrl).
Never executed: the tests read the bytes only.

| Piece | MIDI | PDF (A4) |
|---|---|---|
| Minuet in G, BWV Anh. 114 | BachJS/BWVAnh114/anna-magdalena-04/anna-magdalena-04.mid | .../anna-magdalena-04-a4.pdf |
| Fur Elise, WoO 59 | BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.mid | .../fur_Elise_WoO59-a4.pdf |
| Invention No. 4, BWV 775 | BachJS/BWV775/bach-invention-04/bach-invention-04.mid | .../bach-invention-04-a4.pdf |

The ground truth for the notes is the library's own MusicXML of the same piece (src/content/library/<id>.musicxml).
