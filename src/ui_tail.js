// =====================================================
// MODO PRO
// =====================================================
const ACT = {};
const out = '<div id="out" class="out" aria-live="polite"></div>';
const FN_HELP = '<p class="hint">Escribe con x: potencias con ^ (x^2), multiplicación implícita (3x), sqrt(), exp() o e^x, ln (natural), log (base 10), sin, cos y tan en radianes, pi.</p>';

function ecHTML() {
  const s = S.ec.sub;
  let h = `<div class="seg sub">${[['poly', 'Polinomio'], ['sys', 'Sistema lineal'], ['fx', 'f(x) = 0']].map(([k, l]) => `<button type="button" data-act="ecsub" data-v="${k}" class="${s === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (s === 'poly') {
    const P = S.ec.poly, d = +P.deg;
    if (P.c.length !== d + 1) {
      const old = P.c, L = old.length - 1;
      P.c = range(0, d).map(i => { const pw = d - i, k = L - pw; return k >= 0 ? old[k] : (i === 0 ? '1' : '0'); });
    }
    h += `<h2>Raíces de un polinomio</h2><p class="hint">aₙxⁿ + … + a₁x + a₀ = 0. Da todas las raíces, reales y complejas. Los coeficientes aceptan fracciones, raíces y complejos (2+3i).</p>
    <div class="row">${field('Grado', sel('ec.poly.deg', 'Grado', range(1, 8).map(n => [n, n]), true), 'sm')}</div>
    <div class="coefs">${P.c.map((v, i) => { const pw = d - i; return field(pw === 0 ? 'a₀ (independiente)' : 'a' + sub(pw) + ' · x' + (pw > 1 ? sup(pw) : ''), inp(`ec.poly.c.${i}`, 'Coeficiente de x a la ' + pw, 'cell')); }).join('')}</div>
    <button type="button" class="go" data-act="poly">Resolver</button>${out}`;
  } else if (s === 'sys') {
    const n = +S.ec.sys.n;
    h += `<h2>Sistema de ecuaciones lineales</h2><p class="hint">Cada fila es una ecuación a·x₁ + … = b. Acepta complejos y fasores (10∠30), útil para circuitos en AC.</p>
    <div class="row">${field('Incógnitas', sel('ec.sys.n', 'Número de incógnitas', range(2, 8).map(k => [k, k + ' × ' + k]), true), 'sm')}</div>
    ${augGrid('ec.sys.A', n)}<button type="button" class="go" data-act="sys">Resolver</button>${out}`;
  } else {
    h += `<h2>Resolver f(x) = 0</h2><p class="hint">Busca todas las raíces reales en el intervalo. Puedes escribir una igualdad como x^2 = 2.</p>${FN_HELP}
    <div class="row">${field('Ecuación', inp('ec.fx.f', 'Ecuación', 'wide'), 'grow')}</div>
    <div class="row">${field('Desde a', inp('ec.fx.a', 'Desde'), 'sm')}${field('Hasta b', inp('ec.fx.b', 'Hasta'), 'sm')}</div>
    <button type="button" class="go" data-act="fx">Buscar raíces</button>${out}`;
  }
  return h;
}
ACT.ecsub = b => { S.ec.sub = b.dataset.v; save(); renderPro(); };
ACT.poly = () => run(() => {
  const P = S.ec.poly, d = +P.deg;
  const c = P.c.map((s, i) => numIn(String(s).trim() === '' ? '0' : s, 'Coeficiente de x' + sup(d - i)));
  if (C.abs(c[0]) === 0) throw Error(`El coeficiente de x${sup(d)} no puede ser 0 (baja el grado)`);
  const r = polyRoots(c);
  const res = r.map((z, i) => ['x' + sub(i + 1), fc(z)]);
  const chk = Math.max(...r.map(z => C.abs(polyEval(c, z))));
  const notes = [`Comprobación: |P(x)| máximo en las raíces = ${fnum(chk, 'sci')}`];
  if (d === 2) {
    const D = C.sub(C.mul(c[1], c[1]), C.sc(C.mul(c[0], c[2]), 4));
    notes.unshift('Discriminante Δ = b² − 4ac = ' + fc(D, 'rect') + (isReal(D) ? (D[0] > 0 ? ': dos raíces reales distintas.' : D[0] === 0 ? ': una raíz real doble.' : ': dos raíces complejas conjugadas.') : ''));
  }
  let pl = '';
  if (c.every(isReal)) {
    const re = r.filter(z => z[1] === 0).map(z => z[0]);
    const xr = re.length ? rangeOf(re, 0.4) : [-5, 5];
    const cr = c.map(z => z[0]);
    pl = plotDiv({ fn: x => cr.reduce((s, k) => s * x + k, 0), x: xr, dots: re.map(x => [x, 0]) });
  }
  return resHTML(res) + pl + notesHTML(notes);
});
ACT.sys = () => run(() => {
  const { n, A, b } = readAug(S.ec.sys);
  const s = solveLin(A, b);
  const d = MX.det(A);
  if (s.type === 'one') return resHTML(s.x.map((x, i) => [xn(i), fc(x)])) + notesHTML(['Solución única. det(A) = ' + fc(d)]);
  if (s.type === 'none') return `<p class="warn">El sistema es incompatible: no tiene solución.</p>` + mxOut(s.R);
  return `<p class="warn">El sistema tiene infinitas soluciones.</p>` + notesHTML(paramText(s.R, s.piv, n, xn)) + '<h3>Forma escalonada reducida</h3>' + mxOut(s.R);
});
ACT.fx = () => run(() => {
  const f = fx(S.ec.fx.f, 'la ecuación');
  let a = numReal(S.ec.fx.a, 'a'), b = numReal(S.ec.fx.b, 'b');
  if (a > b) [a, b] = [b, a];
  if (a === b) throw Error('El intervalo necesita a < b');
  const r = realRoots(f, a, b);
  const pl = plotDiv({ fn: f, x: [a, b], dots: r.map(x => [x, 0]) });
  if (!r.length) return `<p class="warn">No encontré raíces reales entre ${esc(fnum(a, 'auto'))} y ${esc(fnum(b, 'auto'))}.</p>` + pl;
  return resHTML(r.map((x, i) => ['x' + sub(i + 1), fnum(x, 'auto')])) + pl + notesHTML([`${r.length} ${r.length === 1 ? 'raíz encontrada' : 'raíces encontradas'} en [${fnum(a, 'auto')}, ${fnum(b, 'auto')}].`]);
});

