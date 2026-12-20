// Reference recordings (owner 2026-11-11): every standard the app practices (the standards library) links out to one or two
// leading recordings on Spotify and YouTube, so the player can go from the app straight to the original.
// Linking out only — the app never embeds or plays their audio. Research and sources: docs/research/STANDARDS_REFERENCES.md.
//
// Links are search deep-links ("title artist"): robust when a catalogue changes, and they open the Spotify / YouTube app
// on phones. Keys are concert keys of that recording; `sure` says how well the key is sourced.

import { MAJOR_KEY_NAMES } from '../engine/keyNames';
import { standardById } from '../engine/standardsLib';

export type KeySure = 'verified' | 'likely' | 'uncertain';

export interface RecKey {
  /** Tonic pitch class 0–11. */
  pc: number;
  minor?: boolean;
  /** A modal / vamp tune named by its mode instead of major / minor (e.g. dorian, sus). */
  mode?: { en: string; he: string };
}

export interface Recording {
  artist: string;
  album: string;
  year: number;
  key: RecKey;
  /** How well the key is sourced: verified (transcription database / two sources), likely (one source or the standard key), uncertain. */
  sure: KeySure;
  spotify: string;
  youtube: string;
  /** One line about this recording (e.g. the form differs a little), he + en. */
  note?: { en: string; he: string };
}

export interface StandardRef {
  /** the standards library id. */
  id: string;
  /** The tune searched for (a form links to a famous tune on it). */
  title: string;
  /** 'tune' = the standard itself; 'form' = a generic form (blues, rhythm changes…) and a famous tune built on it. */
  kind: 'tune' | 'form';
  /** The key this chart is written in (its record's `home`; the bass levels use the same). */
  appKey: RecKey;
  recordings: Recording[];
}

const enc = (s: string) => encodeURIComponent(s);
export const spotifySearch = (q: string) => `https://open.spotify.com/search/${enc(q)}`;
export const youtubeSearch = (q: string) => `https://www.youtube.com/results?search_query=${enc(q)}`;

const DORIAN = { en: 'dorian', he: 'דורי' };
const SUS = { en: 'sus', he: 'sus' };

type RecIn = Omit<Recording, 'spotify' | 'youtube'> & { q?: string };
const rec = (title: string, r: RecIn): Recording => {
  const q = r.q ?? `${title} ${r.artist}`;
  const { q: _q, ...rest } = r;
  void _q;
  return { ...rest, spotify: spotifySearch(q), youtube: youtubeSearch(q) };
};
/** The app's key for a chart is its record's home (the key the chart is written in): derived, never stored a second time. */
const appKeyOf = (id: string): RecKey => {
  const h = standardById(id)!.home;
  return { pc: h.key, ...(h.minor ? { minor: true } : {}), ...(h.mode ? { mode: h.mode } : {}) };
};
const tune = (id: string, title: string, recs: RecIn[], kind: 'tune' | 'form' = 'tune'): StandardRef => ({ id, title, kind, appKey: appKeyOf(id), recordings: recs.map((r) => rec(title, r)) });

const MAJ = (pc: number): RecKey => ({ pc });
const MIN = (pc: number): RecKey => ({ pc, minor: true });

const OLEO = { artist: 'Miles Davis Quintet', album: "Relaxin' with the Miles Davis Quintet", year: 1956, key: MAJ(10), sure: 'verified' as const };
const GIANT = { artist: 'John Coltrane', album: 'Giant Steps', year: 1959, key: MAJ(11), sure: 'verified' as const, note: { en: 'Moves through B, G and E♭ (starts in B).', he: 'עובר בין B,‏ G ו־E♭ (מתחיל ב־B).' } };

