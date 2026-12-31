// =====================================================
// MIS DATOS: archivo .cpro, común con la calculadora física
// formato "calculadora-pro" versión 1 (ver firmware main/cpro.h)
// =====================================================
const CPRO_KNOWN = ['formato', 'version', 'origen', 'ajustes', 'variables', 'historial', 'matrices', 'documentos', 'web'];
let CPRO_UNDO = null;

// --- árbol del editor → texto lineal que entiende el aparato ---
const LIN_FN = v => v.replace(/^(sin|cos|tan)(h?)⁻¹\($/, 'a$1$2(').replace(/^√\($/, 'sqrt(').replace(/^∛\($/, 'cbrt(');
function linJoin(o, t) {
  if (!t) return o;
  if (/[0-9.]$/.test(o) && /^e/.test(t)) return o + '*' + t;
  if (/(^|[^a-z])(e|pi)$/.test(o) && /^[0-9.]/.test(t)) return o + '*' + t;
  return o + t;
}
const simpleLin = s => /^-?[0-9.]+$|^[a-zA-Z]+$/.test(s);
function toLin(row) {
  let o = '';
  for (const n of row || []) {
    let t;
    if (n.t === 'c') {
      const v = n.v;
      if (v === '#M') t = 'M';
      else if (v[0] === '#' && v.length > 1) { const k = CONSTMAP[v.slice(1)]; t = k ? '(' + k[3].replace(/e/, 'E') + ')' : '?'; }
      else t = { '×': '*', '÷': '/', '−': '-', '∠': '@', 'π': 'pi', 'ℯ': 'e', '∞': 'inf', ' mod ': ' mod ' }[v] ?? LIN_FN(v);
    } else if (n.t === 'frac') {
      const a = toLin(n.n), b = toLin(n.d);
      t = '(' + (simpleLin(a) ? a : '(' + a + ')') + '/' + (simpleLin(b) ? b : '(' + b + ')') + ')';
    } else if (n.t === 'pow') { const e = toLin(n.e); t = '^' + (/^[0-9]+$|^[a-zA-Z]$/.test(e) ? e : '(' + e + ')'); }
    else if (n.t === 'sqrt') t = 'sqrt(' + toLin(n.a) + ')';
    else if (n.t === 'root') t = '(' + toLin(n.a) + ')^(1/(' + toLin(n.n) + '))';
    else if (n.t === 'abs') t = 'abs(' + toLin(n.a) + ')';
    else if (n.t === 'int' || n.t === 'sum' || n.t === 'prod') t = (n.t === 'int' ? 'integral' : n.t) + '(' + toLin(n.f) + ',' + toLin(n.lo) + ',' + toLin(n.hi) + (vOr(n) !== 'x' ? ',' + vOr(n) : '') + ')';
    // con x se escribe como antes; con otra letra, derv(f,y) y derv(f,y,punto)
    else if (n.t === 'der') t = vOr(n) === 'x' ? 'der(' + toLin(n.f) + ')' : 'derv(' + toLin(n.f) + ',' + vOr(n) + ')';
    else if (n.t === 'dera') t = vOr(n) === 'x' ? 'der(' + toLin(n.f) + ',' + toLin(n.at) + ')' : 'derv(' + toLin(n.f) + ',' + vOr(n) + ',' + toLin(n.at) + ')';
    else if (n.t === 'lim') t = 'lim(' + toLin(n.f) + ',' + toLin(n.to) + (vOr(n) !== 'x' ? ',' + vOr(n) : '') + ')';
    else t = '';
    o = linJoin(o, t);
  }
  if (row && row.length === 1 && row[0].t === 'frac' && o[0] === '(' && o.endsWith(')')) o = o.slice(1, -1);
  return o;
}

// --- texto lineal del aparato → árbol del editor ---
const LIN_NAMES = { asin: 'sin⁻¹(', acos: 'cos⁻¹(', atan: 'tan⁻¹(', asinh: 'sinh⁻¹(', acosh: 'cosh⁻¹(', atanh: 'tanh⁻¹(', sqrt: '√(', cbrt: '∛(' };
function linToRow(s) {
  s = String(s ?? '');
  const out = [];
  let i = 0;
  const numRow = txt => {
    const m = txt.match(/^(\d*\.?\d*)(?:[eE]([+-]?\d+))?$/);
    const r = [...m[1]].map(NC);
    if (m[2] !== undefined) r.push(NC('×'), NC('1'), NC('0'), { t: 'pow', e: [...m[2].replace(/^\+/, '')].map(c => NC(c === '-' ? '−' : c)) });
    return r;
  };
  while (i < s.length) {
    const ch = s[i], rest = s.slice(i);
    let m;
    if (/\s/.test(ch)) { i++; continue; }
    if ((m = rest.match(/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/))) { out.push(...numRow(m[0])); i += m[0].length; continue; }
    if ((m = rest.match(/^[a-zA-Z_]\w*/))) {
      const w = m[0];
      i += w.length;
      if (s[i] === '(' && ['integral', 'sum', 'prod', 'der', 'derv', 'lim'].includes(w)) {
        let d = 0, j = i;
        const cuts = [];
        for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')') { d--; if (d === 0) break; } else if (s[j] === ',' && d === 1) cuts.push(j); }
        const parts = [i, ...cuts].map((c, k) => s.slice(c + 1, k < cuts.length ? cuts[k] : j)).map(linToRow);
        const vr = p => p && p.length === 1 && p[0].t === 'c' && VARS.includes(p[0].v) ? [p[0]] : null;
        const W = p => vr(p) || XW();
        const nd = w === 'integral' || w === 'sum' || w === 'prod' ? (parts.length === 3 || (parts.length === 4 && vr(parts[3])) ? { t: w === 'integral' ? 'int' : w, w: W(parts[3]), f: parts[0], lo: parts[1], hi: parts[2] } : null)
          : w === 'der' ? (parts.length === 1 ? { t: 'der', w: XW(), f: parts[0] } : parts.length === 2 ? { t: 'dera', w: XW(), f: parts[0], at: parts[1] } : null)
          : w === 'derv' ? (parts.length === 2 && vr(parts[1]) ? { t: 'der', w: W(parts[1]), f: parts[0] } : parts.length === 3 && vr(parts[1]) ? { t: 'dera', w: W(parts[1]), f: parts[0], at: parts[2] } : null)
          : (parts.length === 2 || (parts.length === 3 && vr(parts[2])) ? { t: 'lim', w: W(parts[2]), f: parts[0], to: parts[1] } : null);
        if (nd && j < s.length) { out.push(nd); i = j + 1; continue; }
      }
      if (s[i] === '(' && !['i', 'j', 'e', 'pi', 'M', 'Ans', 'x'].includes(w)) { out.push(NC(LIN_NAMES[w] || w + '(')); i++; continue; }
      if (w === 'pi') out.push(NC('π'));
      else if (w === 'e') out.push(NC('ℯ'));
      else if (w === 'i' || w === 'j') out.push(NC('i'));
      else if (w === 'Ans' || w === 'ans') out.push(NC('Ans'));
      else if (w === 'M') out.push(NC('#M'));
      else if (w === 'inf') out.push(NC('∞'));
      else if (w === 'mod') out.push(NC(' mod '));
      else out.push(...[...w].map(NC));
      continue;
    }
    if (ch === '^') {
      i++;
      let inner = '';
      if (s[i] === '(') {
        let d = 0, j = i;
        for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')') { d--; if (d === 0) break; } }
        inner = s.slice(i + 1, j); i = j + 1;
      } else if ((m = s.slice(i).match(/^-?(\d+\.?\d*|[a-zA-Z_]\w*)/))) { inner = m[0]; i += m[0].length; }
      out.push({ t: 'pow', e: linToRow(inner) });
      continue;
    }
    out.push(NC({ '*': '×', '/': '÷', '-': '−', '@': '∠', '°': '' }[ch] ?? ch));
    i++;
  }
  return out.filter(n => n.t !== 'c' || n.v !== '');
}

