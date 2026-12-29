// ===== Métodos numéricos: cada uno define sus campos y su cálculo =====
function fd(x) {
  if (x === null || x === undefined || x === '') return '';
  if (typeof x === 'string') return x;
  if (!isFinite(x)) return isNaN(x) ? 'NaN' : (x > 0 ? '∞' : '−∞');
  const d = S.met.dec;
  let s;
  if (x !== 0 && (Math.abs(x) < Math.pow(10, -d) || Math.abs(x) >= 1e10)) s = pexp(x.toExponential(Math.max(2, d - 2)).replace('e+', 'e'));
  else s = x.toFixed(d);
  return s.replace(/^-/, '−');
}
function iterOpts(v) {
  const tol = numReal(v.tol, 'Tolerancia');
  const maxit = Math.max(1, Math.min(1000, Math.round(numReal(v.maxit, 'Máximo de iteraciones'))));
  const rel = v.crit !== 'abs';
  const err = (xn, xo) => rel ? (xn === 0 ? (xn === xo ? 0 : Infinity) : Math.abs((xn - xo) / xn) * 100) : Math.abs(xn - xo);
  const fe = e => e === null ? '' : fd(e) + (rel ? ' %' : '');
  return { tol, maxit, rel, err, fe };
}
const TOL = [
  { k: 'crit', l: 'Criterio de error', t: 'sel', o: [['rel', 'Relativo porcentual |Δx/x|·100'], ['abs', 'Absoluto |Δx|']], d: 'rel' },
  { k: 'tol', l: 'Tolerancia', d: '0.001' },
  { k: 'maxit', l: 'Máximo de iteraciones', d: '50' }
];
const F = (k, l, d, h) => ({ k, l, d, h });
const ERR_COL = v => v.crit === 'abs' ? 'Error |Δx|' : 'Error εₐ';
function rangeOf(list, pad = 0.15) {
  let lo = Math.min(...list), hi = Math.max(...list);
  if (!isFinite(lo) || !isFinite(hi)) return [-1, 1];
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const p = (hi - lo) * pad;
  return [lo - p, hi + p];
}
function convNote(ok, n, maxit) {
  return ok ? `Convergió en ${n} ${n === 1 ? 'iteración' : 'iteraciones'}.` : `Se alcanzó el máximo de ${maxit} iteraciones sin cumplir la tolerancia.`;
}

function bracket(v, falsa) {
  const f = fx(v.f);
  let a = numReal(v.a, 'a'), b = numReal(v.b, 'b');
  if (a > b) [a, b] = [b, a];
  const a0 = a, b0 = b;
  const o = iterOpts(v);
  let fa = f(a), fb = f(b);
  if (fa === 0 || fb === 0) {
    const r = fa === 0 ? a : b;
    return { res: [['Raíz', fd(r)]], notes: ['Uno de los extremos ya es raíz exacta.'], plot: { fn: f, x: [a0, b0], dots: [[r, 0]] } };
  }
  if (fa * fb > 0) throw Error('f(a) y f(b) tienen el mismo signo, así que el intervalo no asegura una raíz. Prueba otro intervalo.');
  const rows = [];
  let xo = null, xr = a, fr = fa, e = null, ok = false, n = 0;
  for (n = 1; n <= o.maxit; n++) {
    xr = falsa ? b - fb * (a - b) / (fa - fb) : (a + b) / 2;
    fr = f(xr);
    e = xo === null ? null : o.err(xr, xo);
    rows.push([n, fd(a), fd(b), fd(xr), fd(fa), fd(fr), o.fe(e)]);
    if (fr === 0 || (e !== null && e < o.tol)) { ok = true; break; }
    if (fa * fr < 0) { b = xr; fb = fr; } else { a = xr; fa = fr; }
    xo = xr;
  }
  return {
    res: [['Raíz aproximada', fd(xr)], ['f(raíz)', fd(fr)], ['Error final', o.fe(e)]],
    notes: [convNote(ok, Math.min(n, o.maxit), o.maxit)],
    cols: ['n', 'a', 'b', 'xᵣ', 'f(a)', 'f(xᵣ)', ERR_COL(v)], rows,
    plot: { fn: f, x: [a0, b0], dots: [[xr, 0]] }
  };
}

