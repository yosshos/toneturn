import { expect, test } from '@playwright/test';

// Owner 2026-12-20 (Czerny Op. 599 No. 89, bars 10 and 13): the 8va line of the first system was cut off at the drawing's
// top and the next system's floated between two systems. Every library piece with an octave-shift line (10 files), drawn
// as the score draws it (the dev marks gallery, the whole piece, phone and desktop widths): each line lies inside the
// drawing and touches no staff of any system.
const IDS = ['burgmuller-100-21', 'czerny-599-29', 'czerny-599-89', 'czerny-599-91', 'czerny-599-94', 'czerny-599-96', 'czerny-849-08', 'czerny-849-14', 'czerny-849-16', 'czerny-849-21'];

for (const w of [390, 1280])
  for (const id of IDS)
    test(`octave lines fit their systems: ${id} (${w})`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto(`/#/dev/marks?part=piece&piece=${id}&lang=en&from=0&to=400`);
      await page.waitForSelector('svg [class*=ottava]', { timeout: 60_000 });
      const r = await page.evaluate(() => {
        const svg = document.querySelector('.pc-practice svg') as SVGSVGElement;
        const vb = svg.viewBox.baseVal;
        const lines = [...svg.querySelectorAll('[class*=ottava]')].map((g) => (g as SVGGraphicsElement).getBBox());
        const staves = [...svg.querySelectorAll('.vf-stave')].map((g) => (g as SVGGraphicsElement).getBBox());
        const out: string[] = [];
        lines.forEach((l, i) => {
          if (l.y < vb.y) out.push(`line ${i} starts above the drawing (${l.y.toFixed(1)} < ${vb.y})`);
          if (l.y + l.height > vb.y + vb.height) out.push(`line ${i} ends below the drawing`);
          for (const s of staves) if (l.y < s.y + s.height - 1 && l.y + l.height > s.y + 1 && l.x < s.x + s.width && l.x + l.width > s.x) out.push(`line ${i} (${l.y.toFixed(1)}..${(l.y + l.height).toFixed(1)}) lies over a staff (${s.y.toFixed(1)}..${(s.y + s.height).toFixed(1)})`);
        });
        return { n: lines.length, out };
      });
      expect(r.n).toBeGreaterThan(0);
      expect(r.out).toEqual([]);
    });
