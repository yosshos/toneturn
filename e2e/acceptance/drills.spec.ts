import { test, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { boot, gate, instrument, judge, manual, seed, shot } from './kit';

// AREA: drills. What a piano learner can find and open in Practice → Drills: every family's stages (By topic), the C
// major key page (By key), the settings and creator — the catalogue rows are judged on the names the learner reads.
test.describe.configure({ timeout: 300_000 });

/** The hub's folded groups opened the way a learner does: tap each "Show all (N)" (an opened group stays open). */
async function openGroups(page: Page) {
  for (let guard = 0; guard < 40; guard++) {
    const more = page.locator('[data-topic-more]:visible, [data-tree-more]:visible').first();
    if (!(await more.count())) return;
    await more.click();
  }
}

async function catalogue(page: Page) {
  await page.goto('/#/drills');
  await page.locator('[data-practice-view="topic"]').click();
  await page.locator('[data-topic="all"]').click().catch(() => {});
  await page.locator('[data-family]').first().waitFor();
  await openGroups(page);
  // SPEC-PRACTICE-BY-SUBAREA (B2): the piano's By topic is a tree of named rows (data-exercise), each opening its step
  // list (the small steps button on a row that starts practice, else the row); other courses keep family cards
  const tree = (await page.locator('[data-exercise]').count()) > 0;
  const fams = tree
    ? await page.locator('[data-exercise]').evaluateAll((els) => els.map((e) => e.getAttribute('data-exercise')!))
    : await page.locator('[data-family-levels]').evaluateAll((els) => els.map((e) => e.getAttribute('data-family-levels')!));
  const hub = await page.locator('body').innerText();
  const per: Record<string, string> = {};
  for (const f of fams) {
    if (!tree) await page.locator(`[data-family-levels="${f}"]`).first().click();
    else if (await page.locator(`[data-exercise-steps="${f}"]`).count()) await page.locator(`[data-exercise-steps="${f}"]`).click();
    else await page.locator(`[data-exercise="${f}"]`).click();
    await page.locator('[data-drills="family"]').waitFor({ timeout: 15_000 }).catch(() => {});
    per[f] = await page.locator('[data-drills="family"]').innerText().catch(() => '');
    await page.locator('.screen-head .icon-btn').first().click();
    await page.locator('[data-topic="all"]').click().catch(() => {});
    await openGroups(page);
  }
  return { fams, hub, per, all: `${hub}\n${Object.values(per).join('\n')}` };
}

test('drills catalogue: families, stages and the C major key page', async ({ page }) => {
  test.setTimeout(600_000); // B2: the crawl opens each of the ~110 named By topic rows (was ~60 families)
  await boot(page);
  await seed(page);
  // warm app (home), then open Drills from the menu route: the time to a usable hub. ACC-HARNESS (2026-12-08): the dev
  // server compiles the Drills modules on their first request (seconds under load, not what a learner's built app does),
  // so Drills is opened once and left before the measured open.
  await page.goto('/');
  await page.evaluate(() => (location.hash = '#/drills'));
  await page.locator('[data-drills="hub"]').waitFor({ timeout: 60_000 });
  await page.evaluate(() => (location.hash = '#/home'));
  await page.waitForTimeout(3000);
  const t0 = Date.now();
  await page.evaluate(() => (location.hash = '#/drills'));
  await page.locator('[data-drills="hub"]').waitFor();
  const openMs = Date.now() - t0;
  const creator = (await page.locator('[data-drills-create]').count()) > 0;
  const cat = await catalogue(page);
  test.info().annotations.push({ type: 'trace', description: `families: ${cat.fams.join(', ')}` });
  // key page of C
  await page.locator('[data-practice-view="key"]').click();
  await page.locator('[data-key-card="0"]').click();
  await page.locator('[data-key-page="0"]').waitFor();
  const rows = await page.locator('[data-kp-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-kp-row')!));
  for (const r of rows) await page.locator(`[data-kp-row="${r}"] .kp-row-head`).click().catch(() => {});
  const keyTx = await page.locator('[data-key-page="0"]').innerText();
  const licks = Number((await page.locator('[data-kp-row="lang"]').getAttribute('data-kp-licks').catch(() => '0')) ?? 0);
  const keyShot = await shot(page, 'drills-keypage-C-390');
  const A = cat.all;
  const accFirst = [...new Set((A + keyTx).match(/[♭♯][A-G](?![a-z])/g) ?? [])];
  judge('L-102', [[`accidentals are written letter-first everywhere in Drills (B♭ ×${(A.match(/B♭/g) ?? []).length}, F♯ ×${(A.match(/F♯/g) ?? []).length}; accidental-before-letter spellings: ${accFirst.join(' ') || 'none'})`, accFirst.length === 0 && /B♭/.test(A)]], keyShot);
  writeFileSync('test-results/acceptance/drills-catalogue.txt', `${A}

=== KEY PAGE C ===
${keyTx}`);
  const has = (re: RegExp, tx = A) => re.test(tx);
  const count = (re: RegExp, tx = A) => (tx.match(new RegExp(re.source, 'gi')) ?? []).length;
  judge('L-016', [
    ['thirds through the scale', has(/3rds|thirds/i, keyTx)],
    ['triads through the scale', has(/triad/i, keyTx)],
    ['four-note chords (7ths) through the scale', has(/7ths|sevenths|7th chords|four-note/i, keyTx)],
    ['hands together', has(/together|both hands/i, keyTx + A)],
  ], keyShot);
  judge('L-017', [['dominant substitutions family (4 dominants)', has(/dominant/i)], ['minor-6 family', has(/minor[- ]?6|m6\b|minor sixth/i)], ['minor 6 from the fifth', has(/from the (5th|fifth)/i)]]);
  // L-018, a practised lick everywhere: the learner has played one library lick ("Arpeggios that connect", maj-arp) in C
  // only, closed there today. It must come up in another key's ladder (F: the key page's language row = block G, which
  // the key session plays) and, closed in C, offer "now improvise with it" — the improvise chart with the today's-lick rule.
  const lickSt = (() => {
    const id = 'lick:maj-arp:piano:0';
    const now = Date.now();
    const at = (d: number, h: number) => new Date(now - d * 86_400_000 - h * 60_000).toISOString();
    const log = [at(1, 30), at(1, 20), at(0, 30), at(0, 20)].map((x) => ({ at: x, bpm: 400 }));
    return { [id]: { itemId: id, family: 'licks', key: 0, hands: 'R', cleanBpm: 400, goalBpm: 400, streak: 3, fails: 0, ewma: { cv: 0.05, sd: 10, vsd: 5, hands: 0, acc: 1 }, takes: 4, last: at(0, 20), history: log.map((x) => ({ ...x, cv: 0.05 })), passLog: log } };
  })();
  await seed(page, { drillItems: lickSt });
  await page.goto('/#/drills');
  await page.locator('[data-practice-view="key"]').click();
  await page.locator('[data-key-card="5"]').click();
  await page.locator('[data-key-page="5"]').waitFor();
  await page.locator('[data-kp-row="lang"] .kp-row-head').click();
  const inF = (await page.locator('[data-kp-row="lang"] [data-kp-lick="maj-arp"]').count()) > 0;
  // a fresh load (the same hash would keep the F page open)
  await page.goto('/');
  await page.goto('/#/drills');
  await page.locator('[data-practice-view="key"]').click();
  await page.locator('[data-key-card="0"]').click();
  await page.locator('[data-key-page="0"]').waitFor();
  const go = page.locator('[data-kp-improvise-go="maj-arp"]');
  const offer = (await go.count()) > 0;
  let rule = '';
  if (offer) {
    await go.click();
    rule = await page.locator('select[data-rule="vocab"]').first().inputValue({ timeout: 15_000 }).catch(() => '');
  }
  judge('L-018', [[`every key page has the lick row ("Language in the key", ${licks} licks for a learner with none practised)`, rows.includes('lang') && /lick you have played/i.test(keyTx)], ['licks listed in technique', has(/lick/i)], [`a lick practised in C only appears in F's ladder (the key session's language block): ${inF}; closed in C it offers "now improvise with it" (${offer}) with the today's-lick rule (${rule || 'none'})`, inF && offer && rule === 'todays-lick']]);
  judge('L-020, L-012, S-025', [['10ths / offset intervals', has(/10ths|tenths/i, A + keyTx)], ['register jumps', has(/register|jump/i, A + keyTx)], ['two-hand arpeggios (split / hand over hand / interlocking)', has(/hand over hand|hand-over-hand|two-hand arpeggio|interlock/i, A + keyTx)], [`key page complete (rows: ${rows.join(',')})`, rows.length >= 6]]);
  judge('L-022', [[`triad pairs covered deeply (${count(/triad pair/i)} mentions)`, count(/triad pair/i) >= 3], ['voicings / spread / voice-leading', has(/triad pair[^\n]*(spread|voic|lead)/i)]]);
  judge('L-023', [['a touch / control family (the Touch area, By topic tree)', has(/control|\bTouch\b/i, cat.hub)], ['dynamics or evenness stages', has(/dynamic|even|crescendo|legato|staccato/i)]]);
  judge('L-025', [['contrary motion in scales', has(/contrary/i, A + keyTx)], // Philipp-style independence = the k-indep family "Hand independence" (docs/AUDIT-SCALES.md §3: our own patterns in
    // his style, so the app never names him on them)
    ['Philipp-style independence exercises (Hand independence)', has(/Hand independence|Hands apart|A different touch or rhythm in each hand|עצמאות (ה)?ידיים/i)], ['melodic / harmonic minor', has(/melodic minor/i) && has(/harmonic minor/i)]]);
  judge('L-029', [['the container is called "Drills" (hub heading)', /Drills/.test(cat.hub)]]);
  judge('L-030', [['switching scales mid-run', has(/switch/i)]]);
  judge('L-032', [['hand-over-hand two-hand arpeggio', has(/hand over hand|hand-over-hand/i, A + keyTx)]]);
  judge('L-034', [['stages carry a level / stage label', has(/Stage \d|Level \d/i)], ['suitable tempos shown', has(/♩\s?\d+/)]]);
  judge('L-035', [['finger independence by key', has(/independence/i, A + keyTx)], ['skip arpeggios', has(/skip/i, A + keyTx)]]);
  judge('L-040', [['cha-cha content', has(/cha-?cha/i)]]);
  judge('L-041', [['gospel content', has(/gospel/i)], ['IV–I / plagal', has(/IV.?I\b|plagal/i)]]);
  judge('L-042', [['organ technique', has(/organ/i)]]);
  judge('L-045, L-064', [[`rule-based improv with a scale per chord (${count(/rule/i)} mentions)`, has(/rule/i)], ['rotating scales (altered, lydian dominant, half-whole)', has(/altered/i) && has(/lydian dominant/i) && has(/half-whole|half–whole/i)]]);
  judge('L-046', [['natural minor as aeolian / the 6th mode', has(/aeolian|natural minor/i)]]);
  judge('L-047', [['time placement (behind / ahead of the beat)', has(/behind|ahead|laid.?back|on top/i)]]);
  judge('L-048', [['diminished-derived dominants', has(/diminished[^\n]*dominant|dominant[^\n]*diminished/i)]]);
  judge('L-049', [['chromatic scale', has(/chromatic/i)], ['half-whole', has(/half-whole|half–whole/i)], ['whole-half', has(/whole-half|whole–half/i)]]);
  judge('L-051', [['a drill creator / My drills on the Drills screen', creator], ['capture a phrase (mark up to 8 bars → My drills)', has(/phrase/i)]]);
  judge('L-052, L-054', [['Harris scale-outlining lines', has(/Harris|outlin/i)]]);
  judge('L-053', [['shells', has(/shell/i)]]);
  judge('L-057', [['combining concepts / reharmonising standards', has(/reharm/i)]]);
  judge('L-058, L-059', [['6-diminished scale', has(/6(th)?.?dim|sixth.?dim|diminished sixth/i, A + keyTx)], ['borrowed notes', has(/borrow/i)]]);
  judge('L-060', [['modulation via the common diminished chord', has(/modulat/i)]]);
  judge('L-061', [['Harris pivot', has(/pivot/i)]]);
  judge('L-065', [['drop 2', has(/drop.?2/i)], ['rootless', has(/rootless/i)], ['Charleston', has(/Charleston/i)], ['Red Garland', has(/Red Garland/i)]]);
  judge('L-068', [['stride', has(/stride/i)], ['walking bass', has(/walking bass/i)], ['LH voicings', has(/voicing/i)]]);
  judge('L-014', [['ii–V–I on the key page', has(/ii.?V.?I/i, keyTx)], ['backdoor (cadence stages, run in every key)', has(/backdoor/i, A + keyTx)], ['tritone sub', has(/tritone/i, A + keyTx)]]);
  judge('S-013, L-044', [['approach licks (half step below / enclosure)', has(/approach|enclosure/i, A + keyTx)]]);
  judge('S-014', [['1-2-3-5 cells', has(/1.2.3.5/, A + keyTx)], ['9th arpeggios', has(/9th/i, A + keyTx)]]);
  judge('L-024', [[`Drills opens without freezing (hub visible ${openMs} ms after navigation)`, openMs < 6000]]);
  for (const [id, steps] of [
    ['L-021', 'Open Drills → any 2-note-grouped phrase family (scales in 8ths, thirds) at early stages; look at the speed stage: triplets must only appear on 3-note figures. Pass: no pair-grouped phrase written or clicked in triplets below stage 3.'],
    ['L-027', 'Content audit (not a UI check): for every piano family open its stages; look for a sub-topic with < 3 stages or no exercises. Pass: none thin.'],
    ['L-028', 'Settings → Learning → Style focus: pick only Gospel; back on Drills the Scales, Arpeggios and Cadences families must still be listed (only their frequency may change).'],
    ['L-036', 'MIDI: play an arpeggio stage through inversions with a wrong thumb crossing (thumb skipped); the result should name the crossing as a place, as a suggestion.'],
    ['L-039', 'Open the cadences / ii-V families at stages 1–3: no bar with two dominants. Pass: two-dominants-per-bar appears only at the advanced stages.'],
    ['L-043', 'Fresh learner at level 1: advanced colour items must be closed/marked until level 4, other colours from level 2. Check Drills → Harmony colours stage badges.'],
    ['L-055, L-056, L-062', 'Research/process rows (Goulding, Siskind, Open Studio exercises, polychords): no single screen; review the content audit.'],
    ['L-066', 'Run the improv family over several sessions: progressions get tritone subs / extensions only after the plain forms are clean.'],
    ['L-069', 'Ear, Voice and Keys courses each list Harris material (6-dim scale, dim→dom, pivots): open each course map.'],
  ] as const)
    manual(id, steps);
  gate();
});