// --- números ---
const cNum = x => { const r = Math.abs(x) < 1e-300 ? 0 : x; return +(+r).toPrecision(15); };
const cproPair = v => { const c = toC(v); return [cNum(c[0]), cNum(c[1])]; };
function cellStr(re, im) {
  const one = x => {
    const r = rat(x, 1000);
    if (r && Math.abs(r[0] / r[1] - x) <= 1e-12 * Math.max(1, Math.abs(x))) return r[1] === 1 ? String(r[0]) : r[0] + '/' + r[1];
    return String(cNum(x));
  };
  if (!im) return one(re);
  const b = one(Math.abs(im)), bi = b === '1' ? 'i' : (b.includes('/') ? '(' + b + ')' : b) + 'i';
  if (!re) return (im < 0 ? '-' : '') + bi;
  return one(re) + (im < 0 ? '-' : '+') + bi;
}
const pairVal = p => {
  if (typeof p === 'number') return p;
  if (Array.isArray(p) && p.length === 2 && p.every(x => typeof x === 'number' && isFinite(x))) return p[1] ? M.complex(p[0], p[1]) : p[0];
  throw Error('número no válido');
};

// --- exportar ---
function cproBuild() {
  const extra = S.cproExtra || {};
  const o = {};
  o.formato = 'calculadora-pro';
  o.version = 1;
  o.origen = 'web';
  o.ajustes = { grados: S.ang === 'deg', fraccion: !!S.exact, polar: S.cpx === 'polar', ...(extra.ajustes || {}) };
  const val = s => { try { return cproPair(M.evaluate(String(s || '0'))); } catch (e) { return [0, 0]; } };
  o.variables = { Ans: val(S.ans), M: val(S.mem), ...(extra.variables || {}) };
  o.historial = [...(S.hist || [])].reverse().map(h => {
    const tree = h.tree || rowFromText(h.e || '');
    return { expr: toLin(tree), resultado: String(h.r ?? ''), arbol: tree };
  });
  o.matrices = {};
  const exact = {};
  for (const nm of mNames()) {
    const m = S.mat[nm], r = +m.r, c = +m.c;
    const rows = [], txt = [];
    for (let i = 0; i < r; i++) {
      const row = [], trow = [];
      for (let j = 0; j < c; j++) {
        const s = String((m.v[i] || [])[j] ?? '0');
        let p;
        try { p = numIn(s, nm); } catch (e) { throw Error('La matriz ' + nm + ' tiene una casilla que no entiendo: «' + s + '»'); }
        const q = [cNum(p[0]), cNum(p[1])];
        row.push(q[1] ? q : q[0]); trow.push(s);
      }
      rows.push(row); txt.push(trow);
    }
    o.matrices[nm] = rows; exact[nm] = txt;
  }
  o.documentos = (S.cproDocs || []).map(d => ({ ...d }));
  o.web = { ...((extra.web && typeof extra.web === 'object') ? extra.web : {}), ajustes: { complejos: S.cpx, formato: S.fmt, decimales: S.fixd }, matrices: exact };
  for (const k in (S.cproResto || {})) if (!(k in o)) o[k] = S.cproResto[k];
  return o;
}
const cproName = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `calculadora-pro-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.cpro`; };
function cproMsg(t, bad) { const e = $('#cpmsg'); if (e) { e.textContent = t; e.classList.toggle('bad', !!bad); } }
let CPRO_DL = null;
try { if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(d => { CPRO_DL = d; }).catch(() => {}); } catch (e) { /* fuera de Claude */ }
function cproExport() {
  let txt;
  try { txt = JSON.stringify(cproBuild(), null, 1); } catch (e) { cproMsg(e.message, true); return; }
  const name = cproName();
  $('#cptext').value = txt;
  const blob = new Blob([txt], { type: 'application/json' });
  const download = () => {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      cproMsg('Listo: se descargó ' + name + '. Si no aparece, copia el texto de abajo.');
    } catch (e) { cproMsg('No pude guardar el archivo aquí. Copia el texto de abajo.', true); }
  };
  if (CPRO_DL) { // dentro de Claude: el visor guarda el archivo
    const n2 = name + '.json';
    CPRO_DL.save({ filename: n2, data: txt })
      .then(() => cproMsg('Listo: se guardó ' + n2 + '. Para la calculadora física, cámbiale el nombre a ' + name + '.'))
      .catch(e => cproMsg(e && e.code === 'declined' ? 'Cancelaste el guardado. Tus datos siguen aquí.' : 'No pude guardar el archivo aquí. Copia el texto de abajo.', !(e && e.code === 'declined')));
    return;
  }
  let file = null;
  try { file = new File([blob], name, { type: 'application/json' }); } catch (e) { /* sin File */ }
  if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: name })
      .then(() => cproMsg('Listo: compartiste ' + name + '.'))
      .catch(e => { if (e && e.name === 'AbortError') cproMsg('Cancelaste el envío. Tus datos siguen aquí.'); else download(); });
  } else download();
}
function cproCopy() {
  const t = $('#cptext');
  if (!t.value) { try { t.value = JSON.stringify(cproBuild(), null, 1); } catch (e) { cproMsg(e.message, true); return; } }
  const ok = () => cproMsg('Copié el texto .cpro.');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(ok).catch(() => { t.select(); try { document.execCommand('copy'); ok(); } catch (e) { cproMsg('Selecciona el texto y cópialo.', true); } });
  else { t.select(); try { document.execCommand('copy'); ok(); } catch (e) { cproMsg('Selecciona el texto y cópialo.', true); } }
}

