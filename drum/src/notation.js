/* ===== ドラム譜（1小節表示）とグリッド表示 =====
   1小節だけを決まった場所に描き、再生中は中身だけを差し替える（画面はスクロールしない）。
   簡易版：手（上向きの棒）と足（下向きの棒）の2声。休符は手のほうだけ描く。 */
const NY = {crash:44, cow:44, hat:49, hatL:49, hatO:49, ride:54, bell:54, tomH:59, tomM:64, snare:69, gs:69, rim:69, clap:69, brush:69, tomF:79, kick:89, pedal:99};
const XH = new Set(['crash', 'cow', 'hat', 'hatL', 'hatO', 'ride', 'rim', 'pedal']);
const LOWV = new Set(['kick', 'pedal']);
const SVH = 136, ST0 = 54;
function scoreSVG(bar, W = 360) {
  const bpb = bar.bpb, L = 38, R = 10, inner = W - L - R, x = b => L + 10 + b / bpb * (inner - 18);
  const o = [];
  for (let i = 0; i < 5; i++) o.push(`<line x1="4" x2="${W - R}" y1="${ST0 + i * 10}" y2="${ST0 + i * 10}" class="sl"/>`);
  o.push(`<rect x="9" y="${ST0 + 10}" width="3.5" height="20" class="ink"/><rect x="15" y="${ST0 + 10}" width="3.5" height="20" class="ink"/>`);
  o.push(`<text x="27" y="${ST0 + 18}" class="ts">${bpb}</text><text x="27" y="${ST0 + 38}" class="ts">4</text>`);
  o.push(`<line x1="${W - R}" x2="${W - R}" y1="${ST0}" y2="${ST0 + 40}" class="bl"/>`);
  for (let b = 0; b < bpb; b++) o.push(`<text x="${x(b)}" y="${SVH - 2}" class="cnt">${b + 1}</text>`);
  // 声部ごとに、同じ位置の音をまとめる
  const voice = up => {
    const m = new Map();
    for (const [b, k, v] of bar.ev) {
      if (LOWV.has(k) === up || NY[k] == null) continue;
      const q = Math.round(b * 12) / 12; if (!m.has(q)) m.set(q, []);
      const arr = m.get(q); if (!arr.some(n => n.k === k)) arr.push({k, v});
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  };
  for (const up of [true, false]) {
    const vs = voice(up);
    for (let bt = 0; bt < bpb; bt++) {
      const g = vs.filter(([p]) => p >= bt - 1e-6 && p < bt + 1 - 1e-6);
      if (!g.length) { if (up) o.push(rest(x(bt + .5) - 4, 4)); continue; }
      const tw = g.map(([p]) => Math.round((p - bt) * 12));
      const tri = tw.every(t => t % 4 === 0) && tw.some(t => t % 6 !== 0);
      if (up && g[0][0] > bt + 1e-6) { const gap = g[0][0] - bt; o.push(rest(x(bt) + 2, tri ? 8 : gap >= .74 ? 8 : gap >= .49 ? 8 : 16)); }
      const notes = g.map(([p, hs], i) => {
        const nx = i + 1 < g.length ? g[i + 1][0] : bt + 1, gap = nx - p;
        const bm = gap >= .99 ? 0 : tri ? 1 : gap >= .49 ? 1 : 2;
        const ys = hs.map(h => NY[h.k]);
        return {p, hs, gap, bm, dot:!tri && Math.abs(gap - .75) < .01, top:Math.min(...ys), bot:Math.max(...ys)};
      });
      const beamY = up ? Math.min(...notes.map(n => n.top)) - 27 : Math.max(...notes.map(n => n.bot)) + 27;
      const sx = n => up ? x(n.p) + 4.6 : x(n.p) - 4.6;
      for (const n of notes) {
        const X = x(n.p);
        for (const h of n.hs) o.push(head(X, NY[h.k], h.k, h.v));
        o.push(`<line x1="${sx(n)}" x2="${sx(n)}" y1="${up ? n.bot : n.top}" y2="${beamY}" class="stem"/>`);
        if (n.dot) o.push(`<circle cx="${X + 9}" cy="${(up ? n.bot : n.top) - 2}" r="1.6" class="ink"/>`);
        const acc = n.hs.some(h => h.v >= .97 && h.k !== 'crash'), op = n.hs.some(h => h.k === 'hatO');
        let ay = up ? beamY - 7 : beamY + 12;
        if (op) { o.push(`<circle cx="${X}" cy="${ay}" r="3" class="op"/>`); ay += up ? -9 : 9; }
        if (acc && up) o.push(`<path d="M${X - 4} ${ay - 3}L${X + 4} ${ay}L${X - 4} ${ay + 3}" class="acc"/>`);
      }
      // 連桁（はた）
      const by = (k) => up ? beamY + k * 6 : beamY - 3.5 - k * 6;
      if (notes.length > 1) {
        const a = sx(notes[0]), z = sx(notes[notes.length - 1]);
        o.push(`<rect x="${a}" y="${by(0)}" width="${z - a}" height="3.5" class="ink"/>`);
        notes.forEach((n, i) => {
          if (n.bm < 2) return;
          const nb = notes[i + 1];
          if (nb && nb.bm >= 2) o.push(`<rect x="${sx(n)}" y="${by(1)}" width="${sx(nb) - sx(n)}" height="3.5" class="ink"/>`);
          else if (!(i > 0 && notes[i - 1].bm >= 2)) { const s = i === notes.length - 1 ? -7 : 7; o.push(`<rect x="${Math.min(sx(n), sx(n) + s)}" y="${by(1)}" width="7" height="3.5" class="ink"/>`); }
        });
        if (tri) o.push(`<text x="${(a + z) / 2}" y="${up ? beamY - 4 : beamY + 13}" class="tri">3</text>`);
      } else {
        const n = notes[0];
        for (let k = 0; k < n.bm; k++) { const X = sx(n), Y = up ? beamY + k * 7 : beamY - k * 7; o.push(`<path d="M${X} ${Y}q8 ${up ? 7 : -7} 6 ${up ? 16 : -16}" class="flag"/>`); }
      }
    }
  }
  o.push(`<rect id="cur" x="0" y="${ST0 - 26}" width="2.5" height="${SVH - ST0 + 18}" rx="1" class="cur" style="transform:translateX(${x(0) - 1}px)"/>`);
  return `<svg viewBox="0 0 ${W} ${SVH}" class="score" data-l="${x(0)}" data-r="${x(bpb)}" role="img" aria-label="ドラム譜">${o.join('')}</svg>`;
}
function head(X, Y, k, v) {
  let s = '';
  if (Y <= ST0 - 10 || Y >= ST0 + 50) s += `<line x1="${X - 8}" x2="${X + 8}" y1="${Y <= ST0 - 10 ? ST0 - 10 : Y}" y2="${Y <= ST0 - 10 ? ST0 - 10 : Y}" class="sl"/>`;
  if (k === 'bell') s += `<path d="M${X} ${Y - 5}L${X + 5} ${Y}L${X} ${Y + 5}L${X - 5} ${Y}Z" class="ink"/>`;
  else if (XH.has(k)) s += `<path d="M${X - 4} ${Y - 4}L${X + 4} ${Y + 4}M${X + 4} ${Y - 4}L${X - 4} ${Y + 4}" class="xh"/>` + (k === 'crash' || k === 'rim' ? `<circle cx="${X}" cy="${Y}" r="5.5" class="ring"/>` : '');
  else s += `<ellipse cx="${X}" cy="${Y}" rx="5.2" ry="3.7" transform="rotate(-20 ${X} ${Y})" class="${k === 'gs' ? 'gh' : 'ink'}"/>`;
  if (k === 'gs') s += `<text x="${X - 9}" y="${Y + 4}" class="par">(</text><text x="${X + 6}" y="${Y + 4}" class="par">)</text>`;
  return s;
}
// 休符（4分・8分・16分）
function rest(X, v) {
  const y = ST0 + 12;
  if (v === 4) return `<path d="M${X + 1} ${y - 12}l6 7-5 5 6 7c-5-2-8 0-4 5" class="rs"/>`;
  const dots = v === 16 ? 2 : 1; let s = `<path d="M${X + 8} ${y - 6}l-5 18" class="rs"/>`;
  for (let i = 0; i < dots; i++) s += `<circle cx="${X + 3 - i * 2}" cy="${y - 5 + i * 7}" r="2.3" class="ink"/><path d="M${X + 3 - i * 2} ${y - 3 + i * 7}q3 1 ${5 - i * 0} -3" class="rs"/>`;
  return s;
}
// グリッド表示（光る升目）
function gridHTML(bar) {
  const bpb = bar.bpb;
  const tri = bar.ev.length && bar.ev.every(e => Math.abs(e[0] * 3 - Math.round(e[0] * 3)) < 1e-6) && bar.ev.some(e => Math.abs(e[0] * 4 - Math.round(e[0] * 4)) > 1e-6);
  const per = tri ? 3 : 4, n = bpb * per;
  const kinds = [...new Set(bar.ev.map(e => e[1]))];
  const order = ['crash', 'cow', 'ride', 'bell', 'hatO', 'hatL', 'hat', 'tomH', 'tomM', 'snare', 'rim', 'clap', 'brush', 'gs', 'tomF', 'kick', 'pedal'];
  kinds.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  if (!kinds.length) return `<div class="gv empty">${bar.x && bar.x.k === 'self' ? 'あなたのソロ！（クリックだけ鳴ります）' : bar.x && bar.x.k === 'break' ? 'ブレイク（音を止める）' : '音なし'}</div>`;
  const rows = kinds.map(k => {
    const cells = Array(n).fill(0);
    for (const e of bar.ev) if (e[1] === k) { const i = Math.round(e[0] * per); if (i < n) cells[i] = Math.max(cells[i], e[2] >= .95 ? 2 : 1); }
    return `<div class="gr"><span>${KN[k] || k}</span>${cells.map((c, i) => `<i class="${c === 2 ? 'a' : c ? 'o' : ''}${i % per === 0 ? ' bt' : ''}" data-i="${i}"></i>`).join('')}</div>`;
  }).join('');
  return `<div class="gv" style="--n:${n}" data-per="${per}">${rows}</div>`;
}
