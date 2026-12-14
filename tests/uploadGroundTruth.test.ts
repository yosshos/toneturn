// Owner 2026-12-14: how accurate is the score upload, really? Ground truth = the library's own verified notes for a piece
// (src/content/library/*.musicxml, read the way the library reads them: loadLibraryPiece). A file of the SAME piece goes
// through the import the upload button calls (readScoreReport, then the instrument's prepare, as ScoreUpload does) and
// the notes that come out are compared note by note (tests/helpers/scoreCompare.ts: pitches, onsets, durations, hands,
// bars, key, time signature, tempo, written marks). The same comparison runs through the real button in
// e2e/uploadGroundTruth.spec.ts.
//
// Files (tests/fixtures/upload-truth, from Mutopia: Mutopia's own MIDI and PDF of each piece):
//   Minuet in G, BWV Anh. 114 (easy: 32 bars twice, two hands), Für Elise (repeats, grace notes, ornament-free, long),
//   Bach Invention No. 4 (two-voice counterpoint, ornaments).
//
// Known gaps are `it.fails` with the measured number in the title. PDF: there is no scanner in the app (SPEC-MYSONG-
// IMPORT Q3), a PDF is refused with a guide page, so its accuracy is 0 % by design.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml, readMusicXml, type Piece } from '../src/engine/piece/score';
import { readScoreReport } from '../src/engine/piece/importFile';
import { pieceInstrument } from '../src/engine/piece/instrument';
import { pieceToMusicXml } from '../src/engine/piece/xmlWrite';
import { withoutRepeats } from '../src/engine/piece/repeats';
import { compareScores, diffLine, type ScoreDiff } from './helpers/scoreCompare';
import { zipFiles } from './helpers/zip';

const LIB = 'src/content/library/';
const FX = 'tests/fixtures/upload-truth/';
const piano = pieceInstrument('piano');
const enc = (s: string) => new TextEncoder().encode(s);

/** The library's notes for a piece, as the app holds them (loadLibraryPiece without the title / composer / tempo record). */
const truthOf = (id: string): { xml: string; piece: Piece } => {
  const xml = readFileSync(`${LIB}${id}.musicxml`, 'utf8');
  return { xml, piece: piano.prepare(parseMusicXml(xml)) };
};
/** What the upload button stores for a file: the read, then the instrument's prepare (ScoreUpload `pickedPiece`, whole piece). */
const uploaded = async (name: string, bytes: Uint8Array): Promise<Piece> => piano.prepare((await readScoreReport(name, bytes)).piece);

const PIECES = [
  { id: 'minuet-g-anh114', mid: 'anna-magdalena-04', pdf: 'anna-magdalena-04-a4.pdf', label: 'Minuet in G (easy)' },
  { id: 'fur-elise-full', mid: 'fur_Elise_WoO59', pdf: 'fur_Elise_WoO59-a4.pdf', label: 'Fur Elise (repeats, graces)' },
  { id: 'bach-invention-04', mid: 'bach-invention-04', pdf: 'bach-invention-04-a4.pdf', label: 'Invention 4 (counterpoint)' },
] as const;

const report: string[] = [];
const note = (kind: string, id: string, d: ScoreDiff) => report.push(`${kind.padEnd(5)} ${diffLine(id, d)}`);

