/* ===== ノリ（パターン）・フィル・ソロ =====
   形式はコードナビの RHY.dr と同じ [拍(0からの小数), 種類, 強さ]。結合時はそのまま伴奏側でも使える。
   su＝跳ねる単位（.5＝8分、.25＝16分）、sw＝跳ね具合（.5＝ストレート、.67＝3連シャッフル、.75＝ハード） */
const H8 = (a, b, k = 'hat', n = 4) => { const r = []; for (let x = 0; x < n; x += .5) r.push([x, k, x % 1 === 0 ? a : b]); return r; };
const H16 = (a, b, c, k = 'hat', n = 4) => { const r = []; for (let x = 0; x < n; x += .25) r.push([x, k, x % 1 === 0 ? a : x % .5 === 0 ? c : b]); return r; };
const at = (k, v, ...xs) => xs.map(x => [x, k, v]);
const DPAT = [
  {id:'8beat', g:'basic', n:'8ビート', d:'ポップスの基本。ハイハット8分、2・4拍目にスネア', bpb:4, bars:1, su:.5, sw:.5, bpm:112,
   dr:[...H8(.42,.28), ...at('kick',.92,0,2,2.5), ...at('snare',.88,1,3)]},
  {id:'rock', g:'basic', n:'ロック', d:'強めの8ビート。キックが前に出る', bpb:4, bars:1, su:.5, sw:.5, bpm:136,
   dr:[...H8(.5,.36), ...at('kick',.98,0,1.5,2), ...at('snare',.95,1,3)]},
  {id:'16beat', g:'basic', n:'16ビート', d:'ハイハット16分。J-POPの定番', bpb:4, bars:1, su:.25, sw:.5, bpm:96,
   dr:[...H16(.34,.18,.26), ...at('kick',.9,0,.75,2.5), ...at('snare',.88,1,3), ...at('gs',.5,1.75,3.25)]},
  {id:'funk', g:'basic', n:'ファンク', d:'16分のゴーストとオープンハイハット', bpb:4, bars:1, su:.25, sw:.5, bpm:100,
   dr:[...H16(.36,.18,.28).filter(e => e[0] !== 1.5), [1.5,'hatO',.4], ...at('kick',.95,0,.75,2.5), ...at('snare',.95,1,3), ...at('gs',.5,1.25,1.75,2.25,3.25,3.75)]},
  {id:'dance', g:'basic', n:'4つ打ち', d:'ダンス系。毎拍キック、裏でオープンハイハット', bpb:4, bars:1, su:.25, sw:.5, bpm:124,
   dr:[...at('kick',.95,0,1,2,3), ...at('hatO',.36,.5,1.5,2.5,3.5), ...at('hat',.16,.25,.75,1.25,1.75,2.25,2.75,3.25,3.75), ...at('clap',.6,1,3)]},
  {id:'half', g:'basic', n:'ハーフタイム', d:'スネアを3拍目だけに。どっしり遅く感じる', bpb:4, bars:1, su:.5, sw:.5, bpm:140,
   dr:[...H8(.45,.3), ...at('kick',.95,0,.75,3.5), ...at('snare',.95,2)]},
  {id:'train', g:'basic', n:'トレイン', d:'スネアの16分刻み。2・4拍目にアクセント（ゴースト練習に）', bpb:4, bars:1, su:.25, sw:.5, bpm:120,
   dr:[...at('kick',.9,0,2), ...[0,.25,.5,.75,1,1.25,1.5,1.75,2,2.25,2.5,2.75,3,3.25,3.5,3.75].map(x => x % 2 === 1 ? [x,'snare',.95] : [x,'gs',.5]), ...at('pedal',.5,1,3)]},
  {id:'shuffle', g:'bounce', n:'シャッフル', d:'8分が跳ねる。ブルース・ロックンロール', bpb:4, bars:1, su:.5, sw:.67, bpm:112,
   dr:[...H8(.45,.32), ...at('kick',.92,0,2,2.5), ...at('snare',.9,1,3)]},
  {id:'hshuf', g:'bounce', n:'ハーフタイム・シャッフル', d:'16分が跳ねて、スネアは3拍目。すき間をゴーストで埋める', bpb:4, bars:1, su:.25, sw:.67, bpm:86,
   dr:[...H8(.44,.34), ...at('kick',.92,0,1.75,3.5), ...at('snare',.95,2), ...at('gs',.5,.25,.75,1.25,1.75,2.25,2.75,3.25,3.75)]},
  {id:'hiphop', g:'bounce', n:'ヒップホップ', d:'少しだけ跳ねる16分。もたったノリ', bpb:4, bars:1, su:.25, sw:.58, bpm:88,
   dr:[...H8(.34,.24), ...at('kick',.95,0,1.25,2.5,2.75), ...at('snare',.9,1,3)]},
  {id:'tri', g:'bounce', n:'3連バラード', d:'1拍を3つに分ける（12/8のノリ）', bpb:4, bars:1, su:.5, sw:.5, bpm:64,
   dr:[...Array.from({length:12}, (_, k) => [k / 3, 'hat', k % 3 ? .2 : .32]), ...at('kick',.85,0,2,2 + 2 / 3), ...at('snare',.85,1,3)]},
  {id:'swing', g:'world', n:'ジャズ 4ビート', d:'ライドのレガート＋2・4拍目のハイハット', bpb:4, bars:1, su:.5, sw:.67, bpm:140,
   dr:[[0,'ride',.9],[1,'ride',.9],[1.5,'ride',.55],[2,'ride',.9],[3,'ride',.9],[3.5,'ride',.55], ...at('pedal',.8,1,3), [0,'kick',.22],[1,'kick',.16],[2,'kick',.2],[3,'kick',.16]]},
  {id:'jballad', g:'world', n:'ジャズ・バラード', d:'ブラシでゆったり', bpb:4, bars:1, su:.5, sw:.67, bpm:66,
   dr:[[0,'brush',.8],[1,'brush',.65],[2,'brush',.8],[3,'brush',.65], ...at('pedal',.55,1,3), [0,'kick',.2]]},
  {id:'waltz', g:'world', n:'ジャズ・ワルツ', d:'3拍子。ライドとハイハット', bpb:3, bars:1, su:.5, sw:.67, bpm:150,
   dr:[[0,'ride',.9],[1,'ride',.8],[1.5,'ride',.5],[2,'ride',.8],[1,'pedal',.6],[2,'pedal',.45],[0,'kick',.3]]},
  {id:'bossa', g:'world', n:'ボサノバ', d:'クロススティックの2小節パターン', bpb:4, bars:2, su:.5, sw:.5, bpm:132,
   dr:[...H8(.28,.18,'hat',8), ...at('kick',.5,0,2,4,6), ...at('kick',.35,1.5,3.5,5.5,7.5), ...at('rim',.7,0,1.5,3,5,6.5)]},
  {id:'samba', g:'world', n:'サンバ', d:'速い2拍子のノリ', bpb:4, bars:1, su:.25, sw:.5, bpm:104,
   dr:[...H16(.22,.14,.18), ...at('kick',.8,1,3), ...at('kick',.5,.75,2.75), ...at('rim',.55,0,.75,1.5,2.5,3.25)]},
  {id:'reggae', g:'world', n:'レゲエ', d:'3拍目だけにキックとクロススティック（ワンドロップ）', bpb:4, bars:1, su:.5, sw:.6, bpm:76,
   dr:[...H8(.3,.22), ...at('kick',.9,2), ...at('rim',.8,2)]},
];
const PGRP = {basic:'定番', bounce:'跳ねる', world:'ジャズ・ラテンほか', my:'マイ'};

