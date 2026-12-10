// SPEC-MYSONG-IMPORT P3: real MusicXML. Fixtures in tests/fixtures/import (sources and licences in its README.md): the
// W3C MusicXML tutorial files (Finale exports: a piano score, a vocal score, a guitar part with its linked TAB part)
// and Reinhold Kainhofer's MusicXML test suite (MIT: transposing instruments, TAB-only staves, metronome marks,
// multiple endings, percussion, a compressed file with a PDF rendering). Jumps (D.C. / D.S. / Coda / Fine), cue notes,
// ossia and TAB staves inside a part, and multi-movement MXL are built here in the dialects the notation apps write.
// Covers A1, A4, A7, A8, A10, A11, A12, A13 (and A32 again through the rootfile list).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defaultParts, metronomeQuarters, playOrder, readMusicXml, soundingFifths, type PartInfo } from '../src/engine/piece/score';
import { readScoreReport } from '../src/engine/piece/importFile';
import { readScoreOffThread, setImportWorker, type WorkerLike } from '../src/engine/piece/importOffThread';
import { firstCopies, repeatBarlines, repeatCueAt, repeatLabel, withoutRepeats } from '../src/engine/piece/repeats';
import { movementLabels, partLabels, togglePart } from '../src/ui/ScoreUpload';
import { parseXml, find } from '../src/engine/piece/xml';
import { zipFiles } from './helpers/zip';

const F = 'tests/fixtures/import/';
const fx = (f: string) => readFileSync(F + f, 'utf8');
const enc = (s: string) => new TextEncoder().encode(s);
const codeOf = async (p: Promise<unknown>) => p.then(() => 'ok', (e: Error) => e.message);
const nums = (x: string, o = {}) => readMusicXml(x, o).piece.bars.map((b) => b.number);

// ---------------------------------------------------------------- a one-part score built in the apps' dialects
const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
/** Bar n (1-based) holds one whole note (C4, D4, … by bar), plus what `extra` puts in the bar. */
const bar = (n: number, extra = '', left = '', right = '') =>
  `<measure number="${n}">${n === 1 ? '<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time></attributes>' : ''}${left ? `<barline location="left">${left}</barline>` : ''}${extra}<note><pitch><step>${STEPS[(n - 1) % 7]}</step><octave>${4 + Math.floor((n - 1) / 7)}</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type></note>${right ? `<barline location="right">${right}</barline>` : ''}</measure>`;
const score = (bars: string[], name = 'Piano') => `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>${name}</part-name></score-part></part-list><part id="P1">${bars.join('')}</part></score-partwise>`;
const dir = (inner: string, sound = '') => `<direction placement="above"><direction-type>${inner}</direction-type>${sound}</direction>`;

// MuseScore 4 writes the sign and a <sound> with the jump; D.S. / To Coda at the bar's end.
const SEGNO = dir('<segno/>', '<sound segno="segno"/>');
const CODA = dir('<coda/>', '<sound coda="coda"/>');
const TOCODA = dir('<words>To Coda</words>', '<sound tocoda="coda"/>');
const DS_AL_CODA = dir('<words>D.S. al Coda</words>', '<sound dalsegno="segno"/>');
/** 1 · 2 𝄋 · 3 · 4 To Coda · 5 · 6 D.S. al Coda · 7 𝄌 · 8 */
const dsSong = (s = { segno: SEGNO, coda: CODA, tocoda: TOCODA, ds: DS_AL_CODA }) => score([bar(1), bar(2, s.segno), bar(3), bar(4, s.tocoda), bar(5), bar(6, s.ds), bar(7, s.coda), bar(8)]);

