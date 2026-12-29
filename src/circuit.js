// ===== Análisis de circuitos por mallas y por nodos (DC y AC fasorial) =====
const CT = {
  R: ['Resistencia', 'Ω'], L: ['Inductor', 'H'], C: ['Capacitor', 'F'], Z: ['Impedancia', 'Ω'],
  V: ['Fuente de voltaje', 'V'], I: ['Fuente de corriente', 'A'],
  VD: ['Fuente de voltaje dependiente', ''], ID: ['Fuente de corriente dependiente', '']
};
const PASSIVE = t => 'RLCZ'.includes(t) && t.length === 1;
// formato de fasores al estilo de ingeniería eléctrica (j)
function fj(p) {
  const m = C.abs(p);
  let re = Math.abs(p[0]) < 1e-11 * m ? 0 : p[0], im = Math.abs(p[1]) < 1e-11 * m ? 0 : p[1];
  if (im === 0) return fnum(re, 'auto');
  const js = 'j' + fnum(Math.abs(im), 'auto');
  if (re === 0) return (im < 0 ? '−' : '') + js;
  return fnum(re, 'auto') + (im < 0 ? ' − ' : ' + ') + js;
}
function fpol(p) {
  const m = C.abs(p);
  if (m === 0) return '0';
  let a = Math.atan2(p[1], p[0]);
  if (DEG()) a *= 180 / Math.PI;
  if (Math.abs(a) < 1e-10) a = 0;
  return fnum(m, 'auto') + ' ∠ ' + fnum(a, 'auto') + (DEG() ? '°' : ' rad');
}

