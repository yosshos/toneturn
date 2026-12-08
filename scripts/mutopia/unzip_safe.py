import sys, zipfile, os, pathlib
root = pathlib.Path(sys.argv[1])
for z in root.rglob('*.zip'):
    out = z.parent / (z.stem + '_x')
    out.mkdir(exist_ok=True)
    with zipfile.ZipFile(z) as zf:
        for info in zf.infolist():
            name = info.filename
            if info.is_dir(): continue
            base = os.path.basename(name)
            if not base or not base.lower().endswith(('.ly', '.mid', '.midi', '.ily', '.lyi')):
                print('SKIP', z.name, name); continue
            if info.file_size > 5_000_000: print('BIG', name); continue
            # flatten: keep only the basename (no path traversal)
            dest = out / base
            dest.write_bytes(zf.read(info))
            print(z.name, '->', base, info.file_size)
