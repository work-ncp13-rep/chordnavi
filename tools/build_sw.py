#!/usr/bin/env python3
"""ギター版 sw.js の更新：オフライン用に覚えるファイルの一覧と、キャッシュ名（中身から作る番号）を書きかえる。
index.html・sounds/・vendor/ などを変えたあとに実行する：python3 tools/build_sw.py"""
import hashlib, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
files = ['index.html', 'manifest.webmanifest', 'drum/sounds/drums.json']
for d in ('help', 'icons', 'sounds', 'vendor'):
    files += sorted(f'{d}/{p.name}' for p in (R / d).iterdir() if p.is_file() and not p.name.endswith('.txt'))
files.sort()
h = hashlib.sha1()
for f in files: h.update(f.encode()); h.update((R / f).read_bytes())
t = (R / 'sw.js').read_text(encoding='utf-8')
t = re.sub(r"const V = 'chordnavi-[^']*';", f"const V = 'chordnavi-{h.hexdigest()[:10]}';", t)
t = re.sub(r'const CORE = \[.*?\];', lambda m: 'const CORE = ' + json.dumps(['./'] + files, ensure_ascii=False) + ';', t)
(R / 'sw.js').write_text(t, encoding='utf-8')
print('sw.js', h.hexdigest()[:10], len(files), 'files')
