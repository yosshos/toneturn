"""Cut each starter-set chorale out of the Breitkopf & Härtel (Dörffel) 371-chorale scan into one image (its system
pieces stacked top to bottom), for the OMR and for the eye check of the disagreements.

The scan: archive.org item "371ChoralesBach" (371 Chorales Bach.pdf, Public Domain Mark), the same engraving as IMSLP
file #03820 ff. (Breitkopf & Härtel, ed. Alfred Dörffel, plate V.A. 10, c. 1875; compared page 1 against IMSLP's own
page preview). Page indices are the PDF's (printed page = index + 1 for the pages used here).

usage: python -I scripts/omr/chorale_crops.py <scan.pdf> <outDir> [dpi]"""
import io
import os
import sys

import pymupdf
from PIL import Image

B = [(0.045, 0.265), (0.265, 0.465), (0.465, 0.665), (0.665, 0.885)]  # the four system bands of a page
# R number -> [(pdf page, band, x0, x1)]
CROPS = {
    1: [(0, 0, 0, 1), (0, 1, 0, 1)],
    2: [(0, 2, 0, 1), (0, 3, 0, 1)],
    3: [(1, 0, 0, 1), (1, 1, 0, 1)],
    15: [(7, 1, 0.495, 1), (7, 2, 0, 1)],
    20: [(9, 1, 0.48, 1), (9, 2, 0, 1)],
    21: [(9, 3, 0, 1), (10, 0, 0, 0.53)],
    28: [(12, 3, 0, 1)],
    32: [(14, 1, 0, 1), (14, 2, 0, 0.535)],
    74: [(32, 1, 0, 1), (32, 2, 0, 0.61)],
    96: [(41, 2, 0.585, 1), (41, 3, 0, 1), (42, 0, 0, 0.50)],
    179: [(80, 2, 0, 1), (80, 3, 0, 1), (81, 0, 0, 0.555)],
    216: [(103, 0, 0, 1), (103, 1, 0, 1), (103, 2, 0, 1)],
}


def crop(doc, page, band, x0, x1, dpi):
    p = doc[page]
    r = p.rect
    y0, y1 = B[band]
    clip = pymupdf.Rect(r.x0 + r.width * x0, r.y0 + r.height * y0, r.x0 + r.width * x1, r.y0 + r.height * y1)
    return Image.open(io.BytesIO(p.get_pixmap(dpi=dpi, clip=clip).tobytes('png'))).convert('L')


if __name__ == '__main__':
    pdf, out = sys.argv[1], sys.argv[2]
    dpi = int(sys.argv[3]) if len(sys.argv) > 3 else 300
    os.makedirs(out, exist_ok=True)
    doc = pymupdf.open(pdf)
    for r, segs in CROPS.items():
        ims = [crop(doc, *s, dpi) for s in segs]
        w = max(i.size[0] for i in ims)
        h = sum(i.size[1] for i in ims)
        sheet = Image.new('L', (w, h), 255)
        y = 0
        for i in ims:
            sheet.paste(i, (0, y))
            y += i.size[1]
        sheet.save(os.path.join(out, f'R{r:03d}.png'))
        print(r, sheet.size)
