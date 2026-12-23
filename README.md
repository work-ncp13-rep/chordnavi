# コードナビ ギター

スマホで使うギター作曲用のコードアシスト（PWA）。次のコード候補、自動伴奏、押さえ方、スケール、ジャズスタンダード集、スキャット録音（動画MP4／音声MP4／MP3で保存）。

ブラウザで開いて「ホーム画面に追加」するとアプリとして使えます。録音にはマイクの許可が必要です（HTTPSで公開したページのみ）。

## 使っている素材・ライブラリ
- ギター・ベース・ビブラフォンの音源: FluidR3_GM SoundFont（Frank Wen, CC BY 3.0）を gleitz/midi-js-soundfonts 経由で一部抜粋
- ピアノの音源: Salamander Grand Piano V3（Alexander Holm, CC BY 3.0）を短く切ってモノラル化
- ドラムの音源: FatBoy soundfont（CC BY-SA 3.0、`drum/sounds/` をドラム版と共用）
- mp4-muxer・webm-muxer（Vanilagy, MIT）
- lamejs（LGPL-3.0）

## 更新するとき
`index.html` や `sounds/` を変えたら `python3 tools/build_sw.py` を実行（オフライン用の一覧とキャッシュ名を更新）。
ドラム版のパターン（`drum/src/patterns.js`）を変えたら、`python3 drum/build.py` → `python3 tools/sync_drum.py`（ギター版の伴奏に写す）→ `python3 tools/build_sw.py` の順に実行。

