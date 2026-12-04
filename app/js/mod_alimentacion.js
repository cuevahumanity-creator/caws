'use strict';
(() => {

const D = () => C.db.data, esc = C.esc, fmt = C.fmt;
const _sembrados = new WeakSet();
const A = () => { const d = C.db.data; if (d && !(d.alim_v >= 2) && C.seedAlimentacion && !_sembrados.has(d)) { _sembrados.add(d); try { C.seedAlimentacion(d); } catch (e) { console.error('seedAlimentacion', e); } } return d?.alim; };
const HORA = 3.6e6, DIA = 864e5;

const ALIM = {
 pasto_prim: {n: 'Pasto de prado atlántico (primavera, hojoso)', ms: 18, ufl: 0.95, pdi: 98, f: 'INRA 2018 · prado permanente estadio hojoso (P)'},
 pasto_oto: {n: 'Pasto de prado (verano-otoño)', ms: 20, ufl: 0.84, pdi: 85, f: 'INRA 2018 · rebrote verano/otoño (P)'},
 ensilado: {n: 'Hierba ensilada en bolas (presecado)', ms: 35, ufl: 0.80, pdi: 66, f: 'INRA 2018 / FEDNA · ensilado de hierba 30-40 % MS (P)'},
 heno: {n: 'Heno de prado natural (bolas)', ms: 86, ufl: 0.65, pdi: 72, f: 'INRA 2018 / FEDNA · heno de prado 2.º corte (P)'},
 paja: {n: 'Paja de cereal (bolas)', ms: 88, ufl: 0.42, pdi: 44, f: 'INRA 2018 · paja de cereales de invierno (P)'},
 arranque: {n: 'Pienso de arranque para terneros (creep feeding)', ms: 88, ufl: 1.10, pdi: 115, f: 'Ficha técnica tipo del fabricante (DEMO)'},
 supl: {n: 'Suplemento energético para vacas (cereal / pienso de mantenimiento)', ms: 88, ufl: 1.05, pdi: 95, f: 'Ficha técnica tipo del fabricante (DEMO)'},
 materna: {n: 'Leche materna (el ternero mama de su madre)', ms: 12.5, ufl: 2.2, pdi: 260, f: 'INRA 2018 · valor tabulado por kg de MS (P)'},
};

const CURVA = [8, 10, 22, 45, 60, 42, 25, 20, 32, 30, 15, 8];
const CURVA_F = 'Curva típica de prados permanentes de la Cornisa Cantábrica (CIFA Cantabria / SERIDA, ensayos de corte; orden de magnitud 8-12 t MS/ha·año) · P';
const MES_PASTO = [0.2, 0.2, 0.5, 0.9, 1, 1, 1, 1, 1, 0.9, 0.6, 0.3];
const MES_ESTAB = [0.85, 0.85, 0.5, 0.15, 0.05, 0.05, 0.05, 0.05, 0.05, 0.15, 0.5, 0.85];
const INVIERNO = new Set([10, 11, 0, 1, 2]);

const ESTIERCOL_T_ANO = {cria: 11, gestantes: 10, novillas: 6, toros: 12, terneros: 2};
const PURIN_M3_ANO = {cria: 2, gestantes: 2, novillas: 1.2, toros: 2, terneros: 0.4};
const CAMA_KG = {cria: 4, gestantes: 4, novillas: 3, toros: 5, terneros: 1};
const TRACTOR_H = [2.5, 2.5, 2, 1.5, 3, 3, 2, 1.5, 1.5, 1.5, 2, 2.5];
const AGUA_PERFIL = [.25, .25, .25, .25, .25, .4, 1.0, 1.3, 1.4, 1.3, 1.2, 1.3, 1.4, 1.3, 1.2, 1.2, 1.3, 1.4, 1.4, 1.3, 1.2, 1.0, .6, .4];
const AGUA_PM = AGUA_PERFIL.reduce((s, x) => s + x, 0) / 24;
const SUB = 0.4;
const GN0 = {cria: 'Vacas con cría al pie', gestantes: 'Vacas sin cría (gestantes o vacías)', novillas: 'Novillas de reposición', toros: 'Toros', terneros: 'Terneros lactantes (al pie)'};
const GN = k => C.GRUPOS_MANEJO?.[k] || GN0[k] || k;

const LOTES = [
 {id: 'cria', tipo: 'nodriza', pv: 580, pct: 0.021, pasto_max: 1, forraje: 'ensilado', paja: 0, conc: 'supl', silo: 'sil_2', conc_max: 2, corr_g: 100},
 {id: 'gestantes', tipo: 'gestante', pv: 560, pct: 0.018, pasto_max: 1, forraje: 'heno', paja: 0.35, conc: 'supl', silo: 'sil_2', conc_max: 1.5, corr_g: 100},
 {id: 'novillas', tipo: 'recria', pv: 400, gmd: 0.6, pct: 0.024, pasto_max: 1, forraje: 'ensilado', paja: 0, conc: 'supl', silo: 'sil_2', conc_max: 1.5, corr_g: 70},
 {id: 'toros', tipo: 'toro', pv: 900, pct: 0.016, pasto_max: 1, forraje: 'heno', paja: 0, conc: null, conc_max: 0, corr_g: 100},
 {id: 'terneros', tipo: 'ternero', pv: 140, gmd: 1.0, pct: 0.025, pasto_max: 0.7, forraje: 'heno', paja: 0, conc: 'arranque', silo: 'sil_1', conc_max: 2, corr_g: 0},
];
LOTES.forEach(L => { Object.defineProperty(L, 'nombre', {get: () => GN(L.id), enumerable: true}); });

const esTernero = a => /^Ternero/.test(a.categoria || '');
const criasDe = v => { if (C.criasDe) { try { return C.criasDe(v) || []; } catch (e) {} } return v?.crotal ? (D().animales || []).filter(t => t.estado !== 'baja' && esTernero(t) && t.madre === v.crotal) : []; };
const grupoDe = a => { if (C.grupoManejo) { try { const g = C.grupoManejo(a); if (GN0[g]) return g; } catch (e) {} }
 const c = a.categoria || ''; if (/^Toro/.test(c)) return 'toros'; if (esTernero(a)) return 'terneros'; if (/^Novilla|^Añoj/.test(c)) return 'novillas'; return criasDe(a).length ? 'cria' : 'gestantes'; };
const pradoIds = () => new Set((D().zonas || []).filter(z => z.tipo === 'Prado / pasto').map(z => z.id));

const loteDe = (a, prados = pradoIds()) => a.lote === 'casa' || a.lote === 'otros' ? a.lote : (prados.has(a.zona) || a.zona === 'zon_nave' ? 'casa' : 'otros');
const ugm = a => C.ugm ? C.ugm(a) : a.categoria === 'Vaca' || a.categoria === 'Toro reproductor' ? 1 : /^Novilla|^Añoj/.test(a.categoria || '') ? 0.6 : 0.4;
const edadMeses = (a, ms) => a.fnac ? Math.max(0, (ms - Date.parse(a.fnac + 'T12:00:00')) / DIA / 30.4) : 3;

const lmKg = m => C.clamp(m <= 1.5 ? 7.5 + m : 9 - 0.6 * (m - 1.5), 6, 10);

const gestMeses = (a, ms) => { if (a.estado_rep !== 'Gestante') return null; if (a.fpp) { const r = (Date.parse(a.fpp + 'T12:00:00') - ms) / DIA; if (isFinite(r)) return C.clamp((283 - r) / 30.4, 0, 9.5); }
 const s = (D().reproduccion || []).filter(r => r.animal === a.id && (r.tipo === 'IA' || r.tipo === 'Monta natural') && Date.parse(r.fecha) <= ms).map(r => r.fecha).sort().pop();
 return s ? C.clamp((ms - Date.parse(s + 'T12:00:00')) / DIA / 30.4, 0, 9.5) : 4; };

const gestExtra = m => m == null ? [0, 0] : m >= 8 ? [2.6, 205] : m >= 7 ? [1.6, 135] : m >= 6 ? [0.9, 75] : [0, 0];

const W = {
 _k: null,
 build() { if (this._k !== null) return this._k; const K = window.CUEVA_CLIMA; if (!K?.hist?.time) { this._k = false; return false; }
  const last = K.hist.time[K.hist.time.length - 1]; const pi = (K.prev?.time || []).map((t, i) => t > last ? i : -1).filter(i => i >= 0);
  const keys = ['temperature_2m', 'relative_humidity_2m', 'precipitation', 'snowfall', 'soil_moisture_0_to_7cm', 'shortwave_radiation'];
  const o = {t: [...K.hist.time, ...pi.map(i => K.prev.time[i])].map(s => Date.parse(s + ':00'))}; keys.forEach(k => { o[k] = [...(K.hist[k] || []), ...pi.map(i => (K.prev[k] || [])[i])]; });
  o.n = o.t.length; o.normales = K.normales; this._k = o; return o; },
 idx(ms) { const o = this.build(); if (!o || ms < o.t[0] - 2 * HORA || ms > o.t[o.n - 1] + 2 * HORA) return -1; let lo = 0, hi = o.n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (o.t[m] < ms) lo = m + 1; else hi = m; } return lo; },
 hora(ms) { const cc = C.clima; if (cc) { try { const x = typeof cc.now === 'function' ? cc.now(null, ms) : null;   if (x && (x.temp ?? x.t ?? x.temperatura) != null) return {temp: +(x.temp ?? x.t ?? x.temperatura), hr: +(x.hr ?? x.humedad ?? 80), precip: +(x.precip ?? x.lluvia ?? x.p_mm ?? 0), suelo: x.suelo ?? x.suelo_humedad ?? null, nieve: +(x.nieve ?? 0), rad: x.rad ?? x.radiacion ?? null, fuente: 'C.clima'}; } catch (e) {} }
  const i = this.idx(ms); const o = this._k; if (i >= 0) return {temp: o.temperature_2m[i], hr: o.relative_humidity_2m[i], precip: o.precipitation[i] || 0, suelo: o.soil_moisture_0_to_7cm[i], nieve: o.snowfall[i] || 0, rad: o.shortwave_radiation[i], fuente: 'Open-Meteo (copia local)'};
  const nd = o && o.normales; const doy = Math.floor((ms - Date.UTC(new Date(ms).getFullYear(), 0, 0)) / DIA); const nm = nd && nd[String(Math.min(365, Math.max(1, doy)))];
  if (nm) return {temp: nm.tmed, hr: 80, precip: (nm.p_mm || 0) / 24, suelo: null, nieve: 0, rad: null, fuente: 'Normales locales'};
  const m = C.sim?.meteo || {temp: 12, hr: 80, lluvia: 0}; return {temp: m.temp, hr: m.hr, precip: m.lluvia || 0, suelo: null, nieve: 0, rad: null, fuente: 'Simulación'}; },
 ith(ms) { const cc = C.clima; if (cc && typeof cc.ith === 'function') { try { const v = cc.ith(ms); if (isFinite(v)) return +v; } catch (e) {} } const h = this.hora(ms); return (1.8 * h.temp + 32) - (0.55 - 0.0055 * h.hr) * (1.8 * h.temp - 26); },
 dia(ms) {
  const d0 = new Date(ms); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime(); let p = 0, tmin = 99, tmax = -99, sm = 0, nv = 0, n = 0, rad = 0, fuente = '';
  for (let k = 0; k < 24; k++) { const h = this.hora(t0 + k * HORA); p += h.precip || 0; tmin = Math.min(tmin, h.temp); tmax = Math.max(tmax, h.temp); if (h.suelo != null) sm = Math.max(sm, h.suelo); nv += h.nieve || 0; rad += h.rad || 0; n++; fuente = h.fuente; }
  return {fecha: d0.toISOString().slice(0, 10), t0, precip: +p.toFixed(1), tmin, tmax, suelo: sm || null, nieve: nv, rad_wh_m2: rad, fuente}; },
 tmed(ms, dias) { let s = 0, n = 0; for (let k = 0; k < dias * 24; k += 3) { s += this.hora(ms - k * HORA).temp; n++; } return s / n; },
 lluvia(ms0, ms1) { let s = 0; for (let t = ms0; t < ms1; t += HORA) s += this.hora(t).precip || 0; return s; },
};

const geo = s => { const R = s.diametro_m / 2, Hk = R * Math.tan(s.cono_deg * Math.PI / 180), H = Hk + s.cilindro_m;
 const vol = h => h <= 0 ? 0 : h <= Hk ? Math.PI / 3 * Math.pow(R * h / Hk, 2) * h : Math.PI / 3 * R * R * Hk + Math.PI * R * R * Math.min(h - Hk, s.cilindro_m);
 const t = pct => vol(H * C.clamp(pct, 0, 100) / 100) * s.densidad_t_m3; const cap = t(100);
 const pct = tt => { let lo = 0, hi = 100; for (let k = 0; k < 28; k++) { const m = (lo + hi) / 2; if (t(m) < tt) lo = m; else hi = m; } return (lo + hi) / 2; };
 return {R, Hk, H, vol, t, pct, cap, dist: p => +(H + 0.3 - H * p / 100).toFixed(2)}; };
const msUtil = f => f.peso_kg * f.ms_pct / 100 * (1 - f.perdidas_pct / 100);

const aguaKgMS = T => T <= 5 ? 3.5 : T <= 25 ? 3.5 + 0.1 * (T - 5) : 5.5 + 0.35 * Math.min(T - 25, 12);

const mix = (r1, n1, r2, n2) => { if (!n2) return r1; if (!n1) return r2; const o = {...r1}; Object.keys(r1).forEach(k => { if (typeof r1[k] === 'number' && typeof r2[k] === 'number') o[k] = (r1[k] * n1 + r2[k] * n2) / (n1 + n2); }); return o; };

C.alim = {
 ALIM, CURVA, LOTES, W, geo, grupoDe, loteDe, GRUPOS: GN0,
 _st: null, _dirty: true,
 pastoG(z, ms) { const cc = C.clima; if (cc && typeof cc.pasto === 'function') { try { const r = cc.pasto(z.id, ms); const g = typeof r === 'number' ? r : (r?.kg_ms_ha_dia ?? r?.crecimiento ?? r?.g); if (isFinite(g)) return {g: +g, fuente: 'C.clima.pasto (clima real)'}; } catch (e) {} }
  const m = new Date(ms).getMonth(); let g = CURVA[m], f = CURVA_F; if (W.build()) { const t7 = W.tmed(ms, 7); const s = W.hora(ms).suelo; if (t7 < 3) g *= 0.3; else if (t7 < 6) g *= 0.6; if (s != null && s < 0.15) g *= 0.5; f += ` · corregida con T media 7 d (${t7.toFixed(1)} °C)${s != null ? ` y humedad del suelo (${s.toFixed(2)} m³/m³)` : ''}`; }
  return {g, fuente: f}; },
 parcela(zid, ms = A()?.reloj || Date.now()) { const z = C.db.get('zonas', zid); if (!z || z.tipo !== 'Prado / pasto') return null; const ha = (z.sup_m2 || 0) / 1e4; const bio = z.biomasa ?? 60; const pg = this.pastoG(z, ms);
  return {id: z.id, nombre: z.nombre, sigpac: z.sigpac, ha, bio, stock: ha * bio / 100 * 2500, g: pg.g, oferta: pg.g * ha, fuente: pg.fuente, animales: (D().animales || []).filter(a => a.zona === z.id && a.estado !== 'baja').length}; },

 racion(L, fP, ms) { const pv = L.pv, mes = new Date(ms).getMonth(); const past = mes >= 3 && mes <= 5 ? 'pasto_prim' : 'pasto_oto';
  const P = ALIM[past], F = ALIM[L.forraje] || ALIM.heno, Pj = ALIM.paja, LM = ALIM.materna, K = L.conc ? ALIM[L.conc] : null; const pv75 = Math.pow(pv, 0.75);

  const mant = 0.041 * pv75 * (fP > 0.3 ? 1.15 : 1), pdiM = 3.25 * pv75; let ufl, pdi, lmProd = 0, lmMS = 0;
  if (L.tipo === 'nodriza') { lmProd = L.lm_kg ?? 8; ufl = mant + 0.45 * lmProd + (L.gest_ufl || 0); pdi = pdiM + 48 * lmProd + (L.gest_pdi || 0); }
  else if (L.tipo === 'gestante') { ufl = mant + (L.gest_ufl || 0); pdi = pdiM + (L.gest_pdi || 0); }
  else if (L.tipo === 'recria' || L.tipo === 'ternero') { const gmd = L.gmd ?? 0.6; ufl = mant + gmd * (2.2 + 0.0027 * pv); pdi = pdiM + gmd * Math.max(150, 320 - 0.25 * pv); }
  else { ufl = mant; pdi = pdiM; }
  let I = (L.pct || 0.02) * pv; if (L.tipo === 'ternero') { lmMS = (L.lm_kg ?? 7) * LM.ms / 100; I = Math.max(0.5, I - lmMS); }
  const pj = (1 - fP) * C.clamp(L.paja || 0, 0, 1), fF = Math.max(0, 1 - fP - pj);
  const ufl_f = fP * P.ufl + fF * F.ufl + pj * Pj.ufl, pdi_f = fP * P.pdi + fF * F.pdi + pj * Pj.pdi; const ufl_n = ufl - lmMS * LM.ufl;

  const permite = !!K && (L.conc === 'arranque' || INVIERNO.has(mes));
  const c = permite ? C.clamp((ufl_n - ufl_f * I) / (K.ufl - SUB * ufl_f), 0, L.conc_max || 0) : 0; const forMS = Math.max(0, I - SUB * c);
  const ap_ufl = ufl_f * forMS + (K ? K.ufl * c : 0) + lmMS * LM.ufl, ap_pdi = pdi_f * forMS + (K ? K.pdi * c : 0) + lmMS * LM.pdi;
  return {past, ufl, pdi, I: forMS + c + lmMS, Imax: I + lmMS, pastoMS: forMS * fP, consMS: forMS * fF, pajaMS: forMS * pj, concMS: c, concKg: K ? c / (K.ms / 100) : 0,
   lmMS, lmMam: lmMS ? lmMS / (LM.ms / 100) : 0, lmProd, corr_g: L.corr_g || 0, ap_ufl, ap_pdi, b_ufl: ap_ufl - ufl, b_pdi: ap_pdi - pdi}; },

 calc() { const d = D(), a = A(); if (!d || !a) return null; const ms = a.reloj, mes = new Date(ms).getMonth(); const hora = W.hora(ms); const ith = W.ith(ms);
  const act = (d.animales || []).filter(x => x.estado !== 'baja'); const PR = pradoIds(); const base = MES_PASTO[mes];
  const lotes = LOTES.map(def => { const ov = a.lotes?.[def.id] || {}; const o = {...def, ...ov}; o.nombre = GN(def.id); o.animales = act.filter(x => grupoDe(x) === def.id); const n = o.animales.length;
   o.casa = o.animales.filter(x => loteDe(x, PR) === 'casa'); o.otros = o.animales.filter(x => loteDe(x, PR) !== 'casa');
   if (n && !ov.pv) { const ps = o.animales.map(x => x.peso).filter(Boolean); if (ps.length) o.pv = ps.reduce((s, x) => s + x, 0) / ps.length; }
   if (n && ov.lm_kg == null) { if (o.tipo === 'nodriza') { const v = o.animales.map(x => { const t = criasDe(x); return t.length ? lmKg(Math.min(...t.map(y => edadMeses(y, ms)))) : null; }).filter(x => x != null); if (v.length) o.lm_kg = v.reduce((s, x) => s + x, 0) / v.length; }
    else if (o.tipo === 'ternero') o.lm_kg = o.animales.reduce((s, x) => s + lmKg(edadMeses(x, ms)), 0) / n; }
   if (n && (o.tipo === 'nodriza' || o.tipo === 'gestante')) { const g = o.animales.map(x => { const m = gestMeses(x, ms); return {m, e: gestExtra(m)}; });
    o.gest_ufl = g.reduce((s, x) => s + x.e[0], 0) / n; o.gest_pdi = g.reduce((s, x) => s + x.e[1], 0) / n; o.n_gest = g.filter(x => x.m != null).length; o.n_ultimo_tercio = g.filter(x => x.m != null && x.m >= 6).length; }
   return o; });
  const parcelas = (d.zonas || []).filter(z => z.tipo === 'Prado / pasto').map(z => this.parcela(z.id, ms)).filter(Boolean);
  const oferta = parcelas.reduce((s, p) => s + p.oferta, 0), stockP = parcelas.reduce((s, p) => s + p.stock, 0), ha = parcelas.reduce((s, p) => s + p.ha, 0);

  const demFull = lotes.reduce((s, L) => L.casa.length ? s + L.casa.length * this.racion(L, L.pasto_max * base, ms).pastoMS : s, 0);
  const avail = demFull > 0 ? C.clamp((oferta + stockP / 20) / demFull, 0, 1) : 1;
  let demPasto = 0, demOtros = 0, corrKg = 0, camaKg = 0, estDia = 0, purDeyec = 0; const consMS = {}, silo = {}, rac = {};
  lotes.forEach(L => { const nC = L.casa.length, nO = L.otros.length; const fC = L.pasto_max * base * avail, fO = L.pasto_max * base;
   const rC = this.racion(L, fC, ms), rO = this.racion(L, fO, ms); rC.fP = fC; rO.fP = fO; const r = mix(rC, nC, rO, nO); rac[L.id] = r; const k = nC + nO; if (!k) return;
   demPasto += rC.pastoMS * nC; demOtros += rO.pastoMS * nO; consMS[L.forraje] = (consMS[L.forraje] || 0) + r.consMS * k; consMS.paja = (consMS.paja || 0) + r.pajaMS * k;
   if (L.silo && L.conc) silo[L.silo] = (silo[L.silo] || 0) + r.concKg * k; corrKg += r.corr_g * k / 1000;
   camaKg += (CAMA_KG[L.id] || 3) * k * MES_ESTAB[mes]; estDia += (ESTIERCOL_T_ANO[L.id] || 5) / 365 * k * MES_ESTAB[mes]; purDeyec += (PURIN_M3_ANO[L.id] || 1) / 365 * k * MES_ESTAB[mes]; });
  consMS.paja = (consMS.paja || 0) + camaKg * ALIM.paja.ms / 100;

  const t24 = W.tmed(ms, 1), fITH = ith > 72 ? 1 + (ith - 72) * 0.015 : 1; const aguaZona = {}; let aguaTot = 0, aguaOtros = 0;
  act.forEach(x => { const g = grupoDe(x); const r = rac[g]; const Is = r ? Math.max(0, r.I - r.lmMS) : 8; let w = Is * aguaKgMS(t24) + (r ? r.lmProd : 0);
   const w0 = w; if (r) w -= 0.5 * r.pastoMS * (100 / ALIM[r.past].ms - 1); w = Math.max(3, Math.max(w0 * 0.3, w) * fITH);
   if (loteDe(x, PR) === 'casa') aguaZona[x.zona] = (aguaZona[x.zona] || 0) + w; else aguaOtros += w; aguaTot += w; });
  const purLimp = 0.05;
  const forStockMS = (a.forrajes || []).reduce((s, f) => s + f.stock * msUtil(f), 0), forDem = Object.values(consMS).reduce((s, x) => s + x, 0);
  const forDias = {}; (a.forrajes || []).forEach(f => { const dm = consMS[f.alimento] || 0; forDias[f.id] = dm > 0 ? f.stock * msUtil(f) / dm : 999; });
  const nCasa = act.filter(x => loteDe(x, PR) === 'casa'), nOtros = act.filter(x => loteDe(x, PR) !== 'casa');
  const st = {t: ms, mes, hora, ith, t24, lotes, rac, parcelas, ha, oferta, stockP, demPasto, demOtros, avail, consMS, silo, corrKg, camaKg, estDia, purDeyec, purLimp, aguaZona, aguaTot, aguaOtros,
   nAct: act.length, nCasa: nCasa.length, nOtros: nOtros.length, ugmCasa: nCasa.reduce((s, x) => s + ugm(x), 0), ugmTot: act.reduce((s, x) => s + ugm(x), 0),
   forStockMS, forDem, forDias, forDiasMin: forDem > 0 ? forStockMS / forDem : 999, gasoleoDia: 11 * TRACTOR_H[mes] + 0.8,
   balance: demPasto > 0 ? oferta / demPasto * 100 : 999, diasPasto: demPasto > oferta ? stockP / (demPasto - oferta) : 999};
  st.forDias.total = st.forDiasMin; this._st = st; this._dirty = false; return st; },
 st() { return this._st && !this._dirty ? this._st : this.calc(); },
 siloEstado(s) { const g = geo(s), st = this._st || this.calc(); const t = g.t(s.nivel_pct), c = (st?.silo[s.id] || 0) / 1000; return {t, cap: g.cap, pct: s.nivel_pct, dias: c > 0 ? t / c : 999, consumo_t: c, dist: g.dist(s.nivel_pct), H: g.H, Hk: g.Hk}; },
 correctorEstado() { const c = A()?.corrector, st = this.st(); if (!c || !st) return {kg: 0, dia: 0, dias: 999}; return {kg: c.stock_kg, dia: st.corrKg, dias: st.corrKg > 0 ? c.stock_kg / st.corrKg : 999}; },
 fosaEstado() { const a = A(), f = a.fosa, st = this.st(); const p = W.dia(a.reloj).precip || 0; const E = a.estercolero;
  const dia = st.purDeyec + st.purLimp + (f.cubierta ? 0 : f.superficie_m2 * p / 1000) + (E && !E.cubierto ? 0.5 * E.superficie_m2 * p / 1000 : 0);
  return {pct: f.volumen_m3 / f.capacidad_m3 * 100, dia, dias: dia > 0 ? (f.capacidad_m3 - f.volumen_m3) / dia : 999}; },
 estercoleroEstado() { const E = A()?.estercolero, st = this.st(); if (!E) return null; return {pct: E.t / E.capacidad_t * 100, dia: st.estDia, dias: st.estDia > 0 ? (E.capacidad_t - E.t) / st.estDia : 999}; },
 aptitudPurin(ms) { const d = W.dia(ms), ant = W.lluvia(ms - DIA, ms), prox = W.lluvia(ms, ms + 2 * DIA); const motivos = [];
  if (d.nieve > 0.2 || d.tmin <= 0) motivos.push('suelo helado o nevado');
  if (d.suelo != null && d.suelo >= 0.42) motivos.push(`suelo saturado (${d.suelo.toFixed(2)} m³/m³)`);
  if (ant >= 10) motivos.push(`lluvia de ${ant.toFixed(0)} mm en las 24 h previas`);
  if (prox >= 15) motivos.push(`previsión de ${prox.toFixed(0)} mm en 48 h (escorrentía)`);
  const m = new Date(ms).getMonth(); const aviso = (m === 11 || m === 0) ? 'Invierno: baja absorción del pasto (buena práctica: evitar)' : '';
  return {apta: !motivos.length, motivos, aviso, d, ant, prox}; },

 tick(dt) { const a = A(); if (!a || !(dt > 0)) return; dt = Math.min(dt, 6 * 3600); const t0 = a.reloj, t1 = t0 + dt * 1000, h = dt / 3600;
  if (this._dirty || !this._st || Math.floor(t1 / HORA) !== Math.floor(t0 / HORA)) this.calc(); const st = this._st;
  a.silos.forEach(s => { const g = geo(s); const t = Math.max(0, g.t(s.nivel_pct) - (st.silo[s.id] || 0) / 24 * h / 1000); s.nivel_pct = g.pct(t); });
  a.forrajes.forEach(f => { const dem = (st.consMS[f.alimento] || 0); if (!dem) return; const ud = dem / msUtil(f); f.stock = Math.max(0, f.stock - ud / 24 * h); });
  if (a.corrector) a.corrector.stock_kg = Math.max(0, a.corrector.stock_kg - st.corrKg / 24 * h);
  for (let tb = Math.ceil(t0 / HORA) * HORA; tb <= t1; tb += HORA) { const hr = new Date(tb).getHours(); if (hr === 6) this._evalNoche(); if (hr === 0) this._nuevoDia(tb); this._hist(tb); }

  const hr1 = new Date(t1).getHours(); const prof = AGUA_PERFIL[hr1] / AGUA_PM;
  Object.entries(a.abrevaderos).forEach(([nid, ab]) => { const n = C.db.get('neuronas', nid); const exp = st.aguaZona[n?.zona] || 0; const lph = exp / 24 * prof * (0.92 + Math.random() * 0.16) + (ab.fuga_lph || 0);
   ab.hoy_l += lph * h; ab.contador_l += lph * h; ab.lph = lph; if (hr1 < 5) ab.noche_min_lph = ab.noche_min_lph == null ? lph : Math.min(ab.noche_min_lph, lph); ab.esperado_l = exp; });

  const G = a.agua_general; const conAb = new Set(Object.keys(a.abrevaderos).map(nid => C.db.get('neuronas', nid)?.zona).filter(Boolean));
  const expG = Object.entries(st.aguaZona).filter(([z]) => !conAb.has(z)).reduce((s, [, v]) => s + v, 0) + 150;
  const lG = expG / 24 * prof + (G.fuga_lph || 0); G.lph = lG; G.contador_m3 += lG * h / 1000; G.hoy_l = (G.hoy_l || 0) + lG * h; G.esperado_l = expG; if (hr1 < 5) G.noche_min_lph = G.noche_min_lph == null ? lG : Math.min(G.noche_min_lph, lG);

  const F = a.fosa, E = a.estercolero, pr = W.hora(t1).precip || 0;
  F.volumen_m3 = Math.min(F.capacidad_m3 * 1.02, F.volumen_m3 + (st.purDeyec + st.purLimp) / 24 * h + (F.cubierta ? 0 : F.superficie_m2 * pr * h / 1000) + (E && !E.cubierto ? 0.5 * E.superficie_m2 * pr * h / 1000 : 0));
  if (E) E.t = Math.min(E.capacidad_t * 1.05, E.t + st.estDia / 24 * h);

  const Gs = a.gasoleo; Gs.litros = Math.max(0, Gs.litros - st.gasoleoDia / 24 * h);

  a.pedidos.filter(p => p.estado === 'Pedido' && p.entrega <= t1).forEach(p => this._recibir(p));
  a.reloj = t1; },
 _evalNoche() { const a = A(); Object.entries(a.abrevaderos).forEach(([nid, ab]) => { const ref = (ab.esperado_l || 0) / 24; ab.fuga_detectada = ab.noche_min_lph != null && ab.noche_min_lph > Math.max(8, 0.45 * ref); ab.noche_eval = ab.noche_min_lph; ab.noche_min_lph = null; });
  const G = a.agua_general; const refG = (G.esperado_l || 0) / 24; G.fuga_detectada = G.noche_min_lph != null && G.noche_min_lph > Math.max(10, 0.45 * refG); G.noche_eval = G.noche_min_lph; G.noche_min_lph = null; },
 _nuevoDia(tb) { const a = A(); const dia = new Date(tb - HORA).toISOString().slice(0, 10);
  Object.values(a.abrevaderos).forEach(ab => { ab.hist.unshift({dia, l: Math.round(ab.hoy_l), esperado: Math.round(ab.esperado_l || 0)}); ab.hist.length = Math.min(ab.hist.length, 14); ab.hoy_l = 0; });
  const G = a.agua_general; G.hist.unshift({dia, l: Math.round(G.hoy_l || 0)}); G.hist.length = Math.min(G.hist.length, 14); G.hoy_l = 0; a.ultimo_dia = dia; },
 _hist(tb) { const a = A(), H = a.hist; const push = (k, v) => { (H[k] ||= []).push(v); if (H[k].length > 168) H[k].shift(); };
  push('t', tb); a.silos.forEach(s => push(s.id, +geo(s).t(s.nivel_pct).toFixed(2))); push('fosa', +a.fosa.volumen_m3.toFixed(1)); if (a.estercolero) push('est', +a.estercolero.t.toFixed(1));
  push('agua', Math.round(Object.values(a.abrevaderos).reduce((s, x) => s + (x.lph || 0), 0) + (a.agua_general.lph || 0))); push('gasoleo', Math.round(a.gasoleo.litros));

  const inv = id => id && (D().inventario || []).find(i => i.id === id);
  a.silos.forEach(s => { const it = inv(s.inventario); if (it) it.stock = Math.round(geo(s).t(s.nivel_pct) * 1000); });
  a.forrajes.forEach(f => { const it = inv(f.inventario); if (it) it.stock = Math.round(f.stock); }); const ig = inv(a.gasoleo.inventario); if (ig) ig.stock = Math.round(a.gasoleo.litros);
  const ic = inv(a.corrector?.inventario); if (ic) ic.stock = Math.round(a.corrector.stock_kg);
  this._proponer(); },

 _abierto(ref) { return A().pedidos.some(p => p.ref === ref && ['Propuesto', 'Pedido'].includes(p.estado)); },
 _nuevo(p) { const a = A(); p = {id: C.uid('ped'), estado: 'Propuesto', creado: a.reloj, ...p}; a.pedidos.unshift(p); C.event && C.event('erp', `Propuesta de pedido: ${p.cantidad} ${p.ud} de ${p.producto}`, 'w'); if (a.config.autopedido) this.confirmar(p.id); return p; },
 _proponer() { const a = A(); a.silos.forEach(s => { const e = this.siloEstado(s); if (e.dias > s.plazo_d + s.margen_d || this._abierto(s.id)) return;
   const t = Math.max(s.pedido_min_t, Math.floor((e.cap * 0.92 - e.t + e.consumo_t * s.plazo_d))); this._nuevo({ref: s.id, tipo: 'silo', producto: ALIM[s.producto]?.n || s.producto, cantidad: t, ud: 't', proveedor: s.proveedor_nombre, plazo_d: s.plazo_d, motivo: `Autonomía ${e.dias.toFixed(1)} d ≤ plazo ${s.plazo_d} d + margen ${s.margen_d} d`}); });
  const c = a.corrector; if (c) { const e = this.correctorEstado(); if (e.dias <= c.plazo_d + 7 && !this._abierto('corrector')) this._nuevo({ref: 'corrector', tipo: 'corrector', producto: c.nombre, cantidad: c.pedido_min_kg, ud: 'kg', proveedor: c.proveedor_nombre, plazo_d: c.plazo_d, motivo: `Autonomía ${e.dias.toFixed(0)} d`}); }
  const g = a.gasoleo, st = this.st(); const dias = g.litros / Math.max(0.1, st.gasoleoDia); if (dias <= g.plazo_d + 3 && !this._abierto('gasoleo')) { const l = Math.max(g.pedido_min_l, Math.round((g.capacidad_l * 0.9 - g.litros) / 100) * 100);
   this._nuevo({ref: 'gasoleo', tipo: 'gasoleo', producto: 'Gasóleo agrícola B', cantidad: l, ud: 'L', proveedor: 'Distribuidor de gasóleo (DEMO)', plazo_d: g.plazo_d, motivo: `Autonomía ${dias.toFixed(1)} d`}); } },
 confirmar(id) { const a = A(), p = a.pedidos.find(x => x.id === id); if (!p || p.estado !== 'Propuesto') return; p.estado = 'Pedido'; p.entrega = a.reloj + p.plazo_d * DIA; p.confirmado = C.now();
  C.audit && C.audit('pedido', 'alim', p.id, `${p.producto} · ${p.cantidad} ${p.ud} (${p.proveedor})`); },
 _recibir(p) { const a = A(); p.estado = 'Recibido'; p.recibido = a.reloj;
  if (p.tipo === 'silo') { const s = a.silos.find(x => x.id === p.ref); if (s) { const g = geo(s); s.nivel_pct = g.pct(Math.min(g.cap, g.t(s.nivel_pct) + p.cantidad)); } }
  else if (p.tipo === 'gasoleo') a.gasoleo.litros = Math.min(a.gasoleo.capacidad_l, a.gasoleo.litros + p.cantidad);
  else if (p.tipo === 'corrector' && a.corrector) a.corrector.stock_kg += p.cantidad;
  C.event && C.event('erp', `Pedido recibido: ${p.cantidad} ${p.ud} de ${p.producto}`, 'ok'); this._dirty = true; },

 kpis() { const a = A(); if (!a) return []; const st = this.st(); if (!st) return []; const sil = a.silos.map(s => ({s, e: this.siloEstado(s)})).filter(x => x.e.consumo_t > 0); const s1 = a.silos.find(s => s.id === 'sil_1'), e1 = s1 && this.siloEstado(s1);
  const f = this.fosaEstado(), E = this.estercoleroEstado(); const fug = Object.values(a.abrevaderos).filter(x => x.fuga_detectada).length + (a.agua_general.fuga_detectada ? 1 : 0); const aguaHoy = st.aguaTot / 1000;
  const sev = (v, w, b) => v <= b ? 'b' : v <= w ? 'w' : 'ok'; const minS = sil.reduce((m, x) => !m || x.e.dias < m.e.dias ? x : m, null);
  return [
   {k: 'pasto', v: st.balance > 300 ? '>300 %' : `${fmt(st.balance, 0)} %`, l: 'Balance forrajero (lote de casa)', s: `${st.diasPasto > 365 ? 'oferta ≥ demanda' : fmt(st.diasPasto, 0) + ' d de pasto'} · ${st.nCasa} animales en los 5 prados`, sev: st.demPasto > 0 && st.diasPasto < 7 ? 'b' : st.demPasto > 0 && st.diasPasto < 15 ? 'w' : 'ok', go: 'alimentacion/balance'},
   {k: 'forraje', v: `${fmt(Math.min(st.forDiasMin, 999), 0)} d`, l: 'Forraje conservado', s: (a.forrajes || []).map(x => `${x.nombre.replace(/^Bolas de /, '').replace(/ \(.*/, '')} ${fmt(x.stock, 0)}`).join(' · ') + ' bolas', sev: st.forDiasMin < 15 ? 'b' : st.forDiasMin < 30 ? 'w' : 'ok', go: 'alimentacion/forrajes'},
   {k: 'silos', v: e1 ? `${fmt(Math.min(e1.dias, 999), 0)} d` : minS ? `${fmt(Math.min(minS.e.dias, 999), 0)} d` : '—', l: 'Pienso de arranque (terneros)', s: a.silos.map(x => `${x.id.replace('sil_', 'S')} ${fmt(this.siloEstado(x).t, 1)} t`).join(' · '), sev: minS ? sev(minS.e.dias, minS.s.plazo_d + minS.s.margen_d, minS.s.plazo_d) : 'ok', go: 'alimentacion/silos'},
   {k: 'fosa', v: `${fmt(f.pct, 0)} %`, l: 'Fosa de purines', s: `llena en ${f.dias > 999 ? '—' : fmt(f.dias, 0) + ' d'}${E ? ` · estercolero ${fmt(E.pct, 0)} %` : ''}`, sev: E ? (Math.min(f.dias, E.dias) <= 10 ? 'b' : Math.min(f.dias, E.dias) <= 30 ? 'w' : 'ok') : sev(f.dias, 30, 10), go: 'alimentacion/purines'},
   {k: 'agua', v: `${fmt(aguaHoy, 1)} m³/d`, l: 'Agua (necesidad estimada)', s: fug ? `${fug} posible(s) fuga(s)` : `T media ${fmt(st.t24, 0)} °C · ITH ${fmt(st.ith, 0)} · sin fugas`, sev: fug ? 'b' : st.ith > 72 ? 'w' : 'ok', go: 'alimentacion/agua'},
   {k: 'animales', v: `${st.nAct}`, l: 'Animales alimentados', s: `${st.nCasa} lote de casa · ${st.nOtros} en otros pastos`, sev: 'ok', go: 'alimentacion/raciones'}]; },
 PREF: ['sil_', 'pur_', 'agu2_', 'for_'],
 PREF_OLD: ['tan_'],
 reglas() { const d = D(), a = A(); if (!d || !a || !C.alert) return; const st = this.st(); if (!st) return; const on = new Set(); const al = (k, txt, sev, ref) => { on.add(k); C.alert(k, txt, sev, ref); };
  a.silos.forEach(s => { const e = this.siloEstado(s); if (e.dias <= s.plazo_d) al('sil_' + s.id, `${s.nombre}: autonomía ${fmt(e.dias, 1)} d ≤ plazo del proveedor (${s.plazo_d} d) · ${fmt(e.t, 1)} t`, 'b', s.neurona); else if (e.dias <= s.plazo_d + s.margen_d) al('sil_' + s.id, `${s.nombre}: autonomía ${fmt(e.dias, 1)} d · pedido propuesto`, 'w', s.neurona); });
  const g = a.gasoleo, gd = g.litros / Math.max(0.1, st.gasoleoDia); if (gd <= g.plazo_d + 3) al('sil_gasoleo', `Gasóleo: ${Math.round(g.litros)} L · autonomía ${fmt(gd, 1)} d`, gd <= g.plazo_d ? 'b' : 'w', g.neurona);
  const f = this.fosaEstado(); if (f.dias <= 30) al('pur_llenado', `Fosa de purines al ${fmt(f.pct, 0)} % · llena en ${fmt(f.dias, 0)} d`, f.dias <= 10 ? 'b' : 'w', a.fosa.neurona);
  const E = this.estercoleroEstado(); if (E && E.dias <= 30) al('pur_estercolero', `Estercolero al ${fmt(E.pct, 0)} % · lleno en ${fmt(E.dias, 0)} d · planificar el esparcido`, E.dias <= 10 ? 'b' : 'w', null);
  Object.entries(a.abrevaderos).forEach(([nid, ab]) => { if (ab.fuga_detectada) al('agu2_fuga_' + nid, `${C.db.get('neuronas', nid)?.nombre || nid}: caudal nocturno ${fmt(ab.noche_eval, 0)} L/h · posible fuga`, 'b', nid); });
  if (a.agua_general.fuga_detectada) al('agu2_general', `Red de agua (contador general): caudal nocturno ${fmt(a.agua_general.noche_eval, 0)} L/h · posible fuga`, 'b', a.agua_general.neurona);
  if (st.ith > 72) al('agu2_ith', `ITH ${fmt(st.ith, 0)}: calor · necesidad de agua aumentada · revisar abrevaderos y sombra`, st.ith > 78 ? 'b' : 'w', null);
  if (st.demPasto > 0 && st.diasPasto < 15) al('for_pasto', `Balance forrajero del lote de casa: ${fmt(st.diasPasto, 0)} días de pasto en los 5 prados (${fmt(st.balance, 0)} %)`, st.diasPasto < 7 ? 'b' : 'w', null);
  if (st.forDiasMin < 30) al('for_stock', `Forraje conservado (bolas) para ${fmt(st.forDiasMin, 0)} días`, st.forDiasMin < 15 ? 'b' : 'w', null);
  const ce = this.correctorEstado(); if (a.corrector && ce.dias <= 15) al('for_corrector', `Corrector mineral con magnesio: ${fmt(ce.kg, 0)} kg · ${fmt(ce.dias, 0)} d`, ce.dias <= 5 ? 'b' : 'w', null);
  if ([2, 3, 4, 9, 10].includes(st.mes) && a.corrector && ce.dias <= 30) al('for_tetania', 'Pasto tierno de primavera/otoño: riesgo de tetania de los pastos (falta de magnesio) en vacas con cría · asegurar el corrector con magnesio', 'w', null);
  const lt = st.lotes.find(l => l.id === 'gestantes'), rg = lt && st.rac.gestantes; if (lt?.animales.length && rg && rg.b_ufl < -0.8) al('for_gestantes', `Vacas sin cría: déficit de ${fmt(-rg.b_ufl, 1)} UFL/d (último tercio de gestación) · revisar la ración`, 'w', null);
  (d.alertas || []).forEach(x => { if (x.estado === 'abierta' && [...this.PREF, ...this.PREF_OLD].some(p => (x.key || '').startsWith(p)) && !on.has(x.key)) { x.estado = 'resuelta'; x.cerrada = C.now(); } }); },
};
C.bus.on('data', () => { C.alim._dirty = true; });

const meter = (pct, sev) => `<div class="meter" style="height:9px"><i style="width:${C.clamp(pct, 0, 100)}%;background:var(--${sev === 'b' ? 'bad' : sev === 'w' ? 'warn' : 'ok'})"></i></div>`;
const kpiCard = k => `<a class="card kpi" href="#${k.go}" style="text-decoration:none;color:inherit;border-top:3px solid var(--${k.sev === 'b' ? 'bad' : k.sev === 'w' ? 'warn' : 'ok'})"><div class="v">${esc(k.v)}</div><div class="l">${esc(k.l)}</div><div class="d">${esc(k.s)}</div></a>`;
const relojTxt = () => new Date(A().reloj).toLocaleString('es-ES', {weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'});
const NOTA_LOTES = 'El lote de casa (vacas con cría, sus terneros y un toro) rota por los 5 prados del plano; el resto del rebaño (gestantes, novillas y otros toros) aprovecha otros pastos arrendados o comunales y el puerto, fuera del plano, y en invierno come hierba ensilada en bolas y heno en la nave.';
C.register('alimentacion', {
 T: {resumen: 'Resumen', silos: 'Silos', forrajes: 'Forrajes', raciones: 'Raciones', balance: 'Balance forrajero', agua: 'Agua', purines: 'Estiércol, purines y nitratos', combustible: 'Combustible y energía'},
 LIVE: ['resumen', 'silos', 'agua', 'purines', 'combustible'],
 render(el, arg) { const d = D(); if (!(d.alim_v >= 2) && C.seedAlimentacion) { C.seedAlimentacion(d); C.db.touch(); } const tab = this.T[arg] ? arg : 'resumen'; this.tab = tab; this.el = el;
  el.innerHTML = `<h1 class="pg">Alimentación</h1><div class="pgsub">Rebaño de vacas nodrizas (carne): silos con radar, forrajes en bolas, raciones por grupo de manejo (INRA), balance forrajero de los 5 prados, agua, estiércol y purines, combustible. Hora simulada: <b id="alReloj">${relojTxt()}</b> · clima: ${esc(W.hora(A().reloj).fuente)}${C.clima ? '' : ' (C.clima no cargado)'} · <span class="tag m">DEMO</span></div>
  <div class="tabs">${Object.entries(this.T).map(([k, v]) => `<a href="#alimentacion/${k}" class="${k === tab ? 'on' : ''}">${v}</a>`).join('')}</div><div id="alb"></div>`;
  this.draw(); clearInterval(this._iv); this._iv = setInterval(() => { if (!this.el?.isConnected) return clearInterval(this._iv); const r = C.$('#alReloj'); if (r) r.textContent = relojTxt();
   if (this.LIVE.includes(this.tab) && !C.$('#modal')?.classList.contains('on') && !(document.activeElement && this.el.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) this.draw(); }, 4000); },
 destroy() { clearInterval(this._iv); },
 draw() { const b = C.$('#alb', this.el); if (!b) return; const y = this.el.scrollTop; b.innerHTML = ''; try { this[this.tab](b, D(), A(), C.alim.st()); } catch (e) { console.error(e); b.innerHTML = `<pre class="code">${esc(e.stack)}</pre>`; } this.el.scrollTop = y; },
 chart(b, sel, series, opts) { const c = C.$(sel, b); if (c) requestAnimationFrame(() => { try { C.chart(c, series, opts); } catch (e) {} }); },
 hl(n = 48) { const H = A().hist; const t = (H.t || []).slice(-n); return t.map(x => new Date(x).getHours() + 'h'); },
 resumen(b, d, a, st) { const K = C.alim.kpis(); const al = (d.alertas || []).filter(x => x.estado === 'abierta' && C.alim.PREF.some(p => (x.key || '').startsWith(p))); const ce = C.alim.correctorEstado();
  const arr = st.silo.sil_1 || 0, sup = st.silo.sil_2 || 0;
  b.innerHTML = `<div class="grid g3">${K.map(kpiCard).join('')}</div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Silos (t) · últimas 48 h simuladas</h3><canvas class="chart" id="c1"></canvas><div class="legend"><span><i style="background:#f5b83d"></i>Silo 1 · pienso de arranque</span><span><i style="background:#4aa3ff"></i>Silo 2 · suplemento vacas</span></div></div>
  <div class="card"><h3>Estercolero (t) y fosa de purines (m³) · últimas 48 h simuladas</h3><canvas class="chart" id="c2"></canvas><div class="legend"><span><i style="background:#c08a4a"></i>estiércol sólido (t)</span><span><i style="background:#3ecf8e"></i>purín y lixiviados (m³)</span></div></div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Alertas de recursos</h3>${al.length ? `<div class="list">${al.map(x => `<div class="li"><span class="dot ${x.sev === 'b' ? 'b' : 'w'}"></span><div class="tx"><b>${esc(x.txt)}</b><span>${C.ago(x.t)} · ${esc(x.key)}</span></div></div>`).join('')}</div>` : '<div class="empty">Sin alertas</div>'}</div>
  <div class="card"><h3>Hoy (cálculo)</h3><table class="t">${[['Animales alimentados', `${st.nAct} (${st.nCasa} en el lote de casa · ${st.nOtros} en otros pastos)`], ['Pienso de arranque (terneros)', `${fmt(arr)} kg/d`], ['Suplemento para vacas', sup > 0 ? `${fmt(sup)} kg/d (invierno, por balance)` : 'no hace falta ahora'], ['Corrector mineral con magnesio', `${fmt(ce.dia, 1)} kg/d · ${fmt(Math.min(ce.dias, 999), 0)} d de stock`],
   ['Pasto lote de casa: consumido / ofertado', `${fmt(st.demPasto)} / ${fmt(st.oferta)} kg MS/d`], ['Pasto en otros pastos (estimado)', `${fmt(st.demOtros)} kg MS/d · fuera del plano`], ['Forraje conservado (bolas)', `${fmt(st.forDem)} kg MS/d · ${fmt(Math.min(st.forDiasMin, 999), 0)} d de stock`], ['Paja de cama', `${fmt(st.camaKg)} kg/d`],
   ['Agua necesaria', `${fmt(st.aguaTot)} L/d (T media ${fmt(st.t24, 0)} °C)`], ['Estiércol / purín', `${fmt(st.estDia, 2)} t/d · ${fmt(st.purDeyec + st.purLimp, 2)} m³/d`], ['Gasóleo', `${fmt(st.gasoleoDia, 1)} L/d`]].map(([k, v]) => `<tr><td class="muted">${k}</td><td>${esc(v)}</td></tr>`).join('')}</table>
   <div class="small muted" style="margin-top:6px">${esc(NOTA_LOTES)}</div></div></div>`;
  const H = a.hist; this.chart(b, '#c1', [{data: (H.sil_1 || []).slice(-48), color: '#f5b83d'}, {data: (H.sil_2 || []).slice(-48), color: '#4aa3ff'}], {labels: this.hl(), dec: 1, min: 0});
  this.chart(b, '#c2', [{data: (H.est || []).slice(-48), color: '#c08a4a'}, {data: (H.fosa || []).slice(-48), color: '#3ecf8e'}], {labels: this.hl(), min: 0}); },
 silos(b, d, a) { const pend = a.pedidos;
  b.innerHTML = `<div class="grid g2">${a.silos.map(s => { const e = C.alim.siloEstado(s); const sev = e.dias <= s.plazo_d ? 'b' : e.dias <= s.plazo_d + s.margen_d ? 'w' : 'ok'; const n = C.db.get('neuronas', s.neurona);
   return `<div class="card"><h3>${esc(s.nombre)}<span class="sp"></span>${C.onlineTag ? C.onlineTag(n) : ''}</h3><div style="display:flex;gap:16px;align-items:flex-end">
    <svg viewBox="0 0 80 150" width="80" height="150"><defs><clipPath id="cp${s.id}"><path d="M10 6h60v84l-30 52-30-52z"/></clipPath></defs><path d="M10 6h60v84l-30 52-30-52z" fill="var(--bg2)" stroke="var(--line2)"/><rect x="0" y="${146 - 140 * e.pct / 100}" width="80" height="150" fill="var(--${sev === 'ok' ? 'acc' : sev === 'w' ? 'warn' : 'bad'})" opacity=".75" clip-path="url(#cp${s.id})"/><line x1="40" y1="0" x2="40" y2="${146 - 140 * e.pct / 100}" stroke="var(--info)" stroke-dasharray="3 2"/></svg>
    <div style="flex:1"><div class="kpi"><div class="v">${fmt(e.t, 2)} t <span class="small muted">/ ${fmt(e.cap, 1)} t</span></div><div class="l">${fmt(e.pct, 0)} % de altura · radar a ${e.dist} m de la superficie</div></div>${meter(e.t / e.cap * 100, sev)}
    <table class="t" style="margin-top:8px">${[['Producto', ALIM[s.producto]?.n], ['Para', s.uso || ''], ['Consumo actual', e.consumo_t > 0 ? `${fmt(e.consumo_t * 1000)} kg/d` : 'sin consumo ahora'], ['Autonomía', e.dias >= 999 ? '—' : `${fmt(Math.min(e.dias, 999), 1)} d`], ['Proveedor · plazo', `${s.proveedor_nombre} · ${s.plazo_d} d`], ['Geometría', `Ø ${s.diametro_m} m · cilindro ${s.cilindro_m} m · cono ${s.cono_deg}° (${e.Hk.toFixed(2)} m) · ${s.densidad_t_m3} t/m³`]].map(([k, v]) => `<tr><td class="muted">${k}</td><td>${esc(v)}</td></tr>`).join('')}</table></div></div>
    <div class="tb" style="margin-top:8px"><button class="btn s" data-cal="${s.id}">Calibrar / editar</button><button class="btn s" data-llenar="${s.id}">Simular descarga de camión</button></div></div>`; }).join('')}</div>
  <div class="card" style="margin-top:12px"><h3>Pedidos al proveedor<span class="sp"></span><label class="small" style="text-transform:none;letter-spacing:0"><input type="checkbox" id="auto" ${a.config.autopedido ? 'checked' : ''}> confirmar automáticamente</label></h3><div id="pt"></div>
   <div class="small muted" style="margin-top:6px">La propuesta se genera cuando la autonomía ≤ plazo del proveedor + margen (silos, corrector mineral y gasóleo). Aquí solo se gestionan producto, cantidad, proveedor y plazo; a la llegada (plazo simulado) se repone el silo y el inventario. Los gastos se anotan, si se quiere, en «Cuentas».</div></div>
  <div class="card" style="margin-top:12px"><h3>Conversión radar → toneladas</h3><div class="small">Altura de producto h = H + 0,3 m − distancia medida. Volumen: cono V = π/3·(R·h/Hc)²·h si h ≤ Hc; si no, V = π/3·R²·Hc + π·R²·(h − Hc). Masa = V × densidad aparente (pienso granulado 0,60-0,68 t/m³, P). Escalones de alerta: autonomía ≤ plazo + margen → aviso y propuesta de pedido; ≤ plazo → crítica. El silo 2 (suplemento para vacas) solo se gasta en invierno y únicamente si la ración de forraje no cubre las necesidades.</div></div>`;
  C.$('#pt', b).appendChild(C.table(pend, [{k: 'creado', t: 'Fecha (sim.)', f: x => C.dt(x.creado)}, {k: 'producto', t: 'Producto'}, {k: 'cantidad', t: 'Cantidad', n: 1, f: x => `${fmt(x.cantidad)} ${x.ud}`}, {k: 'proveedor', t: 'Proveedor'}, {k: 'plazo_d', t: 'Plazo', n: 1, f: x => `${x.plazo_d} d`}, {k: 'motivo', t: 'Motivo', f: x => `<span class="small">${esc(x.motivo)}</span>`},
   {k: 'estado', t: 'Estado', f: x => `<span class="tag ${x.estado === 'Recibido' ? 'ok' : x.estado === 'Pedido' ? 'i' : x.estado === 'Anulado' ? 'm' : 'w'}">${x.estado}</span>${x.estado === 'Pedido' ? ` <span class="small muted">llega ${C.dt(x.entrega)}</span>` : ''}`},
   {k: 'a', t: '', f: x => x.estado === 'Propuesto' ? '<button class="btn s p" data-act="ok">Confirmar</button> <button class="btn s" data-act="no">Anular</button>' : ''}], {search: false, onAct: (act, id) => { if (act === 'ok') C.alim.confirmar(id); else { const p = a.pedidos.find(x => x.id === id); p.estado = 'Anulado'; } C.db.touch(); this.draw(); }}));
  C.$('#auto', b).onchange = e => { a.config.autopedido = e.target.checked; C.db.touch(); };
  C.$$('[data-llenar]', b).forEach(x => x.onclick = () => { const s = a.silos.find(y => y.id === x.dataset.llenar); const g = geo(s); s.nivel_pct = g.pct(Math.min(g.cap, g.t(s.nivel_pct) + s.pedido_min_t)); C.alim._dirty = true; C.db.touch(); this.draw(); });
  C.$$('[data-cal]', b).forEach(x => x.onclick = () => { const s = a.silos.find(y => y.id === x.dataset.cal); const f = C.form([{k: 'nombre', t: 'Nombre'}, {k: 'producto', t: 'Producto', type: 'select', opts: ['arranque', 'supl'].map(k => [k, ALIM[k].n])}, {k: 'diametro_m', t: 'Diámetro (m)', type: 'number', step: '0.01'}, {k: 'cilindro_m', t: 'Altura cilindro (m)', type: 'number', step: '0.01'}, {k: 'cono_deg', t: 'Ángulo del cono (°)', type: 'number'}, {k: 'densidad_t_m3', t: 'Densidad aparente (t/m³)', type: 'number', step: '0.01'},
    {k: 'nivel_pct', t: 'Nivel medido (% altura)', type: 'number', step: '0.1'}, {k: 'plazo_d', t: 'Plazo del proveedor (d)', type: 'number'}, {k: 'margen_d', t: 'Margen de seguridad (d)', type: 'number'}, {k: 'pedido_min_t', t: 'Pedido mínimo (t)', type: 'number'}, {k: 'proveedor_nombre', t: 'Proveedor'}], s);
   C.modal('Silo · ' + esc(s.nombre), f, [{label: 'Cancelar'}, {label: 'Guardar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; Object.assign(s, v); C.alim._dirty = true; C.db.touch(); this.draw(); }}]); }); },
 forrajes(b, d, a, st) { const c = a.corrector, ce = C.alim.correctorEstado();
  b.innerHTML = `<div class="grid g3"><div class="card kpi"><div class="v">${fmt(st.forStockMS / 1000, 1)} t MS</div><div class="l">Forraje conservado útil en bolas (descontadas pérdidas)</div></div><div class="card kpi"><div class="v">${fmt(st.forDem)} kg MS/d</div><div class="l">Consumo actual de forraje conservado y paja (incluida la cama: ${fmt(st.camaKg)} kg/d)</div></div><div class="card kpi"><div class="v" style="color:${st.forDiasMin < 30 ? 'var(--warn)' : 'inherit'}">${fmt(Math.min(st.forDiasMin, 999), 0)} d</div><div class="l">Autonomía de forraje conservado (conjunto)</div></div></div>
  <div class="card" style="margin-top:12px"><h3>Stock de forrajes en bolas<span class="sp"></span><button class="btn s p" id="bAdd">＋ Entrada (cosecha / compra)</button></h3><div id="ft"></div><div class="small muted" style="margin-top:6px">Consumo de todo el rebaño (${st.nAct} animales): ${esc(NOTA_LOTES)}</div></div>
  ${c ? `<div class="card" style="margin-top:12px"><h3>${esc(c.nombre)}</h3><div class="grid g3"><div class="kpi"><div class="v">${fmt(ce.kg, 0)} kg</div><div class="l">${esc(c.presentacion || '')}</div></div><div class="kpi"><div class="v">${fmt(ce.dia, 1)} kg/d</div><div class="l">Consumo estimado (≈100 g/vaca·día, 70 g/novilla · según etiqueta)</div></div><div class="kpi"><div class="v">${fmt(Math.min(ce.dias, 999), 0)} d</div><div class="l">Autonomía · proveedor ${esc(c.proveedor_nombre)} (${c.plazo_d} d)</div></div></div>
   <div class="small muted" style="margin-top:6px">El magnesio previene la tetania de los pastos (hipomagnesemia) de las vacas con cría en el pasto tierno de primavera y otoño. Dosis exacta: la de la etiqueta del fabricante y el consejo del veterinario. Los terneros reciben los minerales con el pienso de arranque.</div></div>` : ''}
  <div class="card" style="margin-top:12px"><h3>Silo trinchera</h3><div class="small">${a.trinchera.aplica ? 'Activo' : '<span class="tag m">No aplica</span>'} ${esc(a.trinchera.nota)}</div></div>
  <div class="card" style="margin-top:12px"><h3>Valor nutritivo de referencia (por kg de MS)</h3><table class="t"><tr><th>Alimento</th><th>MS %</th><th>UFL</th><th>PDI g</th><th>Fuente</th></tr>${Object.values(ALIM).map(x => `<tr><td>${esc(x.n)}</td><td class="n">${x.ms}</td><td class="n">${x.ufl.toFixed(2)}</td><td class="n">${x.pdi}</td><td class="small muted">${esc(x.f)}</td></tr>`).join('')}</table><div class="small muted" style="margin-top:6px">Sustituya estos valores por el análisis de laboratorio de cada partida (NIRS) para afinar las raciones.</div></div>`;
  C.$('#ft', b).appendChild(C.table(a.forrajes.map(f => ({...f})), [{k: 'nombre', t: 'Forraje', f: x => `<b>${esc(x.nombre)}</b>${x.demo ? ' <span class="tag m">DEMO</span>' : ''}<br><span class="small muted">${esc(x.cosecha || '')} · ${esc(x.ubicacion || '')}${x.uso ? ' · ' + esc(x.uso) : ''}</span>`}, {k: 'stock', t: 'Stock', n: 1, f: x => `${fmt(x.stock, 1)} ${x.ud}${x.stock === 1 ? '' : 's'}`},
   {k: 'peso_kg', t: 'Peso / MS', f: x => `${x.peso_kg} kg · ${x.ms_pct} % MS`}, {k: 'ms', t: 't MS útiles', n: 1, f: x => fmt(x.stock * msUtil(x) / 1000, 2)}, {k: 'val', t: 'UFL / PDI', f: x => `${ALIM[x.alimento]?.ufl} / ${ALIM[x.alimento]?.pdi} g`},
   {k: 'perdidas_pct', t: 'Pérdidas', n: 1, f: x => x.perdidas_pct + ' %'}, {k: 'cons', t: 'Consumo', n: 1, f: x => { const dem = st.consMS[x.alimento] || 0; return dem ? `${fmt(dem / msUtil(x), 1)} bolas/d` : '—'; }}, {k: 'dias', t: 'Días', n: 1, f: x => { const v = st.forDias[x.id]; return v != null && v < 999 ? fmt(v, 0) : '—'; }},
   {k: 'a', t: '', f: () => '<button class="btn s" data-act="per">Registrar pérdida</button>'}], {search: false, onAct: (_, id) => { const fz = a.forrajes.find(x => x.id === id); const f = C.form([{k: 'n', t: `Bolas perdidas`, type: 'number', req: 1}, {k: 'motivo', t: 'Motivo', type: 'select', opts: ['Plástico roto / aire', 'Mohos', 'Roedores / aves', 'Agua / lluvia']}]);
    C.modal('Pérdida de forraje', f, [{label: 'Cancelar'}, {label: 'Registrar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; fz.stock = Math.max(0, fz.stock - v.n); (fz.perdidas_reg ||= []).push({fecha: C.today(), ...v}); C.alim._dirty = true; C.db.touch(); this.draw(); }}]); }}));
  C.$('#bAdd', b).onclick = () => { const f = C.form([{k: 'id', t: 'Forraje', type: 'select', req: 1, opts: a.forrajes.map(x => [x.id, x.nombre])}, {k: 'n', t: 'Bolas', type: 'number', req: 1}, {k: 'peso_kg', t: 'Peso medio por bola (kg)', type: 'number'}, {k: 'ms_pct', t: 'MS % (análisis)', type: 'number'}, {k: 'cosecha', t: 'Cosecha / partida'}]);
   C.modal('Entrada de forraje', f, [{label: 'Cancelar'}, {label: 'Guardar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; const fz = a.forrajes.find(x => x.id === v.id); fz.stock += v.n; if (v.peso_kg) fz.peso_kg = v.peso_kg; if (v.ms_pct) fz.ms_pct = v.ms_pct; if (v.cosecha) fz.cosecha = v.cosecha; C.alim._dirty = true; C.db.touch(); this.draw(); }}]); }; },
 raciones(b, d, a, st) { const L = st.lotes.filter(x => x.animales.length); const arr = st.silo.sil_1 || 0, sup = st.silo.sil_2 || 0;
  b.innerHTML = `<div class="small muted" style="margin-bottom:8px">Necesidades INRA (UFL, PDI) por animal y día: mantenimiento ≈ 0,041 UFL/kg PV<sup>0,75</sup> (+15 % en pastoreo) y 3,25 g PDI/kg PV<sup>0,75</sup>. <b>Vacas con cría:</b> además, producir la leche materna que mama su ternero (≈ 6-10 kg/d según la edad del ternero; 0,45 UFL y 48 g PDI por kg). <b>Último tercio de gestación</b> (7.º-9.º mes): +0,9 / +1,6 / +2,6 UFL y +75 / +135 / +205 g PDI. <b>Novillas:</b> crecimiento GMD ≈ 0,5-0,7 kg/d. <b>Terneros:</b> leche materna + pasto + pienso de arranque (creep feeding). Ingestión de MS: ≈ 2,1 % PV vacas con cría, 1,8 % vacas sin cría, 1,6 % toros, 2,4 % novillas. Concentrado = déficit energético / (UFL concentrado − ${SUB} × UFL forraje), con tope por grupo; el suplemento de las vacas solo se plantea en invierno (nov-mar) y si el balance lo pide. Coeficientes aproximados a tablas INRA (P), DEMO.</div>
  <div class="tw" style="max-height:none"><table class="t"><tr><th>Grupo de manejo</th><th>n (casa / otros)</th><th>PV kg</th><th>Leche materna kg/d</th><th>MS kg</th><th>Pasto</th><th>Forraje cons.</th><th>Paja</th><th>Concentrado</th><th>UFL nec./aporte</th><th>PDI nec./aporte g</th><th>Corrector g</th><th></th></tr>
  ${L.map(l => { const r = st.rac[l.id]; const okU = r.b_ufl >= -0.5, okP = r.b_pdi >= -100;
   const lm = l.tipo === 'nodriza' ? `${fmt(r.lmProd, 1)} <span class="small muted">produce</span>` : l.tipo === 'ternero' ? `${fmt(r.lmMam, 1)} <span class="small muted">mama</span>` : '—';
   const extra = l.tipo === 'gestante' || l.tipo === 'nodriza' ? (l.n_ultimo_tercio ? `<br><span class="small muted">${l.n_ultimo_tercio} en el último tercio de gestación</span>` : '') : l.gmd ? `<br><span class="small muted">GMD ${fmt(l.gmd, 2)} kg/d</span>` : '';
   return `<tr><td><b>${esc(l.nombre)}</b><br><span class="small muted">${esc(ALIM[l.forraje]?.n || '')}${l.conc ? ' · ' + esc(ALIM[l.conc].n) : ''}</span>${extra}</td><td class="n">${l.animales.length} <span class="small muted">(${l.casa.length} / ${l.otros.length})</span></td><td class="n">${fmt(l.pv)}</td><td class="n">${lm}</td><td class="n">${fmt(r.I, 1)}</td>
   <td class="n">${fmt(r.pastoMS, 1)} <span class="small muted">(${fmt(r.fP * 100, 0)} %)</span></td><td class="n">${fmt(r.consMS, 1)}</td><td class="n">${r.pajaMS ? fmt(r.pajaMS, 1) : '—'}</td><td class="n">${r.concKg ? `${fmt(r.concKg, 2)} kg<br><span class="small muted">${fmt(r.concMS, 2)} kg MS</span>` : '—'}</td>
   <td class="n"><span style="color:${okU ? 'inherit' : 'var(--bad)'}">${fmt(r.ufl, 1)} / ${fmt(r.ap_ufl, 1)}</span></td><td class="n"><span style="color:${okP ? 'inherit' : 'var(--warn)'}">${fmt(r.pdi)} / ${fmt(r.ap_pdi)}</span></td><td class="n">${r.corr_g || '—'}</td><td><button class="btn s" data-l="${l.id}">Ajustar</button></td></tr>`; }).join('')}</table></div>
  <div class="grid g3" style="margin-top:12px"><div class="card kpi"><div class="v">${st.nAct}</div><div class="l">Animales alimentados · ${st.nCasa} en el lote de casa (5 prados) · ${st.nOtros} en otros pastos</div></div><div class="card kpi"><div class="v">${fmt(arr)} kg/d</div><div class="l">Pienso de arranque para terneros (silo 1)</div></div><div class="card kpi"><div class="v">${sup > 0 ? fmt(sup) + ' kg/d' : '0'}</div><div class="l">Suplemento para vacas (silo 2) · ${INVIERNO.has(st.mes) ? 'invierno: solo si el balance lo pide' : 'fuera del invierno no se suplementa'}</div></div></div>
  <div class="small muted" style="margin-top:6px">MS kg = materia seca total ingerida (en terneros incluye la de la leche materna). Pasto entre paréntesis = fracción del forraje que viene del pasto este mes. ${esc(NOTA_LOTES)}</div>`;
  C.$$('[data-l]', b).forEach(x => x.onclick = () => { const id = x.dataset.l, def = LOTES.find(l => l.id === id), cur = {...def, ...(a.lotes[id] || {})};
   const f = C.form([{k: 'pv', t: 'Peso vivo (kg) · vacío = media de las fichas', type: 'number'}, {k: 'pasto_max', t: 'Fracción máx. de pasto en el forraje (0-1)', type: 'number', step: '0.05'}, {k: 'conc_max', t: 'Concentrado máx. (kg MS/d)', type: 'number', step: '0.1'}, {k: 'forraje', t: 'Forraje conservado', type: 'select', opts: [['ensilado', ALIM.ensilado.n], ['heno', ALIM.heno.n]]}, {k: 'paja', t: 'Fracción de paja en el forraje conservado (0-1)', type: 'number', step: '0.05'},
    {k: 'gmd', t: 'Ganancia diaria (kg/d, novillas y terneros)', type: 'number', step: '0.05'}, {k: 'lm_kg', t: 'Leche materna kg/d · vacío = según edad del ternero', type: 'number', step: '0.5'}, {k: 'corr_g', t: 'Corrector mineral (g/animal·día)', type: 'number'}], {...cur, pv: a.lotes[id]?.pv || '', lm_kg: a.lotes[id]?.lm_kg ?? ''});
   C.modal('Ajustar grupo · ' + esc(GN(id)), f, [{label: 'Valores por defecto', fn: () => { delete a.lotes[id]; C.alim._dirty = true; C.db.touch(); this.draw(); }}, {label: 'Cancelar'}, {label: 'Guardar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; const o = {}; Object.entries(v).forEach(([k, val]) => { if (val !== '' && val != null) o[k] = val; }); a.lotes[id] = o; C.alim._dirty = true; C.db.touch(); this.draw(); }}]); }); },
 balance(b, d, a, st) { const P = st.parcelas, ha = st.ha; const mes = st.mes;
  b.innerHTML = `<div class="grid g4"><div class="card kpi"><div class="v">${fmt(st.oferta)} kg MS/d</div><div class="l">Oferta (crecimiento) de los 5 prados · ${fmt(st.oferta / Math.max(ha, 0.01), 0)} kg MS/ha·d</div></div><div class="card kpi"><div class="v">${fmt(st.demPasto)} kg MS/d</div><div class="l">Demanda de pasto del lote de casa (${st.nCasa} animales)</div></div><div class="card kpi"><div class="v" style="color:${st.balance < 80 ? 'var(--warn)' : 'var(--ok)'}">${st.balance > 300 ? '>300' : fmt(st.balance, 0)} %</div><div class="l">Balance oferta / demanda</div></div><div class="card kpi"><div class="v">${st.diasPasto > 365 ? '∞' : fmt(st.diasPasto, 0)} d</div><div class="l">Días de pasto disponible (stock en pie ${fmt(st.stockP / 1000, 1)} t MS)</div></div></div>
  <div class="card" style="margin-top:12px"><h3>Carga ganadera</h3><table class="t">${[['Lote de casa en los 5 prados', `${st.nCasa} animales · ${fmt(st.ugmCasa, 1)} UGM · ${fmt(st.ugmCasa / Math.max(ha, 0.01), 2)} UGM/ha sobre ${fmt(ha, 2)} ha`], ['Rebaño completo', `${st.nAct} animales · ${fmt(st.ugmTot, 1)} UGM (${fmt(st.ugmTot / Math.max(ha, 0.01), 1)} UGM/ha si todo estuviera en estas parcelas)`], ['Otros pastos (fuera del plano)', `${st.nOtros} animales · demanda estimada ${fmt(st.demOtros)} kg MS/d · sin datos de oferta en CUEVA`]].map(([k, v]) => `<tr><td class="muted">${k}</td><td>${esc(v)}</td></tr>`).join('')}</table>
   <div class="small" style="margin-top:6px">Las 5 parcelas solo soportan el lote de casa; el rebaño completo no cabe en ellas. ${esc(NOTA_LOTES)} Por eso este balance solo cuenta los animales que realmente están en estos prados. Factores UGM tipo PAC (vaca y toro 1; novilla 0,6; ternero 0,4).</div></div>
  <div class="card" style="margin-top:12px"><h3>Parcelas (oferta de pasto)</h3><table class="t"><tr><th>Parcela</th><th>SIGPAC</th><th>ha</th><th>Pasto en pie</th><th>Disponible t MS</th><th>Crecimiento kg MS/ha·d</th><th>Oferta kg MS/d</th><th>Animales</th><th>Fuente</th></tr>${P.map(p => `<tr><td><b>${esc(p.nombre)}</b></td><td class="mono small">${esc(p.sigpac || '')}</td><td class="n">${fmt(p.ha, 2)}</td><td>${meter(p.bio, p.bio < 35 ? 'b' : p.bio < 60 ? 'w' : 'ok')}<span class="small">${fmt(p.bio, 0)} %</span></td><td class="n">${fmt(p.stock / 1000, 1)}</td><td class="n">${fmt(p.g, 0)}</td><td class="n">${fmt(p.oferta)}</td><td class="n">${p.animales}</td><td class="small muted">${esc(p.fuente.slice(0, 80))}${p.fuente.length > 80 ? '…' : ''}</td></tr>`).join('')}</table>
  <div class="small muted" style="margin-top:6px">Pasto en pie: índice de biomasa del gemelo (0-100 %) × 2.500 kg MS/ha aprovechables. Fracción del forraje que viene del pasto este mes: ${fmt(MES_PASTO[mes] * 100, 0)} % (semiextensivo; el resto, bolas de hierba ensilada y heno). ${esc(CURVA_F)}.</div></div>
  <div class="card" style="margin-top:12px"><h3>Curva anual de crecimiento (kg MS/día, ${fmt(ha, 2)} ha) frente a la demanda actual del lote de casa</h3><canvas class="chart" id="cb"></canvas><div class="legend"><span><i style="background:#3ecf8e"></i>oferta mensual típica</span><span><i style="background:#ff5468"></i>demanda actual de pasto (lote de casa)</span></div></div>`;
  this.chart(b, '#cb', [{data: CURVA.map(g => g * ha), color: '#3ecf8e', bar: 1}, {data: CURVA.map(() => st.demPasto), color: '#ff5468'}], {labels: ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'], min: 0}); },
 agua(b, d, a, st) { const AB = Object.entries(a.abrevaderos); const G = a.agua_general;
  b.innerHTML = `<div class="grid g4"><div class="card kpi"><div class="v">${fmt(st.aguaTot)} L/d</div><div class="l">Necesidad estimada del rebaño (${st.nAct} animales)</div></div><div class="card kpi"><div class="v">${fmt(st.t24, 1)} °C · ITH ${fmt(st.ith, 0)}</div><div class="l">${st.ith > 72 ? 'Calor: necesidad aumentada' : 'Sin estrés por calor (ITH ≤ 72)'}</div></div><div class="card kpi"><div class="v">${fmt(G.contador_m3, 1)} m³</div><div class="l">Contador general · ${fmt(G.lph || 0, 0)} L/h ahora</div></div><div class="card kpi"><div class="v" style="color:${AB.some(([, x]) => x.fuga_detectada) || G.fuga_detectada ? 'var(--bad)' : 'var(--ok)'}">${AB.filter(([, x]) => x.fuga_detectada).length + (G.fuga_detectada ? 1 : 0)}</div><div class="l">Fugas detectadas (caudal mínimo nocturno)</div></div></div>
  <div class="card" style="margin-top:12px"><h3>Abrevaderos (neuronas con nivel + contador de pulsos)</h3><table class="t"><tr><th>Abrevadero</th><th>Zona</th><th>Animales</th><th>Nivel</th><th>Necesidad L/d</th><th>Hoy L</th><th>Caudal L/h</th><th>Mín. nocturno</th><th>Estado</th><th></th></tr>
  ${AB.map(([nid, x]) => { const n = C.db.get('neuronas', nid); const z = C.db.get('zonas', n?.zona); return `<tr><td>${esc(n?.nombre || nid)}</td><td>${esc(z?.nombre || '')}</td><td class="n">${(d.animales || []).filter(y => y.zona === n?.zona && y.estado !== 'baja').length}</td><td>${n?.nivel != null ? meter(n.nivel, n.nivel < 25 ? 'b' : 'ok') + `<span class="small">${Math.round(n.nivel)} %</span>` : '—'}</td><td class="n">${fmt(x.esperado_l || 0)}</td><td class="n">${fmt(x.hoy_l)}</td><td class="n">${fmt(x.lph || 0, 0)}</td><td class="n">${x.noche_eval != null ? fmt(x.noche_eval, 0) + ' L/h' : '—'}</td><td>${x.fuga_detectada ? '<span class="tag b">posible fuga</span>' : x.fuga_lph ? '<span class="tag w">fuga simulada (sin evaluar)</span>' : '<span class="tag ok">normal</span>'}</td><td><button class="btn s" data-f="${nid}">${x.fuga_lph ? 'Reparar' : 'Simular fuga'}</button></td></tr>`; }).join('')}
  <tr><td>Otros pastos (fuera del plano)</td><td>${esc(C.db.get('zonas', 'zon_otros')?.nombre || 'Otros pastos')}</td><td class="n">${st.nOtros}</td><td>—</td><td class="n">${fmt(st.aguaOtros)}</td><td colspan="5" class="small muted">sin contador CUEVA (fuentes, arroyos o abrevaderos de los pastos comunales)</td></tr></table>
  <div class="small muted" style="margin-top:6px">Detección de fugas por caudal mínimo nocturno (00-05 h): de noche el ganado apenas bebe; si el caudal mínimo supera max(8 L/h; 45 % del caudal medio esperado) se marca posible fuga a las 06:00. <b>Necesidad de agua (estimación):</b> vacuno de carne, MS sólida ingerida × L/kg MS según la temperatura media de 24 h (≈ 3,5 L/kg con frío, ≈ 5,5 a 25 °C, ≈ 8 a 32 °C; orden de magnitud de Winchester y Morris, 1956, recogido en NRC Beef Cattle 2000) + ≈ 1 L por kg de leche materna que produce la vaca con cría; se descuenta la mitad del agua que trae el pasto; +1,5 % por punto de ITH > 72. Los terneros lactantes beben poco (gran parte del agua les llega con la leche materna). Es una estimación (P): el consumo real lo dan los contadores.</div></div>`;
  C.$$('[data-f]', b).forEach(x => x.onclick = () => { const ab = a.abrevaderos[x.dataset.f]; ab.fuga_lph = ab.fuga_lph ? 0 : 35; if (!ab.fuga_lph) ab.fuga_detectada = false; C.db.touch(); this.draw(); }); },
 purines(b, d, a, st) { const F = a.fosa, fe = C.alim.fosaEstado(), E = a.estercolero, ee = C.alim.estercoleroEstado(); const ms0 = a.reloj; const cal = []; for (let k = 0; k < 14; k++) cal.push({ms: ms0 + k * DIA, ...C.alim.aptitudPurin(ms0 + k * DIA)});
  const year = new Date(ms0).getFullYear(); const apl = (d.aplicaciones_purin || []); const prados = (d.zonas || []).filter(z => z.tipo === 'Prado / pasto'); const tipoAp = x => x.tipo || (x.t != null && x.m3 == null ? 'Estiércol' : 'Purín');
  const nPorParcela = prados.map(z => { const L = apl.filter(x => x.zona === z.id && x.fecha.startsWith(String(year))); const ha = z.sup_m2 / 1e4; const n = L.reduce((s, x) => s + (x.kg_n || 0), 0); return {z, ha, n, nha: n / ha, m3: L.filter(x => tipoAp(x) === 'Purín').reduce((s, x) => s + (x.m3 || 0), 0), t: L.filter(x => tipoAp(x) === 'Estiércol').reduce((s, x) => s + (x.t || 0), 0)}; });
  b.innerHTML = `<div class="grid g4">${E ? `<div class="card kpi"><div class="v">${fmt(E.t)} / ${E.capacidad_t} t</div><div class="l">Estercolero · estiércol sólido con paja (${fmt(ee.pct, 0)} %)</div>${meter(ee.pct, ee.dias <= 10 ? 'b' : ee.dias <= 30 ? 'w' : 'ok')}</div><div class="card kpi"><div class="v">${fmt(ee.dia, 2)} t/d</div><div class="l">Estiércol producido · lleno en ${ee.dias > 999 ? '—' : fmt(ee.dias, 0) + ' d'}</div></div>` : ''}
   <div class="card kpi"><div class="v">${fmt(F.volumen_m3)} / ${F.capacidad_m3} m³</div><div class="l">Fosa de purines y lixiviados (${fmt(fe.pct, 0)} %)</div>${meter(fe.pct, fe.dias <= 10 ? 'b' : fe.dias <= 30 ? 'w' : 'ok')}</div><div class="card kpi"><div class="v">${fmt(fe.dia, 2)} m³/d</div><div class="l">Entrada: lixiviados ${fmt(st.purDeyec, 2)} + limpieza ${fmt(st.purLimp, 2)} + lluvia · llena en ${fe.dias > 999 ? '—' : fmt(fe.dias, 0) + ' d'}</div></div></div>
  <div class="small muted" style="margin-top:6px">Rebaño de carne en la nave con cama de paja: la mayor parte de las deyecciones sale como <b>estiércol sólido</b> (≈ ${Object.entries(ESTIERCOL_T_ANO).map(([k, v]) => `${GN(k).toLowerCase()} ${v}`).join(', ')} t/animal·año si estuvieran estabulados todo el año; orientativo, P) y una parte pequeña como <b>purín</b> (lixiviados del estercolero y aguas de limpieza). Fracción del rebaño en la nave este mes: ${fmt(MES_ESTAB[st.mes] * 100, 0)} %; el resto del tiempo las deyecciones quedan en el pasto. Nitrógeno: estiércol ${E ? E.n_kg_t : '—'} kg N/t, purín ${F.n_kg_m3} kg N/m³ (P; confirmar con análisis).</div>
  <div class="card" style="margin-top:12px"><h3>Calendario de aplicación (14 días · previsión local)</h3><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px">${cal.map(c => `<div class="li" style="flex-direction:column;border-color:${c.apta ? 'var(--ok)' : 'var(--bad)'}"><b>${new Date(c.ms).toLocaleDateString('es-ES', {weekday: 'short', day: '2-digit', month: '2-digit'})}</b><span class="tag ${c.apta ? (c.aviso ? 'w' : 'ok') : 'b'}">${c.apta ? 'apta' : 'NO apta'}</span><span class="small muted">${fmt(c.d.precip, 1)} mm · ${fmt(c.d.tmin, 0)}/${fmt(c.d.tmax, 0)} °C${c.d.suelo != null ? ' · suelo ' + c.d.suelo.toFixed(2) : ''}</span>${c.motivos.length ? `<span class="small" style="color:var(--bad)">${esc(c.motivos.join('; '))}</span>` : c.aviso ? `<span class="small" style="color:var(--warn)">${esc(c.aviso)}</span>` : ''}</div>`).join('')}</div>
   <div class="small muted" style="margin-top:6px">Criterios de bloqueo (estiércol y purín): suelo helado/nevado, suelo saturado (≥ 0,42 m³/m³), lluvia ≥ 10 mm en 24 h previas o ≥ 15 mm previstos en 48 h. Fuente meteorológica: ${esc(cal[0].d.fuente)}.</div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Registro de aplicaciones<span class="sp"></span><button class="btn s p" id="bApl">＋ Registrar aplicación</button></h3><div id="at"></div></div>
   <div class="card"><h3>Nitrógeno orgánico aplicado ${year} por parcela</h3><table class="t"><tr><th>Parcela</th><th>SIGPAC</th><th>Estiércol t</th><th>Purín m³</th><th>kg N/ha</th><th>Ref. 170 (solo ZV)</th></tr>${nPorParcela.map(p => `<tr><td>${esc(p.z.nombre)}</td><td class="mono small">${esc(p.z.sigpac || '')}</td><td class="n">${fmt(p.t)}</td><td class="n">${fmt(p.m3)}</td><td class="n">${fmt(p.nha, 0)}</td><td>${meter(p.nha / 170 * 100, p.nha > 170 ? 'b' : p.nha > 140 ? 'w' : 'ok')}</td></tr>`).join('')}</table>
    <div class="small muted" style="margin-top:6px">Solo cuenta lo aplicado con máquina en los 5 prados; las deyecciones que deja el ganado al pastar no se registran aquí.</div></div></div>
  <div class="card" style="margin-top:12px"><h3>Normativa de nitratos, estiércoles y purines</h3><div class="small">
   <div class="li"><span class="tag ok">V</span><div class="tx"><b>RD 47/2022</b> (protección de las aguas frente a nitratos agrarios; transpone la Directiva 91/676/CEE): designación de zonas vulnerables y programas de actuación por las CCAA; límite de 170 kg N/ha·año de estiércol en zonas vulnerables; códigos de buenas prácticas agrarias.</div></div>
   <div class="li"><span class="tag b">NV</span><div class="tx"><b>Villafufre (Cantabria) y zonas vulnerables:</b> en las fuentes consultadas (nov-2026) no consta ninguna zona vulnerable designada en Cantabria; si es así, el programa de actuación y el límite de 170 kg N/ha no serían obligatorios en Villafufre. NO verificado en el BOC: confirmar con la Consejería (Medio Ambiente / Desarrollo Rural) antes de darlo por cierto. CUEVA muestra el 170 solo como referencia.</div></div>
   <div class="li"><span class="tag w">P</span><div class="tx"><b>RD 1051/2022</b> (nutrición sostenible de suelos agrarios; BOE-A-2022-23052, modificado por RD 934/2025): plan de abonado y registro de aplicaciones (incluidas las de estiércoles y purines); prohibición de fertilizar suelos encharcados/hidromorfos, helados o nevados; condiciones cerca de cursos de agua y técnicas de aplicación de bajas emisiones. Distancias, plazos de incorporación y técnicas exactas: pendiente de verificar en el texto consolidado.</div></div>
   <div class="li"><span class="tag w">P</span><div class="tx"><b>RD 1053/2022</b> (ordenación de granjas bovinas): gestión de estiércoles y capacidad de almacenamiento suficiente (estercolero y fosa); plan de producción y gestión de estiércoles. Capacidad mínima exigible (meses): NV; según la normativa vigente, confirmar con la OCA.</div></div>
   <div class="li"><span class="tag m">BP</span><div class="tx"><b>Buena práctica sanitaria:</b> dejar ≥ 3-4 semanas entre el abonado orgánico y el pastoreo de la parcela; no aplicar en pendientes fuertes antes de lluvias.</div></div></div></div>`;
  C.$('#at', b).appendChild(C.table(apl.slice().sort((x, y) => y.fecha.localeCompare(x.fecha)), [{k: 'fecha', t: 'Fecha', f: x => C.d(x.fecha) + (x.demo ? ' <span class="tag m">DEMO</span>' : '')}, {k: 'zona', t: 'Parcela', f: x => esc(C.db.get('zonas', x.zona)?.nombre || x.zona)}, {k: 'tipo', t: 'Tipo', f: x => tipoAp(x)}, {k: 'cant', t: 'Cantidad', n: 1, f: x => tipoAp(x) === 'Estiércol' ? `${fmt(x.t)} t` : `${fmt(x.m3)} m³`}, {k: 'kg_n', t: 'kg N', n: 1}, {k: 'tecnica', t: 'Técnica', f: x => `<span class="small">${esc(x.tecnica)}</span>`}, {k: 'apta', t: 'Día apto', f: x => x.apta ? '<span class="tag ok">sí</span>' : `<span class="tag b">no</span> <span class="small">${esc(x.justificacion || '')}</span>`}], {search: false, h: '40vh'}));
  C.$('#bApl', b).onclick = () => { const f = C.form([{k: 'fecha', t: 'Fecha', type: 'date', def: new Date(a.reloj).toISOString().slice(0, 10), req: 1}, {k: 'zona', t: 'Parcela (recinto SIGPAC)', type: 'select', req: 1, opts: prados.map(z => [z.id, `${z.nombre} · ${z.sigpac || ''}`])}, {k: 'tipo', t: 'Tipo', type: 'select', req: 1, opts: ['Estiércol', 'Purín']}, {k: 'cantidad', t: 'Cantidad (t de estiércol o m³ de purín)', type: 'number', req: 1, def: 20},
    {k: 'tecnica', t: 'Técnica', type: 'select', opts: ['Esparcidor de estiércol', 'Esparcidor de estiércol + incorporación', 'Cuba de purín con tubos colgantes', 'Cuba de purín con zapatas (trailing shoe)', 'Inyección / enterrado', 'Cuba de purín con plato (excepción)', 'Abanico / cañón (no recomendado)']}, {k: 'operario', t: 'Operario', type: 'select', opts: (d.operarios || []).map(o => o.nombre)}, {k: 'justificacion', t: 'Justificación si el día no es apto', type: 'textarea', w: 1}]);
   C.modal('Aplicación de estiércol o purín (registro RD 1051/2022)', f, [{label: 'Cancelar'}, {label: 'Registrar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; const ms = Date.parse(v.fecha + 'T12:00:00'); const ap = C.alim.aptitudPurin(ms); const est = v.tipo === 'Estiércol';
    if (!ap.apta && !String(v.justificacion || '').trim()) { C.toast('Día NO apto: ' + esc(ap.motivos.join('; ')) + '. Indique la justificación o elija otro día.', 'b'); return false; }
    if (est && E && v.cantidad > E.t) { C.toast('No hay tanto estiércol en el estercolero', 'w'); return false; } if (!est && v.cantidad > a.fosa.volumen_m3) { C.toast('No hay tanto purín en la fosa', 'w'); return false; } const z = C.db.get('zonas', v.zona);
    const kgN = +(v.cantidad * (est ? (E?.n_kg_t || 5.5) : a.fosa.n_kg_m3)).toFixed(1);
    C.db.upsert('aplicaciones_purin', {fecha: v.fecha, zona: v.zona, sigpac: z?.sigpac, ha: +(z.sup_m2 / 1e4).toFixed(2), tipo: v.tipo, ...(est ? {t: v.cantidad} : {m3: v.cantidad}), kg_n: kgN, tecnica: v.tecnica, operario: v.operario, apta: ap.apta, motivos: ap.motivos, justificacion: v.justificacion || undefined, lluvia_prev_48h: +ap.prox.toFixed(1)});
    if (est && E) E.t = Math.max(0, E.t - v.cantidad); else a.fosa.volumen_m3 = Math.max(0, a.fosa.volumen_m3 - v.cantidad); C.toast(`Aplicación registrada y sellada · ${v.cantidad} ${est ? 't' : 'm³'} en ${esc(z?.nombre)}`, 'ok'); this.draw(); }}]); }; },
 combustible(b, d, a, st) { const g = a.gasoleo, dias = g.litros / Math.max(0.1, st.gasoleoDia); const E = a.energia; const solar = (d.neuronas || []).filter(n => (n.alim || '').startsWith('Solar'));
  const rad = W.dia(a.reloj).rad_wh_m2; const prod = rad ? E.panel_w * rad / 1000 * 0.75 : null, cons = E.consumo_nodo_w * 24;
  const kwhNodos = (d.neuronas || []).filter(n => (n.alim || '').startsWith('Red')).length * 2 * 24 / 1000, kwhAgua = 0.4 * st.aguaTot / 1000, kwhNave = 1.5 * (0.3 + MES_ESTAB[st.mes]), kwh = kwhNodos + kwhAgua + kwhNave;
  b.innerHTML = `<div class="grid g4"><div class="card kpi"><div class="v">${fmt(g.litros)} L</div><div class="l">Gasóleo agrícola B · depósito ${g.capacidad_l} L</div>${meter(g.litros / g.capacidad_l * 100, dias <= g.plazo_d ? 'b' : dias <= g.plazo_d + 3 ? 'w' : 'ok')}</div><div class="card kpi"><div class="v">${fmt(st.gasoleoDia, 1)} L/d</div><div class="l">Consumo estimado (tractor ${TRACTOR_H[st.mes]} h/d × 11 L/h + quad): reparto de bolas, cama, estiércol</div></div><div class="card kpi"><div class="v">${fmt(dias, 1)} d</div><div class="l">Autonomía (plazo de suministro ${g.plazo_d} d)</div></div><div class="card kpi"><div class="v">${fmt(kwh, 1)} kWh/d</div><div class="l">Electricidad estimada (nave, bombeo de agua y neuronas)</div></div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Partes de consumo<span class="sp"></span><button class="btn s p" id="bPar">＋ Parte</button></h3><div id="pt"></div></div>
   <div class="card"><h3>Electricidad (estimación)</h3><table class="t">${[['Neuronas a red (2 W)', kwhNodos], ['Bombeo de agua (≈0,4 kWh/m³, P)', kwhAgua], ['Iluminación y varios de la nave', kwhNave]].map(([k, v]) => `<tr><td class="muted">${k}</td><td class="n">${fmt(v, 2)} kWh</td></tr>`).join('')}</table>
    <h3 style="margin-top:12px">Neuronas solares (${solar.length})</h3><div class="small">Panel ${E.panel_w} W · batería ${E.bateria_wh} Wh · consumo medio ${E.consumo_nodo_w} W (${fmt(cons, 0)} Wh/d). Producción estimada hoy: ${prod != null ? fmt(prod, 0) + ' Wh (radiación local ' + fmt(rad, 0) + ' Wh/m²)' : '— (sin datos de radiación)'} → ${prod != null ? (prod >= cons ? '<span class="tag ok">balance positivo</span>' : `<span class="tag w">déficit ${fmt(cons - prod, 0)} Wh/d · autonomía de batería ≈ ${fmt(E.bateria_wh * 0.8 / Math.max(1, cons - prod), 0)} d</span>`) : ''}</div>
    <table class="t" style="margin-top:6px">${solar.slice(0, 14).map(n => `<tr><td>${esc(n.nombre)}</td><td style="width:110px">${meter(n.bat ?? 0, (n.bat ?? 0) < 20 ? 'b' : (n.bat ?? 0) < 40 ? 'w' : 'ok')}</td><td class="n">${Math.round(n.bat ?? 0)} %</td></tr>`).join('')}</table></div></div>`;
  C.$('#pt', b).appendChild(C.table(g.partes.slice().reverse(), [{k: 'fecha', t: 'Fecha', f: x => C.d(x.fecha)}, {k: 'maquina', t: 'Máquina', f: x => esc(C.db.get('maquinaria', x.maquina)?.nombre || x.maquina)}, {k: 'horas', t: 'Horas', n: 1}, {k: 'litros', t: 'Litros', n: 1}, {k: 'labor', t: 'Labor'}], {search: false, h: '30vh'}));
  C.$('#bPar', b).onclick = () => { const f = C.form([{k: 'fecha', t: 'Fecha', type: 'date', def: C.today(), req: 1}, {k: 'maquina', t: 'Máquina', type: 'select', req: 1, opts: (d.maquinaria || []).map(m => [m.id, m.nombre])}, {k: 'horas', t: 'Horas', type: 'number', step: '0.1'}, {k: 'litros', t: 'Litros repostados', type: 'number', req: 1}, {k: 'labor', t: 'Labor (siega, ensilado en bolas, reparto de bolas, estiércol…)'}]);
   C.modal('Parte de consumo de gasóleo', f, [{label: 'Cancelar'}, {label: 'Guardar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; g.partes.push(v); const m = C.db.get('maquinaria', v.maquina); if (m && v.horas) m.horas = (m.horas || 0) + v.horas; C.db.touch(); this.draw(); }}]); }; },
});
})();