describe('D.C. / D.S. / Coda / Fine (A12)', () => {
  it('D.S. al Coda: back to the segno, then from To Coda on to the coda', () => {
    const p = readMusicXml(dsSong()).piece;
    expect(p.bars.map((b) => b.number)).toEqual(['1', '2', '3', '4', '5', '6', '2', '3', '4', '7', '8']);
    expect(p.bars.map((b) => b.via ?? '')).toEqual(['', '', '', '', '', '', 'ds', '', '', 'coda', '']);
    // the notes follow the bars: the return plays D E F again, then the coda's B C
    expect(p.notes.map((n) => n.midi)).toEqual([60, 62, 64, 65, 67, 69, 62, 64, 65, 71, 72]);
    // the coach works on written bars: the return's copies map to their first copies
    expect(firstCopies(p)).toEqual([0, 1, 2, 3, 4, 5, 1, 2, 3, 9, 10]);
    // the jump is named on the cue and in a passage's label; no repeat barline is drawn for it
    expect(repeatCueAt(p, 5)!.words.en).toBe('↩ D.S.: back to bar 2');
    expect(repeatCueAt(p, 5)!.words.he).toBe('↩ D.S.: חזרה לתיבה 2');
    expect(repeatCueAt(p, 8)!.words.en).toBe('→ To Coda: on to bar 7');
    expect(repeatLabel(p, 4, 7, 'en')).toBe('bars 5–6, then D.S. to 2–3');
    expect(repeatBarlines(p).some((b) => b.end)).toBe(false);
    // a D.S. is no repeat: "without the repeats" leaves it as written
    expect(withoutRepeats(p)).toBeNull();
  });

  it('Finale often writes the words and signs with no <sound>: the same order', () => {
    const words = dsSong({ segno: dir('<segno/>'), coda: dir('<coda/>'), tocoda: dir('<words>To Coda</words>'), ds: dir('<words>D.S. al Coda</words>') });
    expect(nums(words)).toEqual(['1', '2', '3', '4', '5', '6', '2', '3', '4', '7', '8']);
    // a "To Coda" drawn with the coda sign is the jump, not the landing
    const signed = dsSong({ segno: SEGNO, coda: CODA, tocoda: dir('<coda/><words>To Coda</words>'), ds: DS_AL_CODA });
    expect(nums(signed)).toEqual(['1', '2', '3', '4', '5', '6', '2', '3', '4', '7', '8']);
  });

  it('D.C. al Fine: back to the start, the repeat not taken again, the last ending on the way back, stop at Fine', () => {
    const fine = dir('<words>Fine</words>', '<sound fine="yes"/>');
    const dc = dir('<words>D.C. al Fine</words>', '<sound dacapo="yes"/>');
    // |: 1 |1. 2 :|2. 3 Fine | 4 | 5 D.C. al Fine
    const x = score([bar(1, '', '<repeat direction="forward"/>'), bar(2, '', '<ending number="1" type="start"/>', '<ending number="1" type="stop"/><repeat direction="backward"/>'), bar(3, fine, '<ending number="2" type="start"/>', '<ending number="2" type="discontinue"/>'), bar(4), bar(5, dc)]);
    expect(nums(x)).toEqual(['1', '2', '1', '3', '4', '5', '1', '3']);
    // Fine before the D.C. is passed over (it counts only on the way back)
    const p = readMusicXml(x).piece;
    expect(p.bars[6].via).toBe('dc');
    expect(repeatCueAt(p, 5)!.words.en).toBe('↩ D.C.: back to bar 1');
  });

  it('a repeat played several times (times="3") and a D.S. with no segno (played as written, named)', () => {
    expect(nums(score([bar(1, '', '<repeat direction="forward"/>'), bar(2, '', '', '<repeat direction="backward" times="3"/>'), bar(3)]))).toEqual(['1', '2', '1', '2', '1', '2', '3']);
    const r = readMusicXml(score([bar(1), bar(2, DS_AL_CODA), bar(3)]));
    expect(r.piece.bars.map((b) => b.number)).toEqual(['1', '2', '3']);
    expect(r.unresolvedJump).toBe(true);
  });

  it('the jump signs may be written in the top part only (a vocal score): they hold for the piano part read', () => {
    const piano = (n: number) => `<measure number="${n}">${n === 1 ? '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves></attributes>' : ''}<note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><staff>1</staff></note><backup><duration>4</duration></backup><note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><staff>2</staff></note></measure>`;
    const voice = [bar(1), bar(2, SEGNO), bar(3, DS_AL_CODA.replace('al Coda', ''))];
    const x = `<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Voice</part-name></score-part><score-part id="P2"><part-name>Piano</part-name></score-part></part-list><part id="P1">${voice.join('')}</part><part id="P2">${[1, 2, 3].map(piano).join('')}</part></score-partwise>`;
    const r = readMusicXml(x);
    expect(r.chosen).toEqual(['P2']);
    expect(r.piece.bars.map((b) => b.number)).toEqual(['1', '2', '3', '2', '3']);
  });

  it('the W3C-style multiple endings (MIT test suite 45d): each ending in turn, 1 to 8', () => {
    expect(nums(fx('45d-Repeats-MultipleEndings.xml'))).toEqual(['1', '2', '1', '3', '4', '5', '1', '6', '7', '8', '9', '1', '10', '1', '6', '7', '8', '9', '1', '10', '1', '6', '7', '8', '9', '1', '11', '12']);
  });

  it('playOrder alone: To Coda before the D.S. is passed over; each D.S. jumps once', () => {
    const B = (jump?: object) => ({ repeatStart: false, repeatEnd: false, ending: null, ...(jump ? { jump } : {}) });
    expect(playOrder([B(), B({ segno: true }), B({ tocoda: true }), B({ ds: true }), B({ coda: true })]).order).toEqual([0, 1, 2, 3, 1, 2, 4]);
  });
});

