// ===== Escritura natural: árbol de la expresión, cursor, dibujo y lectura =====
const NC = v => ({ t: 'c', v });
const SLOTS = { frac: ['n', 'd'], pow: ['e'], sqrt: ['a'], root: ['n', 'a'], abs: ['a'], int: ['lo', 'hi', 'f', 'w'], sum: ['w', 'lo', 'hi', 'f'], prod: ['w', 'lo', 'hi', 'f'], der: ['w', 'f'], dera: ['w', 'f', 'at'], lim: ['w', 'to', 'f'] };
// w: la variable de la operación (dx, dy, y=…, t→…); las cuentas guardadas antes no la traen y valen x
const XW = () => [NC('x')];
const sk = (n, k) => n[k] || (k === 'w' ? XW() : []);
const hasW = n => n.t !== 'c' && SLOTS[n.t].includes('w');
function varOf(n) {
  const w = sk(n, 'w');
  if (w.length === 1 && w[0].t === 'c' && VARS.includes(w[0].v)) return w[0].v;
  throw Error('Escribe una sola variable (x, y, z o t) en ' + (n.t === 'int' ? 'd▫ de la integral' : n.t === 'der' || n.t === 'dera' ? 'd/d▫' : n.t === 'lim' ? '▫→ del límite' : '▫= de la ' + (n.t === 'sum' ? 'sumatoria' : 'productoria')));
}
const vOr = n => { try { return varOf(n); } catch (e) { return 'x'; } };
// completa la variable en cuentas de versiones anteriores
function normRow(row) {
  (row || []).forEach(n => {
    if (n.t === 'c') return;
    if (hasW(n) && !n.w) { n.w = XW(); n.va = 1; }
    SLOTS[n.t].forEach(k => { if (k !== 'w') normRow(n[k]); });
  });
  return row;
}
const BINDS = { int: 'f', sum: 'f', prod: 'f', dera: 'f', lim: 'f' };
const rowAt = (root, path) => path.reduce((r, [i, s]) => r[i][s], root);
const isEmptyNode = n => n.t === 'root' ? !n.a.length : SLOTS[n.t].every(s => s === 'w' || !sk(n, s).length);
const TOKMAP = { 'Re(': 're(', 'Im(': 'im(', '∞': 'Infinity' };

