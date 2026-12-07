// Principle (2026-12-08 owner): feedback names notes, never MIDI numbers. The keys course's reading exercise said
// "It was: 77". Sweep over every topic generator, every level, a few seeds, both languages: the answer as the feedback
// line shows it (feedbackAnswerText), the spoken "correct" line, the reveal line and the summary word never contain one
// of the question's own MIDI notes as a bare number.
import { describe, expect, it } from 'vitest';
import { TOPIC_GEN } from '../src/engine/topics';
import { genTopic } from '../src/engine/topicKit';
import '../src/engine/topicsInstrument';
import '../src/engine/topicsAdvGames';
import '../src/engine/topicsTopTiers';
import { answerShort, answerWord, correctText, feedbackAnswerText, revealText } from '../src/game/content';
import type { Question } from '../src/engine/lesson';

/** Every MIDI note (21–108) a question carries in its note fields. */
function midisOf(q: Record<string, unknown>): number[] {
  const out = new Set<number>();
  const take = (v: unknown) => {
    if (typeof v === 'number' && Number.isInteger(v) && v >= 21 && v <= 108) out.add(v);
  };
  for (const k of ['target', 'midis', 'notes'] as const) {
    const v = q[k];
    if (Array.isArray(v)) v.forEach(take);
  }
  const given = q.given as { midis?: number[] } | undefined;
  given?.midis?.forEach(take);
  return [...out];
}

const bare = (text: string, m: number) => new RegExp(`(^|[^\\d♩=/:.])${m}(?![\\d/])`).test(text);

describe('feedback never shows a raw MIDI number', () => {
  const topics = Object.keys(TOPIC_GEN);
  it('the sweep reaches the note-entry topics (reading, the keys, the neck)', () => {
    for (const t of ['key-read', 'key-notes', 'fret-notes', 'bass-notes']) expect(topics).toContain(t);
  });
  it('every topic, every level, both languages', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const topic of topics) {
      const levels = TOPIC_GEN[topic].levels?.length ?? 1;
      for (let level = 1; level <= levels; level++) {
        for (const seed of [11, 4242, 90001]) {
          let q: Question;
          try {
            q = genTopic(topic, seed, level, `${topic}-${level}-${seed}`) as Question;
          } catch {
            continue;
          }
          const ms = midisOf(q as unknown as Record<string, unknown>);
          if (!ms.length || q.answer === undefined) continue;
          for (const l of ['en', 'he'] as const) {
            const texts = [feedbackAnswerText(q, q.answer, l), answerShort(q, q.answer, l), answerWord(q, q.answer, l), correctText(q, l, true), revealText(q, l, 'letter')];
            checked++;
            for (const tx of texts) for (const m of ms) if (bare(tx, m)) bad.push(`${topic} L${level} ${l} ${m}: ${tx.slice(0, 80)}`);
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(100);
    expect([...new Set(bad)].slice(0, 20)).toEqual([]);
  });
  it('the reading exercise names the note with its octave (middle C is C4)', () => {
    const q = genTopic('key-read', 7, 1, 'kr') as Question;
    if (q.kind !== 'place') throw new Error('key-read is a place question');
    const txt = feedbackAnswerText(q, q.answer, 'en');
    expect(txt).toMatch(/^[A-G][♯♭]?\d$/);
    expect(Number(txt.slice(-1))).toBe(Math.floor(q.target[0] / 12) - 1);
  });
});