describe('parts (A11, A7, A16-like)', () => {
  it('a vocal score (Fauré, Après un rêve; Finale): the piano is read for keys, the voice is dropped', () => {
    const x = fx('tutorial-apres-un-reve.musicxml');
    const r = readMusicXml(x);
    expect(r.parts.map((p) => [p.id, p.name, p.staves, p.kind])).toEqual([
      ['P1', 'Voice', 1, 'voice'],
      ['P2', 'Piano', 2, 'keys'],
    ]);
    expect(r.chosen).toEqual(['P2']);
    expect(r.piece.notes).toHaveLength(90);
    expect(r.piece.notes.some((n) => n.hand === 'L')).toBe(true);
    expect(r.piece.tempo).toBe(60);
    expect(r.piece.fifths).toBe(-3);
    // the voice alone: one staff, split by pitch, all above middle C → all right hand (A7)
    const voice = readMusicXml(x, { parts: ['P1'] }).piece;
    expect(voice.oneStaff).toBe(true);
    expect(voice.notes.every((n) => n.hand === 'R')).toBe(true);
    // voice + piano: the voice is the right hand, the whole piano the left
    const both = readMusicXml(x, { parts: ['P1', 'P2'] }).piece;
    expect(both.notes.filter((n) => n.hand === 'R')).toHaveLength(voice.notes.length);
    expect(both.notes).toHaveLength(voice.notes.length + 90);
    // an unknown id falls back to the default
    expect(readMusicXml(x, { parts: ['P9'] }).chosen).toEqual(['P2']);
  });

  it('the default part: keys → a 2-staff keyboard part, else a keyboard, else two one-staff parts, else the first; guitar → a guitar part', () => {
    const P = (id: string, kind: PartInfo['kind'], staves = 1): PartInfo => ({ id, name: id, staves, notes: 10, low: 50, high: 70, kind });
    expect(defaultParts([P('v', 'voice'), P('p', 'other', 2), P('k', 'keys', 2)])).toEqual(['k']);
    expect(defaultParts([P('v', 'voice', 2), P('o', 'other', 2)])).toEqual(['o']);
    expect(defaultParts([P('v', 'voice'), P('k', 'keys')])).toEqual(['k']);
    expect(defaultParts([P('a', 'other'), P('b', 'other')])).toEqual(['a', 'b']);
    expect(defaultParts([P('a', 'other'), P('b', 'other'), P('c', 'other')])).toEqual(['a']);
    expect(defaultParts([P('k', 'keys', 2), P('g', 'guitar')], 'guitar')).toEqual(['g']);
  });

  it('percussion: an unpitched part is not offered (MIT 73a: timpani stays, cymbals and triangle go)', () => {
    const r = readMusicXml(fx('73a-Percussion.xml'));
    expect(r.parts.map((p) => p.name)).toEqual(['Timpani']);
  });

  it('the picker: names numbered when the same, a tap adds / swaps / takes off the second part', () => {
    const P = (name: string) => ({ id: name + Math.random(), name, staves: 1, notes: 1, low: 60, high: 60, kind: 'other' as const });
    expect(partLabels([P('Guitar'), P('Guitar'), P(''), P('Bass Guitar')], 'Part')).toEqual(['Guitar 1', 'Guitar 2', 'Part 3', 'Bass Guitar']);
    expect(togglePart(['a'], 'b')).toEqual(['a', 'b']);
    expect(togglePart(['a', 'b'], 'c')).toEqual(['a', 'c']);
    expect(togglePart(['a', 'b'], 'b')).toEqual(['a']);
    expect(togglePart(['a', 'b'], 'a')).toEqual(['b']);
    expect(togglePart(['a'], 'a')).toEqual(['a']);
    // movements: the shared lead is left out
    expect(movementLabels(['Sonatina in C, 1st movement (Allegro)', 'Sonatina in C, 2nd movement (Andante)'])).toEqual(['1st movement (Allegro)', '2nd movement (Andante)']);
    expect(movementLabels(['Allegro', 'Andante'])).toEqual(['Allegro', 'Andante']);
    expect(movementLabels(['Suite: I', 'Suite: II'])).toEqual(['I', 'II']);
  });
});

