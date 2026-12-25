// What an improvisation stage asks, said on its take screen (owner 2026-12-22: "it is not clear what it wants"; mockup A,
// docs/mockups/improv-take-a.html). Everything comes from the stage's own data, for every stage, in practice and in the
// level test: the task in one sentence, what each bar is (improvise, rest, written, listen), what each hand does, the notes
// open on the keyboard, and "To pass": every condition the take is really judged on (analyze.ts: the rule cards with their
// share, stageMeasure stageFactors, the phrasing and the play / rest pattern). Pure.

import { notesClean } from '../verdict/bar';
import type { Drill, TakeMetrics } from '../drills/types';
import { RULE_CARDS, cardNeed } from '../ruleCards';
import { MODES_NAMED_FROM } from './stageLadder';
import { STAGE_LIMITS, constraintName, poolKindOf, restsAllowed, scoredTake, stageFactors, stageLineKey, type StageFactorId, type StageGoal } from './stageMeasure';
import { lhStepName, lhStepRhythm, PIANO_LH } from './lhRung';
import { countNoun } from '../plural';
import { NOTE_NAMES } from '../keyNames';
import { isoLatin, LRI, PDI } from '../drills/isoLatin';
import { TODAY_CARD } from './namedLick';
import { scaleName } from './stageGen';
import { fifthsOfSig, noteOver, takeKeyOf } from './spelling';
import { landPcs } from '../landing';

type T2 = { en: string; he: string };
const T = (en: string, he: string): T2 => ({ en, he });
const ltr = (s: string | number) => `${LRI}${s}${PDI}`;
const EPS = 1e-6;