// ---------- matrices ----------
let LASTM = null;
const MLET = 'ABCDEFGH';
const mNames = () => {
  let n = (Array.isArray(S.mat.names) ? S.mat.names : ['A', 'B']).filter(x => MLET.includes(x) && S.mat[x]);
  if (n.length < 2) n = ['A', 'B'];
  return n;
};
function matHTML() {
  const names = mNames();
  if (!names.includes(S.mat.t)) S.mat.t = names[0];
  const ed = (nm, k) => {
    const m = S.mat[nm];
    const del = k >= 2 && k === names.length - 1 ? `<button type="button" data-act="mdel">Quitar ${nm}</button>` : '';
    return `<div class="med"><div class="mh"><h3>Matriz ${nm}</h3>${field('Filas', sel(`mat.${nm}.r`, 'Filas de ' + nm, range(1, 8).map(k => [k, k]), true), 'xs')}${field('Columnas', sel(`mat.${nm}.c`, 'Columnas de ' + nm, range(1, 8).map(k => [k, k]), true), 'xs')}</div>
    ${matGrid(`mat.${nm}.v`, +m.r, +m.c)}<div class="mini"><button type="button" data-act="mfill" data-m="${nm}" data-v="0">Ceros</button><button type="button" data-act="mfill" data-m="${nm}" data-v="I">Identidad</button>${del}</div></div>`;
  };
  const nx = MLET[names.length];
  const addB = nx ? `<button type="button" class="madd" data-act="madd">+ Agregar matriz ${nx}</button>` : `<p class="hint">Llegaste al máximo de 8 matrices (A a H).</p>`;
  if (!names.includes(S.mat.x)) S.mat.x = names[0];
  if (!names.includes(S.mat.y)) S.mat.y = names.find(n => n !== S.mat.x) || names[0];
  if (!names.includes(S.mat.t)) S.mat.t = names[0];
  const X1 = S.mat.x, Y1 = S.mat.y;
  const bin = [['add', `${X1} + ${Y1}`], ['sub', `${X1} − ${Y1}`], ['mul', `${X1} · ${Y1}`], ['bxa', `${Y1} · ${X1}`], ['solve', `Resolver ${X1}·X = ${Y1}`]];
  const un = [['det', 'Determinante'], ['inv', 'Inversa'], ['T', 'Transpuesta'], ['rank', 'Rango'], ['rref', 'Escalonada (RREF)'], ['tr', 'Traza'], ['pow', 'Potencia'], ['k', 'Por escalar k'], ['eig', 'Valores propios']];
  const chips = ['·', '+', '−', '(', ')', 'ᵀ', '⁻¹', '²', 'I', 'det(', 'inv(', 'tr(', ...names];
  return `<h2>Matrices</h2><p class="hint">Las celdas aceptan fracciones (1/3), raíces, complejos (2−3i) y fasores (5∠30). Puedes tener hasta 8 matrices, de la A a la H.</p>
  <div class="mats">${names.map(ed).join('')}</div>${addB}
  <div class="ops"><h3>Escribe una operación</h3>
  <p class="hint">Combina las matrices como en papel: A·B + C⁻¹ − 2D, Aᵀ·C, (A + B)², det(A)·C, A − 3I. También vale escribir A^T, A^-1 y A*B.</p>
  <div class="mini">${inp('mat.expr', 'Operación con matrices', 'mexpr', 'A·B + C⁻¹ − 2D')}<button type="button" class="go" data-act="mexpr">Calcular</button></div>
  <div class="mini chips">${chips.map(c => `<button type="button" data-act="mins" data-v="${esc(c)}">${esc(c)}</button>`).join('')}<button type="button" data-act="mins" data-v="⌫" aria-label="Borrar el último símbolo">⌫</button></div>
  <h3>Con dos matrices</h3><div class="row">${field('Primera', sel('mat.x', 'Primera matriz', names.map(n => [n, n]), 1), 'xs')}${field('Segunda', sel('mat.y', 'Segunda matriz', names.map(n => [n, n]), 1), 'xs')}</div>
  <div class="btns">${bin.map(([k, l]) => `<button type="button" data-act="mop" data-v="${k}">${esc(l)}</button>`).join('')}<button type="button" data-act="swap">Intercambiar ${X1} ↔ ${Y1}</button></div>
  <h3>Con una matriz</h3><div class="row">${field('Aplicar a', sel('mat.t', 'Matriz', names.map(n => [n, n])), 'xs')}${field('Escalar k', inp('mat.k', 'Escalar k'), 'xs')}${field('Potencia n', inp('mat.p', 'Potencia n'), 'xs')}</div>
  <div class="btns">${un.map(([k, l]) => `<button type="button" data-act="mop" data-v="${k}">${l}</button>`).join('')}</div></div>${out}`;
}
function readMat(nm) {
  const m = S.mat[nm];
  if (!m || !mNames().includes(nm)) throw Error(`La matriz ${nm} no existe todavía; agrégala con «+ Agregar matriz»`);
  fitGrid(`mat.${nm}.v`, +m.r, +m.c, '0');
  return m.v.map((r, i) => r.map((s, j) => numIn(String(s).trim() === '' ? '0' : s, `${nm}(${i + 1},${j + 1})`)));
}
function mxRes(R, title) {
  LASTM = R;
  return `<h3>${esc(title)}</h3>${mxOut(R)}<div class="mini">${mNames().map(n => `<button type="button" data-act="muse" data-v="${n}">Usar como ${n}</button>`).join('')}</div>`;
}
ACT.mop = b => run(() => {
  const op = b.dataset.v, t = S.mat.t;
  if (['add', 'sub', 'mul', 'bxa', 'solve'].includes(op)) {
    const x = S.mat.x || 'A', y = S.mat.y || 'B';
    const A = readMat(x), B = readMat(y);
    if (op === 'add') return mxRes(MX.add(A, B), `${x} + ${y}`);
    if (op === 'sub') return mxRes(MX.add(A, B, -1), `${x} − ${y}`);
    if (op === 'mul') return mxRes(MX.mul(A, B), `${x} · ${y}`);
    if (op === 'bxa') return mxRes(MX.mul(B, A), `${y} · ${x}`);
    MX.sq(A);
    if (A.length !== B.length) throw Error(`${y} debe tener tantas filas como ${x}`);
    const { R, rank } = rref(A.map((r, i) => [...r, ...B[i]]), A.length);
    if (rank < A.length) throw Error(`${x} es singular: el sistema no tiene solución única`);
    return mxRes(R.map(r => r.slice(A.length)), `X = ${x}⁻¹ · ${y}`);
  }
  const X = readMat(t);
  if (op === 'det') { const d = MX.det(X); return resHTML([[`det(${t})`, fc(d)]]) + notesHTML([C.abs(d) === 0 ? 'La matriz es singular: no tiene inversa.' : 'La matriz es invertible.']); }
  if (op === 'inv') return mxRes(MX.inv(X), t + '⁻¹');
  if (op === 'T') return mxRes(MX.T(X), t + 'ᵀ');
  if (op === 'rank') return resHTML([[`rango(${t})`, String(rref(X).rank)]]);
  if (op === 'rref') return mxRes(rref(X).R, `RREF(${t})`);
  if (op === 'tr') return resHTML([[`traza(${t})`, fc(MX.trace(X))]]);
  if (op === 'pow') { const p = numReal(S.mat.p, 'Potencia n'); return mxRes(MX.pow(X, p), t + sup(p)); }
  if (op === 'k') { const k = numIn(S.mat.k, 'Escalar k'); return mxRes(MX.scale(X, k), 'k · ' + t); }
  const E = MX.eig(X);
  return `<h3>Valores y vectores propios de ${t}</h3>` + table(['', 'λ', 'Vector propio'], E.map((o, i) => [String(i + 1), fc(o.val), o.vec ? '[' + o.vec.map(p => fc(p)).join(', ') + ']' : '—'])) + notesHTML(['Cada vector está escalado para que su componente más grande valga 1.']);
});
ACT.mexpr = () => run(() => {
  const src = String(S.mat.expr || '').trim();
  const cache = {};
  let big = 1;
  const r = MXE.evaluate(src, nm => cache[nm] || (cache[nm] = readMat(nm), cache[nm].forEach(f => f.forEach(c => { big = Math.max(big, C.abs(c)); })), cache[nm]));
  // limpia residuos de redondeo (p. ej. A·A⁻¹ − I da 2×10⁻¹⁶ en vez de 0)
  const tol = 1e-12 * big, cl = c => [Math.abs(c[0]) < tol ? 0 : c[0], Math.abs(c[1]) < tol ? 0 : c[1]];
  if (r.t === 's') return resHTML([[src, fc(cl(r.v))]]);
  return mxRes(r.v.map(f => f.map(cl)), src);
});
ACT.mins = b => {
  const el = $('#' + fid('mat.expr'));
  let v = String(S.mat.expr || '');
  const c = b.dataset.v;
  if (c === '⌫') {
    const st = el ? el.selectionStart ?? v.length : v.length;
    v = v.slice(0, Math.max(0, st - 1)) + v.slice(st);
    S.mat.expr = v; save(); if (el) { el.value = v; el.setSelectionRange(Math.max(0, st - 1), Math.max(0, st - 1)); }
    return;
  }
  const ins = '·+−'.includes(c) ? ' ' + c + ' ' : c;
  const st = el && el.selectionStart != null ? el.selectionStart : v.length, en = el && el.selectionEnd != null ? el.selectionEnd : v.length;
  v = v.slice(0, st) + ins + v.slice(en);
  S.mat.expr = v; save();
  if (el) { el.value = v; const q = st + ins.length; el.setSelectionRange(q, q); }
};
ACT.madd = () => {
  const names = mNames(), nx = MLET[names.length];
  if (!nx) return;
  if (!S.mat[nx]) S.mat[nx] = { r: '3', c: '3', v: [['0', '0', '0'], ['0', '0', '0'], ['0', '0', '0']] };
  S.mat.names = [...names, nx]; save(); renderPro();
};
ACT.mdel = () => {
  const names = mNames();
  if (names.length <= 2) return;
  S.mat.names = names.slice(0, -1); save(); renderPro();
};
ACT.mfill = b => { const m = S.mat[b.dataset.m]; const r = +m.r, c = +m.c; m.v = range(0, r - 1).map(i => range(0, c - 1).map(j => b.dataset.v === 'I' && i === j ? '1' : '0')); save(); renderPro(); };
ACT.muse = b => { if (!LASTM) return; S.mat[b.dataset.v] = { r: String(LASTM.length), c: String(LASTM[0].length), v: LASTM.map(r => r.map(p2s)) }; save(); renderPro(); };
ACT.swap = () => { const x = S.mat.x || 'A', y = S.mat.y || 'B'; if (x === y) return; [S.mat[x], S.mat[y]] = [S.mat[y], S.mat[x]]; save(); renderPro(); };

