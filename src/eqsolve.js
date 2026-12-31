// ===== Resolver y desarrollar dentro de la calculadora =====
const numS = n => String(n).replace(/^-/, '−');
// coeficientes de un polinomio (ascendentes) a partir de una función compleja; null si no es polinomio
function polyFromFn(f) {
  const N = 16, vals = [];
  try {
    for (let k = 0; k < N; k++) {
      const v = f([Math.cos(2 * Math.PI * k / N), Math.sin(2 * Math.PI * k / N)]);
      if (!isFinite(v[0]) || !isFinite(v[1])) return null;
      vals.push(v);
    }
    const co = [];
    for (let j = 0; j < N; j++) {
      let s = [0, 0];
      for (let k = 0; k < N; k++) { const a = -2 * Math.PI * j * k / N; s = C.add(s, C.mul(vals[k], [Math.cos(a), Math.sin(a)])); }
      co.push(C.sc(s, 1 / N));
    }
    const mx = Math.max(...co.map(C.abs));
    co.forEach(c => {
      if (Math.abs(c[0]) < 1e-11 * mx) c[0] = 0;
      if (Math.abs(c[1]) < 1e-11 * mx) c[1] = 0;
      const r0 = Math.round(c[0]); if (Math.abs(c[0] - r0) < 1e-10 * Math.max(1, Math.abs(c[0]))) c[0] = r0;
      const r1 = Math.round(c[1]); if (Math.abs(c[1] - r1) < 1e-10 * Math.max(1, Math.abs(c[1]))) c[1] = r1;
    });
    let deg = N - 1;
    while (deg > 0 && C.abs(co[deg]) === 0) deg--;
    if (deg > 10) return null;
    const P = co.slice(0, deg + 1);
    for (const z of [[0.37, 0.21], [2.3, 0], [-1.7, 0.4], [5.1, -0.3], [-12.5, 3]]) {
      const v = f(z), p = polyEval(P.slice().reverse(), z);
      if (!isFinite(v[0]) || !isFinite(v[1])) return null;
      if (C.abs(C.sub(v, p)) > 1e-7 * Math.max(1, C.abs(v), C.abs(p))) return null;
    }
    return P;
  } catch (e) { return null; }
}
// la letra que se está resolviendo o desarrollando (x, y, z o t)
let SV = 'x';
function compileX(str, v = SV) {
  const code = M.compile(str), sc = scope();
  return z => toC(bindVar(v, Math.abs(z[1]) === 0 ? z[0] : M.complex(z[0], z[1]), sc, () => code.evaluate(sc)));
}
function tryRational(str) {
  try {
    const r = M.rationalize(str, {}, true);
    if (r.variables.length !== 1 || r.variables[0] !== SV) return null;
    const nf = M.compile(r.numerator.toString()), df = M.compile(r.denominator.toString());
    const g = c => z => toC(c.evaluate({ [SV]: M.complex(z[0], z[1]) }));
    const num = polyFromFn(g(nf)), den = polyFromFn(g(df));
    if (!num || !den || den.length < 2) return null;
    return { num, den };
  } catch (e) { return null; }
}
// divide la fila raíz por los signos = de primer nivel
function splitEq(row) {
  const parts = [[]];
  row.forEach(n => { if (n.t === 'c' && n.v === '=') parts.push([]); else parts[parts.length - 1].push(n); });
  return parts;
}
const rowKey = r => JSON.stringify(r);
const xs = k => NC(SV + sub(k));
function rootLines(roots, exact) {
  let k = 0;
  return roots.map(r => {
    k++;
    const row = exact && r.ex ? r.ex : cpxRow(r.z, false);
    const L = [xs(k), NC('='), ...row];
    if (exact && r.ex) { const d = cpxRow(r.z, false); if (rowKey(d) !== rowKey(r.ex)) L.push(NC('≈'), ...d); }
    if (r.mult > 1) L.push(NC(r.mult === 2 ? '  (doble)' : r.mult === 3 ? '  (triple)' : `  (multiplicidad ${r.mult})`));
    return L;
  });
}
function divisors(n) {
  n = Math.abs(n);
  if (n === 0 || n > 1e10) return null;
  const d = [];
  for (let k = 1; k * k <= n; k++) if (n % k === 0) { d.push(k); if (k * k !== n) d.push(n / k); }
  return d.sort((a, b) => a - b);
}
function groupRoots(zs) {
  const out = [];
  zs.forEach(z => {
    const g = out.find(o => C.abs(C.sub(o.z, z)) < 1e-6 * Math.max(1, C.abs(z)));
    if (g) g.mult++; else out.push({ z, ex: null, mult: 1 });
  });
  out.forEach(o => { o.z = o.z.map(v => Math.abs(v) < 1e-12 ? 0 : v); const e = cpxRow(o.z, true); o.ex = e; });
  return out;
}
const polyEq = A => eqRow(polyRow(A, true), [NC('0')]);
function quadExact(a, b, c, steps) {
  const D = b * b - 4 * a * c;
  steps.push({ t: `Es cuadrática con a = ${numS(a)}, b = ${numS(b)}, c = ${numS(c)}.` });
  steps.push({ t: 'Discriminante:', r: [NC('Δ'), NC('='), NC('b'), { t: 'pow', e: [NC('2')] }, NC('−'), NC('4ac'), NC('='), NC(numS(D))] });
  steps.push({ t: D > 0 ? 'Δ > 0: dos raíces reales distintas.' : D === 0 ? 'Δ = 0: una raíz real doble.' : 'Δ < 0: dos raíces complejas conjugadas.' });
  steps.push({ t: 'Fórmula general:', r: [NC('x'), NC('='), { t: 'frac', n: [NC(numS(-b)), NC('±'), { t: 'sqrt', a: [NC(numS(D))] }], d: [NC(numS(2 * a))] }] });
  const sD = Math.sqrt(Math.abs(D));
  const zs = D >= 0 ? [[(-b + sD) / (2 * a), 0], [(-b - sD) / (2 * a), 0]] : [[-b / (2 * a), sD / (2 * a)], [-b / (2 * a), -sD / (2 * a)]];
  if (D === 0) return [{ z: zs[0], ex: realRow(zs[0][0], true), mult: 2 }];
  const [k, m] = Number.isSafeInteger(Math.abs(D)) && Math.abs(D) < 1e12 ? sqFree(Math.abs(D)) : [0, 0];
  if (m === 1 && D > 0) return zs.map(z => ({ z, ex: realRow(z[0], true), mult: 1 }));
  if (!m) return zs.map(z => ({ z, ex: null, mult: 1 }));
  const g = gcd(gcd(b, k), 2 * a), B = -b / g, K = k / g, Q = 2 * a / g;
  const rad = [...(K > 1 ? [NC(String(K))] : []), ...(m > 1 ? [{ t: 'sqrt', a: [NC(String(m))] }] : []), ...(D < 0 ? [NC('i')] : [])];
  if (!rad.length) rad.push(NC('1'));
  const mk = sg => {
    const num = B === 0 ? (sg < 0 ? [NC('−'), ...rad] : rad) : [NC(numS(B)), NC(sg < 0 ? '−' : '+'), ...rad];
    return Q === 1 ? num : [{ t: 'frac', n: num, d: [NC(String(Q))] }];
  };
  if (k > 1) steps.push({ t: 'Simplificando el radical:', r: [{ t: 'sqrt', a: [NC(String(Math.abs(D)))] }, NC('='), ...(k > 1 ? [NC(String(k))] : []), ...(m > 1 ? [{ t: 'sqrt', a: [NC(String(m))] }] : [])] });
  return [{ z: zs[0], ex: mk(1), mult: 1 }, { z: zs[1], ex: mk(-1), mult: 1 }];
}
function solvePoly(P, steps, den) {
  let deg = P.length - 1;
  steps.push({ t: den ? 'Multiplica por el denominador y pasa todo a un lado:' : 'Pasa todo al lado izquierdo y simplifica:', r: polyEq(P) });
  if (deg === 0) {
    const all = C.abs(P[0]) === 0;
    steps.push({ t: all ? 'Queda 0 = 0: se cumple para cualquier x.' : 'Queda una igualdad falsa: no hay solución.' });
    return { roots: [], msg: all ? 'Cualquier x es solución (identidad)' : 'No tiene solución' };
  }
  let ints = null;
  if (P.every(isReal)) {
    const rs = P.map(c => rat(c[0], 1e6));
    if (rs.every(Boolean)) {
      const L = rs.reduce((l, [, q]) => l * q / gcd(l, q), 1);
      if (L < 1e9) {
        let A = rs.map(([p, q]) => p * (L / q));
        const g = A.reduce((g, a) => gcd(g, a), 0);
        A = A.map(a => a / g);
        if (A[deg] < 0) A = A.map(a => -a);
        if (A.every(a => Number.isSafeInteger(a))) ints = A;
      }
    }
  }
  let roots = [];
  if (ints) {
    if (ints.some((a, k) => a !== P[k][0])) steps.push({ t: 'Multiplica o divide para dejar coeficientes enteros:', r: polyEq(ints.map(a => [a, 0])) });
    let A = ints.slice(), m = 0;
    while (A[0] === 0 && A.length > 1) { A.shift(); m++; }
    if (m) {
      roots.push({ z: [0, 0], ex: [NC('0')], mult: m });
      steps.push({ t: `Saca factor común ${m > 1 ? 'x' + sup(m) : 'x'}: x = 0 es raíz${m > 1 ? ` (multiplicidad ${m})` : ''}.` + (A.length > 1 ? ' Queda:' : ''), r: A.length > 1 ? polyEq(A.map(a => [a, 0])) : null });
    }
    let d = A.length - 1;
    if (d >= 3) {
      const dp = divisors(A[0]), dq = divisors(A[d]);
      if (dp && dq) {
        const cands = [];
        dp.forEach(p => dq.forEach(q => { if (gcd(p, q) === 1) cands.push([p, q], [-p, q]); }));
        cands.sort((u, v) => Math.abs(u[0] / u[1]) - Math.abs(v[0] / v[1]));
        let B = A.map(BigInt);
        const test = (p, q) => { let s = 0n; const P_ = BigInt(p), Q_ = BigInt(q), n = B.length - 1; for (let k = 0; k <= n; k++) s += B[k] * P_ ** BigInt(k) * Q_ ** BigInt(n - k); return s === 0n; };
        const divide = (p, q) => {
          const Dd = B.slice().reverse(), n = Dd.length - 1, R = [], P_ = BigInt(p), Q_ = BigInt(q);
          R[0] = Dd[0] / Q_;
          for (let k = 1; k < n; k++) R[k] = (Dd[k] + P_ * R[k - 1]) / Q_;
          B = R.reverse();
        };
        let found = false;
        for (const [p, q] of cands) {
          if (B.length - 1 < 3) break;
          let mult = 0;
          while (B.length > 1 && test(p, q)) { divide(p, q); mult++; }
          if (mult) {
            if (!found) steps.push({ t: 'Teorema de la raíz racional: pruebo ±(divisores de a₀)/(divisores de aₙ).' });
            found = true;
            roots.push({ z: [p / q, 0], ex: realRow(p / q, true), mult });
            steps.push({ t: `x = ${q === 1 ? numS(p) : numS(p) + '/' + q} es raíz${mult > 1 ? ` (${mult} veces)` : ''}. Divido entre (${q === 1 ? 'x' : q + 'x'} ${p < 0 ? '+' : '−'} ${Math.abs(p)}) con división sintética:`, r: polyEq(B.map(b => [Number(b), 0])) });
          }
        }
        A = B.map(Number);
        d = A.length - 1;
        if (!found) steps.push({ t: 'No tiene raíces racionales.' });
      }
    }
    if (d === 1) {
      const z = [-A[0] / A[1], 0];
      steps.push({ t: 'Despeja x:', r: [NC('x'), NC('='), ...realRow(z[0], true)] });
      roots.push({ z, ex: realRow(z[0], true), mult: 1 });
    } else if (d === 2 && A.every(a => Math.abs(a) < 1e7)) {
      roots.push(...quadExact(A[2], A[1], A[0], steps));
    } else if (d >= 2) {
      steps.push({ t: `Las ${d} raíces restantes se calculan con un método numérico (Durand–Kerner).` });
      roots.push(...groupRoots(polyRoots(A.slice().reverse().map(a => [a, 0]))));
    }
  } else {
    if (deg === 1) {
      const z = C.neg(C.div(P[0], P[1]));
      steps.push({ t: 'Despeja x = −b/a:', r: [NC('x'), NC('='), ...cpxRow(z, true)] });
      roots.push({ z, ex: cpxRow(z, true), mult: 1 });
    } else if (deg === 2) {
      const [c, b, a] = P, D = C.sub(C.mul(b, b), C.sc(C.mul(a, c), 4));
      steps.push({ t: 'Es cuadrática. Discriminante Δ = b² − 4ac:', r: [NC('Δ'), NC('='), ...cpxRow(D, true)] });
      steps.push({ t: 'Fórmula general: x = (−b ± √Δ) / 2a.' });
      const sq = toC(M.sqrt(M.complex(D[0], D[1])));
      roots.push(...groupRoots([C.div(C.add(C.neg(b), sq), C.sc(a, 2)), C.div(C.sub(C.neg(b), sq), C.sc(a, 2))]));
    } else {
      steps.push({ t: `Grado ${deg}: raíces con un método numérico (Durand–Kerner).` });
      roots.push(...groupRoots(polyRoots(P.slice().reverse())));
    }
  }
  roots.sort((u, v) => (Math.abs(u.z[1]) > 0) - (Math.abs(v.z[1]) > 0) || u.z[0] - v.z[0] || u.z[1] - v.z[1]);
  if (den) {
    const bad = roots.filter(r => C.abs(polyEval(den.slice().reverse(), r.z)) < 1e-9 * Math.max(1, ...den.map(C.abs)));
    if (bad.length) {
      steps.push({ t: 'Descarto lo que anula el denominador: ' + bad.map(r => 'x = ' + fc(r.z)).join(', ') + '.' });
      roots = roots.filter(r => !bad.includes(r));
    }
  }
  return { roots };
}
function solveNumeric(f, steps) {
  const fr = x => { const v = f([x, 0]); return Math.abs(v[1]) <= 1e-9 * Math.max(1, Math.abs(v[0])) ? v[0] : NaN; };
  steps.push({ t: 'No es polinómica: busco raíces reales por cambio de signo y bisección.' });
  for (const [a, b, N] of [[-10, 10, 4000], [-1000, 1000, 20000], [-1e6, 1e6, 20000]]) {
    let r = realRoots(fr, a, b, N);
    if (r.length) {
      let more = false;
      if (r.length > 10) { more = true; r = r.sort((u, v) => Math.abs(u) - Math.abs(v)).slice(0, 10).sort((u, v) => u - v); }
      steps.push({ t: `Intervalo revisado: de ${fnum(a, 'auto')} a ${fnum(b, 'auto')}.` + (more ? ' Hay más raíces (parece periódica); muestro las 10 más cercanas a 0.' : '') });
      return { roots: r.map(x => ({ z: [x, 0], ex: realRow(x, true), mult: 1 })) };
    }
  }
  steps.push({ t: 'No encontré raíces reales entre −1 000 000 y 1 000 000.' });
  return { roots: [], msg: 'Sin raíces reales encontradas' };
}