/** Each stage card as an instruction ("Improvise, and …"; the same words in "To pass"). */
export const CARD_ASK: Record<string, T2> = {
  inside: T('stay on the marked keys', 'הישארו על הקלידים המסומנים'),
  'target-ct': T('play a note of the chord as each chord starts', 'נגנו צליל של האקורד כשכל אקורד מתחיל'),
  'rest-bar': T('rest a whole bar between phrases', 'שתקו תיבה שלמה בין משפט למשפט'),
  'call-response': T('answer each phrase in the same rhythm with new notes', 'ענו לכל משפט באותו קצב ובצלילים חדשים'),
  'repeat-vary': T('start each phrase like the last one, then change it', 'פתחו כל משפט כמו הקודם, ואז שנו אותו'),
  'three-on-one': T('land on the 3rd as each chord starts', 'נחתו על הטרצה כשכל אקורד מתחיל'),
  'start-two': T('start every phrase on beat 2', 'התחילו כל משפט בפעמה 2'),
  'guide-target': T('land on the 3rd or the 7th as each chord starts', 'נחתו על הטרצה או על הספטימה כשכל אקורד מתחיל'),
  approach: T('reach each new chord from a half step away', 'הגיעו לכל אקורד חדש מחצי טון'),
  'enc-ab': T('once every 4 bars, circle a chord note: a half step above, a half step below, then the note', 'פעם ב־4 תיבות הקיפו צליל אקורד: חצי טון מעל, חצי טון מתחת, ואז הצליל'),
  'enc-ba': T('once every 4 bars, circle a chord note: a half step below, a half step above, then the note', 'פעם ב־4 תיבות הקיפו צליל אקורד: חצי טון מתחת, חצי טון מעל, ואז הצליל'),
  'enc-step': T('once every 4 bars, circle a chord note: the scale step above, a half step below, then the note', 'פעם ב־4 תיבות הקיפו צליל אקורד: צעד הסולם מעל, חצי טון מתחת, ואז הצליל'),
  'enc-bebop': T('once every 4 bars, circle a chord note: a whole step above, a half step above, a half step below, then the note', 'פעם ב־4 תיבות הקיפו צליל אקורד: טון מעל, חצי טון מעל, חצי טון מתחת, ואז הצליל'),
  'enc-delayed': T('once every 4 bars, circle a chord note: above, below, a step lower, back up, then the note', 'פעם ב־4 תיבות הקיפו צליל אקורד: מעל, מתחת, צעד נמוך יותר, חזרה, ואז הצליל'),
  'use-lick': T('play one lick over its chord: one of yours, or one from the library', 'שלבו ליק אחד מעל האקורד שלו: אחד שלכם או אחד מהספרייה'),
  harris: T('play chord notes on the beats and scale notes between them', 'נגנו צלילי אקורד על הפעמות וצלילי סולם ביניהן'),
  'end-guide': T('end every phrase on the 3rd or the 7th', 'סיימו כל משפט על הטרצה או על הספטימה'),
  'lick-every-4': T('play a lick in every 4 bars, over its chord', 'שלבו ליק בכל 4 תיבות, מעל האקורד שלו'),
  'motif-dev': T('build every phrase from your first three notes, changed in at least two ways', 'בנו כל משפט משלושת הצלילים הראשונים שלכם, בשינוי של שתי דרכים לפחות'),
  pivot: T('once every 4 bars, drop a 6th from a high chord note and climb back up the chord', 'פעם ב־4 תיבות רדו סקסטה מצליל אקורד גבוה, וטפסו חזרה על האקורד'),
  flat9: T('play the ♭9 on a beat over every dominant chord', `נגנו את ה־${ltr('♭9')} על פעמה מעל כל אקורד דומיננטי`),
  'triad-pair': T('over each chord use the notes of two triads only, and use both', 'מעל כל אקורד נגנו רק צלילים של שני משולשים, ושל שניהם'),
  'pent-super': T('over each chord play a pentatonic from its 5th or its 2nd (its ♭3 over an altered chord)', `מעל כל אקורד נגנו פנטטוני מהדרגה החמישית או השנייה שלו (מה־${ltr('♭3')} מעל אקורד אלטרד)`),
  wide: T('make every move a 4th or wider', 'כל מעבר יהיה קוורטה או יותר'),
  'double-bar': T('play one bar of 16th notes in every 4 bars', 'נגנו תיבה אחת של שש־עשריות בכל 4 תיבות'),
  'tritone-sub': T('over dominant chords, play the dominant a tritone away', 'מעל אקורדים דומיננטיים נגנו את הדומיננט שבמרחק טריטון'),
  'todays-lick': T('play today’s lick once', 'שלבו פעם אחת את הליק של היום'),
  'lick-new-key': T('play one lick in a key where it is not closed yet', 'שלבו ליק אחד בסולם שבו הוא עוד לא סגור'),
  'lick-varied': T('play one lick changed, not exactly as it is', 'שלבו ליק אחד בשינוי, לא בדיוק כמו שהוא'),
  'lick-three': T('play three different licks', 'שלבו שלושה ליקים שונים'),
};
const lower = (s: string) => s.replace(/[.]$/, '').replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
/** "Inside" where no keyboard marks the notes: the key signature shows the scale (scaleHidden). */
const IN_SCALE = T('stay on the notes of the scale', 'הישארו על צלילי הסולם');
/** What the app gave is inside too, where it holds a note the scale has not (stageMeasure insidePcs): said beside the scale. */
const orGiven = (t: T2, d: Drill | undefined, on = ''): T2 => {
  const g = d?.goal.stage;
  if (!g?.scales.some((s) => s.given?.length)) return t;
  return g.motif?.length ? T(`${t.en} or the motif’s own notes`, `${t.he} או ${on}צלילי המוטיב`) : T(`${t.en} or the call’s own notes`, `${t.he} או ${on}צלילי הקריאה`);
};
const askOf = (card: string, d?: Drill): T2 => (card === 'inside' ? orGiven(d && !scaleHidden(d) ? IN_SCALE : CARD_ASK.inside, d, 'על ') : CARD_ASK[card]) ?? (RULE_CARDS[card] ? T(lower(RULE_CARDS[card].how.en), RULE_CARDS[card].how.he.replace(/[.]$/, '')) : T(card, card));

/** The take's own rules: a ladder chart's, else the stage's cards. */
const cardsOf = (d: Drill): string[] => (d.goal.stage?.block ? d.goal.stage.block.rules : (d.goal.improv?.cards ?? []));

