// ===== Núcleo numérico de la calculadora =====
const SUPD = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
const SUBD = {'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'};
const sup = n => String(n).split('').map(c => SUPD[c] || c).join('');
const sub = n => String(n).split('').map(c => SUBD[c] || c).join('');

// --- complejos como pares [re, im] ---
const C = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    if (d === 0) throw Error('División entre cero');
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  },
  abs: a => Math.hypot(a[0], a[1]),
  neg: a => [-a[0], -a[1]],
  conj: a => [a[0], -a[1]],
  sc: (a, s) => [a[0] * s, a[1] * s]
};
const isReal = a => Math.abs(a[1]) <= 1e-12 * Math.max(1, Math.abs(a[0]));
function toC(v) {
  if (typeof v === 'number') return [v, 0];
  if (typeof v === 'boolean') return [+v, 0];
  if (v && v.isComplex) return [v.re, v.im];
  if (v && (v.isBigNumber || v.isFraction)) return [M.number(v), 0];
  if (v && v.isMatrix && v.size().every(s => s === 1)) return toC(v.valueOf().flat(9)[0]);
  throw Error('Se esperaba un número');
}

// --- ángulos y funciones trigonométricas con grados exactos ---
const DEG = () => S.ang === 'deg';
function trig(fn) {
  return x => {
    if (typeof x !== 'number') return M[fn](DEG() ? M.multiply(x, Math.PI / 180) : x);
    if (DEG()) {
      const a = ((x % 360) + 360) % 360;
      if (a % 90 === 0) {
        const q = a / 90;
        if (fn === 'sin') return [0, 1, 0, -1][q];
        if (fn === 'cos') return [1, 0, -1, 0][q];
        if (q % 2) throw Error('tan no está definida en ' + x + '°');
        return 0;
      }
      if (fn === 'tan' && a % 45 === 0) return (a === 45 || a === 225) ? 1 : -1;
      if (fn !== 'tan' && a % 30 === 0) {
        const s = fn === 'sin' ? Math.sin(a * Math.PI / 180) : Math.cos(a * Math.PI / 180);
        return Math.abs(Math.abs(s) - 0.5) < 1e-12 ? Math.sign(s) * 0.5 : s;
      }
    }
    const r = Math[fn](DEG() ? x * Math.PI / 180 : x);
    return Math.abs(r) < 1e-15 ? 0 : r;
  };
}
function invTrig(fn) {
  return x => {
    if (typeof x === 'number' && (fn === 'atan' || Math.abs(x) <= 1)) {
      const r = Math[fn](x);
      return DEG() ? r * 180 / Math.PI : r;
    }
    const r = M[fn](x);
    return DEG() ? M.multiply(r, 180 / Math.PI) : r;
  };
}
function polar(r, t) {
  const tt = typeof t === 'number' ? t : M.number(t);
  return M.multiply(r, M.complex(trig('cos')(tt), trig('sin')(tt)));
}

// --- preparación de expresiones escritas como en la calculadora ---
function prep(s) {
  s = String(s)
    .replace(/(sin|cos|tan)(h?)⁻¹/g, 'a$1$2')
    .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
    .replace(/π/g, '(pi)').replace(/ℯ/g, '(e)')
    .replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt').replace(/ᴇ/g, 'e')
    .replace(/\bAns\b/g, 'ans').replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁻¹/g, '^(-1)')
    .replace(/(\d*\.?\d+)%/g, '($1/100)');
  const T = String.raw`(?:\d*\.?\d+(?:e[+-]?\d+)?|\([^()]*\)|[a-zA-Z_]\w*)`;
  s = s.replace(new RegExp(`(${T})\\s*∠\\s*(-?${T})`, 'g'), 'pol($1,$2)');
  // cierra solos los paréntesis que quedaron abiertos al final, como en una calculadora
  let open = 0;
  for (const ch of s) { if (ch === '(') open++; else if (ch === ')' && open > 0) open--; }
  if (open > 0) s += ')'.repeat(open);
  return s;
}
let ANS = 0;
// valores de las variables que una ∫, Σ, Π, lím o derivada está recorriendo (para operaciones anidadas)
const BOUND = {};
const VARS = ['x', 'y', 'z', 't'];
function scope(extra) {
  const m = new Map([
    ['sin', trig('sin')], ['cos', trig('cos')], ['tan', trig('tan')],
    ['asin', invTrig('asin')], ['acos', invTrig('acos')], ['atan', invTrig('atan')],
    ['ln', x => M.log(x)], ['log', (x, b) => b === undefined ? M.log10(x) : M.log(x, b)],
    ['pol', polar], ['nCr', (n, k) => M.combinations(n, k)], ['nPr', (n, k) => M.permutations(n, k)],
    ['root', (x, n) => M.nthRoot(x, n)], ['ans', ANS]
  ]);
  if (typeof CALC_FNS !== 'undefined') for (const k in CALC_FNS) m.set(k, CALC_FNS[k]);
  for (const k in BOUND) if (BOUND[k] !== undefined) m.set(k, BOUND[k]);
  if (extra) for (const k in extra) m.set(k, extra[k]);
  return m;
}
const ev = (str, extra) => M.evaluate(prep(str), scope(extra));

