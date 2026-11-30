/* ===== テスト版だけ：改善コメント =====
   上の「コメント」を押してコメントモードにし、画面の部品（タブ・ボタン・各項目・譜面など）をタップすると、その項目へのコメントを書ける。
   Claudeのページ版では共有の保存先（db）に入り、まさきさん・Claudeが読める。使えないときはこの端末に保存し、まとめてコピーできる。
   保存先：fb/<その人のid> = {nick, items:[{id, item, tab, mood, text, at, ver}]}（各自が自分の行だけ書く） */
const FB = {on:false, db:null, me:null, mine:{nick:'', items:[]}, all:[], ready:false, local:false};
const FBKEY = 'drumnavi-fb';
const MOOD = {good:'いいね', idea:'こうしてほしい', bad:'使いにくい', bug:'おかしい'};
const TABN = {nori:'ノリ', sound:'音', song:'構成', prac:'練習', make:'つくる'};
function fbLabel(el) {
  const fb = el.closest('[data-fb]'); if (fb) return fb.dataset.fb;
  const tabB = el.closest('#tabs button'); if (tabB) return 'タブ：' + tabB.textContent.trim();
  if (el.closest('#bPlay')) return '再生ボタン';
  if (el.closest('.tempo')) return 'テンポ（BPM）';
  if (el.closest('#bClick')) return 'クリックボタン';
  if (el.closest('#bNoDrum')) return 'ドラム抜きボタン';
  if (el.closest('#bKit')) return 'キットのボタン';
  if (el.closest('#bMenu')) return 'メニュー';
  if (el.closest('.vsw')) return '表示切替（ドラム譜／グリッド）';
  if (el.closest('#map')) return '構成マップ（譜面の下）';
  if (el.closest('#view')) return D.view === 'grid' ? 'グリッド表示' : 'ドラム譜';
  if (el.closest('.st-hd,.beats')) return '譜面の上の表示（セクション名・拍）';
  const sec = el.closest('#pane .sec'), h = sec && sec.querySelector('h3');
  const row = el.closest('.sl-row,.tg,.row2,.chips,.ed,.secl,.btns');
  let sub = '';
  if (row) { const l = row.querySelector('label,span'); sub = row.classList.contains('chips') ? (el.closest('button') ? el.closest('button').textContent.trim() : '') : (l ? l.textContent.trim().split('\n')[0] : ''); }
  if (row && row.classList.contains('ed')) sub = '16ステップの升目';
  if (row && row.classList.contains('btns') && el.closest('button')) sub = el.closest('button').textContent.trim();
  const base = (h ? h.textContent.trim() : (sec ? '項目' : '画面'));
  return sub ? `${base}：${sub.slice(0, 24)}` : base;
}
function fbItems() { return [...FB.all.flatMap(r => (r.items || []).map(i => Object.assign({nick:r.nick}, i)))].sort((a, b) => b.at - a.at); }
function fbBadge() { const n = fbItems().length, b = $('#bFb'); if (b) { b.textContent = FB.on ? 'コメント中' : 'コメント' + (n ? ` ${n}` : ''); b.setAttribute('aria-pressed', FB.on); } }
function fbMode(on) { FB.on = on; document.body.classList.toggle('fbmode', on); fbBadge(); if (on) toast('コメントしたい場所をタップしてください', '一覧', fbList); }
async function fbSave() {
  if (FB.db && FB.me) {
    try { await FB.db.collection('fb').doc(FB.me).set(FB.mine); return true; }
    catch (e) { FB.local = true; }
  }
  try { localStorage.setItem(FBKEY, JSON.stringify(FB.mine)); } catch (e) {}
  if (!FB.db) { FB.all = [FB.mine]; }
  return false;
}
function fbSheet(item) {
  const tab = TABN[D.tab] || '', prev = fbItems().filter(c => c.item === item);
  sheet('改善コメント', `<p class="hint">項目：<b id="fbItem"></b>（${esc(tab)}タブ表示中）</p>
    ${chips('fbm', Object.entries(MOOD), 'idea')}
    <textarea id="fbTx" rows="4" maxlength="600" placeholder="例：ハイハットの音が大きい／ここにボタンがほしい" style="width:100%;margin-top:8px;border-radius:10px;border:1px solid var(--line);background:var(--card);padding:8px;font-size:16px"></textarea>
    <input type="text" id="fbNick" maxlength="16" placeholder="名前（任意）" style="margin-top:6px">
    <div class="btns"><button class="btn pri" data-f="send">送る</button><button class="btn" data-f="list">みんなのコメントを見る</button></div>
    ${prev.length ? `<h3 class="hint">この項目へのコメント（${prev.length}）</h3><div id="fbPrev"></div>` : ''}`, async e => {
    if (e.type !== 'click') return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.closest('[data-ch=fbm]')) { $$('#gsB [data-ch=fbm] button').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
    if (b.dataset.f === 'list') return fbList();
    if (b.dataset.f === 'send') {
      const text = $('#fbTx').value.trim(); if (!text) { toast('コメントを書いてください'); return; }
      const mood = ($('#gsB [data-ch=fbm] [aria-pressed=true]') || {dataset:{v:'idea'}}).dataset.v;
      FB.mine.nick = $('#fbNick').value.trim() || FB.mine.nick || '';
      FB.mine.items.push({id:Date.now().toString(36), item, tab, mood, text, at:Date.now(), ver:VER, pat:patById(D.pat).n, kit:kit().n});
      b.disabled = true; const shared = await fbSave(); b.disabled = false;
      closeBS(); fbBadge(); toast(shared ? 'コメントを送りました。ありがとう！' : 'この端末に保存しました（一覧からコピーして送れます）');
    }
  });
  $('#fbItem').textContent = item; $('#fbNick').value = FB.mine.nick || '';
  const pv = $('#fbPrev'); if (pv) prev.forEach(c => pv.appendChild(fbCard(c)));
}
function fbCard(c) {
  const d = document.createElement('div'); d.className = 'fbc';
  const h = document.createElement('small'); h.textContent = `${MOOD[c.mood] || ''}・${c.item}・${c.nick || '名前なし'}・${new Date(c.at).toLocaleString('ja-JP', {month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit'})}`;
  const p = document.createElement('p'); p.textContent = c.text;
  d.append(h, p);
  if (FB.mine.items.some(i => i.id === c.id && i.at === c.at)) {
    const x = document.createElement('button'); x.className = 'btn dan'; x.textContent = '消す'; x.style.height = '30px';
    x.onclick = async () => { FB.mine.items = FB.mine.items.filter(i => i.id !== c.id); await fbSave(); fbBadge(); fbList(); };
    d.appendChild(x);
  }
  return d;
}
function fbText() { return fbItems().map(c => `・[${MOOD[c.mood]}] ${c.item}（${c.tab}タブ／${c.pat}／${c.kit}）${c.nick ? ' ' + c.nick : ''}\n  ${c.text}`).join('\n'); }
function fbList() {
  const items = fbItems();
  sheet(`みんなのコメント（${items.length}）`, `<p class="hint">${FB.db && !FB.local ? '共有の保存先に入っています。' : 'この端末だけに保存されています。下のボタンでコピーして送ってください。'}</p>
    <div class="btns"><button class="btn pri" data-f="copy">まとめてコピー</button><button class="btn" data-f="mode">${FB.on ? 'コメントモードを終わる' : 'コメントモードにする'}</button></div><div id="fbAll"></div>`, e => {
    if (e.type !== 'click') return; const b = e.target.closest('[data-f]'); if (!b) return;
    if (b.dataset.f === 'copy') { const t = fbText() || 'コメントなし'; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('コピーしました'), () => { const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'width:100%;height:160px'; $('#fbAll').prepend(ta); ta.select(); toast('選んでコピーしてください'); }); }
    if (b.dataset.f === 'mode') { closeBS(); fbMode(!FB.on); }
  });
  const box = $('#fbAll'); if (!items.length) box.textContent = 'まだコメントはありません。'; else items.forEach(c => box.appendChild(fbCard(c)));
}
function fbInit() {
  const st = document.createElement('style');
  st.textContent = `#bFb{height:32px;border-radius:999px;padding:0 12px;font-size:12px;font-weight:700;border:1px dashed var(--mc);color:var(--mc)}
  #bFb[aria-pressed=true]{background:var(--mc);color:#1b1408;border-style:solid}
  .testbar{background:#3a2e10;color:var(--mc);font-size:11px;text-align:center;padding:3px 8px}
  body.fbmode #stage,body.fbmode #pane .sec,body.fbmode .dock>*,body.fbmode #tabs button{outline:1px dashed #e0b34199;outline-offset:2px}
  .fbc{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:6px 0;background:var(--card)}.fbc small{color:var(--mute)}.fbc p{margin:4px 0 6px;white-space:pre-wrap}`;
  document.head.appendChild(st);
  const top = $('.top'), b = document.createElement('button'); b.id = 'bFb'; b.textContent = 'コメント'; b.setAttribute('aria-pressed', 'false');
  top.insertBefore(b, $('#bKit')); b.onclick = e => { e.stopPropagation(); fbMode(!FB.on); };
  b.addEventListener('contextmenu', e => { e.preventDefault(); fbList(); });
  const bar = document.createElement('div'); bar.className = 'testbar'; bar.textContent = 'テスト版：右上「コメント」→ 気になる場所をタップで、改善コメントを書けます';
  $('#app').insertBefore(bar, top); $('#app').style.gridTemplateRows = 'auto auto auto auto 1fr auto';
  // コメントモード中は、タップを横取りして「その場所へのコメント」を開く
  // スライダーなどは押した瞬間に値が変わるので、押した時点（pointerdown）で横取りする
  const skip = t => !FB.on || t.closest('#bFb,.bs,#scrim,#toast');
  document.addEventListener('pointerdown', e => { if (skip(e.target)) return; e.preventDefault(); e.stopPropagation(); FB.hit = Date.now(); fbSheet(fbLabel(e.target)); }, true);
  ['click', 'input', 'change'].forEach(n => document.addEventListener(n, e => { if (skip(e.target)) return; e.preventDefault(); e.stopPropagation(); if (n === 'click' && Date.now() - (FB.hit || 0) > 800) fbSheet(fbLabel(e.target)); }, true));
  try { const x = JSON.parse(localStorage.getItem(FBKEY) || 'null'); if (x && x.items) FB.mine = x; } catch (e) {}
  FB.all = [FB.mine]; fbBadge();
  (async () => {
    if (!window.claude || !window.claude.use) { FB.local = true; return; }
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) { FB.local = true; return; }
    try {
      if ((await user.can('data.write')) === false) { FB.local = true; return; }   // 閲覧だけの人は、この端末に保存→コピーで送る
      FB.me = await user.id(); if (!FB.me) { FB.local = true; return; } FB.db = db;
      db.collection('fb').onSnapshot(snap => {
        const rows = snap.docs.map(d => Object.assign({uid:d.id}, d.data() || {}));
        const mine = rows.find(r => r.uid === FB.me);
        if (mine) { FB.mine = {nick:mine.nick || '', items:mine.items || []}; }
        else if (!mine && FB.mine.items.length) fbSave();   // 前にこの端末で書いたぶんを共有へ
        FB.all = rows.filter(r => r.uid !== FB.me).concat([FB.mine]); fbBadge();
      }, () => { FB.local = true; });
    } catch (e) { FB.local = true; }
  })();
}
fbInit();