// --- serialización a texto para math.js (luego pasa por prep) ---
function serRow(row) {
  const P = [];
  for (const n of row) {
    let s;
    if (n.t === 'c') {
      s = n.v[0] === '#' && n.v.length > 1 ? tokenStr(n.v) : VARS.includes(n.v) || n.v === 'i' ? '(' + n.v + ')' : n.v === 'mod' ? ' mod ' : n.v === 'Ans' ? (n.a ? '(' + n.a + ')' : '(ans)') : TOKMAP[n.v] ?? n.v;
      if (/^[0-9.]$/.test(s) && P.length && /^[0-9.]+$/.test(P[P.length - 1])) { P[P.length - 1] += s; continue; }
    } else {
      SLOTS[n.t].forEach(k => { if (k !== 'w' && !sk(n, k).length) throw Error('Completa los espacios vacíos'); });
      if (n.t === 'frac') s = `((${serRow(n.n)})/(${serRow(n.d)}))`;
      else if (n.t === 'pow') s = `^(${serRow(n.e)})`;
      else if (n.t === 'sqrt') s = `sqrt(${serRow(n.a)})`;
      else if (n.t === 'root') s = `root(${serRow(n.a)},${serRow(n.n)})`;
      else if (n.t === 'abs') s = `abs(${serRow(n.a)})`;
      else {
        const F = JSON.stringify(prep(serRow(n.f))), w = varOf(n), V = JSON.stringify(w);
        if (n.t === 'int') s = `nint(${F},${serRow(n.lo)},${serRow(n.hi)},${V})`;
        else if (n.t === 'sum') s = `nsum(${F},${serRow(n.lo)},${serRow(n.hi)},${V})`;
        else if (n.t === 'prod') s = `nprod(${F},${serRow(n.lo)},${serRow(n.hi)},${V})`;
        else if (n.t === 'der') s = `nder(${F},(${w}),${V})`;
        else if (n.t === 'dera') s = `nder(${F},${serRow(n.at)},${V})`;
        else s = `nlim(${F},${serRow(n.to)},${V})`;
      }
    }
    P.push(s);
  }
  // r∠θ: toma el término de la izquierda y el de la derecha
  const depth = s => [...s].reduce((d, c) => d + (c === '(' ? 1 : c === ')' ? -1 : 0), 0);
  for (let k = P.indexOf('∠'); k !== -1; k = P.indexOf('∠')) {
    let a = k - 1;
    if (a < 0) throw Error('Falta la magnitud antes de ∠');
    if (depth(P[a]) < 0) { let d = 0; for (; a >= 0; a--) { d += depth(P[a]); if (d >= 0) break; } }
    let b = k + 1;
    if (P[b] === '−' || P[b] === '-') b++;
    if (b >= P.length) throw Error('Falta el ángulo después de ∠');
    if (depth(P[b]) > 0) { let d = 0; for (; b < P.length; b++) { d += depth(P[b]); if (d <= 0) break; } }
    const L = P.slice(Math.max(a, 0), k).join(''), R = P.slice(k + 1, b + 1).join('');
    P.splice(Math.max(a, 0), b - Math.max(a, 0) + 1, `pol(${L},${R})`);
  }
  return P.join('').replace(/\bRe\(/g, 're(').replace(/\bIm\(/g, 'im(');
}
const hasChar = (row, v) => row.some(n => n.t === 'c' ? n.v === v : SLOTS[n.t].some(k => k !== 'w' && hasChar(sk(n, k), v)));
// letras sin valor: la variable de ∫, Σ, Π, lím y d/d▫|ₐ queda ligada dentro de su operación;
// la derivada d/d▫ (sin punto) da una función, así que sus letras siguen libres
function freeVars(row, out = new Set()) {
  (row || []).forEach(n => {
    if (n.t === 'c') { if (VARS.includes(n.v)) out.add(n.v); return; }
    SLOTS[n.t].forEach(k => {
      if (k === 'w') return;
      if (BINDS[n.t] === k) { const s = freeVars(sk(n, k)); s.delete(vOr(n)); s.forEach(v => out.add(v)); }
      else freeVars(sk(n, k), out);
    });
  });
  return out;
}
const hasFreeX = row => freeVars(row).size > 0;
const hasCalc = row => row.some(n => n.t !== 'c' && (n.t in BINDS || n.t === 'der' || SLOTS[n.t].some(k => k !== 'w' && hasCalc(sk(n, k)))));
const hasDer = row => row.some(n => n.t !== 'c' && (n.t === 'der' || SLOTS[n.t].some(k => k !== 'w' && hasDer(sk(n, k)))));
const hasBinder = row => row.some(n => n.t !== 'c' && (n.t in BINDS || SLOTS[n.t].some(k => k !== 'w' && hasBinder(sk(n, k)))));
// elige sola la variable mientras la persona no la haya cambiado: la única letra que hay, o x
function autoVars(row) {
  (row || []).forEach(n => {
    if (n.t === 'c') return;
    SLOTS[n.t].forEach(k => { if (k !== 'w') autoVars(n[k]); });
    if (hasW(n) && (n.va || !n.w || !n.w.length)) {
      const fv = [...freeVars(sk(n, 'f'))], cur = n.w && n.w.length ? vOr(n) : 'x';
      const pick = fv.length === 1 ? fv[0] : fv.includes(cur) ? cur : fv.includes('x') ? 'x' : fv[0] || cur;
      if (!n.w || !n.w.length || pick !== cur) n.w = [NC(pick)];
      n.va = 1;
    }
  });
  return row;
}
// derivada parcial cuando la función tiene más de una letra
const isPartial = n => freeVars(sk(n, 'f')).size > 1;
const rowFromText = s => [...String(s || '')].map(NC);

// --- dibujo ---
const OPS = new Set(['+', '−', '×', '÷', '=', '∠', ',']);
function dispChar(v) {
  if (v === 'i') return S.cpx === 'j' ? 'j' : 'i';
  if (v[0] === '#' && v.length > 1) return tokenLabel(v);
  if (v === '-') return '−';
  if (v === '*') return '×';
  return v;
}
// opt: {cur:{path,i}} para el editor; sin opt dibuja estático
function drawRow(row, path, opt, nested) {
  const el = document.createElement('span');
  el.className = 'mr';
  const curHere = opt && opt.cur && sameP(opt.cur.path, path);
  const addCur = () => { const c = document.createElement('span'); c.className = 'cu'; c.setAttribute('aria-hidden', 'true'); el.appendChild(c); };
  if (!row.length && nested) {
    const ph = document.createElement('span');
    ph.className = 'ph';
    if (opt) ph.__p = { path, i: 0, ph: true };
    if (curHere) addCur();
    el.appendChild(ph);
    return el;
  }
  row.forEach((n, i) => {
    if (curHere && opt.cur.i === i) addCur();
    let e;
    if (n.t === 'c' && n.v === 'Ans' && n.a && typeof ansRow === 'function') {
      // Ans muestra el número que valía al usarlo
      e = document.createElement('span'); e.className = 'ch ansv';
      e.appendChild(drawRow(ansRow(n), null, null, true));
    } else if (n.t === 'c') {
      e = document.createElement('span');
      let v = dispChar(n.v);
      if (v === '.' && !opt && !(i > 0 && row[i - 1].t === 'c' && /^[0-9]$/.test(row[i - 1].v))) v = '0.';
      e.className = 'ch' + (OPS.has(v) ? ' op' : '') + (VARS.includes(n.v) ? ' vx' : '') + (n.v === 'i' ? ' vi' : '') + (n.v[0] === '#' && n.v.length > 1 ? ' cst' : '');
      e.textContent = v;
    } else if (n.t === 'frac') {
      e = document.createElement('span'); e.className = 'mf';
      const a = drawRow(n.n, path && [...path, [i, 'n']], opt, true); a.classList.add('mn');
      const b = drawRow(n.d, path && [...path, [i, 'd']], opt, true); b.classList.add('md');
      e.append(a, b);
    } else if (n.t === 'pow') {
      e = drawRow(n.e, path && [...path, [i, 'e']], opt, true); e.classList.add('mp');
    } else if (n.t === 'sqrt' || n.t === 'root') {
      e = document.createElement('span'); e.className = 'mq';
      if (n.t === 'root') { const ix = drawRow(n.n, path && [...path, [i, 'n']], opt, true); ix.classList.add('mi'); e.appendChild(ix); }
      const rs = document.createElement('span'); rs.className = 'rs'; rs.textContent = '√';
      const ra = drawRow(n.a, path && [...path, [i, 'a']], opt, true); ra.classList.add('ra');
      e.append(rs, ra);
    } else if (n.t === 'abs') {
      e = drawRow(n.a, path && [...path, [i, 'a']], opt, true); e.classList.add('ma');
    } else {
      const sl = k => drawRow(sk(n, k), path && [...path, [i, k]], opt, true);
      const tx = (c, t) => { const q = document.createElement('span'); q.className = c; q.textContent = t; return q; };
      e = document.createElement('span'); e.className = 'mc';
      if (n.t === 'int' || n.t === 'sum' || n.t === 'prod') {
        const col = document.createElement('span'); col.className = 'bl';
        const hi = sl('hi'); hi.classList.add('bh');
        const lo = sl('lo'); lo.classList.add('bo');
        if (n.t !== 'int') { const w = document.createElement('span'); w.className = 'mr bo'; w.append(sl('w'), tx('ch', '=')); lo.classList.remove('bo'); w.appendChild(lo); col.append(hi, tx('bg', n.t === 'sum' ? 'Σ' : 'Π'), w); }
        else col.append(hi, tx('bg bi', '∫'), lo);
        const f = sl('f'); f.classList.add('bf');
        e.append(col, f);
        if (n.t === 'int') { const dw = document.createElement('span'); dw.className = 'mr dx'; dw.append(tx('ch', 'd'), sl('w')); e.append(dw); }
      } else if (n.t === 'der' || n.t === 'dera') {
        const d = document.createElement('span'); d.className = 'mf dd';
        const dl = isPartial(n) ? '∂' : 'd';
        const a = document.createElement('span'); a.className = 'mr mn'; a.textContent = dl;
        const b = document.createElement('span'); b.className = 'mr md'; b.append(tx('ch', dl), sl('w'));
        d.append(a, b);
        const f = sl('f'); f.classList.add('bp');
        e.append(d, f);
        if (n.t === 'dera') { const at = document.createElement('span'); at.className = 'mr ev'; const v = sl('at'); at.append(tx('ch', vOr(n)), tx('ch', '='), v); e.append(tx('ch vb', '|'), at); }
      } else {
        const col = document.createElement('span'); col.className = 'bl lm';
        const w = document.createElement('span'); w.className = 'mr bo'; w.append(sl('w'), tx('ch', '→'), sl('to'));
        col.append(tx('lt', 'lím'), w);
        const f = sl('f'); f.classList.add('bf');
        e.append(col, f);
      }
    }
    if (opt && n.t === 'c') e.__p = { path, i };
    el.appendChild(e);
  });
  if (curHere && opt.cur.i === row.length) addCur();
  return el;
}
const sameP = (a, b) => a && b && a.length === b.length && a.every((s, k) => s[0] === b[k][0] && s[1] === b[k][1]);
function staticRow(row, cls) { const e = drawRow(row, null, null, false); e.classList.add('nat'); if (cls) e.classList.add(cls); return e; }

// --- editor ---
const ED = { root: [], cur: { path: [], i: 0 } };
const edRow = () => rowAt(ED.root, ED.cur.path);
function edSet(root) { ED.root = normRow(root); ED.cur = { path: [], i: root.length }; }
// la persona escribe en el espacio de la variable: deja de elegirse sola
function inW() {
  const p = ED.cur.path;
  if (!p.length || p[p.length - 1][1] !== 'w') return null;
  return parentOf(p).node;
}
function edInsert(nodes, enter) {
  const wn = inW();
  if (wn) {
    delete wn.va;
    // una letra reemplaza la variable que había
    if (nodes.length === 1 && nodes[0].t === 'c' && VARS.includes(nodes[0].v)) { wn.w = [nodes[0]]; ED.cur.i = 1; return; }
  }
  const row = edRow(), i = ED.cur.i;
  row.splice(i, 0, ...nodes);
  if (enter) ED.cur = { path: [...ED.cur.path, [i + enter.k, enter.s]], i: enter.end ? nodes[enter.k][enter.s].length : 0 };
  else ED.cur.i = i + nodes.length;
}
function edTemplate(t) {
  const row = edRow();
  if (t === 'frac') {
    let j = ED.cur.i;
    const opens = v => v === '(' || (v.length > 1 && v.endsWith('('));
    if (j > 0 && row[j - 1].t === 'c' && row[j - 1].v === ')') {
      // toma el grupo entre paréntesis, con su función (sin(, ln( …)
      let d = 0;
      for (j--; j >= 0; j--) {
        const n = row[j];
        if (n.t === 'c' && n.v === ')') d++;
        else if (n.t === 'c' && opens(n.v)) { d--; if (d === 0) break; }
      }
      if (j < 0) j = ED.cur.i;
    } else {
      const atom = n => n.t === 'c' ? /^[0-9.]$/.test(n.v) || [...VARS, 'π', 'ℯ', 'i', 'Ans', '#M'].includes(n.v) || (n.v[0] === '#' && n.v.length > 1) : ['pow', 'sqrt', 'root', 'abs', 'frac'].includes(n.t);
      while (j > 0 && atom(row[j - 1])) j--;
    }
    const taken = row.splice(j, ED.cur.i - j);
    ED.cur.i = j;
    edInsert([{ t: 'frac', n: taken, d: [] }], { k: 0, s: taken.length ? 'd' : 'n' });
  } else if (t === 'pow') edInsert([{ t: 'pow', e: [] }], { k: 0, s: 'e' });
  else if (t === 'pow2') edInsert([{ t: 'pow', e: [NC('2')] }]);
  else if (t === 'pow3') edInsert([{ t: 'pow', e: [NC('3')] }]);
  else if (t === 'powm1') edInsert([{ t: 'pow', e: [NC('−'), NC('1')] }]);
  else if (t === 'sqrt') edInsert([{ t: 'sqrt', a: [] }], { k: 0, s: 'a' });
  else if (t === 'cbrt') edInsert([{ t: 'root', n: [NC('3')], a: [] }], { k: 0, s: 'a' });
  else if (t === 'root') edInsert([{ t: 'root', n: [], a: [] }], { k: 0, s: 'n' });
  else if (t === 'abs') edInsert([{ t: 'abs', a: [] }], { k: 0, s: 'a' });
  else if (t === 'exp') edInsert([NC('ℯ'), { t: 'pow', e: [] }], { k: 1, s: 'e' });
  else if (t === 'ten') edInsert([NC('1'), NC('0'), { t: 'pow', e: [] }], { k: 2, s: 'e' });
  else if (t === 'e10') edInsert([NC('×'), NC('1'), NC('0'), { t: 'pow', e: [] }], { k: 3, s: 'e' });
  else if (t === 'int' || t === 'sum' || t === 'prod') edInsert([{ t, w: XW(), va: 1, lo: [], hi: [], f: [] }], { k: 0, s: 'lo' });
  else if (t === 'der') edInsert([{ t: 'der', w: XW(), va: 1, f: [] }], { k: 0, s: 'f' });
  else if (t === 'dera') edInsert([{ t: 'dera', w: XW(), va: 1, f: [], at: [] }], { k: 0, s: 'f' });
  else if (t === 'lim') edInsert([{ t: 'lim', w: XW(), va: 1, to: [], f: [] }], { k: 0, s: 'to' });
}
function parentOf(path) {
  const pp = path.slice(0, -1), [ni, s] = path[path.length - 1];
  return { pp, ni, s, node: rowAt(ED.root, pp)[ni] };
}
function edLeft() {
  const { path, i } = ED.cur, row = edRow();
  if (i > 0) {
    const n = row[i - 1];
    if (n.t !== 'c') { const sl = SLOTS[n.t], s = sl[sl.length - 1]; ED.cur = { path: [...path, [i - 1, s]], i: n[s].length }; }
    else ED.cur.i--;
    return;
  }
  if (!path.length) return;
  const { pp, ni, s, node } = parentOf(path), sl = SLOTS[node.t], k = sl.indexOf(s);
  ED.cur = k > 0 ? { path: [...pp, [ni, sl[k - 1]]], i: node[sl[k - 1]].length } : { path: pp, i: ni };
}
function edRight() {
  const { path, i } = ED.cur, row = edRow();
  if (i < row.length) {
    const n = row[i];
    if (n.t !== 'c') ED.cur = { path: [...path, [i, SLOTS[n.t][0]]], i: 0 };
    else ED.cur.i++;
    return;
  }
  if (!path.length) return;
  const { pp, ni, s, node } = parentOf(path), sl = SLOTS[node.t], k = sl.indexOf(s);
  ED.cur = k < sl.length - 1 ? { path: [...pp, [ni, sl[k + 1]]], i: 0 } : { path: pp, i: ni + 1 };
}
function edUpDown() {
  const path = ED.cur.path;
  for (let d = path.length - 1; d >= 0; d--) {
    const pp = path.slice(0, d), [ni, s] = path[d], node = rowAt(ED.root, pp)[ni];
    if (node.t === 'frac') { const o = s === 'n' ? 'd' : 'n'; ED.cur = { path: [...pp, [ni, o]], i: node[o].length }; return; }
    if (node.lo) { const o = s === 'hi' ? 'lo' : 'hi'; ED.cur = { path: [...pp, [ni, o]], i: node[o].length }; return; }
  }
}
function edDelete() {
  const { path, i } = ED.cur, row = edRow();
  const wn = inW();
  if (wn) {
    // borrar la variable devuelve la elección automática
    if (i > 0) { wn.w.splice(i - 1, 1); ED.cur.i--; if (!wn.w.length) wn.va = 1; return; }
    edLeft(); return;
  }
  if (i > 0) {
    const n = row[i - 1];
    if (n.t === 'c' || isEmptyNode(n)) { row.splice(i - 1, 1); ED.cur.i--; }
    else { const sl = SLOTS[n.t], s = sl[sl.length - 1]; ED.cur = { path: [...path, [i - 1, s]], i: n[s].length }; }
    return;
  }
  if (!path.length) return;
  const { pp, ni, node } = parentOf(path);
  if (isEmptyNode(node)) { rowAt(ED.root, pp).splice(ni, 1); ED.cur = { path: pp, i: ni }; return; }
  // saca el contenido del molde y lo deja en línea
  const parts = [];
  if (node.t === 'frac') parts.push(...node.n, ...(node.d.length ? [NC('÷'), ...node.d] : []));
  else if (node.t === 'pow') parts.push(...node.e);
  else if (node.f) parts.push(...node.f);
  else parts.push(...node.a);
  rowAt(ED.root, pp).splice(ni, 1, ...parts);
  ED.cur = { path: pp, i: ni };
}

// --- resultados exactos ---
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
function rat(x, maxD = 10000) {
  if (!isFinite(x)) return null;
  const s = x < 0 ? -1 : 1, a = Math.abs(x);
  let h0 = 0, h1 = 1, k0 = 1, k1 = 0, b = a;
  for (let it = 0; it < 40; it++) {
    const q = Math.floor(b), h2 = q * h1 + h0, k2 = q * k1 + k0;
    if (k2 > maxD || h2 > 1e13) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(a - h1 / k1) <= 1e-12 * Math.max(1, a)) return [s * h1, k1];
    const f = b - q;
    if (f < 1e-14) break;
    b = 1 / f;
  }
  return null;
}
function sqFree(n) {
  let k = 1, m = n;
  for (let f = 2; f * f <= m; ) { if (m % (f * f) === 0) { m /= f * f; k *= f; } else f++; }
  return [k, m];
}
const fracRow = (num, den) => den === 1 || (den.length === 1 && den[0].v === '1') ? num : [{ t: 'frac', n: num, d: Array.isArray(den) ? den : [NC(String(den))] }];
function exactPos(a) {
  if (a === 0) return [NC('0')];
  if (a < 1e-7 || a > 1e12) return null;
  const r = rat(a);
  if (r) return r[1] === 1 ? [NC(String(r[0]))] : fracRow([NC(String(r[0]))], r[1]);
  if (a * a < 1e7) {
    const s = rat(a * a, 1000);
    if (s && s[0] * s[1] < 1e12) {
      const [k, m] = sqFree(s[0] * s[1]);
      if (m > 1) { const g = gcd(k, s[1]), kk = k / g, qq = s[1] / g; return fracRow([...(kk > 1 ? [NC(String(kk))] : []), { t: 'sqrt', a: [NC(String(m))] }], qq); }
    }
  }
  const p = rat(a / Math.PI, 100);
  if (p && p[0] <= 1000) return fracRow([...(p[0] > 1 ? [NC(String(p[0]))] : []), NC('π')], p[1]);
  return null;
}
function realRow(x, exact) {
  if (exact && isFinite(x)) { const e = exactPos(Math.abs(x)); if (e) return x < 0 ? [NC('−'), ...e] : e; }
  return [NC(fnum(x))];
}
function cpxRow(z, exact) {
  let [re, im] = z;
  const m = Math.hypot(re, im);
  if (Math.abs(re) < 1e-12 * m) re = 0;
  if (Math.abs(im) < 1e-12 * m) im = 0;
  if (im === 0) return realRow(re, exact);
  if (S.cpx === 'polar') {
    let a = Math.atan2(im, re); if (DEG()) a *= 180 / Math.PI;
    return [...realRow(m, exact), NC('∠'), ...(DEG() ? [NC(fnum(a) + '°')] : realRow(a, exact))];
  }
  const ai = Math.abs(im), co = Math.abs(ai - 1) < 1e-15 ? [] : realRow(ai, exact);
  const imR = S.cpx === 'j' ? [NC('i'), ...co] : [...co, NC('i')];
  if (re === 0) return im < 0 ? [NC('−'), ...imR] : imR;
  return [...realRow(re, exact), NC(im < 0 ? '−' : '+'), ...imR];
}
function valueRow(v, exact) {
  if (typeof v === 'number') return realRow(v, exact);
  if (v && v.isComplex) return cpxRow([v.re, v.im], exact);
  if (v && (v.isFraction || v.isBigNumber)) return realRow(M.number(v), exact);
  return [NC(fval(v))];
}
// polinomio (coeficientes ascendentes, complejos) como fila natural
function polyRow(co, exact, v = SV) {
  const out = [];
  for (let k = co.length - 1; k >= 0; k--) {
    let c = co[k];
    if (C.abs(c) === 0) continue;
    const pw = k === 0 ? [] : k === 1 ? [NC(v)] : [NC(v), { t: 'pow', e: [NC(String(k))] }];
    if (isReal(c)) {
      const neg = c[0] < 0, a = Math.abs(c[0]);
      if (out.length) out.push(NC(neg ? '−' : '+')); else if (neg) out.push(NC('−'));
      if (Math.abs(a - 1) > 1e-14 || !k) out.push(...realRow(a, exact));
    } else {
      if (out.length) out.push(NC('+'));
      out.push(NC('('), ...cpxRow(c, exact), NC(')'));
    }
    out.push(...pw);
  }
  return out.length ? out : [NC('0')];
}
const eqRow = (lhs, rhs) => [...lhs, NC('='), ...rhs];