describe('the upload against the library: MusicXML', () => {
  for (const p of PIECES) {
    it(`${p.label}: the library's own MusicXML comes back note for note`, async () => {
      const t = truthOf(p.id);
      const d = compareScores(t.piece, await uploaded(`${p.id}.musicxml`, enc(t.xml)));
      note('XML', p.id, d);
      expect(d).toMatchObject({ notePct: 100, onsetPct: 100, pitchBagPct: 100, durPct: 100, handPct: 100, missing: 0, extra: 0, wrongBarCount: 0, barShapePct: 100 });
      expect(d.fifths.ok && d.sig.ok && d.tempo.ok).toBe(true);
      expect(d.dropped).toEqual([]);
    });

    it(`${p.label}: the same file zipped as .mxl`, async () => {
      const t = truthOf(p.id);
      const mxl = zipFiles([
        { name: 'META-INF/container.xml', data: '<?xml version="1.0"?><container><rootfiles><rootfile full-path="score.xml"/></rootfiles></container>' },
        { name: 'score.xml', data: t.xml },
      ]);
      const d = compareScores(t.piece, await uploaded(`${p.id}.mxl`, mxl));
      note('MXL', p.id, d);
      expect(d).toMatchObject({ notePct: 100, missing: 0, extra: 0, wrongBarCount: 0, barShapePct: 100 });
    });
  }

  it('an independent count: every library file without repeats keeps every sounding onset (raw XML count = notes read)', async () => {
    const off: string[] = [];
    let n = 0;
    for (const f of readdirSync(LIB).filter((x) => x.endsWith('.musicxml'))) {
      const xml = readFileSync(LIB + f, 'utf8');
      if (/<repeat |<ending |D\.C\.|D\.S\.|Coda|segno/i.test(xml)) continue;
      const real = (xml.match(/<note[ >][\s\S]*?<\/note>/g) ?? []).filter((x) => /<pitch>/.test(x) && !/<rest/.test(x) && !/<cue\/>/.test(x) && !/<grace/.test(x));
      const raw = real.length - real.filter((x) => /<tie type="stop"/.test(x)).length;
      const got = (await readScoreReport(f, enc(xml))).piece.notes.length;
      n++;
      if (raw !== got) off.push(`${f}: ${raw} in the file, ${got} read`);
    }
    expect(n).toBeGreaterThan(150);
    expect(off).toEqual([]);
  });

  it('all library files upload and read back at 100 % of notes (no cap, no refusal)', async () => {
    const bad: string[] = [];
    for (const f of readdirSync(LIB).filter((x) => x.endsWith('.musicxml'))) {
      const xml = readFileSync(LIB + f, 'utf8');
      try {
        const d = compareScores(piano.prepare(parseMusicXml(xml)), await uploaded(f, enc(xml)));
        if (d.notePct < 100 || d.wrongBarCount || JSON.stringify(parseMusicXml(xml)).length > 2_500_000) bad.push(f);
      } catch (e) {
        bad.push(`${f}: ${(e as Error).message}`);
      }
    }
    expect(bad).toEqual([]);
  });

  for (const p of PIECES) {
    it(`${p.label}: a different dialect of the same notes (our exporter: forward / backup, 48 divisions, performance order)`, async () => {
      const t = truthOf(p.id);
      const d = compareScores(t.piece, await uploaded(`${p.id}-export.musicxml`, enc(pieceToMusicXml(t.piece))));
      note('RT', p.id, d);
      expect(d).toMatchObject({ notePct: 100, onsetPct: 100, pitchBagPct: 100, durPct: 100, handPct: 100, missing: 0, extra: 0, wrongBarCount: 0 });
      expect(d.fifths.ok && d.sig.ok && d.tempo.ok).toBe(true);
    });
  }
});