function solveCircuit(c) {
  const N = Math.round(+c.n), mesh = c.mode === 'mesh', ac = c.reg === 'ac';
  if (!(N >= 1)) throw Error('Indica cuántas ' + (mesh ? 'mallas' : 'nodos') + ' hay');
  let w = 0;
  if (ac) { const f = numReal(c.f, 'Frecuencia'); if (f <= 0) throw Error('La frecuencia debe ser mayor que cero'); w = 2 * Math.PI * f; }
  const U = [];
  const addVar = n => { U.push(n); return U.length - 1; };
  const LF = (m, k) => ({ m: m || new Map(), k: k || [0, 0] });
  const lv = i => LF(new Map([[i, [1, 0]]]));
  const lc = z => LF(null, z);
  const ladd = (a, b, s = 1) => {
    const m = new Map(a.m);
    b.m.forEach((v, i) => m.set(i, C.add(m.get(i) || [0, 0], C.sc(v, s))));
    return LF(m, C.add(a.k, C.sc(b.k, s)));
  };
  const lmul = (a, z) => { const m = new Map(); a.m.forEach((v, i) => m.set(i, C.mul(v, z))); return LF(m, C.mul(a.k, z)); };
  const Q = mesh ? 'I' : 'V';
  for (let k = 1; k <= N; k++) addVar(Q + sub(k));
  const base = i => (i >= 1 && i <= N) ? lv(i - 1) : lc([0, 0]);
  const eqs = [], cons = [];
  if (!c.els.length) throw Error('Agrega al menos un elemento');
  const names = new Set();
  const E = c.els.map(e => {
    const name = String(e.name || '').trim() || e.t + e.id;
    if (names.has(name)) throw Error(`Hay dos elementos llamados ${name}`);
    names.add(name);
    const a = +e.a, b = +e.b;
    if (mesh && !(a >= 1 && a <= N)) throw Error(`${name}: elige la malla A (1 a ${N})`);
    if (!(a >= 0 && a <= N) || !(b >= 0 && b <= N)) throw Error(`${name}: ${mesh ? 'malla' : 'nodo'} fuera de rango`);
    if (a === b) throw Error(`${name}: ${mesh ? 'las mallas A y B' : 'los nodos A y B'} deben ser distintos`);
    const unk = String(e.v ?? '').trim() === '?';
    const dep = e.t === 'VD' || e.t === 'ID';
    const val = unk || dep ? null : numIn(e.v, name);
    const o = { e, name, unk, val, dep, t: e.t };
    if (dep) o.k = numIn(e.k, name + ': ganancia k');
    if (PASSIVE(e.t) && !unk) {
      const x = val;
      if (e.t === 'L' || e.t === 'C') { if (!isReal(x) || x[0] <= 0) throw Error(`${name}: el valor debe ser real y positivo`); }
      if (e.t === 'R' || e.t === 'Z') o.Z = x;
      else if (e.t === 'L') o.Z = ac ? [0, w * x[0]] : [0, 0];
      else if (ac) o.Z = [0, -1 / (w * x[0])];
      else o.open = true;
    }
    if (unk && (e.t === 'L' || e.t === 'C') && !ac) throw Error(`${name}: en DC no se puede despejar ${e.t === 'L' ? 'una inductancia' : 'una capacitancia'}`);
    if (unk && dep) throw Error(`${name}: en una fuente dependiente escribe la ganancia; usa “?” solo en valores de R, L, C, Z o fuentes`);
    return o;
  });
  const byId = new Map(E.map(o => [String(o.e.id), o]));
  E.forEach(o => {
    const { e, name } = o;
    if (mesh) {
      o.I = ladd(base(+e.a), base(+e.b), -1);
      if (PASSIVE(o.t)) {
        if (o.unk || o.open) o.V = lv(addVar(`V(${name})`));
        else o.V = lmul(o.I, o.Z);
        if (o.open) cons.push({ lf: o.I, label: `${name}: abierto en DC (I = 0)` });
      } else if (o.t === 'V') {
        if (o.unk) { o.x = addVar(name); o.V = lmul(lv(o.x), [-1, 0]); }
        else o.V = lc(C.neg(o.val));
      } else if (o.t === 'VD') {
        o.V = lv(addVar(`V(${name})`));
      } else {
        o.V = lv(addVar(`V(${name})`));
        if (o.t === 'I' && !o.unk) cons.push({ lf: ladd(o.I, lc(o.val), -1), label: `${name}: corriente de la fuente` });
      }
    } else {
      o.V = ladd(base(+e.a), base(+e.b), -1);
      if (PASSIVE(o.t)) {
        if (o.unk) o.I = lv(addVar(`I(${name})`));
        else if (o.open) o.I = lc([0, 0]);
        else if (C.abs(o.Z) === 0) { o.I = lv(addVar(`I(${name})`)); cons.push({ lf: o.V, label: `${name}: cortocircuito (V = 0)` }); }
        else o.I = lmul(o.V, C.div([1, 0], o.Z));
      } else if (o.t === 'V') {
        o.I = lv(addVar(`I(${name})`));
        if (o.unk) { o.x = addVar(name); cons.push({ lf: ladd(o.V, lv(o.x), -1), label: `${name}: valor de la fuente` }); }
        else cons.push({ lf: ladd(o.V, lc(o.val), -1), label: `${name}: voltaje de la fuente` });
      } else if (o.t === 'VD') {
        o.I = lv(addVar(`I(${name})`));
      } else if (o.t === 'I') {
        o.I = o.unk ? lv(addVar(`I(${name})`)) : lc(o.val);
      } else o.I = lv(addVar(`I(${name})`));
    }
  });
  const ctl = (code, who) => {
    const s = String(code || '');
    const m = s.match(/^([MIV])(\d+)$/);
    if (!m) throw Error(`${who}: elige la variable de control`);
    if (m[1] === 'M') { const i = +m[2]; if (i < 1 || i > N) throw Error(`${who}: la variable de control no existe`); return base(i); }
    const o = byId.get(m[2]);
    if (!o) throw Error(`${who}: el elemento de control ya no existe`);
    return m[1] === 'I' ? o.I : o.V;
  };
  E.forEach(o => {
    if (!o.dep) return;
    const X = lmul(ctl(o.e.ctl, o.name), o.k);
    if (o.t === 'VD') cons.push({ lf: ladd(mesh ? lmul(o.V, [-1, 0]) : o.V, X, -1), label: `${o.name}: fuente dependiente` });
    else cons.push({ lf: ladd(o.I, X, -1), label: `${o.name}: fuente dependiente` });
  });
  for (let k = 1; k <= N; k++) {
    let lf = lc([0, 0]), used = false;
    E.forEach(o => {
      const q = mesh ? o.V : o.I;
      if (+o.e.a === k) { lf = ladd(lf, q); used = true; }
      if (+o.e.b === k) { lf = ladd(lf, q, -1); used = true; }
    });
    if (!used) throw Error(`${mesh ? 'La malla' : 'El nodo'} ${k} no tiene elementos`);
    eqs.push({ lf, label: mesh ? `Malla ${k} (LVK)` : `Nodo ${k} (LCK)` });
  }
  (c.known || []).forEach((d, i) => {
    if (String(d.v ?? '').trim() === '') return;
    const val = numIn(d.v, 'Dato conocido ' + (i + 1));
    let lf, lab;
    if (d.q === 'M') {
      const k = +d.t;
      if (!(k >= 1 && k <= N)) throw Error('Dato conocido ' + (i + 1) + ': elige la ' + (mesh ? 'malla' : 'el nodo'));
      lf = base(k); lab = `Dato: ${Q}${sub(k)}`;
    } else {
      const o = byId.get(String(d.t));
      if (!o) throw Error('Dato conocido ' + (i + 1) + ': elige el elemento');
      lf = d.q === 'I' ? o.I : o.V; lab = `Dato: ${d.q}(${o.name})`;
    }
    cons.push({ lf: ladd(lf, lc(val), -1), label: lab });
  });
  const all = eqs.concat(cons);
  const nU = U.length, nE = all.length;
  if (nE !== nU) {
    throw Error(`Hay ${nE} ecuaciones para ${nU} incógnitas. ` + (nE < nU
      ? `Falta${nU - nE > 1 ? 'n' : ''} ${nU - nE} dato${nU - nE > 1 ? 's' : ''} conocido${nU - nE > 1 ? 's' : ''}: cada valor “?” necesita un dato conocido.`
      : `Sobra${nE - nU > 1 ? 'n' : ''} ${nE - nU} dato${nE - nU > 1 ? 's' : ''}: quita un dato conocido o marca con “?” el valor que quieres despejar.`));
  }
  const A = all.map(q => Array.from({ length: nU }, (_, j) => q.lf.m.get(j) || [0, 0]));
  const b = all.map(q => C.neg(q.lf.k));
  const s = solveLin(A, b);
  if (s.type === 'none') throw Error('Los datos son incompatibles: el sistema no tiene solución. Revisa los valores y los sentidos.');
  if (s.type === 'inf') throw Error('El sistema no tiene solución única. Revisa las conexiones (por ejemplo, un lazo solo de fuentes de voltaje o un corte solo de fuentes de corriente) o agrega un dato conocido.');
  const x = s.x;
  const val = lf => { let r = lf.k; lf.m.forEach((v, i) => { r = C.add(r, C.mul(v, x[i])); }); return r; };
  const half = ac && c.ph === 'peak' ? 0.5 : 1;
  let Pt = [0, 0];
  const res = E.map(o => {
    const I = val(o.I), V = val(o.V);
    const Sab = C.sc(C.mul(V, C.conj(I)), half);
    Pt = C.add(Pt, Sab);
    const r = { name: o.name, t: o.t, I, V, S: Sab };
    if (o.unk) {
      if (PASSIVE(o.t)) {
        if (C.abs(I) === 0) throw Error(`No se puede despejar ${o.name}: su corriente resulta cero`);
        const Zx = C.div(V, I);
        if (o.t === 'R') r.found = ['R', [Zx[0], Zx[1]]];
        else if (o.t === 'Z') r.found = ['Z', Zx];
        else if (o.t === 'L') r.found = ['L', [Zx[1] / w, 0], Zx];
        else r.found = ['C', [-1 / (w * Zx[1]), 0], Zx];
      } else if (o.t === 'V') r.found = ['V', mesh ? C.neg(V) : V];
      else r.found = ['I', I];
    }
    if (o.dep) r.found = [o.t === 'VD' ? 'V' : 'I', o.t === 'VD' ? (mesh ? C.neg(V) : V) : I, null, true];
    return r;
  });
  const scale = res.reduce((m, r) => Math.max(m, C.abs(r.S)), 0);
  return {
    U, x, eqs: all.map((q, i) => ({ label: q.label, row: A[i], rhs: b[i] })),
    res, balance: Pt, balanced: C.abs(Pt) <= 1e-8 * Math.max(scale, 1e-12), w, ac, mesh, N
  };
}

