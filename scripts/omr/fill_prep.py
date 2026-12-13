"""Fill pilot 2026-12-13: pages of a scanned PDF to a grayscale raster PDF for Audiveris (--clean: flatten the paper tone, binarise).
usage: prep.py <in.pdf> <out.pdf> <dpi> <page,page,...>  : 1-based pages -> grayscale autocontrast raster PDF"""
import sys, pymupdf
from PIL import Image, ImageOps
import io
src,out,dpi,pages=sys.argv[1],sys.argv[2],int(sys.argv[3]),[int(x) for x in sys.argv[4].split(',')]
d=pymupdf.open(src); o=pymupdf.open()
for p in pages:
    pm=d[p-1].get_pixmap(dpi=dpi,colorspace=pymupdf.csGRAY)
    im=Image.frombytes('L',(pm.width,pm.height),pm.samples)
    if '--clean' in sys.argv:
        im=ImageOps.autocontrast(im,cutoff=2)
        # flatten the yellowed paper: divide by blurred background
        import numpy as np
        from PIL import ImageFilter
        bg=im.filter(ImageFilter.GaussianBlur(25))
        a=np.asarray(im,dtype=float)/np.maximum(np.asarray(bg,dtype=float),1)*255
        im=Image.fromarray(np.clip(a,0,255).astype('uint8'))
        im=im.point(lambda v:0 if v<150 else 255)
    buf=io.BytesIO(); im.save(buf,'PNG')
    pg=o.new_page(width=pm.width*72/dpi,height=pm.height*72/dpi)
    pg.insert_image(pg.rect,stream=buf.getvalue())
o.save(out); print(out,len(pages))