export type BarRole = 'improvise' | 'rest' | 'written' | 'listen';
/** What each bar of the take is (the whole take, every chorus). */
export function barRoles(d: Drill): BarRole[] {
  const g = d.goal.stage;
  const meter = d.meter || 4;
  const n = Math.max(1, Math.round(d.beats / meter));
  const pr = d.goal.playRest;
  return Array.from({ length: n }, (_, b): BarRole => {
    const at = b * meter;
    if (g?.windows.some(([a, z]) => at >= a - EPS && at < z - EPS)) return pr && b % (pr.play + pr.rest) >= pr.play ? 'rest' : 'improvise';
    return d.notes.some((x) => x.hand === 'R' && x.beat >= at - EPS && x.beat < at + meter - EPS) ? 'written' : 'listen';
  });
}
export const ROLE_WORD: Record<BarRole, T2> = { improvise: T('IMPROVISE', 'אלתור'), rest: T('REST', 'מנוחה'), written: T('AS WRITTEN', 'כמו שכתוב'), listen: T('LISTEN', 'האזנה') };

/** The left hand's part of a take that says it note for note (a tune's own left hand: its walking bass, its shells), the learner's to play
 *  as written: on the sheet's bass staff. Empty where the hand has a job in words (a step's voicing, one note a bar). */
export function givenLeft(d: Drill): { beat: number; dur: number; midi: number }[] {
  const job = leftJob(d);
  return job && job.en === AS_WRITTEN.en ? d.notes.filter((x) => x.hand === 'L').map((x) => ({ beat: x.beat, dur: x.dur, midi: x.pitch })) : [];
}

/** The notes shown in the bars that are not the learner's: a written passage, the app's call, the motif. */
export function givenNotes(d: Drill): { beat: number; dur: number; midi: number }[] {
  const g = d.goal.stage;
  if (!g) return [];
  const heard = (d.listen?.notes ?? []).flatMap((x) => x.midi.map((m) => ({ beat: x.beat, dur: x.dur, midi: m })));
  const durAt = (beat: number, midi: number) => heard.find((h) => h.midi === midi && Math.abs(h.beat - beat) < 0.05)?.dur ?? 0.5;
  return [
    ...d.notes.filter((x) => x.hand === 'R').map((x) => ({ beat: x.beat, dur: x.dur, midi: x.pitch })),
    ...(g.calls ?? []).flatMap((c) => c.notes.map((x) => ({ beat: x.beat, dur: durAt(x.beat, x.midi), midi: x.midi }))),
    ...(g.motif ?? []).map((x) => ({ beat: x.beat, dur: x.dur, midi: x.midi })),
  ].sort((a, b) => a.beat - b.beat || a.midi - b.midi);
}

/** Bars in a row of one role from the start: [4 listen, 4 improvise, …] → the first two runs. */
const runsOf = (r: readonly BarRole[]): [BarRole, number][] => r.reduce<[BarRole, number][]>((o, x) => (o.length && o[o.length - 1][0] === x ? (o[o.length - 1][1]++, o) : [...o, [x, 1]]), []);
const barsN = (n: number): T2 => (n === 1 ? T('1 bar', 'תיבה אחת') : n === 2 ? T('2 bars', 'שתי תיבות') : T(countNoun(n, 'bars', 'en'), countNoun(n, 'תיבות', 'he')));