function trErr(e) {
  const m = String(e && e.message || e);
  let r;
  if ((r = m.match(/Undefined (?:symbol|function) (\S+)/))) return VARS.includes(r[1]) ? 'La letra ' + r[1] + ' no tiene valor aquí: úsala dentro de una derivada, integral, sumatoria o límite, o escribe una ecuación con =' : 'No reconozco «' + r[1] + '»';
  if (/Parenthesis \) expected/.test(m)) return 'Falta cerrar un paréntesis';
  if (/Unexpected end of expression/.test(m)) return 'Expresión incompleta';
  if (/Unexpected (operator|type)|Value expected|Unexpected/.test(m)) return 'Error de sintaxis';
  if (/Too many arguments|Too few arguments/.test(m)) return 'Número de datos incorrecto en una función';
  if (/Dimension mismatch|dimensions/i.test(m)) return 'Las dimensiones no coinciden';
  if (/Cannot convert|Unexpected type of argument/.test(m)) return 'Tipo de dato no válido';
  return m;
}

// --- formato de resultados ---
function pexp(str) {
  return str.replace(/e([+-]?)(\d+)/g, (_, sg, d) => '×10' + (sg === '-' ? '⁻' : '') + sup(+d));
}
function fnum(x, mode = S.fmt) {
  if (typeof x !== 'number') x = M.number(x);
  if (!isFinite(x)) return isNaN(x) ? 'Indefinido' : (x > 0 ? '∞' : '−∞');
  if (x === 0) return '0';
  let s;
  if (mode === 'fix') s = M.format(x, { notation: 'fixed', precision: S.fixd });
  else {
    if (mode === 'sci') s = M.format(x, { notation: 'exponential', precision: 10 });
    else if (mode === 'eng') s = M.format(x, { notation: 'engineering', precision: 10 });
    else s = M.format(x, { precision: 12, lowerExp: -9, upperExp: 12 });
    s = s.replace(/(\.\d*?)0+(?=e|$)/, '$1').replace(/\.(?=e|$)/, '');
  }
  return pexp(s).replace(/^-/, '−');
}
function fcx(z, mode) {
  let re = z.re, im = z.im;
  const m = Math.hypot(re, im);
  if (Math.abs(re) < 1e-12 * m) re = 0;
  if (Math.abs(im) < 1e-12 * m) im = 0;
  if (im === 0 && mode !== 'polar') return fnum(re);
  if ((mode || S.cpx) === 'polar') {
    let a = Math.atan2(im, re);
    if (DEG()) a = a * 180 / Math.PI;
    return fnum(m) + ' ∠ ' + fnum(a) + (DEG() ? '°' : ' rad');
  }
  const ims = fnum(Math.abs(im));
  const imt = (mode || S.cpx) === 'j' ? 'j' + (ims === '1' ? '' : ims) : (ims === '1' ? '' : ims) + 'i';
  if (re === 0) return (im < 0 ? '−' : '') + imt;
  return fnum(re) + (im < 0 ? ' − ' : ' + ') + imt;
}
const fc = (p, mode) => fcx({ re: p[0], im: p[1] }, mode);
function fval(v) {
  if (typeof v === 'number') return fnum(v);
  if (typeof v === 'boolean') return v ? 'verdadero' : 'falso';
  if (v === undefined || v === null) throw Error('Expresión incompleta');
  if (typeof v === 'function') throw Error('Expresión incompleta');
  if (v.isComplex) return fcx(v);
  if (v.isBigNumber || v.isFraction) return fnum(M.number(v));
  if (v.isMatrix || Array.isArray(v)) {
    const a = v.isMatrix ? v.valueOf() : v;
    const f = r => Array.isArray(r) ? '[' + r.map(f).join(', ') + ']' : fval(r);
    return f(a);
  }
  if (v.isResultSet) return v.entries.map(fval).join('; ');
  return M.format(v, { precision: 12 });
}
// cadena exacta reutilizable (para memoria, Ans y "usar resultado")
function vstr(v) { return M.format(v, { precision: 15 }); }
const n2s = x => String(+x.toPrecision(13));
const p2s = p => {
  const re = Math.abs(p[0]) < 1e-13 * C.abs(p) ? 0 : p[0], im = Math.abs(p[1]) < 1e-13 * C.abs(p) ? 0 : p[1];
  if (im === 0) return n2s(re);
  if (re === 0) return n2s(im) + 'i';
  return n2s(re) + (im < 0 ? '-' : '+') + n2s(Math.abs(im)) + 'i';
};