// --- importar ---
function cproApply(txt) {
  let o;
  try { o = JSON.parse(String(txt).replace(/^\uFEFF/, '')); } catch (e) { throw Error('Ese archivo no es un .cpro: no es JSON válido.'); }
  if (!o || typeof o !== 'object' || o.formato !== 'calculadora-pro') throw Error('Ese archivo no es de la Calculadora pro (falta "formato": "calculadora-pro").');
  if (typeof o.version === 'number' && o.version > 1) throw Error('Ese archivo es de una versión más nueva (' + o.version + '). Actualiza la calculadora.');
  const OLD = S, T = JSON.parse(JSON.stringify(S));
  const extra = { ajustes: {}, variables: {} };
  const cnt = { h: 0, m: 0, d: 0 };
  let ansV = null;
  S = T; // los ángulos y la memoria del archivo valen mientras se lee
  try {
  if (o.ajustes && typeof o.ajustes === 'object') {
    const a = o.ajustes;
    if (typeof a.grados === 'boolean') T.ang = a.grados ? 'deg' : 'rad';
    if (typeof a.fraccion === 'boolean') T.exact = a.fraccion;
    if (typeof a.polar === 'boolean') T.cpx = a.polar ? 'polar' : (T.cpx === 'polar' ? 'rect' : T.cpx);
    for (const k in a) if (!['grados', 'fraccion', 'polar'].includes(k)) extra.ajustes[k] = a[k];
  }
  if (o.variables && typeof o.variables === 'object') {
    const v = o.variables;
    if ('Ans' in v) { ansV = pairVal(v.Ans); T.ans = vstr(ansV); }
    if ('M' in v) T.mem = vstr(pairVal(v.M));
    for (const k in v) if (!['Ans', 'M'].includes(k)) extra.variables[k] = v[k];
  }
  if (Array.isArray(o.historial)) {
    const sc = scope();
    T.hist = o.historial.filter(h => h && typeof h === 'object').map(h => {
      const tree = Array.isArray(h.arbol) && h.arbol.length ? h.arbol : linToRow(h.expr);
      const r = String(h.resultado ?? '');
      let v = null;
      try {
        if (r && !/error|^x|^=|Verdadero|Falso/i.test(r)) {
          const val = M.evaluate(prep(serRow(linToRow(r))), sc);
          if (typeof val === 'number' || (val && val.isComplex)) v = vstr(val);
        }
      } catch (e) { v = null; }
      return { tree, r, v };
    }).reverse().slice(0, 60);
    cnt.h = T.hist.length;
  }
  if (o.matrices && typeof o.matrices === 'object') {
    const ex = (o.web && o.web.matrices) || {};
    const names = [];
    for (const nm of Object.keys(o.matrices).filter(n => MLET.includes(n)).sort()) {
      const g = o.matrices[nm];
      if (!Array.isArray(g) || !g.length || !Array.isArray(g[0])) throw Error('La matriz ' + nm + ' del archivo no tiene filas.');
      const r = g.length, c = g[0].length;
      if (r > 8 || c > 8 || !c || g.some(row => !Array.isArray(row) || row.length !== c)) throw Error('La matriz ' + nm + ' del archivo no es rectangular o pasa de 8×8.');
      const v = g.map((row, i) => row.map((cell, j) => {
        const p = toC(pairVal(cell));
        const s = ex[nm] && ex[nm][i] && ex[nm][i][j];
        if (typeof s === 'string') {
          try { const q = numIn(s); if (Math.abs(q[0] - p[0]) <= 1e-9 * Math.max(1, Math.abs(p[0])) && Math.abs(q[1] - p[1]) <= 1e-9 * Math.max(1, Math.abs(p[1]))) return s; } catch (e) { /* usa el número */ }
        }
        return cellStr(p[0], p[1]);
      }));
      T.mat[nm] = { r: String(r), c: String(c), v };
      names.push(nm);
    }
    for (const nm of 'AB') if (names.length < 2 && !names.includes(nm)) { names.push(nm); if (!T.mat[nm]) T.mat[nm] = { r: '2', c: '2', v: [['0', '0'], ['0', '0']] }; }
    T.mat.names = names.sort((a, b) => MLET.indexOf(a) - MLET.indexOf(b));
    for (const k of ['x', 'y', 't']) if (!names.includes(T.mat[k])) T.mat[k] = k === 'y' ? names[1] : names[0];
    cnt.m = Object.keys(o.matrices).filter(n => MLET.includes(n)).length;
  }
  if (Array.isArray(o.documentos)) {
    T.cproDocs = o.documentos.filter(d => d && typeof d === 'object').map(d => ({ ...d, nombre: String(d.nombre ?? 'Sin nombre'), texto: String(d.texto ?? '') }));
    cnt.d = T.cproDocs.length;
  }
  if (o.web && typeof o.web === 'object') {
    const wa = o.web.ajustes || {};
    if (['rect', 'j', 'polar'].includes(wa.complejos) && (wa.complejos === 'polar') === (T.cpx === 'polar')) T.cpx = wa.complejos;
    if (['auto', 'sci', 'eng', 'fix'].includes(wa.formato)) T.fmt = wa.formato;
    if (Number.isInteger(wa.decimales) && wa.decimales >= 0 && wa.decimales <= 12) T.fixd = wa.decimales;
    const w = { ...o.web }; delete w.matrices; delete w.ajustes; if (Object.keys(w).length) extra.web = w;
  }
  T.cproExtra = extra;
  T.cproResto = {};
  for (const k in o) if (!CPRO_KNOWN.includes(k)) T.cproResto[k] = o[k];
  } catch (e) { S = OLD; throw e; }
  CPRO_UNDO = JSON.stringify(OLD);
  if (ansV !== null) { ANS = ansV; S.ansk = vkeep(ansV); S.ansd = false; }
  save();
  cproRefresh();
  const de = o.origen === 'aparato' ? ' de la calculadora física' : '';
  return `Importé${de}: ${cnt.h} ${cnt.h === 1 ? 'cálculo' : 'cálculos'}, ${cnt.m} ${cnt.m === 1 ? 'matriz' : 'matrices'} y ${cnt.d} ${cnt.d === 1 ? 'documento' : 'documentos'}.`;
}
function cproRefresh() {
  try { renderInd(); renderHist(); } catch (e) { /* aún sin pantalla */ }
  try { if (S.mode === 'pro') renderPro(); } catch (e) { /* sin modo pro */ }
  renderDocs();
  const u = $('#cpundo'); if (u) u.hidden = !CPRO_UNDO;
}
function cproImportText(txt) {
  try { cproMsg(cproApply(txt)); } catch (e) { cproMsg(e.message, true); }
}
function cproUndo() {
  if (!CPRO_UNDO) return;
  S = JSON.parse(CPRO_UNDO); CPRO_UNDO = null;
  loadAns();
  save(); cproRefresh();
  cproMsg('Volví a tus datos de antes de importar.');
}
function renderDocs() {
  const L = $('#cpdocs');
  if (!L) return;
  const docs = S.cproDocs || [];
  L.innerHTML = '';
  if (!docs.length) return;
  const h = document.createElement('p'); h.className = 'cpsub'; h.textContent = 'Documentos importados';
  L.appendChild(h);
  docs.forEach(d => {
    const det = document.createElement('details');
    const s = document.createElement('summary'); s.textContent = d.nombre;
    const p = document.createElement('pre'); p.textContent = d.texto;
    det.append(s, p); L.appendChild(det);
  });
}