describe('the upload against the library: MIDI (Mutopia\'s own .mid of each piece, rendered from the same LilyPond source)', () => {
  /** The MIDI plays each written bar once (LilyPond does not unfold the repeats), the library plays them out. */
  const once = (p: Piece): Piece => withoutRepeats(p)?.piece ?? p;
  for (const p of PIECES) {
    it(`${p.label}`, async () => {
      const t = truthOf(p.id);
      const got = await uploaded(`${p.mid}.mid`, new Uint8Array(readFileSync(`${FX}${p.mid}.mid`)));
      const d = compareScores(once(t.piece), got);
      note('MIDI', p.id, d);
      // a MIDI file has no bar lines, key, repeats, fingering or hands of its own: measured, not claimed
      expect(d.sig.ok).toBe(true);
      expect(d.tempo.ok).toBe(true);
      // SPEC 2026-12-14: the key signature of the file is read (it was dropped: every MIDI piece came in as C major)
      expect(d.fifths.ok).toBe(true);
    });
  }
  it('Minuet in G: every note of one pass is there, on the same hands (measured: one extra note in the MIDI)', async () => {
    const t = truthOf('minuet-g-anh114');
    const d = compareScores(once(t.piece), await uploaded('m.mid', new Uint8Array(readFileSync(`${FX}anna-magdalena-04.mid`))));
    expect(d).toMatchObject({ notePct: 100, onsetPct: 100, durPct: 100, handPct: 100, missing: 0, wrongBarCount: 0 });
    expect(d.extra).toBeLessThanOrEqual(1);
  });
  it('Invention 4: every note, onset, length and hand is there (the file has two tracks)', async () => {
    const t = truthOf('bach-invention-04');
    const d = compareScores(once(t.piece), await uploaded('m.mid', new Uint8Array(readFileSync(`${FX}bach-invention-04.mid`))));
    expect(d).toMatchObject({ notePct: 100, onsetPct: 100, missing: 0, extra: 0, wrongBarCount: 0 });
  });
  // measured 2026-12-14: Mutopia's Fur Elise MIDI has 105 bars of the library's 127 (its repeats are laid out otherwise: a
  // MIDI file holds no repeat or volta signs), so after the first difference every later onset is out of step
  it.fails('Fur Elise: the MIDI has the notes of the library (measured: 9 % of notes at the same onset and pitch, 57 % of onsets; 105 of 127 bars)', async () => {
    const t = truthOf('fur-elise-full');
    const d = compareScores(t.piece, await uploaded('m.mid', new Uint8Array(readFileSync(`${FX}fur_Elise_WoO59.mid`))));
    expect(d.notePct).toBeGreaterThanOrEqual(95);
  });
});

describe('the upload against the library: PDF', () => {
  for (const p of PIECES) {
    it(`${p.label}: the PDF is refused with the "PDF" code (the page shows the guide, no notes are read)`, async () => {
      const bytes = new Uint8Array(readFileSync(`${FX}${p.pdf}`));
      expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
      await expect(readScoreReport(p.pdf, bytes)).rejects.toThrow('PDF');
      // renamed, the bytes are still told apart
      await expect(readScoreReport('score.musicxml', bytes)).rejects.toThrow('PDF');
    });
    it.fails(`${p.label}: a PDF becomes the library's notes (measured: 0 % of notes, there is no scanner in the app)`, async () => {
      const t = truthOf(p.id);
      const d = compareScores(t.piece, await uploaded(p.pdf, new Uint8Array(readFileSync(`${FX}${p.pdf}`))));
      expect(d.notePct).toBeGreaterThanOrEqual(95);
    });
  }
});

