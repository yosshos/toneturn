"""Composer portraits for the classical library (docs/SPEC-DESIGN-PASS.md §8.3–8.4).

Run from the repo root, always isolated:  python -I scripts/portraits/build.py [--check]

  --check   only ask the Commons API and print each file's licence (no download, no write)
  (none)    check, download the 640 px thumbnails into a fresh .claude/downloads/portraits/, crop the face box, write
            public/composers/<slug>.webp (96 px) and <slug>@2x.webp (192 px), WebP q78 without metadata, and generate
            src/content/composerPortraits.ts

Owner rule (2026-12-09): only public-domain or CC0 images. The script REFUSES a file unless its LicenseShortName is on
the allow-list and no CC BY / CC BY-SA / GFDL appears anywhere in its metadata. A record with "file": null is a
composer drawn with the glyph (no portrait).

`crop` in portraits.json: [x, y, size] — the square's top-left corner as fractions of the image's width (x) and height
(y), and its side as a fraction of the width. Set by hand once, from the downloaded image.

The downloaded files are untrusted data: they only ever go through Pillow, never get executed, and live in their own
folder (.claude/downloads/portraits/, never committed).
"""

import json
import re
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPEC = ROOT / 'scripts' / 'portraits' / 'portraits.json'
DL = ROOT / '.claude' / 'downloads' / 'portraits'
OUT = ROOT / 'public' / 'composers'
TS = ROOT / 'src' / 'content' / 'composerPortraits.ts'
API = 'https://commons.wikimedia.org/w/api.php'
UA = 'ToneTurnPortraitBuild/1.0 (public-domain portrait check)'

ALLOW = re.compile(r'^(Public domain|PD-old.*|PD-Art.*|PD-US-expired|CC-PD-Mark|CC0)$', re.I)
DENY = re.compile(r'\bcc[- _]?by|gfdl|attribution[- ]share', re.I)


def slug(key: str) -> str:
    import unicodedata
    s = unicodedata.normalize('NFD', key)
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower().replace(' ', '-')


def get(url: str) -> bytes:
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 5:
                raise
            time.sleep(5 * (attempt + 1))  # Commons rate limit: back off and retry
    raise RuntimeError('unreachable')


def meta(file: str) -> dict:
    q = urllib.parse.urlencode({'action': 'query', 'titles': f'File:{file}', 'prop': 'imageinfo', 'iiprop': 'extmetadata|url', 'iiurlwidth': '640', 'format': 'json'})
    data = json.loads(get(f'{API}?{q}'))
    page = next(iter(data['query']['pages'].values()))
    if 'imageinfo' not in page:
        raise SystemExit(f'missing on Commons: {file}')
    return page['imageinfo'][0]


def verdict(info: dict) -> tuple[bool, str, str]:
    em = info.get('extmetadata', {})
    short = re.sub(r'<[^>]+>', '', em.get('LicenseShortName', {}).get('value', '')).strip()
    blob = json.dumps(em, ensure_ascii=False)
    # "CC-PD-Mark" and "CC0" are fine; any CC BY / BY-SA / GFDL anywhere refuses the file
    bad = DENY.search(blob)
    ok = bool(ALLOW.match(short)) and not bad
    cats = em.get('Categories', {}).get('value', '')
    # the PD basis named by the file's categories ("PD-Art (PD-old-100-expired)", "PD-US-expired") for the record
    tags = [c for c in cats.split('|') if re.match(r'^PD[- ](Art|old|Old|US|scan|anon)', c) and 'missing' not in c]
    tag = next((c for c in tags if c.startswith(('PD-Art', 'PD-scan'))), tags[0] if tags else '')
    why = (f'{short} ({tag})' if tag else short) if ok else f'{short} (refused: {bad.group(0) if bad else "licence not on the allow-list"})'
    return ok, why, cats


