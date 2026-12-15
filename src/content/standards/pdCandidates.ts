// The public-domain melody candidates of SPEC-STANDARDS-LIBRARY v1.5 section 14.8/14.10 and the first US publication year found for each
// (2026-12-16). Whether a tune may carry a melody is decided by isUsPublicDomain() on the day (src/engine/copyright.ts), never stored here.
// A melody is added to a record only with a period sheet transcribed note for note AND the fake book agreeing (14.8). No melody
// has been added yet: the owner's fake book is not in the repo, so every candidate stays chords only (`melody: 'none'`).

export interface PdCandidate {
  /** The record id when the tune is (or will be) a standards record. */
  id: string;
  title: string;
  composers: string;
  /** First publication year found. */
  firstPublished: number;
  /** What the year rests on, and what is still unconfirmed. */
  basis: string;
  /** 'none' until a verified melody is linked from the record (14.8). */
  melody: 'none';
  checked: string;
}

export const PD_CANDIDATES: readonly PdCandidate[] = [
  { id: 'sweet-georgia-brown', title: 'Sweet Georgia Brown', composers: 'Bernie, Pinkard', firstPublished: 1925, basis: 'Wikipedia (Sweet Georgia Brown): published 1925-03-20 by Jerome H. Remick & Co., citing the Catalog of Copyright Entries 1925, Musical Compositions', melody: 'none', checked: '2026-12-16' },
  { id: 'oh-lady-be-good', title: 'Oh, Lady Be Good!', composers: 'Gershwin', firstPublished: 1924, basis: 'Wikipedia (Oh, Lady Be Good!) infobox: published 1924 by Harms; US date not stated there', melody: 'none', checked: '2026-12-16' },
  { id: 'on-the-sunny-side-of-the-street', title: 'On the Sunny Side of the Street', composers: 'McHugh', firstPublished: 1930, basis: 'Wikipedia (On the Sunny Side of the Street): published 1930; publisher not stated; IMSLP score listed', melody: 'none', checked: '2026-12-16' },
  { id: 'but-not-for-me', title: 'But Not for Me', composers: 'Gershwin', firstPublished: 1930, basis: 'Wikipedia (But Not for Me): published 1930 by New World Music; states it entered US public domain on 2026-01-01', melody: 'none', checked: '2026-12-16' },
  { id: 'rhythm-full', title: 'I Got Rhythm', composers: 'Gershwin', firstPublished: 1930, basis: 'Wikipedia (I Got Rhythm): published 1930 by New World Music; states it entered US public domain on 2026-01-01', melody: 'none', checked: '2026-12-16' },
  { id: 'what-is-this-thing-called-love', title: 'What Is This Thing Called Love?', composers: 'Porter', firstPublished: 1929, basis: 'Wikipedia (What Is This Thing Called Love?): published 1929 by Harms; 1929 sheet music cover shown', melody: 'none', checked: '2026-12-16' },
  { id: 'softly-as-in-a-morning-sunrise', title: 'Softly, as in a Morning Sunrise', composers: 'Romberg', firstPublished: 1928, basis: 'Wikipedia (Softly, as in a Morning Sunrise): from The New Moon (1928), 1928 sheet music cover; publisher not stated', melody: 'none', checked: '2026-12-16' },
  { id: 'star-dust', title: 'Star Dust', composers: 'Carmichael', firstPublished: 1929, basis: 'Wikipedia (Stardust): Mills Music published the piano sheet music 1929-01-19 and the vocal sheet music 1929-05-10; an unpublished manuscript was deposited 1928-01-05, which is a registration, not a publication', melody: 'none', checked: '2026-12-16' },
  { id: 'embraceable-you', title: 'Embraceable You', composers: 'Gershwin', firstPublished: 1930, basis: 'Wikipedia (Embraceable You): published 1930 by Harms; US date not stated there', melody: 'none', checked: '2026-12-16' },
  { id: 'love-for-sale', title: 'Love for Sale', composers: 'Porter', firstPublished: 1930, basis: 'Wikipedia (Love for Sale): published 1930 by Harms; states it entered US public domain on 2026-01-01 (renewed term expired)', melody: 'none', checked: '2026-12-16' },
  { id: 'body-and-soul', title: 'Body and Soul', composers: 'Green', firstPublished: 1930, basis: 'Wikipedia (Body and Soul) and jazzstandards.com: 1930, Harms; Wikipedia says it was published in England, so the US first-print year is still to be confirmed from the period sheet (a 1930 first publication either way, 95-year term)', melody: 'none', checked: '2026-12-16' },
  { id: 'st-louis-blues', title: 'St. Louis Blues', composers: 'Handy', firstPublished: 1914, basis: 'Wikipedia (St. Louis Blues): published 1914-09-11 by Pace & Handy, citing the Catalog of Copyright Entries 1914', melody: 'none', checked: '2026-12-16' },
  { id: 'indiana', title: 'Back Home Again in Indiana', composers: 'Hanley, MacDonald', firstPublished: 1917, basis: 'Wikipedia (Back Home Again in Indiana): published January 1917 by Shapiro, Bernstein & Co.', melody: 'none', checked: '2026-12-16' },
  { id: 'whispering', title: 'Whispering', composers: 'Schonberger', firstPublished: 1920, basis: 'Wikipedia (Whispering): first published 1920 by Sherman, Clay & Co., San Francisco', melody: 'none', checked: '2026-12-16' },
  { id: 'all-of-me', title: 'All of Me', composers: 'Simons, Marks', firstPublished: 1931, basis: 'spec 14.10 [V]: listed among the 1931 songs entering US public domain on 2027-01-01 (not re-opened here)', melody: 'none', checked: '2026-12-16' },
  { id: 'just-friends', title: 'Just Friends', composers: 'Klenner', firstPublished: 1931, basis: 'spec 14.10 [M]: from memory, not re-checked', melody: 'none', checked: '2026-12-16' },
  { id: 'out-of-nowhere', title: 'Out of Nowhere', composers: 'Green', firstPublished: 1931, basis: 'spec 14.10 [M]: from memory, not re-checked', melody: 'none', checked: '2026-12-16' },
];