// --- lectura de campos numéricos (acepta j, i, ∠, fracciones y prefijos SI) ---
const PREF = { G: 1e9, M: 1e6, k: 1e3, m: 1e-3, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, n: 1e-9, p: 1e-12 };
function numIn(str, what) {
  let s = String(str ?? '').trim();
  if (s === '') throw Error((what ? what + ': ' : '') + 'falta un valor');
  const m = s.match(/^([+\-−]?(?:\d+\.?\d*|\.\d+)(?:[eE][+\-]?\d+)?)\s*(G|M|k|m|u|µ|μ|n|p)$/);
  if (m) return [parseFloat(m[1].replace('−', '-')) * PREF[m[2]], 0];
  s = s.replace(/\bj\s*(\d*\.?\d+)/g, '($1i)').replace(/(\d)\s*j\b/g, '$1i').replace(/\bj\b/g, 'i');
  let v;
  try { v = toC(ev(s)); } catch (e) { throw Error((what ? what + ': ' : '') + 'no entiendo «' + String(str).trim() + '»'); }
  if (!isFinite(v[0]) || !isFinite(v[1])) throw Error((what ? what + ': ' : '') + 'valor no finito');
  return v;
}
function numReal(str, what) {
  const v = numIn(str, what);
  if (!isReal(v)) throw Error((what ? what + ': ' : '') + 'debe ser un número real');
  return v[0];
}

