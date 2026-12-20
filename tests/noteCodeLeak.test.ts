// Owner 2026-12-20: the feedback showed internal note codes ("D0", "D-1", "D+1" for D, D♭, D♯; a name-seq answer was
// "F1.E0.D0"). Every learner-facing note name goes through the one formatter (game/content.ts displayNote / answerWord /
// feedbackAnswerText). Sweep over every topic generator, level, a few seeds, both languages and both namings: no
// learner-facing string carries a letter + accidental code. (Octave names such as C4 / E1 are legitimate on place items.)
import { describe, expect, it } from 'vitest';
import { TOPIC_GEN } from '../src/engine/topics';
import { genTopic } from '../src/engine/topicKit';
import '../src/engine/topicsInstrument';
import '../src/engine/topicsAdvGames';
import '../src/engine/topicsTopTiers';
import { answerShort, answerWord, ambiguousText, askTemplate, choiceLabel, correctText, feedbackAnswerText, giveText, hintText, retryText, revealText, sayChoices, unclearText, questionBadge } from '../src/game/content';
import { gradePlace, nameSeqQuestion, parsePlaceKey, type Question } from '../src/engine/lesson';

/** A note code: a letter + a signed accidental (D-1, D+1) or a bare 0 (D0); a bare 1 / 2 only off place items (octaves). */
const CODE = /(^|[^A-Za-z0-9♯♭])[A-G](?:[+-]\d|0)(?![\d\w])/;
const CODE_PLAIN = /(^|[^A-Za-z0-9♯♭])[A-G][12](?![\d\w])/;
const leaks = (q: Question, text: string) => CODE.test(text) || (q.kind !== 'place' && CODE_PLAIN.test(text));

describe('no learner-facing string carries an internal note code', () => {
  it('every topic, level, seed, language and naming: feedback, labels, hints, asks', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const topic of Object.keys(TOPIC_GEN)) {
      const levels = TOPIC_GEN[topic].levels?.length ?? 1;
      for (let level = 1; level <= levels; level++) {
        for (const seed of [11, 4242, 90001]) {
          let q: Question;
          try {
            q = genTopic(topic, seed, level, `${topic}-${level}-${seed}`) as Question;
          } catch {
            continue;
          }
          if (q.answer === undefined) continue;
          for (const l of ['en', 'he'] as const) {
            for (const nm of ['letter', 'solfege'] as const) {
              const wrong = q.choices.find((c) => String(c) !== String(q.answer));
              const texts: string[] = [feedbackAnswerText(q, q.answer, l, nm), answerShort(q, q.answer, l, nm), answerWord(q, q.answer, l, nm), correctText(q, l, true, nm), correctText(q, l, false, nm), revealText(q, l, nm), retryText(q, l), sayChoices(q, l), unclearText(q, l), askTemplate(q, l, nm), hintText(q, l, true), hintText(q, l, false), questionBadge(q, l, nm).text];
              if (wrong !== undefined) texts.push(feedbackAnswerText(q, wrong, l, nm), ambiguousText(q, [q.answer, wrong], l, nm), giveText(q, wrong, l, nm));
              for (const c of q.choices) {
                const lb = choiceLabel(q, c, l, nm);
                texts.push(lb.big, lb.small);
              }
              checked++;
              for (const tx of texts) if (tx && leaks(q, tx)) bad.push(`${topic} L${level} ${l}/${nm}: ${tx.slice(0, 90)}`);
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
    expect([...new Set(bad)].slice(0, 30)).toEqual([]);
  });
});

describe('the place key: durations hold a dot', () => {
  it('"73:1.74:0.5.71:1" is three notes, not five (the half beat was read as a note "5": "F-1" in the feedback)', () => {
    expect(parsePlaceKey('73:1.74:0.5.71:1')).toEqual([{ m: 73, d: 1 }, { m: 74, d: 0.5 }, { m: 71, d: 1 }]);
    expect(parsePlaceKey('60.64.67')).toEqual([{ m: 60 }, { m: 64 }, { m: 67 }]);
    expect(parsePlaceKey('72:0.25.71:0.25.69:1.5')).toEqual([{ m: 72, d: 0.25 }, { m: 71, d: 0.25 }, { m: 69, d: 1.5 }]);
    expect(parsePlaceKey('')).toEqual([]);
  });
  it('partial credit counts the notes: one wrong pitch of five is 4/5, a wrong half beat costs half a note', () => {
    const q = { as: 'seq' as const, match: 'exact' as const, durs: [1, 0.5, 0.5, 1, 1], target: [73, 74, 73, 71, 69] };
    const want = '73:1.74:0.5.73:0.5.71:1.69:1';
    expect(gradePlace(q, want)).toEqual({ score: 1, marks: ['ok', 'ok', 'ok', 'ok', 'ok'] });
    expect(gradePlace(q, '73:1.74:0.5.73:0.5.71:1.70:1').score).toBeCloseTo(0.8, 9);
    expect(gradePlace(q, '73:1.74:0.25.73:0.5.71:1.69:1')).toEqual({ score: 0.9, marks: ['ok', 'rhythm', 'ok', 'ok', 'ok'] });
  });
  it('a spoken or tapped note sequence is shown as names, in both languages', () => {
    const q = nameSeqQuestion('x', { letter: 'D', acc: 0 }, [3, 2, 1], 'sound');
    expect(feedbackAnswerText(q, q.answer, 'en')).toBe('F♯ E D');
    expect(feedbackAnswerText(q, 'D-1.D1.D0', 'en')).toBe('D♭ D♯ D');
  });
});
