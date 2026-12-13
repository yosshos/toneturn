// The e2e switch for rubato first (rubato.ts: a new item opens in free time, a take only real notes can play): a driven
// browser (navigator.webdriver) skips the free-time and quarter-note stages unless the address asks for them with
// `?rubato`. One switch for every module that opens a new item that way (Drills, Licks): a module with a private copy of
// it would leave the others' e2e runs stuck on a free-time take no fake take can play.

/** Pure: a driven browser that did not ask for rubato (`search`: location.search). */
export const rubatoOffFor = (webdriver: boolean | undefined, search: string): boolean => !!webdriver && !new URLSearchParams(search).has('rubato');

export const RUBATO_OFF = rubatoOffFor(typeof navigator !== 'undefined' ? navigator.webdriver : undefined, typeof location !== 'undefined' ? location.search : '');