// --- funciones f(x) y f(x,y) para los métodos (siempre en radianes) ---
function prepF(s) { return prep(s).replace(/\blog\(/g, 'log10(').replace(/\bln\(/g, 'log('); }
function fx(s, what = 'f(x)') {
  let e = String(s ?? '').trim();
  if (!e) throw Error('Escribe ' + what);
  if (e.includes('=')) { const [l, r] = e.split('='); e = `(${l})-(${r})`; }
  let node;
  try { node = M.parse(prepF(e)); } catch (err) { throw Error(what + ': ' + trErr(err)); }
  const code = node.compile();
  const f = (x, y) => {
    let v;
    try { v = code.evaluate({ x, y }); } catch (err) { throw Error(what + ': ' + trErr(err)); }
    const c = toC(v);
    if (!isReal(c)) throw Error(what + ' da un valor complejo en x = ' + fnum(x, 'auto'));
    return c[0];
  };
  f.node = node;
  return f;
}

// --- raíces de polinomios (Durand–Kerner + pulido de Newton) ---
function polyRoots(coef) {
  coef = coef.map(c => c.slice());
  while (coef.length > 1 && C.abs(coef[0]) === 0) coef.shift();
  let n = coef.length - 1;
  if (n < 1) throw Error('El coeficiente principal no puede ser cero en todos los términos');
  const roots = [];
  while (n > 0 && C.abs(coef[n]) === 0) { roots.push([0, 0]); coef.pop(); n--; }
  if (n === 0) return roots;
  const a = coef.map(c => C.div(c, coef[0]));
  const P = z => a.reduce((s, c) => C.add(C.mul(s, z), c), [0, 0]);
  const dP = z => { let s = [0, 0]; for (let k = 0; k < n; k++) s = C.add(C.mul(s, z), C.sc(a[k], n - k)); return s; };
  const R = 1 + Math.max(...a.slice(1).map(C.abs));
  let z = Array.from({ length: n }, (_, k) => {
    const t = 2 * Math.PI * k / n + 0.4;
    return [0.5 * R * Math.cos(t), 0.5 * R * Math.sin(t)];
  });
  for (let it = 0; it < 5000; it++) {
    let md = 0;
    for (let i = 0; i < n; i++) {
      let den = [1, 0];
      for (let j = 0; j < n; j++) if (j !== i) den = C.mul(den, C.sub(z[i], z[j]));
      if (C.abs(den) === 0) den = [1e-12, 1e-12];
      const w = C.div(P(z[i]), den);
      z[i] = C.sub(z[i], w);
      md = Math.max(md, C.abs(w) / (1 + C.abs(z[i])));
    }
    if (md < 1e-15) break;
  }
  z = z.map(r => {
    for (let k = 0; k < 4; k++) {
      const d = dP(r);
      if (C.abs(d) === 0) break;
      const nr = C.sub(r, C.div(P(r), d));
      if (C.abs(P(nr)) < C.abs(P(r))) r = nr; else break;
    }
    return r;
  });
  // raíces múltiples: agrupar y refinar con Newton sobre la derivada (m−1)
  const deriv = p => p.slice(0, -1).map((c, k) => C.sc(c, p.length - 1 - k));
  const used = Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    if (used[i]) continue;
    const grp = [i];
    for (let j = i + 1; j < n; j++) if (!used[j] && C.abs(C.sub(z[i], z[j])) < 1e-3 * (1 + C.abs(z[i]))) grp.push(j);
    if (grp.length < 2) continue;
    const m = grp.length;
    let r = C.sc(grp.reduce((s, k) => C.add(s, z[k]), [0, 0]), 1 / m);
    let d = a;
    for (let k = 1; k < m; k++) d = deriv(d);
    const dd = deriv(d);
    for (let k = 0; k < 30; k++) {
      const q = polyEval(dd, r);
      if (C.abs(q) === 0) break;
      const st = C.div(polyEval(d, r), q);
      r = C.sub(r, st);
      if (C.abs(st) < 1e-16 * (1 + C.abs(r))) break;
    }
    const before = Math.max(...grp.map(k => C.abs(P(z[k]))));
    if (C.abs(P(r)) <= 10 * before + 1e-15 * a.reduce((s, c) => s + C.abs(c), 0) * Math.pow(1 + C.abs(r), n)) {
      grp.forEach(k => { z[k] = r; used[k] = true; });
    }
  }
  z = z.map(r => {
    const s = 1 + C.abs(r);
    if (Math.abs(r[1]) < 1e-9 * s) r = [r[0], 0];
    if (Math.abs(r[0]) < 1e-12 * s) r = [0, r[1]];
    return r;
  });
  return roots.concat(z).sort((p, q) => (p[1] !== 0) - (q[1] !== 0) || p[0] - q[0] || p[1] - q[1]);
}
function polyEval(coef, z) { return coef.reduce((s, c) => C.add(C.mul(s, z), c), [0, 0]); }

// --- eliminación de Gauss-Jordan con pivoteo parcial (reales o complejos) ---
function rref(A, ncols, steps) {
  const R = A.map(r => r.map(c => [c[0], c[1]]));
  const m = R.length, n = R[0].length, nc = ncols ?? n;
  let scale = 0;
  R.forEach(r => r.forEach(c => { scale = Math.max(scale, C.abs(c)); }));
  const tol = 1e-11 * Math.max(scale, 1e-300) * Math.max(m, n);
  const piv = [];
  let row = 0;
  for (let col = 0; col < nc && row < m; col++) {
    let best = row;
    for (let i = row + 1; i < m; i++) if (C.abs(R[i][col]) > C.abs(R[best][col])) best = i;
    if (C.abs(R[best][col]) <= tol) { for (let i = row; i < m; i++) R[i][col] = [0, 0]; continue; }
    if (best !== row) { [R[best], R[row]] = [R[row], R[best]]; steps && steps.push({ op: `F${sub(row + 1)} ↔ F${sub(best + 1)}` }); }
    const p = R[row][col];
    if (!(p[0] === 1 && p[1] === 0)) {
      R[row] = R[row].map(c => C.div(c, p));
      steps && steps.push({ op: `F${sub(row + 1)} ← F${sub(row + 1)} ÷ (${fc(p, 'rect')})` });
    }
    R[row][col] = [1, 0];
    for (let i = 0; i < m; i++) {
      if (i === row) continue;
      const f = R[i][col];
      if (C.abs(f) === 0) continue;
      R[i] = R[i].map((c, j) => C.sub(c, C.mul(f, R[row][j])));
      R[i][col] = [0, 0];
      steps && steps.push({ op: `F${sub(i + 1)} ← F${sub(i + 1)} − (${fc(f, 'rect')})·F${sub(row + 1)}` });
    }
    R.forEach(r => r.forEach(c => { if (Math.abs(c[0]) <= tol) c[0] = 0; if (Math.abs(c[1]) <= tol) c[1] = 0; }));
    steps && steps.push({ mat: R.map(r => r.map(c => c.slice())) });
    piv.push(col);
    row++;
  }
  return { R, piv, rank: piv.length };
}
function solveLin(A, b, steps) {
  const n = A[0].length;
  const aug = A.map((r, i) => [...r, b[i]]);
  const { R, piv } = rref(aug, n, steps);
  if (R.some(r => r.slice(0, n).every(c => C.abs(c) === 0) && C.abs(r[n]) > 0)) return { type: 'none', R, piv };
  if (piv.length < n) return { type: 'inf', R, piv };
  const x = Array(n);
  piv.forEach((c, i) => { x[c] = R[i][n]; });
  return { type: 'one', x, R, piv };
}
// solución paramétrica para sistemas con infinitas soluciones
function paramText(R, piv, n, name) {
  const free = [];
  for (let c = 0; c < n; c++) if (!piv.includes(c)) free.push(c);
  const t = {};
  free.forEach((c, k) => { t[c] = 't' + sub(k + 1); });
  const lines = [];
  piv.forEach((c, i) => {
    let s = name(c) + ' = ' + fc(R[i][n], 'rect');
    free.forEach(f => {
      const k = R[i][f];
      if (C.abs(k) === 0) return;
      const neg = isReal(k) ? k[0] > 0 : true;
      const mag = isReal(k) ? fnum(Math.abs(k[0]), 'auto') : '(' + fc(k, 'rect') + ')';
      s += (neg ? ' − ' : ' + ') + (mag === '1' ? '' : mag + '·') + t[f];
    });
    lines.push(s);
  });
  free.forEach(f => lines.push(name(f) + ' = ' + t[f] + ' (libre)'));
  return lines;
}

// --- operaciones de matrices con pares ---
const MX = {
  dims: A => [A.length, A[0].length],
  add: (A, B, s = 1) => {
    if (A.length !== B.length || A[0].length !== B[0].length) throw Error('A y B deben tener el mismo tamaño');
    return A.map((r, i) => r.map((c, j) => C.add(c, C.sc(B[i][j], s))));
  },
  mul: (A, B) => {
    if (A[0].length !== B.length) throw Error('Para A·B, las columnas de A deben ser igual a las filas de B');
    return A.map(r => B[0].map((_, j) => r.reduce((s, c, k) => C.add(s, C.mul(c, B[k][j])), [0, 0])));
  },
  scale: (A, k) => A.map(r => r.map(c => C.mul(c, k))),
  T: A => A[0].map((_, j) => A.map(r => r[j])),
  id: n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => [i === j ? 1 : 0, 0])),
  sq: A => { if (A.length !== A[0].length) throw Error('La matriz debe ser cuadrada'); },
  det(A) {
    MX.sq(A);
    const n = A.length, R = A.map(r => r.map(c => c.slice()));
    let d = [1, 0], norm = 1;
    R.forEach(r => { norm *= Math.max(1e-300, Math.hypot(...r.map(C.abs))); });
    for (let c = 0; c < n; c++) {
      let b = c;
      for (let i = c + 1; i < n; i++) if (C.abs(R[i][c]) > C.abs(R[b][c])) b = i;
      if (C.abs(R[b][c]) === 0) return [0, 0];
      if (b !== c) { [R[b], R[c]] = [R[c], R[b]]; d = C.neg(d); }
      d = C.mul(d, R[c][c]);
      for (let i = c + 1; i < n; i++) {
        const f = C.div(R[i][c], R[c][c]);
        for (let j = c; j < n; j++) R[i][j] = C.sub(R[i][j], C.mul(f, R[c][j]));
      }
    }
    return C.abs(d) < 1e-12 * norm ? [0, 0] : d;
  },
  inv(A) {
    MX.sq(A);
    const n = A.length;
    const { R, rank } = rref(A.map((r, i) => [...r, ...MX.id(n)[i]]), n);
    if (rank < n) throw Error('La matriz es singular (det = 0): no tiene inversa');
    return R.map(r => r.slice(n));
  },
  pow(A, p) {
    MX.sq(A);
    if (!Number.isInteger(p)) throw Error('La potencia debe ser un entero');
    let B = p < 0 ? MX.inv(A) : A, e = Math.abs(p), Rm = MX.id(A.length);
    while (e > 0) { if (e & 1) Rm = MX.mul(Rm, B); B = MX.mul(B, B); e >>= 1; }
    return Rm;
  },
  trace: A => { MX.sq(A); return A.reduce((s, r, i) => C.add(s, r[i]), [0, 0]); },
  toM: A => A.map(r => r.map(c => isReal(c) ? c[0] : M.complex(c[0], c[1]))),
  eig(A) {
    MX.sq(A);
    let r;
    try { r = M.eigs(MX.toM(A)); } catch (e) { throw Error('No se pudieron calcular los valores propios: ' + trErr(e)); }
    const out = (r.eigenvectors || []).map(o => {
      let v = (Array.isArray(o.vector) ? o.vector : o.vector.valueOf()).map(toC);
      let big = v.reduce((b, c) => C.abs(c) > C.abs(b) ? c : b, [0, 0]);
      if (C.abs(big) > 0) v = v.map(c => C.div(c, big));
      return { val: toC(o.value), vec: v };
    });
    if (!out.length) return (Array.isArray(r.values) ? r.values : r.values.valueOf()).map(x => ({ val: toC(x), vec: null }));
    return out;
  }
};

