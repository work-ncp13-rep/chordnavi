#!/usr/bin/env python3
"""ドラム版のビルド：drum/src を1つの drum/index.html にまとめ、sw.js のキャッシュ名を更新する。
使い方：python3 drum/build.py（どこから実行してもよい）"""
import hashlib, pathlib, re

D = pathlib.Path(__file__).resolve().parent
SRC = D / 'src'
# 結合の順番（function 宣言はどこからでも呼べる。const は宣言より前に使わないこと）
ORDER = ['state.js', 'engine.js', 'patterns.js', 'seq.js', 'notation.js', 'ui.js']

import sys
# --test <出力先>：改善コメント機能（feedback.js）を入れたテスト版を別の場所に作る（公開用の drum/ には出さない）
TEST = sys.argv[sys.argv.index('--test') + 1] if '--test' in sys.argv else None
js = '\n'.join((SRC / f).read_text(encoding='utf-8') for f in ORDER + (['feedback.js'] if TEST else []))
html = (SRC / 'template.html').read_text(encoding='utf-8').replace('/*APP*/', js)
if TEST:
    html = html.replace('<title>コードナビ ドラム</title>', '<title>コードナビ ドラム（テスト版）</title>')
    pathlib.Path(TEST).write_text(html, encoding='utf-8'); print('built test', TEST); sys.exit()
(D / 'index.html').write_text(html, encoding='utf-8')

# オフライン用：中身が変わったらキャッシュ名も変わる
files = ['index.html', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'sounds/drums.json']
h = hashlib.sha1()
for f in files:
    p = D / f
    if p.exists():
        h.update(p.read_bytes())
sw = (D / 'sw.js').read_text(encoding='utf-8')
sw = re.sub(r"const V = 'drumnavi-[^']*';", f"const V = 'drumnavi-{h.hexdigest()[:10]}';", sw)
(D / 'sw.js').write_text(sw, encoding='utf-8')
print('built', D / 'index.html', len(html), 'bytes')
