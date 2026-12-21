// The first ascending interval pool of the app (semitones): the 3rds, the 4th, the 5th and the octave. The Ear course's
// `intervals-all` level 1 draws from it (ABRSM G2-3, EAR_TIER pitch tier 2), and so does the pianist's ear (k-ear-3) with
// the same sizes, but as in-key degree pairs. One list, so the two never drift apart.

export const INTERVALS_FIRST_POOL: readonly number[] = [3, 4, 5, 7, 12];
