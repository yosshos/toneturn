// Owner 2026-12-17: a stalled take must be diagnosable from one report: the open piece's local state, the last speech events,
// the take arm / hold events, the MIDI devices with the last note events and WHICH listeners got them, the audio state. It goes
// with "Report a problem" (when the player ticks the technical details) and, after a take is held 20 s, is kept as a trace the
// calibration upload carries. No new table; nothing but note numbers and state names.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearEvidenceRings, holdEvents, noteEvents, recordHold } from '../src/speech/evidenceRing';
import { midi } from '../src/speech/midi';
import { traceSpeech, clearSpeechTrace } from '../src/speech/tts';
import { collectEvidence, evidenceTrace, fitEvidence, keepHeldEvidence, resetHeldEvidence, setEvidenceAudio, setPieceEvidence, EVIDENCE_MAX_CHARS, HELD_EVIDENCE_MS } from '../src/cloud/evidence';
import { collectDetails, setEvidenceSource } from '../src/cloud/bugReport';
import { unsent } from '../src/cloud/calibUpload';

beforeEach(() => {
  clearEvidenceRings();
  clearSpeechTrace();
  resetHeldEvidence();
});
afterEach(() => {
  setPieceEvidence(null);
  setEvidenceSource(null);
});

describe('the rings', () => {
  it('a note names the listeners that got it; the last 20 are kept', () => {
    const off1 = midi.onNote(() => {}, { tag: 'take' });
    const off2 = midi.onNote(() => {}, { tag: 'any-note' });
    const off3 = midi.onNote(() => {});
    midi.message([0x90, 60, 80], 1);
    midi.message([0x80, 60, 0], 2);
    expect(noteEvents().map((n) => [n.note, n.on, n.to])).toEqual([
      [60, true, ['take', 'any-note', 'untagged']],
      [60, false, ['take', 'any-note', 'untagged']],
    ]);
    for (let i = 0; i < 30; i++) midi.message([0x90, 40 + i, 80], 3 + i);
    expect(noteEvents().length).toBe(20);
    off1();
    off2();
    off3();
    midi.message([0x90, 61, 80], 99);
    expect(noteEvents().at(-1)!.to).toEqual([]); // nobody listened: the report shows exactly that
  });
  it('a hold event is recorded when the state changes, not when it repeats; the last 30 are kept', () => {
    recordHold('take', { hold: true, phase: 'ready' });
    recordHold('take', { hold: true, phase: 'ready' });
    recordHold('take', { hold: false, phase: 'ready' });
    expect(holdEvents().length).toBe(2);
    for (let i = 0; i < 40; i++) recordHold('piece', { n: i });
    expect(holdEvents().length).toBe(30);
  });
});

describe('collectEvidence', () => {
  it('gathers the piece state, the speech events, the holds, the notes, the MIDI devices and the audio state', () => {
    setPieceEvidence(() => ({ id: 'czerny-599-21', stage: 'music', flags: { talking: true } }));
    setEvidenceAudio(() => 'suspended');
    traceSpeech('speech-start', 'Bars 13 to 16.');
    traceSpeech('speech-cut');
    recordHold('take', { hold: true });
    const off = midi.onNote(() => {}, { tag: 'take' });
    midi.message([0x90, 62, 90], 5);
    off();
    const e = collectEvidence();
    expect(e.v).toBe(1);
    expect(e.piece).toMatchObject({ id: 'czerny-599-21', stage: 'music' });
    expect(e.speech.map((s) => s.kind)).toEqual(['speech-start', 'speech-cut']);
    expect(e.holds[0]).toMatchObject({ where: 'take', state: { hold: true } });
    expect(e.notes[0]).toMatchObject({ note: 62, on: true, to: ['take'] });
    expect(e.audio).toBe('suspended');
    expect(e.midi).toHaveProperty('devices');
  });
  it('never fails when the piece state cannot be read', () => {
    setPieceEvidence(() => {
      throw new Error('boom');
    });
    expect(collectEvidence().piece).toBe('unreadable');
  });
  it('is cut to fit: the oldest events go first, then the piece detail', () => {
    const big = { id: 'x', stage: 's', task: { a: 1 }, flags: {}, junk: 'y'.repeat(20_000) };
    setPieceEvidence(() => big);
    for (let i = 0; i < 60; i++) traceSpeech('speech-start', `line ${i} ${'z'.repeat(30)}`);
    for (let i = 0; i < 40; i++) recordHold('take', { n: i, s: 'w'.repeat(40) });
    const e = collectEvidence();
    expect(JSON.stringify(e).length).toBeLessThanOrEqual(EVIDENCE_MAX_CHARS);
    expect(e.speech.length).toBeLessThanOrEqual(50);
    expect(fitEvidence(e, 100).speech.length).toBeLessThan(e.speech.length + 1);
  });
});

describe('where it goes', () => {
  it('the report\'s technical details carry it (the whole row stays under the server\'s 16 KB)', () => {
    setPieceEvidence(() => ({ id: 'czerny-599-21' }));
    setEvidenceSource(() => collectEvidence());
    const d = collectDetails();
    expect(d.evidence).toMatchObject({ v: 1, piece: { id: 'czerny-599-21' } });
    expect(JSON.stringify(d).length).toBeLessThan(16_000);
    setEvidenceSource(() => {
      throw new Error('boom');
    });
    expect(collectDetails().evidence).toBeUndefined(); // a report never fails because of the evidence
  });
  it('the held-take evidence is a trace the calibration upload sends (an id, an `at`, under the row limit), after the watermark', () => {
    const t = evidenceTrace('take-held') as { id: string; at: string };
    expect(t.id).toBe('evidence:take-held');
    expect(JSON.stringify(t).length).toBeLessThan(16_000);
    expect(unsent([t as never], '')).toHaveLength(1);
  });
  it('is kept at most once in ten minutes', async () => {
    expect(await keepHeldEvidence('take-held', 1_000_000)).toBe(true);
    expect(await keepHeldEvidence('take-held', 1_000_000 + 60_000)).toBe(false);
    expect(await keepHeldEvidence('take-held', 1_000_000 + 600_001)).toBe(true);
  });
});

describe('wiring (sources)', () => {
  const src = (f: string) => readFileSync(`src/${f}`, 'utf8');
  it('the piece screen registers its state, records its holds and keeps the evidence after 20 s held', () => {
    const p = src('ui/Pieces.tsx');
    expect(p).toContain('setPieceEvidence(() => evidenceRef.current())');
    expect(p).toContain("recordHold('piece'");
    expect(p).toMatch(/HELD_EVIDENCE_MS\)/);
    expect(HELD_EVIDENCE_MS).toBe(20_000);
    expect(src('ui/DrillTake.tsx')).toContain("recordHold('take'");
  });
  it('App hands the evidence to Report a problem; the listeners that matter are tagged', () => {
    expect(src('ui/App.tsx')).toContain('setEvidenceSource(() => collectEvidence())');
    expect(src('ui/DrillTake.tsx')).toContain("tag: 'take'");
    expect(src('ui/anyNote.tsx')).toContain("tag: 'any-note'");
    expect(src('ui/WaitMode.tsx')).toContain("tag: 'wait'");
    expect(src('ui/App.tsx')).toContain("tag: 'live-sound'");
  });
});
