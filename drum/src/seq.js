/* ===== 演奏の組み立てと予約 =====
   1小節ずつ、その小節で鳴らす音 [拍, 種類, 強さ] を作ってから、tick（1拍＝12）ごとに予約する。 */
const P = {cnt:false, on:false, ui:false, timer:0, tk:0, next:0, abs:0, loopN:0, tl:[], vis:[], bars:new Map(), cb:null, lastFill:false, now:null, seed:1};

const allPats = () => [...DPAT, ...D.my];
const patById = id => allPats().find(p => p.id === id) || DPAT[0];
function curPat() { return (D.tab === 'make' && ED.live) ? edPat() : patById(D.pat); }

// 構成マップ（オフのときは「1周＝loopBars小節」の1区間）
function buildTL() {
  const secs = D.song.on && D.song.secs.length ? D.song.secs : [{n:'', bars:D.loopBars, k:'play', en:'mid', pat:''}];
  const out = [];
  secs.forEach((s, si) => { for (let b = 0; b < s.bars; b++) out.push({si, s, b, nb:s.bars, k:s.k || 'play', en:s.en || 'mid'}); });
  return out;
}
// 跳ね：裏の音を後ろへずらす。3連の位置の音はそのまま
function warp(b, su, r) {
  if (r <= .501 || Math.abs(b * 4 - Math.round(b * 4)) > 1e-6) return b;
  const pair = su * 2, base = Math.floor(b / pair + 1e-9) * pair, p = b - base;
  return base + (p <= su ? p * 2 * r : 2 * su * r + (p - su) * (2 - 2 * r));
}
// ハイハットの開き具合とゴーストの量を反映
function feel(ev, bpb) {
  const h = D.hat, g = D.ghost, out = [], near = (a, b) => Math.abs(a - b) < 1e-6;
  for (const [b, k, v] of ev) {
    if (k === 'gs') { if (g > .02) out.push([b, 'gs', .1 + .26 * g]); continue; }
    if (k === 'hat') {
      let kk = h < .5 ? 'hat' : 'hatL';
      if (near(b % 1, .5) && (h >= .85 || (h >= .65 && near(b, bpb - .5)))) kk = 'hatO';
      out.push([b, kk, v]); continue;
    }
    if (k === 'hatO') { out.push([b, h < .15 ? 'hat' : 'hatO', v]); continue; }
    out.push([b, k, v]);
  }
  if (g > .6 && out.some(e => e[1] === 'snare' && e[2] > .7)) {
    const n = Math.round((g - .6) / .4 * 8);
    let c = 0;
    for (const x of [1.75, 3.75, .75, 2.75, 1.25, 3.25, .25, 2.25]) {
      if (c >= n) break; if (x >= bpb) continue;
      if (out.some(e => near(e[0], x) && /snare|gs|kick|tom|rim/.test(e[1]))) continue;
      out.push([x, 'gs', .1 + .2 * g]); c++;
    }
  }
  return out;
}
function patBar(p, bi) {
  const o = (bi % p.bars) * p.bpb;
  return p.dr.filter(e => e[0] >= o - 1e-6 && e[0] < o + p.bpb - 1e-6).map(e => [e[0] - o, e[1], e[2]]);
}
function kimeEv(s, bpb) {
  const m = new Set(s.kime || []), ev = [];
  for (let i = 0; i < bpb * 4; i++) {
    const b = i / 4;
    if (m.has(i)) ev.push([b, 'kick', .95], [b, 'crash', .9], [b, 'snare', .8]);
    else if (s.kHat && i % 2 === 0) ev.push([b, 'hat', .26]);
  }
  return ev;
}
// その小節で鳴らす音を作る
function makeBar(abs) {
  const tl = P.tl, x = tl[((abs % tl.length) + tl.length) % tl.length];
  const pat = x.s.pat ? patById(x.s.pat) : curPat(), bpb = pat.bpb;
  const r = rng(P.seed * 7919 + abs * 104729);
  const bouncy = D.sw > .6 || pat.dr.some(e => Math.abs(e[0] * 3 - Math.round(e[0] * 3)) < 1e-6 && Math.abs(e[0] * 4 - Math.round(e[0] * 4)) > 1e-6);
  let ev = [];
  if (x.k === 'kime') ev = kimeEv(x.s, bpb);
  else if (x.k === 'break') ev = x.b === 0 ? [[0, 'crash', .95], [0, 'kick', .95]] : [];
  else if (x.k === 'solo') ev = genSolo(bpb, r, x.b === x.nb - 1);
  else if (x.k === 'self') ev = [];
  else ev = feel(patBar(pat, D.song.on ? x.b : abs), bpb);
  // フィル
  let fill = false;
  if (D.fill.on && x.k === 'play') {
    const ev2 = D.fill.every === 'sec';
    if (D.song.on) fill = x.b === x.nb - 1 || (!ev2 && (x.b + 1) % D.fill.every === 0);
    else fill = (abs + 1) % (ev2 ? D.loopBars : D.fill.every) === 0;
    // 次がブレイク・キメなら、その直前は短いフィルで十分なので入れる。次が自分のソロでも入れる
  }
  if (fill) {
    const L = Math.min(D.fill.len, bpb), f0 = bpb - L;
    ev = ev.filter(e => e[0] < f0 - 1e-6 || e[1] === 'pedal').concat(genFill(L, r, bouncy).map(e => [e[0] + f0, e[1], e[2]]));
  }
  // 区切りのクラッシュ（フィルの次、または盛り上げに入るとき）
  const prev = abs > 0 ? tl[(abs - 1) % tl.length] : null;
  const crash = x.k === 'play' && abs > 0 && !!(P.lastFill || (x.b === 0 && prev && prev.si !== x.si && x.en === 'high'));
  if (crash) {
    ev = ev.filter(e => !(e[0] < 1e-6 && /hat|ride/.test(e[1])));
    ev.push([0, 'crash', .92]); if (!ev.some(e => e[0] < 1e-6 && e[1] === 'kick')) ev.push([0, 'kick', .9]);
  }
  const ev2 = ev.map(e => [e[0], e[1], e[2] * EN[x.en].v]);
  const map = new Map();
  for (const e of ev2) { const tk = Math.round(e[0] * TPB); if (!map.has(tk)) map.set(tk, []); map.get(tk).push(e); }
  return {abs, x, pat, bpb, ev:ev2, map, fill, crash, su:D.su, sw:D.sw};
}