def main() -> None:
    sys.stdout.reconfigure(encoding='utf-8')  # -I ignores PYTHONIOENCODING; composer names are not ASCII
    check = '--check' in sys.argv
    recs: dict = json.loads(SPEC.read_text(encoding='utf-8'))
    if not check:
        if DL.exists():
            shutil.rmtree(DL)
        DL.mkdir(parents=True)
        OUT.mkdir(parents=True, exist_ok=True)
        for old in OUT.glob('*.webp'):
            old.unlink()
    out: dict = {}
    for key, r in recs.items():
        if not r.get('file'):
            print(f'{key:12} glyph   {r.get("note", "")}')
            continue
        info = meta(r['file'])
        ok, why, cats = verdict(info)
        print(f'{key:12} {"OK " if ok else "NO "}    {why} | {r["file"]} | {cats[:120]}')
        if not ok and check:
            continue
        if not ok:
            raise SystemExit(f'REFUSED {key}: {r["file"]} — {why}. Set "file": null (glyph) or pick another file.')
        if r.get('licence') and r['licence'] != why:
            print(f'   note: portraits.json said "{r["licence"]}", Commons says "{why}"')
        r['licence'] = why
        if check:
            time.sleep(1)
            continue
        from PIL import Image  # only needed for the build

        ext = Path(urllib.parse.urlparse(info['thumburl']).path).suffix or '.img'
        raw = DL / f'{slug(key)}{ext}'
        raw.write_bytes(get(info['thumburl']))
        time.sleep(0.5)
        with Image.open(raw) as im:
            im.load()
            img = im.convert('RGB')
        w, h = img.size
        x, y, s = r.get('crop') or [0, 0, 1]
        side = round(s * w)
        left, top = round(x * w), round(y * h)
        box = (left, top, min(w, left + side), min(h, top + side))
        face = img.crop(box)
        for size, suffix in ((96, ''), (192, '@2x')):
            # no exif / icc / xmp: Pillow writes none unless given
            face.resize((size, size), Image.LANCZOS).save(OUT / f'{slug(key)}{suffix}.webp', 'WEBP', quality=78, method=6)
        out[key] = {'src': f'composers/{slug(key)}.webp', 'src2x': f'composers/{slug(key)}@2x.webp', 'artist': r['artist'], 'year': r['year'], 'licence': why, 'file': r['file'], 'sourceUrl': f'https://commons.wikimedia.org/wiki/File:{urllib.parse.quote(r["file"].replace(" ", "_"))}'}
    # record the licence each file had on Commons at check time (portraits.json is the provenance record)
    SPEC.write_text(json.dumps(recs, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    if check:
        return
    glyph = sorted(k for k, r in recs.items() if not r.get('file'))
    lines = [
        '// GENERATED by scripts/portraits/build.py from scripts/portraits/portraits.json — do not edit by hand.',
        '// Composer portraits: public-domain artworks from Wikimedia Commons (docs/SPEC-DESIGN-PASS.md §8.3–8.4). A composer',
        '// missing from the map is drawn with the Paper note glyph (GLYPH_COMPOSERS lists the ones with no portrait on purpose).',
        '',
        'export interface ComposerPortraitInfo {',
        '  /** Path under the app base (public/), 96 px. */',
        '  src: string;',
        '  /** 192 px. */',
        '  src2x: string;',
        '  artist: string;',
        '  year: string;',
        '  /** Commons LicenseShortName, checked at build time against the allow-list. */',
        '  licence: string;',
        '  /** The Commons file name. */',
        '  file: string;',
        '  sourceUrl: string;',
        '}',
        '',
        f'export const COMPOSER_PORTRAITS: Record<string, ComposerPortraitInfo> = {json.dumps(out, ensure_ascii=False, indent=2)};',
        '',
        '/** Composers drawn with the glyph on purpose (no authentic public-domain portrait, or provenance unconfirmed). */',
        f'export const GLYPH_COMPOSERS: readonly string[] = {json.dumps(glyph, ensure_ascii=False)};',
        '',
    ]
    TS.write_text('\n'.join(lines), encoding='utf-8', newline='\n')
    total = sum(p.stat().st_size for p in OUT.glob('*.webp'))
    print(f'wrote {len(out)} portraits, {total // 1024} KB, and {TS.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