// --- polinomios (coeficientes ascendentes, reales) ---
const PL = {
  mul: (a, b) => { const r = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; },
  add: (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] || 0) + (b[i] || 0)),
  ev: (a, x) => a.reduceRight((s, c) => s * x + c, 0)
};
function fsig(x, d = 8) {
  if (x === 0) return '0';
  return pexp(M.format(x, { precision: d, lowerExp: -6, upperExp: 9 }).replace(/(\.\d*?)0+(?=e|$)/, '$1').replace(/\.(?=e|$)/, ''));
}
function polyStr(a, v = 'x') {
  const scale = Math.max(...a.map(Math.abs), 1e-300);
  let s = '';
  for (let i = a.length - 1; i >= 0; i--) {
    let c = a[i];
    if (Math.abs(c) < 1e-12 * scale) continue;
    const neg = c < 0; c = Math.abs(c);
    const cs = fsig(c);
    const mon = i === 0 ? cs : (cs === '1' ? '' : cs) + v + (i > 1 ? sup(i) : '');
    s += s ? (neg ? ' − ' : ' + ') + mon : (neg ? '−' : '') + mon;
  }
  return s || '0';
}

// --- búsqueda de todas las raíces reales de f en [a, b] ---
function realRoots(f, a, b, N = 2000) {
  const h = (b - a) / N, xs = [], fs = [];
  for (let i = 0; i <= N; i++) { const x = a + i * h; xs.push(x); let y; try { y = f(x); } catch (e) { y = NaN; } fs.push(y); }
  const ok = y => isFinite(y);
  const roots = [];
  const near = x => roots.some(r => Math.abs(r - x) < h * 0.6);
  for (let i = 0; i < N; i++) {
    const f0 = fs[i], f1 = fs[i + 1];
    if (!ok(f0) || !ok(f1)) continue;
    if (f0 === 0) { if (!near(xs[i])) roots.push(xs[i]); continue; }
    if (f0 * f1 < 0) {
      let lo = xs[i], hi = xs[i + 1], flo = f0;
      for (let k = 0; k < 200 && hi - lo > 1e-15 * (1 + Math.abs(lo)); k++) {
        const m = (lo + hi) / 2, fm = f(m);
        if (fm === 0) { lo = hi = m; break; }
        if (flo * fm < 0) hi = m; else { lo = m; flo = fm; }
      }
      const r = (lo + hi) / 2;
      if (Math.abs(f(r)) < Math.min(Math.abs(f0), Math.abs(f1)) && !near(r)) roots.push(r);
    }
  }
  if (ok(fs[N]) && fs[N] === 0 && !near(xs[N])) roots.push(xs[N]);
  let fmax = 0;
  fs.forEach(y => { if (ok(y)) fmax = Math.max(fmax, Math.abs(y)); });
  for (let i = 1; i < N; i++) {
    const y0 = Math.abs(fs[i - 1]), y1 = Math.abs(fs[i]), y2 = Math.abs(fs[i + 1]);
    if (!(y1 <= y0 && y1 <= y2) || !ok(fs[i - 1]) || !ok(fs[i + 1]) || fs[i - 1] * fs[i + 1] < 0) continue;
    let lo = xs[i - 1], hi = xs[i + 1];
    const g = x => Math.abs(f(x));
    for (let k = 0; k < 120; k++) {
      const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618;
      if (g(m1) < g(m2)) hi = m2; else lo = m1;
    }
    const r = (lo + hi) / 2;
    if (g(r) < 1e-10 * (1 + fmax) && !near(r)) roots.push(r);
  }
  return roots.sort((p, q) => p - q);
}