function openIter(v, kind) {
  const o = iterOpts(v);
  const rows = [];
  const xs = [];
  let ok = false, n, x, e = null, notes = [];
  if (kind === 'new') {
    const f = fx(v.f);
    let df;
    if (String(v.df || '').trim()) df = fx(v.df, "f'(x)");
    else {
      try {
        const dn = M.derivative(f.node, 'x');
        const dc = dn.compile();
        df = xx => M.number(dc.evaluate({ x: xx }));
        notes.push("Derivada calculada automáticamente: f'(x) = " + dn.toString().replace(/\blog10\(/g, 'log(').replace(/\*/g, '·'));
      } catch (err) {
        df = xx => { const h = 1e-6 * (1 + Math.abs(xx)); return (f(xx + h) - f(xx - h)) / (2 * h); };
        notes.push('No pude derivar la función de forma simbólica; uso una derivada numérica centrada.');
      }
    }
    x = numReal(v.x0, 'x₀'); xs.push(x);
    for (n = 1; n <= o.maxit; n++) {
      const fx0 = f(x), d = df(x);
      if (d === 0 || !isFinite(d)) throw Error(`f'(x) = 0 en x = ${fd(x)}: Newton-Raphson no puede continuar. Prueba otro x₀.`);
      const xn = x - fx0 / d;
      e = o.err(xn, x);
      rows.push([n - 1, fd(x), fd(fx0), fd(d), fd(xn), o.fe(e)]);
      x = xn; xs.push(x);
      if (!isFinite(x) || Math.abs(x) > 1e15) throw Error('El método diverge desde ese x₀. Prueba un valor inicial más cercano a la raíz.');
      if (e < o.tol || f(x) === 0) { ok = true; break; }
    }
    return {
      res: [['Raíz aproximada', fd(x)], ['f(raíz)', fd(f(x))], ['Error final', o.fe(e)]],
      notes: [convNote(ok, Math.min(n, o.maxit), o.maxit), ...notes],
      cols: ['i', 'xᵢ', 'f(xᵢ)', "f'(xᵢ)", 'xᵢ₊₁', ERR_COL(v)], rows,
      plot: { fn: f, x: rangeOf(xs), dots: [[x, 0]] }
    };
  }
  if (kind === 'sec') {
    const f = fx(v.f);
    let x0 = numReal(v.x0, 'x₀'), x1 = numReal(v.x1, 'x₁');
    xs.push(x0, x1);
    for (n = 1; n <= o.maxit; n++) {
      const f0 = f(x0), f1 = f(x1);
      if (f1 - f0 === 0) throw Error('f(xᵢ₋₁) = f(xᵢ): la secante es horizontal y el método no puede continuar.');
      const x2 = x1 - f1 * (x0 - x1) / (f0 - f1);
      e = o.err(x2, x1);
      rows.push([n, fd(x0), fd(x1), fd(f0), fd(f1), fd(x2), o.fe(e)]);
      x0 = x1; x1 = x2; xs.push(x2);
      if (!isFinite(x2) || Math.abs(x2) > 1e15) throw Error('El método diverge con esos valores iniciales.');
      if (e < o.tol || f(x2) === 0) { ok = true; break; }
    }
    return {
      res: [['Raíz aproximada', fd(x1)], ['f(raíz)', fd(f(x1))], ['Error final', o.fe(e)]],
      notes: [convNote(ok, Math.min(n, o.maxit), o.maxit)],
      cols: ['n', 'xᵢ₋₁', 'xᵢ', 'f(xᵢ₋₁)', 'f(xᵢ)', 'xᵢ₊₁', ERR_COL(v)], rows,
      plot: { fn: f, x: rangeOf(xs), dots: [[x1, 0]] }
    };
  }
  // punto fijo
  const g = fx(v.g, 'g(x)');
  x = numReal(v.x0, 'x₀'); xs.push(x);
  for (n = 1; n <= o.maxit; n++) {
    const xn = g(x);
    e = o.err(xn, x);
    rows.push([n - 1, fd(x), fd(xn), o.fe(e)]);
    x = xn; xs.push(x);
    if (!isFinite(x) || Math.abs(x) > 1e15) throw Error('La iteración diverge: prueba otra forma x = g(x) con |g\'(x)| < 1 cerca de la raíz.');
    if (e < o.tol) { ok = true; break; }
  }
  const r = rangeOf(xs);
  return {
    res: [['Punto fijo aproximado', fd(x)], ['g(x) − x', fd(g(x) - x)], ['Error final', o.fe(e)]],
    notes: [convNote(ok, Math.min(n, o.maxit), o.maxit)],
    cols: ['i', 'xᵢ', 'xᵢ₊₁ = g(xᵢ)', ERR_COL(v)], rows,
    plot: { fn: g, fn2: xx => xx, x: r, dots: [[x, x]] }
  };
}

// --- sistemas ---
function readAug(v, real) {
  const n = +v.n;
  const A = [], b = [];
  for (let i = 0; i < n; i++) {
    A.push([]);
    for (let j = 0; j < n; j++) {
      const s = (v.A[i] || [])[j];
      A[i].push(real ? [numReal(s === '' || s == null ? '0' : s, `a${sub(i + 1)}${sub(j + 1)}`), 0] : numIn(s === '' || s == null ? '0' : s, `a${sub(i + 1)}${sub(j + 1)}`));
    }
    const s = (v.A[i] || [])[n];
    b.push(real ? [numReal(s === '' || s == null ? '0' : s, `b${sub(i + 1)}`), 0] : numIn(s === '' || s == null ? '0' : s, `b${sub(i + 1)}`));
  }
  return { n, A, b };
}
const xn = i => 'x' + sub(i + 1);
function gaussJordan(v) {
  const { n, A, b } = readAug(v);
  const steps = [];
  const s = solveLin(A, b, steps);
  const res = [];
  const notes = [];
  if (s.type === 'one') s.x.forEach((x, i) => res.push([xn(i), fc(x, 'rect')]));
  else if (s.type === 'none') notes.push('El sistema es incompatible: no tiene solución.');
  else { notes.push('El sistema tiene infinitas soluciones:'); notes.push(...paramText(s.R, s.piv, n, xn)); }
  return { res, notes, steps };
}
function jacobiSeidel(v, seidel) {
  const { n, A, b } = readAug(v, true);
  const a = A.map(r => r.map(c => c[0])), bb = b.map(c => c[0]);
  const o = iterOpts(v);
  let x = Array(n).fill(0);
  const x0s = String(v.x0 || '').trim();
  if (x0s) {
    const parts = x0s.split(/[,;\s]+/).filter(Boolean);
    if (parts.length !== n) throw Error(`El vector inicial debe tener ${n} valores separados por comas`);
    x = parts.map((p, i) => numReal(p, 'x₀ ' + (i + 1)));
  }
  for (let i = 0; i < n; i++) if (a[i][i] === 0) throw Error(`El elemento a${sub(i + 1)}${sub(i + 1)} de la diagonal es cero. Reordena las ecuaciones.`);
  const notes = [];
  const dom = a.every((r, i) => Math.abs(r[i]) >= r.reduce((s, c, j) => s + (j === i ? 0 : Math.abs(c)), 0));
  notes.push(dom ? 'La matriz es diagonalmente dominante, así que la convergencia está asegurada.' : 'La matriz no es diagonalmente dominante: el método puede no converger. Si diverge, reordena las ecuaciones.');
  const rows = [[0, ...x.map(fd), '']];
  let ok = false, k, e = null;
  for (k = 1; k <= o.maxit; k++) {
    const xnw = x.slice();
    for (let i = 0; i < n; i++) {
      let s = bb[i];
      for (let j = 0; j < n; j++) if (j !== i) s -= a[i][j] * (seidel ? xnw[j] : x[j]);
      xnw[i] = s / a[i][i];
    }
    e = Math.max(...xnw.map((xi, i) => o.err(xi, x[i])));
    x = xnw;
    rows.push([k, ...x.map(fd), o.fe(e)]);
    if (!x.every(isFinite) || x.some(xi => Math.abs(xi) > 1e15)) throw Error('El método diverge. Reordena las ecuaciones para que la diagonal domine.');
    if (e < o.tol) { ok = true; break; }
  }
  notes.unshift(convNote(ok, Math.min(k, o.maxit), o.maxit));
  return { res: x.map((xi, i) => [xn(i), fd(xi)]), notes, cols: ['k', ...x.map((_, i) => xn(i)), 'Error máx.'], rows };
}

// --- interpolación y ajuste ---
function readPts(v, min = 2) {
  const n = +v.np;
  const P = [];
  for (let i = 0; i < n; i++) {
    const r = v.P[i] || [];
    if (String(r[0] ?? '').trim() === '' && String(r[1] ?? '').trim() === '') continue;
    P.push([numReal(r[0], `x${sub(i)}`), numReal(r[1], `y${sub(i)}`)]);
  }
  if (P.length < min) throw Error(`Necesitas al menos ${min} puntos`);
  return P;
}
function distinctX(P) {
  const xs = P.map(p => p[0]);
  if (new Set(xs).size !== xs.length) throw Error('Los valores de x deben ser distintos');
}
function lagrange(v) {
  const P = readPts(v); distinctX(P);
  const hasX = String(v.xp || '').trim() !== '';
  const xp = hasX ? numReal(v.xp, 'x a evaluar') : null;
  let poly = [0];
  const rows = [];
  let tot = 0;
  P.forEach(([xi, yi], i) => {
    let L = [1], den = 1;
    P.forEach(([xj], j) => { if (j !== i) { L = PL.mul(L, [-xj, 1]); den *= xi - xj; } });
    poly = PL.add(poly, L.map(c => c * yi / den));
    if (hasX) {
      const Li = P.reduce((s, [xj], j) => j === i ? s : s * (xp - xj) / (xi - xj), 1);
      tot += yi * Li;
      rows.push([i, fd(xi), fd(yi), fd(Li), fd(yi * Li)]);
    } else rows.push([i, fd(xi), fd(yi), '', '']);
  });
  const res = [['P(x)', polyStr(poly)]];
  if (hasX) res.unshift([`P(${fsig(xp)})`, fd(tot)]);
  const xr = rangeOf(P.map(p => p[0]), 0.1);
  return {
    res, notes: [`Polinomio de grado ${P.length - 1} que pasa por los ${P.length} puntos.`],
    cols: ['i', 'xᵢ', 'yᵢ', hasX ? 'Lᵢ(x)' : 'Lᵢ', 'yᵢ·Lᵢ(x)'], rows,
    plot: { fn: x => PL.ev(poly, x), x: xr, pts: P, dots: hasX ? [[xp, tot]] : [] }
  };
}
function newtonDD(v) {
  const P = readPts(v); distinctX(P);
  const n = P.length, xs = P.map(p => p[0]);
  const T = P.map(p => [p[1]]);
  for (let k = 1; k < n; k++) for (let i = 0; i < n - k; i++) T[i][k] = (T[i + 1][k - 1] - T[i][k - 1]) / (xs[i + k] - xs[i]);
  const b = T[0];
  let poly = [0], basis = [1];
  const terms = [];
  b.forEach((bk, k) => {
    poly = PL.add(poly, basis.map(c => c * bk));
    let t = k === 0 ? (bk < 0 ? '−' : '') + fsig(Math.abs(bk)) : (bk < 0 ? ' − ' : ' + ') + fsig(Math.abs(bk));
    for (let j = 0; j < k; j++) t += `(x ${xs[j] < 0 ? '+ ' + fsig(-xs[j]) : '− ' + fsig(xs[j])})`;
    terms.push(t);
    basis = PL.mul(basis, [-xs[k], 1]);
  });
  const hasX = String(v.xp || '').trim() !== '';
  const res = [['Forma de Newton', 'P(x) = ' + terms.join('')], ['P(x) desarrollado', polyStr(poly)]];
  let xp, yp;
  if (hasX) { xp = numReal(v.xp, 'x a evaluar'); yp = PL.ev(poly, xp); res.unshift([`P(${fsig(xp)})`, fd(yp)]); }
  const cols = ['i', 'xᵢ', 'f[xᵢ]'];
  for (let k = 1; k < n; k++) cols.push(k + 'ª dif.');
  const rows = T.map((r, i) => [i, fd(xs[i]), ...Array.from({ length: n }, (_, k) => r[k] === undefined ? '' : fd(r[k]))]);
  return {
    res, notes: ['Los coeficientes bₖ son la primera fila de la tabla de diferencias divididas.'], cols, rows,
    plot: { fn: x => PL.ev(poly, x), x: rangeOf(xs, 0.1), pts: P, dots: hasX ? [[xp, yp]] : [] }
  };
}
function regLin(v) {
  const P = readPts(v);
  const n = P.length;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  P.forEach(([x, y]) => { sx += x; sy += y; sxx += x * x; sxy += x * y; });
  const den = n * sxx - sx * sx;
  if (den === 0) throw Error('Todos los x son iguales: no se puede ajustar una recta');
  const a1 = (n * sxy - sx * sy) / den, a0 = sy / n - a1 * sx / n;
  let St = 0, Sr = 0;
  const rows = P.map(([x, y], i) => {
    const yh = a0 + a1 * x;
    St += (y - sy / n) ** 2; Sr += (y - yh) ** 2;
    return [i + 1, fd(x), fd(y), fd(x * x), fd(x * y), fd(yh), fd((y - yh) ** 2)];
  });
  rows.push(['Σ', fd(sx), fd(sy), fd(sxx), fd(sxy), '', fd(Sr)]);
  const r2 = St === 0 ? 1 : (St - Sr) / St;
  const res = [['Recta', 'y = ' + polyStr([a0, a1])], ['Pendiente a₁', fd(a1)], ['Intersección a₀', fd(a0)], ['r²', fd(r2)], ['r', fd(Math.sign(a1) * Math.sqrt(Math.max(0, r2)))]];
  if (n > 2) res.push(['Error estándar Sᵧ/ₓ', fd(Math.sqrt(Sr / (n - 2)))]);
  return {
    res, notes: [], cols: ['i', 'x', 'y', 'x²', 'x·y', 'ŷ', '(y − ŷ)²'], rows,
    plot: { fn: x => a0 + a1 * x, x: rangeOf(P.map(p => p[0]), 0.1), pts: P }
  };
}
function regPoly(v) {
  const P = readPts(v);
  const m = Math.round(numReal(v.m, 'Grado'));
  if (m < 1 || m > 8) throw Error('El grado debe estar entre 1 y 8');
  if (P.length < m + 1) throw Error(`Para grado ${m} necesitas al menos ${m + 1} puntos`);
  const A = [], b = [];
  for (let i = 0; i <= m; i++) {
    A.push([]);
    for (let j = 0; j <= m; j++) A[i].push([P.reduce((s, [x]) => s + x ** (i + j), 0), 0]);
    b.push([P.reduce((s, [x, y]) => s + x ** i * y, 0), 0]);
  }
  const s = solveLin(A, b);
  if (s.type !== 'one') throw Error('Las ecuaciones normales no tienen solución única (revisa que haya suficientes x distintos)');
  const a = s.x.map(c => c[0]);
  const ym = P.reduce((t, p) => t + p[1], 0) / P.length;
  let St = 0, Sr = 0;
  const rows = P.map(([x, y], i) => { const yh = PL.ev(a, x); St += (y - ym) ** 2; Sr += (y - yh) ** 2; return [i + 1, fd(x), fd(y), fd(yh), fd((y - yh) ** 2)]; });
  const r2 = St === 0 ? 1 : (St - Sr) / St;
  const res = [['Polinomio', 'y = ' + polyStr(a)], ...a.map((c, i) => ['a' + sub(i), fd(c)]), ['r²', fd(r2)]];
  if (P.length > m + 1) res.push(['Error estándar Sᵧ/ₓ', fd(Math.sqrt(Sr / (P.length - m - 1)))]);
  return { res, notes: [], cols: ['i', 'x', 'y', 'ŷ', '(y − ŷ)²'], rows, plot: { fn: x => PL.ev(a, x), x: rangeOf(P.map(p => p[0]), 0.1), pts: P } };
}

// --- integración y derivación ---
function simpRef(f, a, b) {
  const n = 20000, h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return s * h / 3;
}
function integ(v, kind) {
  const f = fx(v.f);
  const a = numReal(v.a, 'a'), b = numReal(v.b, 'b');
  const n = Math.round(numReal(v.n, 'n'));
  if (n < 1) throw Error('n debe ser al menos 1');
  if (kind === 's13' && n % 2) throw Error('Simpson 1/3 necesita un número par de segmentos n');
  if (kind === 's38' && n % 3) throw Error('Simpson 3/8 necesita que n sea múltiplo de 3');
  const h = (b - a) / n;
  const rows = [];
  let s = 0;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = a + i * h, y = f(x);
    let c;
    if (kind === 'trap') c = (i === 0 || i === n) ? 1 : 2;
    else if (kind === 's13') c = (i === 0 || i === n) ? 1 : (i % 2 ? 4 : 2);
    else c = (i === 0 || i === n) ? 1 : (i % 3 ? 3 : 2);
    s += c * y;
    pts.push([x, y]);
    rows.push([i, fd(x), fd(y), c, fd(c * y)]);
  }
  const fac = kind === 'trap' ? h / 2 : kind === 's13' ? h / 3 : 3 * h / 8;
  const I = s * fac;
  const res = [['Integral aproximada', fd(I)], ['h', fd(h)]];
  const notes = [`Fórmula: I ≈ ${kind === 'trap' ? '(h/2)' : kind === 's13' ? '(h/3)' : '(3h/8)'} · Σ cᵢ·f(xᵢ) con Σ cᵢ·f(xᵢ) = ${fd(s)}`];
  try {
    const ref = simpRef(f, a, b);
    if (isFinite(ref)) {
      res.push(['Referencia (Simpson, n = 20000)', fd(ref)]);
      if (ref !== 0) res.push(['Error relativo εₜ', fd(Math.abs((ref - I) / ref) * 100) + ' %']);
    }
  } catch (e) { /* sin referencia */ }
  return { res, notes, cols: ['i', 'xᵢ', 'f(xᵢ)', 'cᵢ', 'cᵢ·f(xᵢ)'], rows, plot: { fn: f, x: [a, b], pts, area: true } };
}
function deriv(v) {
  const f = fx(v.f);
  const x = numReal(v.x, 'x'), h = numReal(v.h, 'h');
  if (h <= 0) throw Error('h debe ser positivo');
  const F = k => f(x + k * h);
  let ex = null, ex2 = null;
  try {
    const d1 = M.derivative(f.node, 'x'), d2 = M.derivative(d1, 'x');
    ex = M.number(d1.evaluate({ x })); ex2 = M.number(d2.evaluate({ x }));
  } catch (e) { /* sin valor exacto */ }
  const list = [
    ['Hacia adelante, O(h)', (F(1) - F(0)) / h, 1],
    ['Hacia atrás, O(h)', (F(0) - F(-1)) / h, 1],
    ['Centrada, O(h²)', (F(1) - F(-1)) / (2 * h), 1],
    ['Hacia adelante, O(h²)', (-F(2) + 4 * F(1) - 3 * F(0)) / (2 * h), 1],
    ['Hacia atrás, O(h²)', (3 * F(0) - 4 * F(-1) + F(-2)) / (2 * h), 1],
    ['Centrada, O(h⁴)', (-F(2) + 8 * F(1) - 8 * F(-1) + F(-2)) / (12 * h), 1],
    ["f''(x) centrada, O(h²)", (F(1) - 2 * F(0) + F(-1)) / (h * h), 2]
  ];
  const rows = list.map(([n, val, o]) => {
    const e = o === 1 ? ex : ex2;
    return [n, fd(val), e === null ? '' : fd(e), e === null || e === 0 ? '' : fd(Math.abs((e - val) / e) * 100) + ' %'];
  });
  const res = [["f'(x) centrada O(h⁴)", fd(list[5][1])]];
  if (ex !== null) res.push(["f'(x) exacta", fd(ex)], ["f''(x) exacta", fd(ex2)]);
  return { res, notes: ['Valor exacto obtenido derivando la función simbólicamente.'], cols: ['Fórmula', 'Aproximación', 'Exacto', 'Error εₜ'], rows, plot: { fn: f, x: [x - 4 * h, x + 4 * h], dots: [[x, F(0)]] } };
}

