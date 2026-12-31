// =====================================================
// FÍSICA: Lagrangiano y ecuaciones de Euler-Lagrange
// =====================================================
const LAG_FN = ['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'exp', 'log', 'ln', 'sqrt', 'abs', 'pi'];
const LAG_SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
const LAG_DOT = { 'ẋ': "x'", 'ẍ': "x''", 'ẏ': "y'", 'ÿ': "y''", 'ż': "z'", 'ṙ': "r'", 'ṡ': "s'", 'ṗ': "p'", 'ḣ': "h'", 'ṫ': "t'" };
const LAG_ID = /[A-Za-zα-ωΑ-Ωϑϕϖ][A-Za-z0-9α-ωΑ-Ωϑϕϖ_]*/;
// texto escrito en el iPhone → texto común (comillas, puntos, subíndices, potencias)
function lagNorm(s) {
  s = String(s ?? '')
    .replace(/[’‘′´`ʹ]/g, "'").replace(/[″ʺ]/g, "''")
    .replace(/[ẋẍẏÿżṙṡṗḣṫ]/g, c => LAG_DOT[c])
    .replace(/[₀-₉]/g, c => LAG_SUB[c]);
  // letra con punto o dos puntos encima (θ̇, θ̈), también cuando el número va después (θ̇1)
  s = s.replace(/([A-Za-zα-ωΑ-Ωϑϕϖ])\u0308([0-9]*)/g, "$1$2''").replace(/([A-Za-zα-ωΑ-Ωϑϕϖ])\u0307([0-9]*)/g, "$1$2'");
  return s
    .replace(/½/g, '(1/2)').replace(/¼/g, '(1/4)').replace(/¾/g, '(3/4)').replace(/⅓/g, '(1/3)')
    .replace(/[·×⋅∙]/g, '*').replace(/÷/g, '/').replace(/[−–—]/g, '-')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4')
    .replace(/√/g, 'sqrt').replace(/π/g, 'pi').replace(/\bln\(/g, 'log(');
}
function lagNames(qs) {
  const raw = lagNorm(qs).split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
  if (!raw.length) throw Error('Escribe al menos una coordenada, por ejemplo x, θ o r, θ');
  if (raw.length > 4) throw Error('Usa hasta 4 coordenadas');
  raw.forEach(q => {
    if (!new RegExp('^' + LAG_ID.source + '$').test(q) || /'/.test(q)) throw Error('«' + q + '» no sirve como coordenada: usa una letra, como x, θ o r, con número si quieres (θ1)');
    if (q === 't') throw Error('t es el tiempo: elige otra letra para la coordenada');
    if (LAG_FN.includes(q) || q === 'e' || q === 'i') throw Error('«' + q + '» ya es una función o constante: elige otra letra');
  });
  if (new Set(raw).size !== raw.length) throw Error('Hay una coordenada repetida');
  return raw;
}
// cambia cada coordenada por un nombre interno: q → Q0, q' → QD0, q'' → QA0
function lagPrep(s, names, what) {
  s = lagNorm(s).trim();
  if (!s) throw Error('Escribe ' + what);
  const FN = LAG_FN.filter(f => f !== 'pi').join('|'), W = "[A-Za-z0-9α-ωΑ-Ωϑϕϖ_.]+'*";
  s = s.replace(new RegExp('\\b(' + FN + ')\\s+\\(', 'g'), '$1(')
    .replace(new RegExp('\\b(' + FN + ')\\s*(' + W + '(?:\\^\\d+)?)', 'g'), (m, f, a) => /^[(]/.test(a) ? m : f + '(' + a + ')');
  // un espacio entre dos factores es multiplicación, de izquierda a derecha (k/2 x² = (k/2)·x²)
  s = s.replace(/([A-Za-z0-9α-ωΑ-Ωϑϕϖ_')\]])\s+(?=[A-Za-z0-9α-ωΑ-Ωϑϕϖ_(])/g, '$1*');
  const re = new RegExp('(' + LAG_ID.source + ")('*)", 'g');
  s = s.replace(re, (m, id, pr) => {
    const i = names.indexOf(id);
    if (i < 0) {
      if (pr) throw Error('En ' + what + ', ' + id + "' no es una coordenada: el apóstrofo solo va después de " + names.join(', '));
      if (/^Q[DA]?\d+$/.test(id)) throw Error('No reconozco «' + id + '»');
      if (/^[A-Za-zα-ωΑ-Ω]{2,}$/.test(id) && !LAG_FN.includes(id)) throw Error('En ' + what + ' no reconozco «' + id + '»: separa cada letra con un espacio o con ·, por ejemplo ' + id.split('').join('·'));
      return id;
    }
    if (pr.length > 2) throw Error('En ' + what + ', ' + id + pr + ': usa como mucho dos apóstrofos');
    return (pr.length === 0 ? 'Q' : pr.length === 1 ? 'QD' : 'QA') + i;
  });
  s = s.replace(new RegExp('(' + LAG_ID.source + ')\\s*\\(', 'g'), (m, id) => LAG_FN.includes(id) ? m : id + '*(');
  let node;
  try { node = M.parse(s); } catch (e) { throw Error('No entiendo ' + what + ': revisa los paréntesis y los signos'); }
  let bad = null;
  node.traverse(n => { if (n.isFunctionNode && !LAG_FN.includes(n.fn.name) && !bad) bad = n.fn.name; });
  if (bad) throw Error('En ' + what + ' no reconozco la función «' + bad + '»; si es un producto, pon · entre ' + bad + ' y el paréntesis');
  return node;
}
// ordena los signos: a·(−1)/2 → −a/2, a + (−b) → a − b
function lagTidy(n) {
  if (n.isParenthesisNode) return lagTidy(n.content);
  if (!n.isOperatorNode) return n.isFunctionNode ? new M.FunctionNode(n.fn, n.args.map(lagTidy)) : n;
  const a = n.args.map(lagTidy);
  const neg = x => x.isOperatorNode && x.fn === 'unaryMinus' ? x.args[0] : x.isConstantNode && typeof x.value === 'number' && x.value < 0 ? new M.ConstantNode(-x.value) : null;
  const um = x => new M.OperatorNode('-', 'unaryMinus', [x]);
  if (n.fn === 'multiply') {
    let sg = 1;
    const f = a.map(x => { const y = neg(x); if (y) { sg = -sg; return y; } return x; }).filter(x => !(x.isConstantNode && x.value === 1));
    const m = f.length === 0 ? new M.ConstantNode(1) : f.length === 1 ? f[0] : new M.OperatorNode('*', 'multiply', f);
    return sg < 0 ? um(m) : m;
  }
  if (n.fn === 'divide') {
    if (a[0].isOperatorNode && a[0].fn === 'divide') return lagTidy(new M.OperatorNode('/', 'divide', [a[0].args[0], new M.OperatorNode('*', 'multiply', [a[1], a[0].args[1]])]));
    const p = neg(a[0]), q = neg(a[1]);
    const d = new M.OperatorNode('/', 'divide', [p || a[0], q || a[1]]);
    return (p ? 1 : 0) + (q ? 1 : 0) === 1 ? um(d) : d;
  }
  if (n.fn === 'unaryMinus') { const y = neg(a[0]); return y || um(a[0]); }
  if (n.fn === 'add') { const y = neg(a[1]); return y ? new M.OperatorNode('-', 'subtract', [a[0], y]) : new M.OperatorNode('+', 'add', a); }
  if (n.fn === 'subtract') { const y = neg(a[1]); return y ? new M.OperatorNode('+', 'add', [a[0], y]) : new M.OperatorNode('-', 'subtract', a); }
  return new M.OperatorNode(n.op, n.fn, a);
}
const lagS = n => { try { return M.simplify(n); } catch (e) { return n; } };
const lagZero = n => { const s = lagS(n); return s.isConstantNode && +s.value === 0 ? true : s.toString() === '0'; };
function lagSubs(n, map) { return n.transform(x => x.isSymbolNode && x.name in map ? map[x.name].cloneDeep() : x); }
// derivada total respecto al tiempo con la regla de la cadena (q, q̇ y t explícito)
function lagDdt(f, n) {
  const parts = [];
  for (let j = 0; j < n; j++) {
    parts.push(`(${M.derivative(f, 'Q' + j).toString()})*QD${j}`);
    parts.push(`(${M.derivative(f, 'QD' + j).toString()})*QA${j}`);
  }
  parts.push(`(${M.derivative(f, 't').toString()})`);
  return lagS(M.parse(parts.join(' + ')));
}
// texto bonito: nombres internos → θ, θ̇, θ̈; potencias y signos de la calculadora
function lagShow(node, names) {
  const nm = n => { const m = n.match(/^(.)(.*)$/u); return m; };
  const supd = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const disp = (i, mark) => { const [, a, rest] = nm(names[i]); return a + mark + rest.replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]); };
  let s = (typeof node === 'string' ? node : lagTidy(node).toString());
  s = s.replace(/\bQA(\d+)\b/g, (m, i) => '\u0001' + i + 'A\u0002').replace(/\bQD(\d+)\b/g, (m, i) => '\u0001' + i + 'D\u0002').replace(/\bQ(\d+)\b/g, (m, i) => '\u0001' + i + 'Q\u0002');
  s = s.replace(/\s*\^\s*(\d)(?![\d.])/g, (m, d) => supd[d]).replace(/\s*\^\s*/g, '^');
  s = s.replace(/\s\*\s/g, '·').replace(/\*/g, '·').replace(/ - /g, ' − ').replace(/^-/, '−').replace(/\(-/g, '(−').replace(/\bpi\b/g, 'π').replace(/sqrt\(/g, '√(').replace(/\blog\(/g, 'ln(');
  s = lagUnneg(s);
  s = s.replace(/([A-Za-zα-ωΑ-Ω])(\d+)/g, (m, a, d) => a + d.replace(/\d/g, k => '₀₁₂₃₄₅₆₇₈₉'[k]));
  s = s.replace(/\u0001(\d+)([ADQ])\u0002/g, (m, i, k) => disp(+i, k === 'A' ? '\u0308' : k === 'D' ? '\u0307' : ''));
  return s;
}
// −(a·b) → −a·b cuando adentro no hay sumas
function lagUnneg(s) {
  let out = '', i = 0;
  while (i < s.length) {
    if (s[i] === '−' && s[i + 1] === '(' && (i === 0 || /[\s(]/.test(s[i - 1]))) {
      let d = 0, j = i + 1, top = false;
      for (; j < s.length; j++) {
        if (s[j] === '(') d++;
        else if (s[j] === ')') { d--; if (d === 0) break; }
        else if (d === 1 && (s.startsWith(' + ', j) || s.startsWith(' − ', j))) top = true;
      }
      if (j < s.length && !top) { out += '−' + lagUnneg(s.slice(i + 2, j)); i = j + 1; continue; }
    }
    out += s[i]; i++;
  }
  return out;
}
// ¿son iguales dos expresiones? se prueban con valores al azar
function lagSame(a, b) {
  const syms = new Set();
  [a, b].forEach(x => x.traverse(y => { if (y.isSymbolNode && !LAG_FN.includes(y.name)) syms.add(y.name); }));
  const fa = M.compile(a.toString()), fb = M.compile(b.toString());
  for (let k = 0; k < 4; k++) {
    const sc = {}; syms.forEach(n => { sc[n] = 0.3 + Math.random() * 1.4; });
    try {
      const x = fa.evaluate(sc), y = fb.evaluate(sc);
      if (typeof x !== 'number' || typeof y !== 'number' || !isFinite(x) || !isFinite(y)) return false;
      if (Math.abs(x - y) > 1e-9 * (1 + Math.abs(x) + Math.abs(y))) return false;
    } catch (e) { return false; }
  }
  return true;
}
const lagTerms = n => { n = lagTidy(n); const t = []; const go = (x, sg) => { if (x.isOperatorNode && (x.fn === 'add' || x.fn === 'subtract') && x.args.length === 2) { go(x.args[0], sg); go(x.args[1], x.fn === 'subtract' ? -sg : sg); } else if (x.isOperatorNode && x.fn === 'add') x.args.forEach(y => go(y, sg)); else if (x.isOperatorNode && x.fn === 'divide' && x.args[0].isOperatorNode && /^(add|subtract)$/.test(x.args[0].fn)) lagTerms(x.args[0]).forEach(([s2, y]) => t.push([sg * s2, new M.OperatorNode('/', 'divide', [y, x.args[1]])])); else t.push([sg, x]); }; go(n, 1); return t; };
// despeja q̈ = −b/a, repartiendo la división término por término cuando queda más claro
function lagDiv(b, a) {
  const c1 = lagS(M.parse(`-(${b.toString()}) / (${a.toString()})`));
  const ts = lagTerms(b);
  if (ts.length < 2) return c1;
  const parts = ts.map(([sg, t]) => lagS(M.parse(`${sg > 0 ? '-' : ''}(${t.toString()}) / (${a.toString()})`)));
  parts.sort((x, y) => (lagTidy(x).toString().startsWith('-') ? 1 : 0) - (lagTidy(y).toString().startsWith('-') ? 1 : 0));
  const c2 = parts.slice(1).reduce((acc, x) => new M.OperatorNode('+', 'add', [acc, x]), parts[0]);
  const len = x => lagTidy(x).toString().length;
  return len(c2) <= len(c1) * 1.3 && lagSame(c1, c2) ? c2 : c1;
}
function lagCompute(qs, Ts, Vs) {
  const names = lagNames(qs), n = names.length;
  const T = lagPrep(Ts, names, 'T'), V = lagPrep(Vs, names, 'V');
  [T, V].forEach((x, k) => x.traverse(y => { if (y.isSymbolNode && /^QA\d+$/.test(y.name)) throw Error((k ? 'V' : 'T') + ' no debe tener aceleraciones (dos apóstrofos)'); }));
  const L = lagS(M.parse(`(${T.toString()}) - (${V.toString()})`));
  const usesQ = s => n && names.some((_, i) => new RegExp('\\bQD?' + i + '\\b').test(s));
  if (!usesQ(L.toString())) throw Error('L no depende de ' + names.join(', ') + ': revisa que escribiste las coordenadas en T o V (separa las letras: k·x, no kx)');
  const C = names.map((q, i) => {
    const dq = lagS(M.derivative(L, 'Q' + i)), dqd = lagS(M.derivative(L, 'QD' + i));
    const ddt = lagDdt(dqd, n);
    const el = lagS(M.parse(`(${ddt.toString()}) - (${dq.toString()})`));
    return { q, dq, dqd, ddt, el, cyc: lagZero(dq) };
  });
  // aceleraciones: A·q̈ = −b
  const zero = {}; names.forEach((_, j) => { zero['QA' + j] = new M.ConstantNode(0); });
  const A = C.map(c => names.map((_, j) => lagS(M.derivative(c.el, 'QA' + j))));
  const b = C.map(c => lagS(lagSubs(c.el, zero)));
  const linear = A.every(r => r.every(a => !/\bQA\d+\b/.test(a.toString())));
  const diag = A.every((r, i) => r.every((a, j) => i === j || lagZero(a)));
  let acc = null, coupled = !diag;
  if (linear && A.every((r, i) => !lagZero(r[i]) || !diag)) {
    if (diag) acc = C.map((c, i) => lagDiv(b[i], A[i][i]));
    else if (n === 2) {
      const [a, bb] = A[0], [c, d] = A[1];
      const det = `((${a})*(${d}) - (${bb})*(${c}))`;
      acc = [lagS(M.parse(`((${bb})*(${b[1]}) - (${d})*(${b[0]})) / ${det}`)), lagS(M.parse(`((${c})*(${b[0]}) - (${a})*(${b[1]})) / ${det}`))];
    }
  }
  let energy = null;
  const Ls = L.toString();
  let tv = false;
  if (!/\bt\b/.test(Ls)) {
    energy = lagS(M.parse(C.map((c, i) => `QD${i}*(${c.dqd.toString()})`).join(' + ') + ` - (${Ls})`));
    const sum = M.parse(`(${T.toString()}) + (${V.toString()})`);
    if (lagSame(energy, sum)) { tv = true; energy = M.parse(`(${lagS(T).toString()}) + (${lagS(V).toString()})`); }
  }
  return { names, T, V, L, C, acc, coupled, linear, energy, tv, A, b };
}
// ----- vista -----
const LAG_EX = [
  ['resorte', 'Masa-resorte', 'x', "(1/2) m x'^2", '(1/2) k x^2'],
  ['pendulo', 'Péndulo simple', 'θ', "(1/2) m l^2 θ'^2", '−m g l cos(θ)'],
  ['central', 'Fuerza central (r, θ)', 'r, θ', "(1/2) m (r'^2 + r^2 θ'^2)", '−k / r'],
  ['elastico', 'Péndulo elástico', 'r, θ', "(1/2) m (r'^2 + r^2 θ'^2)", '−m g r cos(θ) + (1/2) k (r − l)^2'],
  ['doble', 'Péndulo doble', 'θ1, θ2', "(1/2)(m1 + m2) l1^2 θ1'^2 + (1/2) m2 l2^2 θ2'^2 + m2 l1 l2 θ1' θ2' cos(θ1 − θ2)", '−(m1 + m2) g l1 cos(θ1) − m2 g l2 cos(θ2)'],
  ['atwood', 'Máquina de Atwood', 'x', "(1/2)(m1 + m2) x'^2", '−(m1 − m2) g x']
];
function lagDefaults() { const e = LAG_EX[1]; return { ex: e[0], q: e[2], T: e[3], V: e[4], f: 'T' }; }
let LAGF = 'T', LAGTXT = '';
function lagHTML() {
  const P = S.fis.lag = merge(lagDefaults(), S.fis.lag);
  let names = [];
  try { names = lagNames(P.q); } catch (e) { names = []; }
  const qd = q => { const m = q.match(/^(.)(.*)$/u); return m[1] + '\u0307' + m[2]; };
  const chips = [...names.flatMap(q => [[q, q], [q + "'", qd(q)]]), ['·', '·'], ['^2', '²'], ['(1/2)', '½'], ['(', '('], [')', ')'], ['+', '+'], ['−', '−'], ['/', '/'], ['sin(', 'sin'], ['cos(', 'cos'], ...['θ', 'φ'].filter(g => !names.includes(g)).map(g => [g, g])];
  return `<div class="feq">L = T − V &nbsp;&nbsp; d/dt(∂L/∂q̇) − ∂L/∂q = 0</div>
  <p class="hint">Escribe las coordenadas, la energía cinética T y la potencial V. La velocidad de una coordenada lleva un apóstrofo: x' es ẋ y θ' es θ̇ (o usa los botones con punto). Separa las letras con un espacio o con · (m g l). Las constantes como m, g, k o l se quedan como letras.</p>
  <div class="mini ex"><span>Ejemplos:</span>${LAG_EX.map(e => `<button type="button" data-act="lagex" data-v="${e[0]}">${esc(e[1])}</button>`).join('')}</div>
  <div class="row">${field('Coordenadas (separadas por coma)', inp('fis.lag.q', 'Coordenadas', '', 'x  o  r, θ'), 'full')}</div>
  <div class="row">${field('Energía cinética T', inp('fis.lag.T', 'Energía cinética T', 'lagin', "(1/2) m x'^2"), 'full')}</div>
  <div class="row">${field('Energía potencial V', inp('fis.lag.V', 'Energía potencial V', 'lagin', '(1/2) k x^2'), 'full')}</div>
  <div class="mini chips" aria-label="Símbolos para T y V">${chips.map(([v, l]) => `<button type="button" data-act="lagins" data-v="${esc(v)}"${/'$/.test(v) ? ` class="vel" aria-label="${esc(l)}, velocidad"` : ''}>${esc(l)}</button>`).join('')}<button type="button" data-act="lagins" data-v="⌫" aria-label="Borrar el último símbolo">⌫</button></div>
  <div class="gbar"><button type="button" class="go" data-act="lag">Calcular ecuaciones de movimiento</button></div>${out}`;
}
function lagRun() {
  const P = S.fis.lag;
  const R = lagCompute(P.q, P.T, P.V), nm = R.names, sh = x => lagShow(x, nm);
  const lines = [];
  const qd = i => sh('QD' + i), qa = i => sh('QA' + i), q = i => sh('Q' + i);
  let h = `<div class="res"><div class="kv big"><span>L = T − V</span><b>${esc(sh(R.L))}</b></div></div>`;
  lines.push('Coordenadas: ' + nm.join(', '), 'T = ' + sh(lagS(R.T)), 'V = ' + sh(lagS(R.V)), 'L = T − V = ' + sh(R.L));
  R.C.forEach((c, i) => {
    const st = [
      ['∂L/∂' + q(i), sh(c.dq)],
      ['∂L/∂' + qd(i), sh(c.dqd)],
      ['d/dt(∂L/∂' + qd(i) + ')', sh(c.ddt)]
    ];
    const eq = sh(c.el) + ' = 0';
    h += `<div class="lagc"><h4>Coordenada ${esc(q(i))}</h4><ol class="lst">${st.map(([k, v]) => `<li><span>${esc(k)} =</span> <b>${esc(v)}</b></li>`).join('')}<li><span>d/dt(∂L/∂${esc(qd(i))}) − ∂L/∂${esc(q(i))} = 0:</span></li></ol><div class="feq">${esc(eq)}</div>`;
    lines.push('', 'Coordenada ' + q(i) + ':', ...st.map(([k, v]) => k + ' = ' + v), 'Ecuación: ' + eq);
    if (R.acc) { const a = qa(i) + ' = ' + sh(R.acc[i]); h += `<div class="kv"><span>Despejo la aceleración</span><b>${esc(a)}</b></div>`; lines.push(a); }
    if (c.cyc) { const t = q(i) + ' no aparece en L: ∂L/∂' + qd(i) + ' = ' + sh(c.dqd) + ' se conserva'; h += `<p class="hint">${esc(t)}.</p>`; lines.push(t); }
    h += '</div>';
  });
  const notes = [];
  if (R.coupled) notes.push(R.acc ? 'Las ecuaciones están acopladas (cada una tiene las dos aceleraciones); las aceleraciones de arriba salen de resolver las dos juntas.' : 'Las ecuaciones están acopladas: cada una tiene más de una aceleración.');
  if (!R.linear) notes.push('No pude despejar las aceleraciones porque no aparecen de forma lineal.');
  if (R.energy) { const e = 'Energía E = Σ q̇·∂L/∂q̇ − L' + (R.tv ? ' = T + V' : '') + ' = ' + sh(R.energy) + ' (se conserva porque L no depende de t)'; notes.push(e); lines.push('', e); }
  LAGTXT = lines.join('\n');
  return h + notesHTML(notes) + `<div class="gbar"><button type="button" data-act="lagcopy">Copiar resultados</button></div><p id="lagmsg" class="hint" hidden></p>`;
}
ACT.lag = () => run(lagRun);
ACT.lagcopy = () => { if (LAGTXT) copyPlain(LAGTXT, 'Resultados copiados', '#lagmsg'); };
ACT.lagex = b => { const e = LAG_EX.find(x => x[0] === b.dataset.v); if (!e) return; S.fis.lag = { ex: e[0], q: e[2], T: e[3], V: e[4], f: LAGF }; save(); renderPro(); ACT.lag(); };
ACT.lagins = b => {
  const p = 'fis.lag.' + (LAGF === 'V' ? 'V' : 'T'), el = $('#' + fid(p));
  let v = String(getP(p) || '');
  const c = b.dataset.v;
  const st = el && el.selectionStart != null ? el.selectionStart : v.length, en = el && el.selectionEnd != null ? el.selectionEnd : v.length;
  let ins = c, q;
  if (c === '⌫') { v = v.slice(0, Math.max(0, st - 1)) + v.slice(st); q = Math.max(0, st - 1); }
  else {
    if ('·+−/'.includes(c)) ins = ' ' + c + ' ';
    else if (/^[A-Za-zα-ωΑ-Ω]/.test(c) && /[A-Za-z0-9α-ωΑ-Ω')]$/.test(v.slice(0, st))) ins = ' ' + c;
    v = v.slice(0, st) + ins + v.slice(en); q = st + ins.length;
  }
  setP(p, v); S.fis.lag.ex = ''; save();
  if (el) { el.value = v; el.setSelectionRange(q, q); }
};
document.addEventListener('focusin', e => { const p = e.target && e.target.dataset && e.target.dataset.p; if (p === 'fis.lag.T') LAGF = 'T'; else if (p === 'fis.lag.V') LAGF = 'V'; });
