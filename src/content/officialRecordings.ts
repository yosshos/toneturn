// Official recordings to listen to (SPEC-HOLISTIC-2 §8.4 step 1, §10.1): an EMBEDDED official video per real-music
// item (realMusic.ts). The app never hosts, downloads or re-uploads a recording; it only embeds a video that the
// rights holder published on their own official channel, in YouTube's privacy-enhanced mode (youtube-nocookie.com),
// loaded only when the learner taps it. An item without an entry shows no player (the app's clean version only).
//
// TODO(owner): fill in each item's official video. Use only a video on the artist's / label's official channel (for a
// PD composition: any official upload of a recording, e.g. a label's channel); paste the 11-character video id and the
// channel's name. Nothing here was searched for or guessed: every list starts empty.

export interface OfficialRecording {
  /** The YouTube video id (11 characters, from youtube.com/watch?v=<id>). */
  videoId: string;
  /** The official channel that published it (the artist's or the label's). */
  channel: string;
  /** Always true: only official uploads go here (tests check it). */
  official: true;
}

/** Every real-music item's official recordings (empty = none yet: no player is shown). Keys = realMusic.ts ids. */
export const OFFICIAL_RECORDINGS: Record<string, OfficialRecording[]> = {
  // public-domain tunes
  'sb-swing-low': [],
  'sb-michael-row': [],
  'sb-auld': [],
  'hard-times': [],
  'music-in-the-air': [],
  indiana: [],
  'love-me-or-leave-me': [],
  'mean-to-me': [],
  'my-blue-heaven': [],
  'five-foot-two': [],
  'i-got-rhythm': [],
  // pop starter
  'let-it-be': [],
  'stand-by-me': [],
  knockin: [],
  'with-or-without-you': [],
  'no-woman-no-cry': [],
  'twist-and-shout': [],
  'la-bamba': [],
  'louie-louie': [],
  'wild-thing': [],
  'dont-stop-believin': [],
  'im-yours': [],
  zombie: [],
  'save-tonight': [],
  'viva-la-vida': [],
  'get-lucky': [],
  'hotel-california': [],
  creep: [],
  'shape-of-you': [],
  despacito: [],
  'wonderful-tonight': [],
};

/** A well-formed YouTube video id. */
export const isVideoId = (id: string): boolean => /^[A-Za-z0-9_-]{11}$/.test(id);
/** The item's first usable official recording, or null (no player then). */
export function officialRecording(id: string): OfficialRecording | null {
  return (OFFICIAL_RECORDINGS[id] ?? []).find((r) => r.official === true && isVideoId(r.videoId) && r.channel.trim().length > 0) ?? null;
}
/** The privacy-enhanced embed URL of a video (no cookies until play; no related videos from other channels). */
export const embedUrl = (videoId: string): string => {
  if (!isVideoId(videoId)) throw new Error(`not a YouTube video id: ${videoId}`);
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
};
