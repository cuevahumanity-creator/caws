'use strict';
(function () {

const ALG = (() => {
 const A = {};
 const H = 3.6e6, DIA = 864e5;

 A.CFG = {
  base_dias: 5, base_min_dias: 2, base_excl: 0.35,
  caido_act: 0.12, caido_pie: 0.15, caido_h: 2, caido_salida: 0.4,
  clip_dif: 3, clip_h: 3,
  baja_act: 0.6, baja_h: 8, baja_salida: 0.8, baja_salida_h: 6, baja_grave: 0.35, baja_rebano: 0.75,
  temp_delta: 1.3, temp_h: 4, temp_salida: 0.6, temp_salida_h: 6, temp_rebano: 0.35,
  celo_act: 1.8, celo_h: 2, celo_salida: 1.3,
  preparto_cam: 2.2, preparto_sep: 100, preparto_h: 3, preparto_dias: 14,
  sin_senal_h: 6, sin_senal_urg_h: 24,
 };
 A.CFG_INFO = [
  ['Normalidad de cada animal', [
   ['base_dias', 'Días anteriores que se usan', 'días', 'Lo normal de cada animal se calcula hora a hora con la mediana de sus propios días anteriores (las vacas pastan al amanecer y al atardecer y rumian tumbadas a mediodía y de noche).'],
   ['base_min_dias', 'Días mínimos para usar su normalidad', 'días', 'Con menos días (clip recién puesto) se usa su perfil general y el aviso se marca «aprendiendo».'],
   ['base_excl', 'Desvío que excluye un día', 'fracción', 'Los días muy raros (enfermedad, celo) no cuentan para lo normal, para no «acostumbrarse» a lo anormal.']]],
  ['Caída o inmóvil (urgente)', [
   ['caido_act', 'Actividad por debajo de', 'veces lo normal', 'Tumbada y sin apenas mover la oreja (ni siquiera rumiando).'],
   ['caido_pie', 'Tiempo de pie por debajo de', 'fracción', 'Postura: tumbada casi todo el tiempo.'],
   ['caido_h', '…mantenido durante', 'h', 'Una vaca sana se tumba muchas veces al día, pero rumia y se mueve: tanto tiempo sin movimiento es anormal.'],
   ['caido_salida', 'Fin: actividad por encima de', 'veces lo normal', 'Histéresis de salida (1 h).']]],
  ['Clip suelto', [
   ['clip_dif', 'Oreja menos de … sobre el aire', '°C', 'Si el clip no se mueve y marca casi la temperatura del aire, no está sobre un animal: se ha soltado (o el animal lleva muchas horas muerto).'],
   ['clip_h', '…durante', 'h', 'Tiempo mínimo.']]],
  ['Actividad baja sostenida', [
   ['baja_act', 'Actividad por debajo de', 'veces lo normal', 'Media de 2 h frente a lo normal para ella a esas horas.'],
   ['baja_h', '…mantenida durante', 'h', 'Un animal enfermo o cojo come y se mueve menos durante horas o días.'],
   ['baja_grave', 'Urgente por debajo de', 'veces lo normal', 'O si además la temperatura de la oreja está alta.'],
   ['baja_salida', 'Fin: actividad por encima de', 'veces lo normal', 'Histéresis…'],
   ['baja_salida_h', '…durante', 'h', '…de forma mantenida.'],
   ['baja_rebano', 'No avisar si el rebaño entero baja a', 'veces lo normal', 'Temporal, lluvia fuerte o calor: baja todo el grupo a la vez y no es un animal enfermo.']]],
  ['Temperatura anómala (orientativa)', [
   ['temp_delta', 'Oreja más caliente de lo esperado en', '°C', 'Lo esperado sale de su propia relación con la temperatura del aire y con su actividad. Es una medida de la superficie de la oreja: orientativa, menos precisa que una medida interna.'],
   ['temp_h', '…mantenido durante', 'h', 'Evita avisos por el sol o un rato de ejercicio.'],
   ['temp_salida', 'Fin: por debajo de', '°C', 'Histéresis…'],
   ['temp_salida_h', '…durante', 'h', '…de forma mantenida.'],
   ['temp_rebano', 'No avisar si sube a la vez esta parte del rebaño', 'fracción (0–1)', 'Si sube casi todo el grupo, la causa es el tiempo (sol, calor), no un animal.']]],
  ['Celo', [
   ['celo_act', 'Actividad', 'veces lo normal', 'En el celo la vaca o novilla se mueve mucho más (inquietud, montas).'],
   ['celo_h', 'Durante al menos', 'h', 'Tiempo mínimo.'],
   ['celo_salida', 'Fin: actividad por debajo de', 'veces lo normal', 'Histéresis (2 h).']]],
  ['Parto próximo', [
   ['preparto_cam', 'Se tumba y se levanta', 'veces lo normal', 'Inquietud antes del parto: muchos cambios de postura en 4 h.'],
   ['preparto_sep', 'Apartada del grupo más de', 'm', 'Antes de parir, muchas vacas se apartan del rebaño.'],
   ['preparto_h', 'Durante al menos', 'h', 'Tiempo mínimo.'],
   ['preparto_dias', 'Solo si faltan menos de', 'días para la fecha prevista', 'Se usa la fecha prevista de parto de Reproducción (inseminación o monta + 283 días).']]],
  ['Sin señal', [
   ['sin_senal_h', 'Aviso si no llega nada durante', 'h', 'El clip envía cada pocos minutos y guarda sus lecturas si pierde la cobertura. Si deja de oírse, el animal puede estar en una vaguada o un pasto sin cobertura, o haber perdido el clip.'],
   ['sin_senal_urg_h', 'Urgente a partir de', 'h', 'Comprobar en persona.']]],
 ];

 const h32 = (a, b) => { let x = (Math.imul(a ^ 0x5bd1e995, 0x01000193) ^ Math.imul(b | 0, 0x9E3779B1)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x85EBCA6B); x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); x ^= x >>> 16; return x >>> 0; };
 const hs = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
 const R = (s, st, k) => h32(h32(s, st), k) / 4294967296;
 const gauss = (s, st, k) => { const u = Math.max(1e-9, R(s, st, k * 2)), v = R(s, st, k * 2 + 1); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v); };
 A.hash = hs; A.rand = R;
 A.loc = ms => { const off = new Date(ms).getTimezoneOffset() * 6e4, l = ms - off, d = Math.floor(l / DIA); return {d, h: (l - d * DIA) / H}; };
 const msDe = (d, h) => { const x = d * DIA + h * H; return x + new Date(x).getTimezoneOffset() * 6e4; };
 A.msDe = msDe;
 const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
 const env = (t, c) => { const a = c.t0, b = a + (c.sube_h ?? 2) * H, e = b + (c.dur_h ?? 12) * H, f = e + (c.baja_h ?? 2) * H;
  return t < a ? 0 : t < b ? ss((t - a) / (b - a)) : t < e ? 1 : t < f ? 1 - ss((t - e) / (f - e)) : 0; };
 const gb = (h, c, w) => { let dh = Math.abs(h - c); if (dh > 12) dh = 24 - dh; return Math.exp(-(dh * dh) / (2 * w * w)); };
 const med = arr => { const n = arr.length; if (!n) return NaN; const s = Float64Array.from(arr).sort(); return n % 2 ? s[(n - 1) >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
 A.med = med;
 const fin = Number.isFinite;

 A.ambSint = ms => { const L = A.loc(ms); return 10 + 4.5 * Math.cos(2 * Math.PI * (L.h - 15) / 24) + 2.5 * Math.sin(L.d * 0.9) + 1.5 * Math.sin(L.d * 0.37 + 1); };

 const ritmo = h => 0.2 + 1.0 * gb(h, 7.2, 1.4) + 1.1 * gb(h, 18.4, 1.6) + 0.5 * gb(h, 13, 1.8) + 0.25 * gb(h, 1.5, 1.0);
 A.ritmo = ritmo;



 A.generar = p => {
  const step = p.step || 6e5, s = hs(String(p.id)), k0 = Math.floor(p.desde / step), k1 = Math.floor(p.hasta / step), n = k1 - k0 + 1;
  const act = new Float32Array(n), pie = new Float32Array(n), cam = new Float32Array(n), sep = new Float32Array(n), te = new Float32Array(n), amb = new Float32Array(n), cont = new Uint8Array(n);
  const aB = 20 + 12 * R(s, 1, 0), offT = -0.6 + 1.2 * R(s, 2, 0), kA = 0.42 + 0.1 * R(s, 3, 0), fase = 6.283 * R(s, 4, 0);
  const ambF = p.amb || A.ambSint, casos = p.casos || [], cob = p.cobertura ?? 0.97, mem = p.memoria_h ?? 72, inst = p.instalado ?? -Infinity;
  const cs = tipo => casos.filter(c => c.tipo === tipo);
  const fiebres = cs('fiebre'), enfermos = [...cs('enfermo'), ...cs('cojera')], partos = cs('preparto'), celos = cs('celo'), caida = cs('caido')[0], suelto = cs('clipCaido')[0], silencio = cs('sinSenal')[0];
  for (let i = 0; i < n; i++) {
   const k = k0 + i, t = k * step, h = A.loc(t).h, ta = ambF(t); amb[i] = Math.round(ta * 10) / 10;
   if (t < inst) { act[i] = pie[i] = cam[i] = sep[i] = te[i] = NaN; continue; }
   const g = ritmo(h) * (1 + 0.06 * Math.sin(t / (2.7 * DIA) + fase));
   let a = aB * g * Math.exp(0.22 * gauss(s, 21, k)), pi = C_(0.1 + 0.8 * (g - 0.2) / 1.1 + 0.08 * gauss(s, 22, k), 0, 1);
   let pc = 0.07 + 0.04 * g, sp = 15 + 30 * R(s, 23, Math.floor(t / H)), tt = kA * ta + 21.5 + offT + 0.5 * (a / aB - 0.6) + 0.15 * gauss(s, 24, k);
   fiebres.forEach(c => { const e = env(t, c); tt += (c.pico ?? 1.8) * e; a *= 1 - (c.act ?? 0.25) * e; pi *= 1 - 0.25 * (c.act ?? 0.25) * e; });
   enfermos.forEach(c => { const e = env(t, c); a *= 1 - (c.caida ?? 0.55) * e; pi *= 1 - 0.4 * e; });
   partos.forEach(c => { const e = env(t, {sube_h: 1.5, baja_h: 1, ...c}); a *= 1 + 0.35 * e; pc *= 1 + 2.6 * e; if (t >= c.t0 + (c.sep_h ?? 4) * H && e > 0.5) sp = 140 + 60 * R(s, 25, Math.floor(t / H)); });
   celos.forEach(c => { const e = env(t, {sube_h: 1.5, baja_h: 2, ...c}); a *= 1 + 1.5 * e; pi = Math.min(1, pi + 0.4 * e); });
   if (caida && t >= caida.t0) { const hr = (t - caida.t0) / H; a = aB * 0.02 * (1 + 0.3 * Math.abs(gauss(s, 26, k))); pi = 0.02; pc = 0; tt -= Math.min(1.2, hr * 0.3); }
   if (suelto && t >= suelto.t0) { a = aB * 0.003 * Math.abs(gauss(s, 27, k)); pi = 0; pc = 0; sp = NaN; tt = ta + 0.8 + 0.2 * gauss(s, 28, k); }
   act[i] = Math.round(a * 10) / 10; pie[i] = Math.round(pi * 100) / 100; cam[i] = R(s, 29, k) < pc ? 1 : 0; sep[i] = Math.round(sp); te[i] = Math.round(tt * 100) / 100;
   let c = R(s, 30, Math.floor(t / H)) < cob; if (silencio && t >= silencio.t0) c = false; cont[i] = c ? 1 : 0;
  }

  let last = -1; for (let i = n - 1; i >= 0; i--) if (cont[i]) { last = i; break; }
  for (let i = 0; i < n; i++) { if ((k0 + i) * step < inst) continue; const ok = mem > 0 ? i <= last : cont[i] === 1; if (!ok) act[i] = pie[i] = cam[i] = sep[i] = te[i] = NaN; }
  return {id: p.id, k0, step, n, act, pie, cam, sep, te, amb, cont, ultimoContacto: last >= 0 ? (k0 + last) * step : null, memoria_h: mem};
 };
 const C_ = (v, a, b) => v < a ? a : v > b ? b : v;


 A.analizar = (S, ctx = {}) => {
  const cfg = {...A.CFG, ...(ctx.cfg || {})}, {act, pie, cam, sep, te, amb, step, k0, n} = S, t0 = k0 * step, tt = i => t0 + i * step;
  const dd = new Int32Array(n), hh = new Uint8Array(n), hf = new Float32Array(n);
  for (let i = 0; i < n; i++) { const L = A.loc(tt(i)); dd[i] = L.d; hh[i] = Math.min(23, Math.floor(L.h)); hf[i] = L.h; }
  const dmin = dd[0], nd = dd[n - 1] - dmin + 1, NB = nd * 24;

  const sA = new Float64Array(NB), nA = new Int32Array(NB);
  for (let i = 0; i < n; i++) if (fin(act[i])) { const b = (dd[i] - dmin) * 24 + hh[i]; sA[b] += act[i]; nA[b]++; }
  const MA = new Float32Array(NB).fill(NaN); for (let b = 0; b < NB; b++) if (nA[b] >= 2) MA[b] = sA[b] / nA[b];

  const prof = new Float32Array(24).fill(NaN); for (let h = 0; h < 24; h++) { const x = []; for (let D_ = 0; D_ < nd; D_++) { const v = MA[D_ * 24 + h]; if (fin(v)) x.push(v); } prof[h] = med(x); }
  const okDay = new Uint8Array(nd); for (let D_ = 0; D_ < nd; D_++) { let s = 0, m = 0; for (let h = 0; h < 24; h++) { const v = MA[D_ * 24 + h]; if (fin(v) && fin(prof[h]) && prof[h] > 0) { s += v / prof[h]; m++; } } okDay[D_] = m >= 12 && Math.abs(s / m - 1) <= cfg.base_excl ? 1 : 0; }
  const N = Math.max(1, Math.round(cfg.base_dias)), BA = new Float32Array(NB), learn = new Uint8Array(nd);
  for (let D_ = 0; D_ < nd; D_++) { let dias = 0; for (let k = 1; k <= N && D_ - k >= 0; k++) if (okDay[D_ - k]) dias++; learn[D_] = dias < cfg.base_min_dias ? 1 : 0;
   for (let h = 0; h < 24; h++) { const y = []; for (let k = 1; k <= N && D_ - k >= 0; k++) { const v = MA[(D_ - k) * 24 + h]; if (okDay[D_ - k] && fin(v)) y.push(v); } BA[D_ * 24 + h] = y.length >= cfg.base_min_dias ? med(y) : prof[h]; } }
  const interp = (ARR, i) => { const c = hf[i] - 0.5, h0 = Math.floor(c), w = c - h0, D_ = dd[i] - dmin;
   const g = (Dx, hx) => { if (hx < 0) { Dx--; hx += 24; } if (hx > 23) { Dx++; hx -= 24; } Dx = Math.max(0, Math.min(nd - 1, Dx)); return ARR[Dx * 24 + hx]; };
   const x0 = g(D_, h0), x1 = g(D_, h0 + 1); return fin(x0) && fin(x1) ? x0 + (x1 - x0) * w : fin(x0) ? x0 : x1; };
  const actB = new Float32Array(n); for (let i = 0; i < n; i++) actB[i] = interp(BA, i);

  const W = h => Math.max(1, Math.round(h * H / step)), w1 = W(1), w2 = W(2), w4 = W(4);
  const actR = new Float32Array(n).fill(NaN), actR1 = new Float32Array(n).fill(NaN), pie1 = new Float32Array(n).fill(NaN), pie2 = new Float32Array(n).fill(NaN), cam4 = new Float32Array(n).fill(NaN), sep2 = new Float32Array(n).fill(NaN);
  const roll = (num, den, w, out, ok) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { if (ok(i)) { a += num(i); b += den(i); } const j = i - w; if (j >= 0 && ok(j)) { a -= num(j); b -= den(j); } if (b > 1e-9 && ok(i)) out[i] = a / b; } };
  roll(i => act[i], i => actB[i], w2, actR, i => fin(act[i]) && fin(actB[i]));
  roll(i => act[i], i => actB[i], w1, actR1, i => fin(act[i]) && fin(actB[i]));
  roll(i => pie[i], () => 1, w1, pie1, i => fin(pie[i])); roll(i => pie[i], () => 1, w2, pie2, i => fin(pie[i]));
  roll(i => sep[i], () => 1, w2, sep2, i => fin(sep[i]));

  let cs = 0, cn = 0; for (let i = 0; i < n - W(24); i++) if (fin(cam[i])) { cs += cam[i]; cn++; } const camRate = cn > 50 ? cs / cn : 0.1;
  roll(i => cam[i], () => camRate, w4, cam4, i => fin(cam[i]));

  const fit = excl => { let S0 = 0, S1 = 0, S2 = 0, S11 = 0, S12 = 0, S22 = 0, Y0 = 0, Y1 = 0, Y2 = 0;
   for (let i = 0; i < n; i++) { if (!fin(te[i]) || !fin(amb[i]) || excl[i]) continue; const x1 = amb[i], x2 = fin(actB[i]) && actB[i] > 0 ? Math.min(3, act[i] / actB[i]) : 1, y = te[i];
    S0++; S1 += x1; S2 += x2; S11 += x1 * x1; S12 += x1 * x2; S22 += x2 * x2; Y0 += y; Y1 += x1 * y; Y2 += x2 * y; }
   if (S0 < 30) return null; const M = [[S0, S1, S2], [S1, S11, S12], [S2, S12, S22]], Y = [Y0, Y1, Y2];
   const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
   const d0 = det(M); if (Math.abs(d0) < 1e-9) return null; const col = (k) => M.map((r, i) => r.map((v, j) => j === k ? Y[i] : v)); return [det(col(0)) / d0, det(col(1)) / d0, det(col(2)) / d0]; };
  const ex = new Uint8Array(n); for (let i = 0; i < n; i++) if (!okDay[dd[i] - dmin]) ex[i] = 1;
  let P = fit(ex); const pred = new Float32Array(n).fill(NaN), dT = new Float32Array(n).fill(NaN);
  const calc = () => { for (let i = 0; i < n; i++) { if (!P || !fin(amb[i])) { pred[i] = NaN; dT[i] = NaN; continue; } const x2 = fin(act[i]) && fin(actB[i]) && actB[i] > 0 ? Math.min(3, act[i] / actB[i]) : 1; pred[i] = P[0] + P[1] * amb[i] + P[2] * x2; dT[i] = fin(te[i]) ? te[i] - pred[i] : NaN; } };
  calc(); if (P) { for (let i = 0; i < n; i++) if (fin(dT[i]) && Math.abs(dT[i]) > 1) ex[i] = 1; const P2 = fit(ex); if (P2) { P = P2; calc(); } }
  const dTs = new Float32Array(n).fill(NaN); roll(i => dT[i], () => 1, w2, dTs, i => fin(dT[i]));
  let resid = []; for (let i = 0; i < n; i++) if (fin(dT[i]) && !ex[i]) resid.push(Math.abs(dT[i])); const banda = Math.min(1.2, Math.max(0.4, 2 * (med(resid) || 0.3)));
  const aprende = new Uint8Array(n); for (let i = 0; i < n; i++) aprende[i] = learn[dd[i] - dmin];
  return {id: S.id, cfg, t0, step, n, act, pie, cam, sep, te, amb, cont: S.cont, ultimoContacto: S.ultimoContacto, memoria_h: S.memoria_h,
   actB, actR, actR1, pie1, pie2, cam4, sep2, pred, dT, dTs, banda, coef: P, aprende, okDay, dmin, camRate};
 };


 A.rebano = Gs => { if (!Gs.length) return null; const n = Gs[0].n, act = new Float32Array(n).fill(NaN), temp = new Float32Array(n).fill(NaN), cfg = Gs[0].cfg;
  for (let i = 0; i < n; i += 1) { const v = []; let u = 0, m = 0; Gs.forEach(G => { if (G.n !== n) return; if (fin(G.actR[i])) v.push(G.actR[i]); if (fin(G.dTs[i])) { m++; if (G.dTs[i] >= cfg.temp_delta) u++; } }); if (v.length >= 5) act[i] = med(v); if (m >= 5) temp[i] = u / m; }
  return {act, temp}; };


 A.reglas = (G, ctx = {}) => {
  const cfg = G.cfg, n = G.n, out = [], step = G.step, tt = i => G.t0 + i * step, W = h => Math.max(1, Math.round(h * H / step));
  const pre = f => { const P = new Int32Array(n + 1); for (let i = 0; i < n; i++) P[i + 1] = P[i] + (f(i) ? 1 : 0); return P; };
  const cnt = (P, i, w) => P[i + 1] - P[Math.max(0, i + 1 - w)];
  const first = (f, i, w) => { for (let j = Math.max(0, i - w + 1); j <= i; j++) if (f(j)) return j; return i; };
  const valid = i => fin(G.act[i]), PV = pre(valid);
  const frac = (P, i, w, q, minV) => { const v = cnt(PV, i, w); return v >= w * (minV ?? 0.5) && cnt(P, i, w) >= q * v; };
  const herd = ctx.rebano || null; const i00 = ctx.desde_i ?? W(6);
  const maquina = (tipo, ent, sal, extra) => { let on = null; for (let i = i00; i < n; i++) { if (!on) { const j0 = ent(i); if (j0 != null) { on = {tipo, i0: j0, iDet: i, i1: -1, ...(extra || {})}; out.push(on); } } else { const j1 = sal(i); if (j1 != null) { on.i1 = j1; on = null; } } } };
  const sobreAire = i => fin(G.te[i]) && fin(G.amb[i]) ? G.te[i] - G.amb[i] : NaN;

  { const c = i => valid(i) && fin(G.actR1[i]) && G.actR1[i] < cfg.caido_act && fin(G.pie1[i]) && G.pie1[i] < cfg.caido_pie && !(sobreAire(i) < cfg.clip_dif);
   const co = i => valid(i) && fin(G.actR1[i]) && G.actR1[i] > cfg.caido_salida; const P = pre(c), PO = pre(co), w = W(cfg.caido_h), wO = W(1);
   maquina('caido', i => frac(P, i, w, 0.8, 0.5) ? first(c, i, w) : null, i => cnt(PO, i, wO) >= 0.8 * wO ? first(co, i, wO) : null); }

  { const c = i => valid(i) && fin(G.actR1[i]) && G.actR1[i] < 0.05 && sobreAire(i) < cfg.clip_dif; const co = i => valid(i) && fin(G.actR1[i]) && G.actR1[i] > 0.3;
   const P = pre(c), PO = pre(co), w = W(cfg.clip_h), wO = W(1); maquina('clipCaido', i => frac(P, i, w, 0.8, 0.5) ? first(c, i, w) : null, i => cnt(PO, i, wO) >= 0.8 * wO ? first(co, i, wO) : null); }

  { const rebBaja = i => herd && fin(herd.act[i]) && herd.act[i] < cfg.baja_rebano;
   const c = i => valid(i) && fin(G.actR[i]) && G.actR[i] < cfg.baja_act && !rebBaja(i), co = i => valid(i) && fin(G.actR[i]) && G.actR[i] >= cfg.baja_salida;
   const P = pre(c), PO = pre(co), w = W(cfg.baja_h), wO = W(cfg.baja_salida_h); maquina('actividadBaja', i => frac(P, i, w, 0.8, 0.4) ? first(c, i, w) : null, i => frac(PO, i, wO, 0.8, 0.3) ? first(co, i, wO) : null); }

  { const reb = i => herd && fin(herd.temp[i]) && herd.temp[i] >= cfg.temp_rebano;
   const c = i => fin(G.dTs[i]) && G.dTs[i] >= cfg.temp_delta && !reb(i), co = i => fin(G.dTs[i]) && G.dTs[i] < cfg.temp_salida; const PT = pre(i => fin(G.dTs[i]));
   const P = pre(c), PO = pre(co), w = W(cfg.temp_h), wO = W(cfg.temp_salida_h);
   const fr = (PP, i, ww, q) => { const v = cnt(PT, i, ww); return v >= ww * 0.4 && cnt(PP, i, ww) >= q * v; };
   maquina('temperatura', i => fr(P, i, w, 0.75) ? first(c, i, w) : null, i => fr(PO, i, wO, 0.85) ? first(co, i, wO) : null); }

  if (ctx.celo) { const c = i => valid(i) && fin(G.actR[i]) && G.actR[i] >= cfg.celo_act, co = i => valid(i) && fin(G.actR[i]) && G.actR[i] < cfg.celo_salida;
   const P = pre(c), PO = pre(co), w = W(cfg.celo_h), wO = W(2); maquina('celo', i => frac(P, i, w, 0.7) ? first(c, i, w) : null, i => cnt(PO, i, wO) >= 0.8 * wO ? first(co, i, wO) : null); }

  if (ctx.fpp) { const cerca = i => Math.abs(tt(i) - ctx.fpp) <= cfg.preparto_dias * DIA;
   const c = i => valid(i) && cerca(i) && fin(G.cam4[i]) && G.cam4[i] >= cfg.preparto_cam && ((fin(G.sep2[i]) && G.sep2[i] >= cfg.preparto_sep) || (fin(G.actR[i]) && G.actR[i] >= 1.2));
   const co = i => valid(i) && fin(G.cam4[i]) && G.cam4[i] < 1.4; const P = pre(c), PO = pre(co), w = W(cfg.preparto_h), wO = W(3);
   maquina('preparto', i => frac(P, i, w, 0.7) ? first(c, i, w) : null, i => cnt(PO, i, wO) >= 0.8 * wO ? first(co, i, wO) : null, {fpp: ctx.fpp}); }

  { let k = n - 1; while (k >= 0 && !fin(G.act[k])) k--; const w = W(cfg.sin_senal_h); if (k >= 0 && n - 1 - k >= w) out.push({tipo: 'sinSenal', i0: k + 1, iDet: k + w, i1: -1}); }

  out.forEach(e => { const j1 = e.i1 < 0 ? n - 1 : e.i1; let sa = 0, na = 0, mx = -99, sp = 0, np = 0, sc = 0, nc = 0, ss2 = 0, ns = 0;
   for (let i = e.i0; i <= j1; i++) { if (fin(G.actR[i])) { sa += G.actR[i]; na++; } if (fin(G.dTs[i])) mx = Math.max(mx, G.dTs[i]); if (fin(G.pie2[i])) { sp += G.pie2[i]; np++; } if (fin(G.cam4[i])) { sc += G.cam4[i]; nc++; } if (fin(G.sep2[i])) { ss2 += G.sep2[i]; ns++; } }
   Object.assign(e, {t0: tt(e.i0), tDet: tt(e.iDet), t1: e.i1 < 0 ? null : tt(e.i1), activo: e.i1 < 0, act: na ? sa / na : null, max_dT: mx > -99 ? mx : null, pie: np ? sp / np : null, cam: nc ? sc / nc : null, sep: ns ? ss2 / ns : null, dur_h: (j1 - e.i0 + 1) * step / H, aprendiendo: !!G.aprende[e.i0]});
   e.nivel = {caido: 'b', clipCaido: 'w', actividadBaja: 'w', temperatura: 'w', celo: 'i', preparto: 'w', sinSenal: 'w'}[e.tipo] || 'w';
   if (e.tipo === 'actividadBaja' && e.act != null && e.act < cfg.baja_grave) e.nivel = 'b';
   if (e.tipo === 'sinSenal') { e.t0 = tt(e.i0 - 1); if (e.dur_h >= cfg.sin_senal_urg_h) e.nivel = 'b'; } });

  const act = t => out.filter(e => e.tipo === t && e.activo);
  if (act('temperatura').length) act('actividadBaja').forEach(e => { e.nivel = 'b'; e.conTemp = true; });
  if (act('caido').length) for (let k = out.length - 1; k >= 0; k--) if (out[k].activo && out[k].tipo === 'actividadBaja') out.splice(k, 1);
  if (act('clipCaido').length) for (let k = out.length - 1; k >= 0; k--) if (out[k].activo && ['actividadBaja', 'caido'].includes(out[k].tipo) && out[k].t0 >= act('clipCaido')[0].t0 - H) out.splice(k, 1);
  return out.sort((x, y) => x.t0 - y.t0);
 };


 A.ahora = G => { let k = G.n - 1; while (k >= 0 && !fin(G.act[k])) k--;
  return {ultimo: k >= 0 ? G.t0 + k * G.step : null, act: k >= 0 ? G.actR[k] : null, act1: k >= 0 ? G.actR1[k] : null, pie: k >= 0 ? G.pie2[k] : null, temp: k >= 0 ? G.te[k] : null, pred: k >= 0 ? G.pred[k] : null, dT: k >= 0 ? G.dTs[k] : null, amb: k >= 0 ? G.amb[k] : G.amb[G.n - 1], cam: k >= 0 ? G.cam4[k] : null, sep: k >= 0 ? G.sep2[k] : null,
   aprendiendo: !!G.aprende[G.n - 1], sin_h: k >= 0 ? (G.n - 1 - k) * G.step / H : null}; };


 const f1 = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',').replace('-0,0', '0,0');
 const pc = x => Math.round((x ?? 0) * 100) + ' %';
 A.f1 = f1;
 A.dur = h => h < 1 ? `${Math.max(10, Math.round(h * 6) * 10)} min` : h < 48 ? `${Math.round(h)} h` : `${f1(h / 24)} días`;
 A.TIPOS = {caido: 'Caída o inmóvil', actividadBaja: 'Actividad baja sostenida', temperatura: 'Temperatura anómala (orientativa)', celo: 'Celo', preparto: 'Parto próximo', clipCaido: 'Clip suelto', sinSenal: 'Sin señal del clip', bateria: 'Batería baja del clip'};
 A.texto = (e, G, nombre, ahoraMs) => { const now = ahoraMs ?? (G.t0 + (G.n - 1) * G.step), q = A.ahora(G), desde = A.dur((now - e.t0) / H), nm = nombre || 'Animal';
  if (!e.activo) return `${A.TIPOS[e.tipo] || e.tipo}: ${A.dur(e.dur_h)}${e.tipo === 'actividadBaja' && e.act != null ? `, actividad media ${pc(e.act)} de lo normal` : e.tipo === 'temperatura' && e.max_dT != null ? `, oreja hasta +${f1(e.max_dT)} °C sobre lo esperado` : ''}`;
  switch (e.tipo) {
   case 'caido': return `${nm}: tumbada y casi sin movimiento desde hace ${desde} (actividad ${pc(q.act1 ?? e.act)} de lo normal). Puede estar caída, con un parto complicado o enferma`;
   case 'actividadBaja': return `${nm}: actividad al ${pc(q.act ?? e.act)} de lo normal desde hace ${desde}${e.pie != null && e.pie < 0.35 ? ', más tiempo tumbada' : ''}${e.conTemp ? ' y la oreja más caliente de lo esperado' : ''}: posible enfermedad o cojera`;
   case 'temperatura': return `${nm}: oreja +${f1(Math.max(q.dT ?? 0, e.max_dT ?? 0))} °C sobre lo esperado con ${f1(q.amb ?? 10)} °C de aire, desde hace ${desde} (orientativo)`;
   case 'celo': return `${nm}: actividad ×${f1(q.act ?? e.act ?? 1)} desde hace ${desde}: celo probable`;
   case 'preparto': { const m = new Date(e.fpp); return `${nm}: inquieta (cambia de postura ×${f1(q.cam ?? e.cam ?? 2)} lo normal)${(q.sep ?? e.sep) >= 80 ? ` y apartada del grupo (unos ${Math.round((q.sep ?? e.sep) / 10) * 10} m)` : ''}; parto previsto el ${String(m.getDate()).padStart(2, '0')}/${String(m.getMonth() + 1).padStart(2, '0')}: parto probable en las próximas horas`; }
   case 'clipCaido': return `${nm}: el clip no se mueve y marca casi la temperatura del aire desde hace ${desde}: probablemente se ha soltado del crotal`;
   case 'sinSenal': return `${nm}: sin señal del clip desde hace ${A.dur((now - e.t0) / H)}`;
  }
  return `${nm}: ${A.TIPOS[e.tipo] || e.tipo}`; };

 A.CONSEJO = {
  caido: 'Ir a verla ya. Una vaca tumbada tanto tiempo sin moverse puede estar caída (resbalón, hipocalcemia tras el parto), con un parto atascado o muy enferma. Avisar al veterinario si no se levanta. Si ha muerto, comunicar la baja, recuperar el clip y avisar a la recogida de cadáveres.',
  actividadBaja: 'Verla hoy: si come y rumia, si cojea (mirar pezuñas y entre las pezuñas), respiración (tos, moco), heces y, si cría, que el ternero mame. Tomar la temperatura rectal si hay duda (en vacuno adulto suele estar entre 38,0 y 39,3 °C). Si está decaída o con fiebre, avisar al veterinario. No dar antibióticos sin receta.',
  temperatura: 'Es una señal orientativa: la oreja se calienta con el sol, el ejercicio o el calor. Mirar si come, rumia y se mueve con normalidad y tomar la temperatura rectal antes de decidir. Si se confirma fiebre o está decaída, avisar al veterinario.',
  celo: 'Celo probable. Comprobar signos (se deja montar, moco claro, inquietud). Si se quiere inseminar, la referencia habitual es hacerlo unas 12 h después del inicio del celo; confirmarlo con el inseminador o el veterinario.',
  preparto: 'Parto probable en las próximas horas: vigilarla más a menudo, llevarla a un prado cercano o a la paridera con cama limpia y preparar el material. Si el parto se atasca (bolsa o patas visibles sin avanzar en torno a 1 h), avisar al veterinario.',
  clipCaido: 'Buscar el clip junto a la última posición del animal (o en el paso, el bebedero o el comedero donde estuvo). Si se encuentra, revisarlo y volver a colocarlo; si no, marcarlo como perdido y ponerle otro. Comprobar también que el animal está bien.',
  sinSenal: 'El clip guarda sus lecturas y las envía al volver a la cobertura. Si tampoco se oye a parte de su grupo, lo normal es que estén en una vaguada o un pasto sin cobertura. Si solo falla este animal, puede haberse apartado, estar caído en un sitio sin cobertura o haber perdido el clip: comprobarlo en persona.',
  bateria: 'La batería del clip no se recarga. Cambiar el clip (o su batería al reacondicionarlo) en el próximo manejo; mientras tanto sigue avisando.',
 };


 A.autotest = (opts = {}) => {
  const now = opts.ahora || Date.UTC(2026, 11, 4, 12, 0), step = 6e5, desde = now - 19 * DIA, res = [];
  const ok = (nombre, cond, det) => res.push({nombre, ok: !!cond, det: det || ''});
  const run = (id, casos, ctx = {}, extra = {}) => { const S = A.generar({id, desde, hasta: now, step, casos, ...extra}); const G = A.analizar(S, ctx); return {S, G, E: A.reglas(G, ctx)}; };
  const act = (E, tipo) => E.filter(e => e.tipo === tipo && e.activo);
  const w14 = now - 14 * DIA;
  let fals = 0, tot = 0; ['sana-a', 'sana-b', 'sana-c', 'sana-d', 'sana-e', 'sana-f'].forEach(id => { const r = run(id, [], {celo: true}); tot++; if (r.E.some(e => e.t0 >= w14 && ['caido', 'actividadBaja', 'temperatura', 'celo', 'clipCaido'].includes(e.tipo))) fals++; });
  ok('Seis animales sanos 14 días (con su ritmo de pastoreo y de descanso): sin avisos de caída, actividad, temperatura ni celo', fals === 0, `${fals}/${tot} con algún aviso falso`);
  { const r = run('noches', []); let mn = 9; for (let i = 0; i < r.G.n; i++) if (Number.isFinite(r.G.actR[i]) && r.G.t0 + i * step >= w14) mn = Math.min(mn, r.G.actR[i]);
   ok('Descanso nocturno y rumia tumbada no se confunden con un animal caído (se compara con lo normal a esa hora)', !r.E.some(e => e.tipo === 'caido') && mn > 0.3, `actividad relativa mínima ${f1(mn)}`); }
  let r = run('prueba-caida', [{tipo: 'caido', t0: now - 3.5 * H}]); let e = act(r.E, 'caido')[0];
  ok('Tumbada y sin movimiento desde hace 3,5 h: aviso urgente de caída', e && e.nivel === 'b', e ? `aviso a las ${f1((e.tDet - (now - 3.5 * H)) / H)} h` : 'no detectada');
  r = run('prueba-suelto', [{tipo: 'clipCaido', t0: now - 9 * H}]); ok('Clip que se suelta (quieto y a la temperatura del aire): «clip suelto», no «caída»', act(r.E, 'clipCaido').length === 1 && !act(r.E, 'caido').length);
  r = run('prueba-enferma', [{tipo: 'enfermo', t0: now - 30 * H, sube_h: 6, dur_h: 90, caida: 0.6}]); e = act(r.E, 'actividadBaja')[0];
  ok('Actividad al 40 % durante un día: aviso de actividad baja sostenida', !!e, e ? `nivel ${e.nivel === 'b' ? 'urgente' : 'aviso'} · actividad media ${pc(e.act)}` : 'no detectada');
  r = run('prueba-neumonia', [{tipo: 'enfermo', t0: now - 30 * H, sube_h: 6, dur_h: 90, caida: 0.6}, {tipo: 'fiebre', t0: now - 20 * H, sube_h: 4, dur_h: 80, pico: 1.9, act: 0}]);
  ok('Actividad baja + oreja caliente: urgente', act(r.E, 'actividadBaja').some(x => x.nivel === 'b') && act(r.E, 'temperatura').length === 1);
  r = run('prueba-fiebre', [{tipo: 'fiebre', t0: now - 8 * H, sube_h: 2.5, dur_h: 70, pico: 1.8, act: 0.2}]); e = act(r.E, 'temperatura')[0];
  ok('Oreja +1,8 °C sobre lo esperado desde hace 8 h: temperatura anómala (orientativa)', !!e, e ? `aviso a las ${f1((e.tDet - (now - 8 * H)) / H)} h` : 'no detectada');
  r = run('prueba-cojera', [{tipo: 'cojera', t0: now - 80 * H, sube_h: 4, dur_h: 26, baja_h: 16, caida: 0.55}]); e = r.E.find(x => x.tipo === 'actividadBaja');
  ok('Cojera ya tratada: se detectó y se cerró con histéresis', e && !e.activo, e ? `duró ${A.dur(e.dur_h)}` : 'no detectada');
  r = run('prueba-celo', [{tipo: 'celo', t0: now - 6 * H, dur_h: 14}], {celo: true}); ok('Celo (actividad ×2,5 durante horas) en novilla vacía', act(r.E, 'celo').length === 1 && !act(r.E, 'temperatura').length);
  r = run('prueba-celo', [{tipo: 'celo', t0: now - 6 * H, dur_h: 14}], {}); ok('La misma actividad en una gestante no avisa de celo', !r.E.some(x => x.tipo === 'celo'));
  r = run('prueba-parto', [{tipo: 'preparto', t0: now - 10 * H, dur_h: 24}], {fpp: now + 2 * DIA}); ok('Inquietud y separación del grupo en gestante cerca de la fecha: parto próximo', act(r.E, 'preparto').length === 1 && !act(r.E, 'caido').length);
  r = run('prueba-parto', [{tipo: 'preparto', t0: now - 10 * H, dur_h: 24}], {}); ok('La misma inquietud sin gestación registrada no avisa de parto', !r.E.some(x => x.tipo === 'preparto'));
  r = run('prueba-silencio', [{tipo: 'sinSenal', t0: now - 15 * H}]); e = act(r.E, 'sinSenal')[0]; ok('15 h sin oírse: aviso «sin señal» (no urgente todavía)', e && e.nivel === 'w');
  r = run('prueba-silencio2', [{tipo: 'sinSenal', t0: now - 30 * H}]); e = act(r.E, 'sinSenal')[0]; ok('30 h sin oírse: urgente', e && e.nivel === 'b');
  r = run('prueba-lejos', [], {}, {cobertura: 0.6}); ok('Pasto con cobertura a ratos (el clip guarda y envía después): sin avisos falsos', !r.E.some(x => x.t0 >= w14 && ['caido', 'actividadBaja', 'temperatura', 'sinSenal'].includes(x.tipo)), `${Math.round(Array.from(r.S.act).filter(Number.isFinite).length / r.S.n * 100)} % de datos recibidos`);
  { const dC = A.loc(now).d - 2, amb = ms => { const L = A.loc(ms); return A.ambSint(ms) + (L.d === dC ? 12 * Math.max(0, Math.sin(Math.PI * (L.h - 9) / 10)) : 0); };
   const ids = ['calor-a', 'calor-b', 'calor-c', 'calor-d', 'calor-e', 'calor-f']; const Gs = ids.map(id => A.analizar(A.generar({id, desde, hasta: now, step, amb}), {}));
   const herd = A.rebano(Gs); const Es = Gs.map(G => A.reglas(G, {rebano: herd})); const fz = Es.filter(E => E.some(x => x.tipo === 'temperatura')).length;
   ok('Día de mucho calor: la temperatura de la oreja se compensa con la del aire y no salta en nadie', fz === 0, `${fz}/6 con aviso`); }
  { const ids = ['tormenta-a', 'tormenta-b', 'tormenta-c', 'tormenta-d', 'tormenta-e', 'tormenta-f']; const t0 = now - 20 * H;
   const Gs = ids.map(id => A.analizar(A.generar({id, desde, hasta: now, step, casos: [{tipo: 'enfermo', t0, sube_h: 2, dur_h: 12, caida: 0.55}]}), {})); const herd = A.rebano(Gs);
   const Es = Gs.map(G => A.reglas(G, {rebano: herd})); const n = Es.filter(E => E.some(x => x.tipo === 'actividadBaja' && x.t0 >= t0 - H)).length;
   ok('Temporal: baja la actividad de todo el rebaño a la vez y no se avisa animal por animal', n === 0, `${n}/6 con aviso`); }
  return res;
 };
 return A;
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ALG;
if (typeof window === 'undefined' || !window.C) return;
C.saludAlg = ALG;


const D = () => C.db.data, esc = C.esc, H = 3.6e6, DIA = 864e5, STEP = 6e5, VENT_D = 14, WARM_D = 5;
const an = id => C.db.get('animales', id);
const fin = Number.isFinite;
const f1 = x => fin(x) ? C.fmt(x, 1) : '—';
const sg = x => fin(x) ? (x > 0.04 ? '+' : x < -0.04 ? '−' : '') + C.fmt(Math.abs(x), 1) : '—';
const pct = x => fin(x) ? Math.round(x * 100) + ' %' : '—';
const NIV = {b: 'Urgente', w: 'Aviso', i: 'Información', ok: 'Normal', x: 'Sin clip'};
const ORD_N = {b: 0, w: 1, i: 2, ok: 3, x: 4};
const ORD_T = {caido: 0, sinSenal: 1, actividadBaja: 2, temperatura: 3, preparto: 4, clipCaido: 5, celo: 6, bateria: 7};
const TIPO_CLS = {caido: 'b', actividadBaja: 'w', temperatura: 'w', preparto: 'v', celo: 'i', clipCaido: 'm', sinSenal: 'm', bateria: 'm'};
const cfgAlg = () => ({...ALG.CFG, ...((D().salud_cfg || {}).alg || {})});
const hora = ms => ms ? new Date(ms).toLocaleString('es-ES', {weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}) : '—';
const horaC = ms => ms ? new Date(ms).toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'}) : '—';
const durTxt = ms => ALG.dur(ms / H);
const clipDe = aid => C.clips?.de ? C.clips.de(aid) : null;


const ambCache = new Map();
const ambHora = k => { if (ambCache.has(k)) return ambCache.get(k); let v = null; try { const m = C.clima?.now?.(null, k * H + H / 2); if (m && fin(m.temp)) v = m.temp; } catch (e) {} if (v == null) v = ALG.ambSint(k * H + H / 2); ambCache.set(k, v); return v; };
const ambAt = ms => { const x = ms / H - 0.5, k = Math.floor(x), w = x - k; return ambHora(k) * (1 - w) + ambHora(k + 1) * w; };
let AMF = {k: null, d0: 0, a: null};
const ambRapido = (desde, hasta) => { const k = desde + ':' + hasta; if (AMF.k !== k) { const n = Math.round((hasta - desde) / STEP) + 1, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = ambAt(desde + i * STEP); AMF = {k, d0: desde, a}; }
 const {d0, a} = AMF; return ms => { const i = Math.round((ms - d0) / STEP); return i >= 0 && i < a.length ? a[i] : ambAt(ms); }; };


const cobDe = a => a?.zona === 'zon_otros' ? 0.86 : 0.97;
const orbitaDe = a => { const P = (D().puntos || []).filter(p => p.tipo === 'orbita'); if (!P.length) return null; if (a?.zona === 'zon_otros') return P.find(p => p.zona === 'zon_otros') || P[0];
 const pos = a?.pos; if (!pos) return P[0]; let best = null, bd = 1e12; P.filter(p => fin(p.lat)).forEach(p => { const d = C.geo.dist(pos, [p.lon, p.lat]); if (d < bd) { bd = d; best = p; } }); return best || P[0]; };


const fppDe = a => { if (!a || a.estado_rep !== 'Gestante') return null; let last = null;
 (D().reproduccion || []).forEach(r => { if (r.animal === a.id && ['IA', 'Monta natural', 'Parto', 'Aborto', 'Diagnóstico gestación (-)'].includes(r.tipo) && (!last || r.fecha > last.fecha)) last = r; });
 if (last && (last.tipo === 'IA' || last.tipo === 'Monta natural')) return Date.parse(C.addDays(last.fecha, 283) + 'T12:00:00'); return a.fpp ? Date.parse(a.fpp + 'T12:00:00') : null; };
const celoPosible = a => a && a.sexo === 'H' && /Vaca|Novilla/.test(a.categoria || '') && !['Gestante', 'Parida (puerperio)', 'Desvieje'].includes(a.estado_rep);


const casosDe = aid => { const S = D().salud || {}, A0 = S.ancla, caso = (S.casos || {})[aid]; if (!A0 || !caso) return [];
 return ({neumonia: [{tipo: 'enfermo', t0: A0 - 30 * H, sube_h: 6, dur_h: 90, caida: 0.6}, {tipo: 'fiebre', t0: A0 - 20 * H, sube_h: 4, dur_h: 80, pico: 1.9, act: 0}],
  fiebre_inicio: [{tipo: 'fiebre', t0: A0 - 8 * H, sube_h: 2.5, dur_h: 70, baja_h: 18, pico: 1.8, act: 0.2}],
  pododermatitis: [{tipo: 'cojera', t0: A0 - 80 * H, sube_h: 4, dur_h: 26, baja_h: 16, caida: 0.55}, {tipo: 'fiebre', t0: A0 - 74 * H, sube_h: 4, dur_h: 14, baja_h: 16, pico: 1.6}],
  preparto: [{tipo: 'preparto', t0: A0 - 10 * H, dur_h: 24}], celo: [{tipo: 'celo', t0: A0 - 6 * H, dur_h: 14}],
  caido: [{tipo: 'caido', t0: A0 - 3.5 * H}], sinSenal: [{tipo: 'sinSenal', t0: A0 - 15 * H}], clipCaido: [{tipo: 'clipCaido', t0: A0 - 9 * H}]}[caso]) || []; };



let EST = {k: null}, LAST = null, JOB = null;
const GC = new Map();
const SYNC_MAX = 6, SLICE_MS = 24;
const firma = () => { const d = D(); return [(d.salud_cfg || {}).rev || 0, d.clips_rev || 0, (d.reproduccion || []).length, (d.animales || []).filter(a => a.estado === 'baja').length, (d.animales || []).length, d.salud?.ancla, JSON.stringify(d.salud?.casos || {}).length].join('|'); };
const filasBase = (d, kNow, cfg, ambF) => { const act = (d.animales || []).filter(a => a.estado !== 'baja'); const rev = (d.salud_cfg || {}).rev || 0, anc = d.salud?.ancla || 0, casos = d.salud?.casos || {};
 return act.map(a => { const c = clipDe(a.id); if (!c) return {a, clip: null}; const ctx = {cfg, fpp: fppDe(a), celo: celoPosible(a)}; const cob = casos[a.id] && casos[a.id] !== 'sinSenal' ? 0.99 : cobDe(a);
  const gk = [kNow, rev, c.id, casos[a.id] || '', c.instalado, ctx.fpp || 0, ctx.celo ? 1 : 0, anc, cob].join('|'); return {a, clip: c, ctx, cob, gk, ambF}; }); };
const serieDe = (r, desde, hasta) => { const S = ALG.generar({id: r.a.id, desde, hasta, step: STEP, casos: casosDe(r.a.id), amb: r.ambF, cobertura: r.cob, memoria_h: 72, instalado: Date.parse(r.clip.instalado + 'T09:00:00')});
 const G = ALG.analizar(S, r.ctx); GC.set(r.a.id, {k: r.gk, S, G}); return G; };
const vacio = (d, parcial, prog) => ({k: null, parcial: !!parcial, prog: prog || 0, estados: [], alertas: [], porId: {}, conClip: (d?.clips || []).filter(c => c.estado === 'en_animal').length, animales: (d?.animales || []).filter(a => a.estado !== 'baja').length});
const MC = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null, COLA = []; if (MC) MC.port1.onmessage = () => { const f = COLA.shift(); if (f) f(); };
const ceder = f => { if (MC) { COLA.push(f); MC.port2.postMessage(0); } else setTimeout(f, 0); };
const ESPERAN = [];
const avisarListo = () => { while (ESPERAN.length) { try { ESPERAN.shift()(); } catch (e) { console.error(e); } } };
const lanzar = (d, kNow, faltan, desde, hasta) => {
 if (JOB && JOB.kNow === kNow) return; const casos = d.salud?.casos || {}; const job = JOB = {kNow, n: faltan.length, hechos: 0, t0: Date.now(), cola: faltan.slice().sort((x, y) => (casos[y.a.id] ? 1 : 0) - (casos[x.a.id] ? 1 : 0))};
 const paso = () => { if (JOB !== job) return; const t = performance.now();
  while (job.cola.length && performance.now() - t < SLICE_MS) { const r = job.cola.shift(); try { serieDe(r, desde, hasta); } catch (e) { console.error('salud', e); } job.hechos++; }
  job.max = Math.max(job.max || 0, performance.now() - t); job.trozos = (job.trozos || 0) + 1;
  if (job.cola.length) { ceder(paso); return; }
  JOB = null; job.ms = Date.now() - job.t0; EST.k = null; try { const f0 = performance.now(); calcular(); EST.msFondo = job.ms; EST.fondo = {trozos: job.trozos, max_ms: Math.round(job.max), final_ms: Math.round(performance.now() - f0)}; } catch (e) { console.error('salud', e); }
  C.bus?.emit('salud-listo', {ms: job.ms, n: job.n}); avisarListo();
  if (typeof location !== 'undefined' && /^#salud(\/|$)/.test(location.hash || '') && !(C.$ && C.$('#modal.on'))) { const m = C.mods.salud; if (m?._pendRender) { m._pendRender = false; C.render(); } } };
 ceder(paso); };
const calcular = (force) => {
 const d = D(); if (!d || !d.clips) return vacio(d);
 const kNow = Math.floor(Date.now() / STEP), key = kNow + '#' + firma(); if (!force && EST.k === key) return EST;
 const t0 = Date.now(); const cfg = cfgAlg(), hasta = kNow * STEP, desde = hasta - (VENT_D + WARM_D) * DIA + STEP;
 const filas = filasBase(d, kNow, cfg, ambRapido(desde, hasta));
 const faltan = filas.filter(r => r.clip && GC.get(r.a.id)?.k !== r.gk);
 if (faltan.length > SYNC_MAX && force !== 'sync') { lanzar(d, kNow, faltan, desde, hasta); const C0 = LAST || vacio(d, true, JOB ? JOB.hechos / JOB.n : 0); if (!LAST) C0.prog = JOB ? JOB.hechos / JOB.n : 0; C0.calculando = true; return C0; }
 faltan.forEach(r => serieDe(r, desde, hasta));
 filas.forEach(r => { if (r.clip) { const c = GC.get(r.a.id); r.S = c.S; r.G = c.G; } });
 if (GC.size > filas.length + 20) { const vivos = new Set(filas.map(r => r.a.id)); [...GC.keys()].forEach(k => { if (!vivos.has(k)) GC.delete(k); }); }
 const p2 = performance.now(); const herd = ALG.rebano(filas.filter(f => f.G).map(f => f.G)); const desdeVista = hasta - VENT_D * DIA;
 filas.forEach(f => { if (!f.G) return; f.E = ALG.reglas(f.G, {...f.ctx, rebano: herd}).filter(e => e.activo || (e.t1 ?? hasta) >= desdeVista); f.q = ALG.ahora(f.G);
  const n24 = Math.round(DIA / STEP), n7 = 7 * n24; let r24 = 0, r7 = 0, e24 = 0, e7 = 0, c7 = 0; const inst = Date.parse(f.clip.instalado + 'T09:00:00');
  for (let i = Math.max(0, f.G.n - n7); i < f.G.n; i++) { if (f.G.t0 + i * STEP < inst) continue; const ok = fin(f.G.act[i]); e7++; if (ok) r7++; if (f.G.cont?.[i]) c7++; if (i >= f.G.n - n24) { e24++; if (ok) r24++; } }
  f.rec24 = e24 ? r24 / e24 : null; f.rec7 = e7 ? r7 / e7 : null; f.dir7 = e7 ? c7 / e7 : null; f.orbita = orbitaDe(f.a); });
 const p3 = performance.now();

 const porZona = {}; filas.forEach(f => { if (!f.G) return; const z = f.a.zona || '—'; (porZona[z] ||= {n: 0, mudos: 0}).n++; if ((f.q.sin_h ?? 0) >= cfg.sin_senal_h) porZona[z].mudos++; });
 const EV = d.salud_eventos ||= []; let cambio = false; const alertas = [];
 const casa = (f, e) => EV.find(x => x.animal === f.a.id && x.tipo === e.tipo && x.det_t0 != null && Math.abs(x.det_t0 - e.t0) < 6 * H) || EV.find(x => x.animal === f.a.id && x.tipo === e.tipo && x.estado !== 'resuelta' && x.origen === 'algoritmo' && !x.det_fin);
 filas.forEach(f => { if (!f.G) return; f.alertas = []; const nm = f.a.nombre || f.a.crotal || 'Animal';
  f.E.forEach(e => { const ev = casa(f, e);
   if (e.activo) { if (ev && ev.estado === 'resuelta' && ev.det_t0 != null && Math.abs(ev.det_t0 - e.t0) < 6 * H) { e.descartado = ev.id; return; }
    let x = ev; if (!x) { x = {id: C.uid('sev'), animal: f.a.id, tipo: e.tipo, nivel: e.nivel, estado: 'abierta', t0: new Date(e.t0).toISOString(), det_t0: e.t0, titulo: ALG.TIPOS[e.tipo], notas: [], tratamiento: null, origen: 'algoritmo', creado: C.now()}; EV.unshift(x); cambio = true; }
    else if (x.nivel !== e.nivel || x.det_fin) { x.nivel = e.nivel; delete x.det_fin; cambio = true; }
    let texto = ALG.texto(e, f.G, nm, hasta);
    if (e.tipo === 'sinSenal') { const z = porZona[f.a.zona || '—'] || {n: 1, mudos: 1}, grupo = z.n > 3 && (z.mudos - 1) / (z.n - 1) >= 0.25; e.grupo = grupo;
     texto += grupo ? `; tampoco se oye a parte de su grupo (${z.mudos} de ${z.n}): probablemente fuera de cobertura` : `; el resto de su grupo sí se oye (${z.n - z.mudos} de ${z.n}): puede haberse apartado a una zona sin cobertura o haber perdido el clip`;
     texto += `. Última zona: ${C.cercas?.zc ? C.cercas.zc(f.a.zona) : (C.db.get('zonas', f.a.zona)?.nombre || '—')}`; }
    const al = {animal: f.a.id, nombre: nm, tipo: e.tipo, nivel: e.nivel, texto, ruta: '#salud/animal/' + f.a.id, desde: e.t0, ev: x.id, estado: x.estado, e};
    f.alertas.push(al); alertas.push(al); }
   else if (ev && ev.origen === 'algoritmo' && !ev.det_fin && e.t1) { ev.det_fin = new Date(e.t1).toISOString(); cambio = true; } });
  const b = C.clips.bateria(f.clip); if (b < C.clips.CFG.baja) { const al = {animal: f.a.id, nombre: nm, tipo: 'bateria', nivel: b < C.clips.CFG.critica ? 'w' : 'i', texto: `${nm}: batería del clip ${f.clip.num} al ${Math.round(b)} %`, ruta: '#salud/clips', desde: null}; f.alertas.push(al); alertas.push(al); }
  f.nivel = f.alertas.reduce((m, x) => ORD_N[x.nivel] < ORD_N[m] ? x.nivel : m, 'ok'); });
 filas.forEach(f => { if (!f.G) f.nivel = 'x'; });
 alertas.sort((x, y) => ORD_N[x.nivel] - ORD_N[y.nivel] || ORD_T[x.tipo] - ORD_T[y.tipo] || (x.desde ?? 9e15) - (y.desde ?? 9e15));
 const porId = {}; filas.forEach(f => { porId[f.a.id] = f; });
 LAST = EST = {k: key, ms: Date.now() - t0, tiempos: {reglas: Math.round(p3 - p2), episodios: Math.round(performance.now() - p3)}, ahora: hasta, desde, desdeVista, cfg, estados: filas, porId, alertas, herd, conClip: filas.filter(f => f.clip).length, animales: filas.length};
 if (cambio) C.db.touch();
 setTimeout(sincronizar, 0); avisarListo();
 return EST;
};


let ultFirmaAl = '';
const sincronizar = () => { const E = EST; if (!E.k) return; const d = D();
 if (C.alert && d.alertas) { const keys = new Set();
  E.alertas.filter(a => a.nivel !== 'i' && a.estado !== 'resuelta').forEach(x => { const key = `sal_${x.tipo}_${x.animal}`; keys.add(key); C.alert(key, 'Salud · ' + x.texto, x.nivel, x.animal); });
  d.alertas.forEach(a => { if (a.key?.startsWith('sal_') && a.estado === 'abierta' && !keys.has(a.key)) { a.estado = 'resuelta'; a.cerrada = C.now(); } }); }
 badge(); const fA = E.alertas.map(a => a.tipo + a.animal + a.nivel).join(','); if (fA !== ultFirmaAl) { ultFirmaAl = fA; C.bus?.emit('salud', {alertas: E.alertas, resumen: C.saludResumen()}); } };
const badge = () => { const n = (EST.alertas || []).filter(a => a.nivel !== 'i').length, e = C.$ && typeof document !== 'undefined' && C.$('#nSa'); if (e) { e.hidden = !n; e.textContent = n; e.title = `${n} avisos de salud activos`; } };
if (C.SOP) C.SOP.sal = {titulo: 'Aviso de salud (clip)', pasos: ['Abrir la ficha de salud del animal y mirar su actividad, postura y temperatura de la oreja', 'Ver al animal en persona (o localizarlo en el mapa de prados)', 'Tomar la temperatura rectal si hay duda', 'Avisar al veterinario si se confirma o el animal está decaído; registrar el tratamiento con su receta', 'Marcar el episodio como resuelto cuando se normalice'], acc: ['localizar']};


C.saludResumen = () => { const E = calcular(); const al = E.alertas || []; const n = t => al.filter(a => a.tipo === t).length;
 return {animales: E.animales || 0, conClip: E.conClip || 0, alertas: al.map(a => ({animal: a.animal, nombre: a.nombre, tipo: a.tipo, nivel: a.nivel, texto: a.texto, ruta: a.ruta, desde: a.desde})),
  caidos: n('caido'), actividadBaja: n('actividadBaja'), temperatura: n('temperatura'), partos: n('preparto'), celos: n('celo'), sinSenal: n('sinSenal'), clipCaido: n('clipCaido'), calculando: !!E.calculando}; };

const evDe = id => (D().salud_eventos || []).find(x => x.id === id);
const abiertos = aid => (D().salud_eventos || []).filter(x => x.animal === aid && x.estado !== 'resuelta');
const accionesAPI = {
 visto(aid, nota, por) { const a = an(aid); if (!a) return {ok: false, texto: 'Animal no encontrado'}; const u = por || D().sesion?.usuario || 'usuario';
  a.visto = {t: C.now(), por: u === 'app' ? 'Ganadero (app)' : u}; const L = abiertos(aid); L.forEach(x => { if (x.estado === 'abierta') x.estado = 'en seguimiento'; (x.notas ||= []).push({t: C.now(), txt: 'Visto en persona' + (nota ? ': ' + nota : ''), por: u}); });
  if (!L.length && nota) (a.notas ||= []).push({t: C.now(), txt: 'Visto: ' + nota, por: u}); C.audit('visto', 'animales', aid); EST.k = null; C.db.touch();
  return {ok: true, texto: `${a.nombre || a.crotal}: anotado como visto${L.length ? ` · ${L.length} ${L.length === 1 ? 'aviso' : 'avisos'} en seguimiento` : ''}`}; },
 resolverAuto(aid, tipo, nota, por) { const a = an(aid); if (!a) return {ok: false, texto: 'Animal no encontrado'}; const u = por || D().sesion?.usuario || 'usuario';
  const L = abiertos(aid).filter(x => !tipo || x.tipo === tipo); if (!L.length) return {ok: false, texto: 'No hay avisos abiertos de este animal'};
  L.forEach(x => { x.estado = 'resuelta'; x.t1 = C.now(); (x.notas ||= []).push({t: C.now(), txt: 'Resuelto' + (nota ? ': ' + nota : ''), por: u}); }); C.audit('modificación', 'salud_eventos', aid, 'resuelto'); EST.k = null; C.db.touch();
  return {ok: true, texto: `${L.length} ${L.length === 1 ? 'aviso resuelto' : 'avisos resueltos'} de ${a.nombre || a.crotal}`}; },
 nota(aid, txt, por) { const a = an(aid); if (!a) return {ok: false, texto: 'Animal no encontrado'}; const u = por || D().sesion?.usuario || 'usuario'; const L = abiertos(aid);
  if (L.length) (L[0].notas ||= []).push({t: C.now(), txt, por: u}); else (a.notas ||= []).push({t: C.now(), txt, por: u}); C.audit('nota', 'animales', aid); C.db.touch(); return {ok: true, texto: 'Nota guardada'}; },
};

const serieHoraria = (aid, dias = 7) => { const E = calcular(), f = E.porId?.[aid]; if (!f?.G) return {actividad: [], temp: []}; const G = f.G, per = Math.round(H / G.step), nh = dias * 24, i0 = G.n - nh * per;
 const A = [], T = []; for (let k = 0; k < nh; k++) { let s = 0, sb = 0, st = 0, m = 0; const a0 = i0 + k * per; for (let i = Math.max(0, a0); i < a0 + per && i < G.n; i++) if (fin(G.act[i])) { s += G.act[i]; sb += G.actB[i]; st += G.te[i]; m++; }
  const ts = new Date(G.t0 + a0 * G.step).toISOString(); A.push([ts, m && sb > 0 ? Math.round(Math.min(3, s / sb) * 100) / 100 : null]); T.push([ts, m ? Math.round(st / m * 10) / 10 : null]); } return {actividad: A, temp: T}; };
C.salud = {calcular, sincronizar, estado: id => calcular().porId?.[id] || null, serieHoraria, ...accionesAPI, invalidar: () => { EST.k = null; },
 listo: () => new Promise(res => { const E = calcular(); if (E.k && !E.calculando) res(E); else ESPERAN.push(() => res(EST)); })};

C.clipVisto = a => { const f = EST.porId?.[a?.id]; const u = f?.q?.ultimo; return !!u && Date.now() - u < DIA; };


const sembrarEventos = (d, A0, P) => { const tra = (d.tratamientos || []).find(t => t.id === 'tra_1');
 const nota = (txt, msAtras) => ({t: new Date(A0 - msAtras).toISOString(), txt, por: 'DEMO'}); const out = []; const pod = P.pododermatitis;
 if (pod) out.push({id: 'sev_demo_pod', animal: pod.id, tipo: 'actividadBaja', nivel: 'b', estado: 'en seguimiento', t0: new Date(A0 - 72 * H).toISOString(), det_t0: null, titulo: 'Actividad baja (cojera)', origen: 'usuario', demo: true, creado: new Date(A0 - 70 * H).toISOString(),
  notas: [nota('El clip marcó la actividad a la mitad de lo normal y más tiempo tumbada, con la oreja algo más caliente. Cojea de la mano derecha: pezuña hinchada, caliente y con olor entre las pezuñas.', 70 * H), nota('Visita del veterinario: pododermatitis infecciosa (flemón interdigital). Tratamiento con receta registrado.', 50 * H), nota('La actividad vuelve a su normalidad y apoya mejor. Seguir vigilando la cojera; no puede salir a matadero hasta terminar el tiempo de espera de la carne.', 14 * H)],
  tratamiento: tra ? tra.id : null});
 return out; };
const bajasDemo = (d) => { const z = (d.zonas || []).find(x => x.tipo === 'Prado / pasto');
 return [{id: 'baj_demo1', fecha: C.addDays(C.today(), -214), nombre: 'Vaca (demostración)', categoria: 'Vaca', causa: 'Neumonía; encontrada muerta en el prado', zona: z?.nombre || '', senales: 'probable', nota: 'Según el ganadero, «llevaba un par de días más parada». Con el clip, la actividad baja suele verse uno o dos días antes.', demo: true},
  {id: 'baj_demo2', fecha: C.addDays(C.today(), -97), nombre: 'Ternero (demostración)', categoria: 'Ternero/a (<6 m)', causa: 'Diarrea neonatal', zona: 'Nave', senales: 'quizas', nota: 'Los terneros también llevan clip: un ternero que deja de moverse y de mamar se ve en su actividad, aunque la diarrea avanza deprisa.', demo: true},
  {id: 'baj_demo3', fecha: C.addDays(C.today(), -240), nombre: 'Ternero (demostración)', categoria: 'Ternero/a (<6 m)', causa: 'Parto distócico en el monte; ternero muerto al nacer', zona: 'Otros pastos', senales: 'quizas', nota: 'Con el aviso de parto próximo de la madre (inquietud y separación del grupo) se habría podido bajar a la paridera a tiempo.', demo: true}]; };
C.seedSalud = d => {
 if (!d || !d.animales) return;
 if ((d.salud_v || 0) >= 3 && d.salud?.casos) { if (d.salud?.demo !== false && d.salud?.ancla && Date.now() - d.salud.ancla > 10 * DIA) reiniciarDemo(d, true); setTimeout(() => { try { calcular(); } catch (e) { console.error('salud', e); } }, 700); return; }
 const A0 = Math.floor(Date.now() / STEP) * STEP; d.salud = {ancla: A0, creado: C.now(), demo: true, casos: {}}; d.salud_cfg ||= {alg: {}, eco: {}, rev: 0};
 const act = d.animales.filter(a => a.estado !== 'baja'), vacas = act.filter(a => a.categoria === 'Vaca'), nov = act.filter(a => /^Novilla/.test(a.categoria || ''));
 const usados = new Set(), toma = (nombre, pref, f = () => true) => { const L = [act.find(a => a.nombre === nombre), ...pref, ...vacas].filter(Boolean); const a = L.find(x => !usados.has(x.id) && f(x)); if (a) usados.add(a.id); return a || null; };
 usados.add((d.animales.find(a => a.estado_rep === 'Parida (puerperio)') || {}).id);
 (d.guias || []).filter(g => g.prevista).forEach(g => (g.animales || []).forEach(id => usados.add(id)));
 const tra1 = (d.tratamientos || []).find(t => t.id === 'tra_1'); const P = {};
 P.pododermatitis = tra1 ? an(tra1.animal) || null : null; if (P.pododermatitis) usados.add(P.pododermatitis.id);
 (d.tratamientos || []).forEach(t => usados.add(t.animal));


 P.neumonia = toma('Golondrina', [vacas[5]]); P.fiebre_inicio = toma('Duquesa', [vacas[9]]); P.preparto = toma('Garbosa', [vacas[11]]); P.caido = toma('Marquesa', [vacas[13]]); P.sinSenal = toma('Navarra', [vacas[14]]);
 P.celo = toma('Tostada', [nov[0], nov[1]], a => a.sexo === 'H' && /^Novilla/.test(a.categoria || '')); usados.add((act.find(a => a.nombre === 'Estrella') || {}).id);
 P.clipCaido = toma(null, vacas.filter(a => a.lote === 'casa').slice(6), a => a.lote === 'casa' && a.zona !== 'zon_nave');
 if (P.preparto) { P.preparto.estado_rep = 'Gestante'; const fpp = fppDe(P.preparto); if (!fpp || Math.abs(fpp - Date.now()) > 12 * DIA) (d.reproduccion ||= []).push({id: 'rep_salud_pp', animal: P.preparto.id, fecha: C.addDays(C.today(), -281), tipo: 'Monta natural', detalle: 'Monta natural (demostración de salud)'}); }
 if (P.celo) P.celo.estado_rep = 'Vacía';
 Object.entries(P).forEach(([k, a]) => { if (a) d.salud.casos[a.id] = k; });
 d.salud_eventos = sembrarEventos(d, A0, P); d.salud_bajas = bajasDemo(d); d.salud_v = 3; GC.clear(); EST = {k: null}; LAST = null;
 setTimeout(() => { try { calcular(); } catch (e) { console.error('salud', e); } }, 300);
};
const reiniciarDemo = (d, auto) => { const A0 = Math.floor(Date.now() / STEP) * STEP; d.salud = {...(d.salud || {}), ancla: A0, demo: true, reiniciado: C.now()};
 const P = {}; Object.entries(d.salud.casos || {}).forEach(([id, k]) => { P[k] = an(id); });
 d.salud_eventos = [...sembrarEventos(d, A0, P), ...(d.salud_eventos || []).filter(e => !e.demo && e.origen !== 'algoritmo')];
 (d.alertas || []).forEach(a => { if (a.key?.startsWith('sal_') && a.estado === 'abierta') { a.estado = 'resuelta'; a.cerrada = C.now(); } });
 EST = {k: null}; if (!auto) C.db.touch(); };


C.bus.on('select', s => { if (!s || s.type !== 'animal' || typeof document === 'undefined') return; setTimeout(() => { try { const box = C.$('#insp .ib'); if (!box || C.sel?.id !== s.id) return; C.$$('.sal-insp', box).forEach(x => x.remove());
  const f = calcular().porId?.[s.id]; const div = document.createElement('div'); div.className = 'sal-insp';
  if (!f || !f.clip) div.innerHTML = `<div class="isec">Salud (clip)</div><div class="small muted">${esc(C.clips?.texto(s.id) || 'Sin clip')}. <a href="#salud/animal/${esc(s.id)}">Ver salud</a></div>`;
  else { const q = f.q, al = f.alertas[0];
   div.innerHTML = `<div class="isec">Salud (clip)</div><div class="small"><b style="font-size:15px">${pct(q.act)}</b> de su actividad normal · de pie ${pct(q.pie)} · oreja ${f1(q.temp)} °C (orientativa) · último dato ${C.ago(q.ultimo)}</div>${al ? `<div class="small sal-c-${al.nivel}" style="margin-top:3px">● ${esc(al.texto)}</div>` : '<div class="small sal-c-ok">● Normal</div>'}<a class="btn s" style="margin-top:6px" href="#salud/animal/${esc(s.id)}">Ver su actividad</a>`; }
  box.prepend(div); } catch (e) { console.error(e); } }, 0); });


const CSS = `
.sal-hd{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;margin-bottom:2px}.sal-hd h1{margin:0}
.sal-brand{font-size:11px;color:var(--dim);letter-spacing:.04em;margin-left:auto}
.sal-tabs{align-items:flex-end}.sal-tsep{align-self:center;margin:0 4px 0 12px;font-size:10px;text-transform:uppercase;letter-spacing:.09em;color:var(--dim);white-space:nowrap}
.sal-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px}.sal-kpis .card{padding:10px 12px}
.sal-kpis .v{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.15}.sal-kpis .l{font-size:12px;color:var(--mute)}.sal-kpis .d{font-size:11px;color:var(--dim);margin-top:2px}
.sal-c-b{color:color-mix(in srgb,var(--bad) 78%,var(--ink))}.sal-c-w{color:color-mix(in srgb,var(--warn) 70%,var(--ink))}.sal-c-i{color:color-mix(in srgb,var(--info) 78%,var(--ink))}.sal-c-ok{color:color-mix(in srgb,var(--ok) 70%,var(--ink))}.sal-c-v{color:color-mix(in srgb,var(--vio) 78%,var(--ink))}.sal-c-m,.sal-c-x{color:var(--mute)}
.sal-pill{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;border-radius:10px;font-size:11px;font-weight:650;white-space:nowrap;background:color-mix(in srgb,currentColor 12%,transparent);border:1px solid color-mix(in srgb,currentColor 30%,transparent)}
.sal-filtros{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.sal-chip{border:1px solid var(--line2);background:var(--panel);border-radius:16px;padding:3px 10px;cursor:pointer;font-size:12px;color:var(--ink)}.sal-chip.on{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc);font-weight:650}
.sal-chip b{font-weight:700;margin-left:3px}
.sal-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
.sal-tile{display:flex;flex-direction:column;gap:3px;padding:9px 11px;border:1px solid var(--line);border-left:4px solid var(--ok);border-radius:10px;background:var(--panel);color:var(--ink);text-decoration:none;min-width:0;transition:border-color .15s}
.sal-tile:hover{border-color:var(--acc)}.sal-tile .nm{display:flex;justify-content:space-between;gap:6px;align-items:baseline}.sal-tile .nm b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sal-tile .tv{display:flex;align-items:baseline;gap:8px}.sal-tile .st{font-size:11.5px;line-height:1.3;min-height:30px}
.sal-n-b{border-left-color:var(--bad);background:color-mix(in srgb,var(--bad) 7%,var(--panel))}.sal-n-w{border-left-color:var(--warn);background:color-mix(in srgb,var(--warn) 8%,var(--panel))}.sal-n-i{border-left-color:var(--info)}.sal-n-x{border-left-color:var(--line2);opacity:.85}
.sal-big{font-size:21px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.sal-sp{width:100%;height:34px;display:block}.sal-sp .c{fill:none;stroke:var(--info);stroke-width:1.6;stroke-linejoin:round}.sal-n-b .sal-sp .c{stroke:var(--bad)}.sal-n-w .sal-sp .c{stroke:color-mix(in srgb,var(--warn) 80%,var(--ink))}
.sal-sp .bs{fill:none;stroke:var(--dim);stroke-width:1;stroke-dasharray:2 2}.sal-sp .bd{fill:var(--ok);opacity:.12}
.sal-chw{position:relative}.sal-ch{width:100%;height:auto;display:block;font-size:10.5px;user-select:none;font-family:inherit}
.sal-ch text{fill:var(--mute)}.sal-ch .gr{stroke:var(--line);stroke-width:1}.sal-ch .gr2{stroke:var(--line);stroke-width:1;stroke-dasharray:2 3}
.sal-ch .act{fill:var(--info);opacity:.55}.sal-ch .actb{fill:none;stroke:var(--ink);stroke-width:1.2;stroke-dasharray:4 3;opacity:.6}
.sal-ch .te{fill:none;stroke:var(--acc);stroke-width:2;stroke-linejoin:round}.sal-ch .te.f{stroke:var(--bad)}.sal-ch .pred{fill:none;stroke:color-mix(in srgb,var(--ok) 80%,var(--ink));stroke-width:1.2;stroke-dasharray:6 4}
.sal-ch .band{fill:var(--ok);opacity:.12}.sal-ch .amb{fill:none;stroke:var(--sky,var(--info));stroke-width:1.2;opacity:.8}
.sal-ch .miss{fill:var(--dim);opacity:.13}.sal-ch .eps{opacity:.07}.sal-ch .ept{font-size:10px;font-weight:650}
.sal-ch .vl{stroke:var(--ink);stroke-width:1;opacity:.45}
.sal-ch .k-b{fill:var(--bad)}.sal-ch .k-w{fill:var(--warn)}.sal-ch .k-i{fill:var(--info)}.sal-ch .k-v{fill:var(--vio)}.sal-ch .k-m{fill:var(--dim)}
.sal-tip{position:absolute;top:6px;pointer-events:none;background:var(--panel);color:var(--ink);border:1px solid var(--line2);border-radius:8px;padding:6px 9px;font-size:11.5px;box-shadow:0 4px 14px rgba(0,0,0,.14);white-space:nowrap;z-index:3;line-height:1.45}
.sal-leg{display:flex;gap:14px;flex-wrap:wrap;font-size:11.5px;color:var(--mute);margin-top:6px}.sal-leg span{display:inline-flex;align-items:center;gap:5px}
.sal-leg i{display:inline-block;width:18px;height:3px;border-radius:2px}.sal-leg i.sq{height:10px;width:12px;border-radius:2px}
.sal-seg{display:inline-flex;border:1px solid var(--line2);border-radius:8px;overflow:hidden}.sal-seg button{border:0;border-right:1px solid var(--line2);background:var(--panel);padding:4px 11px;cursor:pointer;color:var(--ink);font-size:12px}.sal-seg button:last-child{border-right:0}.sal-seg button.on{background:var(--acc);color:#14110a;font-weight:650}
.sal-av{border:1px solid var(--line);border-left:5px solid var(--warn);border-radius:10px;padding:11px 13px;background:var(--panel);display:grid;grid-template-columns:1fr auto;gap:6px 14px;margin-bottom:8px}
.sal-av.b{border-left-color:var(--bad)}.sal-av.i{border-left-color:var(--info)}.sal-av .tx{font-size:14px;font-weight:600}.sal-av .qh{font-size:12px;color:var(--mute);grid-column:1/-1}.sal-av .ac{display:flex;gap:6px;flex-wrap:wrap;align-items:flex-start;justify-content:flex-end}
@media (max-width:760px){.sal-av{grid-template-columns:1fr}.sal-av .ac{justify-content:flex-start}}
.sal-note{border:1px dashed var(--line2);border-radius:10px;padding:9px 12px;font-size:12px;color:var(--mute);background:color-mix(in srgb,var(--info) 4%,var(--panel))}
.sal-lab{display:inline-block;font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:0 6px;border-radius:6px;border:1px solid;vertical-align:1px;margin-left:4px}
.sal-lab.h{color:color-mix(in srgb,var(--warn) 70%,var(--ink));border-color:var(--warn)}.sal-lab.d{color:color-mix(in srgb,var(--ok) 70%,var(--ink));border-color:var(--ok)}.sal-lab.o{color:color-mix(in srgb,var(--info) 75%,var(--ink));border-color:var(--info)}
.sal-eco{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}.sal-eco label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--mute);font-weight:600}.sal-eco .in{width:100%}.sal-eco small{font-weight:400;color:var(--dim)}
.sal-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.sal-res .card{padding:10px 12px}.sal-res .v{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
.sal-tl{display:flex;flex-direction:column;gap:0}.sal-tl .it{display:grid;grid-template-columns:92px 1fr;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:12.5px}.sal-tl .it:last-child{border-bottom:0}.sal-tl .tm{color:var(--dim);font-size:11.5px}
.sal-steps{margin:0;padding-left:20px}.sal-steps li{margin:6px 0}.sal-steps b{color:var(--ink)}
.sal-cfg{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}.sal-cfg .row2{display:grid;grid-template-columns:1fr 92px;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)}.sal-cfg .row2:last-child{border-bottom:0}
.sal-cfg .row2 span{font-size:12.5px}.sal-cfg .row2 small{display:block;color:var(--dim);font-size:11px}.sal-cfg .row2 .in{width:100%;text-align:right}.sal-cfg .chg{border-color:var(--acc)!important}
.sal-bat{display:inline-block;width:46px;height:8px;border-radius:4px;background:var(--line);overflow:hidden;vertical-align:middle;margin-right:5px}.sal-bat i{display:block;height:100%}
.sal-insp{margin-bottom:6px}.sal-acts{display:flex;gap:6px;flex-wrap:wrap}
.sal-hdr{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.sal-hdr h2{margin:0;font-size:18px}
`;
const css = () => { if (document.getElementById('sal-css')) return; const s = document.createElement('style'); s.id = 'sal-css'; s.textContent = CSS; document.head.appendChild(s); };
const TABS = [['rebano', 'Rebaño'], ['avisos', 'Avisos de salud'], ['animal', 'Animal'], ['bajas', 'Bajas y prevención'], ['clips', 'Clips y cobertura'], ['ajustes', 'Ajustes del algoritmo']];
const OF = [['tratamientos', 'Tratamientos'], ['recetas', 'Recetas'], ['vacunas', 'Vacunas'], ['saneamiento', 'Saneamiento'], ['reproduccion', 'Reproducción'], ['botiquin', 'Botiquín'], ['bienestar', 'Bienestar'], ['bioseguridad', 'Visitas'], ['plan', 'Plan sanitario']];
const pill = (nivel, txt) => `<span class="sal-pill sal-c-${nivel}">${esc(txt)}</span>`;
const tipoPill = (tipo, nivel) => pill(nivel || TIPO_CLS[tipo] || 'm', ALG.TIPOS[tipo] || tipo);
const catCorta = a => (a.categoria || '').replace(/\s*\(.*\)/, '').replace('Toro reproductor', 'Toro');
const ORIENT = '<span class="sal-lab o" title="La temperatura se mide en la superficie de la oreja y se compensa con la del aire: es menos precisa que una medida interna">orientativa</span>';


const estadoCorto = f => { if (!f.clip) return {n: 'x', t: f.a.crotal ? 'Sin clip: colócale uno' : 'Pendiente de crotal y clip'};
 const al = f.alertas[0]; if (al) return {n: al.nivel, t: al.tipo === 'bateria' ? `Batería del clip ${Math.round(C.clips.bateria(f.clip))} %` : (ALG.TIPOS[al.tipo] || al.tipo) + (al.desde ? ' · ' + durTxt(EST.ahora - al.desde) : '')};
 if (f.q.sin_h >= 1) return {n: 'ok', t: `Normal · último dato ${durTxt(f.q.sin_h * H)} (guarda y envía)`};
 return {n: 'ok', t: f.q.aprendiendo ? 'Normal · aprendiendo su normalidad' : 'Normal'}; };


const spark = f => { const G = f.G; if (!G) return '<svg class="sal-sp"></svg>'; const w = 160, h = 34, n = G.n, per = Math.round(H / G.step), nh = 72, i0 = n - nh * per;
 const c = []; for (let k = 0; k < nh; k++) { let s = 0, sb = 0, m = 0; for (let i = i0 + k * per; i < i0 + (k + 1) * per; i++) { if (i < 0 || !fin(G.act[i])) continue; s += G.act[i]; sb += G.actB[i]; m++; } c.push(m && sb > 0 ? Math.min(2.5, s / sb) : NaN); }
 const lo = 0, hi = 2.5, X = k => (k / (nh - 1) * w).toFixed(1), Y = v => (h - 2 - (v - lo) / (hi - lo) * (h - 4)).toFixed(1);
 let pc = '', pen = false; c.forEach((v, k) => { if (!fin(v)) { pen = false; return; } pc += (pen ? 'L' : 'M') + X(k) + ' ' + Y(v); pen = true; });
 return `<svg class="sal-sp" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><rect class="bd" x="0" y="${Y(1.4)}" width="${w}" height="${(Y(0.6) - Y(1.4)).toFixed(1)}"/><line class="bs" x1="0" x2="${w}" y1="${Y(1)}" y2="${Y(1)}"/><path class="c" d="${pc}"/></svg>`; };


const grafica = (box, f, o) => {
 const G = f.G, cfg = G.cfg, Wd = Math.max(320, Math.round(box.clientWidth || 860)), narrow = Wd < 560;
 const nEp = (f.E || []).filter(e => e.activo).length, padL = 40, padR = 10, padT = 28 + Math.max(0, nEp - 1) * 17, Ha = narrow ? 120 : 150, gap = 22, Hp = 16, Ht = narrow ? 120 : 150, padB = 22;
 const yP = padT + Ha + gap, yT = yP + Hp + gap + 8, Hs = yT + Ht + padB;
 const n = G.n, per = Math.round(H / G.step), nW = Math.min(n, Math.round(o.horas * per)), i0 = n - nW, tt = i => G.t0 + i * G.step, tA = tt(i0), tB = tt(n - 1);
 const X = t => padL + (t - tA) / (tB - tA) * (Wd - padL - padR), P = x => x.toFixed(1);

 const hb = []; let amax = 1; for (let i = i0; i < n; i += per) { let s = 0, m = 0, sb = 0, mb = 0, sp = 0, mp = 0; for (let j = i; j < Math.min(n, i + per); j++) { if (fin(G.act[j])) { s += G.act[j]; m++; } if (fin(G.actB[j])) { sb += G.actB[j]; mb++; } if (fin(G.pie[j])) { sp += G.pie[j]; mp++; } }
  const v = m ? s / m : NaN, vb = mb ? sb / mb : NaN; hb.push([i, v, vb, mp ? sp / mp : NaN]); if (fin(v)) amax = Math.max(amax, v); if (fin(vb)) amax = Math.max(amax, vb); }
 amax *= 1.1; const YA = v => padT + Ha - v / amax * Ha, bw = Math.max(1, (X(tt(Math.min(n - 1, i0 + per))) - X(tt(i0))) - 1);
 const bars = hb.filter(x => fin(x[1])).map(([i, v]) => `<rect class="act" x="${P(X(tt(i)))}" y="${P(YA(v))}" width="${P(bw)}" height="${P(padT + Ha - YA(v))}"/>`).join('');
 let pAB = '', pen = false; hb.forEach(([i, , vb]) => { if (!fin(vb)) { pen = false; return; } pAB += (pen ? 'L' : 'M') + P(X(tt(i) + H / 2)) + ' ' + P(YA(vb)); pen = true; });

 const post = hb.map(([i, , , p]) => fin(p) ? `<rect x="${P(X(tt(i)))}" y="${yP}" width="${P(bw + 1)}" height="${Hp}" style="fill:${p >= 0.5 ? 'var(--ok)' : 'var(--dim)'};opacity:${(0.25 + 0.6 * Math.abs(p - 0.5) * 2).toFixed(2)}"/>` : '').join('');

 let lo = 99, hi = -99; for (let i = i0; i < n; i++) { [G.te[i], G.pred[i], G.amb[i]].forEach(v => { if (fin(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); }
 if (lo > hi) { lo = 0; hi = 30; } lo -= 0.5; hi += 1; const YT = v => yT + (hi - v) / (hi - lo) * Ht;
 const linea = (arr, filt, salto = 1) => { let d = '', pen2 = false; for (let i = i0; i < n; i += salto) { const v = arr[i]; if (!fin(v) || (filt && !filt(i))) { pen2 = false; continue; } d += (pen2 ? 'L' : 'M') + P(X(tt(i))) + ' ' + P(YT(v)); pen2 = true; } return d; };
 const enT = new Uint8Array(n); (f.E || []).forEach(e => { if (e.tipo === 'temperatura') for (let i = e.i0; i <= (e.i1 < 0 ? n - 1 : e.i1); i++) enT[i] = 1; });
 const te1 = new Float32Array(n).fill(NaN); { let s = 0, m = 0; for (let i = 0; i < n; i++) { if (fin(G.te[i])) { s += G.te[i]; m++; } const j = i - per; if (j >= 0 && fin(G.te[j])) { s -= G.te[j]; m--; } if (m > 0 && fin(G.te[i])) te1[i] = s / m; } }
 const sk = o.horas > 200 ? 3 : 1; let band = ''; { const pts = [], ptsB = []; for (let i = i0; i < n; i += sk) if (fin(G.pred[i])) { pts.push(`${P(X(tt(i)))},${P(YT(G.pred[i] + G.banda))}`); ptsB.push(`${P(X(tt(i)))},${P(YT(G.pred[i] - G.banda))}`); } if (pts.length > 1) band = `<polygon class="band" points="${pts.join(' ')} ${ptsB.reverse().join(' ')}"/>`; }
 let miss = ''; { let s = -1; for (let i = Math.max(i0, 0); i <= n; i++) { const m = i < n && !fin(G.act[i]); if (m && s < 0) s = i; if (!m && s >= 0) { if (i - s >= 2) miss += `<rect class="miss" x="${P(X(tt(s)))}" y="${padT}" width="${P(Math.max(1.5, X(tt(i)) - X(tt(s))))}" height="${Hs - padB - padT}"/>`; s = -1; } } }
 const filas = [];
 const eps = (f.E || []).filter(e => (e.t1 ?? tB) >= tA).map(e => { const x0 = X(Math.max(e.t0, tA)), x1 = X(Math.min(e.t1 ?? tB, tB)), k = TIPO_CLS[e.tipo] || 'm', w = Math.max(3, x1 - x0);
  const lbl = (ALG.TIPOS[e.tipo] || e.tipo).split(' (')[0] + (e.activo ? ' (ahora)' : ''), der = x0 > (Wd - padR) * 0.6, tw = lbl.length * 5.6, a0 = der ? x1 - tw : x0, a1 = der ? x1 : x0 + tw;
  let r = filas.findIndex(fl => fl.every(([u, v]) => a1 < u - 4 || a0 > v + 4)); if (r < 0) { r = filas.length; filas.push([]); } filas[r].push([a0, a1]); const dy = r * 17;
  return `<rect class="eps k-${k}" x="${P(x0)}" y="${padT}" width="${P(w)}" height="${Hs - padB - padT}"/><rect class="k-${k}" x="${P(x0)}" y="${padT - 12 - dy}" width="${P(w)}" height="7" rx="3"/>${w > 46 || e.activo ? `<text class="ept" x="${P(der ? x1 : x0 + 2)}" text-anchor="${der ? 'end' : 'start'}" y="${padT - 15 - dy}">${esc(lbl)}</text>` : ''}`; }).join('');
 const st = hi - lo > 12 ? 4 : hi - lo > 6 ? 2 : 1; let yax = ''; for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) yax += `<line class="gr" x1="${padL}" x2="${Wd - padR}" y1="${P(YT(v))}" y2="${P(YT(v))}"/><text x="${padL - 5}" y="${P(YT(v) + 3.5)}" text-anchor="end">${C.fmt(v, 0)}</text>`;
 let xax = ''; { const L0 = ALG.loc(tA).d, L1 = ALG.loc(tB).d, paso = o.horas > 200 ? 2 : 1;
  for (let d = L0; d <= L1 + 1; d++) { const m = ALG.msDe(d, 0); if (m >= tA && m <= tB) { const x = X(m); xax += `<line class="gr" x1="${P(x)}" x2="${P(x)}" y1="${padT}" y2="${yT + Ht}"/>`; }
   const mid = ALG.msDe(d, 12); if (mid >= tA && mid <= tB && (d - L0) % paso === 0) xax += `<text x="${P(X(mid))}" y="${Hs - 6}" text-anchor="middle">${esc(new Date(mid).toLocaleDateString('es-ES', {weekday: 'short', day: 'numeric'}))}</text>`;
   if (o.horas <= 80) [6, 18].forEach(hh => { const m2 = ALG.msDe(d, hh); if (m2 >= tA && m2 <= tB) xax += `<line class="gr2" x1="${P(X(m2))}" x2="${P(X(m2))}" y1="${padT}" y2="${padT + Ha}"/>`; }); } }
 box.innerHTML = `<svg class="sal-ch" viewBox="0 0 ${Wd} ${Hs}" width="${Wd}" height="${Hs}" role="img" aria-label="Actividad, postura y temperatura de ${esc(f.a.nombre || '')}">
  ${xax}${miss}${eps}<text x="${padL}" y="${padT - 2}" style="font-weight:600" dx="4" dy="12">Actividad (barras) y lo normal para ella (trazos)</text>${bars}<path class="actb" d="${pAB}"/><line class="gr" x1="${padL}" x2="${Wd - padR}" y1="${padT + Ha}" y2="${padT + Ha}"/>
  <text x="${padL}" y="${yP - 4}" style="font-weight:600">Postura · verde de pie, gris tumbada</text>${post}
  <text x="${padL}" y="${yT - 6}" style="font-weight:600">Temperatura de la oreja (orientativa) · lo esperado con ese aire · aire</text>${yax}${band}<path class="amb" d="${linea(G.amb, null, sk)}"/><path class="pred" d="${linea(G.pred, null, sk)}"/>
  <path class="te" d="${linea(te1, i => !enT[i], sk)}"/><path class="te f" d="${linea(te1, i => enT[i] || (i > 0 && enT[i - 1]), sk)}"/><text x="4" y="${yT + 10}" style="font-weight:600">°C</text>
  <line class="vl" x1="0" x2="0" y1="${padT}" y2="${yT + Ht}" visibility="hidden"/><rect x="${padL}" y="${padT}" width="${Wd - padL - padR}" height="${yT + Ht - padT}" fill="transparent" class="hov"/></svg><div class="sal-tip" hidden></div>`;
 const svg = C.$('svg', box), vl = C.$('.vl', box), tip = C.$('.sal-tip', box), hov = C.$('.hov', box);
 hov.addEventListener('mousemove', ev => { const r = svg.getBoundingClientRect(), sx = Wd / r.width, x = (ev.clientX - r.left) * sx; const t = tA + (x - padL) / (Wd - padL - padR) * (tB - tA); const i = Math.max(i0, Math.min(n - 1, Math.round((t - G.t0) / G.step)));
  vl.setAttribute('x1', X(tt(i))); vl.setAttribute('x2', X(tt(i))); vl.setAttribute('visibility', 'visible');
  tip.innerHTML = `<b>${esc(hora(tt(i)))}</b><br>Actividad: ${fin(G.actR[i]) ? pct(G.actR[i]) + ' de lo normal (2 h)' : '<i>sin dato</i>'}<br>De pie: ${pct(G.pie2[i])}${fin(G.cam4[i]) && G.cam4[i] > 1.5 ? ` · cambios de postura ×${f1(G.cam4[i])}` : ''}<br>Oreja: <b>${f1(te1[i])} °C</b> · esperada ${f1(G.pred[i])} °C<br>Diferencia: <b>${sg(G.dTs[i])} °C</b> · aire ${f1(G.amb[i])} °C`;
  tip.hidden = false; const px = (X(tt(i)) / sx); tip.style.left = (px > r.width / 2 ? px - tip.offsetWidth - 12 : px + 12) + 'px'; });
 hov.addEventListener('mouseleave', () => { tip.hidden = true; vl.setAttribute('visibility', 'hidden'); });
};
const leyenda = () => `<div class="sal-leg"><span><i class="sq" style="background:var(--info);opacity:.55"></i>Actividad por hora</span><span><i style="border-top:2px dashed var(--ink);height:0;opacity:.6"></i>Lo normal para ella a esa hora</span><span><i class="sq" style="background:var(--ok);opacity:.6"></i>De pie</span><span><i class="sq" style="background:var(--dim);opacity:.6"></i>Tumbada</span><span><i style="background:var(--acc);height:4px"></i>Temperatura de la oreja (media 1 h)</span><span><i style="border-top:2px dashed var(--ok);height:0"></i>Lo esperado con ese aire (± banda)</span><span><i style="background:var(--info)"></i>Aire</span><span><i class="sq" style="background:var(--dim);opacity:.3"></i>Sin datos</span></div>`;


const nuevoEpisodio = (aid, def = {}) => { const a = an(aid); const f = C.form([{k: 'tipo', t: 'Qué le pasa', type: 'select', req: 1, def: def.tipo || 'actividadBaja', opts: [['caido', 'Caída o inmóvil'], ['actividadBaja', 'Actividad baja / decaída'], ['temperatura', 'Fiebre (confirmada con termómetro)'], ['preparto', 'Parto próximo'], ['celo', 'Celo'], ['respiratorio', 'Respiratorio (tos, moco)'], ['cojera', 'Cojera / pezuñas'], ['parto', 'Problema de parto'], ['digestivo', 'Digestivo (diarrea, timpanismo)'], ['clipCaido', 'Clip suelto o perdido'], ['otro', 'Otro']]},
  {k: 'nivel', t: 'Importancia', type: 'select', req: 1, def: def.nivel || 'w', opts: [['b', 'Urgente'], ['w', 'Aviso'], ['i', 'Información']]}, {k: 'nota', t: 'Qué se ha visto o hecho', type: 'textarea', w: 1}]);
 C.modal('Abrir episodio · ' + esc(a?.nombre || ''), f, [{label: 'Cancelar'}, {label: 'Abrir', cls: 'p', fn: () => { const v = f.read(); if (!v) return false;
  (D().salud_eventos ||= []).unshift({id: C.uid('sev'), animal: aid, tipo: v.tipo, nivel: v.nivel, estado: 'abierta', t0: C.now(), titulo: ALG.TIPOS[v.tipo] || v.tipo, notas: v.nota ? [{t: C.now(), txt: v.nota, por: D().sesion?.usuario || 'usuario'}] : [], tratamiento: null, origen: 'usuario', creado: C.now()});
  C.audit('alta', 'salud_eventos', aid); C.db.touch(); C.toast('Episodio abierto', 'ok'); C.render(); }}]); };
const resolver = (aid, evId, tipo) => { const d = D(); let ev = evId ? evDe(evId) : null; const f = C.form([{k: 'nota', t: 'Cómo se ha resuelto (opcional)', type: 'textarea', w: 1}]);
 C.modal('Marcar como resuelto', f, [{label: 'Cancelar'}, {label: 'Resuelto', cls: 'p', fn: () => { const v = f.read() || {};
  const lista = ev ? [ev] : abiertos(aid).filter(x => !tipo || x.tipo === tipo); if (!lista.length) { C.toast('No hay episodios abiertos', 'w'); return; }
  lista.forEach(x => { x.estado = 'resuelta'; x.t1 = C.now(); if (v.nota) (x.notas ||= []).push({t: C.now(), txt: v.nota, por: d.sesion?.usuario || 'usuario'}); });
  C.audit('modificación', 'salud_eventos', aid, 'resuelto'); EST.k = null; C.db.touch(); C.toast('Marcado como resuelto. Si la señal vuelve a aparecer más adelante se abrirá un aviso nuevo.', 'ok'); C.render(); }}]); };
const anotar = evId => { const ev = evDe(evId); if (!ev) return; const f = C.form([{k: 'nota', t: 'Nota', type: 'textarea', w: 1, req: 1}, {k: 'estado', t: 'Estado', type: 'select', def: ev.estado, opts: [['abierta', 'Abierta'], ['en seguimiento', 'En seguimiento'], ['resuelta', 'Resuelta']]}]);
 C.modal('Nota del episodio', f, [{label: 'Cancelar'}, {label: 'Guardar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; (ev.notas ||= []).push({t: C.now(), txt: v.nota, por: D().sesion?.usuario || 'usuario'}); ev.estado = v.estado; if (v.estado === 'resuelta') ev.t1 = C.now(); EST.k = null; C.db.touch(); C.render(); }}]); };
const tratar = (mod, aid) => { const S = C.mods.sanidad; if (!S?.addTrat) { C.toast('El registro de tratamientos no está disponible', 'b'); return; }
 const ev = abiertos(aid)[0]; mod._pend = {animal: aid, ev: ev?.id || null, ids: new Set((D().tratamientos || []).map(t => t.id)), t: Date.now()}; S.addTrat(aid); };
const vincularPendiente = mod => { const p = mod._pend; if (!p) return; if (Date.now() - p.t > 30 * 6e4) { mod._pend = null; return; }
 const nuevo = (D().tratamientos || []).find(t => !p.ids.has(t.id) && t.animal === p.animal); if (!nuevo) return; mod._pend = null;
 let ev = p.ev ? evDe(p.ev) : null; if (!ev) { ev = {id: C.uid('sev'), animal: p.animal, tipo: 'otro', nivel: 'w', estado: 'en seguimiento', t0: C.now(), titulo: 'Tratamiento', notas: [], origen: 'usuario', creado: C.now()}; (D().salud_eventos ||= []).unshift(ev); }
 ev.tratamiento = nuevo.id; ev.estado = 'en seguimiento'; (ev.notas ||= []).push({t: C.now(), txt: `Tratamiento registrado: ${nuevo.medicamento} (receta ${nuevo.receta || '—'})`, por: D().sesion?.usuario || 'usuario'}); C.db.touch(); C.toast('Tratamiento vinculado al episodio · en seguimiento', 'ok'); };
const copiar = (ta) => { const txt = ta.value; const ok = () => C.toast('Texto copiado: péguelo en WhatsApp, SMS o correo', 'ok');
 if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(ok, () => { ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { C.toast('Seleccione el texto y cópielo', 'w'); } });
 else { ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { C.toast('Seleccione el texto y cópielo', 'w'); } } };
const avisarVet = aid => { const f = calcular().porId[aid], a = an(aid); if (!a) return; const d = D(), q = f?.q, al = f?.alertas?.find(x => x.tipo !== 'bateria');
 const tr = (d.tratamientos || []).filter(t => t.animal === aid).sort((x, y) => y.fecha.localeCompare(x.fecha))[0];
 const txt = `Hola. Le escribo desde la explotación «${d.explotacion?.nombre || ''}» (${d.explotacion?.municipio || ''}).
Animal: ${a.nombre || ''} · crotal ${a.crotal || '—'} · ${a.raza || ''} · ${a.categoria || ''} · ${C.edad ? C.edad(a.fnac) : ''}${a.estado_rep ? ' · ' + a.estado_rep : ''}.
${al ? `Aviso del clip CUEVA: ${ALG.TIPOS[al.tipo]}${al.desde ? ' desde hace ' + durTxt(EST.ahora - al.desde) : ''}.` : 'Consulta sobre este animal.'}
${q ? `- Actividad: ${pct(q.act)} de lo normal para ella a estas horas. De pie: ${pct(q.pie)} de las últimas 2 h.
- Temperatura de la oreja (orientativa, compensada con el aire): ${sg(q.dT)} °C sobre lo esperado. Último dato del clip: ${hora(q.ultimo)}.` : '- Sin clip.'}
${tr ? `- Último tratamiento: ${tr.medicamento} (${C.d(tr.fecha)}${tr.motivo ? ', ' + tr.motivo : ''}).` : '- Sin tratamientos recientes registrados.'}
Lo que veo: [escriba aquí: come/rumia, tos o moco, cojera, heces, si el ternero mama, temperatura rectal si la ha tomado…]
¿Puede venir a verla o me indica qué hago? Gracias.`;
 const box = document.createElement('div'); box.innerHTML = `<div class="small muted" style="margin-bottom:6px">CUEVA no envía nada por usted: revise el texto, complételo y cópielo para mandarlo por WhatsApp, SMS o correo.</div><textarea class="in" rows="13" style="width:100%;font:12.5px/1.45 system-ui">${esc(txt)}</textarea>`;
 C.modal('Avisar al veterinario · ' + esc(a.nombre || ''), box, [{label: 'Cerrar'}, {label: '⧉ Copiar texto', cls: 'p', fn: () => { copiar(C.$('textarea', box)); return false; }}]); };
const accClip = (tipo, aid) => { const a = an(aid); if (!a || !C.clips) return;
 if (tipo === 'poner') { const r = C.clips.instalar(aid); C.toast(esc(r.texto), r.ok ? 'ok' : 'w'); if (r.ok) { EST.k = null; C.render(); } return; }
 if (tipo === 'retirar') { const f = C.form([{k: 'motivo', t: 'Motivo', type: 'select', req: 1, opts: ['Salida del animal (destete, venta, matadero)', 'Baja del animal', 'Clip dañado', 'Cambio de batería', 'Otro']}]);
  C.modal('Retirar el clip · ' + esc(a.nombre || a.crotal), f, [{label: 'Cancelar'}, {label: 'Retirar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; const r = C.clips.retirar(aid, v.motivo); C.toast(esc(r.texto), r.ok ? 'ok' : 'w'); EST.k = null; C.render(); }}]); return; }
 if (tipo === 'perdido') { const c = C.clips.de(aid); if (!c) return; if (!confirm(`¿Marcar el clip ${c.num} de ${a.nombre || a.crotal} como perdido? El animal quedará sin clip hasta que le pongas otro.`)) return; const r = C.clips.perdido(c.id, 'Se soltó del crotal'); C.toast(esc(r.texto), 'ok'); EST.k = null; C.render(); } };
const DISP = () => { const X = window.CUEVA_DISP; return X && typeof X === 'object' && Array.isArray(X.equipos) ? X : null; };


C.register('salud', {
 f: 'todos', q: '', rng: 72, _last: null,
 render(el, arg) { this._clean(); css(); vincularPendiente(this);
  const parts = String(arg || 'rebano').split('/'); let tab = parts[0]; const sub = parts.slice(1).join('/') || null;
  if (tab === 'bolos') tab = 'clips';
  const ofi = OF.find(x => x[0] === tab); if (!ofi && !TABS.find(x => x[0] === tab)) tab = 'rebano';
  let E; try { E = calcular(); } catch (e) { console.error(e); E = {estados: [], alertas: [], porId: {}}; }
  if (E.calculando) { this._pendRender = true; this._pg = setInterval(() => { const x = C.$('#salProg'); if (x && JOB) x.textContent = Math.round(JOB.hechos / Math.max(1, JOB.n) * 100) + ' %'; }, 150); }
  const nAv = E.alertas.filter(a => a.nivel !== 'i').length, d = D();
  el.innerHTML = `<div class="sal-hd"><h1 class="pg">Salud del rebaño</h1>${d.salud?.demo !== false ? '<span class="sal-pill sal-c-m" title="Todavía no hay clips reales instalados: las lecturas son simuladas para enseñar cómo funciona">DEMO · lecturas simuladas</span>' : ''}${E.calculando ? '<span class="sal-pill sal-c-i">Actualizando lecturas… <span id="salProg">0 %</span></span>' : ''}<span class="sal-brand">Tecnología CUEVA para la ganadería</span></div>
   <div class="pgsub">Cada animal lleva un <b>clip LoRa sobre su crotal</b>: actividad, postura y temperatura de la oreja, comparadas con <b>lo normal para ese animal</b> a cada hora. Es menos preciso que un bolo, pero vigila a todo el rebaño, terneros incluidos. Los avisos ayudan a llegar antes; <b>no sustituyen al veterinario</b>.</div>
   <div class="tabs sal-tabs">${TABS.map(([k, v]) => `<a href="#salud/${k}${k === 'animal' && this._last ? '/' + this._last : ''}" class="${k === tab ? 'on' : ''}">${v}${k === 'avisos' && nAv ? `<span class="bd">${nAv}</span>` : ''}</a>`).join('')}<span class="sal-tsep">Registros oficiales</span>${OF.map(([k, v]) => `<a href="#salud/${k}" class="${k === tab ? 'on' : ''}">${v}</a>`).join('')}</div><div id="salB"></div>`;
  const b = C.$('#salB', el); badge();
  if (E.parcial && !E.estados.length && !ofi && tab !== 'ajustes') { b.innerHTML = `<div class="card"><h3>Calculando la actividad del rebaño</h3><div class="small muted">${E.conClip} clips · las series de 14 días se calculan en el navegador por partes, sin bloquear la página. Se mostrará en un momento.</div></div>`; return; }
  if (ofi) { const S = C.mods.sanidad; if (S && typeof S[tab] === 'function') { S._off?.(); try { S[tab](b, d); } catch (e) { console.error(e); b.innerHTML = `<div class="card">Error en ${esc(ofi[1])}</div>`; } } else b.innerHTML = '<div class="empty">Registros no disponibles</div>'; return; }
  this['t_' + tab](b, E, sub); },
 _clean() { this._ro?.disconnect(); this._ro = null; this._io?.disconnect(); this._io = null; clearInterval(this._pg); this._pg = null; },
 destroy() { this._clean(); C.mods.sanidad?._off?.(); },


 t_rebano(b, E) { const F = E.estados, al = E.alertas; const n = (...t) => al.filter(a => t.includes(a.tipo)).length;
  const gest = F.filter(f => f.ctx?.fpp && f.ctx.fpp - E.ahora < 14 * DIA && f.ctx.fpp - E.ahora > -7 * DIA).length;
  const k = (v, l, d, c, filt) => `<div class="card" ${filt ? `data-f="${filt}" style="cursor:pointer"` : ''}><div class="v ${c ? 'sal-c-' + c : ''}">${v}</div><div class="l">${l}</div>${d ? `<div class="d">${d}</div>` : ''}</div>`;
  const nAl = al.filter(a => a.nivel !== 'i').length, urg = al.filter(a => a.nivel === 'b').length;
  b.innerHTML = `<div class="sal-kpis">${k(`${E.conClip}<span class="muted" style="font-size:14px"> / ${E.animales}</span>`, 'Animales con clip', E.animales - E.conClip ? `${E.animales - E.conClip} pendiente(s) de crotal o de clip` : 'todo el rebaño, terneros incluidos', '', 'conclip')}
   ${k(nAl, 'Avisos activos', urg ? `${urg} urgentes` : 'ninguno urgente', urg ? 'b' : nAl ? 'w' : 'ok', 'aviso')}${k(n('caido'), 'Caídos o inmóviles', 'tumbados sin moverse', n('caido') ? 'b' : 'ok', 'caido')}
   ${k(n('actividadBaja', 'temperatura'), 'Actividad baja o temperatura', 'posible enfermedad o cojera', n('actividadBaja', 'temperatura') ? 'w' : 'ok', 'enfermo')}
   ${k(n('preparto') + ' · ' + n('celo'), 'Partos próximos · celos', `${gest} gestantes con fecha en ±14 días`, n('preparto') ? 'v' : '', 'repro')}${k(n('sinSenal', 'clipCaido'), 'Sin señal o clip suelto', 'comprobar en persona', n('sinSenal', 'clipCaido') ? 'w' : 'ok', 'sinsenal')}</div>
   <div class="sal-filtros">${[['todos', 'Todos', F.length], ['aviso', 'Con aviso', F.filter(f => f.alertas?.length).length], ['caido', 'Caídos', n('caido')], ['enfermo', 'Actividad / temperatura', n('actividadBaja', 'temperatura')], ['repro', 'Parto o celo', n('preparto', 'celo')], ['sinsenal', 'Sin señal / clip', n('sinSenal', 'clipCaido')], ['conclip', 'Con clip', E.conClip], ['sinclip', 'Sin clip', F.length - E.conClip], ['casa', (C.LOTES?.casa?.corto || 'Lote de casa'), F.filter(f => f.a.lote === 'casa').length], ['otros', (C.LOTES?.otros?.corto || 'Otros pastos'), F.filter(f => f.a.lote === 'otros').length]].map(([kk, l, c]) => `<button class="sal-chip ${this.f === kk ? 'on' : ''}" data-f="${kk}">${l}<b>${c}</b></button>`).join('')}
    <input class="in" id="salQ" placeholder="Buscar nombre o crotal…" value="${esc(this.q)}" style="width:210px;margin-left:auto"><button class="btn s" id="salUp" title="Recalcular">⟳ ${horaC(Date.now())}</button></div>
   <div class="sal-tiles" id="salT"></div>
   <div class="sal-note" style="margin-top:12px">Cada ficha: <b>actividad</b> ahora respecto a lo normal para ese animal a estas horas, temperatura de la oreja ${ORIENT} y la evolución de la actividad en 72 h (franja verde = su rango normal). El clip envía cada pocos minutos a las neuronas Órbita y guarda sus lecturas si pierde la cobertura. <a href="#salud/ajustes">Cómo se calcula</a>.</div>`;
  const has = (f, ...t) => f.alertas?.some(a => t.includes(a.tipo));
  const draw = () => { const q = this.q.toLowerCase(); const flt = {todos: () => true, aviso: f => f.alertas?.length, caido: f => has(f, 'caido'), enfermo: f => has(f, 'actividadBaja', 'temperatura'), repro: f => has(f, 'preparto', 'celo'),
    sinsenal: f => has(f, 'sinSenal', 'clipCaido'), conclip: f => f.clip, sinclip: f => !f.clip, casa: f => f.a.lote === 'casa', otros: f => f.a.lote === 'otros'}[this.f] || (() => true);
   const L = F.filter(flt).filter(f => !q || `${f.a.nombre} ${f.a.crotal}`.toLowerCase().includes(q)).sort((x, y) => ORD_N[x.nivel] - ORD_N[y.nivel] || String(x.a.nombre).localeCompare(String(y.a.nombre)));
   C.$('#salT', b).innerHTML = L.map(f => { const s = estadoCorto(f), q2 = f.q;
    return `<a class="sal-tile sal-n-${s.n}" href="#salud/animal/${esc(f.a.id)}"><div class="nm"><b>${esc(f.a.nombre || 'Sin nombre')}</b><span class="small muted">${esc(catCorta(f.a))} · …${esc((f.a.crotal || '').slice(-4))}</span></div>
     ${f.clip ? `<div class="tv"><span class="sal-big">${pct(q2.act)}</span><span class="small muted" title="Temperatura de la oreja (orientativa)">${f1(q2.temp)} °C</span><span class="small muted" style="margin-left:auto">${C.ago(q2.ultimo)}</span></div><svg class="sal-sp" data-sp="${esc(f.a.id)}"></svg>` : `<div class="small muted" style="padding:8px 0 10px">${f.a.crotal ? 'Sin clip: colócale uno desde «Equipos y cobertura».' : 'Recién nacido: el clip se pone al crotalarlo.'}</div>`}
     <div class="st sal-c-${s.n}">● ${esc(s.t)}</div></a>`; }).join('') || '<div class="empty">Ningún animal con este filtro</div>';
   this._io?.disconnect(); const fill = el2 => { const f2 = E.porId[el2.dataset.sp]; if (f2) el2.outerHTML = spark(f2); };
   if (window.IntersectionObserver) { this._io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { this._io?.unobserve(en.target); fill(en.target); } }), {rootMargin: '200px'}); C.$$('[data-sp]', b).forEach(x => this._io.observe(x)); }
   else C.$$('[data-sp]', b).forEach(fill); };
  draw();
  C.$$('[data-f]', b).forEach(x => x.onclick = () => { this.f = x.dataset.f; C.$$('.sal-chip', b).forEach(c => c.classList.toggle('on', c.dataset.f === this.f)); draw(); });
  C.$('#salQ', b).oninput = e => { this.q = e.target.value; draw(); };
  C.$('#salUp', b).onclick = () => { EST.k = null; C.render(); }; },


 t_animal(b, E, id) { const d = D();
  if (!id || !E.porId[id]) id = (this._last && E.porId[this._last]) ? this._last : (E.alertas[0]?.animal || E.estados.find(f => f.clip)?.a.id);
  const f = E.porId[id]; if (!f) { b.innerHTML = E.calculando ? '<div class="card">Calculando las lecturas…</div>' : '<div class="empty">Sin animales</div>'; return; } this._last = id; const a = f.a;
  const lista = E.estados.slice().sort((x, y) => String(x.a.nombre).localeCompare(String(y.a.nombre))), ix = lista.findIndex(x => x.a.id === id);
  const sel = `<select class="in" id="salSel">${lista.map(x => `<option value="${esc(x.a.id)}" ${x.a.id === id ? 'selected' : ''}>${esc(x.a.nombre || '—')} · ${esc(catCorta(x.a))}${x.clip ? '' : ' (sin clip)'}</option>`).join('')}</select>`;
  const zona = C.cercas?.zc ? C.cercas.zc(a.zona) : (C.db.get('zonas', a.zona)?.nombre || '—');
  const head = `<div class="card" style="margin-bottom:12px"><div class="sal-hdr"><h2>${esc(a.nombre || 'Sin nombre')}</h2><span class="muted">${esc(a.crotal || 'sin crotal')} · ${esc(a.raza || '')} · ${esc(a.categoria || '')} · ${C.edad ? C.edad(a.fnac) : ''}${a.estado_rep ? ' · ' + esc(a.estado_rep) : ''} · ${esc(zona)}</span>
   <span style="margin-left:auto" class="sal-acts"><button class="btn s" id="salPrev" ${ix <= 0 ? 'disabled' : ''}>‹</button>${sel}<button class="btn s" id="salNext" ${ix >= lista.length - 1 ? 'disabled' : ''}>›</button><button class="btn s" id="salSelI" title="Ver ficha en el inspector">Ficha</button></span></div></div>`;
  if (!f.clip) { b.innerHTML = head + `<div class="card"><h3>Sin clip</h3><p class="small">${a.crotal ? 'Este animal no lleva clip, así que CUEVA no ve su actividad ni su posición. Colócale uno sobre el crotal.' : 'Recién nacido sin crotal: el clip se coloca a la vez que el crotal oficial.'}</p><div class="sal-acts">${a.crotal ? '<button class="btn p" id="salNB">＋ Poner clip</button>' : ''}<button class="btn" id="salTr">✚ Registrar tratamiento</button><button class="btn" id="salEp">Abrir episodio</button></div></div>`;
   this._nav(b, lista, ix); const nb = C.$('#salNB', b); if (nb) nb.onclick = () => accClip('poner', id); C.$('#salTr', b).onclick = () => tratar(this, id); C.$('#salEp', b).onclick = () => nuevoEpisodio(id); return; }
  const q = f.q, G = f.G, abiertosA = abiertos(id), al = f.alertas, cfg = cfgAlg(), bat = C.clips.bateria(f.clip), L = C.cercas?.loc ? C.cercas.loc(a, f) : null;
  const kp = (v, l, dd, c) => `<div class="card"><div class="v ${c ? 'sal-c-' + c : ''}">${v}</div><div class="l">${l}</div>${dd ? `<div class="d">${dd}</div>` : ''}</div>`;
  b.innerHTML = head + `<div class="sal-kpis">${kp(pct(q.act), 'Actividad', 'respecto a lo normal para ella (2 h)', fin(q.act) && (q.act < cfg.baja_act || q.act > cfg.celo_act) ? 'w' : '')}
   ${kp(pct(q.pie), 'De pie', 'últimas 2 h', fin(q.pie) && q.pie < cfg.caido_pie ? 'w' : '')}${kp(f1(q.temp) + ' °C', 'Oreja ' + ORIENT, `esperada ${f1(q.pred)} °C con ${f1(q.amb)} °C de aire`, fin(q.dT) && q.dT >= cfg.temp_delta ? 'w' : '')}
   ${kp(sg(q.dT) + ' °C', 'Diferencia con lo esperado', 'media de 2 h', fin(q.dT) && Math.abs(q.dT) >= cfg.temp_delta ? 'w' : 'ok')}${kp(C.ago(q.ultimo), 'Último dato', q.sin_h >= cfg.sin_senal_h ? 'sin señal' : `${esc(f.orbita?.nombre || 'Neurona Órbita')}`, q.sin_h >= cfg.sin_senal_h ? 'b' : '')}
   ${kp(L && L.precision_m ? `±${L.precision_m} m` : '—', 'Posición', L ? (L.fuente === 'titan' ? 'lectura exacta en un punto Titán' : L.fuente === 'fuera_plano' ? 'en otros pastos (fuera del plano)' : 'aproximada por las Órbitas') : '', L?.fuera ? 'b' : '')}
   ${kp(`${Math.round(bat)} %`, 'Batería del clip ' + esc(f.clip.num), `puesto el ${C.d(f.clip.instalado)}`, bat < C.clips.CFG.baja ? 'w' : '')}</div>
   ${al.map(x => `<div class="sal-av ${x.nivel}"><div><div class="tx">${tipoPill(x.tipo, x.nivel)} ${esc(x.texto)}${x.tipo === 'temperatura' ? ' ' + ORIENT : ''}</div></div><div class="ac"><span class="sal-pill sal-c-${x.nivel}">${NIV[x.nivel]}</span></div><div class="qh"><b>Qué hacer:</b> ${esc(ALG.CONSEJO[x.tipo] || '')}</div></div>`).join('')}
   <div class="card sal-acc" style="margin-bottom:12px"><div class="sal-acts"><button class="btn" id="salVisto">👁 Visto en persona</button><button class="btn" id="salEp">Abrir episodio</button><button class="btn" id="salTr">✚ Registrar tratamiento</button><button class="btn sal-acc-vet ${al.some(x => x.nivel === 'b') ? 'p' : ''}" id="salVet">☏ Avisar al veterinario</button>${abiertosA.length ? `<button class="btn" id="salRes">✔ Marcar resuelto (${abiertosA.length})</button>` : ''}
    <span class="sp" style="flex:1"></span><a class="btn s" href="#cercas/ahora/${esc(id)}">📍 Dónde está</a><button class="btn s" id="salRet">Retirar clip</button>${al.some(x => x.tipo === 'clipCaido') ? '<button class="btn s" id="salPer">Clip perdido</button>' : ''}<a class="btn s" href="#trazabilidad/animal/${esc(id)}">Trazabilidad</a></div></div>
   <div class="card"><h3>Actividad, postura y temperatura de la oreja<span class="sp"></span><span class="sal-seg" id="salRng">${[[72, '72 h'], [168, '7 días'], [336, '14 días']].map(([h, l]) => `<button data-h="${h}" class="${this.rng === h ? 'on' : ''}">${l}</button>`).join('')}</span></h3>
    <div class="sal-chw sal-chart" id="salCh"></div>${leyenda()}</div>
   <div class="grid g2" style="margin-top:12px"><div class="card sal-algo"><h3>Cómo se ha calculado para ${esc(a.nombre || 'este animal')}</h3>${this._explica(f, E)}</div><div class="card"><h3>Historia de salud</h3><div class="sal-tl sal-timeline">${this._timeline(f, E)}</div></div></div>`;
  const box = C.$('#salCh', b), dib = () => grafica(box, f, {horas: this.rng}); dib();
  if (window.ResizeObserver) { let w = box.clientWidth, tm; this._ro = new ResizeObserver(() => { if (Math.abs(box.clientWidth - w) < 8) return; w = box.clientWidth; clearTimeout(tm); tm = setTimeout(dib, 120); }); this._ro.observe(box); }
  C.$$('#salRng button', b).forEach(x => x.onclick = () => { this.rng = +x.dataset.h; C.$$('#salRng button', b).forEach(y => y.classList.toggle('on', y === x)); dib(); });
  this._nav(b, lista, ix);
  C.$('#salEp', b).onclick = () => nuevoEpisodio(id, al[0] && al[0].tipo !== 'bateria' ? {tipo: al[0].tipo, nivel: al[0].nivel} : {});
  C.$('#salVisto', b).onclick = () => { const r = C.salud.visto(id); C.toast(esc(r.texto), 'ok'); C.render(); };
  C.$('#salTr', b).onclick = () => tratar(this, id); C.$('#salVet', b).onclick = () => avisarVet(id); const r = C.$('#salRes', b); if (r) r.onclick = () => resolver(id);
  C.$('#salRet', b).onclick = () => accClip('retirar', id); const pe = C.$('#salPer', b); if (pe) pe.onclick = () => accClip('perdido', id);
  C.$$('[data-nota]', b).forEach(x => x.onclick = () => anotar(x.dataset.nota)); C.$$('[data-resev]', b).forEach(x => x.onclick = () => resolver(id, x.dataset.resev)); },
 _nav(b, lista, ix) { const go = i => { if (lista[i]) C.go('salud', 'animal/' + lista[i].a.id); };
  C.$('#salSel', b).onchange = e => C.go('salud', 'animal/' + e.target.value); C.$('#salPrev', b).onclick = () => go(ix - 1); C.$('#salNext', b).onclick = () => go(ix + 1);
  C.$('#salSelI', b).onclick = () => C.select('animal', lista[ix].a.id); },
 _explica(f, E) { const G = f.G, cfg = G.cfg, c = G.coef;
  return `<ol class="sal-steps small"><li><b>Su ritmo:</b> para cada hora del día, lo normal es la mediana de sus ${cfg.base_dias} días anteriores (sin días raros). Así el descanso de la noche y la rumia tumbada a mediodía no se toman por un animal parado.${f.q.aprendiendo ? ' <b>Aún aprendiendo</b> (clip recién puesto).' : ''}</li>
   <li><b>Actividad:</b> lo que se mueve en 2 h frente a lo normal para ella a esas horas. Baja sostenida (menos del ${pct(cfg.baja_act)} durante ${cfg.baja_h} h): posible enfermedad o cojera. Muy alta (más de ×${f1(cfg.celo_act)}): celo en hembras vacías.</li>
   <li><b>Postura:</b> tiempo de pie y cambios de postura. Tumbada y casi sin movimiento ${cfg.caido_h} h: caída o inmóvil (urgente). Muchos cambios y apartada del grupo cerca de la fecha prevista: parto próximo.</li>
   <li><b>Temperatura de la oreja ${ORIENT}:</b> se mide en la superficie y depende mucho del aire. Para ella, la oreja ≈ ${c ? f1(c[0]) : '—'} + ${c ? C.fmt(c[1], 2) : '—'} × aire${c ? ` ${c[2] >= 0 ? '+' : '−'} ${C.fmt(Math.abs(c[2]), 2)} × actividad` : ''} °C (banda normal ±${f1(G.banda)} °C). Solo avisa si queda ${f1(cfg.temp_delta)} °C por encima de lo esperado durante ${cfg.temp_h} h y no le pasa lo mismo a medio rebaño (sol, calor).</li>
   <li><b>Datos:</b> ${f.rec7 != null ? Math.round(f.rec7 * 100) : '—'} % de las lecturas de 7 días recibidas (en cobertura directa el ${f.dir7 != null ? Math.round(f.dir7 * 100) : '—'} % del tiempo; el resto llegó después, guardado en el clip).</li></ol>
   <div class="small muted">La temperatura de la oreja es menos precisa que una medida interna: por eso CUEVA la usa como apoyo y se fija sobre todo en la actividad y la postura, que el clip mide bien en todo el rebaño. <a href="#salud/ajustes">Ajustar umbrales</a></div>`; },
 _timeline(f, E) { const d = D(), id = f.a.id, it = [];
  (f.E || []).forEach(e => it.push({t: e.t0, h: `${tipoPill(e.tipo, e.nivel)} ${e.activo ? '<b>en curso</b> · ' : ''}${esc(e.activo ? ALG.texto(e, f.G, f.a.nombre, E.ahora) : ALG.texto(e, f.G, f.a.nombre))} <span class="muted">(detectado por el clip)</span>`}));
  (d.salud_eventos || []).filter(x => x.animal === id).forEach(x => { const tr = x.tratamiento ? C.db.get('tratamientos', x.tratamiento) : null;
   it.push({t: Date.parse(x.t0), h: `<b>Episodio · ${esc(x.titulo || ALG.TIPOS[x.tipo] || x.tipo)}</b> ${pill(x.estado === 'resuelta' ? 'ok' : x.estado === 'en seguimiento' ? 'i' : 'w', x.estado)}${x.det_fin ? ' <span class="small muted">· la señal ya volvió a la normalidad</span>' : ''}${x.demo ? ' <span class="sal-pill sal-c-m">DEMO</span>' : ''}
    ${(x.notas || []).map(n => `<div class="small" style="margin-top:3px">— ${esc(n.txt)} <span class="muted">(${esc(C.dt(n.t))})</span></div>`).join('')}${tr ? `<div class="small" style="margin-top:3px">✚ Tratamiento: <b>${esc(tr.medicamento)}</b> · receta ${esc(tr.receta || '—')} · ${C.d(tr.fecha)}</div>` : ''}
    <div class="sal-acts" style="margin-top:5px"><button class="btn s" data-nota="${esc(x.id)}">Nota / estado</button>${x.estado !== 'resuelta' ? `<button class="btn s" data-resev="${esc(x.id)}">✔ Resuelto</button>` : ''}</div>`}); });
  (f.a.notas || []).forEach(n => it.push({t: Date.parse(n.t), h: `✎ ${esc(n.txt)} <span class="muted">(${esc(n.por || '')})</span>`}));
  (d.tratamientos || []).filter(t => t.animal === id && !(d.salud_eventos || []).some(x => x.tratamiento === t.id)).forEach(t => it.push({t: Date.parse(t.fecha + 'T12:00:00'), h: `✚ Tratamiento: <b>${esc(t.medicamento)}</b> · ${esc(t.motivo || '')} · receta ${esc(t.receta || '—')}`}));
  (d.reproduccion || []).filter(r => r.animal === id).forEach(r => it.push({t: Date.parse(r.fecha + 'T12:00:00'), h: `♀ ${esc(r.tipo)} · ${esc(r.detalle || '')}${r.tipo === 'IA' || r.tipo === 'Monta natural' ? ` · parto previsto ${C.d(C.addDays(r.fecha, 283))}` : ''}`}));
  (C.clips?.historiaDe ? C.clips.historiaDe(id) : []).forEach(h => it.push({t: Date.parse(h.f + 'T09:00:00'), h: `🏷 ${esc(h.texto)}`}));
  return it.sort((x, y) => y.t - x.t).slice(0, 30).map(x => `<div class="it"><div class="tm">${esc(new Date(x.t).toLocaleDateString('es-ES', {day: '2-digit', month: '2-digit', year: '2-digit'}))}<br>${esc(new Date(x.t).toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'}))}</div><div>${x.h}</div></div>`).join('') || '<div class="empty">Sin historia</div>'; },


 t_avisos(b, E) { const d = D(), al = E.alertas;
  b.innerHTML = `<div class="sal-note" style="margin-bottom:12px">Ordenados por urgencia. Cada aviso dice <b>por qué</b> salta y <b>qué hacer</b>. La temperatura de la oreja es <b>orientativa</b>; la actividad y la postura son las señales principales. Son una ayuda para llegar antes: ante la duda, el veterinario decide. Los avisos urgentes y de aviso aparecen también en «Avisos» de la plataforma.</div>
   <div class="sal-avisos">${al.length ? al.map(x => { const a = an(x.animal);
    return `<div class="sal-av ${x.nivel}"><div><div class="tx">${tipoPill(x.tipo, x.nivel)} ${esc(x.texto)}</div><div class="small muted" style="margin-top:2px">${esc(a?.crotal || '')} · ${esc(catCorta(a || {}))}${x.desde ? ' · desde ' + esc(hora(x.desde)) : ''}${x.estado && x.estado !== 'abierta' ? ' · episodio ' + esc(x.estado) : ''}</div></div>
     <div class="ac"><span class="sal-pill sal-c-${x.nivel}">${NIV[x.nivel]}</span><a class="btn s p" href="${esc(x.ruta)}">Ver ${x.tipo === 'bateria' ? 'clips' : 'animal'}</a>${x.tipo !== 'bateria' ? `<button class="btn s" data-vis="${esc(x.animal)}">👁 Visto</button><button class="btn s" data-vet="${esc(x.animal)}">☏ Veterinario</button><button class="btn s" data-res="${esc(x.animal)}" data-ev="${esc(x.ev || '')}">✔ Resuelto</button>` : ''}</div>
     <div class="qh"><b>Qué hacer:</b> ${esc(ALG.CONSEJO[x.tipo] || '')}</div></div>`; }).join('') : '<div class="card empty">Sin avisos de salud ahora mismo</div>'}</div>
   <div class="card" style="margin-top:14px"><h3>Episodios registrados<span class="sp"></span><select class="in" id="salEst" style="text-transform:none;letter-spacing:0"><option value="">Todos</option><option value="abiertos" selected>Abiertos y en seguimiento</option><option value="resuelta">Resueltos</option></select></h3><div id="salEpT"></div></div>`;
  C.$$('[data-vet]', b).forEach(x => x.onclick = () => avisarVet(x.dataset.vet));
  C.$$('[data-res]', b).forEach(x => x.onclick = () => resolver(x.dataset.res, x.dataset.ev || null));
  C.$$('[data-vis]', b).forEach(x => x.onclick = () => { const r = C.salud.visto(x.dataset.vis); C.toast(esc(r.texto), 'ok'); C.render(); });
  const tabla = () => { const v = C.$('#salEst', b).value; const rows = (d.salud_eventos || []).filter(x => !v || (v === 'abiertos' ? x.estado !== 'resuelta' : x.estado === v)).map(x => ({...x, nombre: an(x.animal)?.nombre || (x.animal ? '—' : 'Rebaño')}));
   const T = C.table(rows, [{k: 't0', t: 'Inicio', f: x => esc(C.dt(x.t0))}, {k: 'nombre', t: 'Animal', f: x => x.animal ? `<a href="#salud/animal/${esc(x.animal)}">${esc(x.nombre)}</a>` : 'Rebaño'}, {k: 'tipo', t: 'Tipo', f: x => tipoPill(x.tipo, x.nivel) + (x.demo ? ' <span class="sal-pill sal-c-m">DEMO</span>' : '')},
    {k: 'estado', t: 'Estado', f: x => pill(x.estado === 'resuelta' ? 'ok' : x.estado === 'en seguimiento' ? 'i' : 'w', x.estado) + (x.det_fin ? '<br><span class="small muted">señal normalizada</span>' : '')}, {k: 'origen', t: 'Origen', f: x => x.origen === 'algoritmo' ? 'Clip' : 'Ganadero'},
    {k: 'notas', t: 'Última nota', f: x => `<span class="small">${esc((x.notas || []).slice(-1)[0]?.txt || '')}</span>`}, {k: 'tratamiento', t: 'Tratamiento', f: x => { const t = x.tratamiento && C.db.get('tratamientos', x.tratamiento); return t ? `<a href="#salud/tratamientos">${esc(t.medicamento)}</a>` : '—'; }},
    {k: 'a', t: '', f: () => '<button class="btn s" data-act="nota">Nota</button>'}], {sort: 't0', onAct: (a, id) => anotar(id)}); const box = C.$('#salEpT', b); box.innerHTML = ''; box.appendChild(T); };
  C.$('#salEst', b).onchange = tabla; tabla(); },


 t_bajas(b, E) { const d = D(), S = d.salud_cfg ||= {alg: {}, eco: {}, rev: 0}, eco = S.eco ||= {};
  const act = (d.animales || []).filter(a => a.estado !== 'baja');
  const def = {cabezas: E.animales || act.length, mort: 7, adultas: 50, detect: 45, salv: 55, detect_t: 30, salv_t: 40, nclips: E.conClip || act.length, partos: 15, horas: 6, menos: 40};
  const V = k => eco[k] ?? def[k];
  const campo = (k, l, u, lab, help) => `<label>${l} ${lab === 'h' ? '<span class="sal-lab h">hipótesis</span>' : lab === 'd' ? '<span class="sal-lab d">dato</span>' : ''}<input class="in" type="number" step="any" data-k="${k}" value="${V(k)}"><small>${u}${help ? ' · ' + help : ''}</small></label>`;
  b.innerHTML = `<div class="grid g2" style="align-items:start"><div class="card sal-eco-card"><h3>Datos y supuestos (edítelos)</h3><div class="sal-eco">
    ${campo('cabezas', 'Animales en la explotación', 'cabezas', eco.cabezas != null ? '' : 'd', 'del censo actual')}${campo('mort', 'Mortalidad anual actual', '% al año', 'd', 'estimación del ganadero: ~7 %')}
    ${campo('adultas', 'Parte de las bajas que son animales adultos', '% de las bajas', 'h', 'el resto son terneros')}${campo('nclips', 'Animales con clip', 'cabezas', eco.nclips != null ? '' : 'd', 'el clip lo lleva todo el rebaño, terneros incluidos')}
    ${campo('detect', 'Bajas de adultos con señales antes', '% de esas bajas', 'h', 'actividad baja, caída o temperatura horas o días antes')}${campo('salv', 'De esas, las que se salvan si se actúa a tiempo', '%', 'h', 'depende de la causa y del tratamiento')}
    ${campo('detect_t', 'Bajas de terneros con señales antes', '%', 'h', 'deja de moverse o de mamar; la diarrea avanza deprisa')}${campo('salv_t', 'De esas, las que se salvan', '%', 'h', '')}
    ${campo('partos', 'Bajas de terneros evitables vigilando el parto', '% de las bajas de terneros', 'h', 'aviso de parto próximo de la madre')}${campo('horas', 'Horas a la semana buscando o revisando animales', 'h/semana', 'h', 'en los prados y en los otros pastos')}
    ${campo('menos', 'Tiempo de búsqueda que se ahorra con la localización y los avisos', '%', 'h', 'se va directo al animal que lo necesita')}</div>
    <div class="tb" style="margin-top:10px"><button class="btn s" id="salEcoR">Valores por defecto</button><span class="small muted">Estimación orientativa en animales y horas; sirve para hablar con el veterinario de qué bajas se pueden prevenir.</span></div></div>
   <div class="card"><h3>Lo que se podría evitar al año</h3><div id="salEcoO"></div></div></div>
   <div class="card" style="margin-top:12px"><h3>Bajas registradas (12 meses)<span class="sp"></span><button class="btn s p" id="salBN">＋ Anotar baja pasada</button></h3><div id="salBT"></div></div>`;
  const out = () => { const N = +V('cabezas') || 0, m = (+V('mort') || 0) / 100, pa = C.clamp((+V('adultas') || 0) / 100, 0, 1), de = (+V('detect') || 0) / 100, sv = (+V('salv') || 0) / 100, dt = (+V('detect_t') || 0) / 100, st = (+V('salv_t') || 0) / 100, nc = +V('nclips') || 0, pp = (+V('partos') || 0) / 100;
   const muertes = N * m, mA = muertes * pa, mT = muertes - mA, cob = N ? Math.min(1, nc / N) : 0, evA = mA * cob * de * sv, evT = mT * Math.min(1, pp + cob * dt * st), ev = evA + evT, hAh = (+V('horas') || 0) * 52 * (+V('menos') || 0) / 100;
   const sens = [30, 45, 60].map(p => [p, mA * cob * p / 100 * sv + evT]);
   const k = (v, l, c) => `<div class="card"><div class="v ${c || ''}">${v}</div><div class="l small muted">${l}</div></div>`;
   C.$('#salEcoO', b).innerHTML = `<div class="sal-res">${k(C.fmt(muertes, 1), `animales que se pierden al año ahora (${C.fmt(N)} × ${C.fmt(m * 100, 1)} %)`)}${k(C.fmt(mA, 1) + ' / ' + C.fmt(mT, 1), 'de ellos, adultos / terneros')}${k(Math.round(cob * 100) + ' %', 'del rebaño con clip (terneros incluidos)')}
    ${k(C.fmt(evA, 1), 'bajas de adultos evitables (detección temprana)', 'sal-c-ok')}${k(C.fmt(evT, 1), 'bajas de terneros evitables (partos vigilados y terneros con clip)', 'sal-c-ok')}${k(C.fmt(ev, 1), 'animales que se podrían salvar al año', 'sal-c-ok')}
    ${k(N ? C.fmt(ev / N * 100, 1) + ' %' : '—', 'mortalidad que se podría evitar', 'sal-c-ok')}${k(C.fmt(hAh) + ' h', 'horas al año que se dejan de buscar animales')}${k('horas a 1–2 días', 'adelanto típico de la actividad baja frente a verlo a simple vista')}</div>
    <table class="t" style="margin-top:10px"><tr><th>Si las bajas de adultos con señales fueran…</th><th class="n">Animales salvados al año</th><th class="n">Mortalidad resultante</th></tr>${sens.map(([p, a2]) => `<tr><td>${p} %</td><td class="n">${C.fmt(a2, 1)}</td><td class="n">${N ? C.fmt((muertes - a2) / N * 100, 1) + ' %' : '—'}</td></tr>`).join('')}</table>
    <div class="sal-note" style="margin-top:10px"><b>Cómo leerlo.</b> <span class="sal-lab d">dato</span> sale de la explotación; <span class="sal-lab h">hipótesis</span> es una suposición razonable que conviene contrastar con el veterinario. El clip ve sobre todo la actividad y la postura (un animal enfermo, cojo o caído se mueve menos o deja de moverse) y la temperatura de la oreja de forma orientativa: detecta algo menos que una medida interna, pero en <b>todo</b> el rebaño, terneros incluidos, y además dice dónde está cada animal. Accidentes y muertes súbitas no se evitan. No incluye otros beneficios: celos detectados, menos animales perdidos en el monte, certificados de pastoreo.</div>`; };
  out();
  C.$$('[data-k]', b).forEach(x => x.oninput = () => { const v = x.value === '' ? null : +x.value; if (v == null || !fin(v)) delete eco[x.dataset.k]; else eco[x.dataset.k] = v; C.db.touch(); out(); });
  C.$('#salEcoR', b).onclick = () => { S.eco = {}; C.db.touch(); C.render(); };
  const hace = C.addDays(C.today(), -365), rows = [...(d.animales || []).filter(a => a.estado === 'baja' && a.baja && /Muerte|Sacrificio/.test(a.baja.tipo || '') && a.baja.fecha >= hace).map(a => ({id: a.id, fecha: a.baja.fecha, nombre: a.nombre, categoria: a.categoria, causa: a.baja.causa || a.baja.tipo, senales: '', origen: 'Registro de bajas'})),
   ...(d.salud_bajas || []).filter(x => x.fecha >= hace).map(x => ({...x, origen: x.demo ? 'DEMO' : 'Anotada en salud'}))].sort((x, y) => y.fecha.localeCompare(x.fecha));
  const meses = []; for (let k = 11; k >= 0; k--) { const m = new Date(); m.setDate(1); m.setMonth(m.getMonth() - k); meses.push(m.toISOString().slice(0, 7)); }
  C.$('#salBT', b).innerHTML = `<table class="t"><tr>${meses.map(m => `<th class="n" style="text-transform:capitalize">${esc(new Date(m + '-15').toLocaleDateString('es-ES', {month: 'short'}))}</th>`).join('')}<th class="n">Total</th></tr><tr>${meses.map(m => { const c = rows.filter(r => r.fecha.startsWith(m)).length; return `<td class="n ${c ? 'sal-c-b' : 'muted'}">${c || '·'}</td>`; }).join('')}<td class="n"><b>${rows.length}</b></td></tr></table>
   <table class="t" style="margin-top:10px"><tr><th>Fecha</th><th>Animal</th><th>Causa</th><th>¿Se habría visto con el clip?</th><th>Origen</th></tr>${rows.map(r => `<tr><td>${C.d(r.fecha)}</td><td>${esc(r.nombre || '')}<br><span class="small muted">${esc(r.categoria || '')}</span></td><td>${esc(r.causa || '')}${r.nota ? `<br><span class="small muted">${esc(r.nota)}</span>` : ''}</td><td>${r.senales === 'probable' ? pill('ok', 'probablemente sí') : r.senales === 'no' ? pill('m', 'no') : r.senales === 'quizas' ? pill('w', 'quizás') : '—'}</td><td class="small">${esc(r.origen)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Sin bajas registradas</td></tr>'}</table>
   <div class="small muted" style="margin-top:6px">Las bajas oficiales se registran en «Animales y equipos» (genera los trámites de comunicación y recogida de cadáveres, y el aviso para recuperar el clip). Aquí puede anotar bajas antiguas para estimar mejor qué parte se habría detectado.</div>`;
  C.$('#salBN', b).onclick = () => { const f = C.form([{k: 'fecha', t: 'Fecha', type: 'date', req: 1}, {k: 'nombre', t: 'Animal', req: 1}, {k: 'categoria', t: 'Categoría', type: 'select', opts: ['Vaca', 'Novilla (12-24 m)', 'Ternero/a (<6 m)', 'Toro reproductor']}, {k: 'causa', t: 'Causa', w: 1}, {k: 'senales', t: '¿Dio señales antes?', type: 'select', opts: [['probable', 'Probablemente sí (estuvo enfermo horas o días)'], ['quizas', 'Quizás'], ['no', 'No (accidente, muerte súbita)']]}]);
   C.modal('Anotar baja pasada', f, [{label: 'Cancelar'}, {label: 'Guardar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; (d.salud_bajas ||= []).push({id: C.uid('baj'), ...v}); C.db.touch(); C.render(); }}]); }; },


 t_clips(b, E) { const d = D(), cfg = cfgAlg(), F = E.estados.filter(f => f.clip), R = C.clips.resumen();
  const r24 = F.filter(f => f.rec24 != null), med24 = r24.length ? r24.reduce((s, f) => s + f.rec24, 0) / r24.length : null, dir = F.filter(f => f.dir7 != null), mdir = dir.length ? dir.reduce((s, f) => s + f.dir7, 0) / dir.length : null;
  const orb = (d.puntos || []).filter(p => p.tipo === 'orbita'), tit = (d.puntos || []).filter(p => p.tipo === 'titan');
  const zonas = {}; F.forEach(f => { const k = C.cercas?.zc ? C.cercas.zc(f.a.zona) : f.a.zona; (zonas[k] ||= []).push(f); });
  const k = (v, l, dd, c) => `<div class="card"><div class="v ${c ? 'sal-c-' + c : ''}">${v}</div><div class="l">${l}</div>${dd ? `<div class="d">${dd}</div>` : ''}</div>`;
  const batBar = p => `<span class="sal-bat"><i style="width:${Math.max(3, p)}%;background:${p < C.clips.CFG.baja ? 'var(--bad)' : p < 40 ? 'var(--warn)' : 'var(--ok)'}"></i></span>${Math.round(p)} %`;
  b.innerHTML = `<div class="sal-kpis">${k(F.length, 'Clips en animales', `${R.porEstado.disponible} disponibles · ${R.porEstado.retirado} por reacondicionar`)}${k(R.bateriaMedia != null ? Math.round(R.bateriaMedia) + ' %' : '—', 'Batería media', 'vida de seis años')}${k(R.bateriaBaja.length, 'Con poca batería', `< ${C.clips.CFG.baja} %`, R.bateriaBaja.length ? 'w' : 'ok')}
   ${k(med24 != null ? Math.round(med24 * 100) + ' %' : '—', 'Lecturas recibidas (24 h)', 'incluye las guardadas en el clip')}${k(mdir != null ? Math.round(mdir * 100) + ' %' : '—', 'Tiempo en cobertura directa', 'media de 7 días')}${k(orb.length + ' + ' + tit.length, 'Neuronas Órbita + puntos Titán', orb.filter(p => p.estado !== 'ok').length ? 'alguna sin señal' : 'todas con señal')}</div>
   <div class="sal-note" style="margin-bottom:12px">El clip va sobre el crotal y su radio sale bien de la oreja: las neuronas Órbita lo oyen a cientos de metros, también en ladera si están en alto. Si un animal se mete en una vaguada sin cobertura, el clip guarda sus lecturas y las envía al volver. Los puntos de lectura Titán (entrada de la nave, pasos y bebederos) dan la lectura exacta al pasar. El inventario completo (retirar, reacondicionar, perdidos) está en <a href="#equipos/clips">Equipos y cobertura</a>. Las cifras de cobertura son <b>estimadas</b> (simulación).</div>
   <div class="card sal-clips"><h3>Clip de cada animal</h3><div id="salBo"></div></div>
   <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Cobertura por prado</h3><table class="t"><tr><th>Prado</th><th class="n">Clips</th><th class="n">Cobertura directa</th><th class="n">Datos recibidos 24 h</th><th>Lectura</th></tr>${Object.entries(zonas).map(([z, L]) => { const cd = L.filter(f => f.dir7 != null), m = cd.length ? cd.reduce((s, f) => s + f.dir7, 0) / cd.length : null, rr = L.filter(f => f.rec24 != null), m2 = rr.length ? rr.reduce((s, f) => s + f.rec24, 0) / rr.length : null;
    return `<tr><td>${esc(z)}</td><td class="n">${L.length}</td><td class="n">${m != null ? Math.round(m * 100) + ' %' : '—'}</td><td class="n">${m2 != null ? Math.round(m2 * 100) + ' %' : '—'}</td><td class="small">${m != null && m < 0.9 ? '<span class="sal-c-w">Cobertura a ratos: el clip guarda y envía después; valorar otra Órbita solar</span>' : 'Correcta'}</td></tr>`; }).join('')}</table></div>
    <div class="card"><h3>Neuronas que oyen a los clips</h3>${orb.length ? `<table class="t"><tr><th>Neurona</th><th>Lugar</th><th class="n">Clips</th><th>Estado</th></tr>${[...orb, ...tit].map(g => `<tr><td>${esc(g.nombre)}</td><td class="small">${esc(C.cercas?.zc ? C.cercas.zc(g.zona) : g.zona || '—')}</td><td class="n">${g.tipo === 'orbita' ? F.filter(f => f.orbita?.id === g.id).length : '—'}</td><td>${g.estado === 'ok' ? pill('ok', 'con señal') : pill('w', g.estado || '—')}</td></tr>`).join('')}</table>` : '<div class="empty">Sin neuronas registradas</div>'}<div class="small muted" style="margin-top:6px">Cada clip se asigna a la Órbita más cercana a su posición. <a href="#equipos/kit">Kit y ampliaciones</a></div></div></div>
   <div class="card sal-cat" style="margin-top:12px"><h3>Dispositivos CUEVA</h3><div id="salCat"></div></div>`;
  const rows = E.estados.map(f => ({id: f.a.id, nombre: f.a.nombre, cat: catCorta(f.a), f}));
  C.$('#salBo', b).appendChild(C.table(rows, [{k: 'nombre', t: 'Animal', f: x => `<a href="#salud/animal/${esc(x.id)}">${esc(x.nombre || '—')}</a><br><span class="small muted">${esc(x.cat)}</span>`},
   {k: 'clip', t: 'Clip', s: x => x.f.clip?.num || '', f: x => x.f.clip ? `<b>${esc(x.f.clip.num)}</b><br><span class="small muted">puesto el ${C.d(x.f.clip.instalado)}${x.f.clip.ciclos > 1 ? ` · ${x.f.clip.ciclos}.º animal` : ''}</span>` : `<span class="muted">${x.f.a.crotal ? 'sin clip' : 'pendiente de crotal'}</span>`},
   {k: 'bat', t: 'Batería', s: x => x.f.clip ? C.clips.bateria(x.f.clip) : 999, f: x => x.f.clip ? batBar(C.clips.bateria(x.f.clip)) : ''}, {k: 'ult', t: 'Último dato', s: x => x.f.q?.ultimo || 0, f: x => x.f.clip ? `${esc(C.ago(x.f.q.ultimo))}<br><span class="small ${x.f.q.sin_h >= cfg.sin_senal_h ? 'sal-c-b' : 'muted'}">${x.f.q.sin_h >= cfg.sin_senal_h ? 'sin señal' : x.f.q.sin_h >= 1 ? 'fuera de cobertura un rato (guarda y envía)' : 'en cobertura'}</span>` : ''},
   {k: 'gw', t: 'Neurona que lo oye', f: x => x.f.orbita ? esc(x.f.orbita.nombre) : '—'},
   {k: 'rec', t: 'Datos 24 h / 7 d', n: 1, s: x => x.f.rec24 ?? -1, f: x => x.f.clip ? `${x.f.rec24 != null ? Math.round(x.f.rec24 * 100) : '—'} % / ${x.f.rec7 != null ? Math.round(x.f.rec7 * 100) : '—'} %` : ''},
   {k: 'a', t: '', f: x => x.f.clip ? '<button class="btn s" data-act="retirar">Retirar</button>' : x.f.a.crotal ? '<button class="btn s p" data-act="poner">＋ Poner clip</button>' : ''}], {sort: 'bat', onAct: (a, id) => accClip(a, id), onRow: id => C.go('salud', 'animal/' + id)}));
  const cat = C.$('#salCat', b), X = DISP();
  if (!X) { cat.innerHTML = '<div class="empty">El catálogo de dispositivos todavía no está disponible.</div>'; return; }
  const cats = X.categorias || [], eq = X.equipos || []; let cur = this._cat || 'clip';
  const txt = v => v == null ? '—' : Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? Object.entries(v).map(([k2, v2]) => `${k2}: ${v2}`).join(' · ') : String(v);
  const drawCat = () => { cat.innerHTML = `${X.arquitectura?.resumen ? `<div class="sal-note" style="margin-bottom:10px"><b>Cómo encaja.</b> ${esc(X.arquitectura.resumen)}</div>` : ''}
    <div class="sal-filtros">${cats.map(c => `<button class="sal-chip ${c.id === cur ? 'on' : ''}" data-c="${esc(c.id)}">${esc(c.icono || '')} ${esc(c.nombre)}</button>`).join('')}</div>
    <div class="small muted" style="margin-bottom:6px">${esc(cats.find(c => c.id === cur)?.que || '')}</div>
    <div class="tw" style="max-height:52vh"><table class="t"><tr><th>Equipo</th><th>Mide</th><th>Radio</th><th>Energía</th><th>Notas</th></tr>${eq.filter(e => e.categoria === cur).map(e => `<tr><td><b>${esc(e.nombre)}</b><br><span class="small muted">Tecnología CUEVA · en desarrollo${e.tamano ? ' · ' + esc(e.tamano) : ''}</span></td><td>${esc(txt(e.mide))}</td><td>${esc(txt(e.radio))}</td><td>${esc(txt(e.bateria))}</td><td>${esc(txt(e.notas))}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Sin equipos</td></tr>'}</table></div>
    <div class="small muted" style="margin-top:6px">${esc(X.estado || 'Prototipo en desarrollo')}. Las características son objetivos de diseño que se validan con el rebaño.</div>`;
   C.$$('[data-c]', cat).forEach(x => x.onclick = () => { cur = this._cat = x.dataset.c; drawCat(); }); };
  drawCat(); },


 t_ajustes(b, E) { const d = D(), S = d.salud_cfg ||= {alg: {}, eco: {}, rev: 0}, cur = cfgAlg();
  b.innerHTML = `<div class="grid g2" style="align-items:start"><div class="card sal-algo"><h3>Cómo funciona la vigilancia con el clip</h3><ol class="sal-steps small">
    <li><b>Medir.</b> El clip, sobre el crotal, mide cada pocos segundos el movimiento de la oreja (pastar, caminar, rumiar), su orientación (de pie o tumbada) y la temperatura de su superficie. Resume cada 10 min y lo envía por radio LoRaWAN a las neuronas Órbita; si no hay cobertura, lo guarda y lo envía después.</li>
    <li><b>Su propia normalidad.</b> Cada animal tiene su ritmo: pasta al amanecer y al atardecer, rumia tumbado a mediodía y descansa de noche. Para cada hora se usa la mediana de sus días anteriores, sin contar días raros.</li>
    <li><b>Comparar.</b> Actividad = lo que se mueve frente a lo normal para él a esa hora. Las reglas piden que la diferencia se mantenga horas (no un rato suelto) y no se apagan hasta que vuelve claramente a lo normal (histéresis).</li>
    <li><b>Temperatura orientativa.</b> La oreja se calienta y se enfría con el aire, el sol y el ejercicio. CUEVA aprende cómo responde la oreja de cada animal a la temperatura del aire (estación de la finca o datos meteorológicos) y solo mira lo que queda por encima de eso. Es menos precisa que una medida interna: por eso es un apoyo, no la señal principal.</li>
    <li><b>Separar causas.</b> Si baja la actividad de casi todo el rebaño a la vez (temporal, calor), es el tiempo y no un animal. Quieto y a la temperatura del aire: el clip se ha soltado. Quieto, tumbado y con la oreja caliente: animal caído. Inquieta y apartada cerca de la fecha prevista: parto.</li>
    <li><b>Sin señal.</b> Si un clip deja de oírse más de ${cur.sin_senal_h} h se avisa, diciendo si calla también parte de su grupo (fuera de cobertura) o solo él (apartado o clip perdido).</li></ol>
    <div id="salEj" class="sal-chw"></div><div class="small muted">Ejemplo calculado en directo con un animal simulado (actividad baja desde ayer): barras = actividad, trazos = lo normal, franja = postura, abajo la oreja frente a lo esperado con ese aire.</div></div>
   <div class="card"><h3>Comprobación del algoritmo<span class="sp"></span><button class="btn s p" id="salTest">▶ Comprobar ahora</button></h3><div id="salTR" class="small muted">Prueba el algoritmo con series simuladas (sanos, descanso nocturno, caída, clip suelto, actividad baja, temperatura, cojera, celo, parto, sin señal, pasto con poca cobertura, día de calor y temporal) y dice si responde como debe.</div>
    <h3 style="margin-top:14px">Demostración</h3><div class="small muted">Las lecturas son simuladas a partir de casos guionizados (una vaca enferma, una temperatura que empieza, una caída, un parto próximo, un celo, una cojera en tratamiento, una vaca sin señal, un clip suelto y un clip con la batería gastada).</div><div class="tb" style="margin-top:8px"><button class="btn s" id="salDemo">↺ Reiniciar la demostración a hoy</button></div>
    <div class="small muted" style="margin-top:8px">Cálculo de todo el rebaño: ${E.ms != null ? C.fmt(E.ms) + ' ms' : '—'}${E.msFondo ? ` (primera vez en segundo plano: ${C.fmt(E.msFondo)} ms)` : ''} · ${E.conClip || 0} clips · ${C.fmt((VENT_D + WARM_D) * 144 * (E.conClip || 0))} intervalos de 10 min generados al vuelo (no se guardan).</div></div></div>
   <div class="card sal-cfg-card" style="margin-top:12px"><h3>Umbrales<span class="sp"></span><button class="btn s" id="salDef">Valores por defecto</button><button class="btn s p" id="salSave">Guardar</button></h3>
    <div class="small muted" style="margin-bottom:8px">Cámbielos con su veterinario: umbrales más sensibles avisan antes pero con más falsas alarmas. Marcados en color los que difieren del valor por defecto.</div>
    <div class="sal-cfg">${ALG.CFG_INFO.map(([g, L]) => `<div class="card" style="padding:10px 12px"><h3>${esc(g)}</h3>${L.map(([k, l, u, h]) => `<div class="row2"><span>${esc(l)} <small>${esc(u)} · ${esc(h)}</small></span><input class="in ${cur[k] !== ALG.CFG[k] ? 'chg' : ''}" type="number" step="any" data-k="${k}" value="${cur[k]}"></div>`).join('')}</div>`).join('')}</div></div>`;
  try { const now = Math.floor(Date.now() / STEP) * STEP, S0 = ALG.generar({id: 'ejemplo-cueva', desde: now - 8 * DIA, hasta: now, step: STEP, casos: [{tipo: 'enfermo', t0: now - 26 * H, sube_h: 5, dur_h: 40, caida: 0.6}]}), G0 = ALG.analizar(S0, {cfg: cur});
   const E0 = ALG.reglas(G0, {cfg: cur}); grafica(C.$('#salEj', b), {a: {nombre: 'Ejemplo'}, G: G0, E: E0}, {horas: 60}); } catch (e) { console.error(e); }
  C.$('#salTest', b).onclick = () => { const t = Date.now(); const R = ALG.autotest(); C.$('#salTR', b).innerHTML = `<table class="t">${R.map(r => `<tr><td>${r.ok ? '<span class="sal-c-ok">✔</span>' : '<span class="sal-c-b">✖</span>'}</td><td>${esc(r.nombre)}<br><span class="small muted">${esc(r.det)}</span></td></tr>`).join('')}</table><div class="small muted" style="margin-top:6px">${R.filter(r => r.ok).length}/${R.length} correctas · ${Date.now() - t} ms</div>`; };
  C.$('#salDemo', b).onclick = () => { if (!confirm('¿Reiniciar la demostración? Los casos simulados se colocan de nuevo en las últimas horas. Sus episodios y notas propios se conservan.')) return; reiniciarDemo(D()); C.toast('Demostración reiniciada', 'ok'); C.render(); };
  C.$('#salDef', b).onclick = () => { S.alg = {}; S.rev = (S.rev || 0) + 1; EST.k = null; C.db.touch(); C.toast('Umbrales por defecto', 'ok'); C.render(); };
  C.$('#salSave', b).onclick = () => { const nv = {}; let mal = 0; C.$$('[data-k]', b).forEach(x => { const v = Number(x.value); if (!fin(v)) { mal++; x.style.borderColor = 'var(--bad)'; return; } if (v !== ALG.CFG[x.dataset.k]) nv[x.dataset.k] = v; });
   if (mal) { C.toast('Revise los valores marcados', 'b'); return; } S.alg = nv; S.rev = (S.rev || 0) + 1; EST.k = null; C.audit('modificación', 'salud_cfg', 'alg', JSON.stringify(nv)); C.db.touch(); C.toast('Umbrales guardados · avisos recalculados', 'ok'); C.render(); }; },
});


let ultK = null; C.bus.on('tick', () => { const k = Math.floor(Date.now() / STEP); if (k === ultK || !D()?.clips) return; ultK = k; try { calcular(); } catch (e) { console.error('salud', e); } });
C.bus.on('clips', () => { EST.k = null; });


C.guia?.add?.([
 {t: 'Ver el estado de salud de todo el rebaño', d: 'Fichas de cada animal con su actividad respecto a lo normal, la temperatura de la oreja (orientativa) y la evolución de 72 h, coloreadas por estado (rojo urgente, naranja aviso).', ruta: '#salud/rebano', sel: '.sal-tiles', k: ['salud', 'rebaño', 'actividad', 'clip', 'estado']},
 {t: 'Animal caído o inmóvil', d: 'Aviso urgente cuando un animal lleva horas tumbado y casi sin moverse (ni siquiera rumiando) con la oreja caliente: puede estar caído, con un parto atascado o muy enfermo.', ruta: '#salud/avisos', sel: '.sal-avisos', k: ['caido', 'caída', 'animal caido', 'inmovil', 'tumbada', 'urgente', 'muerta']},
 {t: 'Actividad baja: posible enfermedad o cojera', d: 'El clip ve cuándo un animal se mueve mucho menos de lo normal durante horas; con la oreja caliente, el aviso es urgente.', ruta: '#salud/rebano', sel: '.sal-filtros', k: ['actividad', 'enfermo', 'cojera', 'cojea', 'decaida', 'fiebre', 'temperatura']},
 {t: 'Filtrar animales caídos, con actividad baja, parto o sin señal', d: 'Botones de filtro y buscador por nombre o crotal en la vista del rebaño.', ruta: '#salud/rebano', sel: '.sal-filtros', k: ['filtro', 'buscar', 'parto', 'celo', 'sin señal']},
 {t: 'Ver la actividad, la postura y la temperatura de un animal', d: 'Gráfica de 72 h, 7 o 14 días: actividad frente a lo normal para ella, tiempo de pie o tumbada, y la oreja frente a lo esperado con ese aire.', ruta: '#salud/animal', sel: '.sal-chart', k: ['actividad', 'postura', 'temperatura', 'gráfica', 'animal', 'oreja']},
 {t: 'Entender por qué salta un aviso', d: 'En la ficha del animal, «Cómo se ha calculado» explica su ritmo normal, la compensación de la temperatura con la del aire y los umbrales usados.', ruta: '#salud/animal', sel: '.sal-algo', k: ['algoritmo', 'explicación', 'orientativa', 'compensada', 'aire']},
 {t: 'Lista de avisos de salud por urgencia', d: 'Qué le pasa a cada animal en palabras sencillas y qué hacer: caído, actividad baja, temperatura orientativa, parto próximo, celo, sin señal, clip suelto, batería.', ruta: '#salud/avisos', sel: '.sal-avisos', k: ['avisos', 'alertas', 'urgente', 'qué hacer']},
 {t: 'Celo y parto próximo', d: 'Celo: mucha más actividad en una hembra vacía. Parto: inquietud (se tumba y se levanta) y separación del grupo cerca de la fecha prevista.', ruta: '#salud/rebano', sel: '.sal-filtros', k: ['celo', 'parto', 'parir', 'inseminar', 'reproducción']},
 {t: 'Avisar al veterinario', d: 'Prepara un mensaje con los datos del animal (actividad, postura, temperatura orientativa, tratamientos) para copiarlo en WhatsApp, SMS o correo. No se envía nada solo.', ruta: '#salud/animal', sel: '.sal-acc-vet', k: ['veterinario', 'mensaje', 'avisar', 'whatsapp']},
 {t: 'Registrar un tratamiento desde un aviso', d: 'Desde la ficha de salud del animal: abre el registro oficial de tratamientos (con receta y tiempos de espera) y lo vincula al episodio.', ruta: '#salud/animal', sel: '.sal-acc', k: ['tratamiento', 'receta', 'medicamento', 'episodio']},
 {t: 'Seguir y cerrar episodios', d: 'Cada aviso abre un episodio con estado (abierto, en seguimiento, resuelto), notas y tratamiento vinculado. «Visto» lo pasa a seguimiento.', ruta: '#salud/avisos', sel: '#salEpT', k: ['episodio', 'seguimiento', 'resuelto', 'notas', 'visto']},
 {t: 'Calcular cuántas bajas se pueden evitar', d: 'Animales que se pierden al año con la mortalidad actual, bajas que se podrían evitar detectando antes (adultos y terneros, todos con clip) y horas ahorradas buscando animales, con datos e hipótesis editables.', ruta: '#salud/bajas', sel: '.sal-eco-card', k: ['bajas', 'mortalidad', 'prevención', 'muertes', 'terneros']},
 {t: 'Revisar clips, baterías y cobertura', d: 'Clip de cada animal, batería, último dato, neurona que lo oye, datos recibidos y prados con cobertura a ratos.', ruta: '#salud/clips', sel: '.sal-clips', k: ['batería', 'cobertura', 'clip', 'clips', 'lorawan', 'señal']},
 {t: 'Sin señal: fuera de cobertura o clip perdido', d: 'Si un clip deja de oírse, el aviso dice si también calla parte de su grupo (fuera de cobertura) o solo él (se ha apartado o ha perdido el clip). Un clip quieto a la temperatura del aire se marca como «clip suelto».', ruta: '#salud/avisos', sel: '.sal-avisos', k: ['sin señal', 'perdido', 'clip perdido', 'cobertura', 'suelto']},
 {t: 'Ver los dispositivos CUEVA', d: 'Clip LoRa, neurona Órbita, neurona Titán, sonda de bebedero, sensor de portera y estación meteorológica: qué mide cada uno y dónde va.', ruta: '#salud/clips', sel: '.sal-cat', k: ['dispositivos', 'equipos', 'clip', 'orbita', 'titan', 'sensor']},
 {t: 'Ajustar los umbrales del algoritmo', d: 'Caída, clip suelto, actividad baja, temperatura, celo, parto y sin señal: valores editables con explicación, y comprobación automática del algoritmo.', ruta: '#salud/ajustes', sel: '.sal-cfg-card', k: ['ajustes', 'umbrales', 'configurar', 'algoritmo', 'comprobar']},
 {t: 'Registros sanitarios oficiales', d: 'Tratamientos y tiempos de espera, recetas, vacunas, saneamiento, reproducción y partos, botiquín, bienestar, visitas y plan sanitario, dentro de Salud del rebaño.', ruta: '#salud/tratamientos', sel: '.sal-tabs', k: ['tratamientos', 'recetas', 'vacunas', 'saneamiento', 'botiquín', 'sanidad', 'libro']},
]);
})();
if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) { const R = module.exports.autotest(); R.forEach(r => console.log((r.ok ? 'OK    ' : 'FALLO ') + r.nombre + (r.det ? ' · ' + r.det : ''))); console.log(`${R.filter(r => r.ok).length}/${R.length} correctas`); if (R.some(r => !r.ok)) process.exitCode = 1; }
