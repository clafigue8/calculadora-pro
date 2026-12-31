// =====================================================
// MODO NORMAL: escritura natural
// =====================================================
let shift = false, hyp = false, fresh = false, LAST = null;
// teclas: l etiqueta (HTML permitido), a acción; l2/a2 en la capa 2nd
const FRI = '<span class="ki"><i></i><i></i></span>';
const FK = [
  { l: FRI, a: 'T:frac', al: 'Fracción', l2: 'mod', a2: 'I: mod ' }, { l: '√▫', a: 'T:sqrt', al: 'Raíz cuadrada', l2: '∛▫', a2: 'T:cbrt' }, { l: 'x²', a: 'T:pow2', l2: 'x³', a2: 'T:pow3' }, { l: 'x<sup>▫</sup>', a: 'T:pow', al: 'Potencia', l2: '<sup>▫</sup>√▫', a2: 'T:root' }, { l: 'x⁻¹', a: 'T:powm1', l2: '|▫|', a2: 'T:abs' },
  { t: 'sin' }, { t: 'cos' }, { t: 'tan' }, { l: 'ln', a: 'I:ln(', l2: 'eˣ', a2: 'T:exp' }, { l: 'log', a: 'I:log(', l2: '10ˣ', a2: 'T:ten' },
  { l: '∫<sub>a</sub><sup>b</sup>', a: 'T:int', al: 'Integral definida', l2: '<sup>d</sup>⁄<sub>dx</sub>|ₐ', a2: 'T:dera' }, { l: '<sup>d</sup>⁄<sub>dx</sub>', a: 'T:der', al: 'Derivada', l2: 'lím', a2: 'T:lim' }, { l: 'Σ', a: 'T:sum', al: 'Sumatoria', l2: 'Π', a2: 'T:prod' }, { l: '(', a: 'I:(', l2: '∞', a2: 'I:∞' }, { l: ')', a: 'I:)', l2: ',', a2: 'I:,' },
  { l: 'x', a: 'I:x', c: 'var', al: 'Variable x', l2: 'y z t', a2: 'vars' }, { l: '=', a: 'I:=', c: 'var', al: 'Signo igual de ecuación', l2: '%', a2: 'I:%' }, { l: 'π', a: 'I:π', l2: 'conj', a2: 'I:conj(' }, { l: '<span class="big">ℯ</span>', a: 'I:ℯ', al: 'Número e', l2: 'arg', a2: 'I:arg(' }, { l: 'n!', a: 'I:!', l2: 'nCr', a2: 'I:nCr(' },
  { l: 'i', a: 'I:i', c: 'var', al: 'Unidad imaginaria', l2: 'Re', a2: 'I:Re(' }, { l: '<span class="big">∠</span>', a: 'I:∠', al: 'Ángulo (forma polar)', l2: 'Im', a2: 'I:Im(' }, { l: 'nPr', a: 'I:nPr(', l2: 'mcd', a2: 'I:gcd(' }, { l: 'MR', a: 'mr', c: 'mod', al: 'Recuperar memoria', l2: 'MC', a2: 'mc' }, { l: 'M+', a: 'mp', c: 'mod', al: 'Sumar a memoria', l2: 'M−', a2: 'mm' }
];
const NK = [
  { l: '7', a: 'I:7' }, { l: '8', a: 'I:8' }, { l: '9', a: 'I:9' }, { l: '⌫', a: 'del', c: 'ctl', al: 'Borrar' }, { l: 'AC', a: 'ac', c: 'ctl', al: 'Borrar todo' },
  { l: '4', a: 'I:4' }, { l: '5', a: 'I:5' }, { l: '6', a: 'I:6' }, { l: '×', a: 'I:×', c: 'op' }, { l: '÷', a: 'I:÷', c: 'op' },
  { l: '1', a: 'I:1' }, { l: '2', a: 'I:2' }, { l: '3', a: 'I:3' }, { l: '+', a: 'I:+', c: 'op' }, { l: '−', a: 'I:−', c: 'op' },
  { l: '0', a: 'I:0' }, { l: '.', a: 'I:.' }, { l: '×10<sup>▫</sup>', a: 'T:e10', al: 'Por diez a la' }, { l: 'Ans', a: 'I:Ans' }, { l: '=', a: 'eq', c: 'eq', al: 'Calcular' }
];
// constantes físicas (CODATA 2018)
const CONSTS = [
  ['c', 'c', 'Velocidad de la luz', '299792458', 'm/s'],
  ['h', 'h', 'Constante de Planck', '6.62607015e-34', 'J·s'],
  ['hb', 'ℏ', 'Planck reducida', '1.054571817e-34', 'J·s'],
  ['qe', 'qₑ', 'Carga elemental', '1.602176634e-19', 'C'],
  ['me', 'mₑ', 'Masa del electrón', '9.1093837015e-31', 'kg'],
  ['mp', 'mₚ', 'Masa del protón', '1.67262192369e-27', 'kg'],
  ['mn', 'mₙ', 'Masa del neutrón', '1.67492749804e-27', 'kg'],
  ['u', 'u', 'Unidad de masa atómica', '1.66053906660e-27', 'kg'],
  ['e0', 'ε₀', 'Permitividad del vacío', '8.8541878128e-12', 'F/m'],
  ['u0', 'μ₀', 'Permeabilidad del vacío', '1.25663706212e-6', 'H/m'],
  ['ke', 'kₑ', 'Constante de Coulomb', '8.9875517923e9', 'N·m²/C²'],
  ['kB', 'k_B', 'Constante de Boltzmann', '1.380649e-23', 'J/K'],
  ['NA', 'Nₐ', 'Número de Avogadro', '6.02214076e23', '1/mol'],
  ['R', 'R', 'Constante de los gases', '8.314462618', 'J/(mol·K)'],
  ['G', 'G', 'Gravitación universal', '6.67430e-11', 'N·m²/kg²'],
  ['g', 'g', 'Gravedad estándar', '9.80665', 'm/s²'],
  ['sg', 'σ', 'Stefan–Boltzmann', '5.670374419e-8', 'W/(m²·K⁴)'],
  ['b', 'b', 'Constante de Wien', '2.897771955e-3', 'm·K'],
  ['Ry', 'R∞', 'Constante de Rydberg', '10973731.568160', '1/m'],
  ['a0', 'a₀', 'Radio de Bohr', '5.29177210903e-11', 'm'],
  ['al', 'α', 'Estructura fina', '7.2973525693e-3', ''],
  ['F', 'F', 'Constante de Faraday', '96485.33212', 'C/mol'],
  ['eV', 'eV', 'Electronvoltio', '1.602176634e-19', 'J'],
  ['Z0', 'Z₀', 'Impedancia del vacío', '376.730313668', 'Ω'],
  ['Phi0', 'Φ₀', 'Cuanto de flujo magnético', '2.067833848e-15', 'Wb'],
  ['muB', 'μ_B', 'Magnetón de Bohr', '9.2740100783e-24', 'J/T'],
  ['Ms', 'M☉', 'Masa del Sol', '1.98847e30', 'kg'],
  ['Mt', 'M⊕', 'Masa de la Tierra', '5.9722e24', 'kg'],
  ['Rt', 'R⊕', 'Radio de la Tierra', '6.371e6', 'm']
];
// grupo de navegación: teclas a los lados y cursor de flechas
const NAVK = [
  { l: '2nd', a: 'shift', c: 'k2' }, { l: 'hyp', a: 'hyp', c: 'kh' },
  { l: 'S⇔D', a: 'sd', c: 'mod', al: 'Exacto o decimal' }, { l: 'Const', a: 'const', c: 'mod', al: 'Constantes físicas' },
  { l: '▲', a: 'up', al: 'Arriba' }, { l: '◀', a: 'left', al: 'Mover cursor a la izquierda' }, { l: '⇅', a: 'ud', al: 'Cambiar de casilla' }, { l: '▶', a: 'right', al: 'Mover cursor a la derecha' }, { l: '▼', a: 'down', al: 'Abajo' }
];
let HI = -1;
const CONSTMAP = Object.fromEntries(CONSTS.map(k => [k[0], k]));
// fichas especiales: '#clave' es una constante, '#M' la memoria
function tokenStr(v) {
  if (v === '#M') return '(' + S.mem + ')';
  const k = CONSTMAP[v.slice(1)];
  if (!k) throw Error('Constante desconocida');
  return '(' + k[3] + ')';
}
function tokenLabel(v) { return v === '#M' ? 'M' : (CONSTMAP[v.slice(1)] || [0, '?'])[1]; }