test('drills: settings page, key order, creator; By topic / By key; 12 keys; minor tab', async ({ page }) => {
  await boot(page);
  await seed(page);
  await page.goto('/#/drills');
  await page.locator('[data-drills="hub"]').waitFor();
  await page.locator('[data-drills-settings]').click();
  const set = await page.locator('body').innerText();
  const setShot = await shot(page, 'drills-settings-390');
  await page.locator('.screen-head .icon-btn').first().click();
  const creator = (await page.locator('[data-drills-create]').count()) > 0;
  judge('L-067', [['continuous mode setting (raise tempo above an accuracy / move on)', /continuous/i.test(set)], ['key order: chromatic and circle up / down', /Chromatic/.test(set) && /fifths|circle/i.test(set)], ['create a drill to run in all keys (Drills screen)', creator]], setShot);
  await page.locator('[data-practice-view="key"]').click();
  // ACC-HARNESS (2026-12-08): the key grid is built in slices since 7c27a59c2 (a short "Getting the 12 keys ready" line first)
  await page.locator('[data-key-card]').first().waitFor({ timeout: 30_000 }).catch(() => {});
  const keyCards = await page.locator('[data-key-card]').count();
  const groups = await page.locator('[data-key-group]').evaluateAll((e) => e.map((x) => x.getAttribute('data-key-group')));
  const general = (await page.locator('[data-key-general]').count()) > 0;
  const sessions: number[] = [];
  for (let pc = 0; pc < 12; pc++) {
    await page.locator(`[data-key-card="${pc}"]`).click();
    if (await page.locator(`[data-key-session="${pc}"]`).isVisible().catch(() => false)) sessions.push(pc);
    await page.locator('.screen-head .icon-btn').first().click();
    await page.locator('[data-practice-view="key"]').click().catch(() => {});
  }
  judge('S-031, L-026', [[`12 key cards (${keyCards})`, keyCards === 12], [`every key opens its continuous session (${sessions.length}/12)`, sessions.length === 12]]);
  judge('S-010, L-038', [['By topic / By key switch', (await page.locator('[data-practice-view="topic"]').count()) > 0], // the melodic / harmonic-minor modes tab opens only past the basics (owner 2026-11-21, PracticeKeys shownGroups):
    // this seeded learner is a beginner, so major · minor · symmetric is the full set of scale types it may pick
    [`scale-family tabs (${groups.join(',')})`, ['major', 'minor', 'symmetric'].every((g) => groups.includes(g))], ['General technique under the keys', general]]);
  await page.locator('[data-key-group="minor"]').click();
  const minorCards = await page.locator('[data-key-card]').allInnerTexts();
  judge('S-012, L-063', [[`minor tab shows minor keys (${minorCards.slice(0, 4).join(' ')})`, minorCards.length === 12 && minorCards.every((t) => /m\b|minor/i.test(t))]]);
  await page.locator('[data-key-group="major"]').click();
  await page.locator('[data-key-card="2"]').click();
  const dHead = await page.locator('h1').first().innerText().catch(() => '');
  const dTitle = await page.locator('[data-key-page="2"]').innerText();
  const dShot = await shot(page, 'drills-keypage-D-390');
  judge('L-063 (label)', [[`the D key page is labelled D (heading "${dHead}"; page starts "${dTitle.replace(/\s+/g, ' ').slice(0, 40)}")`, /\bD\b/.test(dHead) || /^D\b|\bD major\b/.test(dTitle)]], dShot);
  // topic session: key order + lens
  await page.locator('.screen-head .icon-btn').first().click();
  await page.locator('[data-practice-view="topic"]').click();
  await page.locator('[data-family-levels="scales"][data-steps~="scales-1"], [data-family="scales"][data-steps~="scales-1"]:not([data-family-direct])').first().click();
  await page.locator('[data-coach-open="scales"]').click();
  await page.locator('[data-coach-intro]').waitFor({ timeout: 30_000 });
  const orders = await page.locator('[data-coach-order]').evaluateAll((e) => e.map((x) => x.getAttribute('data-coach-order')));
  const lenses = await page.locator('[data-coach-lens]').count();
  const topicShot = await shot(page, 'drills-topic-intro-390');
  judge('L-015, S-011', [[`a topic session asks the key order (${orders.join(',')})`, ['fifths-up', 'fifths-down', 'chromatic-up', 'chromatic-down'].every((o) => orders.includes(o))]], topicShot);
  judge('L-013', [[`the dynamics lens is offered by topic too (${lenses} lenses)`, lenses > 0]]);
  gate();
});

