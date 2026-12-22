import { test } from '@playwright/test';
import { boot, gate, instrument, judge, key, manual, playTake, seed, shot, tap } from './kit';
import { openKeySession, type Timeline } from './journey';
import { startLevel } from '../drillLevels';

// AREA: sound & playback. Observed through the engine's own calls and the Web Audio node starts, never by ear.
test.describe.configure({ timeout: 300_000 });

interface AudioEv {
  at: number;
  perf: number;
  dur: number;
  type: string;
}

test('sound settings: grouped picker, default grand, persistence, mixer, capture switch off', async ({ page }) => {
  await boot(page);
  await seed(page);
  await page.goto('/#/settings/sound');
  await page.locator('[data-sound-card]').waitFor({ timeout: 20_000 });
  const tx = await page.locator('body').innerText();
  const def = await page.locator('[data-sound][aria-checked="true"]').first().getAttribute('data-sound');
  const sh = await shot(page, 'sound-settings-390');
  judge('S-088, S-089', [[`the default sound is the recorded grand (selected: ${def})`, def === 'grand']], sh);
  judge('L-123, S-083', [
    // ACC-HARNESS: the group headings are upper-cased by CSS (innerText reads "PIANOS")
    ['sounds grouped (Pianos / Electric pianos / Organs / Mallets & plucked)', /Pianos/i.test(tx) && /Electric pianos/i.test(tx) && /Organs/i.test(tx)],
    ['a band card (drums, bass)', (await page.locator('[data-band-card]').count()) > 0],
    ['a mixer with EQ / per-channel effects', /EQ|equali[sz]er/i.test(tx) && /mixer|balance/i.test(tx)],
  ], sh);
  // ACC-HARNESS (2026-12-08): the switch lives in Settings → Privacy (with the other recording switches), not Sound
  await page.goto('/#/settings/privacy');
  await page.getByText(/Record the microphone while I play MIDI/).first().waitFor({ timeout: 15_000 }).catch(() => {});
  const privTx = await page.locator('body').innerText();
  const capOn = await page.getByRole('checkbox', { name: /Record the microphone while I play MIDI/ }).isChecked().catch(() => null);
  const privShot = await shot(page, 'sound-privacy-capture-390');
  judge('S-084, S-085, S-086, S-154', [[`"Record the microphone while I play MIDI" is off by default (found: ${/Record the microphone while I play MIDI/.test(privTx)}, checked: ${capOn})`, /Record the microphone while I play MIDI/.test(privTx) && capOn === false]], privShot);
  await page.goto('/#/settings/sound');
  await page.locator('[data-sound-card]').waitFor({ timeout: 20_000 });
  // persistence: pick the electric piano, reload
  const ep = page.locator('[data-sound]:not([data-sound="grand"])').first();
  const epId = await ep.getAttribute('data-sound');
  await ep.click();
  await page.waitForTimeout(1500);
  await page.reload();
  await page.locator('[data-sound-card]').waitFor({ timeout: 20_000 });
  const after = await page.locator('[data-sound][aria-checked="true"]').first().getAttribute('data-sound');
  await page.goto('/#/settings/midi');
  await page.waitForTimeout(1500);
  const midiTx = await page.locator('body').innerText();
  judge('L-109', [[`the chosen sound survives a reload (${epId} → ${after})`, after === epId], [`the MIDI keyboard and its timing calibration are remembered ("${(midiTx.match(/Connected[^\n]*/) ?? ['?'])[0]}")`, /Acceptance Keys/.test(midiTx) && /calibrat|ms/i.test(midiTx)]]);
  judge('L-114, S-080, S-081', [[`MIDI is used automatically and named ("${(midiTx.match(/Connected[^\n]*|MIDI:[^\n]*/) ?? ['none'])[0]}")`, /Connected: Acceptance Keys|MIDI: Acceptance Keys/.test(midiTx)]]);
  gate();
});