describe('TAB, cue and ossia (A8)', () => {
  it('a guitar part with its linked TAB part (W3C tutorial, Finale): the TAB part doubles the notation and is dropped', () => {
    const r = readMusicXml(fx('tutorial-tablature.musicxml'), { prefer: 'guitar' });
    expect(r.parts.map((p) => p.name)).toEqual(['Guitar']);
    // <transpose> octave-change −1: the written C5 sounds C4 (the TAB's string 3, fret 5)
    expect(r.piece.notes.map((n) => n.midi)).toEqual([60, 62, 63, 62, 60]);
    expect(r.piece.notes.every((n) => n.hand === 'R')).toBe(true);
  });

  it('a TAB staff inside a part (notation + TAB on two staves) is skipped: no doubled left hand', () => {
    const n = (step: string, oct: number, staff: number) => `<note><pitch><step>${step}</step><octave>${oct}</octave></pitch><duration>2</duration><voice>${staff}</voice><staff>${staff}</staff></note>`;
    const x = `<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change></clef><clef number="2"><sign>TAB</sign><line>5</line></clef><transpose><diatonic>0</diatonic><chromatic>0</chromatic><octave-change>-1</octave-change></transpose></attributes>${n('E', 5, 1)}${n('G', 5, 1)}<backup><duration>4</duration></backup>${n('E', 4, 2)}${n('G', 4, 2)}</measure></part></score-partwise>`;
    const r = readMusicXml(x);
    expect(r.parts[0].staves).toBe(1);
    expect(r.piece.notes.map((m) => m.midi)).toEqual([64, 67]);
  });

  it('a file with TAB staves only (MIT 71e) is read from the tab, one part at a time', () => {
    const r = readMusicXml(fx('71e-TabStaves.xml'), { prefer: 'guitar' });
    expect(r.parts.every((p) => p.tab)).toBe(true);
    expect(r.parts.map((p) => p.name)).toContain('Ukulele');
    expect(r.chosen).toEqual(['P1']);
    expect(r.piece.notes.length).toBeGreaterThan(0);
  });

  it('cue notes and a cue / ossia staff never sound; their time is kept', () => {
    const cue = score([bar(1, `<note><cue/><pitch><step>G</step><octave>5</octave></pitch><duration>2</duration></note><backup><duration>2</duration></backup>`)]);
    expect(readMusicXml(cue).piece.notes.map((n) => n.midi)).toEqual([60]);
    const ossia = `<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><staves>3</staves><staff-details number="1"><staff-type>ossia</staff-type></staff-details></attributes><note><pitch><step>B</step><octave>5</octave></pitch><duration>4</duration><staff>1</staff></note><backup><duration>4</duration></backup><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><staff>2</staff></note><backup><duration>4</duration></backup><note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><staff>3</staff></note></measure></part></score-partwise>`;
    const p = readMusicXml(ossia).piece;
    // the ossia staff 1 is dropped; staves 2 and 3 become the right and left hand
    expect(p.notes.map((n) => [n.midi, n.hand])).toEqual([[48, 'L'], [72, 'R']]);
  });
});

