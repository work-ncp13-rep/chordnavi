/* ===== 音のエンジン =====
   コードナビ（ギター）と同じ形にそろえている：A（音声の通り道）・drum(k, t, v)・drumSyn・DRLEN・DRB・TPB=12・CLK。
   結合するときは、ギター版の engine.js 側に KITS と追加の音（hatO・タム など）を足して、こちらの同名部分を消せばよい。 */
const A = {ctx:null};
// キット（音色）。drumSyn がこの数値を読んで音を作る
const KITS = {
  real: {n:'スタジオ', d:'録音した生ドラム。いちばん自然な音', smp:1, lp:20000, rv:.1},
  rock: {n:'ロック', d:'録音の生ドラム。太いキックと響くスネア、部屋鳴り多め', smp:1, map:{kick:'kick2', crash:'crash2'}, rate:{snare:.93, tomH:.92, tomM:.92, tomF:.92}, lp:19000, rv:.22},
  jazz: {n:'ジャズ', d:'録音の生ドラムを小さめ・高めのチューニングに', smp:1, rate:{kick:1.3, snare:1.12, tomH:1.15, tomM:1.15, tomF:1.15, crash:1.08}, map:{crash:'splash'}, lp:15000, rv:.14},
  lofi: {n:'ローファイ', d:'こもった古いレコードの音（録音サンプル）', smp:1, rate:{all:.9}, lp:3200, rv:.05},
  elec: {n:'エレクトロ', d:'打ち込み風（808・909系の合成音）', kick:[160,42,.62,1.05,.12], sn:'clap', hatF:[12000,8500], tom:.9, lp:19000, rv:.05, el:1},
  std:  {n:'シンセ', d:'合成音のドラム（軽い）', kick:[115,44,.38,.95,.18], sn:[2100,.2,.55,188,162,.38], hatF:[10000,7200], tom:1, lp:18000, rv:.07},
};
const kit = () => KITS[D.kit] || KITS.real;
// 合成音の数値（録音キットの読み込み中は std の合成音で代わりに鳴らす）
const synK = () => { const K = kit(); return K.smp ? KITS.std : K; };