// --- expresiones con matrices: A·B + C⁻¹ − 2D, Aᵀ, det(A), I ---
const MXE = (() => {
  const SUPS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
  const FN = { det: 'det', inv: 'inv', inversa: 'inv', t: 'T', trans: 'T', transpuesta: 'T', tr: 'tr', traza: 'tr', rango: 'rank', rank: 'rank', rref: 'rref' };
  function lex(s) {
    const T = [];
    let i = 0;
    s = String(s).replace(/−/g, '-').replace(/[×*]/g, '·').replace(/÷/g, '/');
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      let m;
      if ((m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+\-]?\d+)?/i))) { T.push({ k: 'n', v: [parseFloat(m[0]), 0] }); i += m[0].length; continue; }
      if ((m = s.slice(i).match(/^[a-záéíóú]{2,}/i)) && FN[m[0].toLowerCase()] && s.slice(i + m[0].length).trimStart()[0] === '(') { T.push({ k: 'f', v: FN[m[0].toLowerCase()] }); i += m[0].length; continue; }
      if (/[ij]/.test(c)) { T.push({ k: 'n', v: [0, 1] }); i++; continue; }
      if (c === 'T') { T.push(s.slice(i + 1).trimStart()[0] === '(' ? { k: 'f', v: 'T' } : { k: 'T' }); i++; continue; }
      if (c === 'I') { T.push({ k: 'I' }); i++; continue; }
      if (/[A-H]/.test(c)) { T.push({ k: 'm', v: c }); i++; continue; }
      if (c === '°') { i++; continue; }
      if ('+-·/^()∠'.includes(c)) { T.push({ k: c }); i++; continue; }
      if (c === 'ᵀ' || c === "'") { T.push({ k: 'T' }); i++; continue; }
      if (SUPS[c]) { let e = ''; while (i < s.length && SUPS[s[i]]) e += SUPS[s[i++]]; T.push({ k: 'sp', v: e }); continue; }
      throw Error(`No entiendo «${c}» en la expresión`);
    }
    return T;
  }
  // valores: {t:'s', v:[re,im]} escalar, {t:'m', v:M} matriz, {t:'i', v:k} k·I
  const S_ = v => ({ t: 's', v }), Mx = v => ({ t: 'm', v }), Id = v => ({ t: 'i', v });
  const scM = (A, k) => A.map(r => r.map(c => C.mul(c, k)));
  function add(a, b, s) {
    if (s < 0) b = neg(b);
    if (a.t === 's' && b.t === 's') return S_(C.add(a.v, b.v));
    if (a.t === 'i' && b.t === 'i') return Id(C.add(a.v, b.v));
    if (a.t === 'm' && b.t === 'm') return Mx(MX.add(a.v, b.v));
    if (a.t === 'm' && b.t === 'i' || a.t === 'i' && b.t === 'm') {
      const A = a.t === 'm' ? a.v : b.v, k = a.t === 'i' ? a.v : b.v;
      MX.sq(A);
      return Mx(MX.add(A, scM(MX.id(A.length), k)));
    }
    throw Error('No se puede sumar un número con una matriz; usa k·I si quieres sumar a la diagonal');
  }
  function neg(a) { return a.t === 'm' ? Mx(scM(a.v, [-1, 0])) : { t: a.t, v: C.neg(a.v) }; }
  function mul(a, b) {
    if (a.t === 'm' && b.t === 'm') return Mx(MX.mul(a.v, b.v));
    if (a.t === 'm') return Mx(scM(a.v, b.v));
    if (b.t === 'm') return Mx(scM(b.v, a.v));
    if (a.t === 'i' || b.t === 'i') return Id(C.mul(a.v, b.v));
    return S_(C.mul(a.v, b.v));
  }
  function div(a, b) {
    if (b.t !== 's') throw Error('No se divide entre una matriz: multiplica por su inversa, por ejemplo A·B⁻¹');
    if (a.t === 'm') return Mx(scM(a.v, C.div([1, 0], b.v)));
    return { t: a.t, v: C.div(a.v, b.v) };
  }
  function pow(a, e) {
    if (e === 'T') return a.t === 'm' ? Mx(MX.T(a.v)) : a;
    const n = +e;
    if (!Number.isInteger(n)) throw Error('La potencia de una matriz debe ser un entero');
    if (a.t === 'm') return Mx(MX.pow(a.v, n));
    let r = [1, 0];
    for (let k = 0; k < Math.abs(n); k++) r = C.mul(r, a.v);
    if (n < 0) r = C.div([1, 0], r);
    return { t: a.t, v: r };
  }
  function fn(f, a) {
    if (a.t === 'i') {
      if (f === 'T') return a;
      if (f === 'inv') return Id(C.div([1, 0], a.v));
      throw Error(`${f}(I) necesita saber el tamaño de I; usa una matriz`);
    }
    if (a.t === 's') {
      if (f === 'T' || f === 'det' || f === 'tr') return a;
      if (f === 'inv') return S_(C.div([1, 0], a.v));
      throw Error('Esa función es para matrices');
    }
    if (f === 'det') return S_(MX.det(a.v));
    if (f === 'inv') return Mx(MX.inv(a.v));
    if (f === 'T') return Mx(MX.T(a.v));
    if (f === 'tr') return S_(MX.trace(a.v));
    if (f === 'rank') return S_([rref(a.v).rank, 0]);
    return Mx(rref(a.v).R);
  }
  function evaluate(src, get) {
    const T = lex(src);
    if (!T.length) throw Error('Escribe una expresión, por ejemplo A·B + C');
    let p = 0;
    const peek = () => T[p], eat = k => { if (T[p] && T[p].k === k) return T[p++]; return null; };
    const need = k => { if (!eat(k)) throw Error(k === ')' ? 'Falta cerrar un paréntesis' : `Falta «${k}»`); };
    const starts = t => t && ['n', 'm', 'I', 'f', '('].includes(t.k);
    function expr() {
      let a = term();
      for (;;) { if (eat('+')) a = add(a, term(), 1); else if (eat('-')) a = add(a, term(), -1); else return a; }
    }
    function term() {
      let a = unary();
      for (;;) {
        if (eat('·')) a = mul(a, unary());
        else if (eat('/')) a = div(a, unary());
        else if (starts(peek())) a = mul(a, power());
        else return a;
      }
    }
    function unary() { if (eat('-')) return neg(unary()); if (eat('+')) return unary(); return power(); }
    function expo() {
      if (eat('T')) return 'T';
      const t = peek();
      if (t && t.k === 'm' && t.v === 'T') { p++; return 'T'; }
      let sg = 1;
      if (eat('(')) { const v = expr(); need(')'); if (v.t !== 's' || !isReal(v.v)) throw Error('El exponente debe ser un número real'); return String(v.v[0]); }
      if (eat('-')) sg = -1;
      const n = eat('n');
      if (!n) throw Error('Después de ^ va un número entero o T');
      return String(sg * n.v[0]);
    }
    function power() {
      let a = primary();
      for (;;) {
        if (eat('T')) a = pow(a, 'T');
        else if (peek() && peek().k === 'sp') { const e = T[p++].v; if (!/^-?\d+$/.test(e)) throw Error('Exponente mal escrito'); a = pow(a, e); }
        else if (eat('^')) a = pow(a, expo());
        else return a;
      }
    }
    function primary() {
      const t = T[p++];
      if (!t) throw Error('La expresión termina antes de tiempo');
      if (t.k === 'n') {
        if (!eat('∠')) return S_(t.v);
        const sg = eat('-') ? -1 : 1, an = eat('n');
        if (!an) throw Error('Después de ∠ va el ángulo, por ejemplo 5∠30');
        const th = sg * an.v[0] * (DEG() ? Math.PI / 180 : 1);
        return S_([t.v[0] * Math.cos(th), t.v[0] * Math.sin(th)]);
      }
      if (t.k === 'I') return Id([1, 0]);
      if (t.k === 'm') return Mx(get(t.v));
      if (t.k === 'f') { need('('); const v = expr(); need(')'); return fn(t.v, v); }
      if (t.k === '(') { const v = expr(); need(')'); return v; }
      throw Error('Hay un símbolo fuera de lugar en la expresión');
    }
    const r = expr();
    if (p < T.length) throw Error('Sobra algo al final de la expresión');
    if (r.t === 'i') throw Error('El resultado es k·I sin tamaño; combínalo con una matriz');
    return r;
  }
  return { evaluate };
})();
