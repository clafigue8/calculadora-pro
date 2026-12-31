// ===== Cálculo: integrales, derivadas, sumatorias, productorias y límites =====
// Siempre en radianes, como en los libros de cálculo.
function withRad(fn) { const o = S.ang; S.ang = 'rad'; try { return fn(); } finally { S.ang = o; } }
// pone v = val mientras corre fn, para que las operaciones de adentro también lo vean
function bindVar(v, val, sc, fn) {
  const had = Object.prototype.hasOwnProperty.call(BOUND, v), old = BOUND[v];
  BOUND[v] = val; sc.set(v, val);
  try { return fn(); } finally { if (had) BOUND[v] = old; else delete BOUND[v]; }
}
function innerF(fs, v = 'x') {
  let code;
  try { code = M.compile(fs); } catch (e) { throw Error(trErr(e)); }
  const sc = scope();
  return x => withRad(() => bindVar(v, typeof x === 'number' ? x : M.complex(x[0], x[1]), sc, () => toC(code.evaluate(sc))));
}
const realOf = (v, what) => { const c = toC(v); if (!isReal(c)) throw Error(what + ' debe ser real'); return c[0]; };

// --- integral definida: Gauss–Kronrod 7-15 adaptativa ---
const GKX = [0.991455371120812639, 0.949107912342758525, 0.864864423359769073, 0.741531185599394440, 0.586087235467691130, 0.405845151377397167, 0.207784955007898468, 0];
const GKW = [0.022935322010529225, 0.063092092629978553, 0.104790010322250184, 0.140653259715525919, 0.169004726639267903, 0.190350578064785410, 0.204432940075298892, 0.209482141084727828];
const GW = [0.129484966168869693, 0.279705391489276668, 0.381830050505118945, 0.417959183673469388];
function gk(f, a, b) {
  const c = (a + b) / 2, h = (b - a) / 2;
  let K = C.sc(f(c), GKW[7]), G = C.sc(f(c), GW[3]);
  for (let j = 0; j < 7; j++) {
    const v = C.add(f(c - h * GKX[j]), f(c + h * GKX[j]));
    K = C.add(K, C.sc(v, GKW[j]));
    if (j % 2 === 1) G = C.add(G, C.sc(v, GW[(j - 1) / 2]));
  }
  return { v: C.sc(K, h), e: C.abs(C.sub(K, G)) * Math.abs(h) };
}
function integrate(f, a, b) {
  let evals = 0;
  const g = x => { evals++; const v = f(x); if (!isFinite(v[0]) || !isFinite(v[1])) throw Error('La función no está definida en ' + (f.v || 'x') + ' = ' + fnum(x, 'auto') + ' dentro del intervalo'); return v; };
  const tot = gk(g, a, b);
  const tol = Math.max(1e-13, 1e-12 * C.abs(tot.v));
  const rec = (a, b, r, d) => {
    if (r.e <= tol * (b - a) / Math.max(1e-300, Math.abs(B - A)) || d > 40 || evals > 300000) return r.v;
    const m = (a + b) / 2;
    return C.add(rec(a, m, gk(g, a, m), d + 1), rec(m, b, gk(g, m, b), d + 1));
  };
  const A = a, B = b;
  const v = rec(a, b, tot, 0);
  if (evals > 300000) throw Error('La integral no converge (¿es impropia o divergente?)');
  return v;
}
function nint(fs, lo, hi, vb = 'x') {
  let a = realOf(lo, 'El límite inferior'), b = realOf(hi, 'El límite superior');
  if (a === b) return 0;
  let s = 1;
  if (a > b) { [a, b] = [b, a]; s = -1; }
  const F = innerF(fs, vb);
  const f = x => F(x);
  f.v = vb;
  let v;
  if (a === -Infinity && b === Infinity) v = integrate(t => C.sc(f(t / (1 - t * t)), (1 + t * t) / (1 - t * t) ** 2), -1, 1);
  else if (b === Infinity) v = integrate(t => C.sc(f(a + t / (1 - t)), 1 / (1 - t) ** 2), 0, 1);
  else if (a === -Infinity) v = integrate(t => C.sc(f(b - t / (1 - t)), 1 / (1 - t) ** 2), 0, 1);
  else v = integrate(t => C.sc(f(a + (b - a) * t * t * (3 - 2 * t)), (b - a) * 6 * t * (1 - t)), 0, 1);
  v = C.sc(v, s);
  return cval(v);
}
const cval = v => {
  const re = Math.abs(v[0]) < 1e-14 * Math.max(1, Math.abs(v[1])) ? 0 : v[0];
  const im = Math.abs(v[1]) < 1e-12 * Math.max(1, Math.abs(v[0])) ? 0 : v[1];
  return im === 0 ? re : M.complex(re, im);
};