function beginBar() {
  const t0 = P.next;
  if (P.cnt) {
    const p = curPat();
    P.cb = {abs:-1, count:true, bpb:p.bpb, ev:[], map:new Map(), t0, bpm:D.bpm, click:true, su:D.su, sw:.5};
    P.bars.set(-1, P.cb); return;
  }
  const b = makeBar(P.abs);
  b.t0 = t0; b.bpm = D.bpm;
  b.click = D.click || (D.nodrum && D.nodClick) || b.x.k === 'self' || (b.x.k === 'break' && D.nodClick);
  P.cb = b; P.bars.set(P.abs, b);
  for (const k of P.bars.keys()) if (k < P.abs - 3) P.bars.delete(k);
}
function endBar() {
  if (P.cb.count) { P.cnt = false; return; }
  P.lastFill = !!P.cb.fill; P.abs++;
  if (P.abs % P.tl.length === 0) loopDone();
}
function loopDone() {
  P.loopN++;
  const T = D.tr;
  if (T.on && P.loopN % T.every === 0 && D.bpm < T.to) {
    D.bpm = Math.min(T.to, D.bpm + T.step); save();
    P.bpmUp = D.bpm;
  }
  P.tl = buildTL();
}
function sched() {
  if (!P.on || !A.ctx) return;
  const end = A.ctx.currentTime + LOOK();
  let guard = 0;
  while (P.next < end && guard++ < 2000) {
    if (P.tk === 0) beginBar();
    const b = P.cb, spb = 60 / b.bpm;
    const list = b.map.get(P.tk);
    if (list) for (const e of list) drum(e[1], b.t0 + warp(e[0], b.su, b.sw) * spb, e[2]);
    if (P.tk % TPB === 0) {
      const beat = P.tk / TPB;
      if (b.click) click(P.next, beat === 0);
      P.vis.push({time:P.next, abs:b.abs, beat});
    }
    P.tk++; P.next = b.t0 + P.tk * spb / TPB;
    if (P.tk >= b.bpb * TPB) { P.tk = 0; endBar(); }
  }
}
function start(from = 0) {
  if (!ac()) { toast('この端末では音が出せません'); return; }
  P.tl = buildTL(); P.abs = from % P.tl.length; P.cnt = !!D.count; P.tk = 0; P.loopN = 0; P.lastFill = false; P.seed = (Math.random() * 1e6) | 0;
  P.vis = []; P.bars.clear(); P.now = null; P.bpmUp = 0;
  if (D.tr.on) { D.bpm = D.tr.from; save(); }
  P.next = A.ctx.currentTime + .12;
  P.on = P.ui = true; P.logT = Date.now(); clockOn(true); sched();
  onPlayState();
}
// 練習の記録：ギター版の「今日の練習」と同じ場所に、その日のドラムの時間を足す（10秒以上）
function logPlay() {
  const s = P.logT ? Math.round((Date.now() - P.logT) / 1000) : 0; P.logT = 0; if (s < 10 || s > 7200) return;
  try { const o = JSON.parse(localStorage.getItem('chordnavi-plog') || '{}') || {}, t = new Date(), d = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); o.days = o.days || {}; const x = o.days[d] = o.days[d] || {}; x.d = (x.d || 0) + s; localStorage.setItem('chordnavi-plog', JSON.stringify(o)); } catch (e) {}
}
function stop() {
  logPlay();
  P.on = P.ui = false; clockOn(false); swapBuses(); P.now = null; P.vis = [];
  onPlayState();
}
// 構成やノリを変えたら、次の小節から反映
function relive() { if (P.on) P.tl = buildTL(); save(); }