function keyInfo(k) {
  if (k.t) { const b = k.t + (hyp ? 'h' : '') + (shift ? '⁻¹' : ''); return { l: b, a: 'I:' + b + '(' }; }
  if (shift && k.l2) return { l: k.l2, a: k.a2 };
  return { l: k.l, a: k.a };
}
function navKey(n) {
  const k = NAVK[n], on = (k.a === 'shift' && shift) || (k.a === 'hyp' && hyp);
  const dp = n >= 4 ? ' dp d' + ['u', 'l', 'c', 'r', 'd'][n - 4] : '';
  return `<button type="button" class="k ${k.c || ''}${dp}${on ? ' on' : ''}" data-k="v${n}"${k.a === 'shift' || k.a === 'hyp' ? ` aria-pressed="${on}"` : ''}${k.al ? ` aria-label="${k.al}"` : ''}><span>${k.l}</span></button>`;
}
function renderKeys() {
  $('#nav').innerHTML = `<div class="nside">${navKey(0)}${navKey(1)}</div><div class="dpad" role="group" aria-label="Cursor">${[4, 5, 6, 7, 8].map(navKey).join('')}</div><div class="nside">${navKey(2)}${navKey(3)}</div>`;
  $('#fkeys').innerHTML = FK.map((k, n) => {
    const x = keyInfo(k);
    const l2 = k.l2 ? k.l2 : k.t ? k.t + '⁻¹' : '';
    return `<div class="kc"><em${shift && l2 ? ' class="act"' : ''}>${l2}</em><button type="button" class="k fn ${k.c || ''}" data-k="f${n}"${k.al && !(shift && k.l2) ? ` aria-label="${k.al}"` : ''}><span>${x.l}</span></button></div>`;
  }).join('');
  $('#nkeys').innerHTML = NK.map((k, n) => `<button type="button" class="k ${k.c || 'nm'}" data-k="n${n}"${k.al ? ` aria-label="${k.al}"` : ''}><span>${k.l}</span></button>`).join('');
  document.body.classList.toggle('sh', shift);
  renderInd();
}

