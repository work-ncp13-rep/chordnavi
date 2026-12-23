/* ===== 画面・操作 ===== */
const ED = {live:true, col:-1};
const ICON = {play:'<svg viewBox="0 0 24 24"><path d="M7 4.5l12.5 7.5L7 19.5z" fill="currentColor"/></svg>', stop:'<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>'};
const VER = 'drum 0.4（2026-11-29）';
const pc = v => Math.round(v * 100);
const swName = r => r < .53 ? 'ストレート' : r < .62 ? '少し跳ねる' : r < .71 ? 'シャッフル' : 'ハード';
const hatName = h => h < .15 ? 'ぜんぶ閉じる' : h < .5 ? 'ふつう' : h < .65 ? 'ゆるめ' : h < .85 ? '終わりで開く' : '裏で開く';
const ghostName = g => g <= .02 ? 'なし' : g < .35 ? '少なめ' : g <= .6 ? 'ふつう' : '多め';
const revName = r => r < .02 ? 'なし' : r < .18 ? '少し' : r < .4 ? 'ふつう' : r < .7 ? '多め' : 'たっぷり';
const PVROWS = [['kick', 'キック'], ['snare', 'スネア'], ['hat', 'ハイハット'], ['tom', 'タム'], ['cym', 'シンバル']];
const humName = h => h < .02 ? 'ジャスト' : h < .4 ? '少し揺れる' : 'たっぷり揺れる';

/* 部品 */
const tg = (id, on, label, sub) => `<div class="tg"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><button class="sw" data-tg="${id}" aria-pressed="${!!on}" aria-label="${esc(label)}"></button></div>`;
const chips = (name, items, cur, multi) => `<div class="chips" data-ch="${name}">${items.map(([v, l, s]) => `<button data-v="${esc(v)}" aria-pressed="${multi ? !!cur[v] : String(v) === String(cur)}">${l}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`;
const slider = (id, label, min, max, step, val, out) => `<div class="sl-row"><label for="r_${id}">${label}</label><input type="range" id="r_${id}" data-sl="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output id="o_${id}">${out}</output></div>`;
const stepper = (id, val) => `<div class="step"><button data-st="${id}" data-d="-1" aria-label="減らす">−</button><b id="s_${id}">${val}</b><button data-st="${id}" data-d="1" aria-label="増やす">＋</button></div>`;
const hint = s => `<p class="hint">${s}</p>`;

