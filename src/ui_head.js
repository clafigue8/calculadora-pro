// ===== Interfaz =====
const KEY = 'calcpro-v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

function metDefaults() {
  const o = {};
  METHODS.forEach(m => {
    const v = {};
    m.fields.forEach(f => {
      if (f.t === 'pts') { v.P = f.d.map(r => r.slice()); v.np = String(f.d.length); }
      else if (f.t === 'aug') { v.A = f.d.map(r => r.slice()); v.n = String(f.d.length); }
      else v[f.k] = f.d;
    });
    o[m.id] = v;
  });
  return o;
}
const DEF = {
  skin: { theme: 'grafito', c: {} },
  mode: 'normal', tab: 'ec', ang: 'deg', fmt: 'auto', cpx: 'rect', fixd: 4,
  expr: '', tree: null, exact: true, ans: '0', mem: '0', hist: [],
  gr: { dim: '2d', f: ['sin(x)', 'x^2/4', '', ''], xa: '-10', xb: '10', z: 'sin(x)*cos(y)', r: '3', n: '36' },
  fis: { id: 'gamma', v: {} },
  ec: {
    sub: 'poly', poly: { deg: '3', c: ['1', '-6', '11', '-6'] },
    sys: { n: '3', A: [['2', '1', '-1', '8'], ['-3', '-1', '2', '-11'], ['-2', '1', '2', '-3']] },
    fx: { f: 'x^3 - 2x - 5', a: '-10', b: '10' }
  },
  mat: {
    A: { r: '3', c: '3', v: [['2', '-1', '0'], ['-1', '2', '-1'], ['0', '-1', '2']] },
    B: { r: '3', c: '3', v: [['1', '0', '2'], ['0', '3', '1'], ['4', '1', '0']] },
    k: '2', p: '2', t: 'A', x: 'A', y: 'B', names: ['A', 'B'], expr: 'A·B + 2B'
  },
  met: { id: 'bis', dec: '6', v: metDefaults() },
  cir: loadCirEx('mdc')
};
function merge(d, s) {
  if (s === undefined || s === null) return d;
  if (typeof d !== 'object' || d === null || Array.isArray(d)) {
    if (Array.isArray(d)) return Array.isArray(s) ? s : d;
    return typeof s === typeof d || (typeof d === 'string' && typeof s === 'number') ? s : d;
  }
  if (typeof s !== 'object' || Array.isArray(s)) return d;
  const o = { ...d };
  for (const k in s) o[k] = k in d ? merge(d[k], s[k]) : s[k];
  return o;
}
let S;
let svT;
function save() {
  clearTimeout(svT);
  svT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sin almacenamiento */ } }, 250);
}
function getP(p) { return p.split('.').reduce((o, k) => o == null ? undefined : o[k], S); }
function setP(p, val) {
  const ks = p.split('.');
  let o = S;
  for (let i = 0; i < ks.length - 1; i++) {
    const k = ks[i];
    if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {};
    o = o[k];
  }
  o[ks[ks.length - 1]] = val;
}

