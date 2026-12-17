// Owner 2026-12-18 (EAR-UNIFY item 1 follow-up): a chord symbol READ after its note name says the short form ("סול 7",
// "G7"); the full quality name ("דומיננט 7") only on a choice button that names a quality alone. Both from the one table
// (src/engine/voicing/qualities.ts: the `read` field), no second table.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { QUALITIES, qualityName, qualityRead, qualityWord, type QualityId } from '../../src/engine/voicing/qualities';
import { TOPIC_GEN, pcNameHe } from '../../src/engine/topicKit';
import '../../src/engine/topics';
import type { Question } from '../../src/engine/lesson';

const strip = (s: string) => s.replace(/[⁦⁧⁨⁩]/g, '');
const NOTES_HE = [...new Set(Array.from({ length: 12 }, (_, i) => pcNameHe(i)))];
/** A note name followed by a dominant-family full word: the long reading the owner ruled out. */
const LONG_READING = new RegExp(`(?:^|[\\s(])(?:${NOTES_HE.join('|')}) דומיננט`);

describe('chord-symbol reading vs choice-button names', () => {
  it('reading is the short form; the button keeps the full word', () => {
    expect(qualityRead('dom7')).toEqual({ en: '7', he: '7' });
    expect(qualityRead('dom9').he).toBe('9');
    expect(qualityRead('dom13').he).toBe('13');
    expect(`${pcNameHe(7)} ${qualityRead('dom7').he}`).toBe('סול 7');
    expect(strip(qualityName('dom7').he)).toBe('7 (דומיננט 7)');
    expect(qualityWord('dom7').he).toBe('דומיננט 7');
    // qualities without a shorter reading read as their word ("סול מינור 7") or their isolated symbol
    expect(qualityRead('m7').he).toBe('מינור 7');
    expect(strip(qualityRead('7sus4').he)).toBe('7sus4');
  });

  it('a short reading exists only where it is shorter than the word, and never names another quality', () => {
    for (const q of Object.keys(QUALITIES) as QualityId[]) {
      const d = QUALITIES[q];
      if (!d.read) continue;
      expect(d.word, q).toBeTruthy();
      expect(d.read.length, q).toBeLessThan(d.word!.he.length);
      expect(d.read, q).toBe(d.sym); // the dominant family reads as its symbol
    }
  });

  it('no generated Ear item reads a chord symbol with the long dominant word', () => {
    const bad: string[] = [];
    for (const [id, T] of Object.entries(TOPIC_GEN))
      for (let l = 1; l <= T.levels.length; l++)
        for (const seed of [11, 4242, 90001, 7777]) {
          let q: Question;
          try {
            q = T.gen(seed, l, `${id}-rd`) as Question;
          } catch {
            continue;
          }
          const texts: string[] = [];
          const ask = (q as { ask?: { he?: string }; prompt?: { he?: string } }).ask ?? (q as { prompt?: { he?: string } }).prompt;
          if (ask?.he) texts.push(ask.he);
          if (q.kind === 'choice') for (const c of q.choices) if (q.names[c]?.he) texts.push(q.names[c].he);
          for (const t of texts) if (LONG_READING.test(strip(t))) bad.push(`${id}:${l} ${strip(t).slice(0, 60)}`);
        }
    expect(bad).toEqual([]);
  });

  it('no Ear file writes a note name followed by the full quality word', () => {
    const ENGINE = join(__dirname, '../../src/engine');
    const bad: string[] = [];
    for (const f of readdirSync(ENGINE).filter((x) => /^topics.*\.ts$/.test(x)))
      readFileSync(join(ENGINE, f), 'utf8').split(/\r?\n/).forEach((line, i) => {
        if (/pcNameHe\([^)]*\)\} \$\{qualityWord\(/.test(line) || /sym, he: qualityWord\(/.test(line)) bad.push(`${f}:${i + 1}`);
      });
    expect(bad).toEqual([]);
  });
});
