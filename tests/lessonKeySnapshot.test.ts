// SPEC-LESSONS-PASS §2.3 (W0): the key-model migration changed no lesson. tests/fixtures/lessonKeySnapshot.json was
// recorded from the retired maps (UNIT_LESSON, DRILL_CONCEPT, TOPIC_LEVEL_CONCEPT, ladderLessonKey's family branch,
// VOCAL_FAMILY_UNIT / vocalUnit, the refresher's direct keys) at redesign-v2 56d57c6ec. Every surface must resolve the same
// lesson (and step, In depth) through lessonFor. A later wave that changes a lesson ON PURPOSE (W1–W5: a level gets its
// own lesson) updates the entry here and says why in its commit; the entry is never deleted to make the test pass.
//   tech:<level>   the drill's About link / icon / sheet (theoryForLevel)
//   step:<id>      the Path step sheet (theoryForPathStep): technique, vocal, topic levels, games, path lessons
//   vocal:<level>  the vocal gate (the Path's chain; the Vocal screen now uses the same one)
//   unit:<key>     the gate of a topic, game, Perform tab or path lesson
//   recap:<t>:<n>  the question refresher, for topics with a lesson (the topics without one lost their wrong-topic
//                  fallback on purpose: C6 of tests/lessonCoverageSweep.test.ts)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lessonFor } from '../src/content/lessonKeys';
import { refresherFor } from '../src/content/refresher';
import { stepCatalogue } from '../src/engine/path';
import { genTopic } from '../src/engine/topicKit';
import { theoryForLevel, theoryForPathStep, type TheoryTarget } from '../src/ui/TheoryHelp';

const SNAP = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'lessonKeySnapshot.json'), 'utf8')) as Record<string, string | null>;
const t = (v: TheoryTarget | null): string | null => (v?.lesson ? `${v.lesson.id}${v.step !== undefined ? `#${v.step}` : ''}${v.deep ? '~deep' : ''}` : null);
const steps = new Map(stepCatalogue().map((s) => [s.id, s]));

/** The new resolution of one snapshot key. */
function now(key: string): string | null | undefined {
  const [kind, ...rest] = key.split(':');
  const id = rest.join(':');
  if (kind === 'tech') return t(theoryForLevel(id));
  if (kind === 'step') {
    const s = steps.get(id);
    return s ? t(theoryForPathStep(s)) : undefined;
  }
  if (kind === 'vocal') return lessonFor(`vocal:${id}`)?.lesson.id ?? null;
  if (kind === 'unit') return lessonFor(id)?.lesson.id ?? null;
  if (kind === 'recap') {
    const [topic, level] = id.split(':');
    return refresherFor(genTopic(topic, 7, Number(level), 'r'))?.id ?? null;
  }
  return undefined;
}

describe('W0 key model: every surface resolves the same lesson as before the migration', () => {
  for (const kind of ['tech', 'step', 'vocal', 'unit', 'recap']) {
    it(kind, () => {
      const diff: string[] = [];
      for (const [k, was] of Object.entries(SNAP)) {
        if (!k.startsWith(`${kind}:`)) continue;
        const is = now(k);
        if (is !== undefined && is !== was) diff.push(`${k}: ${was} → ${is}`);
      }
      expect(diff).toEqual([]);
    }, 120000);
  }
});
