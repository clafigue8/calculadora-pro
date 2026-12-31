// =====================================================
// FÍSICA: fórmulas que despejan el dato que falta
// =====================================================
const K = k => +CONSTMAP[k][3];
const c0 = K('c');
// v: [clave, etiqueta, unidad, ejemplo]; L y R: lados de la ecuación con los valores en SI
const PHYS = [
  { g: 'Relatividad', id: 'gamma', n: 'Factor de Lorentz', eq: 'γ = 1 / √(1 − v²/c²)', v: [['g', 'γ', '', ''], ['v', 'v', 'm/s', '0.8c']], L: a => a.g, R: a => 1 / Math.sqrt(1 - a.v ** 2 / c0 ** 2) },
  { g: 'Relatividad', id: 'tdil', n: 'Dilatación del tiempo', eq: 'Δt = Δt₀ / √(1 − v²/c²)', v: [['t', 'Δt', 's', ''], ['t0', 'Δt₀ (tiempo propio)', 's', '1'], ['v', 'v', 'm/s', '0.6c']], L: a => a.t, R: a => a.t0 / Math.sqrt(1 - a.v ** 2 / c0 ** 2) },
  { g: 'Relatividad', id: 'lcon', n: 'Contracción de la longitud', eq: 'L = L₀ · √(1 − v²/c²)', v: [['L', 'L', 'm', ''], ['L0', 'L₀ (longitud propia)', 'm', '100'], ['v', 'v', 'm/s', '0.9c']], L: a => a.L, R: a => a.L0 * Math.sqrt(1 - a.v ** 2 / c0 ** 2) },
  { g: 'Relatividad', id: 'emc2', n: 'Energía en reposo', eq: 'E = m · c²', v: [['E', 'E', 'J', ''], ['m', 'm', 'kg', 'me']], L: a => a.E, R: a => a.m * c0 ** 2 },
  { g: 'Relatividad', id: 'erel', n: 'Energía relativista total', eq: 'E² = (p·c)² + (m·c²)²', v: [['E', 'E', 'J', ''], ['p', 'p', 'kg·m/s', '1e-22'], ['m', 'm', 'kg', 'me']], L: a => a.E ** 2, R: a => (a.p * c0) ** 2 + (a.m * c0 ** 2) ** 2 },
  { g: 'Relatividad', id: 'prel', n: 'Momento relativista', eq: 'p = γ·m·v = m·v / √(1 − v²/c²)', v: [['p', 'p', 'kg·m/s', ''], ['m', 'm', 'kg', 'mp'], ['v', 'v', 'm/s', '0.5c']], L: a => a.p, R: a => a.m * a.v / Math.sqrt(1 - a.v ** 2 / c0 ** 2) },
  { g: 'Relatividad', id: 'vadd', n: 'Suma relativista de velocidades', eq: 'u = (v + w) / (1 + v·w/c²)', v: [['u', 'u', 'm/s', ''], ['v', 'v', 'm/s', '0.6c'], ['w', 'w', 'm/s', '0.7c']], L: a => a.u, R: a => (a.v + a.w) / (1 + a.v * a.w / c0 ** 2) },
  { g: 'Cuántica', id: 'planck', n: 'Energía de un fotón (frecuencia)', eq: 'E = h · f', v: [['E', 'E', 'J', ''], ['f', 'f', 'Hz', '5e14']], L: a => a.E, R: a => K('h') * a.f },
  { g: 'Cuántica', id: 'foton', n: 'Energía de un fotón (longitud de onda)', eq: 'E = h · c / λ', v: [['E', 'E', 'J', ''], ['l', 'λ', 'm', '500n']], L: a => a.E, R: a => K('h') * c0 / a.l },
  { g: 'Cuántica', id: 'debroglie', n: 'Longitud de onda de De Broglie', eq: 'λ = h / (m · v)', v: [['l', 'λ', 'm', ''], ['m', 'm', 'kg', 'me'], ['v', 'v', 'm/s', '1e6']], L: a => a.l, R: a => K('h') / (a.m * a.v) },
  { g: 'Cuántica', id: 'photo', n: 'Efecto fotoeléctrico', eq: 'K_máx = h·f − φ   (K y φ en eV)', v: [['K', 'K_máx', 'eV', ''], ['f', 'f', 'Hz', '1.5e15'], ['phi', 'φ (función trabajo)', 'eV', '2.28']], L: a => a.K, R: a => K('h') * a.f / K('qe') - a.phi },
  { g: 'Cuántica', id: 'heis', n: 'Incertidumbre de Heisenberg (mínima)', eq: 'Δx · Δp = ℏ / 2', v: [['dx', 'Δx', 'm', '1e-10'], ['dp', 'Δp', 'kg·m/s', '']], L: a => a.dx * a.dp, R: () => K('hb') / 2 },
  { g: 'Cuántica', id: 'bohr', n: 'Niveles de energía de Bohr', eq: 'Eₙ = −13.6057 eV · Z² / n²', v: [['E', 'Eₙ', 'eV', ''], ['Z', 'Z', '', '1'], ['n', 'n', '', '2']], L: a => a.E, R: a => -13.605693123 * a.Z ** 2 / a.n ** 2 },
  { g: 'Cuántica', id: 'rydberg', n: 'Fórmula de Rydberg', eq: '1/λ = R∞ · Z² · (1/n₁² − 1/n₂²)', v: [['l', 'λ', 'm', ''], ['Z', 'Z', '', '1'], ['n1', 'n₁', '', '2'], ['n2', 'n₂', '', '3']], L: a => 1 / a.l, R: a => K('Ry') * a.Z ** 2 * (1 / a.n1 ** 2 - 1 / a.n2 ** 2) },
  { g: 'Cuántica', id: 'compton', n: 'Efecto Compton', eq: 'Δλ = h / (mₑ·c) · (1 − cos θ)   (θ en grados)', v: [['dl', 'Δλ', 'm', ''], ['th', 'θ', '°', '90']], L: a => a.dl, R: a => K('h') / (K('me') * c0) * (1 - Math.cos(a.th * Math.PI / 180)) },
  { g: 'Electromagnetismo', id: 'coulomb', n: 'Ley de Coulomb', eq: 'F = kₑ · q₁ · q₂ / r²', v: [['F', 'F', 'N', ''], ['q1', 'q₁', 'C', '2u'], ['q2', 'q₂', 'C', '-3u'], ['r', 'r', 'm', '0.05']], L: a => a.F, R: a => K('ke') * a.q1 * a.q2 / a.r ** 2 },
  { g: 'Electromagnetismo', id: 'efield', n: 'Campo de una carga puntual', eq: 'E = kₑ · q / r²', v: [['E', 'E', 'N/C', ''], ['q', 'q', 'C', '1n'], ['r', 'r', 'm', '0.1']], L: a => a.E, R: a => K('ke') * a.q / a.r ** 2 },
  { g: 'Electromagnetismo', id: 'lorentz', n: 'Fuerza magnética sobre una carga', eq: 'F = q · v · B · sen θ   (θ en grados)', v: [['F', 'F', 'N', ''], ['q', 'q', 'C', 'qe'], ['v', 'v', 'm/s', '2e6'], ['B', 'B', 'T', '0.5'], ['th', 'θ', '°', '90']], L: a => a.F, R: a => a.q * a.v * a.B * Math.sin(a.th * Math.PI / 180) },
  { g: 'Electromagnetismo', id: 'bwire', n: 'Campo de un conductor recto', eq: 'B = μ₀ · I / (2π · r)', v: [['B', 'B', 'T', ''], ['I', 'I', 'A', '10'], ['r', 'r', 'm', '0.02']], L: a => a.B, R: a => K('u0') * a.I / (2 * Math.PI * a.r) },
  { g: 'Electromagnetismo', id: 'solen', n: 'Campo dentro de un solenoide', eq: 'B = μ₀ · n · I   (n en vueltas/m)', v: [['B', 'B', 'T', ''], ['n', 'n', 'vueltas/m', '1000'], ['I', 'I', 'A', '2']], L: a => a.B, R: a => K('u0') * a.n * a.I },
  { g: 'Electromagnetismo', id: 'lc', n: 'Frecuencia de resonancia LC', eq: 'f = 1 / (2π · √(L·C))', v: [['f', 'f', 'Hz', ''], ['L', 'L', 'H', '10m'], ['C', 'C', 'F', '100n']], L: a => a.f, R: a => 1 / (2 * Math.PI * Math.sqrt(a.L * a.C)) },
  { g: 'Electromagnetismo', id: 'cyclo', n: 'Radio de una carga en campo B', eq: 'r = m · v / (|q| · B)', v: [['r', 'r', 'm', ''], ['m', 'm', 'kg', 'mp'], ['v', 'v', 'm/s', '1e6'], ['q', 'q', 'C', 'qe'], ['B', 'B', 'T', '0.5']], L: a => a.r, R: a => a.m * a.v / (Math.abs(a.q) * a.B) },
  { g: 'Electromagnetismo', id: 'faraday', n: 'Ley de Faraday (fem inducida)', eq: 'ε = N · ΔΦ / Δt', v: [['e', 'ε', 'V', ''], ['N', 'N', 'vueltas', '200'], ['dphi', 'ΔΦ', 'Wb', '0.01'], ['dt', 'Δt', 's', '0.05']], L: a => a.e, R: a => a.N * a.dphi / a.dt },
  { g: 'Gravitación', id: 'newton', n: 'Ley de gravitación universal', eq: 'F = G · m₁ · m₂ / r²', v: [['F', 'F', 'N', ''], ['m1', 'm₁', 'kg', 'Mt'], ['m2', 'm₂', 'kg', '70'], ['r', 'r', 'm', 'Rt']], L: a => a.F, R: a => K('G') * a.m1 * a.m2 / a.r ** 2 },
  { g: 'Gravitación', id: 'escape', n: 'Velocidad de escape', eq: 'v = √(2·G·M / r)', v: [['v', 'v', 'm/s', ''], ['M', 'M', 'kg', 'Mt'], ['r', 'r', 'm', 'Rt']], L: a => a.v, R: a => Math.sqrt(2 * K('G') * a.M / a.r) },
  { g: 'Gravitación', id: 'kepler', n: 'Tercera ley de Kepler', eq: 'T² = 4π² · r³ / (G · M)', v: [['T', 'T', 's', ''], ['r', 'r', 'm', '1.496e11'], ['M', 'M', 'kg', 'Ms']], L: a => a.T ** 2, R: a => 4 * Math.PI ** 2 * a.r ** 3 / (K('G') * a.M) },
  { g: 'Gravitación', id: 'schw', n: 'Radio de Schwarzschild', eq: 'r_s = 2·G·M / c²', v: [['rs', 'r_s', 'm', ''], ['M', 'M', 'kg', 'Ms']], L: a => a.rs, R: a => 2 * K('G') * a.M / c0 ** 2 },
  { g: 'Termodinámica', id: 'gas', n: 'Gas ideal', eq: 'P · V = n · R · T', v: [['P', 'P', 'Pa', ''], ['V', 'V', 'm³', '0.0224'], ['n', 'n', 'mol', '1'], ['T', 'T', 'K', '273.15']], L: a => a.P * a.V, R: a => a.n * K('R') * a.T },
  { g: 'Termodinámica', id: 'stefan', n: 'Ley de Stefan–Boltzmann', eq: 'P = ε · σ · A · T⁴', v: [['P', 'P', 'W', ''], ['e', 'ε (emisividad)', '', '1'], ['A', 'A', 'm²', '1'], ['T', 'T', 'K', '5778']], L: a => a.P, R: a => a.e * K('sg') * a.A * a.T ** 4 },
  { g: 'Termodinámica', id: 'wien', n: 'Ley de desplazamiento de Wien', eq: 'λ_máx · T = b', v: [['l', 'λ_máx', 'm', ''], ['T', 'T', 'K', '5778']], L: a => a.l * a.T, R: () => K('b') },
  { g: 'Termodinámica', id: 'kin', n: 'Energía cinética media de una molécula', eq: 'E = (3/2) · k_B · T', v: [['E', 'E', 'J', ''], ['T', 'T', 'K', '300']], L: a => a.E, R: a => 1.5 * K('kB') * a.T },
  { g: 'Termodinámica', id: 'carnot', n: 'Eficiencia de Carnot', eq: 'η = 1 − T_f / T_c', v: [['eta', 'η', '', ''], ['Tf', 'T_f (fría)', 'K', '300'], ['Tc', 'T_c (caliente)', 'K', '600']], L: a => a.eta, R: a => 1 - a.Tf / a.Tc },
  { g: 'Nuclear', id: 'decay', n: 'Decaimiento radiactivo', eq: 'N = N₀ · e^(−λ·t)', v: [['N', 'N', '', ''], ['N0', 'N₀', '', '1e6'], ['lam', 'λ', '1/s', '1e-3'], ['t', 't', 's', '600']], L: a => a.N, R: a => a.N0 * Math.exp(-a.lam * a.t) },
  { g: 'Nuclear', id: 'half', n: 'Vida media', eq: 'T½ = ln 2 / λ', v: [['T', 'T½', 's', ''], ['lam', 'λ', '1/s', '1e-3']], L: a => a.T, R: a => Math.LN2 / a.lam },
  { g: 'Nuclear', id: 'act', n: 'Actividad', eq: 'A = λ · N', v: [['A', 'A', 'Bq', ''], ['lam', 'λ', '1/s', '1e-3'], ['N', 'N', '', '1e6']], L: a => a.A, R: a => a.lam * a.N },
  { g: 'Nuclear', id: 'bind', n: 'Energía de enlace (defecto de masa)', eq: 'E = Δm · c²   (Δm en u, E en MeV)', v: [['E', 'E', 'MeV', ''], ['dm', 'Δm', 'u', '0.0304']], L: a => a.E, R: a => a.dm * 931.49410242 }
];
const PGROUPS = [...new Set(PHYS.map(f => f.g))];
function physDefaults() { const o = {}; PHYS.forEach(f => { o[f.id] = Object.fromEntries(f.v.map(x => [x[0], x[3]])); }); return o; }
const PSCOPE = () => Object.fromEntries(CONSTS.map(k => [k[0], +k[3]]));
function physIn(str, what) {
  const s = String(str ?? '').trim();
  const m = s.match(/^([+\-−]?(?:\d+\.?\d*|\.\d+)(?:[eE][+\-]?\d+)?)\s*(G|M|k|m|u|µ|μ|n|p|f)$/);
  if (m) return parseFloat(m[1].replace('−', '-')) * ({ G: 1e9, M: 1e6, k: 1e3, m: 1e-3, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, n: 1e-9, p: 1e-12, f: 1e-15 })[m[2]];
  let v;
  try { v = toC(withRad(() => M.evaluate(prep(s), scope(PSCOPE())))); } catch (e) { throw Error(what + ': no entiendo «' + s + '»'); }
  if (!isReal(v) || !isFinite(v[0])) throw Error(what + ': debe ser un número real');
  return v[0];
}
// busca las raíces de una variable en escala logarítmica (positivas y negativas)
function physSolve(F, key, vals) {
  const res = x => { const a = { ...vals, [key]: x }; const l = F.L(a), r = F.R(a); const d = (l - r) / (Math.abs(l) + Math.abs(r) + 1e-300); return isFinite(d) ? d : NaN; };
  const roots = [];
  const add = x => { if (Math.abs(res(x)) < 1e-9 && !roots.some(r => Math.abs(r - x) <= 1e-9 * Math.abs(x))) roots.push(x); };
  const mid = (a, b) => a * b > 0 ? Math.sign(a) * Math.sqrt(a * b) : (a + b) / 2;
  const bisect = (a, b, fa) => {
    for (let k = 0; k < 200; k++) {
      const m = mid(a, b), fm = res(m);
      if (!isFinite(fm)) return;
      if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
      if (Math.abs(b - a) <= 1e-15 * Math.max(Math.abs(a), Math.abs(b))) break;
    }
    add(Math.abs(res(a)) < Math.abs(res(b)) ? a : b);
  };
  const pair = (a, b) => {
    const fa = res(a), fb = res(b);
    if (fa === 0) add(a);
    if (isFinite(fa) && isFinite(fb)) { if (fa * fb < 0) bisect(a, b, fa); return; }
    if (isFinite(fa) === isFinite(fb)) return;
    // un lado no está definido (por ejemplo v ≥ c): busca el borde y revisa si hay raíz antes de él
    let g = isFinite(fa) ? a : b, n = isFinite(fa) ? b : a;
    for (let k = 0; k < 80; k++) { const m = mid(g, n); if (isFinite(res(m))) g = m; else n = m; }
    const fg = res(g), f0 = isFinite(fa) ? fa : fb, x0 = isFinite(fa) ? a : b;
    if (Math.abs(fg) < 1e-9) add(g);
    else if (f0 * fg < 0) bisect(x0, g, f0);
  };
  for (const sg of [1, -1]) {
    let px = null;
    for (let e = -60; e <= 60; e += 0.125) {
      const x = sg * 10 ** e;
      if (px !== null) pair(px, x);
      px = x;
    }
  }
  if (Math.abs(res(0)) < 1e-12) roots.push(0);
  // si la ecuación es par (±x), deja solo la solución positiva
  const out = roots.filter(r => !(r < 0 && roots.some(p => p > 0 && Math.abs(p + r) <= 1e-7 * p)));
  return out.sort((a, b) => (b > 0) - (a > 0) || Math.abs(a) - Math.abs(b));
}
function fisHTML() {
  const P = S.fis;
  const lagOn = P.id === 'lag';
  const grpBar = cur => `<div class="seg sub scr">${['Lagrangiano', ...PGROUPS].map(g => `<button type="button" data-act="fisg" data-v="${esc(g)}" class="${g === cur ? 'on' : ''}">${esc(g)}</button>`).join('')}</div>`;
  if (lagOn) return grpBar('Lagrangiano') + lagHTML();
  const F = PHYS.find(f => f.id === P.id) || PHYS[0];
  if (!P.v[F.id]) P.v[F.id] = physDefaults()[F.id];
  const grp = F.g;
  let h = `${grpBar(grp)}
  <div class="row">${field('Fórmula', `<select data-p="fis.id" data-re="1" aria-label="Fórmula">${PHYS.filter(f => f.g === grp).map(f => `<option value="${f.id}"${f.id === F.id ? ' selected' : ''}>${esc(f.n)}</option>`).join('')}</select>`, 'grow')}</div>
  <div class="feq">${esc(F.eq)}</div>
  <p class="hint">Llena los datos que tienes y deja vacío el que buscas. Unidades del SI. Acepta prefijos (500n, 2u, 10m), expresiones (0.8c, 3·10^8) y constantes por su nombre: c, h, hb, qe, me, mp, mn, u, e0, u0, ke, kB, NA, R, G, g, sg, b, Ry, a0, F, Ms, Mt, Rt.</p>
  <div class="coefs">${F.v.map(([k, l, u]) => field(l + (u ? ' <small>(' + esc(u) + ')</small>' : ''), inp(`fis.v.${F.id}.${k}`, l, 'cell', 'vacío = incógnita'))).join('')}</div>
  <div class="gbar"><button type="button" class="go" data-act="fis">Calcular</button><button type="button" data-act="fisreset">Ejemplo</button></div>${out}
  <details class="cst"><summary>Constantes físicas (CODATA 2018)</summary><div class="scroll"><table class="num"><thead><tr><th>Nombre</th><th>Símbolo</th><th>Valor</th></tr></thead><tbody>${CONSTS.map(k => `<tr><td>${esc(k[2])} <small>(${k[0]})</small></td><td>${esc(k[1])}</td><td>${esc(fnum(+k[3], 'sci'))} ${esc(k[4])}</td></tr>`).join('')}</tbody></table></div></details>`;
  return h;
}
ACT.fisg = b => { const g = b.dataset.v; S.fis.id = g === 'Lagrangiano' ? 'lag' : PHYS.find(f => f.g === g).id; save(); renderPro(); };
ACT.fisreset = () => { S.fis.v[S.fis.id] = physDefaults()[S.fis.id]; save(); renderPro(); };
ACT.fis = () => run(() => {
  const F = PHYS.find(f => f.id === S.fis.id), V = S.fis.v[F.id];
  const empty = F.v.filter(([k]) => !String(V[k] ?? '').trim());
  if (empty.length !== 1) throw Error(empty.length ? 'Deja vacío solo el dato que buscas (hay ' + empty.length + ' vacíos)' : 'Deja vacío el dato que quieres calcular');
  const [key, lab, unit] = empty[0], vals = {};
  F.v.forEach(([k, l]) => { if (k !== key) vals[k] = physIn(V[k], l); });
  const roots = physSolve(F, key, vals);
  if (!roots.length) throw Error('No hay un valor de ' + lab + ' que cumpla la ecuación con esos datos (revisa que sean físicamente posibles, por ejemplo v < c)');
  const res = roots.map((x, k) => [(roots.length > 1 ? lab + sub(k + 1) : lab) + (unit ? ' (' + unit + ')' : ''), fnum(x, S.fmt === 'auto' ? 'auto' : S.fmt)]);
  if (F.id === 'gamma' || F.id === 'tdil' || F.id === 'lcon' || F.id === 'prel' || F.id === 'vadd') {
    const vv = key === 'v' ? roots[0] : vals.v;
    if (vv !== undefined) res.push(['v / c', fnum(vv / c0, 'auto')]);
  }
  if (unit === 'J') res.push([lab + ' en eV', fnum(roots[0] / K('qe'), 'auto')]);
  if (unit === 'm' && Math.abs(roots[0]) < 1e-5) res.push([lab + ' en nm', fnum(roots[0] * 1e9, 'auto')]);
  if (unit === 's' && Math.abs(roots[0]) > 86400 * 2) res.push([lab + ' en días', fnum(roots[0] / 86400, 'auto')], [lab + ' en años', fnum(roots[0] / 31557600, 'auto')]);
  return resHTML(res) + notesHTML(['Ecuación: ' + F.eq, roots.length > 1 ? 'La ecuación tiene más de una solución; elige la que tenga sentido físico.' : 'Despejado numéricamente con todos los demás datos fijos.']);
});