describe('transposing instruments, tempo, real piano export', () => {
  it('a B♭ trumpet and an E♭ horn (MIT 72a) sound the piano part\'s pitches (A13: written a 2nd above)', () => {
    const x = fx('72a-TransposingInstruments.xml');
    const piano = readMusicXml(x, { parts: ['P3'] }).piece;
    for (const id of ['P1', 'P2']) {
      const p = readMusicXml(x, { parts: [id] }).piece;
      expect(p.notes.map((n) => n.midi)).toEqual(piano.notes.map((n) => n.midi));
      expect(p.fifths).toBe(piano.fifths);
    }
    // the written key moves with the sound: B♭ clarinet written D major (2♯) sounds C major
    expect(soundingFifths(2, -2)).toBe(0);
    expect(soundingFifths(0, -9)).toBe(-3);
    expect(soundingFifths(0, -12)).toBe(0);
  });

  it('<metronome>: ♩. = 100 → ♩150 (MIT 31c); a beat = beat change has no number; <sound tempo> wins in its bar', () => {
    expect(readMusicXml(fx('31c-MetronomeMarks.xml')).piece.tempo).toBe(150);
    const m = (s: string) => metronomeQuarters(find(parseXml(s), 'metronome'));
    expect(m('<metronome><beat-unit>quarter</beat-unit><beat-unit-dot/><beat-unit>half</beat-unit></metronome>')).toBeUndefined();
    expect(m('<metronome><beat-unit>half</beat-unit><per-minute>c. 60</per-minute></metronome>')).toBe(120);
    expect(m('<metronome><beat-unit>eighth</beat-unit><per-minute>132</per-minute></metronome>')).toBe(66);
    const both = score([bar(1, dir('<metronome><beat-unit>half</beat-unit><per-minute>40</per-minute></metronome>', '<sound tempo="84"/>'))]);
    expect(readMusicXml(both).piece.tempo).toBe(84);
  });

  it('A10: 6/8 with an eighth pickup and ♩. = 60 → target ♩90, the pickup half a beat', () => {
    const x = `<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="0" implicit="yes"><attributes><divisions>2</divisions><time><beats>6</beats><beat-type>8</beat-type></time></attributes>${dir('<metronome><beat-unit>quarter</beat-unit><beat-unit-dot/><per-minute>60</per-minute></metronome>')}<note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration></note></measure><measure number="1"><note><pitch><step>C</step><octave>5</octave></pitch><duration>6</duration></note></measure></part></score-partwise>`;
    const p = readMusicXml(x).piece;
    expect(p.tempo).toBe(90);
    expect(p.bars[0].beats).toBe(0.5);
  });

  it('A1: a real piano export (Chopin, Prelude Op. 28 No. 20; W3C tutorial, Finale 28): two staves, key, tempo, first chord', () => {
    const r = readMusicXml(fx('tutorial-chopin-prelude.musicxml'));
    expect(r.parts).toHaveLength(1);
    const p = r.piece;
    expect(p.fifths).toBe(-3);
    expect(p.tempo).toBe(40);
    expect(p.notes).toHaveLength(27);
    expect(p.notes.filter((n) => n.start === 0).map((n) => [n.midi, n.hand])).toEqual([[36, 'L'], [48, 'L'], [55, 'R'], [60, 'R'], [63, 'R'], [67, 'R']]);
  });
});