function ac() {
  if (!A.ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    let ctx; try { ctx = new C({latencyHint:'playback'}); } catch (e) { ctx = new C(); }
    A.ctx = ctx;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .18;
    comp.connect(ctx.destination);
    A.comp = comp; A.master = ctx.createGain(); A.master.gain.value = .95; A.master.connect(comp);
    // ドラムのまとめ用コンプ（音の粒をそろえる）
    A.dc = ctx.createDynamicsCompressor(); A.dc.threshold.value = -16; A.dc.knee.value = 8; A.dc.ratio.value = 3; A.dc.attack.value = .012; A.dc.release.value = .12;
    A.dc.connect(A.master);
    A.kf = ctx.createBiquadFilter(); A.kf.type = 'lowpass'; A.kf.Q.value = .4; A.kf.connect(A.dc);
    A.gD = ctx.createGain(); A.gD.connect(A.kf);
    A.gC = ctx.createGain(); A.gC.connect(A.master);           // クリック（ドラム抜きでも鳴る）
    A.rv = ctx.createConvolver();
    // 部屋の響き：左右で別々の、高音を少し丸めた短い残響
    const sr = ctx.sampleRate, ir = ctx.createBuffer(2, Math.floor(sr * .9), sr), pre = Math.floor(sr * .008);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let lp = 0; for (let i = pre; i < x.length; i++) { const k = (i - pre) / (x.length - pre); lp += ((Math.random() * 2 - 1) - lp) * (.55 - .35 * k); x[i] = lp * Math.pow(1 - k, 2.4); } }
    A.rv.buffer = ir; A.rvG = ctx.createGain(); A.rv.connect(A.rvG); A.rvG.connect(A.master);
    const snd = ctx.createGain(); snd.gain.value = 1; A.kf.connect(snd); snd.connect(A.rv);
    A.dst = {gD:[A.kf], gC:[A.master]};
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.noise = nb;
    applyKit(); setVols(); silentUnlock();
  }
  if (A.ctx.state !== 'running') A.ctx.resume().catch(() => {});
  return A.ctx;
}
// iPhone：消音スイッチがオンでも鳴らすための無音再生
function silentUnlock() {
  try {
    const sr = 8000, n = 800, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0,'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8,'WAVE'); w(12,'fmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
    v.setUint32(24,sr,true); v.setUint32(28,sr * 2,true); v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,'data'); v.setUint32(40,n * 2,true);
    const a = new Audio(URL.createObjectURL(new Blob([b], {type:'audio/wav'})));
    a.setAttribute('playsinline', ''); a.play().catch(() => {});
  } catch (e) {}
}
// 停止したら、先読みで予約済みの音ごと通り道を差し替えて確実に消す（ギター版と同じ）
function swapBuses() {
  const ctx = A.ctx; if (!ctx || !A.dst) return;
  const t = ctx.currentTime;
  for (const k of Object.keys(A.dst)) {
    const old = A[k], nw = ctx.createGain();
    nw.gain.value = old.gain.value; A.dst[k].forEach(d => nw.connect(d)); A[k] = nw;
    old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + .05);
    setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 4000);
  }
  setVols();
}
function setVols() {
  if (!A.ctx) return;
  const t = A.ctx.currentTime;
  A.gD.gain.setTargetAtTime(D.nodrum ? 0 : D.vol * .85, t, .03);
  A.gC.gain.setTargetAtTime(D.cvol, t, .03);
}
// 響き（リバーブ）の量。D.rev＝0〜1（.25が標準）
function setRev() { if (A.ctx) A.rvG.gain.setTargetAtTime(kit().rv * 4 * D.rev, A.ctx.currentTime, .03); }
function applyKit() {
  if (!A.ctx) return;
  const K = kit();
  A.kf.frequency.setTargetAtTime(K.lp, A.ctx.currentTime, .02);
  setRev();
  if (K.smp) loadSmp();
  const sk = K.smp ? 'std' : D.kit;
  if (DRB.kit !== sk) { DRB.b = {}; DRB.ready = false; DRB.kit = sk; setTimeout(prepDrums, 200); }
}

function nz(t, dur, type, f, q, vel, att) {
  const ctx = A.ctx, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = A.noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  if (att) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel, t + att); }
  else g.gain.setValueAtTime(vel, t);
  g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  s.connect(fl); fl.connect(g); g.connect(A.gD);
  s.start(t, Math.random() * .4); s.stop(t + dur + .02);
}
function tn(t, type, f0, f1, dur, vel, dst) {
  const ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * .4);
  g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o.connect(g); g.connect(dst || A.gD); o.start(t); o.stop(t + dur + .02);
}
const METAL = [205.3, 304.4, 369.6, 522.7, 540, 800];
function metal(t, dur, vel, bpF, hpF) {
  const ctx = A.ctx, g = ctx.createGain(), bp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter();
  bp.type = 'bandpass'; bp.frequency.value = bpF; bp.Q.value = .7; hp.type = 'highpass'; hp.frequency.value = hpF;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel, t + .002); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  bp.connect(hp); hp.connect(g); g.connect(A.gD);
  for (const f of METAL) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f * (1 + (Math.random() - .5) * .006); o.connect(bp); o.start(t); o.stop(t + dur + .02); }
}
// 音の種類と長さ（秒）。hatL＝ゆるく閉じたハット、hatO＝オープン、gs＝ゴースト（スネアを小さく鳴らす）
const DRLEN = {kick:.62, snare:.32, hat:.07, hatL:.2, hatO:.62, pedal:.12, ride:.95, bell:.8, crash:1.6, rim:.08, brush:.36,
  tomH:.42, tomM:.5, tomF:.62, cow:.3, clap:.32};
// GM のドラム番号（MIDI 書き出し・結合時用）
const GM = {kick:36, snare:38, gs:38, rim:37, clap:39, hat:42, hatL:42, pedal:44, hatO:46, tomF:43, tomM:47, tomH:50, crash:49, ride:51, bell:53, cow:56, brush:38};
// パート（パート抜き用）
const PART = {kick:'kick', snare:'snare', gs:'snare', rim:'snare', clap:'snare', brush:'snare', hat:'hat', hatL:'hat', hatO:'hat', pedal:'hat',
  ride:'cym', bell:'cym', crash:'cym', cow:'cym', tomH:'tom', tomM:'tom', tomF:'tom'};