// --- editor en pantalla ---
function setTree(t) { edSet(t); S.tree = ED.root; }
// --- Ans con su valor: se guarda el número exacto en la ficha ---
function vkeep(v) {
  if (typeof v === 'number') return String(v);
  if (v && v.isComplex) return '(' + String(v.re) + (v.im < 0 ? ' - ' : ' + ') + String(Math.abs(v.im)) + 'i)';
  return M.format(v, { precision: 17 });
}
const ANSC = new Map();
function ansVal(n) {
  if (!ANSC.has(n.a)) { let v = null; try { v = M.evaluate(n.a); } catch (e) { v = null; } ANSC.set(n.a, v); }
  return ANSC.get(n.a);
}
function ansNode() { return { t: 'c', v: 'Ans', a: vkeep(ANS), d: !!S.ansd }; }
function loadAns() { try { ANS = M.evaluate(S.ansk || S.ans || '0'); } catch (e) { ANS = 0; } }
function ansRow(n) {
  const v = ansVal(n);
  if (v === null || v === undefined) return [NC('Ans')];
  const row = valueRow(v, S.exact && !n.d);
  const lin = copyText(row);
  const compound = /^[−-]/.test(lin) || /[+−∠]/.test(lin.slice(1));
  return compound ? [NC('('), ...row, NC(')')] : row;
}
// fichas Ans sin valor (de versiones anteriores): toman el resultado de la cuenta anterior
function bindRow(row, k, d) {
  (row || []).forEach(n => {
    if (n.t === 'c') { if (n.v === 'Ans' && !n.a && k) { n.a = k; n.d = d; } }
    else SLOTS[n.t].forEach(s => bindRow(n[s], k, d));
  });
}
function bindAll() {
  let k = null, d = false;
  for (let i = S.hist.length - 1; i >= 0; i--) {
    const h = S.hist[i];
    if (!h.tree) h.tree = rowFromText(h.e || '');
    bindRow(h.tree, k, d);
    if (h.v !== null && h.v !== undefined) { k = h.k || h.v; d = h.ex === undefined ? /\./.test(h.r || '') : !h.ex; }
  }
}
// con decimales escritos, el resultado sale en decimal; con fracciones, en fracción
function hasDec(row) {
  return (row || []).some(n => n.t === 'c' ? n.v === '.' || (n.v === 'Ans' && n.a && n.d) : SLOTS[n.t].some(s => hasDec(n[s])));
}
const effEx = t => S.exact && !hasDec(t);
let SCRSIG = '';
function entryRows(h) { return h.rows ? h.rows : [[NC(h.r || '')]]; }
function renderScrh(force) {
  const B = $('#scrh');
  if (!B) return;
  bindAll();
  const sig = S.hist.length + '|' + (S.hist[0] ? JSON.stringify(S.hist[0]).length + ':' + S.hist[0].ex : '') + '|' + S.exact + S.cpx + S.fmt;
  if (!force && sig === SCRSIG) return;
  SCRSIG = sig;
  B.innerHTML = '';
  S.hist.slice().reverse().forEach((h, j) => {
    const d = document.createElement('div'); d.className = 'shl'; d.__line = histLine(h);
    d.dataset.i = S.hist.length - 1 - j;
    d.appendChild(staticRow(h.tree, 'she'));
    const r = document.createElement('div'); r.className = 'shr';
    const rows = entryRows(h);
    rows.forEach((row, k) => {
      const w = document.createElement('div'); w.className = 'shv';
      const word = !h.rows && resWord(h.r);
      if (k === 0 && !word && !(row[0] && row[0].t === 'c' && /^[xyzt=]/.test(row[0].v))) { const q = document.createElement('span'); q.className = 'ch'; q.textContent = '='; w.appendChild(q); }
      w.appendChild(staticRow(row));
      r.appendChild(w);
    });
    d.appendChild(r);
    B.appendChild(d);
  });
  B.classList.toggle('empty', !S.hist.length);
  B.scrollTop = B.scrollHeight;
}
function drawEditor() {
  autoVars(normRow(ED.root));
  renderScrh();
  const box = $('#ein');
  box.innerHTML = '';
  const r = drawRow(ED.root, [], { cur: ED.cur }, false);
  if (!ED.root.length && !S.hist.length) { const p = document.createElement('span'); p.className = 'zero'; p.textContent = '0'; r.appendChild(p); }
  box.appendChild(r);
  const c = box.querySelector('.cu');
  if (c) { const bx = box.getBoundingClientRect(), cx = c.getBoundingClientRect(); if (cx.right > bx.right - 8 || cx.left < bx.left + 8) box.scrollLeft += cx.left - bx.left - bx.width / 2; }
}
function edited() { S.tree = ED.root; save(); drawEditor(); preview(); }
function startFresh(op) {
  if (!fresh) return;
  fresh = false;
  $('#res').classList.remove('done');
  setTree(op ? [ansNode()] : []);
}
const CONT = /^(I:[+−×÷!%]|T:(pow|pow2|pow3|powm1|e10)|I: mod )$/;
function act(a) {
  if (a !== 'up' && a !== 'down') HI = -1;
  if (a.startsWith('I:') || a.startsWith('T:')) startFresh(CONT.test(a));
  if (a.startsWith('I:')) {
    const t = a.slice(2);
    if (t === 'Ans') edInsert([ansNode()]); else edInsert(t === ' mod ' || t.length === 1 || t[0] === '#' || /^[a-zA-Z][^()]*\($/.test(t) ? [NC(t === ' mod ' ? 'mod' : t)] : [...t].map(NC));
  } else if (a.startsWith('T:')) edTemplate(a.slice(2));
  else if (a === 'left') edLeft();
  else if (a === 'right') edRight();
  else if (a === 'ud') edUpDown();
  else if (a === 'up' || a === 'down') {
    // dentro de una fracción, límite o exponente: cambia de casilla; si no, recorre el historial
    if (ED.cur.path.length) edUpDown();
    else {
      const n = S.hist.length;
      if (!n) return;
      HI = a === 'up' ? Math.min(HI + 1, n - 1) : HI - 1;
      fresh = false; $('#res').classList.remove('done');
      if (HI < 0) { HI = -1; setTree([]); }
      else { const h = S.hist[HI]; setTree(JSON.parse(JSON.stringify(h.tree || rowFromText(h.e || '')))); }
      edited(); return;
    }
  }
  else if (a === 'del') { if (fresh) { fresh = false; $('#res').classList.remove('done'); } edDelete(); }
  else if (a === 'ac') { fresh = false; LAST = null; setTree([]); showRes(null); }
  else if (a === 'eq') return equals();
  else if (a === 'sd') {
    const h = S.hist[0];
    if (fresh && h && h.rows && h.alt) { [h.rows, h.alt] = [h.alt, h.rows]; h.ex = !h.ex; S.ansd = !h.ex; save(); renderScrh(true); return; }
    S.exact = !S.exact; save(); renderInd(); drawEditor(); preview(); return;
  }
  else if (a === 'const') return openConst();
  else if (a === 'vars') return openVars();
  else if (a === 'mr') { startFresh(false); edInsert([NC('#M')]); }
  else if (a === 'mc' || a === 'mp' || a === 'mm') return memOp(a);
  edited();
}
function keyPress(id) {
  const k = id[0] === 'f' ? FK[+id.slice(1)] : id[0] === 'v' ? NAVK[+id.slice(1)] : NK[+id.slice(1)];
  if (k.a === 'shift') { shift = !shift; renderKeys(); return; }
  if (k.a === 'hyp') { hyp = !hyp; renderKeys(); return; }
  act(keyInfo(k).a);
  if (shift || hyp) { shift = false; hyp = false; renderKeys(); }
}
// toque en la pantalla: pone el cursor donde se tocó
function tapEditor(e) {
  let t = e.target;
  while (t && t !== this && !t.__p) t = t.parentElement;
  if (t && t.__p) {
    const p = t.__p;
    if (p.ph) ED.cur = { path: p.path, i: 0 };
    else { const b = t.getBoundingClientRect(); ED.cur = { path: p.path, i: p.i + (e.clientX > b.left + b.width / 2 ? 1 : 0) }; }
  } else ED.cur = { path: [], i: ED.root.length };
  if (fresh) { fresh = false; $('#res').classList.remove('done'); }
  drawEditor();
}

// --- resultados ---
function showRes(L, cls) {
  const r = $('#res');
  r.innerHTML = '';
  r.classList.remove('err', 'done', 'pv');
  $('#psteps').hidden = true;
  if (!L) return;
  if (typeof L === 'string') { r.textContent = L; if (cls) r.classList.add(cls); return; }
  const rows = L.mk(S.exact);
  rows.forEach(row => r.appendChild(staticRow(row, 'rl')));
  if (cls) r.classList.add(cls);
  $('#psteps').hidden = !(L.steps && L.steps.length > 1 && cls === 'done');
  const dec = L.mk(!S.exact), same = JSON.stringify(dec) === JSON.stringify(rows);
  $('#res').dataset.sd = same ? '' : '1';
}
const isEqTree = t => splitEq(t).length > 1;
function needsSolve(t) { return isEqTree(t) || hasFreeX(t) || (t.length === 1 && t[0].t === 'der'); }
function preview() {
  if (fresh) return;
  const t = ED.root;
  if (!t.length) return showRes(null);
  if (needsSolve(t)) return showRes(isEqTree(t) ? (hasFreeX(t) ? 'Toca = para resolver la ecuación' : 'Toca = para comprobar la igualdad') : 'Toca = para desarrollar o derivar', 'hint');
  if (hasCalc(t)) return showRes('Toca = para calcular', 'hint');
  try {
    const v = M.evaluate(prep(serRow(t)), scope());
    if (v === undefined || typeof v === 'function') return showRes(null);
    const ex0 = effEx(t);
    showRes({ mk: () => [[NC('='), ...valueRow(v, ex0)]] }, 'pv');
  } catch (e) { showRes(null); }
}
function equals() {
  const t = ED.root;
  if (!t.length) return; // tras =, volver a tocar = no recalcula nada
  try {
    let L, v = null;
    const ex = effEx(t);
    if (needsSolve(t)) {
      const r = solveOrExpand(t);
      L = { mk: r.mk, steps: r.steps, text: r.text };
      v = r.ans;
    } else {
      v = M.evaluate(prep(serRow(t)), scope());
      if (v === undefined || typeof v === 'function') throw Error('Expresión incompleta');
      const steps = hasCalc(t) ? [{ t: 'Expresión:', r: t }, { t: calcNote(t) }] : null;
      L = { mk: e => [valueRow(v, e)], steps, text: fval(v) };
    }
    const rows = L.mk(ex), alt = L.mk(!ex);
    const h = { tree: JSON.parse(JSON.stringify(t)), r: L.text, v: null, rows, ex };
    if (JSON.stringify(alt) !== JSON.stringify(rows)) h.alt = alt;
    if (v !== null && v !== undefined) { ANS = v; S.ans = vstr(v); S.ansk = vkeep(v); S.ansd = !ex; h.v = S.ans; h.k = S.ansk; }
    LAST = L;
    S.hist.unshift(h);
    S.hist = S.hist.slice(0, 60);
    const note = S.ang === 'deg' && hasCalc(t) && hasTrig(t) ? 'Integrales, derivadas, sumas y límites se calculan en radianes.' : '';
    HI = -1;
    setTree([]);
    fresh = true; save();
    showRes(null);
    $('#rnote').textContent = note;
    $('#psteps').hidden = !(L.steps && L.steps.length > 1);
    drawEditor();
    renderHist();
  } catch (e) {
    showRes(trErr(e), 'err');
  }
}
function hasTrig(row) { return row.some(n => n.t === 'c' ? /^(sin|cos|tan)/.test(n.v) || n.v === 's' : SLOTS[n.t].some(k => hasTrig(n[k]))); }
function calcNote(t) {
  const has = ty => JSON.stringify(t).includes(`"t":"${ty}"`);
  const L = [];
  if (has('int')) L.push('Integral: cuadratura adaptativa de Gauss–Kronrod (7-15); los límites infinitos se resuelven con un cambio de variable.');
  if (has('dera') || has('der')) L.push('Derivada: derivación simbólica y evaluación en el punto.');
  if (has('sum')) L.push('Sumatoria: suma término a término; una serie infinita se completa con la cola estimada por Euler–Maclaurin (o promedios si alterna signo).');
  if (has('prod')) L.push('Productoria: producto término a término.');
  if (has('lim')) L.push('Límite: se acerca por ambos lados y extrapola con Richardson.');
  return L.join(' ');
}
function openSteps() {
  if (!LAST || !LAST.steps) return;
  const B = $('#slist');
  B.innerHTML = '';
  LAST.steps.forEach((s, k) => {
    const li = document.createElement('li');
    const p = document.createElement('p'); p.textContent = (k + 1) + '. ' + s.t; li.appendChild(p);
    if (s.r) li.appendChild(staticRow(s.r, 'sr'));
    B.appendChild(li);
  });
  document.body.classList.add('sopen');
}
function memOp(kind) {
  try {
    if (kind === 'mc') S.mem = '0';
    else {
      const t = ED.root;
      const x = fresh || !t.length ? ANS : M.evaluate(prep(serRow(t)), scope());
      const m = M.evaluate(S.mem);
      S.mem = vstr(kind === 'mp' ? M.add(m, x) : M.subtract(m, x));
    }
    save(); renderInd();
  } catch (e) { showRes(trErr(e), 'err'); }
}
const FMTL = { auto: 'Auto', sci: 'Cient.', eng: 'Ing.', fix: 'Fijo' };
const CPXL = { rect: 'a+bi', j: 'a+jb', polar: 'r∠θ' };
function renderInd() {
  const iS = $('#indS');
  if (iS) iS.innerHTML = (shift ? '<b class="i2">2nd</b>' : '') + (hyp ? '<b class="ih">hyp</b>' : '') + `<span>${S.ang === 'deg' ? 'DEG' : 'RAD'}</span><span>${S.exact ? 'Exacto' : 'Decimal'}</span><span>${CPXL[S.cpx] || 'a+bi'}</span>`;
  document.querySelectorAll('[data-tg="ang"]').forEach(b => { b.textContent = S.ang === 'deg' ? 'DEG' : 'RAD'; });
  document.querySelectorAll('[data-tg="fmt"]').forEach(b => { b.textContent = FMTL[S.fmt] + (S.fmt === 'fix' ? ' ' + S.fixd : ''); });
  document.querySelectorAll('[data-tg="cpx"]').forEach(b => { b.textContent = CPXL[S.cpx] || 'a+bi'; });
  let m = 0;
  try { m = M.evaluate(S.mem); } catch (e) { /* memoria vacía */ }
  const iM = $('#indM'); if (iM) iM.textContent = (typeof m === 'number' ? m !== 0 : true) ? 'M = ' + fval(m) : '';
}
// --- texto plano para copiar (se lee bien en WhatsApp o Notas) ---
const CP_WRAPPED = s => { if (s[0] !== '(' || !s.endsWith(')')) return false; let d = 0; for (let k = 0; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')') { d--; if (d === 0 && k < s.length - 1) return false; } } return true; };
const CP_SIMPLE = s => /^−?[0-9.,]+$|^[A-Za-zπℯ]+$/.test(s) || CP_WRAPPED(s);
function copyText(row) {
  let o = '';
  const LOOSE = n => n && n.t === 'c' && ['+', '−', '=', '(', ',', ')', '<', '>', '≤', '≥'].includes(n.v);
  (row || []).forEach((n, i) => {
    let t;
    if (n.t === 'c') {
      const v = n.v;
      if (v === 'Ans' && n.a) { t = copyText(ansRow(n)); if (/\//.test(t) && !CP_WRAPPED(t)) t = '(' + t + ')'; }
      else if (v === '#M') t = 'M';
      else if (v[0] === '#' && v.length > 1) t = (CONSTMAP[v.slice(1)] || [0, '?'])[1];
      else t = v === ' mod ' ? ' mod ' : v;
      if (['×', '÷', '+', '−', '=', '∠', '<', '>', '≤', '≥'].includes(v)) t = ' ' + v + ' ';
    } else if (n.t === 'frac') {
      const a = CPT(n.n), b = CPT(n.d);
      t = (CP_SIMPLE(a) ? a : '(' + a + ')') + '/' + (CP_SIMPLE(b) ? b : '(' + b + ')');
      const pv = row[i - 1], nx = row[i + 1];
      if ((pv && !(LOOSE(pv) && pv.v !== ')')) || (nx && !(LOOSE(nx) && nx.v !== '('))) t = '(' + t + ')';
    } else if (n.t === 'pow') { const e = CPT(n.e); t = '^' + (CP_SIMPLE(e) ? e : '(' + e + ')'); }
    else if (n.t === 'sqrt') t = '√(' + CPT(n.a) + ')';
    else if (n.t === 'root') t = CPT(n.n) + '√(' + CPT(n.a) + ')';
    else if (n.t === 'abs') t = '|' + CPT(n.a) + '|';
    else if (n.t === 'int') t = '∫ de ' + CPT(n.lo) + ' a ' + CPT(n.hi) + ' de (' + CPT(n.f) + ') d' + vOr(n);
    else if (n.t === 'sum' || n.t === 'prod') t = (n.t === 'sum' ? 'Σ' : 'Π') + ' de ' + vOr(n) + '=' + CPT(n.lo) + ' a ' + CPT(n.hi) + ' de (' + CPT(n.f) + ')';
    else if (n.t === 'der' || n.t === 'dera') { const d = isPartial(n) ? '∂' : 'd', w = vOr(n); t = d + '/' + d + w + ' (' + CPT(n.f) + ')' + (n.t === 'dera' ? ' en ' + w + '=' + CPT(n.at) : ''); }
    else if (n.t === 'lim') t = 'lím ' + vOr(n) + '→' + CPT(n.to) + ' de (' + CPT(n.f) + ')';
    else t = '';
    o += t;
  });
  o = o.replace(/(^|[^0-9])\./g, '$10.').replace(/ {2,}/g, ' ').replace(/^ | $/g, '').replace(/\( /g, '(').replace(/ \)/g, ')');
  return o;
}
// cierra los paréntesis que quedaron abiertos, como al calcular
const CPT = r => closeParens(copyText(r));
function closeParens(t) { let d = 0; for (const ch of t) { if (ch === '(') d++; else if (ch === ')' && d > 0) d--; } return t + ')'.repeat(d); }
const resWord = r => /^[xyzt]/.test(r || '') || /^=/.test(r || '') || /^(Verdadero|Falso|No|Cualquier|Sin)/.test(r || '');
function histLine(h) {
  const e = closeParens(copyText(h.tree || rowFromText(h.e || '')));
  const r = h.rows ? h.rows.map(copyText).join('; ') : h.r || '';
  if (!r || r === e) return e;
  return e + (resWord(r) || /^[xyzt=]/.test(r) ? '  →  ' : ' = ') + r;
}
// la operación que está en pantalla, con su resultado si se puede calcular
function currentLine() {
  if (fresh) return '';
  const t = ED.root;
  if (!t || !t.length) return '';
  const e = closeParens(copyText(t));
  if (needsSolve(t)) return e;
  try {
    const v = M.evaluate(prep(serRow(t)), scope());
    if (v === undefined || typeof v === 'function') return e;
    let r = fval(v);
    try { r = copyText(valueRow(v, effEx(t))) || r; } catch (err) { /* usa el decimal */ }
    return r === e ? e : e + ' = ' + r;
  } catch (err) { return e; }
}
function copyPlain(txt, ok, where) {
  const msg = t => { const m = $(where || (document.body.classList.contains('hopen') ? '#hmsg' : '#smsg')); if (m) { m.textContent = t; m.hidden = false; clearTimeout(copyPlain.tm); copyPlain.tm = setTimeout(() => { m.hidden = true; }, 2500); } };
  const old = () => {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length);
    let done = false; try { done = document.execCommand('copy'); } catch (e) { /* sin permiso */ }
    ta.remove();
    msg(done ? ok : 'No pude copiar aquí. Mantén presionado el texto para copiarlo.');
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => msg(ok)).catch(old);
  else old();
}
function allLines() {
  const lines = S.hist.slice().reverse().map(histLine);
  const c = currentLine();
  if (c) lines.push(c);
  return lines;
}
function renderHist() {
  const L = $('#hlist');
  const cur = currentLine();
  const all = $('#hcopy'); if (all) all.disabled = !S.hist.length && !cur;
  L.innerHTML = '';
  renderScrh(true);
  if (!S.hist.length && !cur) { L.innerHTML = '<li class="empty">Aquí aparecen tus cálculos. Toca la operación para editarla o el resultado para usarlo.</li>'; return; }
  const mkCopy = (txt, lab) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'hcp'; c.dataset.cp = txt; c.textContent = 'Copiar'; c.setAttribute('aria-label', 'Copiar ' + lab); return c; };
  const mkLine = txt => { const d = document.createElement('div'); d.className = 'hpl'; d.textContent = txt; return d; };
  if (cur) {
    const li = document.createElement('li'); li.className = 'hcur';
    const top = document.createElement('div'); top.className = 'hrow';
    const tag = document.createElement('span'); tag.className = 'htag'; tag.textContent = 'En pantalla';
    top.append(tag, mkCopy(cur, 'la operación en pantalla'));
    li.append(top, mkLine(cur));
    L.appendChild(li);
  }
  S.hist.forEach((h, i) => {
    const li = document.createElement('li');
    const a = document.createElement('button'); a.type = 'button'; a.className = 'he'; a.dataset.h = 'e' + i;
    a.appendChild(staticRow(h.tree || rowFromText(h.e || '')));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hr'; b.dataset.h = 'r' + i;
    b.textContent = (resWord(h.r) ? '' : '= ') + (h.r || '');
    if (!h.v) b.disabled = true;
    const line = histLine(h);
    const top = document.createElement('div'); top.className = 'hrow';
    const tag = document.createElement('span'); tag.className = 'htag'; tag.textContent = '#' + (S.hist.length - i);
    top.append(tag, mkCopy(line, 'el cálculo ' + (S.hist.length - i)));
    li.append(top, a, b, mkLine(line));
    L.appendChild(li);
  });
}
function toggle(k) {
  if (k === 'ang') S.ang = S.ang === 'deg' ? 'rad' : 'deg';
  if (k === 'fmt') S.fmt = { auto: 'sci', sci: 'eng', eng: 'fix', fix: 'auto' }[S.fmt];
  if (k === 'cpx') S.cpx = { rect: 'j', j: 'polar', polar: 'rect' }[S.cpx] || 'rect';
  save(); renderInd(); drawEditor();
  if (!fresh) preview();
  if (S.mode === 'pro' && k !== 'fmt') renderPro();
}
// --- constantes ---
function openConst() {
  const B = $('#clist');
  B.innerHTML = CONSTS.map(k => `<li><button type="button" data-c="${k[0]}"><b>${esc(k[1])}</b><span>${esc(k[2])}</span><small>${esc(fnum(+k[3], 'auto'))} ${esc(k[4])}</small></button></li>`).join('');
  document.body.classList.add('copen');
}
// 2nd + x: escoger otra letra (y, z, t) para derivar, integrar o resolver
function openVars() {
  let p = $('#vpick');
  if (!p) {
    p = document.createElement('div'); p.id = 'vpick'; p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'Escoger variable');
    p.innerHTML = VARS.map(v => `<button type="button" data-vp="${v}" aria-label="Variable ${v}">${v}</button>`).join('');
    document.body.appendChild(p);
    p.addEventListener('click', e => {
      const b = e.target.closest('[data-vp]');
      if (!b) return;
      e.stopPropagation();
      closeVars();
      act('I:' + b.dataset.vp);
    });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#vpick')) closeVars(); }, true);
  }
  const key = document.querySelector('[data-k="f' + FK.findIndex(k => k.a2 === 'vars') + '"]');
  const r = key ? key.getBoundingClientRect() : { left: 20, top: 300, width: 60 };
  p.hidden = false;
  const w = p.offsetWidth || 200;
  p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  p.style.top = Math.max(8, r.top - (p.offsetHeight || 52) - 6) + 'px';
}
function closeVars() { const p = $('#vpick'); if (p) p.hidden = true; }
function pickConst(key) {
  document.body.classList.remove('copen');
  startFresh(false);
  edInsert([NC('#' + key)]);
  edited();
}
function natKeydown(e) {
  if (S.mode !== 'normal' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (['hopen', 'sopen', 'copen', 'mopen'].some(c => document.body.classList.contains(c))) return;
  const tg = e.target;
  if (tg.closest && tg.closest('input,select,textarea')) return;
  const k = e.key;
  const map = { '*': 'I:×', '/': 'T:frac', '-': 'I:−', '+': 'I:+', '^': 'T:pow', '(': 'I:(', ')': 'I:)', ',': 'I:,', '.': 'I:.', '!': 'I:!', '%': 'I:%', '=': 'I:=', x: 'I:x', y: 'I:y', z: 'I:z', t: 'I:t', i: 'I:i', j: 'I:i', p: 'I:π', e: 'I:ℯ' };
  let a = null;
  if (k === 'Enter') a = 'eq';
  else if (k === 'Backspace') a = 'del';
  else if (k === 'Escape') a = 'ac';
  else if (k === 'ArrowLeft') a = 'left';
  else if (k === 'ArrowRight') a = 'right';
  else if (k === 'ArrowUp') a = 'up';
  else if (k === 'ArrowDown') a = 'down';
  else if (/^[0-9]$/.test(k)) a = 'I:' + k;
  else if (map[k]) a = map[k];
  if (!a) return;
  e.preventDefault();
  act(a);
}
// --- colores del equipo ---
const THEMES = {
  grafito: { n: 'Grafito', body: '#262c37', fn: '#3f4654', num: '#e8ecf1', op: '#b9c4d2', eq: '#3a86e0', del: '#e0574c', lbl: '#ffb84d' },
  marino: { n: 'Azul marino', body: '#14284a', fn: '#24406d', num: '#eef3fa', op: '#a9c4e8', eq: '#ff8a1f', del: '#e0574c', lbl: '#7fd3ff' },
  blanco: { n: 'Blanco', body: '#e4e8ee', fn: '#4b5565', num: '#ffffff', op: '#cdd6e2', eq: '#2f80ed', del: '#e0574c', lbl: '#c46a00' },
  rosa: { n: 'Rosa', body: '#f4c6d6', fn: '#8e3b5c', num: '#fff7fa', op: '#f2a7c2', eq: '#d6336c', del: '#7a2340', lbl: '#8e2350' },
  menta: { n: 'Menta', body: '#1f4b45', fn: '#2e6b63', num: '#eefaf6', op: '#9fe0cf', eq: '#ffb020', del: '#e0574c', lbl: '#ffd479' },
  morado: { n: 'Morado', body: '#2c1f4a', fn: '#4a3578', num: '#f3efff', op: '#c4b2f2', eq: '#ff5fa2', del: '#e0574c', lbl: '#ffc8ff' },
  negro: { n: 'Negro', body: '#0d0f12', fn: '#25292f', num: '#2f343c', op: '#454c57', eq: '#ff7a1a', del: '#b3392f', lbl: '#ff9a4d' }
};
const PARTS = [['body', 'Cuerpo'], ['fn', 'Teclas de funciones'], ['num', 'Números'], ['op', 'Operaciones'], ['eq', 'Tecla ='], ['del', 'Borrar (⌫ y AC)'], ['lbl', 'Letras de 2nd']];
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function shade(h, f) { return '#' + hexRgb(h).map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)).map(v => v.toString(16).padStart(2, '0')).join(''); }
function lum(h) { const [r, g, b] = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
const ink = h => lum(h) > 0.4 ? '#121821' : '#f3f6fa';
function skinColors() {
  const sk = S.skin || {}, t = THEMES[sk.theme] || THEMES.grafito;
  const c = {};
  PARTS.forEach(([k]) => { c[k] = (sk.c && /^#[0-9a-f]{6}$/i.test(sk.c[k] || '')) ? sk.c[k] : t[k]; });
  return c;
}
function applySkin() {
  const c = skinColors(), st = document.documentElement.style;
  const set = (k, v) => st.setProperty(k, v);
  set('--dev1', shade(c.body, 0.06)); set('--dev2', shade(c.body, -0.4)); set('--dev-t', lum(c.body) > 0.4 ? '#3a4250' : '#aeb8c6');
  [['fn', 'kf'], ['num', 'kn'], ['op', 'ko'], ['eq', 'ke'], ['del', 'kc']].forEach(([k, v]) => {
    set('--' + v + '1', shade(c[k], 0.1)); set('--' + v + '2', shade(c[k], -0.12)); set('--' + v + 't', ink(c[k])); set('--' + v + 's', shade(c[k], -0.55));
  });
  set('--kl', c.lbl);
  set('--km1', shade(c.fn, 0.2)); set('--km2', shade(c.fn, -0.02));
}
function renderSkin() {
  const sk = S.skin, c = skinColors();
  $('#skin').innerHTML = `<div class="swatches">${Object.entries(THEMES).map(([id, t]) => `<button type="button" class="sw${sk.theme === id && !Object.keys(sk.c || {}).length ? ' on' : ''}" data-theme="${id}" aria-label="Tema ${t.n}"><i style="background:${t.body}"><b style="background:${t.fn}"></b><b style="background:${t.num}"></b><b style="background:${t.eq}"></b></i><span>${t.n}</span></button>`).join('')}</div>
  <div class="cpick">${PARTS.map(([k, n]) => `<label><input type="color" data-skin="${k}" value="${c[k]}"><span>${n}</span></label>`).join('')}</div>
  <button type="button" class="sreset" data-act2="skinreset">Volver al tema</button>`;
}
// --- menú de aplicaciones ---
const APPS = [
  ['normal', 'Calcular', '<rect x="9" y="6" width="22" height="28" rx="4" fill="#2f80ed"/><rect x="12.5" y="9.5" width="15" height="6" rx="1.5" fill="#e9f3ff"/><g fill="#fff"><circle cx="15" cy="21" r="1.8"/><circle cx="20" cy="21" r="1.8"/><circle cx="25" cy="21" r="1.8"/><circle cx="15" cy="27" r="1.8"/><circle cx="20" cy="27" r="1.8"/></g><circle cx="25" cy="27" r="1.8" fill="#ffb84d"/>'],
  ['ec', 'Ecuaciones', '<rect x="5" y="5" width="30" height="30" rx="7" fill="#7b61ff"/><text x="20" y="25.5" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="13" fill="#fff">x²=0</text>'],
  ['mat', 'Matrices', '<rect x="5" y="5" width="30" height="30" rx="7" fill="#00a389"/><path d="M12 11h-3v18h3M28 11h3v18h-3" stroke="#fff" stroke-width="2.2" fill="none"/><g fill="#fff"><circle cx="15.5" cy="16" r="1.7"/><circle cx="24.5" cy="16" r="1.7"/><circle cx="15.5" cy="24" r="1.7"/><circle cx="24.5" cy="24" r="1.7"/></g>'],
  ['met', 'Métodos', '<rect x="5" y="5" width="30" height="30" rx="7" fill="#e86a33"/><path d="M9 27c4-1 6-12 11-12s6 9 11 8" stroke="#fff" stroke-width="2.2" fill="none"/><path d="M21 9v22" stroke="#ffe0cc" stroke-width="1.4" stroke-dasharray="2 2"/><circle cx="20.5" cy="15.2" r="2.2" fill="#fff"/>'],
  ['cir', 'Circuitos', '<rect x="5" y="5" width="30" height="30" rx="7" fill="#d64545"/><path d="M8 20h5l2-5 3 10 3-10 3 10 2-5h6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linejoin="round"/>'],
  ['gr', 'Gráficas', '<rect x="5" y="5" width="30" height="30" rx="7" fill="#1f8fcb"/><path d="M10 9v21h21" stroke="#cfe9f8" stroke-width="1.6" fill="none"/><path d="M11 27c5-14 8-14 11-6s6 7 9-10" stroke="#fff" stroke-width="2.2" fill="none"/>'],
  ['fis', 'Física', '<rect x="5" y="5" width="30" height="30" rx="7" fill="#26324a"/><g stroke="#7fd3ff" stroke-width="1.5" fill="none"><ellipse cx="20" cy="20" rx="11" ry="4.5"/><ellipse cx="20" cy="20" rx="11" ry="4.5" transform="rotate(60 20 20)"/><ellipse cx="20" cy="20" rx="11" ry="4.5" transform="rotate(-60 20 20)"/></g><circle cx="20" cy="20" r="2.4" fill="#ffb84d"/>']
];
function openMenu() {
  const cur = S.mode === 'normal' ? 'normal' : S.tab;
  $('#mgrid').innerHTML = APPS.map(([id, n, svg], i) => `<button type="button" class="mapp${id === cur ? ' cur' : ''}" data-app="${id}"><svg viewBox="0 0 40 40" width="46" height="46" aria-hidden="true">${svg}</svg><span><b>${i + 1}</b> ${n}</span></button>`).join('');
  renderSkin();
  document.body.classList.add('mopen');
  const c = $('#mgrid .cur') || $('#mgrid .mapp'); if (c) c.focus();
}
function pickApp(id) {
  document.body.classList.remove('mopen');
  if (id === 'normal') setMode('normal'); else setMode('pro', id);
  try { window.scrollTo(0, 0); } catch (e) { /* sin desplazamiento */ }
}
function bootNormal() {
  if (!S.skin || typeof S.skin !== 'object') S.skin = { theme: 'grafito', c: {} };
  if (!S.skin.c) S.skin.c = {};
  applySkin();
  $('#skin').addEventListener('click', e => {
    const t = e.target.closest('[data-theme]');
    if (t) { S.skin = { theme: t.dataset.theme, c: {} }; }
    else if (e.target.closest('[data-act2=skinreset]')) S.skin.c = {};
    else return;
    save(); applySkin(); renderSkin();
  });
  $('#skin').addEventListener('input', e => {
    const k = e.target.dataset && e.target.dataset.skin;
    if (!k) return;
    S.skin.c[k] = e.target.value; save(); applySkin();
    document.querySelectorAll('#skin .sw').forEach(b => b.classList.remove('on'));
  });
  document.querySelectorAll('.tMenu').forEach(b => b.addEventListener('click', openMenu));
  $('#mclose').addEventListener('click', () => document.body.classList.remove('mopen'));
  $('#menu').addEventListener('click', e => { if (e.target.id === 'menu') document.body.classList.remove('mopen'); const b = e.target.closest('[data-app]'); if (b) pickApp(b.dataset.app); });
  document.addEventListener('keydown', e => {
    if (!document.body.classList.contains('mopen')) return;
    if (e.key === 'Escape') { document.body.classList.remove('mopen'); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (/^[1-7]$/.test(e.key) && !(e.target && /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))) { pickApp(APPS[+e.key - 1][0]); e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  if (!Array.isArray(S.tree)) S.tree = S.expr ? rowFromText(S.expr) : [];
  bindRow(S.tree, S.ansk || S.ans, !!S.ansd);
  edSet(S.tree);
  renderKeys(); renderHist();
  // pantalla en lista: tocar una cuenta la marca para copiarla
  const SH = $('#scrh');
  SH.addEventListener('click', e => {
    const cp = e.target.closest('.shcp');
    if (cp) { const d = cp.closest('.shl'); copyPlain(d.__line, 'Copié: ' + d.__line); return; }
    const d = e.target.closest('.shl');
    if (!d) return;
    const on = !d.classList.contains('sel');
    SH.querySelectorAll('.shl.sel').forEach(x => { x.classList.remove('sel'); x.querySelector('.shcp')?.remove(); });
    if (on) { d.classList.add('sel'); const b = document.createElement('button'); b.type = 'button'; b.className = 'shcp'; b.textContent = 'Copiar'; b.setAttribute('aria-label', 'Copiar ' + d.__line); d.appendChild(b); }
  });
  // al copiar con la selección del sistema, pega texto limpio, una cuenta por línea
  document.addEventListener('copy', e => {
    const sel = window.getSelection && window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return;
    const els = [...SH.querySelectorAll('.shl')].filter(el => sel.containsNode(el, true));
    if (!els.length || !e.clipboardData) return;
    e.clipboardData.setData('text/plain', els.map(el => el.__line).join('\n'));
    e.preventDefault();
  });
  $('#scopy').addEventListener('click', () => { const ls = allLines(); if (!ls.length) return copyPlain('', '', '#smsg'); copyPlain(ls.join('\n'), 'Copié ' + ls.length + (ls.length === 1 ? ' línea.' : ' líneas.'), '#smsg'); });
  drawEditor(); preview();
  const keys = $('#keys');
  keys.addEventListener('mousedown', e => { if (e.target.closest('.k')) e.preventDefault(); });
  keys.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) keyPress(b.dataset.k); });
  $('#ein').addEventListener('click', tapEditor);
  document.addEventListener('keydown', natKeydown);
  $('#psteps').addEventListener('click', openSteps);
  $('#sclose').addEventListener('click', () => document.body.classList.remove('sopen'));
  $('#steps').addEventListener('click', e => { if (e.target.id === 'steps') document.body.classList.remove('sopen'); });
  $('#cclose').addEventListener('click', () => document.body.classList.remove('copen'));
  $('#consts').addEventListener('click', e => { if (e.target.id === 'consts') document.body.classList.remove('copen'); const b = e.target.closest('[data-c]'); if (b) pickConst(b.dataset.c); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('sopen', 'copen'); });
  $('#hlist').addEventListener('click', e => {
    const cp = e.target.closest('[data-cp]');
    if (cp) { copyPlain(cp.dataset.cp, 'Copié: ' + cp.dataset.cp); return; }
    const b = e.target.closest('[data-h]');
    if (!b) return;
    const h = S.hist[+b.dataset.h.slice(1)];
    if (!h) return;
    if (b.dataset.h[0] === 'e') { fresh = false; setTree(JSON.parse(JSON.stringify(h.tree || rowFromText(h.e || '')))); }
    else if (h.v) { startFresh(false); edInsert(/^[\d.]+$/.test(h.v) ? rowFromText(h.v) : [NC('('), ...rowFromText(h.v), NC(')')]); }
    document.body.classList.remove('hopen');
    edited();
  });
}