export const REFERENCES: Record<string, StandardRef> = Object.fromEntries(
  [
    // ---- blues forms: a famous tune on the form
    tune('blues-f', "Billie's Bounce", [{ artist: 'Charlie Parker', album: "Billie's Bounce (Savoy 78)", year: 1945, key: MAJ(5), sure: 'verified' }, { artist: 'Charlie Parker', album: "Now's the Time (Savoy 78)", year: 1945, key: MAJ(5), sure: 'likely', q: "Now's the Time Charlie Parker" }], 'form'),
    tune('blues-bb', 'Tenor Madness', [{ artist: 'Sonny Rollins', album: 'Tenor Madness', year: 1956, key: MAJ(10), sure: 'verified' }, { artist: 'Thelonious Monk', album: 'Thelonious Monk Trio', year: 1954, key: MAJ(10), sure: 'likely', q: 'Blue Monk Thelonious Monk' }], 'form'),
    tune('minor-blues', 'Mr. P.C.', [{ artist: 'John Coltrane', album: 'Giant Steps', year: 1959, key: MIN(0), sure: 'verified' }], 'form'),
    tune('bird-blues', 'Blues for Alice', [{ artist: 'Charlie Parker', album: 'Swedish Schnapps', year: 1951, key: MAJ(5), sure: 'verified' }], 'form'),
    tune('blues-waltz', 'All Blues', [{ artist: 'Miles Davis', album: 'Kind of Blue', year: 1959, key: MAJ(7), sure: 'verified', note: { en: 'A 6/8 blues in G with its own turnaround: the closest famous blues waltz.', he: 'בלוז ב־6/8 ב־G עם טרנאראונד משלו: בלוז הוואלס המפורסם הקרוב.' } }], 'form'),
    // ---- rhythm changes: Oleo
    tune('rhythm-full', 'Oleo', [OLEO], 'form'),
    tune('rhythm-a', 'Oleo', [OLEO], 'form'),
    tune('rhythm-bridge', 'Oleo', [OLEO], 'form'),
    // ---- US public-domain tunes with a melody (2026-12-16); the keys of these recordings are not sourced, so 'uncertain'
    tune('i-got-rhythm-1930', 'I Got Rhythm', [{ artist: 'Ella Fitzgerald', album: 'Ella Fitzgerald Sings the George and Ira Gershwin Song Book', year: 1959, key: MAJ(10), sure: 'uncertain' }]),
    tune('what-is-this-thing-called-love', 'What Is This Thing Called Love?', [{ artist: 'Clifford Brown and Max Roach', album: 'Clifford Brown and Max Roach (EmArcy)', year: 1955, key: MAJ(0), sure: 'uncertain' }]),
    // ---- swing standards
    tune('autumn', 'Autumn Leaves', [{ artist: 'Cannonball Adderley', album: "Somethin' Else", year: 1958, key: MIN(7), sure: 'verified' }]),
    tune('fly', 'Fly Me to the Moon', [{ artist: 'Frank Sinatra & Count Basie', album: 'It Might as Well Be Swing', year: 1964, key: MAJ(0), sure: 'likely', q: 'Fly Me to the Moon Frank Sinatra Count Basie' }]),
    tune('a-train', 'Take the A Train', [{ artist: 'Duke Ellington Orchestra', album: 'Take the "A" Train (Victor 78)', year: 1941, key: MAJ(0), sure: 'verified', note: { en: 'Starts in C, the last choruses move up to E♭.', he: 'מתחיל ב־C, הסבבים האחרונים עולים ל־E♭.' }, q: 'Take the A Train Duke Ellington' }]),
    tune('satin', 'Satin Doll', [{ artist: 'Duke Ellington Orchestra', album: 'Satin Doll (Capitol)', year: 1953, key: MAJ(0), sure: 'likely', q: 'Satin Doll Duke Ellington' }]),
    tune('attya', 'All the Things You Are', [{ artist: 'Modern Jazz Quartet (Milt Jackson)', album: 'M.J.Q. (Prestige)', year: 1952, key: MAJ(8), sure: 'verified', q: 'All the Things You Are Modern Jazz Quartet' }]),
    tune('tune-up', 'Tune Up', [{ artist: 'Miles Davis', album: "Cookin' with the Miles Davis Quintet", year: 1956, key: MAJ(2), sure: 'likely' }]),
    tune('never-another', 'There Will Never Be Another You', [{ artist: 'Chet Baker', album: 'Chet Baker Sings', year: 1954, key: MAJ(5), sure: 'verified' }]),
    tune('miss-jones', 'Have You Met Miss Jones?', [{ artist: 'McCoy Tyner Trio', album: 'Reaching Fourth', year: 1962, key: MAJ(5), sure: 'uncertain', q: 'Have You Met Miss Jones McCoy Tyner' }]),
    tune('stella', 'Stella by Starlight', [{ artist: 'Miles Davis', album: "'58 Sessions (1958 Miles)", year: 1958, key: MAJ(10), sure: 'likely' }]),
    // ---- ballads
    tune('misty', 'Misty', [{ artist: 'Erroll Garner', album: 'Contrasts', year: 1954, key: MAJ(3), sure: 'verified' }]),
    tune('valentine', 'My Funny Valentine', [{ artist: 'Miles Davis Quintet', album: "Cookin' with the Miles Davis Quintet", year: 1956, key: MIN(0), sure: 'verified' }]),
    // ---- bossa / latin
    tune('blue-bossa', 'Blue Bossa', [{ artist: 'Joe Henderson', album: 'Page One', year: 1963, key: MIN(0), sure: 'verified' }]),
    tune('ipanema', 'The Girl from Ipanema', [{ artist: 'Stan Getz & João Gilberto', album: 'Getz/Gilberto', year: 1964, key: MAJ(1), sure: 'verified', q: 'The Girl from Ipanema Stan Getz Joao Gilberto Astrud Gilberto' }]),
    tune('song-father', 'Song for My Father', [{ artist: 'Horace Silver Quintet', album: 'Song for My Father', year: 1964, key: MIN(5), sure: 'likely', q: 'Song for My Father Horace Silver' }]),
    tune('minor-bossa', 'Manhã de Carnaval (Black Orpheus)', [{ artist: 'Luiz Bonfá', album: 'Orfeu Negro (soundtrack)', year: 1959, key: MIN(9), sure: 'likely', q: 'Manha de Carnaval Luiz Bonfa', note: { en: 'A famous minor bossa on close changes, not the same form.', he: 'בוסה מינורית מפורסמת על הרמוניה קרובה, לא אותה צורה.' } }], 'form'),
    // ---- modal / jazz-funk
    tune('so-what', 'So What', [{ artist: 'Miles Davis', album: 'Kind of Blue', year: 1959, key: { pc: 2, minor: true, mode: DORIAN }, sure: 'verified' }, { artist: 'John Coltrane', album: 'Impressions', year: 1961, key: { pc: 2, minor: true, mode: DORIAN }, sure: 'verified', q: 'Impressions John Coltrane' }]),
    tune('cantaloupe', 'Cantaloupe Island', [{ artist: 'Herbie Hancock', album: 'Empyrean Isles', year: 1964, key: MIN(5), sure: 'verified' }]),
    tune('maiden', 'Maiden Voyage', [{ artist: 'Herbie Hancock', album: 'Maiden Voyage', year: 1965, key: { pc: 2, mode: SUS }, sure: 'verified' }]),
    tune('chameleon', 'Chameleon', [{ artist: 'Herbie Hancock', album: 'Head Hunters', year: 1973, key: { pc: 10, minor: true, mode: DORIAN }, sure: 'likely' }]),
    // ---- bebop / post-bop
    tune('solar', 'Solar', [{ artist: 'Miles Davis', album: "Walkin'", year: 1954, key: MIN(0), sure: 'verified' }]),
    tune('ladybird', 'Lady Bird', [{ artist: 'Tadd Dameron & Fats Navarro', album: 'The Fabulous Fats Navarro (Blue Note)', year: 1948, key: MAJ(0), sure: 'likely', q: 'Lady Bird Tadd Dameron Fats Navarro' }]),
    // ---- added in the 2026-12-16 gap fill (chords only)
    tune('gut-bucket-blues', 'Gut Bucket Blues', [{ artist: 'Louis Armstrong and his Hot Five', album: 'Gut Bucket Blues (Okeh 78)', year: 1925, key: MAJ(0), sure: 'verified', q: 'Gut Bucket Blues Louis Armstrong Hot Five' }]),
    tune('really-the-blues', 'Really the Blues', [{ artist: 'Mezz Mezzrow and Tommy Ladnier (Sidney Bechet)', album: 'Really the Blues (Victor 78)', year: 1938, key: MAJ(10), sure: 'verified', q: 'Really the Blues Sidney Bechet 1938' }]),
    tune('impressions', 'Impressions', [{ artist: 'John Coltrane', album: 'Impressions', year: 1961, key: { pc: 2, minor: true, mode: DORIAN }, sure: 'verified' }]),
    tune('joy-spring', 'Joy Spring', [{ artist: 'Clifford Brown-Max Roach Quintet', album: 'Clifford Brown and Max Roach (EmArcy)', year: 1954, key: MAJ(5), sure: 'verified' }]),
    tune('donna-lee', 'Donna Lee', [{ artist: 'Charlie Parker', album: 'Donna Lee (Savoy 78)', year: 1947, key: MAJ(8), sure: 'verified' }]),
    tune('groovin-high', 'Groovin\' High', [{ artist: 'Dizzy Gillespie and Charlie Parker', album: "Groovin' High (Guild 78)", year: 1945, key: MAJ(3), sure: 'likely', q: "Groovin' High Dizzy Gillespie Charlie Parker" }]),
    tune('confirmation', 'Confirmation', [{ artist: 'Michael Brecker', album: 'Three Quartets', year: 1981, key: MAJ(5), sure: 'verified' }]),
    tune('cherokee', 'Cherokee', [{ artist: 'Wynton Marsalis', album: 'Marsalis Standard Time, Vol. 1', year: 1986, key: MAJ(10), sure: 'verified' }]),
    tune('countdown', 'Countdown', [{ artist: 'John Coltrane', album: 'Giant Steps', year: 1959, key: MAJ(10), sure: 'verified' }]),
    tune('blue-seven', 'Blue Seven', [{ artist: 'Sonny Rollins', album: 'Saxophone Colossus (Prestige)', year: 1956, key: MAJ(10), sure: 'verified' }]),
    tune('con-alma', 'Con Alma', [{ artist: 'Dizzy Gillespie', album: 'Afro', year: 1954, key: MAJ(0), sure: 'likely', q: 'Con Alma Dizzy Gillespie Afro' }]),
    tune('along-came-betty', 'Along Came Betty', [{ artist: 'Art Blakey and the Jazz Messengers', album: 'Moanin\' (Blue Note)', year: 1958, key: MAJ(8), sure: 'likely', q: 'Along Came Betty Art Blakey Jazz Messengers' }]),
    tune('ko-ko', 'Ko-Ko', [{ artist: 'Charlie Parker', album: 'Ko-Ko (Savoy 78)', year: 1945, key: MAJ(10), sure: 'verified' }]),
    // ---- Coltrane
    tune('giant', 'Giant Steps', [GIANT]),
    tune('giant-slow', 'Giant Steps', [GIANT]),
  ].map((r) => [r.id, r]),
);