// 種類ごとの表示名（グリッドの段・説明用）
const KN = {kick:'キック', snare:'スネア', gs:'ゴースト', rim:'クロス', clap:'クラップ', brush:'ブラシ', hat:'ハット', hatL:'ハット', hatO:'ハット開',
  pedal:'ペダル', ride:'ライド', bell:'ベル', crash:'クラッシュ', tomH:'タム高', tomM:'タム中', tomF:'フロア', cow:'カウベル'};

// 決まった並びの乱数（同じ曲なら同じフィルになる）
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* フィル：1拍ぶんを文字で書く。4文字＝16分、'3'で始まると3連。
   s=スネア S=強いスネア g=ゴースト h=タム高 m=タム中 f=フロア k=キック .=休み */
const FILLS = {
  1:[['ssSS'], ['S.sS'], ['sshh'], ['hhmf'], ['Ssmf'], ['3sss'], ['3hmf'], ['S.SS']],
  2:[['ssss','SSSS'], ['ssSs','hhmm'], ['S.sS','mmff'], ['sshh','mmff'], ['3sss','3hmf'], ['3SSs','3mff'], ['S..S','.S.S'], ['gsgs','hmfk']],
  4:[['s.s.','ssss','hhmm','ffff'], ['SsSs','hhhh','mmmm','ffff'], ['3sss','3shh','3mmf','3fff'], ['S..S','..S.','hhmm','ffkf'], ['ssss','hhhh','SSSS','mfmf'], ['3S.s','3S.s','3hhm','3mff']],
};
const FCH = {s:['snare',.7], S:['snare',1], g:['gs',.35], h:['tomH',.8], m:['tomM',.82], f:['tomF',.88], k:['kick',.85]};
function beatStr(str, b0, ramp) {
  const ev = [], tri = str[0] === '3', cs = tri ? str.slice(1) : str, n = cs.length;
  for (let i = 0; i < n; i++) {
    const c = cs[i], m = FCH[c]; if (!m) continue;
    const v = c === 'g' || c === 'S' ? m[1] : Math.min(1, m[1] * (.82 + .25 * ramp));
    ev.push([b0 + i / n, m[0], v]);
  }
  return ev;
}
function genFill(len, r, bouncy) {
  const pool = FILLS[len] || FILLS[2];
  const want = bouncy ? pool.filter(p => p[0][0] === '3') : pool.filter(p => p[0][0] !== '3');
  const use = (bouncy ? r() < .75 : r() < .9) && want.length ? want : pool;
  const pick = use[Math.floor(r() * use.length)], ev = [];
  pick.forEach((s, i) => ev.push(...beatStr(s, i, pick.length > 1 ? i / (pick.length - 1) : 1)));
  if (!ev.some(e => e[0] === 0 && e[1] === 'kick')) ev.push([0, 'kick', .7]);
  return ev;
}
// ドラムソロ（自動）：1拍ずつ型を選んでつなぐ
const SOLO = ['ssss','hhmm','mmff','S.S.','sshh','SssS','kSkS','3sss','3hmf','3Skk','S.sS','gSgS','ffkk','hmfk','3SSS','s.hm'];
function genSolo(bpb, r, last) {
  const ev = [];
  for (let b = 0; b < bpb; b++) {
    let s = SOLO[Math.floor(r() * SOLO.length)];
    if (last && b === bpb - 1) s = r() < .5 ? 'SSmf' : '3hmf';
    ev.push(...beatStr(s, b, .6 + r() * .4));
  }
  if (r() < .5) ev.push([0, 'crash', .7]);
  return ev;
}
// グリッドの段（上から譜面と同じ並び）。basic は「かんたん」で出す段
const ROWS = [
  {k:'crash', n:'クラッシュ'}, {k:'ride', n:'ライド'}, {k:'hatO', n:'ハット開', basic:1}, {k:'hat', n:'ハット', basic:1},
  {k:'tomH', n:'タム高'}, {k:'snare', n:'スネア', basic:1}, {k:'gs', n:'ゴースト', basic:1}, {k:'tomF', n:'フロア'},
  {k:'kick', n:'キック', basic:1}, {k:'pedal', n:'ペダル'},
];
