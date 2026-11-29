#!/usr/bin/env python3
"""ドラムの録音サンプルを drum/sounds/drums.json にまとめる。
元：FatBoy soundfont（CC BY-SA 3.0, https://fatboy.site）を midi-js-soundfonts（paulrosen 版）の FatBoy/percussion-mp3 から。
使い方：python3 drum/tools/make_sounds.py <percussion-mp3 のフォルダ>
各音を頭の無音を削って必要な長さに切り、モノラル mp3 にして base64 で1ファイルに入れる。"""
import base64, json, pathlib, subprocess, sys, tempfile
SRC = pathlib.Path(sys.argv[1])
OUT = pathlib.Path(__file__).resolve().parent.parent / 'sounds' / 'drums.json'
# 種類: (GMの音名ファイル, 長さ秒)
MAP = {'kick':('C2',.7), 'kick2':('B1',.8), 'snare':('D2',.6), 'snare2':('E2',.6), 'rim':('Db2',.25), 'clap':('Eb2',.45),
       'hat':('Gb2',.3), 'pedal':('Ab2',.35), 'hatO':('Bb2',1.3), 'tomF':('F2',1.1), 'tomF2':('G2',1.0), 'tomM':('B2',.9),
       'tomH':('D3',.8), 'crash':('Db3',2.6), 'ride':('Eb3',2.0), 'bell':('F3',1.6), 'splash':('G3',1.3), 'cow':('Ab3',.45), 'crash2':('A3',2.6)}
out = {}
with tempfile.TemporaryDirectory() as td:
    for k, (n, dur) in MAP.items():
        f = pathlib.Path(td) / f'{k}.mp3'
        fade = min(.25, dur * .3)
        af = f'silenceremove=start_periods=1:start_threshold=-55dB,atrim=0:{dur},afade=t=out:st={dur - fade}:d={fade}'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(SRC / f'{n}.mp3'), '-af', af, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '112k', str(f)], check=True)
        out[k] = base64.b64encode(f.read_bytes()).decode()
OUT.write_text(json.dumps({'src':'FatBoy soundfont (CC BY-SA 3.0) https://fatboy.site', 'smp':out}), encoding='utf-8')
print(OUT, OUT.stat().st_size, 'bytes')
