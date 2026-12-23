#!/usr/bin/env python3
"""ドラム版のパターン（drum/src/patterns.js の DPAT）を、ギター版 index.html の DRP に写す。
使い方：python3 tools/sync_drum.py（node が必要）。パターンを変えたら実行し、そのあと tools/build_sw.py。"""
import pathlib
import re
import subprocess

R = pathlib.Path(__file__).resolve().parent.parent
src = (R / 'drum/src/patterns.js').read_text(encoding='utf-8')
js = src + """
const r3 = x => Math.round(x * 1e4) / 1e4;
process.stdout.write(JSON.stringify(DPAT.map(({id, g, n, bpb, bars, su, sw, dr}) => ({id, g, n, bpb, bars, su, sw, dr:dr.map(([b, k, v]) => [r3(b), k, r3(v)])}))));
"""
out = subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout
p = R / 'index.html'
t = p.read_text(encoding='utf-8')
t, n = re.subn(r'/\*DRP\*/.*?/\*END\*/', lambda m: '/*DRP*/' + out + '/*END*/', t, flags=re.S)
assert n == 1
p.write_text(t, encoding='utf-8')
print('DRP', out.count('"id"'), 'patterns', len(out), 'bytes')
