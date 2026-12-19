// The symbol of every path step (moved out of Path.tsx in the final bass check so tests can read it): technique and
// vocal families, instrument topics and the games that sit in a unit.
import type { GlyphKind } from './Glyph';
import { LESSON_DRAWN, LESSON_MARK, TOPIC_DRAWN, TOPIC_MARK } from './stepMarks';

/** A ladder level's symbol (0.64, owner: every technique / vocal family its own, like the ear course's steps). */
export const FAMILY_GLYPH: Record<string, GlyphKind> = {
  // PIANO_AUDIT I1: the keys path had four symbols twice (scales / advanced, chords / voicings, prog / jazz, keys /
  // the key-notes topic) and accomp shared Highway's rhythm. Every piano family now has its own.
  scales: 'scales', arpeggios: 'arp', cadences: 'prog', fingers: 'fingers1234', control: 'hairpin', advanced: 'octave', harris: 'improv', voicings: 'voicing', jazz: 'target', accomp: 'walk', 'k-ear': 'keysear',
  // PIANO_JAZZ: the jazz-piano families.
  'k-sixdim': 'sixdim', 'k-bebop': 'bebop', 'k-reharm': 'reharm',
  // Colours of the diminished: the diminished chord's symbol (its colours grow out of it).
  'k-dimcol': 'dimcol',
  // SPEC-KEY-SESSION: a chromatic note leading into a triad (approach licks); a broken octave leaping (more in the key).
  'k-keylick': 'keylick', 'k-keyx': 'keyx',
  // THEORY_PLAY: theory you play (two stacked triads).
  'k-theory': 'tpair', 'g-theory': 'gtpair',
  // AUDIT-GAPS-2: bebop vocabulary (an enclosed target) on the keys, the neck and the bass.
  'k-vocab': 'enclose', 'g-bebop': 'genclose', 'b-bebop': 'benclose',
  // Phrases by ear: an ear and a rising line, on the keys, the neck and the bass.
  'k-phrase': 'phrase', 'g-phrase': 'gphrase', 'b-phrase': 'bphrase',
  // Barry Harris lines: a falling line, chord tones on the beat ticks (keys, neck, bass).
  'k-harrisline': 'bhline', 'g-harrisline': 'gbhline', 'b-harrisline': 'bbhline',
  // RESEARCH-TOP-TIERS: the same lines at bebop tempo (a speed streak before the falling line), piano and bass.
  'k-hlfast': 'khlfast', 'b-hlfast': 'bhlfast',
  // HARMONY-REHARM: one note many chords, mediants, organ, colour harmony on the neck, the bass reharmonizes.
  'k-ctone': 'ctone', 'k-rbr': 'rbr', 'g-ctone': 'gctone', 'k-mediant': 'mediant', 'g-color': 'gcolor', 'k-organ': 'organ', 'b-counter': 'bcounter',
  // Triad pairs, deep: two note stacks under a bracket (keys), two shapes on three strings (guitar), a climbing arpeggio (bass).
  'k-tpair': 'tpairkeys', 'g-tpair': 'tpairneck', 'b-tpair': 'tpairbass',
  // AUDIT-CONTENT-THEORY §ז.2: the first steps — sitting at the piano; matching a held note (the drone) for the voice.
  'k-first': 'person', 'v-first': 'drone',
  // GUITAR_DEEPENING: the guitarist's ear, Barry Harris on the neck, prog / fusion.
  'g-ear': 'guitarear', 'g-harris': 'sixdim', 'g-prog': 'oddmeter',
  // Voice leading (AUDIT-CONTENT-THEORY §ה.2): piano and guitar, one symbol (voices stepping chord to chord).
  'k-vl': 'voicelead', 'g-vl': 'voicelead',
  // AUDIT-GAPS-2: key changes and turnarounds (a note carried to a new key; over strings on the guitar and the bass).
  'k-keys': 'keymove', 'g-keys': 'gkeymove', 'b-keys': 'bkeymove',
  // The jazz cadence chart library (a "V→I" mark; ·6 the neck, ·4 the bass).
  'k-cadlib': 'kcadlib', 'g-cadlib': 'gcadlib', 'b-cadlib': 'bcadlib',
  // AUDIT-DEPTH-3: heads — harmonise a melody, chord-melody, comp a head (piano, guitar, bass).
  'k-harm': 'harmmel', 'g-cmel': 'chordmel', 'k-tune': 'tunecomp', 'g-tune': 'gtunecomp', 'b-tune': 'btunecomp',
  // AUDIT-DEPTH-3: improvising under rule cards (a free line out of a card) and jazz in context (the four brothers).
  'k-solo': 'solo', 'g-solo': 'gsolo', 'b-solo': 'bsolo', 'k-ctx': 'brothers', 'g-ctx': 'gbrothers', 'b-ctx': 'bbrothers',
  'g-fretting': 'fingers1234', 'g-picking': 'pick', 'g-legato': 'slur', 'g-scales': 'box', 'g-arps': 'arp', 'g-chords': 'chordbox', 'g-rhythm': 'strum', 'g-lead': 'bend', 'g-fingerstyle': 'pima', 'g-flamenco': 'fan', 'g-jazz': 'prog', 'g-reading': 'sight', 'g-impro': 'improv', 'g-bass': 'bass',
  // Bass (final check): 21 families, 21 symbols — the electric and the upright track share one path on an upright.
  'b-posread': 'position', 'b-impro': 'target',
  // BASS_NICHE_PLAN P1: the jazz track and the prog track.
  'b-swing': 'swingtime', 'b-barry': 'barrybass', 'b-jform': 'roadmap', 'b-latin': 'tumbao', 'b-odd': 'oddmeter', 'b-poly': 'polymeter', 'b-prog': 'unison',
  // BASS_NICHE_PLAN P2: the standards ladder and extended techniques.
  'b-std': 'setlist', 'b-ext': 'harmonics',
  'b-pluck': 'pluck', 'b-time': 'tempo', 'b-fret': 'fingers', 'b-chord': 'chords', 'b-scale': 'scales', 'b-length': 'mute', 'b-pocket': 'groove', 'b-read': 'bass', 'b-styles': 'record', 'b-ghost': 'ghost', 'b-walk': 'walk', 'b-legato': 'slur', 'b-pick': 'pick', 'b-slap': 'slap', 'b-ear': 'ear', 'b-up-pos': 'shift', 'b-up-arco': 'bow', 'b-up-scales': 'ladder', 'b-up-pizz': 'pizz', 'b-up-walk': 'improv', 'b-up-read': 'sight',
  'd-strokes': 'sticks', 'd-rolls': 'rudiment', 'd-diddles': 'paradiddle', 'd-time': 'pulse', 'd-rock': 'hihat', 'd-fills': 'fill', 'd-read': 'drumread',
  'd-funk': 'ghost', 'd-shuffle': 'shuffle', 'd-indep': 'limbs', 'd-mideast': 'darbuka', 'd-feet': 'kick',
  'd-ear': 'drumear', 'd-jazz': 'ride', 'd-latin': 'clave',
  // DRUMS_NICHE_PLAN P1: songs, prog / fusion, counting, the drum key, song form.
  'd-song': 'roadmap', 'd-prog': 'progmeter', 'd-count': 'counting', 'd-notation': 'drumkey', 'd-form': 'dsform',
  'v-ladder': 'sing', 'v-modes': 'scales', 'v-sight': 'sight', 'v-harmony': 'chords', 'v-ornament': 'contour', 'v-barry': 'sixdim',
  // VOICE_CURRICULUM: the 15 families + Barry Harris, one symbol each on the voice path.
  'v-breath': 'breath', 'v-pitch': 'tune', 'v-songs': 'mic', 'v-range': 'octave', 'v-time': 'pulse', 'v-ear': 'echo', 'v-dyn': 'hairpin', 'v-scale': 'scales',
  'v-vib': 'sing', 'v-agility': 'bebop', 'v-inflect': 'contour', 'v-standards': 'prog', 'v-scat': 'improv',
  // AUDIT-CONTENT-THEORY R-1/R-2/R-4: rhythm & meter on the keys, meter & cross-rhythm on the guitar.
  'k-rhythm': 'krhythm', 'g-meter': 'gmeter',
  // AUDIT-SCALES: hand independence, the scale-harmonization ladder on the keys and on the neck.
  'k-indep': 'indep', 'k-sharm': 'harmlad', 'g-harm': 'gharmlad',
  // SPEC-PRACTICE-KEYS §6: the modes on one root (a scale climbing from one repeated tonic); melodic / harmonic minor
  // modes and symmetric scales (an even, stepped ladder of whole tones).
  'k-modes': 'modesroot', 'k-mmhm': 'modesmm', 'k-switch': 'switch',
  // Solo jazz piano (Siskind): a bass note under a two-note shell; three mangos over two hands; a comping hit on the
  // "and"; phrases with rests between them.
  'k-lh': 'lhshell', 'k-tex': 'mango', 'k-comp': 'compvoc', 'k-impro': 'phrasing', 'k-istage': 'istage',
  // AUDIT-6 Stage B: the first steps on guitar, bass and drums, graded sight-reading, riffs by grade.
  'g-first': 'gfirst', 'b-first': 'bfirst', 'd-first': 'dfirst', 'k-read': 'kread', 'g-riff': 'griff',
  // STAGE C (AUDIT-6): the advanced endings — guitar above grade 8, drums past 1400, the voice's top ladder.
  'g-speed': 'gspeed', 'g-fusion': 'gfusion', 'g-cmarr': 'gcmarr', 'g-solojazz': 'gsolojazz', 'g-hlfast': 'ghlfast',
  'd-pas': 'dpas', 'd-stick': 'dstick', 'd-synco': 'dsynco', 'd-chapin': 'dchapin', 'd-linear': 'dlinear', 'd-brush': 'dbrush', 'd-oddtempo': 'doddtempo', 'd-trade': 'dtrade',
  'v-arp2': 'varp2', 'v-leaps': 'vleaps', 'v-runs': 'vruns', 'v-quick': 'vquick', 'v-part': 'vpart', 'v-style': 'vstyle', 'v-scat2': 'vscat2', 'v-top': 'vtop',
  // AUDIT-7: pop accompaniment, pedalling, the classical pieces on the keys; bass riffs and feels.
  'k-pop': 'kpop', 'k-pedal': 'kpedal', 'k-classic': 'kclassic', 'b-riff': 'briff', 'b-feel': 'bfeel',
  // AUDIT-7 (#2, #8, #9): the singer's blues and scat start, improvising in pop, pop and theatre style.
  'v-jazz1': 'vjazz1', 'v-impro': 'vimpro', 'v-pop': 'vpop', 'g-jblues': 'gjblues',
  // SPEC-JAZZ-NEIGHBOURS §2, §3: bossa / samba comping and the montuno on the keys; the batida and the guajeo on the neck.
  'k-brazil': 'kbrazil', 'k-montuno': 'kmontuno', 'g-brazil': 'gbrazil', 'g-guajeo': 'gguajeo',
  // SPEC-JAZZ-NEIGHBOURS §4–§6: gospel, soul-jazz, stride / boogie, odd meters (keys); soul-jazz and funk (guitar, 6);
  // soul / funk and New Orleans bass (4).
  'k-gospel': 'kgospel', 'k-souljazz': 'ksouljazz', 'k-nola': 'knola', 'k-odd': 'kodd', 'g-soul': 'gsoul', 'b-soul': 'bsoul', 'b-nola': 'bnola',
  // AUDIT-DEPTH-3 #11, #12, C8: on the bandstand.
  'k-gig': 'kgig', 'g-gig': 'ggig', 'b-gig': 'bgig',
};
/** Instrument topics (they all used to share one chord icon). */
export const TOPIC_GLYPH: Record<string, GlyphKind> = {
  'key-notes': 'keys', 'fret-notes': 'guitar', 'string-notes': 'guitar', 'fret-chords': 'chords', 'play-back': 'echo', 'fret-intervals': 'intervals', 'fret-scales': 'scales', 'song-play': 'contour',
  // Drums (DRUMS_AUDIT I4): kit reading on the drums path.
  'drum-read': 'drumread',
  'pan-ear': 'mixer', 'space-ear': 'echo', 'eq-ear': 'eq', 'filter-ear': 'eq', 'dyn-ear': 'tempo', 'tone-hz': 'tune', 'width-ear': 'mixer',
  'bass-notes': 'name', 'bass-shapes': 'intervals', 'bass-intervals': 'octave', 'bass-scales': 'box',
  // PIANO_AUDIT §3: the piano's own topics.
  'key-read': 'clefs', 'key-shapes': 'keychord', 'key-scales': 'keyscale',
  // PIANO_JAZZ: Barry Harris shapes and jazz chords on the keys.
  'key-sixdim': 'keydim', 'key-jazz': 'keyjazz',
  // GUITAR_DEEPENING: the song's chords, strummed (a melody line over a strummed chord).
  'song-strum': 'songstrum',
};
/** Games sitting in a unit (they all used to be one puzzle piece). */
export const GAME_STEP_GLYPH: Record<string, GlyphKind> = {
  'rush-interval': 'intervals', 'rush-chord': 'chords', 'rush-progression': 'prog', highway: 'highway', melodypuzzle: 'puzzle', nametune: 'name', flight: 'sing', 'rush-note': 'sight', 'rush-keysig': 'keysig', 'rush-fretboard': 'fretboard', peakhunter: 'eq', drills: 'scales', licks: 'lick', transcribe: 'transcribe',
  // Drum games P1 (DRUMS_NICHE_PLAN §3).
  land: 'landit', 'groove-echo': 'grooveecho', 'odd-echo': 'oddecho', 'time-lock': 'timelock', 'ghost-control': 'ghostctl', 'rudiment-rush': 'rudrush', 'groove-off': 'grooveoff',
  // PIANO_JAZZ P2: repertoire steps and the advanced games as bonus steps (their Arcade symbols).
  repertoire: 'repstep', 'rush-voicing': 'voicingspy', 'rush-scale': 'scalerush', 'rush-standard': 'standard', reharm: 'reharmspot', bhtime: 'bhtime', riffecho: 'riff', polylock: 'polylock',
  // 0.76: instrument, voice and drum games (their Arcade symbols).
  tuneup: 'tuneup', playback: 'playback', voicingsprint: 'vsprint', changerace: 'changerace', walkchanges: 'walkchanges', rootsear: 'rootsear', harmonyhold: 'harmonyhold', singinterval: 'singinterval', kitread: 'kitread', namegroove: 'namegroove',
  // AUDIT-GAMES §4.2 new games (2026-11-15).
  bordercontrol: 'bordercontrol', whichbrother: 'whichbrother', runcatcher: 'runcatcher', compcaller: 'compcaller', elevator: 'elevator',
  // AUDIT-GAMES §4.2 new games (their Arcade symbols).
  guidetone: 'guidetone', call5432: 'call5432', enclosure: 'enclosure', crossword: 'crossword', holdnote: 'holdnote',
  // AUDIT-7 hole #14: the beginner game per instrument.
  staffrunner: 'staffrunner', rootcatch: 'rootcatch', strumchange: 'strumchange', rebound: 'rebound', singback: 'singback', singline: 'singline',
  // HARMONY-REHARM still-open games.
  thirdjump: 'thirdjump', darkside: 'darkside',
  // Triad pairs, deep: the Which Pair? game.
  whichpair: 'whichpair',
  // Negative harmony: the Mirror game.
  mirror: 'mirror',
  // Symmetry unit: the Tonnetz game.
  tonnetz: 'tonnetz',
  // Owner 2026-11-19: Euclid (Euclidean rhythms on a circle).
  euclid: 'euclid',
};
/**
 * A bonus step's symbol where its game id is shared with another step kind: the Transcription Race (route 'transcribe')
 * vs the transcription coach's steps (game 'transcribe', a level).
 */
export const BONUS_STEP_GLYPH: Record<string, GlyphKind> = { transcribe: 'txrace' };

// EAR_THEORY_AUDIT: every topic and lesson of the Ear & theory and Jazz & improv paths has its own symbol — a drawn one
// or a short mark (src/ui/stepMarks.ts) — instead of the five domain icons (the sound topics no longer share eq / mixer).
for (const k of Object.keys(TOPIC_MARK)) TOPIC_GLYPH[k] = `m:${k}`;
Object.assign(TOPIC_GLYPH, TOPIC_DRAWN);
/** A hand-made lesson's symbol on the path. */
export const LESSON_GLYPH: Record<string, GlyphKind> = { ...Object.fromEntries(Object.keys(LESSON_MARK).map((k) => [k, `m:lesson:${k}`])), ...LESSON_DRAWN };