// ---------- métodos ----------
function metHTML() {
  const m = METHODS.find(x => x.id === S.met.id) || METHODS[0];
  const v = S.met.v[m.id] || (S.met.v[m.id] = {});
  const groups = [...new Set(METHODS.map(x => x.g))];
  const pick = `<select id="f-met-id" data-p="met.id" data-re="1" aria-label="Método">${groups.map(g => `<optgroup label="${esc(g)}">${METHODS.filter(x => x.g === g).map(x => `<option value="${x.id}"${x.id === m.id ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const P = `met.v.${m.id}`;
  let f = '';
  const usesFn = m.fields.some(x => ['f', 'g', 'df'].includes(x.k));
  m.fields.forEach(x => {
    if (v[x.k] === undefined && !x.t) v[x.k] = x.d;
    if (x.t === 'sel') { if (v[x.k] === undefined) v[x.k] = x.d; f += `<div class="row">${field(x.l, sel(`${P}.${x.k}`, x.l, x.o), 'grow')}</div>`; }
    else if (x.t === 'aug') { if (!v.n) v.n = String(x.d.length); f += `<div class="row">${field('Ecuaciones', sel(`${P}.n`, 'Número de ecuaciones', range(2, 8).map(k => [k, k + ' × ' + k]), true), 'sm')}</div>` + augGrid(`${P}.A`, +v.n); }
    else if (x.t === 'pts') { if (!v.np) v.np = String(x.d.length); f += `<div class="row">${field('Puntos', sel(`${P}.np`, 'Número de puntos', range(2, 30).map(k => [k, k]), true), 'sm')}</div>` + ptsGrid(`${P}.P`, +v.np); }
    else f += field(x.l, inp(`${P}.${x.k}`, x.l, '', x.k === 'df' ? 'automática' : ''), ['f', 'g', 'df', 'ex'].includes(x.k) || x.l.length > 22 ? 'full' : 'sm');
  });
  return `<h2>Métodos numéricos</h2><div class="row">${field('Método', pick, 'grow')}${field('Decimales', sel('met.dec', 'Decimales', range(2, 12).map(k => [k, k])), 'xs')}</div>
  ${usesFn ? FN_HELP : ''}${m.id === 'eu' || m.id === 'he' || m.id === 'pm' || m.id === 'rk' ? '<p class="hint">En f(x, y) usa x y y. La solución exacta es opcional y sirve para ver el error.</p>' : ''}
  <div class="form">${f}</div>
  <div class="mini"><button type="button" class="go" data-act="met">Calcular</button><button type="button" data-act="metreset">Cargar ejemplo</button></div>${out}`;
}
function stepsHTML(steps) {
  let h = '<details class="steps" open><summary>Pasos de Gauss-Jordan</summary><ol>';
  steps.forEach(s => {
    if (s.op) h += `<li>${esc(s.op)}</li>`;
    else h += `<li class="m">${mxOut(s.mat)}</li>`;
  });
  return h + '</ol></details>';
}
ACT.met = () => run(() => {
  const m = METHODS.find(x => x.id === S.met.id) || METHODS[0];
  const r = m.run(S.met.v[m.id]);
  return resHTML(r.res) + (r.plot ? plotDiv(r.plot) : '') + notesHTML(r.notes) + (r.steps ? stepsHTML(r.steps) : '') + (r.rows ? table(r.cols, r.rows) : '');
});
ACT.metreset = () => { S.met.v[S.met.id] = metDefaults()[S.met.id]; save(); renderPro(); };

// ---------- circuitos ----------
const PFX = { R: 'R', L: 'L', C: 'C', Z: 'Z', V: 'V', I: 'I', VD: 'E', ID: 'F' };
function nextName(t) {
  const p = PFX[t];
  let k = 1;
  while (S.cir.els.some(e => e.name === p + k)) k++;
  return p + k;
}
function cirHTML() {
  const c = S.cir, mesh = c.mode === 'mesh', N = +c.n;
  const ex = Object.entries(CIR_EX).map(([k, o]) => `<button type="button" data-act="cirex" data-v="${k}">${o.label}</button>`).join('');
  const qn = k => (mesh ? 'I' : 'V') + sub(k);
  const optA = mesh ? range(1, N).map(k => [k, 'Malla ' + k]) : range(0, N).map(k => [k, k ? 'Nodo ' + k : 'Tierra (0)']);
  const optB = mesh ? [[0, 'Ninguna (exterior)'], ...range(1, N).map(k => [k, 'Malla ' + k])] : optA;
  const ctlOpts = id => [...range(1, N).map(k => ['M' + k, qn(k) + (mesh ? ' (malla ' + k + ')' : ' (nodo ' + k + ')')]),
    ...c.els.filter(e => e.id !== id).flatMap(e => [['I' + e.id, 'I(' + e.name + ')'], ['V' + e.id, 'V(' + e.name + ')']])];
  const els = c.els.map((e, i) => {
    const P = `cir.els.${i}`, dep = e.t === 'VD' || e.t === 'ID';
    const unit = CT[e.t][1];
    return `<div class="el"><div class="er">
      ${field('Nombre', inp(`${P}.name`, 'Nombre'), 'nm')}
      ${field('Tipo', sel(`${P}.t`, 'Tipo', Object.entries(CT).map(([k, v]) => [k, v[0]]), true), 'tp')}
      ${dep ? field('k', inp(`${P}.k`, 'Ganancia k'), 'vl') : field(`Valor${unit ? ' (' + unit + ')' : ''}`, inp(`${P}.v`, 'Valor', '', 'o ?'), 'vl')}
      </div><div class="er">
      ${field(mesh ? 'Malla A' : 'Nodo A', sel(`${P}.a`, mesh ? 'Malla A' : 'Nodo A', optA), 'ab')}
      ${field(mesh ? 'Malla B' : 'Nodo B', sel(`${P}.b`, mesh ? 'Malla B' : 'Nodo B', optB), 'ab')}
      ${dep ? field(e.t === 'VD' ? 'V = k ×' : 'I = k ×', sel(`${P}.ctl`, 'Variable de control', ctlOpts(e.id)), 'ab') : ''}
      <button type="button" class="x" data-act="cirdel" data-i="${i}" aria-label="Quitar ${esc(e.name)}">✕</button></div></div>`;
  }).join('');
  const kn = (c.known || []).map((d, i) => {
    const P = `cir.known.${i}`;
    const tg = d.q === 'M' ? range(1, N).map(k => [k, qn(k)]) : c.els.map(e => [e.id, e.name]);
    return `<div class="er kn">${field('Dato', sel(`${P}.q`, 'Tipo de dato', [['M', mesh ? 'Corriente de malla' : 'Voltaje de nodo'], ['I', 'Corriente de elemento'], ['V', 'Voltaje de elemento']], true), 'ab')}
      ${field('De', sel(`${P}.t`, 'Cuál', tg), 'ab')}${field('Valor', inp(`${P}.v`, 'Valor conocido'), 'vl')}
      <button type="button" class="x" data-act="kdel" data-i="${i}" aria-label="Quitar dato">✕</button></div>`;
  }).join('');
  return `<h2>Circuitos</h2>
  <div class="mini ex"><span>Ejemplos:</span>${ex}</div>
  <div class="row">${field('Análisis', sel('cir.mode', 'Análisis', [['mesh', 'Mallas'], ['nodal', 'Nodos']], true), 'sm')}${field('Régimen', sel('cir.reg', 'Régimen', [['dc', 'DC'], ['ac', 'AC (fasores)']], true), 'sm')}
  ${field(mesh ? 'Mallas' : 'Nodos sin tierra', sel('cir.n', 'Cantidad', range(1, 8).map(k => [k, k]), true), 'xs')}
  ${c.reg === 'ac' ? field('Frecuencia (Hz)', inp('cir.f', 'Frecuencia en hercios'), 'xs') + field('Fasores en', sel('cir.ph', 'Fasores', [['rms', 'Valor eficaz (RMS)'], ['peak', 'Valor pico']]), 'sm') : ''}</div>
  <p class="hint">${mesh
    ? 'Todas las mallas van en sentido horario. Cada elemento está en la malla A y, si es compartido, también en la malla B. Su corriente es I_A − I_B. Una fuente de voltaje es positiva si sube el voltaje al recorrer la malla A en sentido horario; una fuente de corriente, si su flecha va en ese sentido.'
    : 'La tierra es el nodo 0. Cada elemento va del nodo A al nodo B: su voltaje es V_A − V_B y su corriente circula de A hacia B. En una fuente de voltaje el terminal + está en A; en una fuente de corriente la flecha apunta de A hacia B.'}
  Escribe <b>?</b> en un valor que quieras despejar y agrega un dato conocido por cada “?”. Acepta prefijos (4.7k, 100u, 50m), complejos (3+j4) y fasores (120∠30).</p>
  <h3>Elementos</h3><div class="els">${els}</div>
  <div class="mini"><button type="button" data-act="ciradd" data-v="R">+ Resistencia</button><button type="button" data-act="ciradd" data-v="V">+ Fuente V</button><button type="button" data-act="ciradd" data-v="I">+ Fuente I</button>${c.reg === 'ac' ? '<button type="button" data-act="ciradd" data-v="L">+ Inductor</button><button type="button" data-act="ciradd" data-v="C">+ Capacitor</button>' : ''}<button type="button" data-act="ciradd" data-v="VD">+ Dependiente</button></div>
  <h3>Datos conocidos</h3><div class="els">${kn || '<p class="hint">Opcional: corrientes o voltajes que ya conoces.</p>'}</div>
  <div class="mini"><button type="button" data-act="kadd">+ Dato conocido</button></div>
  <button type="button" class="go" data-act="cir">Resolver circuito</button>${out}`;
}
ACT.cirex = b => { S.cir = loadCirEx(b.dataset.v); save(); renderPro(); };
ACT.ciradd = b => {
  const c = S.cir, t = b.dataset.v;
  c.nid = Math.max(c.nid || 1, ...c.els.map(e => e.id + 1));
  c.els.push({ id: c.nid++, name: nextName(t), t, v: t === 'R' ? '10' : t === 'L' ? '10m' : t === 'C' ? '100u' : t === 'VD' ? '' : '1', a: 1, b: 0, k: '2', ctl: 'M1' });
  save(); renderPro();
};
ACT.cirdel = b => { const c = S.cir; const e = c.els[+b.dataset.i]; c.els.splice(+b.dataset.i, 1); c.known = (c.known || []).filter(d => d.q === 'M' || String(d.t) !== String(e.id)); save(); renderPro(); };
ACT.kadd = () => { (S.cir.known = S.cir.known || []).push({ q: 'M', t: 1, v: '' }); save(); renderPro(); };
ACT.kdel = b => { S.cir.known.splice(+b.dataset.i, 1); save(); renderPro(); };
ACT.cir = () => run(() => {
  const r = solveCircuit(S.cir);
  const fz = p => r.ac ? fpol(p) + '  (' + fj(p) + ')' : fnum(p[0], 'auto');
  const U = { R: 'Ω', Z: 'Ω', L: 'H', C: 'F', V: 'V', I: 'A' };
  const found = r.res.filter(e => e.found && !e.found[3]).map(e => {
    const [k, v, Zx] = e.found;
    const txt = (k === 'Z' || k === 'V' || k === 'I') && r.ac ? fz(v) : fnum(v[0], 'auto') + (isReal(v) ? '' : ' (' + fj(v) + ')');
    return [`${e.name} =`, txt + ' ' + U[k] + (Zx ? `   (Z = ${fj(Zx)} Ω)` : '')];
  });
  const deps = r.res.filter(e => e.found && e.found[3]).map(e => [`${e.name} (valor)`, fz(e.found[1]) + ' ' + (e.found[0] === 'V' ? 'V' : 'A')]);
  let h = '';
  if (found.length) h += '<h3>Valores despejados</h3>' + resHTML(found);
  h += '<h3>Sistema planteado</h3><ol class="eqs">' + r.eqs.map(e => `<li><span>${esc(e.label)}</span><code>${esc(eqText(e.row, e.rhs, r.U, r.ac))}</code></li>`).join('') + '</ol>';
  h += '<h3>Incógnitas</h3>' + resHTML(r.U.map((u, i) => [u, fz(r.x[i])])) ;
  if (deps.length) h += resHTML(deps);
  const cols = r.ac ? ['Elemento', 'I (A)', 'V (V)', 'P (W)', 'Q (VAR)', 'Estado'] : ['Elemento', 'I (A)', 'V (V)', 'P (W)', 'Estado'];
  const rows = r.res.map(e => {
    const P = e.S[0], Qr = e.S[1], sc = C.abs(e.S) * 1e-9;
    const st = Math.abs(P) <= sc ? (r.ac && Math.abs(Qr) > sc ? 'Solo reactiva' : 'Sin potencia') : P > 0 ? 'Absorbe' : 'Entrega';
    const row = [e.name, fz(e.I), fz(e.V), fnum(Math.abs(P) <= sc ? 0 : P, 'auto')];
    if (r.ac) row.push(fnum(Math.abs(Qr) <= sc ? 0 : Qr, 'auto'));
    row.push(st);
    return row;
  });
  h += '<h3>Corrientes, voltajes y potencias</h3>' + table(cols, rows);
  const n1 = r.mesh ? 'I va en sentido horario de la malla A del elemento y V es la caída de voltaje en ese mismo sentido.' : 'I circula de A hacia B por el elemento y V = V_A − V_B.';
  const bal = r.ac ? `Balance: ΣP = ${fnum(Math.abs(r.balance[0]) < 1e-9 ? 0 : r.balance[0], 'auto')} W, ΣQ = ${fnum(Math.abs(r.balance[1]) < 1e-9 ? 0 : r.balance[1], 'auto')} VAR` : `Balance de potencia: ΣP = ${fnum(Math.abs(r.balance[0]) < 1e-9 ? 0 : r.balance[0], 'auto')} W`;
  h += notesHTML([n1 + ' Con la convención pasiva, P = V·I es la potencia absorbida; si sale negativa, el elemento entrega energía.', bal + (r.balanced ? ' (la potencia entregada es igual a la absorbida).' : '.'), ...(r.ac ? [`ω = 2πf = ${fnum(r.w, 'auto')} rad/s. ${S.cir.ph === 'peak' ? 'Fasores en valor pico: S = ½·V·I*.' : 'Fasores en valor eficaz: S = V·I*.'}`] : [])]);
  return h;
});

// ---------- navegación y eventos ----------
const TABS = { ec: 'ecuaciones', mat: 'matrices', met: 'metodos', cir: 'circuitos', gr: 'graficas', fis: 'fisica' };
function renderPro() {
  document.querySelectorAll('#tabs [data-tab]').forEach(b => { const on = b.dataset.tab === S.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  const f = { ec: ecHTML, mat: matHTML, met: metHTML, cir: cirHTML, gr: grHTML, fis: fisHTML }[S.tab] || ecHTML;
  $('#pbody').innerHTML = f();
  prunePlots();
  if (S.tab === 'gr') initGraph(); else if (gObs) { gObs.disconnect(); gObs = null; }
}
function setMode(m, tab) {
  S.mode = m;
  if (tab) S.tab = tab;
  document.body.dataset.mode = m;
  document.querySelectorAll('#modeSeg button').forEach(b => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  if (m === 'pro') renderPro();
  const h = m === 'pro' ? TABS[S.tab] : 'normal';
  try { if (location.hash.slice(1) !== h) location.replace('#' + h); } catch (e) { /* sin hash */ }
  save();
}
function fromHash() {
  const h = location.hash.slice(1);
  if (h === 'normal') return setMode('normal');
  const t = Object.keys(TABS).find(k => TABS[k] === h);
  if (t) setMode('pro', t);
}

function boot(d) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* nada */ }
  S = merge(JSON.parse(JSON.stringify(DEF)), d && Object.keys(d).length ? d : saved);
  if (!Array.isArray(S.hist)) S.hist = [];
  try { ANS = M.evaluate(S.ans); } catch (e) { ANS = 0; }
  window.claude?.hot?.snapshot?.(() => S);

  renderInd();
  bootNormal();
  bootCpro();
  document.querySelectorAll('[data-tg]').forEach(b => b.addEventListener('click', () => toggle(b.dataset.tg)));
  $('#tHist').addEventListener('click', () => { const o = document.body.classList.toggle('hopen'); if (o) renderHist(); $('#tHist').setAttribute('aria-expanded', o); });
  $('#hcopy').addEventListener('click', () => { const l = allLines(); if (l.length) copyPlain(l.join('\n'), 'Copié ' + l.length + (l.length === 1 ? ' línea.' : ' líneas.')); });
  $('#hclose').addEventListener('click', () => { document.body.classList.remove('hopen'); $('#tHist').setAttribute('aria-expanded', 'false'); });
  $('#hist').addEventListener('click', e => { if (e.target.id === 'hist') $('#hclose').click(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.dataset && e.target.dataset.p === 'mat.expr') { e.preventDefault(); ACT.mexpr(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('hopen')) $('#hclose').click(); });
  $('#hclear').addEventListener('click', () => { S.hist = []; save(); renderHist(); });
  $('#fixd').value = String(S.fixd);
  $('#fixd').addEventListener('change', e => { S.fixd = +e.target.value; save(); renderInd(); toggle('none'); });
  document.querySelectorAll('#modeSeg button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  document.querySelectorAll('#tabs [data-tab]').forEach(b => b.addEventListener('click', () => setMode('pro', b.dataset.tab)));

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.classList && t.classList.contains('cell')) {
      const v = t.value.replace(/^(\s*[-−]?)0+(?=\d)/, '$1');
      if (v !== t.value) { const k = t.value.length - v.length, pos = Math.max(0, (t.selectionStart || v.length + k) - k); t.value = v; try { t.setSelectionRange(pos, pos); } catch (_) {} }
    }
    if (t.dataset && t.dataset.p && t.tagName !== 'SELECT') { setP(t.dataset.p, t.value); save(); grInput(t.dataset.p); }
  });
  // al tocar una celda, su contenido queda seleccionado y se reemplaza al escribir
  let selOnUp = null;
  document.addEventListener('focusin', e => {
    const t = e.target;
    if (!(t.classList && t.classList.contains('cell')) || t.tagName !== 'INPUT') return;
    selOnUp = t;
    const all = () => { try { t.setSelectionRange(0, t.value.length); } catch (_) { t.select(); } };
    all(); setTimeout(all, 0); setTimeout(all, 60);
  });
  document.addEventListener('mouseup', e => { if (selOnUp && e.target === selOnUp) { e.preventDefault(); selOnUp = null; } });
  document.addEventListener('touchend', () => { const t = selOnUp; if (t) setTimeout(() => { if (document.activeElement === t) { try { t.setSelectionRange(0, t.value.length); } catch (_) {} } selOnUp = null; }, 0); });
  document.addEventListener('change', e => {
    const t = e.target;
    if (!t.dataset || !t.dataset.p) return;
    const p = t.dataset.p;
    const m = p.match(/^cir\.els\.(\d+)\.t$/);
    if (m) {
      const el = S.cir.els[+m[1]], old = el.t;
      el.t = t.value;
      if (new RegExp('^' + PFX[old] + '\\d+$').test(el.name)) el.name = nextName(el.t);
      if ((el.t === 'VD' || el.t === 'ID') && !el.ctl) el.ctl = 'M1';
    } else setP(p, t.value);
    grInput(p);
    if (/^cir\.known\.\d+\.q$/.test(p)) { const k = S.cir.known[+p.split('.')[2]]; k.t = k.q === 'M' ? 1 : (S.cir.els[0] || {}).id; }
    save();
    if (t.dataset.re) renderPro();
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b, e); });
  addEventListener('hashchange', fromHash);

  if (location.hash.length > 1) fromHash(); else setMode(S.mode, S.tab);
  document.body.classList.add('ready');
}