/** The task, one sentence: the form's own action, or "Improvise over the chords, and …" the stage's leading rule. */
export function taskSentence(d: Drill): T2 {
  const g = d.goal.stage;
  if (!g) return T(d.title.en, d.title.he);
  const roles = barRoles(d);
  const runs = runsOf(roles);
  const pr = d.goal.playRest;
  if (pr) return T(`Make up a melody for ${barsN(pr.play).en}, then rest ${barsN(pr.rest).en}.`, `המציאו מנגינה ל${pr.play === 1 ? 'תיבה אחת' : barsN(pr.play).he}, ואז נוחו ${barsN(pr.rest).he}.`);
  const main = cardsOf(d).find((c) => c !== 'inside');
  const mainAsk = main ? askOf(main, d) : null;
  if (g.calls?.length) return T(`Listen to ${barsN(runs[0][1]).en}, then answer with ${barsN(runs[1]?.[1] ?? 2).en} of your own.`, `הקשיבו ל${barsN(runs[0][1]).he}, וענו ב${barsN(runs[1]?.[1] ?? 2).he} משלכם.`);
  if (g.motif?.length) return T(`Listen to the motif, then improvise and bring it back in new ways.`, `הקשיבו למוטיב, ואז אלתרו והחזירו אותו בדרכים חדשות.`);
  if (runs[0][0] === 'written') return T(`Play the ${barsN(runs[0][1]).en} as written, then go straight on with ${barsN(runs[1]?.[1] ?? 2).en} of your own.`, `נגנו ${barsN(runs[0][1]).he} כמו שכתוב, והמשיכו מיד ב${barsN(runs[1]?.[1] ?? 2).he} משלכם.`);
  if (runs[0][0] === 'listen') return T(`The band plays ${barsN(runs[0][1]).en}, then you improvise ${barsN(runs[1]?.[1] ?? 4).en}.`, `הלהקה מנגנת ${barsN(runs[0][1]).he}, ואז אתם מאלתרים ${barsN(runs[1]?.[1] ?? 4).he}.`);
  const one = new Set(g.scales.map((s) => s.sym)).size === 1;
  if (!mainAsk && !scaleHidden(d)) return T('Improvise on the notes of the scale.', 'אלתרו על צלילי הסולם.');
  if (!mainAsk) return one ? T('Improvise on the marked keys.', 'אלתרו על הקלידים המסומנים.') : T('Improvise on the marked keys. They change with the chord.', 'אלתרו על הקלידים המסומנים. הם מתחלפים עם האקורד.');
  // (an instruction that names the chords itself needs no second "over the chords")
  if (/^over /.test(mainAsk.en)) return T(`Improvise: ${mainAsk.en}.`, `אלתרו: ${mainAsk.he}.`);
  return T(`Improvise ${one ? 'over the chord' : 'over the chords'}: ${mainAsk.en}.`, `אלתרו מעל ${one ? 'האקורד' : 'האקורדים'}: ${mainAsk.he}.`);
}

/** The take's extra rule (a trial: it never changes the result), or null. */
export function extraRule(d: Drill): T2 | null {
  const cs = d.goal.stage?.constraints ?? [];
  if (!cs.length) return null;
  const names = cs.map((c) => constraintName(c));
  return T(`Extra, not graded: ${names.map((n) => n.en).join(' · ')}`, `תוספת, לא נבדקת: ${names.map((n) => isoLatin(n.he)).join(' · ')}`);
}

/** One condition of the take. `id`: the card, or the measure it covers. */
export interface PassLine extends T2 {
  id: string;
  /** Every grader condition this line states (cards by name, stageFactors by id, 'phrase', 'playRest', 'written'). */
  covers: string[];
}
const share = (x: number): T2 => T(` (${Math.round(x * 100)}%)`, ` (${ltr(`${Math.round(x * 100)}%`)})`);