// --- ecuaciones diferenciales ---
function ode(v, kind) {
  const f = fx(v.f, 'f(x, y)');
  let x = numReal(v.x0, 'x₀'), y = numReal(v.y0, 'y₀');
  const h = numReal(v.h, 'h'), xf = numReal(v.xf, 'x final');
  if (h === 0) throw Error('h no puede ser cero');
  const n = Math.round((xf - x) / h);
  if (n <= 0) throw Error('x final debe estar después de x₀ en el sentido de h');
  if (n > 5000) throw Error('Demasiados pasos (máximo 5000): aumenta h');
  const notes = [];
  if (Math.abs(x + n * h - xf) > 1e-9 * (1 + Math.abs(xf))) notes.push(`(x final − x₀)/h no es entero; uso ${n} pasos y termino en x = ${fd(x + n * h)}.`);
  const exS = String(v.ex || '').trim();
  const ex = exS ? fx(exS, 'solución exacta y(x)') : null;
  const rows = [], pts = [[x, y]];
  const tail = (xx, yy) => ex ? [fd(ex(xx)), ex(xx) === 0 ? '' : fd(Math.abs((ex(xx) - yy) / ex(xx)) * 100) + ' %'] : [];
  for (let i = 0; i <= n; i++) {
    let row = [i, fd(x), fd(y)], yn = y;
    if (i < n) {
      if (kind === 'eu') { const k1 = f(x, y); yn = y + h * k1; row.push(fd(k1)); }
      else if (kind === 'he') { const k1 = f(x, y), y0 = y + h * k1, k2 = f(x + h, y0); yn = y + h * (k1 + k2) / 2; row.push(fd(k1), fd(y0), fd(k2)); }
      else if (kind === 'pm') { const k1 = f(x, y), ym = y + h / 2 * k1, k2 = f(x + h / 2, ym); yn = y + h * k2; row.push(fd(k1), fd(ym), fd(k2)); }
      else { const k1 = f(x, y), k2 = f(x + h / 2, y + h / 2 * k1), k3 = f(x + h / 2, y + h / 2 * k2), k4 = f(x + h, y + h * k3); yn = y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); row.push(fd(k1), fd(k2), fd(k3), fd(k4)); }
    } else row.push(...Array(kind === 'eu' ? 1 : kind === 'rk' ? 4 : 3).fill(''));
    row.push(...tail(x, y));
    rows.push(row);
    if (i < n) { y = yn; x = x + h; pts.push([x, y]); if (!isFinite(y)) throw Error('La solución numérica se vuelve infinita: reduce h'); }
  }
  const kc = kind === 'eu' ? ['f(xᵢ, yᵢ)'] : kind === 'he' ? ['k₁', 'y⁰ᵢ₊₁ (predictor)', 'k₂'] : kind === 'pm' ? ['k₁', 'yᵢ₊½', 'k₂'] : ['k₁', 'k₂', 'k₃', 'k₄'];
  const res = [[`y(${fsig(x)})`, fd(y)]];
  if (ex) res.push(['Exacta', fd(ex(x))]);
  return {
    res, notes, cols: ['i', 'xᵢ', 'yᵢ', ...kc, ...(ex ? ['y exacta', 'Error εₜ'] : [])], rows,
    plot: { line: pts, fn: ex || null, x: rangeOf(pts.map(p => p[0]), 0.02) }
  };
}