/**
 * Charts in the standards library that are practice forms, not tunes: there is no "original" to link to, so they carry no reference
 * (a test keeps this list and REFERENCES covering every chart).
 */
export const NO_REFERENCE: Record<string, string> = {
  'blues-basic': 'generic 12-bar blues drill',
  'ballad-ii-v': 'turnaround study',
  'two-five-keys': 'ii–V–I cycle through the keys',
  'minor-two-five-keys': 'minor ii–V–i cycle',
  'turnarounds-f': 'I–vi–ii–V study',
  'backdoor-g': 'backdoor ii–V study',
  'sec-dominants-c': 'secondary dominants study',
  'modal-a': 'two-mode practice form',
  'dorian-vamp': 'two-chord vamp',
  // BASS_NICHE_PLAN J6: practice forms written for the standards ladder (no tune's changes).
  'fast-aaba-cycle': 'up-tempo AABA practice form',
  'bebop-form': 'bebop practice form on secondary dominants',
  'coltrane-subs': 'Coltrane substitution study',
  'ballad-cliche': 'minor ballad practice form',
  'ballad-backcycle': 'ballad back-cycling study',
  'dinah': 'PD melody tune: no recording is cited yet (none verified)',
  'rose-room': 'PD melody tune: no recording is cited yet (none verified)',
  'softly-as-in-a-morning-sunrise': 'PD melody tune: no recording is cited yet (none verified)',
  'the-man-i-love': 'PD melody tune: no recording is cited yet (none verified)',
  'more-than-you-know': 'PD melody tune: no recording is cited yet (none verified)',
  'after-youve-gone': 'PD melody tune: no recording is cited yet (none verified)',
  'star-dust': 'PD melody tune: no recording is cited yet (none verified)',
  'embraceable-you': 'PD melody tune: no recording is cited yet (none verified)',
  'tea-for-two': 'PD melody tune: no recording is cited yet (none verified)',
  'blue-skies': 'PD melody tune: no recording is cited yet (none verified)',
  'but-not-for-me': 'PD melody tune: no recording is cited yet (none verified)',
  'lover-come-back-to-me': 'PD melody tune: no recording is cited yet (none verified)',
  'avalon': 'PD melody tune: no recording is cited yet (none verified)',
  'oh-lady-be-good': 'PD melody tune: no recording is cited yet (none verified)',
  'i-shall-not-be-moved': 'PD melody tune: no recording is cited yet (none verified)',
  'over-in-the-glory-land': 'PD melody tune: no recording is cited yet (none verified)',
  'when-ragtime-rosie-ragged-the-rosary': 'PD melody tune: no recording is cited yet (none verified)',
  'arkansas-blues': 'PD melody tune: no recording is cited yet (none verified)',
  'st-louis-blues': 'PD melody tune: no recording is cited yet (none verified)',
  'aunt-hagars-blues': 'PD melody tune: no recording is cited yet (none verified)',
  'under-the-bamboo-tree': 'PD melody tune: no recording is cited yet (none verified)',
  'when-the-saints': 'PD melody tune: no recording is cited yet (none verified)',
  'down-by-the-riverside': 'PD melody tune: no recording is cited yet (none verified)',
  'careless-love': 'PD melody tune: no recording is cited yet (none verified)',
};

