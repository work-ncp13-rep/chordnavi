/* ===== 状態と保存 =====
   メイン状態は D（ギター版の S とぶつからない名前）。保存キーは必ず drumnavi- で始める。 */
const DKEY = 'drumnavi-v1';
const SEC_KIND = {play:'ふつう', kime:'キメ', break:'ブレイク', solo:'ソロ（自動）', self:'ソロ（自分で）'};
const SEC_NAMES = ['イントロ', 'Aメロ', 'Bメロ', 'サビ', '間奏', 'Cメロ', 'ソロ', 'キメ', 'ブレイク', 'アウトロ'];
const EN = {low:{n:'静か', v:.8}, mid:{n:'ふつう', v:.93}, high:{n:'盛り上げ', v:1.05}};
const SONG_TPL = {
  pop:{n:'J-POP', secs:[['イントロ',4,'play','mid'],['Aメロ',8,'play','low'],['Bメロ',8,'play','mid'],['サビ',8,'play','high'],['キメ',1,'kime','high'],['アウトロ',4,'play','mid']]},
  solo:{n:'ソロ回し', secs:[['テーマ',8,'play','mid'],['ソロ',4,'self','mid'],['テーマ',4,'play','mid'],['ドラムソロ',4,'solo','high'],['エンド',2,'play','high']]},
  brk:{n:'ブレイク練習', secs:[['Aメロ',4,'play','mid'],['ブレイク',1,'break','mid'],['Aメロ',3,'play','mid'],['キメ',1,'kime','high']]},
};
const tplSecs = id => SONG_TPL[id].secs.map(([n, bars, k, en]) => ({n, bars, k, en, pat:'', kime:[0, 6, 12], kHat:false}));
const D0 = () => ({
  v:1, pat:'8beat', bpm:112, sw:.5, su:.5, hat:.35, ghost:.5, hum:0, kit:'real', kv:3, vol:.9, cvol:.7,
  click:false, count:true, nodrum:false, nodClick:true, mute:{kick:0, snare:0, hat:0, cym:0, tom:0}, pv:{kick:1, snare:1, hat:1, cym:1, tom:1}, rev:.25,
  fill:{on:true, every:4, len:2}, loopBars:4,
  song:{on:false, secs:tplSecs('pop')},
  tr:{on:false, from:80, to:120, step:5, every:2},
  my:[], ed:{bars:1, cells:{}, name:'', from:null, all:false},
  view:'score', tab:'nori', hint:true,
});
let D = D0();
function load() {
  try {
    const x = JSON.parse(localStorage.getItem(DKEY) || 'null');
    if (x && x.v === 1) {
      const d = D0(); D = Object.assign(d, x);
      for (const k of ['mute', 'pv', 'fill', 'song', 'tr', 'ed']) D[k] = Object.assign(d[k] || {}, x[k] || {});
      // 前回の「ドラム抜き」は持ち越さない（開いて音が出ないと困る）
      D.nodrum = false;
      // 録音キットを追加した版より前の保存：合成音のままなら スタジオ（録音）に切り替える
      if (!x.kv) { if (x.kit === 'std') D.kit = 'real'; }
      // ジャストを標準にした版より前の保存：人間っぽさを0に
      if ((x.kv || 0) < 3) { D.hum = 0; D.kv = 3; }
    }
  } catch (e) {}
}
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(DKEY, JSON.stringify(D)); } catch (e) {} }, 250); }

/* 画面の小物（ギター版と同じ名前・使い方） */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
let toastT = 0;
function toast(msg, btn, fn) {
  const el = $('#toast'); el.innerHTML = `<span>${esc(msg)}</span>` + (btn ? `<button>${esc(btn)}</button>` : '');
  if (btn) $('button', el).onclick = () => { el.classList.remove('on'); fn && fn(); };
  el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), btn ? 4500 : 2200);
}
function bs(id) { closeBS(); const el = $(id); el.classList.add('on'); $('#scrim').classList.add('on'); }
function closeBS() { $$('.bs.on').forEach(x => x.classList.remove('on')); $('#scrim').classList.remove('on'); }
function sheet(title, html, handler) {
  $('#gsT').textContent = title; const b = $('#gsB'); b.innerHTML = html; bs('#gs');
  b.onclick = e => handler && handler(e); b.oninput = e => handler && handler(e);
}