test('drills: D major take plays D major notes (stored notes correct); a scale step done advances @pacing', async ({ page }) => {
  await boot(page);
  await seed(page);
  await page.goto('/#/drills');
  await instrument(page);
  await page.locator('[data-practice-view="key"]').click();
  await page.locator('[data-key-card="2"]').click();
  await page.locator('[data-key-session="2"]').click();
  await page.locator('[data-coach-intro]').waitFor({ timeout: 30_000 });
  await page.locator('[data-coach-start]').click();
  const { playTake } = await import('./kit');
  const t = await playTake(page, 0, {}, 90_000);
  const pcs = [...new Set(t.notes.map((n) => n.pitch % 12))].sort((a, b) => a - b);
  const dMajor = [1, 2, 4, 6, 7, 9, 11];
  judge('L-031', [[`D major take notes: pitch classes ${pcs.join(',')} ⊆ D major {D E F♯ G A B C♯}`, pcs.every((p) => dMajor.includes(p)) && pcs.includes(6) && pcs.includes(1)]]);
  await page.locator('[data-coach="result"]').waitFor({ timeout: 20_000 });
  const t2 = await playTake(page, t.id, {}, 90_000);
  judge('L-050', [[`after a clean scale step the session advanced by itself (take 1 ${t.itemId} ♩${t.bpm} → take 2 ${t2.itemId} ♩${t2.bpm})`, t2.itemId !== t.itemId || t2.bpm !== t.bpm]]);
  gate();
});