// --- derivada: simbólica con math.js, numérica de respaldo ---
const toNative = fs => fs.replace(/\blog\(/g, 'log10(').replace(/\bln\(/g, 'log(').replace(/\broot\(/g, 'nthRoot(');
function derivNode(fs, v = 'x') { return derivNodeN(toNative(fs), v); }
// fs ya en nombres de math.js (log natural = log)
function derivNodeN(fs, v = 'x') {
  let node;
  try { node = M.derivative(M.parse(fs), v); } catch (e) { return null; }
  try { node = M.simplify(node); } catch (e) { /* deja sin simplificar */ }
  try {
    const r = M.rationalize(node);
    const nd = t => (t.match(/\//g) || []).length;
    const a = r.toString(), b = node.toString();
    if (nd(a) < nd(b) || nd(a) === nd(b) && a.length < b.length) node = r;
  } catch (e) { /* no es racional */ }
  return node;
}
function nder(fs, at, w = 'x') {
  const z = toC(at);
  const node = derivNode(fs, w);
  if (node) {
    try {
      // la derivada ya viene con los nombres de math.js (log es el natural) y en radianes
      const sc = scope({ log: (x, b) => b === undefined ? M.log(x) : M.log(x, b) });
      const v = withRad(() => toC(bindVar(w, isReal(z) ? z[0] : M.complex(z[0], z[1]), sc, () => node.evaluate(sc))));
      if (isFinite(v[0]) && isFinite(v[1])) return cval(v);
    } catch (e) { /* numérica */ }
  }
  if (!isReal(z)) throw Error('No pude derivar en un punto complejo');
  const F = innerF(fs, w), x = z[0];
  // diferencias centrales con extrapolación de Richardson
  let h = 0.1 * Math.max(1, Math.abs(x)), R = [];
  for (let k = 0; k < 8; k++, h /= 2) {
    const row = [C.sc(C.sub(F(x + h), F(x - h)), 1 / (2 * h))];
    for (let j = 1; j <= k; j++) row[j] = C.sc(C.sub(C.sc(row[j - 1], 4 ** j), R[k - 1][j - 1]), 1 / (4 ** j - 1));
    R.push(row);
  }
  const v = R[7][7];
  if (!isFinite(v[0])) throw Error('La función no es derivable en ' + w + ' = ' + fnum(x, 'auto'));
  return cval(snapC(v));
}

// --- sumatoria y productoria ---
function intBound(v, what) {
  const x = realOf(v, what);
  if (Math.abs(x) === Infinity) return x;
  if (Math.abs(x - Math.round(x)) > 1e-9) throw Error(what + ' debe ser un entero');
  return Math.round(x);
}
function nsum(fs, lo, hi, v = 'x') {
  const vv = v;
  const a = intBound(lo, 'El inicio'), b = intBound(hi, 'El final');
  if (a === -Infinity) throw Error('La sumatoria debe empezar en un número');
  if (b < a) return 0;
  const F = innerF(fs, v);
  if (b !== Infinity) {
    if (b - a > 2e6) throw Error('Son demasiados términos (máximo 2 000 000)');
    let s = [0, 0], c = [0, 0];
    for (let k = a; k <= b; k++) { const y = C.sub(F(k), c), t = C.add(s, y); c = C.sub(C.sub(t, s), y); s = t; }
    return cval(s);
  }
  // serie infinita
  const N = a + 20000, P = [];
  let s = [0, 0], c = [0, 0], last = [];
  for (let k = a; k <= N + 12; k++) {
    const v = F(k);
    if (!isFinite(v[0]) || !isFinite(v[1])) throw Error('Un término no está definido en ' + vv + ' = ' + k);
    const y = C.sub(v, c), t = C.add(s, y); c = C.sub(C.sub(t, s), y); s = t;
    if (k >= N) { P.push(s); last.push(v); }
  }
  const tAbs = C.abs(last[0]);
  if (tAbs > 1e-3 * Math.max(1, C.abs(s))) throw Error('La serie no converge (los términos no tienden a 0)');
  const alt = last.every((v, k) => k === 0 || Math.sign(v[0]) !== Math.sign(last[k - 1][0]));
  if (alt) {
    // promedios repetidos de las sumas parciales (aceleración tipo Euler)
    let Q = P;
    while (Q.length > 1) Q = Q.slice(1).map((q, k) => C.sc(C.add(q, Q[k]), 0.5));
    return cval(Q[0]);
  }
  // cola ≈ integral de N + ½ a ∞ (Euler–Maclaurin)
  let tail;
  try { tail = toC(nint(fs, N + 12.5, Infinity, vv)); } catch (e) { tail = [Infinity, 0]; }
  if (!isFinite(tail[0])) return Infinity;
  return cval(C.add(P[P.length - 1], tail));
}
function nprod(fs, lo, hi, v = 'x') {
  const a = intBound(lo, 'El inicio'), b = intBound(hi, 'El final');
  if (!isFinite(a) || !isFinite(b)) throw Error('La productoria necesita límites finitos');
  if (b < a) return 1;
  if (b - a > 2e6) throw Error('Son demasiados factores (máximo 2 000 000)');
  const F = innerF(fs, v);
  let p = [1, 0];
  for (let k = a; k <= b; k++) p = C.mul(p, F(k));
  return cval(p);
}

// redondea a una fracción sencilla cuando el valor numérico está a 1e-8 de ella
function snap(x) {
  if (!isFinite(x) || x === 0) return x;
  for (let q = 1; q <= 720; q++) { const p = Math.round(x * q); if (Math.abs(x - p / q) < 1e-8 * Math.max(1, Math.abs(x))) return p / q; }
  return x;
}
const snapC = z => [snap(z[0]), snap(z[1])];
// --- límites ---
function sideLimit(F, a, dir) {
  // f(a + dir·h) con h → 0, o x → ±∞ con x = dir/h
  const pt = h => a === Infinity || a === -Infinity ? (a > 0 ? 1 : -1) / h : a + dir * h;
  let h = 0.1, R = [], vals = [];
  for (let k = 0; k < 20; k++, h /= 2) {
    const v = F(pt(h));
    vals.push(v);
    if (k < 14) {
      const row = [v];
      for (let j = 1; j <= k; j++) row[j] = C.sc(C.sub(C.sc(row[j - 1], 2 ** j), R[k - 1][j - 1]), 1 / (2 ** j - 1));
      R.push(row);
    }
  }
  const big = vals.slice(-5).map(C.abs);
  if (big.every(isFinite) && big[4] > 1e4 && big.every((b, k) => k === 0 || b > big[k - 1] * 1.3)) {
    const sg = Math.sign(vals[vals.length - 1][0]);
    return [sg * Infinity, 0];
  }
  // mejor diagonal: la de menor cambio
  let best = vals[vals.length - 1], bd = Infinity;
  for (let k = 3; k < 14; k++) for (let j = 1; j <= Math.min(k, 5); j++) {
    const d = C.abs(C.sub(R[k][j], R[k - 1][j - 1]));
    if (isFinite(d) && d < bd) { bd = d; best = R[k][j]; }
  }
  if (!isFinite(best[0])) best = vals[13];
  return best;
}
function nlim(fs, to, v = 'x') {
  const a = realOf(to, 'El punto del límite');
  const F = innerF(fs, v);
  const near = (u, v) => u[0] === v[0] || isFinite(u[0]) && isFinite(v[0]) && C.abs(C.sub(u, v)) <= 1e-6 * Math.max(1, C.abs(u), C.abs(v));
  if (!isFinite(a)) return cval(snapC(sideLimit(F, a, 1)));
  const R = snapC(sideLimit(F, a, 1)), L = snapC(sideLimit(F, a, -1));
  const sh = z => Math.abs(z[0]) === Infinity ? (z[0] > 0 ? '+∞' : '−∞') : fc(z);
  if (!near(R, L)) throw Error(`El límite no existe: por la izquierda tiende a ${sh(L)} y por la derecha a ${sh(R)}`);
  return cval(isFinite(R[0]) ? snapC(C.sc(C.add(R, L), 0.5)) : R);
}

const CALC_FNS = { nint, nder, nsum, nprod, nlim };

// --- derivada simbólica como fila natural ---
const FNAME = { log: 'ln', log10: 'log', nthRoot: 'root' };
function nodeRow(n) {
  const P = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
  const prec = m => m.type === 'OperatorNode' ? (m.fn === 'unaryMinus' ? 2 : P[m.op] || 4) : m.type === 'ConstantNode' && m.value < 0 ? 2 : 5;
  const par = r => [NC('('), ...r, NC(')')];
  const go = (m) => {
    if (m.type === 'ParenthesisNode') return go(m.content);
    if (m.type === 'ConstantNode') {
      const v = m.value;
      if (typeof v !== 'number') return rowFromText(String(v));
      return realRow(v, true);
    }
    if (m.type === 'SymbolNode') return [NC(m.name === 'pi' ? 'π' : m.name === 'e' ? 'ℯ' : m.name)].flatMap(c => c.v.length > 1 ? rowFromText(c.v) : [c]);
    if (m.type === 'FunctionNode') {
      const nm = m.fn.name || String(m.fn);
      const A = m.args.map(go);
      if (nm === 'sqrt') return [{ t: 'sqrt', a: A[0] }];
      if (nm === 'nthRoot') return [{ t: 'root', n: A[1] || [NC('2')], a: A[0] }];
      if (nm === 'abs') return [{ t: 'abs', a: A[0] }];
      if (nm === 'exp') return [NC('ℯ'), { t: 'pow', e: A[0] }];
      const out = [...rowFromText(FNAME[nm] || nm), NC('(')];
      A.forEach((r, k) => { if (k) out.push(NC(',')); out.push(...r); });
      out.push(NC(')'));
      return out;
    }
    if (m.type === 'OperatorNode') {
      const [x, y] = m.args;
      if (m.fn === 'unaryMinus') { const r = go(x); return [NC('−'), ...(prec(x) <= 2 ? par(r) : r)]; }
      if (m.fn === 'unaryPlus') return go(x);
      if (m.op === '/') return [{ t: 'frac', n: go(x), d: go(y) }];
      if (m.op === '^') {
        const b = go(x);
        const bx = x.type === 'SymbolNode' || (x.type === 'ConstantNode' && x.value >= 0) || x.type === 'FunctionNode' ? b : par(b);
        return [...bx, { t: 'pow', e: go(y) }];
      }
      if (m.op === '*') {
        const l = go(x), r = go(y);
        const L = prec(x) < 2 ? par(l) : l, Rr = prec(y) <= 2 && !(y.type === 'OperatorNode' && y.op === '/') ? par(r) : r;
        const lastL = L[L.length - 1], firstR = Rr[0];
        const juxt = lastL && firstR && lastL.t === 'c' && /[0-9)πℯ]/.test(lastL.v) && !(firstR.t === 'c' && /[0-9.]/.test(firstR.v));
        return juxt ? [...L, ...Rr] : [...L, NC('×'), ...Rr];
      }
      if (m.op === '+' || m.op === '-') {
        const l = go(x), r = go(y);
        const Rr = m.op === '-' && prec(y) <= 1 ? par(r) : r;
        if (m.op === '+' && Rr[0] && Rr[0].t === 'c' && Rr[0].v === '−') return [...l, NC('−'), ...Rr.slice(1)];
        return [...l, NC(m.op === '+' ? '+' : '−'), ...Rr];
      }
      return rowFromText(m.toString());
    }
    return rowFromText(m.toString());
  };
  return go(n);
}

// --- derivadas simbólicas con varias letras, también encadenadas (∂/∂y de ∂/∂x …) ---
// devuelve el texto en nombres de math.js; cada derivada se resuelve de adentro hacia afuera
function symNative(row, steps) {
  const subs = [];
  const walk = r => (r || []).map(n => {
    if (n.t === 'c') return n;
    if (n.t === 'der') {
      const w = varOf(n), inner = symNative(n.f, steps);
      const node = derivNodeN(inner, w);
      if (!node) throw Error('No pude derivar esa expresión simbólicamente');
      const fv = freeVars(n.f);
      if (steps) steps.push({ t: 'Derivo respecto a ' + w + (fv.size > 1 ? ' (' + [...fv].filter(v => v !== w).join(', ') + (fv.size > 2 ? ' quedan' : ' queda') + ' como constante' + (fv.size > 2 ? 's' : '') + '):' : ':'), r: [{ t: 'frac', n: [NC(fv.size > 1 ? '∂' : 'd')], d: [NC(fv.size > 1 ? '∂' : 'd'), NC(w)] }, NC('('), ...n.f, NC(')'), NC('='), ...nodeRow(node)] });
      subs.push('(' + node.toString() + ')');
      return NC('§' + (subs.length - 1) + '§');
    }
    if (n.t in BINDS) throw Error('Con letras sin valor no puedo calcular integrales, sumatorias ni límites');
    const m = { ...n };
    SLOTS[n.t].forEach(k => { if (k !== 'w') m[k] = walk(n[k]); });
    return m;
  });
  const s = toNative(prep(serRow(walk(row))));
  return s.replace(/§(\d+)§/g, (_, k) => subs[+k]);
}