// cambia la x de los pasos y resultados por la letra que se resolvió
function renameX(row, v) {
  return (row || []).map(n => {
    if (n.t === 'c') return n.v === 'x' || /^x[₀-₉]+$/.test(n.v) ? NC(v + n.v.slice(1)) : n;
    const m = { ...n };
    SLOTS[n.t].forEach(k => { if (k !== 'w' && n[k]) m[k] = renameX(n[k], v); });
    return m;
  });
}
// punto de entrada: devuelve {mk(exact) → filas, steps, text, ans}
function solveOrExpand(tree) {
  autoVars(tree);
  const fv = [...freeVars(tree)];
  const parts = splitEq(tree);
  if (parts.length > 2) throw Error('Usa un solo signo =');
  const one = tree.length === 1 && tree[0].t === 'der';
  if (fv.length > 1 || one) {
    if (parts.length > 1) throw Error('Para resolver una ecuación deja una sola letra sin valor (aquí hay ' + fv.join(', ').replace(/, (\S+)$/, ' y $1') + ')');
    return symbolicExpand(tree, fv);
  }
  const v = fv[0] || 'x', o = SV;
  SV = v;
  try {
    const r = solveCore(tree);
    if (v !== 'x') {
      const rx = t => t.replace(/(^|[^a-zA-Záéíóúñ])x(?![a-zA-Záéíóúñ])/g, '$1' + v);
      r.steps.forEach((s, k) => { s.t = rx(s.t); if (k && s.r) s.r = renameX(s.r, v); });
      r.text = rx(r.text);
      const mk = r.mk;
      r.mk = ex => { const o2 = SV; SV = v; try { return mk(ex).map(row => renameX(row, v)); } finally { SV = o2; } };
    }
    return r;
  } finally { SV = o; }
}
// varias letras o una derivada sola: resultado simbólico, simplificado
function symbolicExpand(tree, fv) {
  const steps = [{ t: 'Expresión:', r: tree }];
  const s = symNative(tree, steps);
  let node;
  try { node = M.simplify(s); } catch (e) { throw Error(trErr(e)); }
  try {
    const r = M.rationalize(node);
    const nd = t => (t.match(/\//g) || []).length;
    if (nd(r.toString()) < nd(node.toString()) || nd(r.toString()) === nd(node.toString()) && r.toString().length < node.toString().length) node = r;
  } catch (e) { /* no es racional */ }
  const row = nodeRow(node);
  const last = steps[steps.length - 1].r, eqAt = last ? last.findIndex(n => n.t === 'c' && n.v === '=') : -1;
  if (!(eqAt >= 0 && rowKey(last.slice(eqAt + 1)) === rowKey(row) && tree.length === 1)) steps.push({ t: 'Simplifico:', r: [NC('='), ...row] });
  return { mk: () => [[NC('='), ...row]], steps, text: '= ' + node.toString(), ans: null };
}
function solveCore(tree) {
  const parts = splitEq(tree);
  const eq = parts.length === 2;
  if (eq && (!parts[0].length || !parts[1].length)) throw Error('Falta un lado de la ecuación');
  const Ls = prep(serRow(parts[0])), Rs = eq ? prep(serRow(parts[1])) : null;
  const steps = [{ t: eq ? 'Ecuación:' : 'Expresión:', r: tree }];
  const hasX = hasFreeX(tree);
  if (eq && !hasX) {
    const sc = scope(), a = toC(M.evaluate(Ls, sc)), b = toC(M.evaluate(Rs, sc));
    const ok = C.abs(C.sub(a, b)) <= 1e-10 * Math.max(1, C.abs(a), C.abs(b));
    steps.push({ t: 'Lado izquierdo:', r: cpxRow(a, true) }, { t: 'Lado derecho:', r: cpxRow(b, true) });
    const w = ok ? 'Verdadero' : 'Falso';
    return { mk: () => [[NC(w)]], steps, text: w, ans: null };
  }
  const E = eq ? `(${Ls})-(${Rs})` : Ls;
  const f = compileX(E);
  const P = polyFromFn(f);
  if (!eq) {
    if (P) {
      steps.push({ t: 'Desarrollado y ordenado:', r: polyRow(P, true) });
      return { mk: ex => [[NC('='), ...polyRow(P, ex)]], steps, text: '= ' + polyText(P), ans: null };
    }
    const r = tryRational(E);
    if (r) {
      const row = ex => [{ t: 'frac', n: polyRow(r.num, ex), d: polyRow(r.den, ex) }];
      steps.push({ t: 'Como una sola fracción:', r: row(true) });
      return { mk: ex => [[NC('='), ...row(ex)]], steps, text: '= (' + polyText(r.num) + ')/(' + polyText(r.den) + ')', ans: null };
    }
    throw Error('Solo desarrollo polinomios y fracciones de polinomios. Para resolver, escribe una ecuación con el signo =.');
  }
  let res;
  if (P) res = solvePoly(P, steps);
  else {
    const r = tryRational(E);
    res = r ? solvePoly(r.num, steps, r.den) : solveNumeric(f, steps);
  }
  const roots = res.roots;
  if (!roots.length) { const w = res.msg || 'Sin solución'; return { mk: () => [[NC(w)]], steps, text: w, ans: null }; }
  const text = roots.map((r, k) => `x${sub(k + 1)} = ${fc(r.z)}`).join('; ');
  const z0 = roots[0].z;
  return { mk: ex => rootLines(roots, ex), steps, text, ans: isReal(z0) ? z0[0] : M.complex(z0[0], z0[1]) };
}
function polyText(P) {
  return P.map((c, k) => [c, k]).reverse().filter(([c]) => C.abs(c) > 0)
    .map(([c, k]) => (isReal(c) ? fnum(c[0], 'auto') : '(' + fc(c, 'rect') + ')') + (k ? SV + (k > 1 ? sup(k) : '') : '')).join(' + ').replace(/\+ −/g, '− ') || '0';
}