/** "To pass": every condition that can keep the take from clean, each in a few words. */
export function passLines(d: Drill): PassLine[] {
  const g = d.goal.stage;
  if (!g) return [];
  const L = STAGE_LIMITS;
  const out: PassLine[] = [];
  const add = (id: string, t: T2, covers: string[] = [id]) => out.push({ id, ...t, covers });
  const cards = cardsOf(d);
  const has = (c: StageGoal['checks'][number]) => g.checks.includes(c);
  const pr = d.goal.playRest;
  // (the right hand is named only beside a left-hand part)
  if (pr) add('playRest', leftJob(d) ? T('at least one right-hand note in every IMPROVISE bar, no right-hand notes in REST', 'לפחות צליל אחד ביד ימין בכל תיבת אלתור, בלי צלילים ביד ימין במנוחה') : T('at least one note in every IMPROVISE bar, no notes in REST', 'לפחות צליל אחד בכל תיבת אלתור, בלי צלילים במנוחה'), ['playRest', 'notes', 'thin', 'gap']);
  if (barRoles(d).includes('written')) add('written', T('the written bars as written', 'התיבות הכתובות כמו שהן'));
  if (g.calls?.length) {
    const need = Math.ceil(L.answerShare * g.calls.length);
    add('answers', T(`answer ${need} of ${g.calls.length} calls or more: ${L.answerNotes}+ notes over a whole bar, not the same notes back`, `ענו על ${need} מתוך ${g.calls.length} הקריאות לפחות: ${ltr(`${L.answerNotes}+`)} צלילים על פני תיבה, ולא אותם צלילים בחזרה`), ['answers', 'written']);
  }
  if (has('contGap')) add('cont', T('come in within one beat', 'היכנסו תוך פעמה אחת'));
  if (has('motif')) add('motif', T(`bring the motif back ${L.motifBack} times or more`, `החזירו את המוטיב ${L.motifBack} פעמים לפחות`), ['motif', 'written']);
  if (barRoles(d).includes('listen') && !g.calls?.length && !has('motif')) add('written', T('play only in your own bars', 'נגנו רק בתיבות שלכם'));
  for (const c of cards) {
    const need = cardNeed(c, d.goal.improv?.pass);
    // (once a chorus: no share to say)
    const once = c === TODAY_CARD || c === 'use-lick' || c === 'lick-new-key' || c === 'lick-varied' || c === 'lick-three';
    const s = once ? T('', '') : share(need);
    const a = askOf(c, d);
    add(c, T(`${a.en}${s.en}`, `${a.he}${s.he}`), c === 'inside' ? ['inside', 'scale'] : [c]);
  }
  if (!pr) {
    const n = g.minPerBar;
    const r = restsAllowed(g, d.meter || 4);
    const rest = r === 1 ? T(', except one rest bar', ', חוץ מתיבת מנוחה אחת') : r ? T(`, except ${r} rest bars at most`, `, חוץ ${countNoun(r, 'תיבות', 'he', 'מ')} מנוחה לכל היותר`) : T('', '');
    add('thin', T(`${n === 1 ? 'a note' : `${n} notes or more`} in every${barRoles(d).every((r) => r === 'improvise') ? '' : ' IMPROVISE'} bar${rest.en}`, `${n === 1 ? 'צליל אחד לפחות' : `${n} צלילים לפחות`} בכל ${barRoles(d).every((r) => r === 'improvise') ? 'תיבה' : 'תיבת אלתור'}${rest.he}`), ['thin', 'gap', 'notes']);
  }
  if (!cards.includes('inside')) {
    const t = orGiven(scaleHidden(d) ? T('the marked keys', 'הקלידים המסומנים') : T('notes of the scale', 'צלילי הסולם'), d);
    add('scale', T(`${t.en}${share(L.inScale).en}`, `${t.he}${share(L.inScale).he}`));
  }
  if (has('strongCt') || g.level >= 3) {
    const need = has('strongCt') ? L.strongCtStrict : L.strongCt;
    const beats = (d.meter || 4) === 4 ? T('beats 1 and 3', 'פעמות 1 ו־3') : (d.meter || 4) === 5 ? T('beats 1 and 4', 'פעמות 1 ו־4') : T('beat 1', 'פעמה 1');
    add('strong', T(`notes of the chord on ${beats.en}${share(need).en}`, `צלילי אקורד על ${beats.he}${share(need).he}`));
  }
  if (has('feel')) add('feel', g.feel === 'swing' ? T('swung eighths, long then short', 'שמיניות סווינג, ארוך ואז קצר') : T('even eighths', 'שמיניות שוות'));
  if (has('variety')) add('variety', T('new ideas in each chorus', 'רעיונות חדשים בכל סבב'));
  if (d.goal.phrase) {
    const p = d.goal.phrase.pass;
    add('phrase', p.includes('monotonous') ? T('phrases of 3 notes or more', 'משפטים של 3 צלילים ומעלה') : p.includes('organized') ? T('phrases with rests between them', 'משפטים עם הפסקות ביניהם') : T('phrases of different lengths that start in different places', 'משפטים באורכים שונים שמתחילים במקומות שונים'));
  }
  if (g.line === 'steps' && scoredTake(g, d.meter || 4)) add('shape', T('a singing line: most moves by step, a big leap answered by a step back', 'קו שר: רוב המהלכים בצעדים, וקפיצה גדולה נענית בצעד חזרה'));
  if (g.line === 'figure' && scoredTake(g, d.meter || 4)) add('shape', T('one figure, the same rhythm and shape on each chord', 'דמות אחת, אותו קצב ואותה צורה על כל אקורד'));
  if (has('endsCt')) add('ends', T('end on a note of the last chord', 'סיימו על צליל של האקורד האחרון'));
  // (a standing condition of a take that counts: with no clean take before it, it is trivially kept)
  if (stageLineKey(d) && scoredTake(g, d.meter || 4)) add('novelty', T('not a line you played before', 'לא קו שכבר ניגנתם'));
  add('time', T('in time with the click', 'בקצב של המטרונום'), ['tempo', 'steady']);
  return out;
}
/** The conditions of a take that was played: which it kept and which it did not (the grader's own results, by name). */
export function passKept(d: Drill, m: Pick<TakeMetrics, 'stage' | 'improv' | 'phraseOrg' | 'playRest' | 'wrong' | 'missing' | 'bpm' | 'errors'>): { kept: PassLine[]; missed: PassLine[] } {
  const fails = failedIds(d, m);
  const kept: PassLine[] = [];
  const missed: PassLine[] = [];
  // (with no line played there is nothing else to say than that)
  if (m.stage?.notes === 0) return { kept, missed };
  for (const x of passLines(d)) (x.covers.some((c) => fails.has(c)) ? missed : kept).push(x);
  return { kept, missed };
}
/** What kept the take from clean, by name: the stage's measures, the rule cards, the phrasing, the pattern, written notes. */
export function failedIds(d: Drill, m: Pick<TakeMetrics, 'stage' | 'improv' | 'phraseOrg' | 'playRest' | 'wrong' | 'missing' | 'bpm' | 'errors'>): Set<string> {
  const g = d.goal.stage;
  if (!g || !m.stage) return new Set();
  return new Set([
    ...stageFactors(m.stage, g, m.bpm).filter((f) => f.sev > 1).map((f) => f.id as string),
    ...(m.improv ?? []).filter((c) => !c.pass).map((c) => c.card),
    ...(d.goal.phrase && m.phraseOrg && !d.goal.phrase.pass.includes(m.phraseOrg.band) ? ['phrase'] : []),
    ...(m.playRest && m.playRest.ok / Math.max(1, m.playRest.total) < 0.85 ? ['playRest'] : []),
    // (the written notes on THE bar: verdict/bar.ts)
    ...((m.errors ? !notesClean(m.errors.share) : m.wrong || m.missing) ? ['written'] : []),
  ]);
}
/** Every stage measure passLines must name when the take can fail on it (the sweep's list). */
export type JudgedId = StageFactorId | 'phrase' | 'playRest' | 'written';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
/** The notes the take allows over a chord: its pool (a 3rds-and-7ths pool, chord notes only, or the scale). */
const poolOver = (g: StageGoal, sc: StageGoal['scales'][number]): number[] => {
  const kind = poolKindOf(g);
  return kind === '37' ? sc.cts.filter((pc) => [3, 4, 10, 11].includes(mod12(pc - sc.root))) : kind === 'ct' ? sc.cts : sc.pcs;
};
/** The key signature does not say which notes the take allows (blues, a pentatonic, a mode, an altered scale): over some chord the
 *  notes allowed are not the key's own seven. */
