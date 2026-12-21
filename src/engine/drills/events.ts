// Technique drills → the rest of the app (everything-connects): rated events for the Skill Map / path / stats,
// and XP for the weekly league. Pure.

import type { RatingEvent } from '../rating';
import type { Drill, TakeMetrics } from './types';
import { tempoBand } from './analyze';
import { D4_EAR_FAMILIES } from './channel';
import { innerClockHeld } from './timeline';
import { isKitFamily, specOnNeck, specStoredAs } from '../registry/owner';

/** Guitar / bass drills ('g-' families) rate the guitar technique sub-skill. */
export const isGuitarDrill = (drill: Drill): boolean => specOnNeck(drill.spec); // "on a neck": true for bass too

/** Difficulty of a take: the tempo band (T1–T7) on the rating scale 600–1600, + a little for hands together. */
export function drillDifficulty(drill: Drill, m: TakeMetrics): number {
  // Phrases by ear: the level's rating (1200 … 1900), + up to 60 for the tempo above the level's start.
  if (drill.phrase) return Math.round(1100 + drill.phrase.level * 100 + Math.max(0, Math.min(60, (m.bpm - drill.startBpm) * 1.5)));
  const band = tempoBand(m.nps);
  // (SPEC-IMPROV-FOLD §14.4: an improvisation take whose left hand counted as accompaniment is a two-hand take too.
  // SPEC-LH-COMP-AXIS §4, red team H7: a STAGE take is a two-hand take only when its comping hand counted — `twoHand`,
  // never its spec's `hands: 'RL'` (a silent left hand is a one-hand take); every other drill keeps both)
  const both = drill.goal.stage ? !!m.twoHand : drill.spec.hands === 'RL' || !!m.twoHand;
  return Math.round(Math.min(1600, 640 + band * 120 + (both ? 60 : 0)));
}

/** Graded score 0..1: notes right × evenness (when it matters). */
export function drillScore(drill: Drill, m: TakeMetrics): number {
  const cvs = [m.cvR, m.cvL].filter((x): x is number => x !== null);
  const cv = cvs.length ? Math.max(...cvs) : 0;
  const even = drill.goal.evenness ? Math.max(0, Math.min(1, 1 - Math.max(0, cv - 0.03) * 8)) : 1;
  return Math.round(Math.max(0, Math.min(1, m.accuracy * (0.6 + 0.4 * even))) * 1000) / 1000;
}

/** Bass drills (the bass course, the old g-bass starter, any drill for the bass) rate the bass technique sub-skill. */
export const isBassTechDrill = (drill: Drill): boolean => specStoredAs(drill.spec, 'bass');

/** Drum drills (the drums course, 'd-' families) rate the drum technique sub-skill. */
export const isDrumDrill = (drill: Drill): boolean => specStoredAs(drill.spec, 'drums');

type Tags = NonNullable<RatingEvent['tags']>;
/**
 * What a take rates besides the technique sub-skill (BASS_AUDIT A11): bass time / pocket drills feed timing (the click
 * on 2 & 4 or the off-beats → "when the click moves", a click on 1 or fading → "through the gaps", the kick → steady
 * beat), walking lines feed progressions, chord-tone lines feed harmony; other evenness drills a little subdividing.
 */