// 最初に一度だけ音を作っておき、演奏中は録音済みの音を鳴らすだけにする（スマホでも軽い）
const DRB = {b:{}, ready:false, busy:false, kit:null};
async function prepDrums() {
  if (DRB.busy || DRB.ready || !A.ctx || !window.OfflineAudioContext) return;
  DRB.busy = true; const sr = A.ctx.sampleRate, built = {}, want = DRB.kit;
  try {
    for (const [k, len] of Object.entries(DRLEN)) {
      built[k] = [];
      for (let n = 0; n < 2; n++) {
        const off = new OfflineAudioContext(1, Math.ceil(sr * len), sr), real = A.ctx, rg = A.gD;
        A.ctx = off; A.gD = off.destination;
        try { drumSyn(k, 0, 1); } finally { A.ctx = real; A.gD = rg; }
        built[k].push(await off.startRendering());
      }
    }
    if (A.ctx && A.ctx.sampleRate === sr && DRB.kit === want) { DRB.b = built; DRB.ready = true; }
  } catch (e) {}
  DRB.busy = false;
  if (!DRB.ready && DRB.kit !== want) prepDrums();
}
// 1打を予約する。パート抜き・ドラム抜きはここで止める
function drum(k, t, v = 1) {
  if (k === 'gs') k = 'snare';
  const p = PART[k]; if (p && D.mute[p]) return;
  if (p && D.pv) v *= D.pv[p] ?? 1;
  // 人間っぽさ：0 ならタイミングは完全にジャスト（強さだけごく少し揺らす）
  if (D.hum > 0) t += (Math.random() - .5) * .014 * D.hum;
  v *= 1 + (Math.random() - .5) * (.06 + .2 * D.hum);
  const K = kit();
  if (K.smp && SMPD.ready && k !== 'brush') { playSmp(k, Math.max(t, A.ctx.currentTime), v, K); return; }
  const vs = DRB.ready && DRB.b[k];
  if (vs) { const s = A.ctx.createBufferSource(), g = A.ctx.createGain(); s.buffer = vs[Math.floor(Math.random() * vs.length)]; g.gain.value = Math.min(1.3, v); s.connect(g); g.connect(A.gD); s.start(Math.max(t, 0)); return; }
  drumSyn(k, Math.max(t, A.ctx.currentTime), v);
}
function drumSyn(k, t, v) {
  const K = synK(), el = !!K.el, T = K.tom;
  switch (k) {
    case 'kick': { const [f0, f1, d, a, cl] = K.kick; tn(t, 'sine', f0, f1, d, v * a); nz(t, .014, 'highpass', 2500, .7, v * cl); if (el) tn(t, 'triangle', 60, 40, d, v * .3); break; }
    case 'snare':
      if (K.sn === 'clap') { [0, .011, .023].forEach(o => nz(t + o, .03, 'bandpass', 1300, 1.2, v * .5)); nz(t + .03, .22, 'bandpass', 1500, .9, v * .42); nz(t, .14, 'highpass', 6000, .7, v * .16); }
      else { const [bp, nd, nv, f0, f1, tv] = K.sn; nz(t, nd, 'bandpass', bp, .8, v * nv); nz(t, nd * .6, 'highpass', 5200, .7, v * .32); tn(t, 'triangle', f0, f1, .1, v * tv); }
      break;
    case 'clap': [0, .011, .023].forEach(o => nz(t + o, .03, 'bandpass', 1300, 1.2, v * .5)); nz(t + .03, .24, 'bandpass', 1500, .9, v * .42); break;
    case 'hat': if (el) nz(t, .04, 'highpass', 9000, .7, v * .3); else { metal(t, .045, v * .11, K.hatF[0], K.hatF[1]); nz(t, .03, 'highpass', 9000, .7, v * .12); } break;
    case 'hatL': if (el) nz(t, .12, 'highpass', 8500, .7, v * .28); else { metal(t, .16, v * .1, K.hatF[0], K.hatF[1]); nz(t, .12, 'highpass', 8500, .7, v * .1); } break;
    case 'hatO': if (el) nz(t, .5, 'highpass', 8000, .6, v * .26); else { metal(t, .55, v * .1, K.hatF[0] * .9, K.hatF[1] * .9); nz(t, .5, 'highpass', 8000, .6, v * .1); } break;
    case 'pedal': metal(t, .07, v * .07, 9000, 6500); nz(t, .05, 'bandpass', 6000, 1.2, v * .08); break;
    case 'ride': metal(t, .75, v * .055, 6200, 3800); nz(t, .55, 'highpass', 8000, .5, v * .05); tn(t, 'sine', 3080, 3080, .22, v * .025); break;
    case 'bell': tn(t, 'sine', 2350, 2350, .7, v * .09); tn(t, 'sine', 3520, 3520, .4, v * .05); metal(t, .3, v * .03, 7000, 4000); break;
    case 'crash': if (el) { nz(t, 1.5, 'highpass', 5000, .5, v * .2); break; } metal(t, 1.4, v * .07, 7200, 5200); nz(t, 1.3, 'highpass', 5600, .5, v * .16); nz(t, .25, 'bandpass', 3500, .8, v * .08); break;
    case 'rim': tn(t, 'square', 1760, 1700, .028, v * .13); tn(t, 'triangle', 820, 780, .05, v * .3); nz(t, .02, 'bandpass', 2600, 1, v * .25); break;
    case 'brush': nz(t, .32, 'bandpass', 3800, .45, v * .19, .05); nz(t, .18, 'highpass', 6500, .5, v * .06, .03); break;
    case 'tomH': case 'tomM': case 'tomF': {
      const f = {tomH:230, tomM:168, tomF:112}[k] * T, d = DRLEN[k] * .85;
      tn(t, 'sine', f * 1.7, f, d, v * (el ? .8 : .7)); if (!el) { tn(t, 'triangle', f * 2.4, f * 2, d * .3, v * .12); nz(t, .05, 'bandpass', f * 6, 1, v * .18); }
      break;
    }
    case 'cow': { const ctx = A.ctx, g = ctx.createGain(), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = .8;
      g.gain.setValueAtTime(v * .22, t); g.gain.exponentialRampToValueAtTime(.0005, t + .28); bp.connect(g); g.connect(A.gD);
      [545, 815].forEach(f => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(bp); o.start(t); o.stop(t + .3); }); break; }
  }
}
// クリック（メトロノーム）。ドラムとは別の通り道なので、ドラム抜きでも鳴る
function click(t, one) { tn(t, 'sine', one ? 1900 : 1300, one ? 1900 : 1300, .05, one ? .55 : .38, A.gC); }