/* ---------- 各タブ ---------- */
function paneNori() {
  const p = patById(D.pat), groups = Object.keys(PGRP);
  let h = '<div class="sec"><h3>ノリをえらぶ</h3>';
  for (const g of groups) {
    const ps = allPats().filter(x => (x.g || 'my') === g); if (!ps.length) continue;
    h += hint(PGRP[g]) + chips('pat', ps.map(x => [x.id, (g === 'my' ? '★' : '') + esc(x.n)]), D.pat);
  }
  h += hint(`<b>${esc(p.n)}</b>：${esc(p.d || '')}`) + '</div>';
  h += `<div class="sec"><h3>跳ね具合</h3>${slider('sw', '跳ね', 50, 75, 1, pc(D.sw), `${pc(D.sw)}% ${swName(D.sw)}`)}
    ${chips('su', [[.5, '8分で跳ねる'], [.25, '16分で跳ねる']], D.su)}
    ${hint('50%＝ストレート、67%＝3連のシャッフル、75%＝ハード。<br>シャッフル＝8分・67%。ハーフタイム・シャッフル＝16分・67%（「跳ねる」の中にあります）。')}</div>`;
  return h;
}
function paneSound() {
  const K = kit();
  return `<div class="sec"><h3>キット（音色）</h3>${chips('kit', Object.entries(KITS).map(([k, x]) => [k, x.n]), D.kit)}${hint(esc(K.d))}</div>
  <div class="sec"><h3>たたき方</h3>
    ${slider('hat', 'ハイハット', 0, 100, 1, pc(D.hat), hatName(D.hat))}
    ${hint('左＝しっかり閉じる、右＝開く。真ん中より右で「ゆるめ」、さらに右で小節の終わりや裏拍が開きます。')}
    ${slider('ghost', 'ゴースト', 0, 100, 1, pc(D.ghost), ghostName(D.ghost))}
    ${hint('ゴースト＝小さく入れるスネア。左でなし、右に行くほど大きく・数も増えます。')}
    ${slider('hum', '人間っぽさ', 0, 100, 1, pc(D.hum), humName(D.hum))}
    ${hint('0＝タイミングぴったり（練習向け）。右に行くほど、人がたたくような小さなずれが入ります。')}
  </div>
  <div class="sec"><h3>響き（リバーブ）</h3>${slider('rev', '響き', 0, 100, 1, pc(D.rev), revName(D.rev))}${hint('左に行くほど、乾いたスタジオの音。右に行くほど、広い部屋で鳴らした感じ。')}</div>
  <div class="sec"><h3>パートごとの音量</h3>${PVROWS.map(([k, n]) => slider('pv_' + k, n, 0, 150, 1, pc(D.pv[k]), pc(D.pv[k]))).join('')}
    ${hint('100が標準。150まで上げられます。')}<div class="btns"><button class="btn" data-act="pvReset">パートの音量を元に戻す</button></div></div>
  <div class="sec"><h3>全体の音量</h3>${slider('vol', 'ドラム', 0, 100, 1, pc(D.vol), pc(D.vol))}${slider('cvol', 'クリック', 0, 100, 1, pc(D.cvol), pc(D.cvol))}</div>`;
}
function paneSong() {
  let h = `<div class="sec">${tg('songOn', D.song.on, '構成どおりに演奏する', 'オフのときは同じノリをくり返します')}`;
  if (D.song.on) {
    h += `<div class="secl" style="margin-top:8px">${D.song.secs.map((s, i) => `<button data-act="sec" data-i="${i}"><b>${esc(s.n)}</b><em>${s.bars}小節</em><small>${SEC_KIND[s.k]}・${EN[s.en].n}${s.pat ? '・' + esc(patById(s.pat).n) : ''}</small></button>`).join('')}</div>
    <div class="btns"><button class="btn" data-act="secAdd">＋ セクション</button></div>
    ${hint('ひな形から作る')}${chips('tpl', Object.entries(SONG_TPL).map(([k, x]) => [k, x.n]), '')}
    ${hint('上のマップをタップしても編集できます。キメ＝全員で合わせる音、ブレイク＝音を止める、ソロ（自分で）＝クリックだけ鳴ります。')}`;
  } else {
    h += hint('1周の長さ') + chips('loopBars', [[1, '1小節'], [2, '2小節'], [4, '4小節'], [8, '8小節']], D.loopBars);
  }
  h += `</div><div class="sec"><h3>フィル</h3>${tg('fillOn', D.fill.on, 'フィルを自動で入れる', '次の小節の頭にクラッシュも入ります')}`;
  if (D.fill.on) h += hint('入れる間かく') + chips('every', [[4, '4小節ごと'], [8, '8小節ごと'], ['sec', D.song.on ? '区切りだけ' : '1周の終わり']], D.fill.every)
    + hint('長さ') + chips('flen', [[1, '1拍'], [2, '2拍'], [4, '1小節']], D.fill.len);
  return h + '</div>';
}
function paneP() {
  const T = D.tr, unit = D.song.on ? '曲ぜんぶ' : `${D.loopBars}小節`;
  return `<div class="sec"><h3>テンポを自動で上げる</h3>${tg('trOn', T.on, 'ゆっくりから目標テンポまで', `再生するたびに「はじめ」から。1周＝${unit}`)}
    <div class="row2"><span>はじめ</span>${stepper('from', T.from)}</div>
    <div class="row2"><span>目標</span>${stepper('to', T.to)}</div>
    <div class="row2"><span>上げる幅</span>${stepper('step', T.step)}</div>
    <div class="row2"><span>何周ごと</span>${stepper('every', T.every)}</div>
    <p class="hint" id="trSt">${trStatus()}</p></div>
  <div class="sec"><h3>ドラム抜き・パート抜き</h3>${tg('nodrum', D.nodrum, 'ドラム抜き', '譜面と構成はそのまま進むので、見ながら自分でたたけます')}
    ${tg('nodClick', D.nodClick, 'ドラム抜きの間はクリックを鳴らす')}
    ${hint('パート抜き（えらんだパートだけ消す）')}${chips('mute', [['kick', 'キック'], ['snare', 'スネア'], ['hat', 'ハイハット'], ['cym', 'シンバル'], ['tom', 'タム']], D.mute, true)}</div>
  <div class="sec"><h3>そのほか</h3>${tg('count', D.count, 'カウントイン', '再生の前に1小節クリック')}${tg('click', D.click, 'クリック（メトロノーム）')}</div>`;
}
function trStatus() {
  const T = D.tr; if (!T.on) return 'オフ';
  return P.ui ? `いま ${D.bpm} → 目標 ${T.to}（${P.loopN + 1}周目）` : `${T.from} から ${T.every}周ごとに +${T.step}、${T.to} まで`;
}
const EDV = {crash:[.8, 1], ride:[.6, .9], hatO:[.36, .5], hat:[.3, .46], tomH:[.75, .95], snare:[.85, 1], gs:[.5, .5], tomF:[.78, .98], kick:[.88, 1], pedal:[.5, .7]};
const EDMAP = {hatL:'hat', rim:'snare', clap:'snare', brush:'snare', tomM:'tomH', bell:'ride'};
function edCells(k) { const n = D.ed.bars * 16, c = D.ed.cells[k] || []; while (c.length < n) c.push(0); c.length = n; D.ed.cells[k] = c; return c; }
function edPat() {
  const n = D.ed.bars * 16, dr = [];
  for (const r of ROWS) { const c = D.ed.cells[r.k]; if (!c) continue; c.forEach((v, i) => { if (v && i < n) dr.push([i / 4, r.k, EDV[r.k][Math.min(v, 2) - 1]]); }); }
  return {id:'__ed', g:'my', n:D.ed.name || '編集中のノリ', d:'', bpb:4, bars:D.ed.bars, su:D.su, sw:D.sw, bpm:D.bpm, dr};
}
function paneMake() {
  const rows = ROWS.filter(r => D.ed.all || r.basic || (D.ed.cells[r.k] || []).some(Boolean));
  const head = `<div class="eh"><span></span>${Array.from({length:16}, (_, i) => `<span>${i % 4 === 0 ? i / 4 + 1 : i % 4 === 2 ? '&' : ''}</span>`).join('')}</div>`;
  let g = '';
  for (let b = 0; b < D.ed.bars; b++) {
    if (D.ed.bars > 1) g += `<div class="bar2">${b + 1}小節目</div>`;
    g += head + rows.map(r => { const c = edCells(r.k); return `<div class="er"><button data-pv="${r.k}">${r.n}</button>${Array.from({length:16}, (_, j) => { const i = b * 16 + j, v = c[i]; return `<button class="c${j % 4 === 0 ? ' bt' : ''}${v ? ' s' + v : ''}" data-cell="${r.k}" data-i="${i}" aria-label="${r.n} ${i + 1}"></button>`; }).join('')}</div>`; }).join('');
  }
  const mine = D.ed.from && D.my.find(p => p.id === D.ed.from);
  return `<div class="sec">${hint('升目をタップ：1回＝ふつう、2回＝強く、3回＝消す。段の名前をタップで試聴。このタブを開いている間は、ここで作った形が鳴ります。')}
    ${chips('edBars', [[1, '1小節'], [2, '2小節']], D.ed.bars)}
    <div class="ed" id="ed">${g}</div>
    ${tg('edAll', D.ed.all, '全部の段を出す', 'クラッシュ・ライド・タム・ペダル')}
    <div class="btns">
      <button class="btn pri" data-act="edSave">${mine ? '別のノリとして登録' : 'ノリに登録'}</button>
      ${mine ? `<button class="btn" data-act="edOver">「${esc(mine.n)}」を上書き</button>` : ''}
      <button class="btn" data-act="edLoad">いまのノリを読み込む</button>
      <button class="btn" data-act="edClear">ぜんぶ消す</button>
      ${mine ? `<button class="btn dan" data-act="edDel">「${esc(mine.n)}」を削除</button>` : ''}
    </div>${hint('登録すると「ノリ」タブの「マイ」に出ます。跳ね具合もいっしょに保存します。')}</div>`;
}
function renderPane() {
  const f = {nori:paneNori, sound:paneSound, song:paneSong, prac:paneP, make:paneMake}[D.tab] || paneNori;
  $('#pane').innerHTML = f();
  $$('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === D.tab));
}

/* ---------- ステージ（譜面・マップ） ---------- */
function previewBar() { const p = curPat(); return {bpb:p.bpb, ev:feel(patBar(p, 0), p.bpb), x:null, pat:p, preview:true}; }
function stageBar() { if (P.ui && P.now) { const b = P.bars.get(P.now.abs); if (b) return b; } return previewBar(); }
function renderStage() {
  const b = stageBar();
  $('#view').innerHTML = D.view === 'grid' ? gridHTML(b) : scoreSVG(b);
  let sec = b.pat ? b.pat.n : '', bar = '', tag = '';
  if (b.count) { sec = curPat().n; tag = 'カウントイン'; }
  else if (b.x) {
    if (D.song.on) { sec = b.x.s.n; bar = `${b.x.b + 1}/${b.x.nb}小節`; }
    else bar = `${(b.abs % b.x.nb) + 1}/${b.x.nb}小節`;
    tag = b.x.k !== 'play' ? SEC_KIND[b.x.k] : b.fill ? 'フィル' : b.crash ? 'クラッシュ' : '';
  } else if (b.pat && b.pat.bars > 1) bar = `${b.pat.bars}小節パターン`;
  if (D.nodrum && P.ui && !b.count) tag = (tag ? tag + '・' : '') + 'ドラム抜き';
  $('#stSec').textContent = sec; $('#stBar').textContent = bar;
  const t = $('#stTag'); t.textContent = tag; t.classList.toggle('on', !!tag);
  $('#beats').innerHTML = Array.from({length:b.bpb}, () => '<i></i>').join('');
  $$('.vsw button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === D.view));
  renderMap(b);
}
function renderMap(b) {
  const m = $('#map');
  if (!D.song.on) { m.innerHTML = ''; return; }
  const cur = b && b.x ? b.x.si : -1;
  m.innerHTML = D.song.secs.map((s, i) => `<button class="k-${s.k}${i === cur ? ' on' : ''}" style="--b:${s.bars}" data-msec="${i}"><i></i><span>${esc(s.n)}</span></button>`).join('');
}
function renderDock() {
  $('#bPlay').innerHTML = P.ui ? ICON.stop : ICON.play; $('#bPlay').setAttribute('aria-label', P.ui ? '止める' : '再生');
  $('#bpmV b').textContent = D.bpm;
  $('#bClick').setAttribute('aria-pressed', D.click); $('#bNoDrum').setAttribute('aria-pressed', D.nodrum);
  $('#bKit').textContent = kit().n;
}
function renderAll() { renderStage(); renderPane(); renderDock(); }
function onPlayState() { $('#stage').classList.toggle('playing', P.ui); renderDock(); renderStage(); if (D.tab === 'prac') { const s = $('#trSt'); if (s) s.textContent = trStatus(); } }

/* 再生中の表示：決まった場所で中身だけ切り替える */
function frame() {
  requestAnimationFrame(frame);
  if (!P.ui || !A.ctx) return;
  const now = A.ctx.currentTime - outLat();
  let v = null; while (P.vis.length && P.vis[0].time <= now) v = P.vis.shift();
  if (v) onBeat(v);
  const b = P.now && P.bars.get(P.now.abs); if (!b) return;
  const fr = Math.max(0, Math.min(b.bpb - .001, (now - b.t0) / (60 / b.bpm)));
  const svg = $('#view svg');
  if (svg) { const l = +svg.dataset.l, r = +svg.dataset.r, c = $('#cur', svg); if (c) c.style.transform = `translateX(${l - 1 + fr / b.bpb * (r - l)}px)`; }
  else { const gv = $('#view .gv'); if (gv && gv.dataset.per) { const i = Math.floor(fr * +gv.dataset.per); if (gv._i !== i) { gv._i = i; $$('i.now', gv).forEach(x => x.classList.remove('now')); $$(`i[data-i="${i}"]`, gv).forEach(x => x.classList.add('now')); } } }
  if (D.tab === 'make' && b.pat && b.pat.id === '__ed') {
    const col = ((b.abs >= 0 ? b.abs % b.pat.bars : 0) * 16) + Math.floor(fr * 4);
    if (ED.col !== col) { ED.col = col; $$('#ed .c.now').forEach(x => x.classList.remove('now')); $$(`#ed .c[data-i="${col}"]`).forEach(x => x.classList.add('now')); }
  }
}
function onBeat(v) {
  const prev = P.now; P.now = v;
  if (!prev || prev.abs !== v.abs) renderStage();
  $$('#beats i').forEach((x, i) => x.className = i === v.beat ? (i ? 'on' : 'on one') : '');
  const b = P.bars.get(v.abs);
  if (b && b.x && D.song.on) { const el = $(`#map [data-msec="${b.x.si}"] i`); if (el) el.style.width = ((b.x.b + (v.beat + 1) / b.bpb) / b.x.nb * 100) + '%'; }
  if (P.bpmUp) { toast(`テンポアップ → ${P.bpmUp}`); P.bpmUp = 0; renderDock(); }
  if (D.tab === 'prac') { const s = $('#trSt'); if (s) s.textContent = trStatus(); }
}

/* ---------- 操作 ---------- */
function selectPat(id) {
  const p = patById(id); D.pat = p.id; D.su = p.su; D.sw = p.sw;
  if (!P.on && !D.tr.on) D.bpm = p.bpm;
  relive(); renderAll();
}
function setBpm(v) { D.bpm = Math.max(30, Math.min(300, Math.round(v))); save(); renderDock(); const s = $('#r_tempo'); if (s && +s.value !== D.bpm) { s.value = D.bpm; $('#o_tempo').textContent = D.bpm; } }
const TG = {
  songOn:() => { D.song.on = !D.song.on; }, fillOn:() => { D.fill.on = !D.fill.on; }, trOn:() => { D.tr.on = !D.tr.on; if (D.tr.on && !P.on) D.bpm = D.tr.from; },
  count:() => { D.count = !D.count; }, click:() => { D.click = !D.click; }, nodClick:() => { D.nodClick = !D.nodClick; },
  nodrum:() => { D.nodrum = !D.nodrum; setVols(); }, edAll:() => { D.ed.all = !D.ed.all; },
  hint:() => { D.hint = !D.hint; document.body.classList.toggle('nohint', !D.hint); },
};
const CH = {
  pat:v => selectPat(v), su:v => { D.su = +v; }, kit:v => { D.kit = v; applyKit(); demo(); },
  every:v => { D.fill.every = v === 'sec' ? 'sec' : +v; }, flen:v => { D.fill.len = +v; }, loopBars:v => { D.loopBars = +v; },
  tpl:v => { D.song.secs = tplSecs(v); D.song.on = true; toast(`「${SONG_TPL[v].n}」の構成にしました`); },
  mute:v => { D.mute[v] = D.mute[v] ? 0 : 1; },
  edBars:v => { D.ed.bars = +v; for (const k in D.ed.cells) { const c = D.ed.cells[k]; if (+v === 2 && c.length === 16) D.ed.cells[k] = c.concat(c.slice()); } },
};
const SL = {
  sw:v => { let r = v / 100; if (Math.abs(r - .67) < .02) r = .67; D.sw = r; return `${pc(r)}% ${swName(r)}`; },
  hat:v => { D.hat = v / 100; return hatName(D.hat); }, ghost:v => { D.ghost = v / 100; return ghostName(D.ghost); },
  hum:v => { D.hum = v / 100; return humName(D.hum); },
  rev:v => { D.rev = v / 100; setRev(); return revName(D.rev); },
  ...Object.fromEntries(['kick', 'snare', 'hat', 'tom', 'cym'].map(k => ['pv_' + k, v => { D.pv[k] = v / 100; return v; }])),
  vol:v => { D.vol = v / 100; setVols(); return v; }, cvol:v => { D.cvol = v / 100; setVols(); return v; },
};
const ST = {
  from:d => { D.tr.from = Math.max(30, Math.min(D.tr.to, D.tr.from + d * 5)); if (!P.on && D.tr.on) D.bpm = D.tr.from; return D.tr.from; },
  to:d => { D.tr.to = Math.max(D.tr.from, Math.min(300, D.tr.to + d * 5)); return D.tr.to; },
  step:d => { D.tr.step = Math.max(1, Math.min(20, D.tr.step + d)); return D.tr.step; },
  every:d => { D.tr.every = Math.max(1, Math.min(16, D.tr.every + d)); return D.tr.every; },
};
// キットを変えたら、8ビートを少しだけ鳴らして聞かせる
function demo() {
  if (P.on || !ac()) return;
  const t = A.ctx.currentTime + .25, s = 60 / 110;
  [[0, 'kick'], [0, 'hat'], [.5, 'hat'], [1, 'snare'], [1, 'hat'], [1.5, 'hat'], [2, 'kick'], [2, 'hat'], [2.5, 'kick'], [2.5, 'hat'], [3, 'snare'], [3, 'hatO'], [4, 'crash'], [4, 'kick']].forEach(([b, k]) => drum(k, t + b * s, k.startsWith('hat') ? .4 : .9));
}
function paneClick(e) {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.tg) { TG[t.dataset.tg](); relive(); renderAll(); return; }
  const ch = t.closest('[data-ch]');
  if (ch && t.dataset.v != null) { CH[ch.dataset.ch](t.dataset.v); relive(); renderAll(); return; }
  if (t.dataset.st) { const v = ST[t.dataset.st](+t.dataset.d); $('#s_' + t.dataset.st).textContent = v; save(); renderDock(); const s = $('#trSt'); if (s) s.textContent = trStatus(); return; }
  if (t.dataset.pv) { pv(t.dataset.pv === 'gs' ? 'snare' : t.dataset.pv, t.dataset.pv === 'gs' ? .3 : .85); return; }
  if (t.dataset.cell) {
    const k = t.dataset.cell, i = +t.dataset.i, c = edCells(k), mx = k === 'gs' ? 1 : 2;
    c[i] = c[i] >= mx ? 0 : c[i] + 1;
    t.className = `c${(i % 16) % 4 === 0 ? ' bt' : ''}${c[i] ? ' s' + c[i] : ''}`;
    if (c[i] && !P.on) pv(k === 'gs' ? 'snare' : k, k === 'gs' ? .3 : EDV[k][c[i] - 1]);
    save(); if (!P.ui) renderStage(); return;
  }
  const a = t.dataset.act; if (a && ACT[a]) ACT[a](t);
}
const ACT = {
  sec:t => secSheet(+t.dataset.i),
  pvReset:() => { D.pv = {kick:1, snare:1, hat:1, cym:1, tom:1}; save(); renderPane(); },
  secAdd:() => { D.song.secs.push({n:'Aメロ', bars:4, k:'play', en:'mid', pat:'', kime:[0, 6, 12], kHat:false}); relive(); renderAll(); secSheet(D.song.secs.length - 1); },
  edClear:() => { const old = JSON.stringify(D.ed.cells); D.ed.cells = {}; D.ed.from = null; save(); renderAll(); toast('消しました', '元に戻す', () => { D.ed.cells = JSON.parse(old); save(); renderAll(); }); },
  edLoad:quiet => {
    const p = patById(D.pat);
    if (p.bpb !== 4) { toast('4拍子のノリだけ読み込めます'); return; }
    const cells = {}, bars = Math.min(2, p.bars); let skip = 0;
    for (const [b, k0, v] of p.dr) {
      if (b >= bars * 4) continue;
      const k = EDMAP[k0] || k0; if (!EDV[k]) { skip++; continue; }
      const i = b * 4; if (Math.abs(i - Math.round(i)) > 1e-6) { skip++; continue; }
      const c = cells[k] || (cells[k] = Array(bars * 16).fill(0));
      c[Math.round(i)] = Math.max(c[Math.round(i)], k === 'gs' ? 1 : v >= EDV[k][1] - .04 ? 2 : 1);
    }
    D.ed = Object.assign(D.ed, {cells, bars, from:p.g === 'my' ? p.id : null, name:p.g === 'my' ? p.n : p.n + '（アレンジ）'});
    if (Object.keys(cells).some(k => !ROWS.find(r => r.k === k).basic)) D.ed.all = true;
    save(); renderAll(); if (quiet !== true) toast(skip ? `読み込みました（3連など${skip}音は升目に入らないので省きました）` : `「${p.n}」を読み込みました`);
  },
  edSave:() => {
    const p = edPat(); if (!p.dr.length) { toast('まだ何も入っていません'); return; }
    sheet('ノリに登録', `<p class="hint">名前をつけてください</p><input type="text" id="nmIn" maxlength="20" value="${esc(D.ed.from ? '' : (D.ed.name || ''))}" placeholder="例：自分の8ビート"><div class="btns"><button class="btn pri" data-act="doSave">登録する</button></div>`, e => {
      const b = e.type === 'click' && e.target.closest('[data-act=doSave]'); if (!b) return;
      const n = ($('#nmIn').value || '').trim() || `マイ ${D.my.length + 1}`;
      const np = Object.assign(edPat(), {id:'u' + Date.now().toString(36), n, d:'自分で作ったノリ'});
      D.my.push(np); D.pat = np.id; D.ed.from = np.id; D.ed.name = n; save(); closeBS(); renderAll(); toast(`「${n}」をノリに登録しました`);
    });
    setTimeout(() => { const i = $('#nmIn'); if (i) i.focus(); }, 250);
  },
  edOver:() => { const i = D.my.findIndex(p => p.id === D.ed.from); if (i < 0) return; const old = D.my[i]; D.my[i] = Object.assign(edPat(), {id:old.id, n:old.n, d:old.d}); save(); relive(); renderAll(); toast(`「${old.n}」を上書きしました`); },
  edDel:() => { const i = D.my.findIndex(p => p.id === D.ed.from); if (i < 0) return; const old = D.my.splice(i, 1)[0]; if (D.pat === old.id) D.pat = '8beat'; D.ed.from = null; save(); relive(); renderAll(); toast(`「${old.n}」を削除しました`, '元に戻す', () => { D.my.splice(i, 0, old); D.ed.from = old.id; save(); renderAll(); }); },
};
function paneInput(e) {
  const t = e.target; if (!t.dataset.sl) return;
  const out = SL[t.dataset.sl](+t.value); $('#o_' + t.dataset.sl).textContent = out; save();
  if (e.type === 'change' && !P.on && t.dataset.sl.startsWith('pv_')) pv({kick:'kick', snare:'snare', hat:'hat', tom:'tomM', cym:'crash'}[t.dataset.sl.slice(3)], .85);
  if (!P.ui) renderStage();
}

/* セクションの編集シート */
function secSheet(i) {
  const s = D.song.secs[i]; if (!s) return;
  const pats = [['', 'いまのノリ'], ...allPats().map(p => [p.id, p.n])];
  const km = s.k === 'kime' ? `<h3 class="hint">キメの位置（16分）</h3><div class="km">${Array.from({length:16}, (_, j) => `<button class="${j % 4 === 0 ? 'bt ' : ''}${(s.kime || []).includes(j) ? 'on' : ''}" data-km="${j}" aria-label="${j + 1}"></button>`).join('')}</div>${tg('kHat', s.kHat, 'すき間をハイハットで刻む')}` : '';
  const html = `<div class="sec">${chips('sn', SEC_NAMES.map(n => [n, n]), s.n)}<input type="text" id="snIn" value="${esc(s.n)}" maxlength="12" style="margin-top:6px"></div>
    <div class="row2"><span>長さ（小節）</span>${stepper('bars', s.bars)}</div>
    <div class="sec"><h3>中身</h3>${chips('sk', Object.entries(SEC_KIND), s.k)}</div>${km}
    <div class="sec"><h3>強さ</h3>${chips('se', Object.entries(EN).map(([k, x]) => [k, x.n]), s.en)}</div>
    <div class="sec"><h3>ノリ</h3><select id="spSel" class="btn" style="width:100%">${pats.map(([v, n]) => `<option value="${esc(v)}"${v === s.pat ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
    <div class="btns"><button class="btn pri" data-sa="here">ここから再生</button><button class="btn" data-sa="l">← 前へ</button><button class="btn" data-sa="r">後ろへ →</button><button class="btn" data-sa="dup">複製</button><button class="btn dan" data-sa="del">削除</button></div>`;
  const first = !$('#gs').classList.contains('on');
  $('#gsT').textContent = `${i + 1}番目：${s.n}`; $('#gsB').innerHTML = html;
  if (first) bs('#gs');
  const done = (re = true) => { relive(); renderStage(); if (D.tab === 'song') renderPane(); if (re) secSheet(i); };
  $('#gsB').oninput = e => {
    if (e.target.id === 'snIn') { s.n = e.target.value.trim() || 'セクション'; $('#gsT').textContent = `${i + 1}番目：${s.n}`; relive(); renderStage(); if (D.tab === 'song') renderPane(); }
    if (e.target.id === 'spSel') { s.pat = e.target.value; done(false); }
  };
  $('#gsB').onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    const ch = t.closest('[data-ch]');
    if (ch && t.dataset.v != null) { const f = {sn:'n', sk:'k', se:'en'}[ch.dataset.ch]; s[f] = t.dataset.v; if (f === 'k' && t.dataset.v === 'kime' && !(s.kime || []).length) s.kime = [0, 6, 12]; return done(); }
    if (t.dataset.st === 'bars') { s.bars = Math.max(1, Math.min(32, s.bars + +t.dataset.d)); return done(); }
    if (t.dataset.km != null) { const j = +t.dataset.km, k = s.kime || (s.kime = []); const x = k.indexOf(j); if (x < 0) k.push(j); else k.splice(x, 1); t.classList.toggle('on'); if (x < 0) pv('crash', .7); relive(); return; }
    if (t.dataset.tg === 'kHat') { s.kHat = !s.kHat; return done(); }
    const a = t.dataset.sa, L = D.song.secs;
    if (a === 'here') { let from = 0; for (let k = 0; k < i; k++) from += L[k].bars; closeBS(); if (P.on) stop(); start(from); return; }
    if (a === 'l' && i > 0) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; relive(); renderStage(); renderPane(); return secSheet(i - 1); }
    if (a === 'r' && i < L.length - 1) { [L[i + 1], L[i]] = [L[i], L[i + 1]]; relive(); renderStage(); renderPane(); return secSheet(i + 1); }
    if (a === 'dup') { L.splice(i + 1, 0, JSON.parse(JSON.stringify(s))); relive(); renderStage(); renderPane(); return secSheet(i + 1); }
    if (a === 'del') { if (L.length <= 1) { toast('最後の1つは消せません'); return; } const old = L.splice(i, 1)[0]; closeBS(); relive(); renderAll(); toast(`「${old.n}」を削除しました`, '元に戻す', () => { L.splice(i, 0, old); relive(); renderAll(); }); }
  };
}
// テンポのシート（スライダー＋タップ）
function tempoSheet() {
  const taps = [];
  sheet('テンポ', `${slider('tempo', 'BPM', 30, 300, 1, D.bpm, D.bpm)}
    <div class="btns"><button class="btn" data-bd="-5">−5</button><button class="btn" data-bd="-1">−1</button><button class="btn" data-bd="1">＋1</button><button class="btn" data-bd="5">＋5</button><button class="btn" data-bd="rec">おすすめ（${curPat().bpm}）</button></div>
    <button class="tap" id="tapB">ここをリズムに合わせてタップ</button>${hint('4回ほどタップすると、その速さになります。')}`, e => {
    if (e.type === 'input' && e.target.id === 'r_tempo') { setBpm(+e.target.value); $('#o_tempo').textContent = D.bpm; return; }
    if (e.type !== 'click') return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'tapB') {
      const now = performance.now(); if (taps.length && now - taps[taps.length - 1] > 2000) taps.length = 0;
      taps.push(now); if (taps.length > 6) taps.shift();
      if (taps.length >= 3) { const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); setBpm(60000 / iv); }
      return;
    }
    if (b.dataset.bd) setBpm(b.dataset.bd === 'rec' ? curPat().bpm : D.bpm + +b.dataset.bd);
  });
}
function menuSheet() {
  sheet('メニュー', `${tg('hint', D.hint, '説明を出す', 'オフにすると画面がすっきりします')}
    <div class="help"><h5>使い方</h5>
    <p>① 下の ▶ で再生。「ノリ」でリズムをえらび、「跳ね具合」でシャッフルにもできます。</p>
    <p>② 「構成」で曲の流れ（イントロ・Aメロ・サビ…）を作ると、フィル・キメ・ブレイク・ソロ区間が入ります。</p>
    <p>③ 「練習」でテンポの自動アップ、ドラム抜き（譜面だけ見て自分でたたく）、パート抜き。</p>
    <p>④ 「つくる」の16ステップで自分のノリを打ち込み、「ノリに登録」。</p>
    <p>iPhoneで音が出ないときは、本体の消音スイッチを確認してください。</p>
    <h5>音源</h5><p>録音キットの音：FatBoy soundfont（CC BY-SA 3.0, fatboy.site）を切り出して使用。</p></div>
    <div class="btns"><a class="btn" href="../" style="display:inline-flex;align-items:center;text-decoration:none">ギター版を開く</a><button class="btn dan" data-m="reset">設定を初期化</button></div>
    <p class="hint">${VER}</p>`, e => {
    if (e.type !== 'click') return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tg === 'hint') { TG.hint(); b.setAttribute('aria-pressed', D.hint); save(); return; }
    if (b.dataset.m === 'reset') toast('マイのノリ以外を初期化しますか？', '初期化する', () => { const my = D.my; if (P.on) stop(); D = D0(); D.my = my; save(); applyKit(); setVols(); closeBS(); renderAll(); });
  });
}
function kitSheet() {
  sheet('キット（音色）', chips('kit', Object.entries(KITS).map(([k, x]) => [k, x.n]), D.kit) + `<div id="kitD">${hint(esc(kit().d))}</div>`, e => {
    if (e.type !== 'click') return; const b = e.target.closest('[data-v]'); if (!b) return;
    CH.kit(b.dataset.v); save(); $$('#gsB [data-v]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === D.kit)); $('#kitD').innerHTML = hint(esc(kit().d)); renderDock(); if (D.tab === 'sound') renderPane();
  });
}
// 長押しで連続して増減
function repeatBtn(el, fn) {
  let t1 = 0, t2 = 0;
  const end = () => { clearTimeout(t1); clearInterval(t2); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); fn(); t1 = setTimeout(() => { t2 = setInterval(fn, 70); }, 420); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(x => el.addEventListener(x, end));
}
function bind() {
  $('#pane').addEventListener('click', paneClick);
  $('#pane').addEventListener('input', paneInput);
  $('#pane').addEventListener('change', paneInput);
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; setTab(b.dataset.t); });
  $('.vsw').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; D.view = b.dataset.v; save(); renderStage(); });
  $('#map').addEventListener('click', e => { const b = e.target.closest('[data-msec]'); if (b) secSheet(+b.dataset.msec); });
  $('#bPlay').addEventListener('click', () => { if (P.on) stop(); else start(); });
  repeatBtn($('#bm'), () => setBpm(D.bpm - 1)); repeatBtn($('#bp'), () => setBpm(D.bpm + 1));
  $('#bpmV').addEventListener('click', tempoSheet);
  $('#bClick').addEventListener('click', () => { D.click = !D.click; save(); renderDock(); if (D.tab === 'prac') renderPane(); });
  $('#bNoDrum').addEventListener('click', () => { D.nodrum = !D.nodrum; setVols(); save(); renderDock(); renderStage(); if (D.tab === 'prac') renderPane(); toast(D.nodrum ? 'ドラム抜き：譜面を見ながら自分でたたけます' : 'ドラムを戻しました'); });
  $('#bMenu').addEventListener('click', menuSheet);
  $('#bKit').addEventListener('click', kitSheet);
  document.addEventListener('keydown', e => { if (e.key === ' ' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); P.on ? stop() : start(); } if (e.key === 'Escape') closeBS(); });
  // 左右スワイプでタブを移動
  let sx = 0, sy = 0, ok = false;
  const pane = $('#pane');
  pane.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; ok = !e.target.closest('input,.ed,.km,select'); }, {passive:true});
  pane.addEventListener('touchend', e => {
    if (!ok) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) { const tabs = ['nori', 'sound', 'song', 'prac', 'make'], i = tabs.indexOf(D.tab); setTab(tabs[Math.max(0, Math.min(tabs.length - 1, i + (dx < 0 ? 1 : -1)))]); }
  }, {passive:true});
}
function setTab(t) {
  if (t === D.tab) return; D.tab = t;
  // はじめて「つくる」を開いたとき、升目が空なら いまのノリを入れておく（空のままだと音が止まるため）
  if (t === 'make' && !Object.values(D.ed.cells).some(c => c.some(Boolean))) ACT.edLoad(true);
  ED.col = -1; save(); renderPane(); renderStage(); $('#pane').scrollTop = 0; }
// ギター版の「ドラム版で開く」から来たとき：テンポ・ノリ・構成を受け取る（10分以内のものだけ）
function fromGuitar() {
  if (new URLSearchParams(location.search).get('from') !== 'guitar') return null;
  let x = null; try { x = JSON.parse(localStorage.getItem('chordnavi-to-drum') || 'null'); if (x) localStorage.setItem('chordnavi-to-drum', 'null'); } catch (e) {}
  if (!x || Date.now() - x.t > 6e5) return null;
  const was = JSON.stringify(D), p = allPats().find(a => a.id === x.pat && a.bpb === x.bpb) || allPats().find(a => a.bpb === x.bpb) || DPAT[0];
  D.pat = p.id; D.su = p.su; D.sw = p.sw; D.tr.on = false; if (x.bpm >= 30 && x.bpm <= 300) D.bpm = Math.round(x.bpm);
  const S2 = (x.secs || []).filter(s => s && s.bars > 0).map(s => ({n:String(s.n).slice(0, 12), bars:Math.min(64, s.bars), k:SEC_KIND[s.k] ? s.k : 'play', en:EN[s.en] ? s.en : 'mid', pat:allPats().some(a => a.id === s.pat && a.bpb === p.bpb) ? s.pat : '', kime:[0, 6, 12], kHat:false}));
  if (S2.length) { D.song.secs = S2; D.song.on = true; }
  D.tab = 'song'; save(); return {title:x.title, was};
}
function init() {
  load();
  if (!allPats().some(p => p.id === D.pat)) D.pat = '8beat';
  const q = new URLSearchParams(location.search).get('tab'); if (q && ['nori', 'sound', 'song', 'prac', 'make'].includes(q)) D.tab = q;
  const got = fromGuitar();
  document.body.classList.toggle('nohint', !D.hint);
  if (D.tab === 'make' && !Object.values(D.ed.cells).some(c => c.some(Boolean))) { D.tab = 'nori'; setTab('make'); }
  bind(); renderAll(); requestAnimationFrame(frame);
  if (got) toast(`ギター版の${got.title ? `「${got.title}」` : '曲'}と同じテンポ・構成にしました`, '元に戻す', () => { D = JSON.parse(got.was); if (P.on) stop(); save(); renderAll(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|claudeusercontent/.test(location.hostname)) navigator.serviceWorker.register('sw.js', {scope:'./'}).catch(() => {});
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__drum = {D:() => D, P, makeBar, scoreSVG, curPat, start, stop, buildTL};
}
init();