// --- QR: la calculadora física muestra la sesión como QR ---
let JSQR_P = null;
function loadJsQR() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  if (!JSQR_P) JSQR_P = new Promise((ok, no) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
    sc.onload = () => window.jsQR ? ok(window.jsQR) : no(Error('sin lector'));
    sc.onerror = () => { JSQR_P = null; no(Error('No pude cargar el lector de QR. Revisa tu conexión.')); };
    document.head.appendChild(sc);
  });
  return JSQR_P;
}
function qrText(code) {
  if (code.binaryData && code.binaryData.length) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(code.binaryData)); } catch (e) { /* usa data */ }
  }
  return code.data;
}
function qrFromImageData(id) {
  const code = window.jsQR(id.data, id.width, id.height, { inversionAttempts: 'attemptBoth' });
  return code ? qrText(code) : null;
}
async function qrFromFile(f) {
  await loadJsQR();
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(Error('No pude abrir esa foto.')); im.src = url; });
    for (const max of [1600, 1000, 2400]) {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, cv.width, cv.height);
      const t = qrFromImageData(cx.getImageData(0, 0, cv.width, cv.height));
      if (t) return t;
    }
    throw Error('No encontré un QR en esa foto. Prueba con una más cerca y derecha.');
  } finally { URL.revokeObjectURL(url); }
}
let QRS = null;
function qrStop() {
  if (QRS) { QRS.stop = true; if (QRS.stream) QRS.stream.getTracks().forEach(t => t.stop()); QRS = null; }
  const b = $('#cpqrbox'); if (b) b.hidden = true;
}
async function qrCamera() {
  qrStop();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { cproMsg('Este navegador no deja usar la cámara aquí. Usa «Foto del QR».', true); return; }
  try { await loadJsQR(); } catch (e) { cproMsg(e.message, true); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); } catch (e) {
    cproMsg('No pude abrir la cámara. Dale permiso, o usa «Foto del QR» con una captura del QR.', true); return;
  }
  const st = QRS = { stream, stop: false };
  const box = $('#cpqrbox'), v = $('#cpvid');
  box.hidden = false;
  v.srcObject = stream; v.setAttribute('playsinline', ''); v.muted = true;
  try { await v.play(); } catch (e) { /* algunos navegadores ya reproducen */ }
  cproMsg('Apunta la cámara al QR de la calculadora física.');
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const tick = () => {
    if (st.stop) return;
    if (!document.body.classList.contains('mopen')) { qrStop(); return; }
    if (v.readyState >= 2 && v.videoWidth) {
      const k = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight));
      cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
      cx.drawImage(v, 0, 0, cv.width, cv.height);
      const t = qrFromImageData(cx.getImageData(0, 0, cv.width, cv.height));
      if (t) { qrStop(); cproImportText(t); return; }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function bootCpro() {
  const box = $('#cpro');
  if (!box) return;
  renderDocs();
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-cp]');
    if (!b) return;
    const a = b.dataset.cp;
    if (a === 'exp') cproExport();
    else if (a === 'imp') { const f = $('#cpfile'); f.value = ''; f.click(); }
    else if (a === 'qrcam') qrCamera();
    else if (a === 'qrfoto') { const f = $('#cpqrfile'); f.value = ''; f.click(); }
    else if (a === 'qrstop') { qrStop(); cproMsg(''); }
    else if (a === 'undo') cproUndo();
    else if (a === 'copy') cproCopy();
    else if (a === 'paste') cproImportText($('#cptext').value);
  });
  $('#cpfile').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => cproImportText(rd.result);
    rd.onerror = () => cproMsg('No pude leer ese archivo.', true);
    rd.readAsText(f);
  });
  $('#cpqrfile').addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    cproMsg('Buscando el QR en la foto…');
    try { cproImportText(await qrFromFile(f)); } catch (err) { cproMsg(err.message, true); }
  });
}
