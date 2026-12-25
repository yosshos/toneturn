// The recorded voice a note of the app's own playing sounds on ('bass' = the upright bass of a band; the piano is every other one).
// It is the note's, whatever instrument the learner plays: a pianist's trio has a bass, and so has a drummer's. Pure.

type Voiced = { readonly inst?: string };
/** Does this note sound on the band's bass? */
export const bassVoiced = (n: Voiced): boolean => n.inst === 'bass';
/** The voice of a doubled line or a call: the bass's, else the piano's. */
export const voiceOf = (n: Voiced): 'bass' | 'piano' => (bassVoiced(n) ? 'bass' : 'piano');
/** How loud a call is played when it names no loudness: the bass's low notes need more. */
export const callVelocity = (n: Voiced): number => (bassVoiced(n) ? 0.85 : 0.5);