function eqText(row, rhs, U, ac) {
  const fmt = p => ac ? fj(p) : fnum(p[0], 'auto');
  let s = '';
  row.forEach((z, j) => {
    if (C.abs(z) === 0) return;
    if (!ac || isReal(z)) {
      const v = z[0], mag = fnum(Math.abs(v), 'auto');
      const t = (mag === '1' ? '' : mag + '·') + U[j];
      s += s ? (v < 0 ? ' − ' : ' + ') + t : (v < 0 ? '−' : '') + t;
    } else s += (s ? ' + ' : '') + '(' + fj(z) + ')·' + U[j];
  });
  return (s || '0') + ' = ' + fmt(rhs);
}

// ejemplos listos para cargar
const CIR_EX = {
  mdc: { label: 'Mallas DC', c: { mode: 'mesh', reg: 'dc', n: 2, els: [['V1', 'V', '12', 1, 0], ['R1', 'R', '2', 1, 0], ['R2', 'R', '4', 1, 2], ['R3', 'R', '6', 2, 0], ['V2', 'V', '6', 2, 0]], known: [] } },
  mac: { label: 'Mallas AC', c: { mode: 'mesh', reg: 'ac', f: '60', ph: 'rms', n: 2, els: [['V1', 'V', '120∠0', 1, 0], ['R1', 'R', '10', 1, 0], ['L1', 'L', '50m', 1, 2], ['C1', 'C', '100u', 2, 0], ['R2', 'R', '20', 2, 0]], known: [] } },
  ndc: { label: 'Nodos con supernodo', c: { mode: 'nodal', reg: 'dc', n: 3, els: [['I1', 'I', '3', 0, 1], ['R1', 'R', '2', 1, 0], ['R2', 'R', '4', 1, 2], ['V1', 'V', '6', 2, 3], ['R3', 'R', '8', 2, 0], ['R4', 'R', '6', 3, 0]], known: [] } },
  unk: { label: 'Despejar una R', c: { mode: 'mesh', reg: 'dc', n: 2, els: [['V1', 'V', '12', 1, 0], ['R1', 'R', '2', 1, 0], ['Rx', 'R', '?', 1, 2], ['R3', 'R', '6', 2, 0]], known: [['M', 1, '2']] } },
  dep: { label: 'Fuente dependiente', c: { mode: 'mesh', reg: 'dc', n: 2, els: [['V1', 'V', '20', 1, 0], ['R1', 'R', '4', 1, 0], ['R2', 'R', '2', 1, 2], ['R3', 'R', '6', 2, 0], ['E1', 'VD', '', 2, 0, '3', 'I3']], known: [] } }
};
function loadCirEx(key) {
  const x = CIR_EX[key].c;
  const els = x.els.map((r, i) => ({ id: i + 1, name: r[0], t: r[1], v: r[2], a: r[3], b: r[4], k: r[5] || '1', ctl: r[6] || 'M1' }));
  const known = x.known.map(r => ({ q: r[0], t: r[0] === 'M' ? r[1] : r[1], v: r[2] }));
  if (key === 'unk') known[0] = { q: 'M', t: 1, v: '2' };
  return { mode: x.mode, reg: x.reg, f: x.f || '60', ph: x.ph || 'rms', n: x.n, els, known, nid: els.length + 1 };
}