export function scaleHidden(d: Drill): boolean {
  const g = d.goal.stage;
  if (!g?.scales.length) return false;
  const sig = fifthsOfSig(d.keySig);
  const key = [0, 2, 4, 5, 7, 9, 11].map((x) => mod12(x + sig * 7)).sort((a, b) => a - b).join();
  const mine = g.scales.filter((s) => g.windows.some(([a, z]) => s.at < z - EPS && s.at + s.beats > a + EPS));
  return mine.some((s) => [...new Set(poolOver(g, s).map(mod12))].sort((a, b) => a - b).join() !== key);
}
/** Does the take keep its small keyboard open (owner 2026-12-24: the staff alone is the default, a keyboard at a tap)? Where the key
 *  signature does not show the notes allowed, and where the left hand has keys of its own. */
export const keysNeeded = (d: Drill): boolean => scaleHidden(d) || !!leftJob(d);

/** The small keyboard over a chord of the take. */
export interface TakeKeys {
  /** The chord on now. */
  sym: string;
  /** What the right hand's keys are: the scale allowed over the chord (scaleHidden), or, where the key signature shows it, the notes to
   *  land on (the chord's, its 3rd …). */
  what: 'scale' | 'notes';
  /** Its scale by name, from Level 5 (below it the keys alone say it). */
  scale: T2 | null;
  /** Where the right hand starts (the split); null: no left hand under it. */
  split: number | null;
  /** The left hand's keys over this chord. */
  left: number[];
  /** The right hand's keys, one octave from the split. */
  right: number[];
  /** A key's name over this chord, as the staff writes it. */
  name: (midi: number) => string;
}
export function takeKeys(d: Drill, beat: number): TakeKeys | null {
  const g = d.goal.stage;
  if (!g?.scales.length) return null;
  const at = Math.max(0, beat);
  const sc = g.scales.find((s) => at >= s.at - EPS && at < s.at + s.beats - EPS) ?? g.scales[g.scales.length - 1];
  const span = d.goal.improv?.spans.find((s) => at >= s.at - EPS && at < s.at + s.beats - EPS);
  const land = scaleHidden(d) || !span ? null : landPcs(d, span);
  const pool = land ?? poolOver(g, sc);
  const low = g.split ?? 60;
  const right: number[] = [];
  for (let m = low; m < low + 12; m++) if (pool.includes(mod12(m))) right.push(m);
  const left = [...new Set(d.notes.filter((n) => n.hand === 'L' && n.beat >= sc.at - EPS && n.beat < sc.at + sc.beats - EPS).map((n) => n.pitch))].sort((a, b) => a - b);
  const what = land || poolKindOf(g) !== 'scale' ? 'notes' : 'scale';
  const scale = g.level >= MODES_NAMED_FROM && sc.mode && what === 'scale' ? T(scaleName(sc.mode, 'en'), scaleName(sc.mode, 'he')) : null;
  return { sym: sc.sym, what, scale: scale?.en ? scale : null, split: g.split ?? null, left, right, name: (m) => noteOver(m, sc, takeKeyOf(d)) };
}