describe('what the MusicXML read keeps of the file (regressions found by the ground-truth run)', () => {
  const bar = (n: number, extra = '', attrs = '') => `<measure number="${n}">${attrs ? `<attributes>${attrs}</attributes>` : ''}${extra}<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure>`;
  const doc = (bars: string[]) => `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${bars.join('')}</part></score-partwise>`;
  const head = '<divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time>';
  const tempo = (q: number) => `<direction><direction-type><words>x</words></direction-type><sound tempo="${q}"/></direction>`;

  it('a key change in the file is on the bar where it happens (it was dropped: 37 of 356 library pieces change key)', () => {
    const p = readMusicXml(doc([bar(1, '', head), bar(2), bar(3, '', '<key><fifths>-3</fifths></key>'), bar(4), bar(5, '', '<key><fifths>-3</fifths></key>'), bar(6, '', '<key><fifths>0</fifths></key>')])).piece;
    expect(p.fifths).toBe(0);
    expect(p.bars.map((b) => b.fifths)).toEqual([undefined, undefined, -3, undefined, undefined, 0]);
  });
  it('a real library piece: the Pathetique first movement goes from C minor to C major where the file says so', () => {
    const p = parseMusicXml(readFileSync(`${LIB}beethoven-13-i.musicxml`, 'utf8'));
    expect(p.fifths).toBe(-3);
    expect(p.bars.some((b) => b.fifths === 0)).toBe(true);
    expect(p.bars.filter((b) => b.fifths !== undefined).length).toBeGreaterThan(1);
  });
  it('a played-out return to the first key gets its change too (D.C. back to a bar in the old key)', () => {
    const dc = '<direction><direction-type><words>D.C. al Fine</words></direction-type><sound dacapo="yes"/></direction>';
    const p = readMusicXml(doc([bar(1, '', head), bar(2, '', '<key><fifths>2</fifths></key>'), bar(3, dc)])).piece;
    expect(p.bars.map((b) => b.number)).toEqual(['1', '2', '3', '1', '2', '3']);
    expect(p.bars.map((b) => b.fifths)).toEqual([undefined, 2, undefined, 0, 2, undefined]);
  });
  it('a tempo change is on the bar where it is marked (only the first mark was kept)', () => {
    const p = readMusicXml(doc([bar(1, tempo(72), head), bar(2), bar(3, tempo(92)), bar(4, tempo(92)), bar(5, tempo(60))])).piece;
    expect(p.tempo).toBe(72);
    expect(p.bars.map((b) => b.tempo)).toEqual([undefined, undefined, 92, undefined, 60]);
  });
  it('no change, nothing added: a key or tempo repeated on every bar stays off the bars', () => {
    const p = readMusicXml(doc([bar(1, tempo(72), head), bar(2, tempo(72), '<key><fifths>0</fifths></key>')])).piece;
    expect(p.bars.every((b) => b.fifths === undefined && b.tempo === undefined)).toBe(true);
  });

  // MIDI: the key signature meta event (FF 59 02 sf mi)
  const midi = (key: number | null) => {
    const ev = [0x00, 0xff, 0x58, 0x04, 4, 2, 24, 8, ...(key === null ? [] : [0x00, 0xff, 0x59, 0x02, key & 0xff, 0]), 0x00, 0x90, 60, 80, 0x83, 0x00, 0x80, 60, 0, 0x00, 0xff, 0x2f, 0x00];
    return new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0x01, 0xe0, 0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, ev.length, ...ev]);
  };
  it('a MIDI file\'s key signature is read (sharps and flats), else C major', async () => {
    expect((await readScoreReport('a.mid', midi(2))).piece.fifths).toBe(2);
    expect((await readScoreReport('a.mid', midi(-3))).piece.fifths).toBe(-3);
    expect((await readScoreReport('a.mid', midi(null))).piece.fifths).toBe(0);
  });
});

describe('open gaps in the MusicXML read (measured; each fails until it is built)', () => {
  const harmony = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><harmony><root><root-step>C</root-step></root><kind>major-seventh</kind></harmony><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration></note></measure><measure number="2"><harmony><root><root-step>D</root-step></root><kind>minor-seventh</kind></harmony><note><pitch><step>F</step><octave>4</octave></pitch><duration>4</duration></note></measure></part></score-partwise>`;
  // SPEC-UNIFIED-UPLOAD §1: readMusicXml ignores <harmony>; the lead-sheet reader reads them in a second walk
  it.fails('chord symbols (<harmony>) are kept by the one reader (measured: 2 of 2 dropped)', () => {
    const p = readMusicXml(harmony).piece as Piece & { chords?: unknown[] };
    expect(p.chords?.length).toBe(2);
  });
  it.fails('every slur of the file is kept (measured: Beethoven Anh. 5 No. 2, 44 slur starts in the file, 36 slurs on notes; cause not yet found)', () => {
    const p = parseMusicXml(readFileSync(`${LIB}beethoven-sonatina-f-anh5-2-i.musicxml`, 'utf8'));
    expect(new Set(p.notes.filter((n) => n.slur !== undefined).map((n) => n.slur)).size).toBe(44);
  });
});

it('prints the accuracy table', () => {
  if (process.env.UPLOAD_TRUTH_REPORT) console.info('\n' + report.join('\n'));
  expect(report.length).toBeGreaterThan(0);
});
