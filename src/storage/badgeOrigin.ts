// SPEC-BADGES §2.2: an evaluation is 'sync' when any merge landed since the previous one (mergeSynced, the drill merge,
// the settings pull, the badge-facts pull, the friends refresh), even if a local write also happened: a merge never
// makes card candidates. Merge paths call `noteBadgeMerge()`; the App's badge effect calls `takeBadgeOrigin()` once
// per evaluation. Device-local, in memory.

let seq = 0;
let seen = 0;

export function noteBadgeMerge(): void {
  seq++;
}

/** 'sync' when a merge landed since the last call, else 'local'. */
export function takeBadgeOrigin(): 'local' | 'sync' {
  const o = seq !== seen ? 'sync' : 'local';
  seen = seq;
  return o;
}