const AUG3 = [['2', '1', '-1', '8'], ['-3', '-1', '2', '-11'], ['-2', '1', '2', '-3']];
const AUGJ = [['4', '-1', '1', '7'], ['4', '-8', '1', '-21'], ['-2', '1', '5', '15']];
const ODEF = [F('f', "y' = f(x, y)", '4e^(0.8x) - 0.5y'), F('x0', 'x₀', '0'), F('y0', 'y₀ = y(x₀)', '2'), F('h', 'Paso h', '1'), F('xf', 'x final', '4'), F('ex', 'Solución exacta y(x) (opcional, para comparar)', '(4/1.3)(e^(0.8x) - e^(-0.5x)) + 2e^(-0.5x)')];
const INTF = n => [F('f', 'f(x)', '0.2 + 25x - 200x^2 + 675x^3 - 900x^4 + 400x^5'), F('a', 'Límite inferior a', '0'), F('b', 'Límite superior b', '0.8'), F('n', 'Segmentos n', n)];
const PTS = (P, extra) => [{ k: 'P', t: 'pts', d: P, l: 'Puntos (x, y)' }, ...(extra || [])];

const METHODS = [
  { g: 'Raíces de ecuaciones', id: 'bis', n: 'Bisección', fields: [F('f', 'f(x)', 'x^3 + 4x^2 - 10'), F('a', 'Extremo a', '1'), F('b', 'Extremo b', '2'), ...TOL], run: v => bracket(v, false) },
  { g: 'Raíces de ecuaciones', id: 'fal', n: 'Falsa posición (regla falsa)', fields: [F('f', 'f(x)', 'x^3 + 4x^2 - 10'), F('a', 'Extremo a', '1'), F('b', 'Extremo b', '2'), ...TOL], run: v => bracket(v, true) },
  { g: 'Raíces de ecuaciones', id: 'new', n: 'Newton-Raphson', fields: [F('f', 'f(x)', 'x^3 + 4x^2 - 10'), F('df', "f'(x) (déjalo vacío para calcularla sola)", ''), F('x0', 'Valor inicial x₀', '1.5'), ...TOL], run: v => openIter(v, 'new') },
  { g: 'Raíces de ecuaciones', id: 'sec', n: 'Secante', fields: [F('f', 'f(x)', 'e^(-x) - x'), F('x0', 'x₀ (= xᵢ₋₁)', '0'), F('x1', 'x₁ (= xᵢ)', '1'), ...TOL], run: v => openIter(v, 'sec') },
  { g: 'Raíces de ecuaciones', id: 'pfi', n: 'Punto fijo', fields: [F('g', 'g(x) en x = g(x)', 'e^(-x)'), F('x0', 'Valor inicial x₀', '0'), ...TOL], run: v => openIter(v, 'pfi') },
  { g: 'Sistemas de ecuaciones lineales', id: 'gj', n: 'Gauss-Jordan (con pasos)', fields: [{ k: 'A', t: 'aug', d: AUG3, l: 'Matriz aumentada [A | b]' }], run: gaussJordan },
  { g: 'Sistemas de ecuaciones lineales', id: 'jac', n: 'Jacobi', fields: [{ k: 'A', t: 'aug', d: AUGJ, l: 'Matriz aumentada [A | b]' }, F('x0', 'Vector inicial x⁽⁰⁾ (vacío = ceros)', ''), ...TOL], run: v => jacobiSeidel(v, false) },
  { g: 'Sistemas de ecuaciones lineales', id: 'gs', n: 'Gauss-Seidel', fields: [{ k: 'A', t: 'aug', d: AUGJ, l: 'Matriz aumentada [A | b]' }, F('x0', 'Vector inicial x⁽⁰⁾ (vacío = ceros)', ''), ...TOL], run: v => jacobiSeidel(v, true) },
  { g: 'Interpolación', id: 'lag', n: 'Lagrange', fields: PTS([['1', '1'], ['2', '8'], ['3', '27'], ['4', '64']], [F('xp', 'Evaluar en x =', '2.5')]), run: lagrange },
  { g: 'Interpolación', id: 'ndd', n: 'Newton (diferencias divididas)', fields: PTS([['1', '0'], ['4', '1.386294'], ['6', '1.791759'], ['5', '1.609438']], [F('xp', 'Evaluar en x =', '2')]), run: newtonDD },
  { g: 'Ajuste de curvas', id: 'rl', n: 'Regresión lineal (mínimos cuadrados)', fields: PTS([['1', '0.5'], ['2', '2.5'], ['3', '2'], ['4', '4'], ['5', '3.5'], ['6', '6'], ['7', '5.5']]), run: regLin },
  { g: 'Ajuste de curvas', id: 'rp', n: 'Regresión polinomial', fields: PTS([['0', '2.1'], ['1', '7.7'], ['2', '13.6'], ['3', '27.2'], ['4', '40.9'], ['5', '61.1']], [F('m', 'Grado del polinomio', '2')]), run: regPoly },
  { g: 'Integración numérica', id: 'tra', n: 'Regla del trapecio', fields: INTF('4'), run: v => integ(v, 'trap') },
  { g: 'Integración numérica', id: 's13', n: 'Simpson 1/3', fields: INTF('4'), run: v => integ(v, 's13') },
  { g: 'Integración numérica', id: 's38', n: 'Simpson 3/8', fields: INTF('3'), run: v => integ(v, 's38') },
  { g: 'Derivación numérica', id: 'der', n: 'Diferencias finitas', fields: [F('f', 'f(x)', '-0.1x^4 - 0.15x^3 - 0.5x^2 - 0.25x + 1.2'), F('x', 'Punto x', '0.5'), F('h', 'Paso h', '0.25')], run: deriv },
  { g: 'Ecuaciones diferenciales', id: 'eu', n: 'Euler', fields: ODEF, run: v => ode(v, 'eu') },
  { g: 'Ecuaciones diferenciales', id: 'he', n: 'Heun (Euler mejorado)', fields: ODEF, run: v => ode(v, 'he') },
  { g: 'Ecuaciones diferenciales', id: 'pm', n: 'Punto medio', fields: ODEF, run: v => ode(v, 'pm') },
  { g: 'Ecuaciones diferenciales', id: 'rk', n: 'Runge-Kutta de 4º orden', fields: ODEF, run: v => ode(v, 'rk') }
];
