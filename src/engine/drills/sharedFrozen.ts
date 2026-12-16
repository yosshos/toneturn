// The shared-hands (Siskind) windows that exist in release 0.214 (commit 2bb258877), read once from its catalogue: the
// k-harm-8 `hm-shared` items and the k-tex-14 `tx-shared` items. Their ids are the owner's live progress, so they never
// change: same head, same phrase, same option (head index × 16 + phrase), whatever the window holds.
//
// Any window NOT in this list is held to the timing rule: a shared-hands window is timed by its chords' onsets, and a
// timing SD needs three, so a new head is offered in its first phrase with three chords or more, else not at all
// (headDrills.ts harmGoal / phraseFor). Never add to this list: it is the 0.214 census, tested in sharedFrozen.test.ts.

export const SHARED_0214: readonly { level: 'k-harm-8' | 'k-tex-14'; kind: 'hm-shared' | 'tx-shared'; head: string; phrase: number }[] = [
  { level: 'k-harm-8', kind: 'hm-shared', head: 'yankee', phrase: 0 },
  { level: 'k-harm-8', kind: 'hm-shared', head: 'jingle', phrase: 0 },
  { level: 'k-harm-8', kind: 'hm-shared', head: 'deck-halls', phrase: 0 },
  { level: 'k-harm-8', kind: 'hm-shared', head: 'korobeiniki', phrase: 0 },
  { level: 'k-harm-8', kind: 'hm-shared', head: 'swing-low', phrase: 0 },
  { level: 'k-harm-8', kind: 'hm-shared', head: 'hard-times', phrase: 0 },
  { level: 'k-harm-8', kind: 'hm-shared', head: 'what-is-this-thing-called-love', phrase: 0 },
  { level: 'k-harm-8', kind: 'hm-shared', head: 'i-got-rhythm-1930', phrase: 0 },
  { level: 'k-tex-14', kind: 'tx-shared', head: 'swing-low', phrase: 0 },
  { level: 'k-tex-14', kind: 'tx-shared', head: 'yankee', phrase: 0 },
];

/** The frozen phrase of a head's shared-hands window, or undefined (a head added after 0.214). */
export const frozenSharedPhrase = (headId: string): number | undefined => SHARED_0214.find((x) => x.kind === 'hm-shared' && x.head === headId)?.phrase;