/** The left hand's job in a few words; null: no left hand in this take. */
export function leftJob(d: Drill): T2 | null {
  const g = d.goal.stage;
  const ls = d.notes.filter((n) => n.hand === 'L');
  const meter = d.meter || 4;
  const bars = Math.max(1, Math.round(d.beats / meter));
  if (ls.length) {
    const perBar = ls.length === new Set(ls.map((n) => Math.floor(n.beat / meter + EPS))).size && ls.length >= bars - EPS;
    if (perBar && new Set(ls.map((n) => mod12(n.pitch))).size === 1) {
      const name = NOTE_NAMES[mod12(ls[0].pitch)];
      return T(`one ${name} in every bar`, `${ltr(name)} אחד בכל תיבה`);
    }
    if (perBar) return T('one note in every bar', 'צליל אחד בכל תיבה');
  }
  if (g?.lh) {
    const n = lhStepName(g.lh.v, PIANO_LH);
    const r = lhStepRhythm(g.lh, PIANO_LH);
    return T(`${n.en}${r ? `, ${r.en}` : ''}`, `${isoLatin(n.he)}${r ? `, ${isoLatin(r.he)}` : ''}`);
  }
  return ls.length ? AS_WRITTEN : null;
}
const AS_WRITTEN: T2 = T('the marked notes, as written', 'הצלילים המסומנים, כמו שכתוב');