/* ===== 録音サンプル（FatBoy soundfont, CC BY-SA 3.0） =====
   1つの音を、強さに合わせて音量と明るさを変えて鳴らす（弱いほどこもる）。左右の位置はたたく人から見た配置。 */
const SMPD = {state:'', ready:false, b:{}, off:{}, hp:{}};
const SGAIN = {kick:1, kick2:1, snare:1.4, snare2:1.3, rim:1.3, clap:1.2, hat:2.6, hatL:2.4, pedal:2, hatO:2.6, tomH:1.2, tomM:1.2, tomF:1.25, crash:1.6, crash2:1.6, splash:1.5, ride:1.25, bell:1.3, cow:1.1};
const SPAN = {hat:-.32, hatL:-.32, hatO:-.32, pedal:-.25, crash:-.4, splash:-.15, ride:.38, bell:.38, tomH:-.12, tomM:.08, tomF:.3, cow:.2};
const DARK = new Set(['kick', 'snare', 'rim', 'tomH', 'tomM', 'tomF']);
function decodeB64(b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Promise((res, rej) => A.ctx.decodeAudioData(u.buffer, res, rej));
}
// mp3 の頭に入る無音（エンコーダの遅れ）を測って、音の立ち上がりから鳴らす
function onset(buf) {
  const d = buf.getChannelData(0); let pk = 0;
  for (let i = 0; i < Math.min(d.length, 8000); i++) pk = Math.max(pk, Math.abs(d[i]));
  for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > pk * .04) return Math.max(0, i / buf.sampleRate - .0005);
  return 0;
}
// 音が「聞こえ始める」点（ピークの半分に届くまでの時間）。この分だけ早く鳴らして、拍ぴったりに聞こえるようにする
function halfPeak(buf, off) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, s0 = Math.round(off * sr), n = Math.min(d.length, s0 + Math.round(sr * .06));
  let pk = 0; for (let i = s0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
  for (let i = s0; i < n; i++) if (Math.abs(d[i]) >= pk * .5) return (i - s0) / sr;
  return 0;
}
async function loadSmp() {
  if (SMPD.state || !A.ctx) return;
  SMPD.state = 'loading';
  try {
    const j = await (await fetch('sounds/drums.json')).json();
    await Promise.all(Object.entries(j.smp).map(async ([k, b]) => { const buf = await decodeB64(b); SMPD.b[k] = buf; SMPD.off[k] = onset(buf); SMPD.hp[k] = halfPeak(buf, SMPD.off[k]); }));
    SMPD.ready = true; SMPD.state = 'ready';
  } catch (e) { SMPD.state = 'err'; }
}
function playSmp(k, t, v, K) {
  const ctx = A.ctx;
  let name = (K.map && K.map[k]) || k, cut = 0;
  if (k === 'hatL') { name = 'hatO'; cut = .19; }
  const buf = SMPD.b[name]; if (!buf) { drumSyn(k, t, v); return; }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf;
  s.playbackRate.value = (K.rate && (K.rate[k] || K.rate.all)) || 1;
  const vv = Math.min(1.25, v), gain = Math.pow(vv, 1.2) * (SGAIN[name] || 1.2);
  g.gain.setValueAtTime(gain, t);
  let node = s;
  if (DARK.has(k)) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1600 + 17000 * Math.pow(Math.min(1, vv), 2); f.Q.value = .5; s.connect(f); node = f; }
  node.connect(g);
  let out = g;
  if (ctx.createStereoPanner && SPAN[k]) { const p = ctx.createStereoPanner(); p.pan.value = SPAN[k]; g.connect(p); out = p; }
  out.connect(A.gD);
  // ハイハット：閉じる音が来たら、鳴っているオープンを止める（チョーク）
  if (/^(hat|hatL|pedal)$/.test(k) && A.openHat && A.openHat.t < t) { const o = A.openHat.g.gain; o.cancelScheduledValues(t); o.setTargetAtTime(0, t, .012); A.openHat = null; }
  if (k === 'hatO') A.openHat = {g, t};
  const rate = s.playbackRate.value, lead = (SMPD.hp[name] || 0) / rate;
  s.start(Math.max(ctx.currentTime, t - lead), SMPD.off[name] || 0);
  if (cut) { g.gain.setValueAtTime(gain, t + cut * .5); g.gain.exponentialRampToValueAtTime(.0005, t + cut); s.stop(t + cut + .03); }
}

/* 先読み予約のタイマー。画面が重くても止まらないよう Worker で回す（ギター版と同じ） */
const TPB = 12;
const LOOK = () => document.hidden ? 1.6 : .3;
let CLK = null;
try { CLK = new Worker(URL.createObjectURL(new Blob(['let t;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),e.data)}'], {type:'text/javascript'}))); CLK.onmessage = () => sched(); } catch (e) { CLK = null; }
function clockOn(on) { clearInterval(P.timer); if (on) P.timer = setInterval(sched, 25); try { if (CLK) CLK.postMessage(on ? 25 : 0); } catch (e) {} }
const outLat = () => A.ctx ? (A.ctx.outputLatency || A.ctx.baseLatency || 0) : 0;
// 試聴：1打だけ鳴らす
function pv(k, v = .9) { if (!ac()) return; const was = D.nodrum; D.nodrum = false; setVols(); drum(k, A.ctx.currentTime + .03, v); D.nodrum = was; if (was) setTimeout(setVols, 900); }