// ---------- utilidades de formularios ----------
const TI = 'autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"';
const fid = p => 'f-' + p.replace(/\./g, '-');
function inp(p, al, cls = '', ph = '') {
  return `<input id="${fid(p)}" data-p="${p}" aria-label="${esc(al)}" ${TI} class="${cls}" placeholder="${esc(ph)}" value="${esc(getP(p) ?? '')}">`;
}
function sel(p, al, opts, re) {
  const v = String(getP(p));
  return `<select id="${fid(p)}" data-p="${p}" aria-label="${esc(al)}"${re ? ' data-re="1"' : ''}>${opts.map(([k, l]) => `<option value="${esc(k)}"${String(k) === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
}
const field = (label, html, cls = '') => `<label class="fld ${cls}"><span>${label}</span>${html}</label>`;
function fitGrid(p, r, c, fill) {
  let A = (getP(p) || []).slice(0, r).map(row => (row || []).slice(0, c));
  while (A.length < r) A.push([]);
  A.forEach(row => { while (row.length < c) row.push(fill); });
  setP(p, A);
}
function fitAug(p, n) {
  let A = (getP(p) || []).slice(0, n).map(row => {
    row = row || [];
    const b = row.length ? row[row.length - 1] : '0';
    const a = row.slice(0, Math.max(0, row.length - 1)).slice(0, n);
    while (a.length < n) a.push('0');
    return [...a, b];
  });
  while (A.length < n) A.push([...Array(n).fill('0'), '0']);
  setP(p, A);
}
function augGrid(p, n) {
  fitAug(p, n);
  let h = `<div class="scroll"><table class="grid"><thead><tr><th></th>${range(1, n).map(j => `<th>x${sub(j)}</th>`).join('')}<th class="bc">b</th></tr></thead><tbody>`;
  for (let i = 0; i < n; i++) {
    h += `<tr><th>${i + 1}</th>${range(0, n).map(j => `<td${j === n ? ' class="bc"' : ''}>${inp(`${p}.${i}.${j}`, j < n ? `a${i + 1},${j + 1}` : `b${i + 1}`, 'cell')}</td>`).join('')}</tr>`;
  }
  return h + '</tbody></table></div>';
}
function matGrid(p, r, c) {
  fitGrid(p, r, c, '0');
  let h = '<div class="scroll"><table class="grid mxg"><tbody>';
  for (let i = 0; i < r; i++) h += `<tr>${range(0, c - 1).map(j => `<td>${inp(`${p}.${i}.${j}`, `fila ${i + 1}, columna ${j + 1}`, 'cell')}</td>`).join('')}</tr>`;
  return h + '</tbody></table></div>';
}
function ptsGrid(p, n) {
  fitGrid(p, n, 2, '');
  let h = '<div class="scroll"><table class="grid pts"><thead><tr><th>i</th><th>x</th><th>y</th></tr></thead><tbody>';
  for (let i = 0; i < n; i++) h += `<tr><th>${i}</th><td>${inp(`${p}.${i}.0`, 'x' + i, 'cell')}</td><td>${inp(`${p}.${i}.1`, 'y' + i, 'cell')}</td></tr>`;
  return h + '</tbody></table></div>';
}

// ---------- salidas ----------
function table(cols, rows) {
  return `<div class="scroll"><table class="num"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function mxOut(R, f = p => fc(p)) {
  return `<div class="scroll"><table class="mx"><tbody>${R.map(r => `<tr>${r.map(c => `<td>${esc(f(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const resHTML = res => res && res.length ? `<div class="res">${res.map(([k, v], i) => `<div class="kv${i === 0 ? ' big' : ''}"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : '';
const notesHTML = n => n && n.length ? `<ul class="notes">${n.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
let PEND = [], plotN = 0;
function plotDiv(cfg) { const id = 'pl' + (++plotN); PEND.push([id, cfg]); return `<div class="plot" id="${id}" role="img" aria-label="Gráfica"></div>`; }
function run(fn) {
  const o = $('#out');
  PEND = [];
  try { o.innerHTML = fn(); PEND.forEach(([id, cfg]) => setPlot(id, cfg)); }
  catch (e) { o.innerHTML = `<p class="err">${esc(trErr(e))}</p>`; }
  PEND = [];
  o.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
}

// ---------- gráficas SVG ----------
const plots = new Map();
const plotObs = new ResizeObserver(es => es.forEach(e => drawPlot(e.target)));
function prunePlots() { plots.forEach((_, el) => { if (!el.isConnected) { plotObs.unobserve(el); plots.delete(el); } }); }
function setPlot(id, cfg) { prunePlots(); const el = document.getElementById(id); if (!el) return; plots.set(el, cfg); plotObs.observe(el); drawPlot(el); }
function ticks(lo, hi, n = 5) {
  const span = hi - lo, raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw)));
  const st = [1, 2, 5, 10].map(k => k * p).find(s => span / s <= n + 1) || p * 10;
  const out = [];
  for (let t = Math.ceil(lo / st) * st; t <= hi + st * 1e-9; t += st) out.push(Math.abs(t) < st * 1e-9 ? 0 : t);
  return out;
}
function drawPlot(el) {
  const cfg = plots.get(el);
  if (!cfg || !el.isConnected) return;
  const W = el.clientWidth || 600, H = Math.round(Math.min(300, Math.max(200, W * 0.55)));
  const [x0, x1] = cfg.x;
  const series = [], dots = (cfg.dots || []).slice(), pts = (cfg.pts || []).slice();
  const sample = f => { const out = []; const N = 300; for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N; let y; try { y = f(x); } catch (e) { y = NaN; } out.push([x, y]); } return out; };
  if (cfg.fn) series.push({ p: sample(cfg.fn), c: cfg.line ? 'ex' : 'fn' });
  if (cfg.fn2) series.push({ p: sample(cfg.fn2), c: 'ex' });
  if (cfg.line) series.push({ p: cfg.line, c: 'fn' });
  let ys = [];
  series.forEach(s => s.p.forEach(q => { if (isFinite(q[1])) ys.push(q[1]); }));
  dots.concat(pts).forEach(q => { if (isFinite(q[1])) ys.push(q[1]); });
  ys.sort((a, b) => a - b);
  let y0 = ys.length ? ys[Math.floor(ys.length * 0.02)] : -1, y1 = ys.length ? ys[Math.ceil(ys.length * 0.98) - 1] : 1;
  dots.concat(pts).forEach(q => { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
  if (cfg.area || cfg.fn) { y0 = Math.min(y0, 0); y1 = Math.max(y1, 0); }
  if (!(y1 > y0)) { y0 -= 1; y1 += 1; }
  const pad = (y1 - y0) * 0.08; y0 -= pad; y1 += pad;
  const L = 52, R = 12, T = 12, B = 28;
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => T + (y1 - y) / (y1 - y0) * (H - T - B);
  const lab = t => esc(fsig(t, 4).replace(/^-/, '−'));
  let g = '';
  ticks(x0, x1, W < 420 ? 4 : 6).forEach(t => { g += `<line class="gr" x1="${X(t)}" x2="${X(t)}" y1="${T}" y2="${H - B}"/><text x="${X(t)}" y="${H - 8}" text-anchor="middle">${lab(t)}</text>`; });
  ticks(y0, y1, 5).forEach(t => { g += `<line class="gr" x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end">${lab(t)}</text>`; });
  if (y0 < 0 && y1 > 0) g += `<line class="ax" x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}"/>`;
  if (x0 < 0 && x1 > 0) g += `<line class="ax" x1="${X(0)}" x2="${X(0)}" y1="${T}" y2="${H - B}"/>`;
  const clip = y => Math.max(T - 40, Math.min(H - B + 40, Y(y)));
  if (cfg.area && cfg.pts) {
    const P = cfg.pts;
    g += `<path class="area" d="M${X(P[0][0])},${Y(0)} ${P.map(q => `L${X(q[0])},${clip(q[1])}`).join(' ')} L${X(P[P.length - 1][0])},${Y(0)}Z"/>`;
  }
  series.forEach(s => {
    let d = '', pen = false;
    s.p.forEach(([x, y], i) => {
      if (!isFinite(y) || (i && Math.abs(y - s.p[i - 1][1]) > (y1 - y0) * 3)) { pen = false; if (!isFinite(y)) return; }
      d += (pen ? 'L' : 'M') + X(x).toFixed(1) + ',' + clip(y).toFixed(1) + ' ';
      pen = true;
    });
    g += `<path class="${s.c}" d="${d}"/>`;
  });
  pts.forEach(([x, y]) => { g += `<circle class="pt" cx="${X(x)}" cy="${Y(y)}" r="4.5"/>`; });
  dots.forEach(([x, y]) => { if (isFinite(y)) g += `<circle class="dot" cx="${X(x)}" cy="${Y(y)}" r="6"/>`; });
  if (cfg.line) cfg.line.forEach(([x, y]) => { if (isFinite(y)) g += `<circle class="pt" cx="${X(x)}" cy="${clip(y)}" r="3.5"/>`; });
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
