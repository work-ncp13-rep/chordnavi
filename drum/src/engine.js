/* ===== 音のエンジン =====
   コードナビ（ギター）と同じ形にそろえている：A（音声の通り道）・drum(k, t, v)・drumSyn・DRLEN・DRB・TPB=12・CLK。
   結合するときは、ギター版の engine.js 側に KITS と追加の音（hatO・タム など）を足して、こちらの同名部分を消せばよい。 */
const A = {ctx:null};
// キット（音色）。drumSyn がこの数値を読んで音を作る
const KITS = {
  std:  {n:'スタンダード', d:'くせのない基本の音', kick:[115,44,.38,.95,.18], sn:[2100,.2,.55,188,162,.38], hatF:[10000,7200], tom:1, lp:18000, rv:.07},
  rock: {n:'ロック', d:'太いキックと鳴りの長いスネア', kick:[100,40,.48,1.05,.25], sn:[1800,.27,.66,172,150,.5], hatF:[9000,6400], tom:.85, lp:16000, rv:.1},
  jazz: {n:'ジャズ', d:'小さめのキット。高めのチューニング', kick:[88,62,.3,.72,.1], sn:[2700,.16,.5,236,214,.34], hatF:[11000,8000], tom:1.25, lp:15000, rv:.12},
  elec: {n:'エレクトロ', d:'打ち込み風（808・909系）', kick:[160,42,.62,1.05,.12], sn:'clap', hatF:[12000,8500], tom:.9, lp:19000, rv:.05, el:1},
  lofi: {n:'ローファイ', d:'こもった古いレコードの音', kick:[105,48,.34,.95,.08], sn:[1900,.18,.5,180,160,.36], hatF:[8000,6000], tom:1, lp:3400, rv:.04},
};
const kit = () => KITS[D.kit] || KITS.std;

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
    A.kf = ctx.createBiquadFilter(); A.kf.type = 'lowpass'; A.kf.Q.value = .4; A.kf.connect(A.master);
    A.gD = ctx.createGain(); A.gD.connect(A.kf);
    A.gC = ctx.createGain(); A.gC.connect(A.master);           // クリック（ドラム抜きでも鳴る）
    A.rv = ctx.createConvolver();
    const sr = ctx.sampleRate, ir = ctx.createBuffer(2, Math.floor(sr * 1.2), sr);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3); }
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
function applyKit() {
  if (!A.ctx) return;
  const K = kit();
  A.kf.frequency.setTargetAtTime(K.lp, A.ctx.currentTime, .02);
  A.rvG.gain.setTargetAtTime(K.rv * 2.2, A.ctx.currentTime, .02);
  if (DRB.kit !== D.kit) { DRB.b = {}; DRB.ready = false; DRB.kit = D.kit; setTimeout(prepDrums, 200); }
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
  DRB.busy = true; const sr = A.ctx.sampleRate, built = {}, want = D.kit;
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
    if (A.ctx && A.ctx.sampleRate === sr && D.kit === want) { DRB.b = built; DRB.ready = true; }
  } catch (e) {}
  DRB.busy = false;
  if (!DRB.ready && D.kit !== want) prepDrums();
}
// 1打を予約する。パート抜き・ドラム抜きはここで止める
function drum(k, t, v = 1) {
  if (k === 'gs') k = 'snare';
  const p = PART[k]; if (p && D.mute[p]) return;
  t += (Math.random() - .5) * .004 * (1 + D.hum * 3); v *= .92 + Math.random() * .16 * (1 + D.hum);
  const vs = DRB.ready && DRB.b[k];
  if (vs) { const s = A.ctx.createBufferSource(), g = A.ctx.createGain(); s.buffer = vs[Math.floor(Math.random() * vs.length)]; g.gain.value = Math.min(1.3, v); s.connect(g); g.connect(A.gD); s.start(Math.max(t, 0)); return; }
  drumSyn(k, Math.max(t, A.ctx.currentTime), v);
}
function drumSyn(k, t, v) {
  const K = kit(), el = !!K.el, T = K.tom;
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

/* 先読み予約のタイマー。画面が重くても止まらないよう Worker で回す（ギター版と同じ） */
const TPB = 12;
const LOOK = () => document.hidden ? 1.6 : .3;
let CLK = null;
try { CLK = new Worker(URL.createObjectURL(new Blob(['let t;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),e.data)}'], {type:'text/javascript'}))); CLK.onmessage = () => sched(); } catch (e) { CLK = null; }
function clockOn(on) { clearInterval(P.timer); if (on) P.timer = setInterval(sched, 25); try { if (CLK) CLK.postMessage(on ? 25 : 0); } catch (e) {} }
const outLat = () => A.ctx ? (A.ctx.outputLatency || A.ctx.baseLatency || 0) : 0;
// 試聴：1打だけ鳴らす
function pv(k, v = .9) { if (!ac()) return; const was = D.nodrum; D.nodrum = false; setVols(); drum(k, A.ctx.currentTime + .03, v); D.nodrum = was; if (was) setTimeout(setVols, 900); }