export const referenceOf = (id: string | undefined | null): StandardRef | null => (id ? REFERENCES[id] ?? null : null);

const KEY_EN = MAJOR_KEY_NAMES;
const pcMod = (n: number) => ((n % 12) + 12) % 12;
/** A key's short name: "G minor" / "G מינור", "D dorian" / "D דורי", "E♭ major" / "E♭ מז׳ור". */
export function keyLabel(k: RecKey, lang: 'en' | 'he'): string {
  const n = KEY_EN[pcMod(k.pc)];
  if (k.mode) return `${n} ${k.mode[lang]}`;
  return `${n} ${k.minor ? (lang === 'he' ? 'מינור' : 'minor') : lang === 'he' ? 'מז׳ור' : 'major'}`;
}
/** The note name of a pitch class (for "practice in E♭"). */
export const keyName = (pc: number): string => KEY_EN[pcMod(pc)];
/** The key moved to the tonic `pc` (or up by `semis`): the one place a recording / chart key is transposed (mode and minor kept). */
export const keyAt = (k: RecKey, pc: number): RecKey => ({ ...k, pc: pcMod(pc) });
export const keyUp = (k: RecKey, semis: number): RecKey => keyAt(k, k.pc + semis);
/** Same tonic (major / minor / mode don't count: the reference is the same tune). */
export const sameKey = (a: RecKey, b: RecKey): boolean => pcMod(a.pc) === pcMod(b.pc);