test('take screen: input indicator, Listen first, demo dynamics, clicks, mute app piano, pause / stop silence the sound', async ({ page }) => {
  await boot(page);
  await seed(page, { minutes: 20, settings: { dailyMinutes: 20 } });
  await openKeySession(page, 0);
  await page.locator('[data-coach-start]').click();
  const t1p = playTake(page, 0, {}, 90_000);
  await page.waitForTimeout(800);
  const takeTx = await page.locator('body').innerText();
  // ACC-HARNESS (2026-12-08): counted with the screenshot, before the take runs (the button leaves once it plays)
  const listenBefore = await page.getByRole('button', { name: /Listen|Hear/i }).count();
  const takeShot = await shot(page, 'sound-take-390');
  const t1 = await t1p;
  judge('L-121, S-081 (take)', [[`the take screen shows the input in use (MIDI chip / live input line)`, /MIDI|Acceptance Keys/.test(takeTx) || (await page.locator('[data-input-chip], .input-chip, [data-input-watch]').count()) > 0]], takeShot);
  judge('L-111', [[`a Listen button to hear the passage first is on the take screen (before the take: ${listenBefore})`, listenBefore > 0]], takeShot);
  await page.locator('[data-coach="result"]').waitFor({ timeout: 20_000 });
  const tl = await tap<Timeline>(page, 'Timeline');
  const audio = await tap<AudioEv>(page, 'Audio');
  const t = tl[0];
  const countKinds = t.clicks.filter((c) => c.t < t.responseAt - 0.01).length;
  const clickBuffers = audio.filter((a) => a.type === 'buffer' && a.dur > 0 && a.dur < 0.6 && a.perf >= t.perf && a.perf <= (t.zero ?? 0) + 3000).length;
  judge('L-107 (measurable)', [[`the count-in has its own sound (wood) and the clicks follow (count-in ${countKinds}, clicks ${t.clicks.length - countKinds}); short sample clicks started: ${clickBuffers}`, countKinds > 0 && clickBuffers > 0]]);
  manual('L-107', 'Headphones on: start any key session take. The count-in (woodblock) and the clicks must sound like a clear, crisp metronome, no thud, no clipping, steady level.');
  // Pause between takes: no new count-in while paused
  await page.locator('[data-coach-pause]').click().catch(() => {});
  const nTl = (await tap<Timeline>(page, 'Timeline')).length;
  await page.waitForTimeout(9000);
  const nTl2 = (await tap<Timeline>(page, 'Timeline')).length;
  await page.locator('[data-coach-pause]').click().catch(() => {});
  // Stop mid count-in: everything goes silent
  for (let k = 0; k < 400; k++) {
    if ((await tap<Timeline>(page, 'Timeline')).length > nTl2) break;
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(600);
  const stopAt = await page.evaluate(() => performance.now());
  await page.locator('[data-coach-stop]').click();
  await page.waitForTimeout(2500);
  const lateStarts = (await tap<AudioEv>(page, 'Audio')).filter((a) => a.perf > stopAt + 250 && a.dur < 0.6 && a.dur > 0);
  judge('L-122', [[`Pause between takes holds the next count-in (timelines ${nTl} → ${nTl2} over 9 s)`, nTl2 === nTl], [`Stop during a count-in silences the clicks (sample starts sounding after stop: ${lateStarts.length})`, lateStarts.length === 0]]);
  // mute the app's piano for the keys: a key press starts no piano sample, the clicks stay
  await page.goto('/#/drills');
  await instrument(page);
  const toggle = page.getByRole('button', { name: /App sound for your keys/ }).first();
  const before = (await tap<AudioEv>(page, 'Audio')).length;
  await key(page, 64, 200);
  await page.waitForTimeout(400);
  const withSound = (await tap<AudioEv>(page, 'Audio')).length - before;
  await toggle.click();
  const b2 = (await tap<AudioEv>(page, 'Audio')).length;
  await key(page, 64, 200);
  await page.waitForTimeout(400);
  const muted = (await tap<AudioEv>(page, 'Audio')).length - b2;
  const label = (await toggle.getAttribute('aria-label')) ?? '';
  judge('L-112', [[`a top-bar button mutes the app's piano for the keys (sources per key press: ${withSound} on → ${muted} off; "${label}")`, withSound > 0 && muted === 0]]);
  void t1;
  gate();
});

test('demo / Listen: velocities vary (dynamics); a rhythm item plays drums', async ({ page }) => {
  await boot(page);
  await seed(page);
  await page.goto('/#/drills');
  await instrument(page);
  await page.locator('[data-practice-view="topic"]').click();
  await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').first().click();
  await startLevel(page, 'scales-1');
  await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
  const listen = page.getByRole('button', { name: /^(Listen|Hear it)/i }).first();
  await listen.click({ timeout: 10_000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const plays = await tap<{ events: { vel?: number; velocity?: number; midi?: number; perc?: string }[] }>(page, 'Plays');
  const vels = plays.flatMap((p) => p.events.map((e) => e.vel ?? e.velocity)).filter((v): v is number => typeof v === 'number');
  const spread = vels.length ? Math.max(...vels) - Math.min(...vels) : 0;
  judge('L-110', [[`the demo has dynamics: ${vels.length} notes, velocity ${vels.length ? `${Math.min(...vels).toFixed(2)}–${Math.max(...vels).toFixed(2)}` : 'n/a'}`, vels.length > 4 && spread > 0.05 * Math.max(1, Math.max(...vels))]]);
  manual('S-090', 'Code-level promise (no humanize layer, no Claude-composed demos): nothing to observe on screen; it conflicts with L-110 (dynamics, touch) — the owner should decide which wins.');
  // rhythm family. ACC-HARNESS: the open topic run is reopened on Drills (never lose progress): leave it, a real reload
  await page.evaluate(() => localStorage.removeItem('toneturn.drillsOpen.v1'));
  await page.goto('about:blank');
  await page.goto('/#/drills');
  await instrument(page);
  await page.locator('[data-practice-view="topic"]').click();
  const fam = page.locator('[data-family-levels*="rhythm"], [data-family-levels="time"]').first();
  let drumEvents = -1;
  if (await fam.count()) {
    await fam.click();
    await page.locator('[data-level-start]').first().click();
    await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
    await page.getByRole('button', { name: /^(Listen|Hear it)/i }).first().click({ timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const p2 = await tap<{ events: Record<string, unknown>[] }>(page, 'Plays');
    const evs = p2.flatMap((p) => p.events);
    drumEvents = evs.filter((e) => 'perc' in e || 'drum' in e || 'voice' in e).length;
    test.info().annotations.push({ type: 'trace', description: `rhythm demo events: ${evs.length}; keys: ${[...new Set(evs.flatMap((e) => Object.keys(e)))].join(',')}` });
  }
  const sh = await shot(page, 'sound-rhythm-390');
  judge('L-106', [[`a rhythm item's demo uses drum sounds (drum events ${drumEvents})`, drumEvents > 0]], sh);
  gate();
});

test('manual sound rows', async () => {
  manual('L-105', 'Headphones: Settings → Sound → Concert grand (16 layers) → Play; then a key-session demo. Pass: a professional recorded piano, no synth timbre, no clicks between notes. (Automated: the default is the grand — see S-088.)');
  manual('L-108', 'Open a jazz lesson melody (Ear → a swing tune, or Drills → a standard with Listen): swung eighths with a band (bass + drums), not straight piano.');
  manual('L-113', 'Microphone, no MIDI: sing / play A3 then A4 into a pitch item; the app must not grade the octave as the same note when the item asks for the other octave.');
  manual('L-115', 'Content rule: demos and backings are not composed by Claude — review the source of any new demo.');
  manual('L-116', 'My songs: a song should split into stems so the learner mutes their part and is graded against it.');
  manual('L-117', 'Course and unit openers and My Songs melodies: swinging jazz material, no children’s songs.');
  manual('L-118', 'Laptop + Bluetooth keys: the app still plays sound and the sound-on button in the top bar works.');
  manual('L-119', 'Phone: a key session with Toni and chords for 5 min: no crackle, no clipping.');
  manual('L-120', 'Ear exercise with a backing track at level 1: the backing tempo suits the level (slow).');
  manual('L-124', 'Keys and voice exercise lists include public-domain songs, riffs and progressions from songs, not only scales.');
  manual('L-125, S-087', 'An ear question that plays several answer options: the start of each option is marked by a bell (struck n times), clearly different from the piano.');
  manual('S-082', 'Unplug the MIDI keyboard during a take: the take ends uncounted with a reconnect / use-mic choice; start a take with no keyboard on a device that had one: it does not start.');
});
