# コードナビ ドラム（drum/）

公開URL：https://work-ncp13-rep.github.io/chordnavi/drum/

ギター版と同じリポジトリの `drum/` に置いている。**ドラム版の作業では drum/ の中だけを編集する。**

## ビルド
```
python3 drum/build.py   # drum/src → drum/index.html、sw.js のキャッシュ名を更新
```
ソースは `drum/src/`（結合順：state → engine → patterns → seq → notation → ui）。`index.html` は生成物なので直接編集しない。

## 決まりごと（ギター版との結合用）
- 状態は `D`、保存キーは `drumnavi-v1`（`drumnavi-` で始める）。
- 音のエンジンはギター版と同じ名前・形：`A`（A.gD がドラムの通り道）、`drum(k,t,v)`、`drumSyn`、`DRLEN`、`DRB`、`TPB=12`、`CLK`、`swapBuses`。
  - 追加した音：`hatL`（ゆるいハット）`hatO`（オープン）`tomH/tomM/tomF` `bell` `cow` `clap`、ゴーストは `gs`（スネアを小さく）。GM番号は `GM`。
  - キット：`KITS`（std/rock/jazz/elec/lofi）。`drumSyn` が読む。
- パターンは RHY.dr と同じ `[拍, 種類, 強さ]`。`su`＝跳ねる単位（.5/.25）、`sw`＝跳ね具合（.5〜.75）。
- service worker は `drum/sw.js`（スコープ `./drum/`、キャッシュ名 `drumnavi-…`）。ギター版の `chordnavi-` キャッシュには触らない。

## 機能
ノリ17種＋マイ（16ステップで登録）／跳ね具合（8分・16分）／ハイハット開閉・ゴースト量・人間っぽさ／キット5種／
構成マップ（ふつう・キメ・ブレイク・ソロ自動・ソロ自分で、強さ3段階）／フィル自動（間隔・長さ）／
テンポ自動アップ／ドラム抜き・パート抜き／カウントイン／ドラム譜・グリッドの1小節表示。

## 注意（ギター側）
ギター版 `sw.js` はサイト全体がスコープなので、ドラム版を**初めて開いたとき**だけ、そのページをギター側のキャッシュ `./` に入れてしまう。
（オンラインでギター版を開き直せば元に戻る。オフラインでギター版を開くとドラム版が出る可能性がある。）
直すにはギター版 sw.js の navigate 処理で `drum/` 以下を素通りさせる（ギター側の変更なので、ユーザーに確認してから）。