describe('MXL with several scores (A4) and the worker', () => {
  const LIB = 'src/content/library/';
  const container = (paths: [string, string?][]) => `<?xml version="1.0"?><container><rootfiles>${paths.map(([p, mt]) => `<rootfile full-path="${p}"${mt ? ` media-type="${mt}"` : ''}/>`).join('')}</rootfiles></container>`;
  const sonatina = () =>
    zipFiles([
      { name: 'META-INF/container.xml', data: container([['i.xml'], ['score.pdf', 'application/pdf'], ['ii.xml', 'application/vnd.recordare.musicxml+xml'], ['iii.xml']]) },
      { name: 'i.xml', data: readFileSync(LIB + 'clementi-36-1-i.musicxml', 'utf8') },
      { name: 'ii.xml', data: readFileSync(LIB + 'clementi-36-1-ii.musicxml', 'utf8') },
      { name: 'iii.xml', data: readFileSync(LIB + 'clementi-36-1-iii.musicxml', 'utf8') },
      { name: 'score.pdf', data: '%PDF-1.4' },
    ]);

  it('each rootfile is a movement (a PDF rendering is not); the picked one is read', async () => {
    const r = await readScoreReport('sonatina.mxl', sonatina());
    expect(r.movements?.map((m) => m.path)).toEqual(['i.xml', 'ii.xml', 'iii.xml']);
    expect(r.movements?.[1].title).toBe('Sonatina in C, 2nd movement (Andante)');
    expect(r.movement).toBe('i.xml');
    const two = await readScoreReport('sonatina.mxl', sonatina(), undefined, { movement: 'ii.xml' });
    expect(two.movement).toBe('ii.xml');
    expect(two.piece.title).toBe('Sonatina in C, 2nd movement (Andante)');
    expect(two.piece.notes.length).not.toBe(r.piece.notes.length);
  });

  it('a compressed file with a PDF rendering in its container (MIT 90a) reads its one score, no movement list', async () => {
    const r = await readScoreReport('90a.mxl', new Uint8Array(readFileSync(F + '90a-Compressed-MusicXML.mxl')));
    expect(r.movements).toBeUndefined();
    expect(r.piece.notes.length).toBeGreaterThan(0);
  });

  it('a rootfile path outside the archive refuses the file (A32)', async () => {
    const z = zipFiles([{ name: 'META-INF/container.xml', data: container([['i.xml'], ['../x.xml']]) }, { name: 'i.xml', data: readFileSync(LIB + 'clementi-36-1-i.musicxml', 'utf8') }]);
    expect(await codeOf(readScoreReport('bad.mxl', z))).toBe('unreadable');
  });

  it('the worker: its reply is the report; a read that never answers stops at the timeout as "slow"; no worker → read on the page', async () => {
    const minuet = enc(readFileSync(LIB + 'minuet-g-anh114.musicxml', 'utf8'));
    let stopped = 0;
    const fake = (answer: boolean): WorkerLike => {
      const w: WorkerLike = {
        onmessage: null,
        onerror: null,
        postMessage: (m) => {
          if (answer) void readScoreReport(m.fileName, m.bytes, undefined, m.opts).then((report) => w.onmessage?.({ data: { ok: true, report } } as MessageEvent));
        },
        terminate: () => void stopped++,
      };
      return w;
    };
    try {
      setImportWorker(() => fake(true));
      expect((await readScoreOffThread('m.musicxml', minuet)).piece.notes.length).toBeGreaterThan(50);
      setImportWorker(() => fake(false));
      expect(await codeOf(readScoreOffThread('m.musicxml', minuet, {}, 30))).toBe('slow');
      expect(stopped).toBe(2);
      // a cold load (ready after 400 ms) is not a slow read: the 300 ms clock starts at ready
      setImportWorker(() => {
        const w = fake(false);
        w.postMessage = (m) => {
          setTimeout(() => {
            w.onmessage?.({ data: { ready: true } } as MessageEvent);
            void readScoreReport(m.fileName, m.bytes, undefined, m.opts).then((report) => w.onmessage?.({ data: { ok: true, report } } as MessageEvent));
          }, 400);
        };
        return w;
      });
      expect((await readScoreOffThread('m.musicxml', minuet, {}, 300)).piece.notes.length).toBeGreaterThan(50);
      expect(stopped).toBe(3);
      setImportWorker(null);
      expect((await readScoreOffThread('m.musicxml', minuet)).piece.notes.length).toBeGreaterThan(50);
    } finally {
      setImportWorker(null);
    }
  });

  it('the report lists parts only when there is a choice', async () => {
    const vocal = await readScoreReport('apres.musicxml', enc(fx('tutorial-apres-un-reve.musicxml')));
    expect(vocal.parts?.map((p) => p.id)).toEqual(['P1', 'P2']);
    expect(vocal.chosen).toEqual(['P2']);
    const solo = await readScoreReport('chopin.musicxml', enc(fx('tutorial-chopin-prelude.musicxml')));
    expect(solo.parts).toBeUndefined();
    const picked = await readScoreReport('apres.musicxml', enc(fx('tutorial-apres-un-reve.musicxml')), undefined, { parts: ['P1'] });
    expect(picked.chosen).toEqual(['P1']);
    // 12 written notes, one tie: 11
    expect(picked.piece.notes).toHaveLength(11);
  });
});
