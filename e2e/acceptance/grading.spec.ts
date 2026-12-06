import { test } from '@playwright/test';
import { boot, gate, judge, manual, seed, shot } from './kit';
import { flowTake, openKeySession } from './journey';

// AREA: tempo & progression (grading tolerance) and the stage strip; plus the drills content rows that need a
// musician's read of the catalogue rather than a scripted take.
test.describe.configure({ timeout: 300_000 });

test('timing tolerance: a human ±35 ms scatter grades clean; the stage strip shows above the music', async ({ page }) => {
  await boot(page);
  await seed(page, { minutes: 20, settings: { dailyMinutes: 20 } });
  await openKeySession(page, 0);
  await page.locator('[data-coach-start]').click();
  // alternate 35 ms early / late by beat (both hands together on each beat): a loose but musical take
  const r1 = await flowTake(page, 1, 0, '±35 ms scatter', { offset: (_i, n) => (Math.round(n.beat) % 2 ? 35 : -35) }, { shotName: 'grade-scatter-390' });
  const strip = await page.locator('[data-stage-strip]').count();
  const stripTx = strip ? await page.locator('[data-stage-strip]').first().innerText() : '';
  const marks = r1.marks;
  const ioi = Math.round(60000 / r1.take.bpm);
  judge('L-153, S-054', [
    [`±35 ms on ♩${r1.take.bpm} (quarter = ${ioi} ms) is not graded as early/late everywhere (ok ${marks.ok}, early ${marks.early}, late ${marks.late}; line "${r1.after.slice(0, 80)}")`, marks.early + marks.late <= Math.ceil(r1.take.notes.length / 4)],
    [`the take is passed as clean`, /^(Clean|Nice|Great|Good|That was easy|Faster)/i.test(r1.after)],
  ], r1.shot);
  const r2 = await flowTake(page, 2, r1.take.id, 'clean', {}, { shotName: 'grade-strip-390' });
  const strip2 = await page.locator('[data-stage-strip]').count();
  const strip2Tx = strip2 ? await page.locator('[data-stage-strip]').first().innerText() : '';
  judge('S-007', [[`a stage strip with the stages and ♩now → ♩target shows above the music on a staged rung ("${(stripTx || strip2Tx).replace(/\s+/g, ' ').slice(0, 100)}")`, strip + strip2 > 0 && /♩|\d/.test(stripTx + strip2Tx)]], r2.shot ?? (await shot(page, 'grade-strip-390b')));
  gate();
});

test('manual drills content rows', async () => {
  manual('L-021', 'Open every drill family whose items move in pairs (broken 3rds, 6ths, 2-note groups) at levels 1–3: none is written in triplets; triplet feel only on 3-note figures.');
  manual('L-027', 'Musician review of Drills By topic: every family (scales, arpeggios, 3rds, chords, voicings, licks, comping, progressions) has items at every level 1–8 for piano, no thin sub-topic (see drills-catalogue.txt from drills.spec).');
  manual('L-028', 'Choose a style focus (e.g. Latin): the daily workout still includes scales, arpeggios and chords; only their frequency changes.');
  manual('L-036', 'Play an arpeggio through inversions with a crossing fingering on MIDI: the result reports the thumb-crossing (or explains it cannot be measured).');
  manual('L-039', 'Progressions with two dominants per bar appear only from the advanced levels (check the level each such item opens at).');
  manual('L-043', 'Advanced colours (altered tensions) open from level 4, other colours from level 2: check the level gates in Drills → Voicings.');
  manual('L-055, L-062', 'Content research review: Goulding (common-tone reharm, triad pairs), Siskind, mediants, modal interchange, polychords, polyrhythms are present in Drills / Study.');
  manual('L-056', 'Content research review: the Open Studio exercise set (Thomas) is covered by drills; exercises seed games.');
  manual('L-066', 'Improv drills progress from plain ii–V–I to tritone subs and extensions gradually (no jump at the first improv item).');
  manual('L-069', 'Harris material (6-diminished scale, dim → dom / m6, chromatic scales, pivots) exists in the piano drills and in ear / voice.');
});
