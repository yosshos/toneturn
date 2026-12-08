// Settings › About › Image credits (docs/SPEC-DESIGN-PASS.md §8.4 step 5): the composer portraits' provenance — artist,
// year, the Wikimedia Commons file and its licence. Public domain needs no credit; this records where each image came
// from. One row in the About group that opens a sheet.

import { useState } from 'react';
import { COMPOSER_PORTRAITS } from '../content/composerPortraits';
import { ComposerPortrait } from './ComposerPortrait';
import { Row, RowIcon, Rows, Sheet } from './kit';

type Lang = 'en' | 'he';

export function ImageCreditsRow({ lang }: { lang: Lang }) {
  const he = lang === 'he';
  const [open, setOpen] = useState(false);
  const list = Object.entries(COMPOSER_PORTRAITS).sort((a, b) => a[0].localeCompare(b[0]));
  return (
    <>
      <Row icon={<RowIcon k="photo" />} name={he ? 'קרדיט לתמונות' : 'Image credits'} hint={he ? `${list.length} דיוקנאות של מלחינים, בנחלת הכלל` : `${list.length} composer portraits, public domain`} onClick={() => setOpen(true)} data-open-image-credits="1" />
      {open && (
        <Sheet title={he ? 'קרדיט לתמונות' : 'Image credits'} onClose={() => setOpen(false)} lang={lang} data-image-credits="1">
          <p className="k-note lb-credits-note">{he ? 'יצירות אמנות בנחלת הכלל, מוויקישיתוף (Wikimedia Commons).' : 'Public-domain artworks from Wikimedia Commons.'}</p>
          <Rows>
            {list.map(([k, p]) => (
              <Row
                key={k}
                icon={<ComposerPortrait k={k} size={40} />}
                name={<bdi dir="ltr">{k}</bdi>}
                hint={
                  <bdi dir="ltr" className="lb-credit">
                    {p.artist}, {p.year} ·{' '}
                    <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer">
                      {p.file.replace(/_/g, ' ')}
                    </a>{' '}
                    · {p.licence}
                  </bdi>
                }
                data-credit={k}
              />
            ))}
          </Rows>
        </Sheet>
      )}
    </>
  );
}