function secondTag(drill: Drill): Tags[number] | null {
  const f = drill.spec.family;
  // Drums (DRUMS_CURRICULUM §4): time drills feed timing by their click, grooves and fills the steady beat, reading
  // the drum-kit reading sub-skill; every drum take is also a timing take (it is all time).
  // AUDIT-GAPS-2: bebop vocabulary on every instrument — the time items feed timing by their click (2 & 4 / the "and"
  // → when the click moves, the gap → through the gaps), Harris lines the Barry sub, the rest improvising vocabulary.
  // Phrases by ear: melodic dictation, answered on the instrument.
  if (f === 'k-phrase' || f === 'g-phrase' || f === 'b-phrase') return { skill: 'dictation', sub: 'dictation/transcribe', w: 0.5 };
  // Owner 2026-12-19: licks are Improvisation › Vocabulary content (the library, my phrases, a
  // lick take rates improvising vocabulary first (as the lick trainer's own events did: 0.6), the instrument second.
  if (f === 'licks') return { skill: 'improv', sub: 'improv/vocab', w: 0.6 };
  if (f === 'k-vocab' || f === 'g-bebop' || f === 'b-bebop') {
    if (drill.click === '24' || drill.click === 'and') return { skill: 'timing', sub: 'timing/backbeat', w: 0.4 };
    if (drill.click === 'gap') return { skill: 'timing', sub: 'timing/gap', w: 0.4 };
    const k = drill.spec.kind;
    if (k === 'v-3b9' || k === 'v-trip' || k === 'v-minor') return { skill: 'chords', sub: 'chords/barry', w: 0.3 };
    return { skill: 'improv', sub: 'improv/vocab', w: 0.3 };
  }
  // AUDIT-DEPTH-3: improvising under rule cards feeds improvising (the written chorus the vocabulary); jazz in context
  // feeds the Barry sub through the brothers, improvising vocabulary otherwise.
  // Solo jazz piano (Siskind, soloPianoDrills.ts): the improvisation habits rate improvising, the comping vocabulary the
  // backbeat time, the left hand and the textures voicings (shared hands and four voices: voice leading).
  if (f === 'k-impro') return { skill: 'improv', sub: 'improv/play', w: 0.4 };
  // B5: the improvisation ladder — lines stages rate improvising, the "use it" stages the vocabulary
  if (f === 'k-istage') return { skill: 'improv', sub: drill.goal.stage?.code.startsWith('v') ? 'improv/vocab' : 'improv/play', w: 0.4 };
  if (f === 'k-comp') return { skill: 'timing', sub: 'timing/backbeat', w: 0.3 };
  if (f === 'k-lh') return { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
  if (f === 'k-tex') return /^tx-(shared|4v|inner)/.test(drill.spec.kind) ? { skill: 'theory', sub: 'theory/voice-leading', w: 0.3 } : { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
  if (f === 'k-solo' || f === 'g-solo' || f === 'b-solo') return { skill: 'improv', sub: drill.spec.kind === 'sl-chorus' ? 'improv/vocab' : 'improv/play', w: 0.4 };
  if (f === 'k-ctx' || f === 'g-ctx' || f === 'b-ctx') return drill.spec.kind.startsWith('cx-bro') ? { skill: 'chords', sub: 'chords/barry', w: 0.3 } : { skill: 'improv', sub: 'improv/vocab', w: 0.3 };
  if (f === 'd-time') return { skill: 'timing', sub: drill.click === '24' || drill.click === 'and' ? 'timing/backbeat' : drill.click === 'gap' || drill.click === 'one' ? 'timing/gap' : 'timing/subdivide', w: 0.4 };
  // Independence lines to read (DRUMS_AUDIT N1) feed kit reading; every other groove family the steady beat.
  if (f === 'd-indep' && drill.show === 'staff') return { skill: 'rhythm-reading', sub: 'rhythm-reading/drums', w: 0.3 };
  // The drummer's ear (hear it, play it back, write it): the course's ear share, through the instrument.
  if (f === 'd-ear') return { skill: 'rhythm-dictation', sub: 'rhythm-dictation/dictate', w: 0.5 };
  // Odd and compound meters (9/8, 7/8, 10/8, 6/8 bembé) feed meter.
  if ((f === 'd-mideast' || f === 'd-latin') && drill.pulse === 8) return { skill: 'meter', sub: drill.meter % 3 === 0 && drill.groups?.every((g) => g === 3) ? 'meter/compound' : 'meter/odd', w: 0.3 };
  // DRUMS_NICHE_PLAN P1: songs and song forms feed song form (and the steady beat as every groove); prog feeds odd
  // meters (eighth pulse or changing meters), polyrhythm, else the steady beat; counting feeds meter; notation and
  // reading feed kit reading.
  if (f === 'd-form') return { skill: 'form', sub: 'form/song', w: 0.3 };
  if (f === 'd-song') return { skill: 'timing', sub: 'timing/steady', w: 0.3 };
  if (f === 'd-prog') return drill.pulse === 8 || drill.meters?.some((m) => m.meter.den === 8) ? { skill: 'meter', sub: 'meter/odd', w: 0.3 } : drill.goal.drum?.poly ? { skill: 'rhythm-dictation', sub: 'rhythm-dictation/poly', w: 0.3 } : { skill: 'timing', sub: 'timing/steady', w: 0.3 };
  if (f === 'd-count') return { skill: 'meter', sub: drill.notes.length && drill.meters?.some((m) => m.meter.den === 8 && m.meter.num % 3 !== 0) ? 'meter/odd' : drill.pulse === 8 ? 'meter/compound' : 'meter/count', w: 0.4 };
  if (f === 'd-notation') return { skill: 'rhythm-reading', sub: drill.notes.some((n) => n.voice && n.voice !== 'snare') ? 'rhythm-reading/drums' : 'rhythm-reading/read', w: 0.4 };
  if (f === 'd-rock' || f === 'd-fills' || f === 'd-funk' || f === 'd-shuffle' || f === 'd-indep' || f === 'd-mideast' || f === 'd-feet' || f === 'd-jazz' || f === 'd-latin') return { skill: 'timing', sub: 'timing/steady', w: 0.3 };
  if (f === 'd-read') return { skill: 'rhythm-reading', sub: drill.notes.some((n) => n.voice && n.voice !== 'snare') ? 'rhythm-reading/drums' : 'rhythm-reading/read', w: 0.4 };
  if (isKitFamily(f)) return { skill: 'timing', sub: 'timing/subdivide', w: 0.3 };
  if (f === 'b-time') return { skill: 'timing', sub: drill.click === '24' || drill.click === 'and' ? 'timing/backbeat' : drill.click === 'one' || drill.click === 'fade' ? 'timing/gap' : 'timing/subdivide', w: 0.4 };
  if (f === 'b-pocket') return { skill: 'timing', sub: 'timing/steady', w: 0.4 };
  if (f === 'b-walk') return { skill: 'cadences', sub: 'cadences/progression', w: 0.3 };
  if (f === 'b-chord') return { skill: 'theory', sub: 'theory/harmony', w: 0.3 };
  // BASS_NICHE_PLAN P1: swing time and Latin feel the steady beat; odd meters, polymeter and odd-meter riffs meter;
  // metric modulation and displacement subdividing; Barry Harris lines the Barry sub; form the progression; solos
  // improvisation (trading 4s: call and response); the new ear levels their ear skill through the bass.
  if (f === 'b-swing') return { skill: 'timing', sub: 'timing/steady', w: 0.4 };
  if (f === 'b-latin') return drill.meter % 3 === 0 && drill.pulse === 8 ? { skill: 'meter', sub: 'meter/compound', w: 0.3 } : { skill: 'timing', sub: 'timing/steady', w: 0.3 };
  if (f === 'b-odd') return drill.spec.kind === 'displace' ? { skill: 'timing', sub: 'timing/subdivide', w: 0.4 } : { skill: 'meter', sub: 'meter/odd', w: 0.4 };
  if (f === 'b-poly') return drill.tempoMap?.length || drill.spec.kind === 'four3' ? { skill: 'timing', sub: 'timing/subdivide', w: 0.4 } : { skill: 'meter', sub: 'meter/odd', w: 0.4 };
  if (f === 'b-prog') return drill.pulse === 8 ? { skill: 'meter', sub: 'meter/odd', w: 0.3 } : { skill: 'timing', sub: 'timing/steady', w: 0.3 };
  if (f === 'b-harrisline' || f === 'b-hlfast') return { skill: 'chords', sub: 'chords/barry', w: 0.2 };
  if (f === 'b-barry') return { skill: 'chords', sub: 'chords/barry', w: 0.3 };
  if (f === 'b-jform') return { skill: 'cadences', sub: 'cadences/progression', w: 0.3 };
  if (f === 'b-impro' && (drill.spec.kind === 'trade4' || drill.spec.kind === 'answer')) return { skill: 'improv', sub: 'improv/answer', w: 0.3 };
  if (f === 'b-impro') return { skill: 'improv', sub: 'improv/play', w: 0.3 };
  if (f === 'b-ear') {
    const k = drill.spec.kind;
    if (k === 'quality2' || k === 'quality3') return { skill: 'chords', sub: 'chords/extension', w: 0.5 };
    if (k === 'motion' || k === 'secdom' || k === 'where' || k === 'dropin' || k === 'bridge' || k === 'walk-ear' || k === 'form-ear') return { skill: 'cadences', sub: 'cadences/progression', w: 0.5 };
    if (k === 'transcribe-long') return { skill: 'dictation', sub: 'dictation/bass', w: 0.5 };
    if (k === 'riff-ear') return { skill: 'rhythm-dictation', sub: 'rhythm-dictation/dictate', w: 0.5 };
    // BASS_NICHE_PLAN E5: the grouping of an odd meter, the new beat after a modulation.
    if (k === 'groups-ear') return { skill: 'meter', sub: 'meter/odd', w: 0.5 };
    if (k === 'mod-ear') return { skill: 'timing', sub: 'timing/subdivide', w: 0.5 };
  }
  // BASS_NICHE_PLAN P2: the standards ladder reads progressions; extended techniques — chords for double-stops and
  // comping, fine pitch for harmonics and the fretless, subdivision for tapping.
  if (f === 'b-std') return { skill: 'cadences', sub: 'cadences/progression', w: 0.3 };
  if (f === 'b-ext') {
    const k = drill.spec.kind;
    if (k === 'dstop' || k === 'comp' || k === 'harm-chord') return { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
    if (k === 'tap' || k === 'tap-iivi') return { skill: 'timing', sub: 'timing/subdivide', w: 0.3 };
    return { skill: 'pitch', sub: 'pitch/fine', w: 0.3 };
  }
  // The pianist's ear (PIANO_AUDIT §3): the ear share through the keys, by what the level asks to hear.
  if (f === 'k-ear') {
    const k = drill.spec.kind;
    if (k === 'intervals') return { skill: 'intervals', sub: drill.spec.option === 2 ? 'intervals/harmonic' : 'intervals/melodic', w: 0.5 };
    if (k === 'bass-line') return { skill: 'dictation', sub: 'dictation/bass', w: 0.5 };
    if (k === 'two-part' || (k.startsWith('echo-ee-') && k.endsWith('-bass'))) return { skill: 'dictation', sub: 'dictation/two-part', w: 0.5 };
    if (k === 'chords' || k.startsWith('prog-')) return { skill: 'cadences', sub: 'cadences/progression', w: 0.5 };
    if (k === 'harmonise') return { skill: 'cadences', sub: 'cadences/harmonize', w: 0.5 };
    if (k === 'transpose') return { skill: 'transpose', sub: 'transpose/pitch', w: 0.5 };
    return { skill: 'sequences', sub: 'sequences/melody', w: 0.5 };
  }
  // Piano harmony and reading families (PIANO_AUDIT I3): cadences, voicings, Barry Harris, sight-reading.
  // GUITAR_DEEPENING §3: the guitarist's ear is the guitar course's ear share, by what the level asks to hear.
  if (f === 'g-ear') {
    const k = drill.spec.kind;
    if (k === 'tonic' || k === 'key') return { skill: 'degrees', sub: 'degrees/find-tonic', w: 0.5 };
    if (k === 'rhythm') return { skill: 'rhythm-dictation', sub: 'rhythm-dictation/dictate', w: 0.5 };
    if (k === 'roots' || k.startsWith('prog-')) return { skill: 'cadences', sub: 'cadences/progression', w: 0.5 };
    if (k === 'quality') return { skill: 'chords', sub: 'chords/quality', w: 0.5 };
    return { skill: 'dictation', sub: 'dictation/melodic', w: 0.5 };
  }
  // Jazz guitar, Barry Harris on the neck, prog / fusion (§4.2–4.3).
  if (f === 'g-harrisline') return { skill: 'chords', sub: 'chords/barry', w: 0.2 };
  if (f === 'g-harris') return { skill: 'chords', sub: 'chords/barry', w: 0.3 };
  // THEORY_PLAY: lines rate improvising vocabulary, the rest voicings.
  if (f === 'g-theory') return drill.spec.kind === 'tp-lines' ? { skill: 'improv', sub: 'improv/vocab', w: 0.3 } : drill.spec.kind === 'tp-cliche' ? { skill: 'cadences', sub: 'cadences/reharm', w: 0.3 } : { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
  if (f === 'g-jazz') return drill.listen ? { skill: 'cadences', sub: 'cadences/progression', w: 0.4 } : { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
  if (f === 'g-prog') return drill.tempoMap ? { skill: 'tempo', sub: 'tempo/compare', w: 0.3 } : drill.spec.kind === 'poly' ? { skill: 'timing', sub: 'timing/poly', w: 0.3 } : drill.pulse === 8 || drill.meters ? { skill: 'meter', sub: 'meter/odd', w: 0.3 } : { skill: 'timing', sub: 'timing/subdivide', w: 0.2 };
  // AUDIT-CONTENT-THEORY R-1/R-2/R-4/R-5: rhythm & meter on the keys and the guitar's core path.
  if (f === 'k-rhythm' || f === 'g-meter') {
    const k = drill.spec.kind;
    if (drill.tempoMap) return { skill: 'tempo', sub: 'tempo/compare', w: 0.3 };
    if (/hemi/.test(k)) return { skill: 'meter', sub: 'meter/hemiola', w: 0.3 };
    if (/poly|cross/.test(k)) return { skill: 'timing', sub: 'timing/poly', w: 0.3 };
    if (drill.pulse === 8 || /odd/.test(k)) return { skill: 'meter', sub: 'meter/odd', w: 0.3 };
    return { skill: 'timing', sub: 'timing/subdivide', w: 0.3 };
  }
  if (f === 'cadences') return { skill: 'cadences', sub: 'cadences/cadence', w: 0.3 };
  if (f === 'voicings') return { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
  if (f === 'harris') return { skill: 'chords', sub: 'chords/barry', w: 0.2 };
  // PIANO_JAZZ: Barry Harris harmony, jazz-piano harmony (voicings; reharmonising rates progressions), bebop lines
  // (playing along; trading fours is call and response).
  // Barry Harris lines (harrisLineDrills.ts): lines, so mostly the instrument; a share for Barry Harris.
  if (f === 'k-harrisline' || f === 'k-hlfast') return { skill: 'chords', sub: 'chords/barry', w: 0.2 };
  if (f === 'k-sixdim') return { skill: 'chords', sub: 'chords/barry', w: 0.3 };
  // Colours of the diminished (dimColours.ts): Harris's half-step moves rate Barry Harris; the other colours extensions.
  // SPEC-KEY-SESSION approach licks: lines through the scale's chords; a share for the chords they outline.
  if (f === 'k-keylick') return { skill: 'chords', sub: 'chords/extension', w: 0.2 };
  if (f === 'k-dimcol') return drill.spec.kind === 'dc-lower' || drill.spec.kind === 'dc-raise' ? { skill: 'chords', sub: 'chords/barry', w: 0.3 } : { skill: 'chords', sub: 'chords/extension', w: 0.3 };
  // Voice leading as a performed skill (AUDIT-CONTENT-THEORY §ה.2): the theory share is voice leading.
  if (f === 'k-vl' || f === 'g-vl') return { skill: 'theory', sub: 'theory/voice-leading', w: 0.3 };
  // AUDIT-GAPS-2: key changes rate the modulation sub-skill; turnarounds and the bridge rate progressions.
  // AUDIT-DEPTH-3: heads — harmonising and chord-melody rate voice leading; comping a head rates progressions (a
  // reharm: reharmonisation).
  if (f === 'k-harm' || f === 'g-cmel') return { skill: 'theory', sub: 'theory/voice-leading', w: 0.3 };
  if (f === 'k-tune' || f === 'g-tune' || f === 'b-tune') return { skill: 'cadences', sub: 'cadences/progression', w: 0.3 };
  // AUDIT-DEPTH-3 #11, #12, C8 (gigDrills.ts): the whole tune rates song form; the ballad voicings; intros / endings progressions.
  if (f === 'k-gig' || f === 'g-gig' || f === 'b-gig') {
    const k = drill.spec.kind;
    if (k === 'gg-tune' || k === 'prog-intro' || k === 'prog-ending' || k === 'ie-ear') return { skill: 'form', sub: 'form/song', w: 0.3 };
    if (k === 'gg-b10' || k === 'gg-brh' || k === 'gg-b2h' || k === 'gg-two') return { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
    return { skill: 'cadences', sub: 'cadences/progression', w: 0.3 };
  }
  // The cadence chart library: progressions that land on a key.
  if (f === 'k-cadlib' || f === 'g-cadlib' || f === 'b-cadlib') return { skill: 'cadences', sub: 'cadences/progression', w: 0.3 };
  if (f === 'k-keys' || f === 'g-keys' || f === 'b-keys')
    return drill.spec.kind === 'km-turn' || drill.spec.kind === 'km-bridge' ? { skill: 'cadences', sub: 'cadences/progression', w: 0.3 } : { skill: 'cadences', sub: 'cadences/modulation', w: 0.3 };
  // HARMONY-REHARM (colorDrills.ts): colour reharm rates reharmonisation; organ comping rates voicings.
  if (f === 'k-ctone' || f === 'k-rbr' || f === 'g-ctone' || f === 'k-mediant' || f === 'g-color' || f === 'b-counter') return { skill: 'cadences', sub: 'cadences/reharm', w: 0.3 };
  if (f === 'k-organ') return { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
  // Triad pairs, deep (tpairDrills.ts): pair voicings and comping rate voicings; patterns and lines rate improvising vocabulary.
  if (f === 'k-tpair' || f === 'g-tpair' || f === 'b-tpair') {
    const k = drill.spec.kind;
    if (k === 'tpk-close' || k === 'tpk-spread' || k === 'tpk-block' || k === 'tpk-comp' || k === 'tpk-vlinv' || k === 'tpk-vlprog' || k === 'gtp-shapes' || k === 'gtp-comp') return { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
    return { skill: 'improv', sub: 'improv/vocab', w: 0.3 };
  }
  if (f === 'k-reharm') {
    const k = drill.spec.kind;
    if (k.startsWith('rh-') && ['rh-mi', 'rh-pedalpt', 'rh-planemel', 'rh-approach', 'rh-slip', 'rh-sus', 'rh-modern', 'rh-maj7s5'].includes(k)) return { skill: 'cadences', sub: 'cadences/reharm', w: 0.3 };
    if (k === 'rh-reharm') return { skill: 'cadences', sub: 'cadences/progression', w: 0.3 };
    if (k === 'rh-altered' || k === 'rh-minor') return { skill: 'chords', sub: 'chords/extension', w: 0.3 };
    return { skill: 'chords', sub: 'chords/voicing', w: 0.3 };
  }
  // THEORY_PLAY: lines rate improvising vocabulary, upper structures extensions, clichés and reharm progressions.
  if (f === 'k-theory') {
    const k = drill.spec.kind;
    if (k === 'tp-pent' || k === 'tp-pairline' || k === 'tp-iivi') return { skill: 'improv', sub: 'improv/vocab', w: 0.3 };
    if (k === 'tp-cliche') return { skill: 'cadences', sub: 'cadences/reharm', w: 0.3 };
    return { skill: 'chords', sub: 'chords/extension', w: 0.3 };
  }
  if (f === 'k-bebop') return { skill: 'improv', sub: drill.spec.kind === 'bb-trade' ? 'improv/answer' : 'improv/play', w: 0.3 };
  if (f === 'control' && drill.spec.kind === 'reading') return { skill: 'sight', sub: 'sight/read', w: 0.4 };
  // AUDIT-6 Stage B: graded sight-reading at the piano, and the first steps' reading levels (k-first 7–8).
  if (f === 'k-read' || (f === 'k-first' && drill.spec.kind === 'kf-read')) return { skill: 'sight', sub: 'sight/read', w: 0.4 };
  // AUDIT-7 #10, #11, #15: pop accompaniment and the bass feels / riffs rate progressions (playing a chart); the
  // classical pieces rate reading; pedalling is the instrument itself (its timing share below).
  if (f === 'k-pop' || f === 'b-feel') return { skill: 'cadences', sub: 'cadences/progression', w: 0.3 };
  // SPEC-JAZZ-NEIGHBOURS §2, §3: Brazilian and Afro-Cuban comping is syncopated time over the surdo / the clave.
  if (f === 'k-brazil' || f === 'k-montuno' || f === 'g-brazil' || f === 'g-guajeo') return { skill: 'timing', sub: 'timing/subdivide', w: 0.25 };
  // SPEC-JAZZ-NEIGHBOURS §4–§6: gospel rates progressions; soul-jazz, funk, stride, boogie and the 2-feel are time and
  // groove; the odd meters in jazz feed meter.
  if (f === 'k-gospel') return { skill: 'cadences', sub: 'cadences/progression', w: 0.3 };
  if (f === 'k-odd') return { skill: 'meter', sub: 'meter/odd', w: 0.3 };
  if (f === 'k-souljazz' || f === 'k-nola' || f === 'g-soul' || f === 'b-soul' || f === 'b-nola') return { skill: 'timing', sub: 'timing/subdivide', w: 0.25 };
  if (f === 'k-classic') return { skill: 'sight', sub: 'sight/read', w: 0.2 };
  if (f === 'b-riff' || f === 'k-pedal') return { skill: 'timing', sub: 'timing/subdivide', w: 0.2 };
  if (drill.goal.evenness) return { skill: 'timing', sub: 'timing/subdivide', w: 0.2 };
  return null;
}

/**
 * One take = one graded rated event (instrument / piano technique — guitar technique for 'g-' families, bass technique
 * for bass drills — plus a timing / harmony share, see secondTag).
 * Ids use the 'g:drill:<session>:<i>' shape so the path groups a drill session like a game session.
 */
export function drillEvents(drill: Drill, m: TakeMetrics, at: string, sessionId: string, index: number, ear?: EarTake): RatingEvent[] {
  const sub = isDrumDrill(drill) ? 'instrument/drum-tech' : isBassTechDrill(drill) ? 'instrument/bass-tech' : isGuitarDrill(drill) ? 'instrument/guitar-tech' : 'instrument/piano-tech';
  // By ear (the shared ear mode, owner 2026-11-14): a take of a written item heard first is a dictation take — it
  // rates dictation in the place of the item's second share (a lick's improvising vocabulary), the technique stays
  const two = ear ? { skill: 'dictation' as const, sub: 'dictation/transcribe', w: secondTag(drill)?.w ?? 0.5 } : secondTag(drill);
  // Owner 2026-12-09 (one time engine): a clean take through the silence of a click that isn't full credits the Time
  // area's inner clock (timing/gap) — whatever the family, unless its own second tag already is that skill.
  const inner: Tags[number] | null = two?.sub !== 'timing/gap' && innerClockHeld(drill, m) ? { skill: 'timing', sub: 'timing/gap', w: 0.2 } : null;
  const rest = [two, inner].filter((x): x is Tags[number] => !!x);
  // a sung lick (the voice course's vocabulary) rates singing a sequence, not a keyboard technique (as the lick trainer did)
  const lead = drill.sung && (drill.spec.family as string) === 'licks' ? { skill: 'singing' as const, sub: 'singing/sequence' } : { skill: 'instrument' as const, sub };
  const tags: Tags = [{ ...lead, w: Math.round((1 - rest.reduce((a, x) => a + x.w, 0)) * 10) / 10 }, ...rest];
  // a lick take keeps its own event kind (`g:lick:`, read by the clean-licks quest) — same producer, same tags
  const kind = (drill.spec.family as string) === 'licks' ? 'lick' : 'drill';
  // notes unseen is harder than reading them (+80); revealed early the take is scored x EAR_REVEAL_CREDIT and is never "correct"
  const seen = !!ear?.revealed;
  const score = Math.round(drillScore(drill, m) * (seen ? EAR_REVEAL_CREDIT : 1) * 1000) / 1000;
  return [{ id: `g:${kind}:${sessionId}:${index}`, skill: lead.skill, difficulty: drillDifficulty(drill, m) + (ear && !seen ? EAR_BLIND_BONUS : 0), correct: m.verdict === 'clean' && !seen, score, tags, at }];
}

/**
 * A take in the shared ear mode of a written item (the notes hidden, heard first): `revealed` = the notes were shown
 * before the take (Show the notes). Owner 2026-11-14 (the by-ear rule, now for every drill that can be taken by ear).
 */
export interface EarTake {
  revealed: boolean;
}
/** The credit factor of a by-ear take whose notes were revealed before it. */
export const EAR_REVEAL_CREDIT = 0.6;
/** What the notes unseen add to the take's difficulty (rating scale). */
export const EAR_BLIND_BONUS = 80;
/**
 * Does a take in the ear mode of this drill rate as a by-ear dictation take? A written item heard first (a lick, a line);
 * a heard call (the ear families, a phrase by ear, a drummer's ear) already rates what it is.
 */
export const earRated = (drill: Drill): boolean => !drill.listen && !drill.phrase && !D4_EAR_FAMILIES.has(String(drill.spec.family));

/** XP of a take (league effort): clean 4, almost 2, not yet 1; a clean take with the notes unseen +2. */
export const drillXp = (m: TakeMetrics, ear?: EarTake): number => (m.verdict === 'clean' ? 4 : m.verdict === 'almost' ? 2 : 1) + (ear && !ear.revealed && m.verdict === 'clean' ? 2 : 0);
