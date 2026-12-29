// =====================================================
// GRÁFICAS 2D Y 3D (canvas propio, sin librerías)
// =====================================================
const GCOL = ['#ff7a1a', '#1f8fd1', '#2fa36b', '#b05cc8'];
function grCompile(src, vars) {
  const s = String(src ?? '').trim();
  if (!s) return null;
  let code;
  try { code = M.compile(prepF(s.replace(/^\s*[yz]\s*=/, ''))); } catch (e) { throw Error('«' + s + '»: ' + trErr(e)); }
  const sc = {};
  CONSTS.forEach(k => { if (!vars.includes(k[0])) sc[k[0]] = +k[3]; });
  sc.ans = ANS;
  return (x, y) => {
    sc.x = x; if (y !== undefined) sc.y = y;
    try { const v = code.evaluate(sc); return typeof v === 'number' ? v : (v && v.isComplex && Math.abs(v.im) < 1e-12 ? v.re : NaN); } catch (e) { return NaN; }
  };
}
function grHTML() {
  const G = S.gr, d3 = G.dim === '3d';
  let h = `<div class="seg sub">${[['2d', 'Gráfica 2D'], ['3d', 'Superficie 3D']].map(([k, l]) => `<button type="button" data-act="grdim" data-v="${k}" class="${G.dim === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (!d3) {
    h += `<h2>y = f(x)</h2><p class="hint">Hasta 4 funciones a la vez. Arrastra para moverte, pellizca o usa la rueda para acercar y toca la gráfica para leer un punto. Ángulos en radianes.</p>
    <div class="gfs">${G.f.map((v, i) => `<label class="fld gf"><span><i class="dot" style="background:${GCOL[i]}"></i>y${sub(i + 1)} =</span>${inp('gr.f.' + i, 'Función ' + (i + 1), 'wide', i ? 'opcional' : 'sin(x)')}</label>`).join('')}</div>
    <div class="row">${field('x desde', inp('gr.xa', 'x desde'), 'sm')}${field('x hasta', inp('gr.xb', 'x hasta'), 'sm')}</div>
    <div class="gbar"><button type="button" data-act="grfit">Ajustar vista</button><button type="button" data-act="grzoom" data-v="0.5" aria-label="Acercar">+</button><button type="button" data-act="grzoom" data-v="2" aria-label="Alejar">−</button></div>`;
  } else {
    h += `<h2>z = f(x, y)</h2><p class="hint">Arrastra con el dedo para girar la superficie y pellizca para acercar. Ángulos en radianes.</p>
    <div class="row">${field('z =', inp('gr.z', 'Función z de x e y', 'wide', 'sin(x)*cos(y)'), 'grow')}</div>
    <div class="row">${field('x, y entre −r y r; r =', inp('gr.r', 'Radio del dominio'), 'sm')}${field('Malla', sel('gr.n', 'Resolución de la malla', [['24', '24 × 24'], ['36', '36 × 36'], ['50', '50 × 50']], false), 'sm')}</div>
    <div class="gbar"><button type="button" data-act="grview" data-v="iso">Vista 3D</button><button type="button" data-act="grview" data-v="top">Desde arriba</button><button type="button" data-act="grview" data-v="side">De lado</button></div>`;
  }
  h += `<div class="gwrap"><canvas id="gcv" role="img" aria-label="${d3 ? 'Superficie en 3D' : 'Gráfica en 2D'}"></canvas><div id="gtip" class="gtip" hidden></div></div><p id="gmsg" class="hint"></p>`;
  return h;
}
const GV = { x0: -10, x1: 10, y0: -6, y1: 6, yaw: -0.75, pitch: 0.95, zoom: 1, trace: null, key: '' };
let gObs = null, gT = null;
function grFns() { return S.gr.f.map(s => grCompile(s, ['x'])); }
function grAutoY(fs) {
  const ys = [];
  fs.forEach(f => { if (!f) return; for (let k = 0; k <= 400; k++) { const y = f(GV.x0 + (GV.x1 - GV.x0) * k / 400); if (isFinite(y)) ys.push(y); } });
  if (!ys.length) { GV.y0 = -6; GV.y1 = 6; return; }
  ys.sort((a, b) => a - b);
  let lo = ys[Math.floor(ys.length * 0.03)], hi = ys[Math.ceil(ys.length * 0.97) - 1];
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.12;
  GV.y0 = lo - pad; GV.y1 = hi + pad;
}
function grSetX() {
  let a = -10, b = 10;
  try { a = numReal(S.gr.xa, 'x desde'); b = numReal(S.gr.xb, 'x hasta'); } catch (e) { /* valores por defecto */ }
  if (!(b > a)) { a = -10; b = 10; }
  GV.x0 = a; GV.x1 = b;
}
function canvasCtx(cv) {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const W = Math.max(200, r.width), H = Math.max(200, r.height);
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d');
  if (!g) return null;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, W, H };
}
const cssv = k => getComputedStyle(document.body).getPropertyValue(k).trim() || '#888';
function draw2d() {
  const cv = $('#gcv'); if (!cv) return;
  const C2 = canvasCtx(cv); if (!C2) return;
  const { g, W, H } = C2;
  let fs;
  try { fs = grFns(); $('#gmsg').textContent = ''; } catch (e) { $('#gmsg').textContent = e.message; fs = []; }
  const X = x => (x - GV.x0) / (GV.x1 - GV.x0) * W, Y = y => H - (y - GV.y0) / (GV.y1 - GV.y0) * H;
  g.clearRect(0, 0, W, H);
  g.font = '11px Inter,system-ui,sans-serif';
  const grid = cssv('--line'), txt = cssv('--muted'), ink = cssv('--ink');
  const tx = ticks(GV.x0, GV.x1, Math.max(4, Math.round(W / 70))), ty = ticks(GV.y0, GV.y1, Math.max(4, Math.round(H / 55)));
  g.strokeStyle = grid; g.lineWidth = 1; g.fillStyle = txt;
  const ax = Math.min(Math.max(X(0), 0), W), ay = Math.min(Math.max(Y(0), 0), H);
  tx.forEach(t => { const p = Math.round(X(t)) + 0.5; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, H); g.stroke(); if (t !== 0) g.fillText(fnum(t, 'auto'), p + 3, Math.min(H - 4, Math.max(12, ay + 13))); });
  ty.forEach(t => { const p = Math.round(Y(t)) + 0.5; g.beginPath(); g.moveTo(0, p); g.lineTo(W, p); g.stroke(); if (t !== 0) g.fillText(fnum(t, 'auto'), Math.min(W - 40, Math.max(3, ax + 4)), p - 3); });
  g.strokeStyle = ink; g.lineWidth = 1.4;
  if (GV.y0 < 0 && GV.y1 > 0) { g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke(); }
  if (GV.x0 < 0 && GV.x1 > 0) { g.beginPath(); g.moveTo(X(0), 0); g.lineTo(X(0), H); g.stroke(); }
  fs.forEach((f, i) => {
    if (!f) return;
    g.strokeStyle = GCOL[i]; g.lineWidth = 2.4; g.lineJoin = 'round';
    g.beginPath();
    let pen = false, py = null;
    const N = Math.round(W * 2);
    for (let k = 0; k <= N; k++) {
      const x = GV.x0 + (GV.x1 - GV.x0) * k / N, y = f(x), sy = Y(y);
      if (!isFinite(y) || Math.abs(sy) > 1e5 || (py !== null && Math.abs(sy - py) > H * 1.5)) { pen = false; py = isFinite(y) ? sy : null; continue; }
      if (pen) g.lineTo(X(x), sy); else { g.moveTo(X(x), sy); pen = true; }
      py = sy;
    }
    g.stroke();
  });
  const tip = $('#gtip');
  if (GV.trace && fs[GV.trace.i]) {
    const { i, x } = GV.trace, y = fs[i](x);
    if (isFinite(y)) {
      g.fillStyle = GCOL[i]; g.beginPath(); g.arc(X(x), Y(y), 5, 0, 7); g.fill();
      g.strokeStyle = GCOL[i]; g.setLineDash([4, 4]); g.lineWidth = 1; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), ay); g.stroke(); g.setLineDash([]);
      tip.hidden = false; tip.textContent = `y${sub(i + 1)}: x = ${fnum(x, 'auto')}, y = ${fnum(y, 'auto')}`;
    } else tip.hidden = true;
  } else tip.hidden = true;
}
// --- 3D ---
let G3 = null;
function grBuild3d() {
  G3 = null;
  let f;
  try { f = grCompile(S.gr.z, ['x', 'y']); if (!f) throw Error('Escribe z en función de x e y'); } catch (e) { $('#gmsg').textContent = e.message; return; }
  let r = 3; try { r = Math.abs(numReal(S.gr.r, 'r')) || 3; } catch (e) { /* por defecto */ }
  const n = +S.gr.n || 36, Z = [], all = [];
  for (let i = 0; i <= n; i++) { Z.push([]); for (let j = 0; j <= n; j++) { const z = f(-r + 2 * r * i / n, -r + 2 * r * j / n); Z[i].push(z); if (isFinite(z)) all.push(z); } }
  if (!all.length) { $('#gmsg').textContent = 'La función no da valores reales en ese dominio.'; return; }
  all.sort((a, b) => a - b);
  let lo = all[Math.floor(all.length * 0.01)], hi = all[Math.ceil(all.length * 0.99) - 1];
  if (hi - lo < 1e-12) { lo -= 1; hi += 1; }
  G3 = { n, r, Z, lo, hi };
  $('#gmsg').textContent = `z va de ${fnum(lo, 'auto')} a ${fnum(hi, 'auto')} en el dominio mostrado.`;
}
function heat(t) {
  // azul cielo → verde agua → naranja
  const s = [[31, 143, 209], [79, 179, 232], [120, 200, 170], [255, 190, 90], [255, 122, 26]];
  t = Math.min(1, Math.max(0, t)) * (s.length - 1);
  const k = Math.min(s.length - 2, Math.floor(t)), u = t - k;
  return s[k].map((c, j) => c + (s[k + 1][j] - c) * u);
}
function draw3d() {
  const cv = $('#gcv'); if (!cv) return;
  const C2 = canvasCtx(cv); if (!C2) return;
  const { g, W, H } = C2;
  g.clearRect(0, 0, W, H);
  if (!G3) return;
  const { n, Z, lo, hi } = G3;
  const cy = Math.cos(GV.yaw), sy = Math.sin(GV.yaw), cp = Math.cos(GV.pitch), sp = Math.sin(GV.pitch);
  const sc = Math.min(W, H) * 0.36 * GV.zoom, ox = W / 2, oy = H / 2 + H * 0.04;
  const P = (X, Y, Zz) => {
    const x1 = X * cy - Y * sy, y1 = X * sy + Y * cy;
    const depth = y1 * cp + Zz * sp, up = -y1 * sp + Zz * cp;
    return [ox + x1 * sc, oy - up * sc, depth];
  };
  const zn = z => ((Math.min(hi, Math.max(lo, z)) - lo) / (hi - lo)) * 1.4 - 0.7;
  const pts = Z.map((row, i) => row.map((z, j) => isFinite(z) ? P(-1 + 2 * i / n, -1 + 2 * j / n, zn(z)) : null));
  // caja y ejes
  const ink = cssv('--muted');
  g.strokeStyle = ink; g.globalAlpha = 0.35; g.lineWidth = 1;
  const B = [-1, 1], zb = [-0.7, 0.7];
  B.forEach(a => B.forEach(b => { const p = P(a, b, zb[0]), q = P(a, b, zb[1]); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }));
  zb.forEach(z => { const c = [P(-1, -1, z), P(1, -1, z), P(1, 1, z), P(-1, 1, z)]; g.beginPath(); c.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); });
  g.globalAlpha = 1;
  const quads = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const a = pts[i][j], b = pts[i + 1][j], c = pts[i + 1][j + 1], d = pts[i][j + 1];
    if (!a || !b || !c || !d) continue;
    const zm = (Z[i][j] + Z[i + 1][j] + Z[i + 1][j + 1] + Z[i][j + 1]) / 4;
    // sombreado simple por la pendiente
    const dzx = zn(Z[i + 1][j]) - zn(Z[i][j]), dzy = zn(Z[i][j + 1]) - zn(Z[i][j]), h = 2 / n;
    const nl = Math.hypot(dzx, dzy, h), shade = 0.62 + 0.38 * Math.abs((h - 0.5 * dzx - 0.5 * dzy) / nl);
    quads.push([(a[2] + b[2] + c[2] + d[2]) / 4, a, b, c, d, (zm - lo) / (hi - lo), shade]);
  }
  quads.sort((u, v) => v[0] - u[0]);
  g.lineWidth = 0.5;
  quads.forEach(([, a, b, c, d, t, sh]) => {
    const [r, gg, bb] = heat(t).map(v => Math.round(v * sh));
    g.fillStyle = `rgb(${r},${gg},${bb})`;
    g.strokeStyle = `rgba(0,0,0,0.18)`;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); g.stroke();
  });
  g.fillStyle = ink; g.font = '600 12px Inter,system-ui,sans-serif';
  const lx = P(1.18, 0, -0.7), ly = P(0, 1.18, -0.7), lz = P(-1, -1, 0.85);
  g.fillText('x', lx[0], lx[1]); g.fillText('y', ly[0], ly[1]); g.fillText('z', lz[0], lz[1]);
}
function grDraw() { if (S.gr.dim === '3d') draw3d(); else draw2d(); }
function initGraph() {
  const cv = $('#gcv'); if (!cv) return;
  if (S.gr.dim === '3d') grBuild3d(); else { grSetX(); try { grAutoY(grFns()); } catch (e) { /* mensaje al dibujar */ } }
  GV.trace = null;
  if (gObs) gObs.disconnect();
  gObs = new ResizeObserver(() => grDraw());
  gObs.observe(cv);
  grDraw();
  // gestos: arrastrar, pellizcar, rueda, tocar
  const ptrs = new Map();
  let moved = 0, pinch0 = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (ptrs.size === 2) { const [p, q] = [...ptrs.values()]; pinch0 = { d: Math.hypot(p[0] - q[0], p[1] - q[1]), v: { ...GV } }; } });
  cv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    const old = ptrs.get(e.pointerId), dx = e.clientX - old[0], dy = e.clientY - old[1];
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    moved += Math.abs(dx) + Math.abs(dy);
    const R = cv.getBoundingClientRect();
    if (ptrs.size === 2 && pinch0) {
      const [p, q] = [...ptrs.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), f = pinch0.d / Math.max(10, d);
      if (S.gr.dim === '3d') GV.zoom = Math.min(4, Math.max(0.3, pinch0.v.zoom / f));
      else { const cx = (pinch0.v.x0 + pinch0.v.x1) / 2, cyv = (pinch0.v.y0 + pinch0.v.y1) / 2, wx = (pinch0.v.x1 - pinch0.v.x0) * f / 2, wy = (pinch0.v.y1 - pinch0.v.y0) * f / 2; GV.x0 = cx - wx; GV.x1 = cx + wx; GV.y0 = cyv - wy; GV.y1 = cyv + wy; }
    } else if (ptrs.size === 1) {
      if (S.gr.dim === '3d') { GV.yaw += dx * 0.01; GV.pitch = Math.min(1.55, Math.max(-0.2, GV.pitch + dy * 0.008)); }
      else { const ux = (GV.x1 - GV.x0) / R.width * dx, uy = (GV.y1 - GV.y0) / R.height * dy; GV.x0 -= ux; GV.x1 -= ux; GV.y0 += uy; GV.y1 += uy; }
    }
    grDraw();
  });
  const up = e => {
    const was = ptrs.has(e.pointerId);
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch0 = null;
    if (was && moved < 6 && S.gr.dim !== '3d' && e.type === 'pointerup') {
      const R = cv.getBoundingClientRect(), x = GV.x0 + (e.clientX - R.left) / R.width * (GV.x1 - GV.x0), yy = GV.y1 - (e.clientY - R.top) / R.height * (GV.y1 - GV.y0);
      let best = null;
      try { grFns().forEach((f, i) => { if (!f) return; const y = f(x); if (isFinite(y) && (!best || Math.abs(y - yy) < best.d)) best = { i, d: Math.abs(y - yy) }; }); } catch (err) { /* nada */ }
      GV.trace = best ? { i: best.i, x } : null;
      grDraw();
    }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const f = Math.exp(e.deltaY * 0.0015);
    if (S.gr.dim === '3d') GV.zoom = Math.min(4, Math.max(0.3, GV.zoom / f));
    else grZoom(f);
    grDraw();
  }, { passive: false });
}
function grZoom(f) {
  const cx = (GV.x0 + GV.x1) / 2, cyv = (GV.y0 + GV.y1) / 2;
  GV.x0 = cx - (cx - GV.x0) * f; GV.x1 = cx + (GV.x1 - cx) * f; GV.y0 = cyv - (cyv - GV.y0) * f; GV.y1 = cyv + (GV.y1 - cyv) * f;
}
ACT.grdim = b => { S.gr.dim = b.dataset.v; save(); renderPro(); };
ACT.grfit = () => { grSetX(); try { grAutoY(grFns()); } catch (e) { /* nada */ } GV.trace = null; grDraw(); };
ACT.grzoom = b => { grZoom(+b.dataset.v); grDraw(); };
ACT.grview = b => {
  const v = b.dataset.v;
  if (v === 'top') { GV.yaw = 0; GV.pitch = 1.55; } else if (v === 'side') { GV.yaw = 0; GV.pitch = 0.05; } else { GV.yaw = -0.75; GV.pitch = 0.95; }
  GV.zoom = 1; grDraw();
};
function grInput(p) {
  if (!/^gr\./.test(p)) return;
  clearTimeout(gT);
  gT = setTimeout(() => {
    if (S.gr.dim === '3d') { grBuild3d(); draw3d(); }
    else { if (p === 'gr.xa' || p === 'gr.xb') { grSetX(); } try { grAutoY(grFns()); } catch (e) { /* nada */ } draw2d(); }
  }, 350);
}
