'use strict';
(() => {
 const CL = C.clima = {version: '3.0', Z0: 448, LAPSE: -0.0065};
 const K = () => window.CUEVA_CLIMA;
 const MAP = {T: 'temperature_2m', RH: 'relative_humidity_2m', TD: 'dew_point_2m', P: 'precipitation', SN: 'snowfall', WS: 'wind_speed_10m',
  WG: 'wind_gusts_10m', WD: 'wind_direction_10m', SW: 'shortwave_radiation', CC: 'cloud_cover', PS: 'surface_pressure', ST: 'soil_temperature_0_to_7cm',
  SM: 'soil_moisture_0_to_7cm', ET0: 'et0_fao_evapotranspiration', CAPE: 'cape', VIS: 'visibility', PP: 'precipitation_probability'};
 const F = Object.keys(MAP);
 const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
 const r1 = v => v == null || isNaN(v) ? null : Math.round(v * 10) / 10;
 const nz = v => (v == null || isNaN(v)) ? 0 : v;


 const esat = T => 0.6108 * Math.exp(17.27 * T / (T + 237.3));
 const rhFromTd = (T, Td) => clamp(100 * esat(Td) / esat(T), 1, 100);
 const tdFrom = (T, RH) => { const a = Math.log(Math.max(1, RH) / 100) + 17.27 * T / (T + 237.3); return 237.3 * a / (17.27 - a); };
 const u2 = u10 => u10 * 4.87 / Math.log(67.8 * 10 - 5.42);
 const uAt = (u10, h) => u10 * Math.pow(h / 10, 1 / 7);

 const thi = (T, RH) => (1.8 * T + 32) - (0.55 - 0.0055 * RH) * (1.8 * T - 26);

 const thiY = (T, Td) => T + 0.36 * Td + 41.2;

 const thiAdj = (th, ws, rad) => 4.51 + th - 1.992 * ws + 0.0068 * rad;

 const cci = (T, RH, WS, RAD) => {
  const ws = clamp(WS, 0, 20), rad = clamp(RAD, 0, 1200);
  const rhc = Math.exp(0.00182 * RH + 1.8e-5 * T * RH) * (0.000054 * T * T + 0.00192 * T - 0.0246) * (RH - 30);
  const wsc = -6.56 / Math.exp(Math.pow(1 / (2.26 * ws + 0.23), 0.45)) - 0.00566 * ws * ws + 3.33;
  const radc = 0.0076 * rad - 0.00002 * rad * T + 0.00005 * T * T * Math.sqrt(rad) + 0.1 * T - 2;
  return T + rhc + wsc + radc; };

 const wct = (T, vms) => { const v = vms * 3.6; if (T > 10 || v < 4.8) return T; const p = Math.pow(v, 0.16); return 13.12 + 0.6215 * T - 11.37 * p + 0.3965 * T * p; };
 const pMSL = (ps, T, z) => ps * Math.pow(1 - 0.0065 * z / (T + 0.0065 * z + 273.15), -5.257);
 CL.f = {esat, rhFromTd, tdFrom, u2, uAt, thi, thiY, thiAdj, cci, wct, pMSL};




 const ITH_U = [72, 75, 79, 84];
 const ITH_TXT = ['Normal', 'Normal alto (72–74): vigilar a los sensibles', 'Alerta (75–78)', 'Peligro (79–83)', 'Emergencia (≥ 84)'];
 const ithClase = v => { let n = 0; ITH_U.forEach(u => { if (v >= u) n++; }); return {n, txt: ITH_TXT[n]}; };
 const cciCalor = v => v < 25 ? 0 : v < 30 ? 1 : v < 35 ? 2 : v < 40 ? 3 : v < 45 ? 4 : 5;
 const CCI_CAL = ['Sin estrés', 'Leve', 'Moderado', 'Grave', 'Extremo', 'Peligro extremo'];
 const cciFrioAdulto = v => v > 0 ? 0 : v > -10 ? 1 : v > -20 ? 2 : v > -30 ? 3 : v > -40 ? 4 : 5;
 const cciFrioNeonato = v => v > 5 ? 0 : v > 0 ? 1 : v > -5 ? 2 : v > -10 ? 3 : v > -15 ? 4 : 5;
 const NIV = ['Bajo', 'Moderado', 'Alto', 'Muy alto'];
 const SEV = n => n >= 3 ? 'b' : n >= 2 ? 'o' : n >= 1 ? 'w' : 'ok';
 CL.ITH_U = ITH_U; CL.ithClase = ithClase; CL.NIV = NIV; CL.sevDe = SEV;


 const OFF = () => (K()?.meta?.utc_offset_seconds ?? 3600) * 1000;
 const msOf = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13) || 0, +s.slice(14, 16) || 0) - OFF();
 const lastSun = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return d.getUTCDate() - d.getUTCDay(); };
 const madOff = ms => { const d = new Date(ms), y = d.getUTCFullYear(); const a = Date.UTC(y, 2, lastSun(y, 2), 1), b = Date.UTC(y, 9, lastSun(y, 9), 1); return ms >= a && ms < b ? 2 : 1; };
 const p2 = n => String(n).padStart(2, '0');

 const iso = ms => { const o = madOff(ms), d = new Date(ms + o * 3.6e6); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}T${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}+0${o}:00`; };
 const locParts = ms => { const o = madOff(ms), d = new Date(ms + o * 3.6e6); return {y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), dow: d.getUTCDay()}; };
 const toMs = x => x == null ? Date.now() : typeof x === 'number' ? x : x instanceof Date ? x.getTime() : (/[zZ]|[+-]\d\d:?\d\d$/.test(x) ? Date.parse(x) : msOf(x.length <= 10 ? x + 'T00:00' : x));
 const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
 CL.hora = ms => { const p = locParts(toMs(ms)); return `${DIAS[p.dow]} ${p.d} ${p2(p.h)}:00`; };
 CL.iso = iso; CL.toMs = toMs; CL.locParts = locParts;


 let S = null;
 const build = () => {
  if (S) return S; const X = K(); if (!X || !X.hist) return null;
  const t0 = performance.now(); const h = X.hist, p = X.prev || {time: []};
  const s = {t: [], ms: [], src: []}; F.forEach(f => s[f] = []);
  h.time.forEach((tt, i) => { s.t.push(tt); s.ms.push(msOf(tt)); s.src.push(0); F.forEach(f => { const a = h[MAP[f]]; s[f].push(a && a[i] != null ? a[i] : NaN); }); });
  const lastH = s.ms[s.ms.length - 1]; const at = new Map(s.ms.map((m, i) => [m, i]));
  p.time.forEach((tt, i) => { const m = msOf(tt);
   if (m <= lastH) { const j = at.get(m); if (j != null) ['CAPE', 'VIS', 'PP'].forEach(f => { const a = p[MAP[f]]; if (a && a[i] != null) s[f][j] = a[i]; }); return; }
   s.t.push(tt); s.ms.push(m); s.src.push(1); F.forEach(f => { const a = p[MAP[f]]; s[f].push(a && a[i] != null ? a[i] : NaN); }); });
  const n = s.t.length; s.n = n; s.iPrev = s.src.indexOf(1); if (s.iPrev < 0) s.iPrev = n;

  s.ITH = new Float32Array(n); s.ITHY = new Float32Array(n); s.ITHA = new Float32Array(n); s.CCI = new Float32Array(n); s.WCT = new Float32Array(n); s.NAV = new Float32Array(n);
  for (let i = 0; i < n; i++) { const T = s.T[i], RH = s.RH[i], w2 = u2(nz(s.WS[i])), sw = nz(s.SW[i]);
   s.ITH[i] = thi(T, RH); s.ITHY[i] = thiY(T, isNaN(s.TD[i]) ? tdFrom(T, RH) : s.TD[i]); s.ITHA[i] = thiAdj(s.ITH[i], w2, sw);
   s.CCI[i] = cci(T, RH, w2, sw); s.WCT[i] = wct(T, nz(s.WS[i])); s.NAV[i] = naveDe(T, RH, sw, nz(s.WS[i])).ith; }

  s.clim = Array.from({length: 12}, () => Array.from({length: 24}, () => ({n: 0})));
  for (let i = 0; i < s.iPrev; i++) { const lp = locParts(s.ms[i]), c = s.clim[lp.m][lp.h]; c.n++;
   F.forEach(f => { const v = s[f][i]; if (!isNaN(v)) { c[f] = (c[f] || 0) + v; c['n' + f] = (c['n' + f] || 0) + 1; } }); }
  s.clim.forEach(M => M.forEach(c => F.forEach(f => { c[f] = c['n' + f] ? c[f] / c['n' + f] : NaN; })));

  const D = []; const di = new Map(); let cur = null;
  for (let i = 0; i < n; i++) { const f = s.t[i].slice(0, 10);
   if (!cur || cur.f !== f) { cur = {f, i0: i, i1: i, n: 0, src: 0, tmax: -99, tmin: 99, ts: 0, rh: 0, rhmin: 100, p: 0, hl: 0, sn: 0, et0: 0, sw: 0, ws: 0, wg: 0, sm: 0, st: 0,
     ithmax: 0, ithmin: 999, iths: 0, h72: 0, h75: 0, h79: 0, hpd: 0, ccimax: -99, ccimin: 99, cape: NaN, vis: NaN, wctmin: 99, navmax: 0, culi: 0, mosca: 0, tabano: 0, neu: 0}; di.set(f, D.length); D.push(cur); }
   const d = cur, T = s.T[i]; d.i1 = i; d.n++; if (s.src[i]) d.src = 1;
   d.tmax = Math.max(d.tmax, T); d.tmin = Math.min(d.tmin, T); d.ts += T; d.rh += s.RH[i]; d.rhmin = Math.min(d.rhmin, s.RH[i]);
   d.p += nz(s.P[i]); if (s.P[i] >= 0.1) d.hl++; d.sn += nz(s.SN[i]); d.et0 += nz(s.ET0[i]); d.sw += nz(s.SW[i]) * 0.0036; d.ws += nz(s.WS[i]); d.wg = Math.max(d.wg, nz(s.WG[i]));
   d.sm += nz(s.SM[i]); d.st += nz(s.ST[i]); const th = s.ITH[i]; d.ithmax = Math.max(d.ithmax, th); d.ithmin = Math.min(d.ithmin, th); d.iths += th;
   if (th >= 72) d.h72++; if (th >= 75) d.h75++; if (th >= 79) d.h79++; d.ccimax = Math.max(d.ccimax, s.CCI[i]); d.ccimin = Math.min(d.ccimin, s.CCI[i]);
   if (!isNaN(s.CAPE[i])) d.cape = Math.max(nz(d.cape), s.CAPE[i]); if (!isNaN(s.VIS[i])) d.vis = Math.min(isNaN(d.vis) ? 1e9 : d.vis, s.VIS[i]);
   d.wctmin = Math.min(d.wctmin, s.WCT[i]); d.navmax = Math.max(d.navmax, s.NAV[i]);
   const a = vecHora(s, i); if (a.culi) d.culi++; if (a.mosca) d.mosca++; if (a.tabano) d.tabano++; if (a.neu) d.neu++; if (a.pdia && th >= 75) d.hpd++; }
  D.forEach(d => { d.tmed = d.ts / d.n; d.rh /= d.n; d.ws /= d.n; d.sm /= d.n; d.st /= d.n; d.ithmed = d.iths / d.n; d.completo = d.n >= 23;
   d.doy = Math.round((Date.UTC(+d.f.slice(0, 4), +d.f.slice(5, 7) - 1, +d.f.slice(8, 10)) - Date.UTC(+d.f.slice(0, 4), 0, 0)) / 864e5);
   d.helada = d.tmin <= 0; d.lluvioso = d.p >= 1;
   d.past_red = d.hpd >= 3; });

  D.forEach((d, k) => { let a3 = 0, a7 = 0, a30 = 0, e30 = 0; for (let j = k; j >= 0 && j > k - 30; j--) { if (j > k - 3) a3 += D[j].p; if (j > k - 7) a7 += D[j].p; a30 += D[j].p; e30 += D[j].et0; } d.p3 = a3; d.p7 = a7; d.p30 = a30; d.et30 = e30; });

  D.forEach((d, k) => { const pr = D[k - 1]; d.salto = (pr ? Math.abs(d.tmed - pr.tmed) >= 5 : false) || (d.tmax - d.tmin) >= 12;
   d.neuN = d.neu >= 16 && d.wctmin <= 0 && (d.salto || d.wg >= 15) ? 3 : d.neu >= 12 && (d.salto || d.wctmin <= 2) ? 2 : (d.neu >= 12 || d.salto) ? 1 : 0;
   d.diaN = (d.p3 >= 60 && d.tmed >= 5) ? 3 : (d.p3 >= 40 && d.tmed >= 5) || d.p7 >= 80 ? 2 : d.p3 >= 20 ? 1 : 0; });
  s.D = D; s.di = di;

  const Mo = []; const mi = new Map();
  D.forEach(d => { const m = d.f.slice(0, 7); let o = Mo[mi.get(m)]; if (!o) { o = {mes: m, dias: 0, src: 0, tmax: -99, tmin: 99, ts: 0, p: 0, ndl: 0, et0: 0, sw: 0, d72: 0, d75: 0, d79: 0, d84: 0, dmed72: 0, h72: 0, h75: 0, heladas: 0, past_red: 0, ccimax: -99, culi: 0, mosca: 0, neu: 0, barro: 0}; mi.set(m, Mo.length); Mo.push(o); }
   o.dias++; if (d.src) o.src = 1; o.tmax = Math.max(o.tmax, d.tmax); o.tmin = Math.min(o.tmin, d.tmin); o.ts += d.tmed; o.p += d.p; if (d.p >= 1) o.ndl++; o.et0 += d.et0; o.sw += d.sw;
   if (d.ithmax >= 72) o.d72++; if (d.ithmax >= 75) o.d75++; if (d.ithmax >= 79) o.d79++; if (d.ithmax >= 84) o.d84++; if (d.ithmed >= 72) o.dmed72++; o.h72 += d.h72; o.h75 += d.h75; if (d.helada) o.heladas++;
   if (d.past_red) o.past_red++; o.ccimax = Math.max(o.ccimax, d.ccimax);
   if (d.culi >= 3) o.culi++; if (d.mosca >= 4) o.mosca++; if (d.neuN >= 2) o.neu++; if (d.diaN >= 2) o.barro++; });
  Mo.forEach(o => { o.tmed = o.ts / o.dias; o.balance = o.p - o.et0; o.completo = o.dias >= 28;

   o.Mt = o.tmed < 10 ? 0 : clamp(o.ndl * ((o.p - o.et0) / 25.4 + 5), 0, 100); });
  s.M = Mo; s.mi = mi;
  s.ms_build = Math.round(performance.now() - t0);
  return (S = s);
 };
 CL.datos = () => build();


 function naveDe(T, RH, SW, WS) { const dT = 1.0 + 2.0 * Math.min(1, SW / 800) * (1 - 0.5 * Math.min(1, WS / 5)); const e = esat(T) * RH / 100 + 0.15;
  const Ti = T + dT, RHi = clamp(100 * e / esat(Ti), 1, 100); return {T: Ti, RH: RHi, ith: thi(Ti, RHi)}; }
 CL.nave = naveDe;


 function vecHora(s, i) { const T = s.T[i], w = u2(nz(s.WS[i])), P = nz(s.P[i]), sw = nz(s.SW[i]), H = (s.ms[i] / 3.6e6 + madOff(s.ms[i])) % 24 | 0, RH = s.RH[i];
  const crep = (H >= 5 && H <= 10) || (H >= 18 && H <= 23);
  return {culi: crep && T >= 10 && w < 3 && P < 1,
   mosca: sw > 50 && T >= 18 && w < 4 && P < 0.2,
   tabano: sw > 300 && T >= 22 && w < 3 && P < 0.1,
   neu: T <= 10 && T > -10 && (RH >= 90 || P >= 0.2),
   pdia: H >= 10 && H <= 19};
 }


 let ZC = null;
 CL.zonas = () => { if (ZC) return ZC; const G = window.CUEVA_GIS, T2 = window.CUEVA_T2; const dz = C.db?.data?.zonas;
  const ter = G?.resumen?.terreno?.por_parcela || {}; const rad = T2?.radio?.por_parcela || {};
  let list = (dz || []).filter(z => z.tipo === 'Prado / pasto').map(z => ({id: z.id, nombre: z.nombre, refcat: (z.refcat || '').slice(0, 14), cota: z.cota, pend: z.pendiente, ha: (z.sup_m2 || 0) / 1e4}));
  if (!list.length && G) list = G.parcelas.features.map(f => { const p = f.properties; return {id: 'zon_' + p.refcat.slice(-5), nombre: `${p.paraje || 'Prado'} (${p.poligono}/${p.parcela})`, refcat: p.refcat, cota: p.terreno?.cota_media_m, pend: p.terreno?.pendiente_media_pct, ha: p.area_ha}; });
  list.forEach(z => { const t = ter[z.refcat] || {}, r = rad[z.refcat] || {}; z.cota ??= t.cota_media_m ?? CL.Z0; z.pend ??= t.pendiente_media_pct ?? 20; z.cmin = t.cota_min_m ?? z.cota; z.cmax = t.cota_max_m ?? z.cota;
   z.p30 = t.pct_sup_pendiente_mayor_30 ?? 0; z.p90 = t.pendiente_p90_pct ?? z.pend; z.ruedas = r.pct_ruedas_ok; z.oruga = r.pct_oruga_ok; z.corto = z.nombre.match(/\(([^)]+)\)/)?.[1] || z.nombre; });
  if (list.length) ZC = list; return list; };
 const zonaDe = z => typeof z === 'string' ? (CL.zonas().find(x => x.id === z) || (C.db?.data?.zonas || []).find(x => x.id === z)) : z;
 const cotaDe = z => { if (typeof z === 'number') return z; const o = zonaDe(z); return o ? (o.cota ?? CL.Z0) : CL.Z0; };


 const idxAt = ms => { const s = build(); if (!s) return -1; const a = s.ms; if (ms < a[0] || ms > a[s.n - 1] + 3.6e6) return -1; let lo = 0, hi = s.n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= ms) lo = m; else hi = m - 1; } return lo; };
 CL.idx = idxAt;
 const rec = (i, frac = 0) => { const s = build(), j = Math.min(s.n - 1, i + 1), L = f => { const a = s[f][i], b = s[f][j]; return isNaN(b) ? a : a + (b - a) * frac; };
  const vis = L('VIS');
  return {t: iso(s.ms[i] + frac * 3.6e6), i, fuente: s.src[i] ? 'previsión' : 'histórico (ERA5)', temp: L('T'), hr: L('RH'), td: L('TD'), lluvia: s.P[j], nieve: nz(s.SN[j]),
   viento: L('WS'), racha: L('WG'), dir: s.WD[frac < .5 ? i : j], rad: Math.max(0, L('SW')), nubes: L('CC'), presion_sup: L('PS'), tsuelo: L('ST'), hsuelo: L('SM'), et0: s.ET0[j],
   cape: isNaN(L('CAPE')) ? null : L('CAPE'), visib: isNaN(vis) ? null : vis / 1000, pprob: isNaN(s.PP[j]) ? null : s.PP[j]}; };
 const recClim = ms => { const s = build(), X = K(), p = locParts(ms), c = s.clim[p.m][p.h]; const doy = Math.round((Date.UTC(p.y, p.m, p.d) - Date.UTC(p.y, 0, 0)) / 864e5);
  const nm = X.normales?.[doy] || X.normales?.[String(doy)]; let T = c.T; if (nm) T = nm.tmin + (nm.tmax - nm.tmin) * (0.5 + 0.5 * Math.cos(2 * Math.PI * (p.h - 15) / 24));
  return {t: iso(ms), i: -1, fuente: 'climatología (mes × hora del histórico; normales del día)', temp: T, hr: c.RH, td: tdFrom(T, c.RH), lluvia: c.P, nieve: 0, viento: c.WS, racha: c.WG, dir: c.WD,
   rad: c.SW, nubes: c.CC, presion_sup: c.PS, tsuelo: c.ST, hsuelo: c.SM, et0: c.ET0, cape: null, visib: null, pprob: null}; };

 const ajusta = (m, cota) => { const dz = cota - CL.Z0; if (!dz) return {...m, cota, dz: 0};
  const T = m.temp + CL.LAPSE * dz, td = Math.min(m.td ?? tdFrom(m.temp, m.hr), T);
  const ps = m.presion_sup != null ? m.presion_sup * Math.pow(1 - 0.0065 * dz / (m.temp + 273.15 + 0.0065 * dz), 5.257) : null;
  return {...m, temp: T, td, hr: rhFromTd(T, td), presion_sup: ps, cota, dz}; };
 let NC = {k: -1, v: null};

 CL.now = (zona, cuando) => { const s = build(); if (!s) return null; const ms = toMs(cuando); const key = Math.floor(ms / 60000);
  let m; if (cuando == null && NC.k === key) m = NC.v; else {
   const i = idxAt(ms); if (i >= 0 && i < s.n - 1) m = rec(i, (ms - s.ms[i]) / 3.6e6); else if (i === s.n - 1) m = rec(i, 0); else m = recClim(ms);
   m.presion = pMSL(m.presion_sup, m.temp, CL.Z0); m.cota = CL.Z0; m.dz = 0;
   const dd = i >= 0 ? s.D[s.di.get(s.t[i].slice(0, 10))] : null; if (dd) { m.dia = {tmed: dd.tmed, tmax: dd.tmax, tmin: dd.tmin, p: dd.p, p3: dd.p3, ithmax: dd.ithmax, ithmed: dd.ithmed, et0: dd.et0, p7: dd.p7, h75: dd.h75, hpd: dd.hpd, neu: dd.neu, salto: dd.salto, neuN: dd.neuN, diaN: dd.diaN}; }
   m.lluvia2h = i >= 0 ? nz(s.P[i]) + nz(s.P[Math.min(s.n - 1, i + 1)]) : nz(m.lluvia);
   if (cuando == null) NC = {k: key, v: m}; }
  if (zona == null) return m; const z = zonaDe(zona); const r = ajusta(m, cotaDe(zona)); r.zona = z?.id || null; r.presion = m.presion; return r; };

 CL.serie = (desde, hasta, zona) => { const s = build(); if (!s) return []; const a = toMs(desde ?? s.ms[0]), b = toMs(hasta ?? s.ms[s.n - 1]); const cota = zona != null ? cotaDe(zona) : CL.Z0; const out = [];
  for (let i = Math.max(0, idxAt(a)); i < s.n && s.ms[i] <= b; i++) { if (s.ms[i] < a) continue; let m = rec(i, 0); if (cota !== CL.Z0) m = ajusta(m, cota);
   const w2 = u2(nz(m.viento)); m.ith = thi(m.temp, m.hr); m.ith_adj = thiAdj(m.ith, w2, m.rad); m.cci = cci(m.temp, m.hr, w2, m.rad); m.wct = wct(m.temp, nz(m.viento)); m.ith_nave = s.NAV[i]; out.push(m); }
  return out; };
 CL.diario = (desde, hasta) => { const s = build(); if (!s) return []; const a = desde ? String(desde).slice(0, 10) : '0', b = hasta ? String(hasta).slice(0, 10) : '9'; return s.D.filter(d => d.f >= a && d.f <= b); };
 CL.mensual = () => build()?.M || [];


 const edadD = a => a.fnac ? (Date.now() - Date.parse(a.fnac)) / 864e5 : 999;

 const ANIM = () => (C.db?.data?.animales || []).filter(a => a.estado !== 'baja');
 const criasLocal = v => ANIM().filter(t => (t.categoria || '').startsWith('Ternero') && v.crotal && t.madre === v.crotal);
 const grupoLocal = a => { const c = a.categoria || '';
  if (c.startsWith('Ternero')) return 'terneros'; if (c.startsWith('Novilla')) return 'novillas'; if (c.startsWith('Toro')) return 'toros';
  const cc = typeof C.conCria === 'function' ? C.conCria(a) : criasLocal(a).length > 0; return cc ? 'cria' : 'gestantes'; };
 const GRUPOS = {cria: {t: 'Vacas con cría al pie', ith: 72, f: 'LCI 1970 con margen para sensibles: amamantan y producen más calor (NV)'},
  gestantes: {t: 'Vacas sin cría (gestantes o vacías)', ith: 75, f: 'LCI 1970 (alerta ≥ 75)'},
  novillas: {t: 'Novillas de reposición', ith: 75, f: 'LCI 1970 (alerta ≥ 75)'},
  toros: {t: 'Toros', ith: 72, f: 'calidad seminal sensible al calor (Hansen 2009 · P)'},
  terneros: {t: 'Terneros lactantes (al pie)', ith: 75, f: 'LCI 1970; frío: LCT por edad (P)'}};
 const grupo = a => { let g = null; try { g = typeof C.grupoManejo === 'function' ? C.grupoManejo(a) : null; } catch (e) { g = null; } return GRUPOS[g] ? g : grupoLocal(a); };
 const tGrupo = k => C.GRUPOS_MANEJO?.[k] || GRUPOS[k]?.t || k;
 CL.grupo = grupo; CL.GRUPOS = GRUPOS; CL.tGrupo = tGrupo;

 const oscuro = a => /negr|oscur|tasug/i.test(a.capa || '') || /tudanca/i.test(a.raza || '');
 CL.capaOscura = oscuro;

 const lctTernero = (dias, mojado) => (dias < 21 ? 15 : dias < 60 ? 10 : 5) + (mojado ? 8 : 0);
 CL.lctTernero = lctTernero;
 const consumoPasto = a => ({cria: 12, gestantes: 10, novillas: 7, toros: 12, terneros: edadD(a) > 90 ? 1.5 : 0})[grupo(a)] ?? 10;
 const pesoDe = a => a.peso || ({cria: 550, gestantes: 550, novillas: 380, toros: 800, terneros: Math.min(260, 45 + 1.0 * Math.max(0, edadD(a)))})[grupo(a)] || 500;



 const K_AGUA = {cria: 1.7, gestantes: 1.0, novillas: 1.05, toros: 0.75};
 const aguaAdulto = (T, pv, g) => Math.max(15, pv * (0.055 + 0.0022 * Math.max(0, T - 5)) * (K_AGUA[g] ?? 1));
 const aguaTernero = (T, pv) => Math.max(3, 0.08 * pv * (1 + 0.03 * Math.max(0, T - 20)));
 const aguaDe = (T, a) => { const g = grupo(a); return g === 'terneros' ? aguaTernero(T, pesoDe(a)) : aguaAdulto(T, pesoDe(a), g); };

 CL.aguaVaca = (T, pv = 550, criando = false) => aguaAdulto(T, pv, criando ? 'cria' : 'gestantes');
 CL.agua = aguaDe;



 const donde = (a, Zs) => { if ((Zs || CL.zonas()).some(z => z.id === a.zona)) return 'pasto'; const dz = (C.db?.data?.zonas || []).find(z => z.id === a.zona);
  if (!dz) return a.zona ? 'otros' : (a.pos ? 'nave' : 'otros'); if (dz.tipo === 'Otros pastos' || dz.geom == null) return 'otros'; return 'nave'; };
 CL.donde = donde;

 const partoPronto = a => { if ((a.estado_rep || '').startsWith('Parida')) return true; if (!/Gestante|Cubierta|Inseminada/.test(a.estado_rep || '')) return false;
  let fpp = a.fpp ? Date.parse(a.fpp) : NaN;
  if (isNaN(fpp)) { const sv = (C.db?.data?.reproduccion || []).filter(r => (r.animal === a.id || r.animal === a.crotal) && /Monta|IA/.test(r.tipo || '')).map(r => Date.parse(r.fecha || r.t)).filter(x => !isNaN(x));
   if (sv.length) fpp = Math.max(...sv) + 283 * 864e5; }
  if (isNaN(fpp)) return false; const d = (fpp - Date.now()) / 864e5; return d >= -7 && d <= 21; };
 CL.partoPronto = partoPronto;

 const montaActiva = () => { const an = ANIM(); const toros = an.filter(a => grupo(a) === 'toros'); const vacas = an.filter(a => ['cria', 'gestantes'].includes(grupo(a)));
  const juntos = toros.some(t => vacas.some(v => (t.lote && t.lote === v.lote) || (t.zona && t.zona === v.zona)));
  const sv = (C.db?.data?.reproduccion || []).some(r => /Monta|IA/.test(r.tipo || '') && (Date.now() - Date.parse(r.fecha || r.t)) / 864e5 <= 60);
  return {activa: juntos || sv, toro_con_vacas: juntos, servicios_60d: sv}; };
 CL.montaActiva = montaActiva;


 CL.indices = (m, opts = {}) => { m = m || CL.now(); if (!m) return null; const T = m.temp, RH = m.hr, ws = nz(m.viento), w2 = u2(ws), rad = nz(m.rad);
  const td = m.td ?? tdFrom(T, RH); const ith = thi(T, RH), ithA = thiAdj(ith, w2, rad), c = cci(T, RH, w2, rad), wc = wct(T, ws);
  const mojado = nz(m.lluvia2h ?? m.lluvia) >= 0.2; const nv = naveDe(T, RH, rad, ws);
  const dia = m.dia || {tmed: T, ithmed: ith, ithmax: ith};

  const terneros = [[7, '< 3 semanas'], [40, '3–8 semanas'], [120, '2–6 meses']].map(([dd, lbl]) => { const lct = lctTernero(dd, mojado), tef = Math.min(T, wc), def = lct - tef;
   return {edad: lbl, lct, tef, deficit: def, nivel: def <= 0 ? 0 : def <= 5 ? 1 : def <= 10 ? 2 : 3, energia_extra_pct: Math.max(0, def) * 2}; });

  const lctNeo = lctTernero(0, true), defNeo = lctNeo - Math.min(T, wc) + (mojado ? 2 : 0);
  const cNeo = c - (mojado ? 4 : 0); const nFrioParto = Math.min(3, Math.max(cciFrioNeonato(cNeo), defNeo > 20 ? 3 : defNeo > 15 ? 2 : defNeo > 10 ? 1 : 0));
  const nCalorParto = ith >= 79 ? 2 : ith >= 75 ? 1 : 0; const parto = {nivel: Math.min(3, Math.max(nFrioParto, nCalorParto)), frio: nFrioParto, calor: nCalorParto, deficit_neonato: defNeo,
   txt: nFrioParto >= nCalorParto ? (nFrioParto ? `Hipotermia neonatal: sensación ${r1(Math.min(T, wc))} °C frente a LCT ${lctNeo} °C del ternero mojado` : 'Sin riesgo térmico relevante') : `Calor en el parto (ITH ${Math.round(ith)})`};
  const res = {t: m.t, fuente: m.fuente, cota: m.cota, temp: T, hr: RH, td, viento2m: w2,
   ith, ith_clase: ithClase(ith), ith_yousef: thiY(T, td), ith_adj: ithA, ith_adj_clase: ithClase(ithA),
   cci: c, cci_calor: {n: cciCalor(c), txt: CCI_CAL[cciCalor(c)]}, cci_frio_adulto: {n: cciFrioAdulto(c), txt: CCI_CAL[cciFrioAdulto(c)]}, cci_frio_neonato: {n: cciFrioNeonato(cNeo), txt: CCI_CAL[cciFrioNeonato(cNeo)]},
   wct: wc, mojado, terneros, parto, nave: {temp: nv.T, hr: nv.RH, ith: nv.ith, clase: ithClase(nv.ith), estimado: true}};
  if (opts.ligero) return res;

  const an = ANIM();
  const Tm = dia.tmed ?? T;
  const n = {cria: 0, gestantes: 0, novillas: 0, toros: 0, terneros: 0}; an.forEach(a => { const g = grupo(a); if (g in n) n[g]++; });
  const agua = {vaca_cria_L: aguaAdulto(Tm, 550, 'cria'), vaca_sin_cria_L: aguaAdulto(Tm, 550, 'gestantes'), novilla_L: aguaAdulto(Tm, 380, 'novillas'), toro_L: aguaAdulto(Tm, 800, 'toros'),
   ternero_L: aguaTernero(Tm, 150), total_L: 0, T_dia: Tm, n, estimado: true};
  an.forEach(a => { agua.total_L += aguaDe(Tm, a); });
  agua.txt = Tm >= 25 ? 'Calor: el consumo sube mucho; revisar caudal y limpieza de bebederos en cada parcela' : Tm <= 2 ? 'Frío: vigilar que los bebederos no se hielen' : 'Consumo normal para la época';
  const ithmed = dia.ithmed ?? ith, ithmax = dia.ithmax ?? ith;

  const hpd = m.dia?.hpd ?? (ith >= 75 ? 1 : 0);
  const pastoreo = {nivel: hpd >= 6 ? 3 : hpd >= 3 ? 2 : (hpd >= 1 || ithmax >= 72) ? 1 : 0, horas_calor: hpd, ith_max_dia: ithmax, ith_med_dia: ithmed,
   txt: hpd >= 3 ? `${hpd} h con ITH ≥ 75 entre 10 y 19 h: pastoreo diurno reducido; abrir parcela al amanecer y al anochecer, con sombra y agua` : hpd >= 1 || ithmax >= 72 ? 'Algunas horas templadas: el ganado buscará sombra a mediodía' : 'Sin efecto del calor sobre el pastoreo'};

  const mo = montaActiva();
  const fert = {nivel: ithmax >= 79 ? 2 : ithmax >= 72 ? 1 : 0, ith_max_dia: ithmax, monta: mo.activa,
   txt: ithmax >= 72 ? `ITH máx ${Math.round(ithmax)}: ${mo.activa ? 'en plena monta, ' : ''}la gestación de las vacas baja con ITH ≈ 72 y > 23 °C en la cubrición (Amundson et al. 2006) y la calidad del semen del toro puede resentirse unas 6–8 semanas (Hansen 2009)` : mo.activa ? 'Monta en curso: sin efecto esperado del calor' : 'Sin efecto esperado sobre la fertilidad'};
  if (fert.nivel && !mo.activa) fert.nivel = Math.max(0, fert.nivel - 1);

  const tcalor = ith >= 79 ? 2 : ith >= 75 ? 1 : 0, tfrio = Math.max(0, ...terneros.map(t => t.nivel));
  const terneros_r = {nivel: Math.max(tcalor, tfrio), calor: tcalor, frio: tfrio, n: n.terneros,
   txt: tcalor >= tfrio ? (tcalor ? 'Calor: los terneros necesitan sombra y acceso al agua además de la leche materna' : 'Sin riesgo térmico relevante') : 'Frío: refugio sin corrientes y cama seca para los más jóvenes'};

  const fh = T <= 10 && T > -10 && (RH >= 90 || mojado);
  const neuN = Math.max(m.dia?.neuN ?? 0, fh && wc <= 0 ? 2 : fh ? 1 : 0);
  const neumonia = {nivel: Math.min(3, neuN), frio_humedo: fh, salto: !!m.dia?.salto,
   txt: neuN >= 2 ? `Frío húmedo${m.dia?.salto ? ' y cambio brusco de temperatura' : ''}: riesgo de neumonía en terneros; nave ventilada sin corrientes y cama seca` : neuN ? 'Humedad y frío moderados: vigilar tos, mocos y fiebre en los terneros' : 'Riesgo bajo'};

  const neon = an.filter(a => grupo(a) === 'terneros' && edadD(a) <= 30).length, pp = an.filter(partoPronto).length;
  const diaN = m.dia?.diaN ?? (nz(m.dia?.p3) >= 40 ? 2 : nz(m.dia?.p3) >= 20 ? 1 : 0);
  const diarrea = {nivel: Math.min(3, (neon || pp) ? diaN : Math.max(0, diaN - 1)), neonatos: neon, partos_proximos: pp, lluvia72: m.dia?.p3 ?? null,
   txt: diaN >= 2 ? `Barro y lluvia (${r1(m.dia?.p3 ?? 0)} mm en 72 h): riesgo de diarreas en las parideras${neon ? ` (${neon} terneros ≤ 30 d)` : ''}` : diaN ? 'Suelo húmedo: mantener secas las zonas de parto' : 'Riesgo bajo'};
  res.efectos = {agua, pastoreo, fertilidad: fert, terneros: terneros_r, neumonia, diarrea}; return res;
 };


 CL.semaforo = (m) => { m = m || CL.now(); if (!m) return []; const an = ANIM(); const out = {};
  const nav = naveDe(m.temp, m.hr, nz(m.rad), nz(m.viento)); const cacheZ = {}; const Zs = CL.zonas();
  an.forEach(a => { const g = grupo(a), G = GRUPOS[g]; const o = out[g] ||= {grupo: g, t: tGrupo(g), n: 0, nave: 0, fuera: 0, otros: 0, calor: 0, frio: 0, ith: 0, ithU: G.ith, notas: new Set(), fuente: G.f};
   o.n++; const w = donde(a, Zs), enNave = w === 'nave'; o[w === 'pasto' ? 'fuera' : w]++;
   const mz = enNave ? {...m, temp: nav.T, hr: nav.RH, viento: 0.3, rad: 0, lluvia: 0, lluvia2h: 0} : w === 'pasto' ? (cacheZ[a.zona] ||= CL.now(a.zona)) : m;
   const ith = enNave ? nav.ith : thi(mz.temp, mz.hr); o.ith = Math.max(o.ith, ith);
   const U = G.ith - (oscuro(a) && !enNave ? 2 : 0);

   const ef = ith + (75 - U), nc = ef >= 84 ? 3 : ef >= 79 ? 2 : ef >= 75 ? 1 : 0; o.calor = Math.max(o.calor, nc);
   if (nc && U < G.ith) o.notas.add('capa oscura: umbral −2 (NV)');
   let nf = 0; const tef = Math.min(mz.temp, wct(mz.temp, nz(mz.viento))), moj = !enNave && nz(mz.lluvia2h ?? mz.lluvia) >= 0.2;
   if (g === 'terneros') { const def = lctTernero(edadD(a), moj) - tef; nf = def <= 0 ? 0 : def <= 5 ? 1 : def <= 10 ? 2 : 3; if (nf) o.notas.add(`déficit ${r1(def)} °C frente a la LCT${moj ? ' (pelo mojado)' : ''}${enNave ? ' en nave' : ''}`); }
   else { const c = cci(mz.temp, mz.hr, u2(nz(mz.viento)), nz(mz.rad)); nf = cciFrioAdulto(c); if ((g === 'gestantes' || g === 'cria') && !enNave && partoPronto(a)) { const ip = CL.indices(mz, {ligero: true}).parto; if (ip.frio) { nf = Math.max(nf, ip.frio); o.notas.add('parto a la intemperie: riesgo de hipotermia neonatal'); } } }
   o.frio = Math.max(o.frio, nf); if (nc) o.notas.add(`ITH ${Math.round(ith)} ≥ ${U}${enNave ? ' (nave)' : w === 'otros' ? ' (otros pastos, cota base)' : ''}`); });
  return Object.values(out).map(o => ({...o, nivel: Math.max(o.calor, o.frio), sev: SEV(Math.max(o.calor, o.frio)), notas: [...o.notas]})).sort((a, b) => Object.keys(GRUPOS).indexOf(a.grupo) - Object.keys(GRUPOS).indexOf(b.grupo)); };




 const SOIL = {fc: 0.32, wp: 0.14, zr: 0.6, kc: 0.95, rue: 0.8, fint: 0.75, tb: 4.5, to1: 15, to2: 21, tmax: 33, ERA: {sat: 0.439, fc: 0.347, wp: 0.151}};
 CL.SOIL = SOIL;
 const fT = T => T <= SOIL.tb ? 0 : T < SOIL.to1 ? (T - SOIL.tb) / (SOIL.to1 - SOIL.tb) : T <= SOIL.to2 ? 1 : T < SOIL.tmax ? (SOIL.tmax - T) / (SOIL.tmax - SOIL.to2) : 0;
 const fS = doy => 1 + 0.28 * Math.exp(-Math.pow((doy - 128) / 32, 2)) - 0.12 * Math.exp(-Math.pow((doy - 205) / 30, 2));
 CL.fT = fT; CL.fS = fS;
 const PZ = {};
 const simZona = z => { const k = z.id; if (PZ[k]) return PZ[k]; const s = build(); const dT = CL.LAPSE * (z.cota - CL.Z0);
  const zr = clamp(SOIL.zr - 1.2 * Math.max(0, z.pend / 100 - 0.2), 0.3, SOIL.zr); const TAW = 1000 * (SOIL.fc - SOIL.wp) * zr; let Dr = 0.5 * TAW; const out = [];
  const roC = 0.1 + 0.6 * z.pend / 100;
  s.D.forEach(d => { const T = d.tmed + dT, et0 = d.et0 * (1 + 0.025 * dT), etc = SOIL.kc * et0;
   const ro = Math.max(0, d.p - 8) * roC, pe = d.p - ro; const pdep = clamp(0.55 + 0.04 * (5 - etc), 0.3, 0.8), RAW = pdep * TAW;
   const ks = Dr <= RAW ? 1 : Math.max(0, (TAW - Dr) / ((1 - pdep) * TAW));
   const ft = fT(T), fs = fS(d.doy), par = 0.48 * d.sw; const g = SOIL.rue * par * SOIL.fint * ft * ks * fs * 10;
   Dr = Dr - pe + etc * ks; let dp = 0; if (Dr < 0) { dp = -Dr; Dr = 0; } if (Dr > TAW) Dr = TAW;
   out.push({f: d.f, src: d.src, T, et0, etc, p: d.p, ro, pe, dp, Dr, TAW, RAW, ks, ft, fs, par, g, au: 1 - Dr / TAW}); });
  return (PZ[k] = {z, TAW, zr, roC, dT, d: out}); };
 CL._sim = simZona;
 const hoyF = () => { const s = build(); const i = idxAt(Date.now()); return i >= 0 ? s.t[i].slice(0, 10) : s.D[s.D.length - 1].f; };
 CL.hoy = hoyF;
 const biomasaDe = z => { const dz = (C.db?.data?.zonas || []).find(x => x.id === z.id); return dz?.biomasa != null ? 1500 + 20 * dz.biomasa : 2300; };
 CL.pasto = zonaId => { const s = build(); if (!s) return null; const z = zonaDe(zonaId) || CL.zonas()[0]; if (!z) return null; const Z = CL.zonas().find(x => x.id === z.id) || z;
  if (Z.pend == null) return null;
  const sim = simZona(Z); const f = hoyF(); let k = sim.d.findIndex(x => x.f === f); if (k < 0) k = sim.d.length - 1; const h = sim.d[k];
  const w7 = sim.d.slice(Math.max(0, k - 6), k + 1), prox = sim.d.slice(k + 1, k + 8);
  const media7 = w7.reduce((a, x) => a + x.g, 0) / w7.length, prev7 = prox.length ? prox.reduce((a, x) => a + x.g, 0) / prox.length : null;
  const an = ANIM().filter(a => a.zona === Z.id);

  let lote = an; if (!an.length) { lote = ANIM().filter(a => a.lote === 'casa'); if (!lote.length && !ANIM().some(a => a.lote)) lote = ANIM().filter(a => ['cria', 'terneros'].includes(grupo(a))); }
  const dem = lote.reduce((a, x) => a + consumoPasto(x), 0); const B = biomasaDe(Z), resid = 1500, disp = Math.max(0, B - resid) * Z.ha;
  const neto = dem - media7 * Z.ha; const dias = dem <= 0 ? null : neto <= 0 ? Infinity : disp / neto;
  const mens = {}; sim.d.forEach(x => { const m = x.f.slice(0, 7); const o = mens[m] ||= {mes: m, s: 0, n: 0}; o.s += x.g; o.n++; });
  return {zona: Z.id, nombre: Z.nombre, cota: Z.cota, pendiente: Z.pend, ha: Z.ha, fecha: h.f, T: h.T, crec: h.g, crec7: media7, crec_prev7: prev7, fT: h.ft, fW: h.ks, fS: h.fs, par: h.par,
   biomasa_kg_ha: B, residuo_kg_ha: resid, disponible_kg: disp, demanda_kg_d: dem, lote: an.length ? 'carga actual' : 'lote de casa en rotación (si se mete)', n_animales: lote.length, ugm: lote.reduce((a, x) => a + (typeof C.ugm === 'function' ? nz(C.ugm(x)) : 0), 0), dias_pastoreo: dias,
   agua: {TAW: sim.TAW, Dr: h.Dr, au_pct: 100 * h.au, ks: h.ks, zr: sim.zr},
   serie: sim.d.slice(Math.max(0, k - 59), k + 8).map(x => ({f: x.f, g: x.g, au: x.au, src: x.src, p: x.p})),
   mensual: Object.values(mens).map(o => ({mes: o.mes, crec: o.s / o.n, total: o.s})), anual_kg_ha: sim.d.slice(Math.max(0, k - 364), k + 1).reduce((a, x) => a + x.g, 0)}; };


 CL.carga = () => { const ha = CL.zonas().reduce((a, z) => a + (z.ha || 0), 0); const u = x => typeof C.ugm === 'function' ? nz(C.ugm(x)) : 0; const an = ANIM();
  const casa = an.filter(a => a.lote === 'casa'); const ugmC = casa.reduce((a, x) => a + u(x), 0), ugmT = an.reduce((a, x) => a + u(x), 0);
  return {ha, n_casa: casa.length, n_total: an.length, ugm_casa: ugmC, ugm_total: ugmT, ugm_ha_casa: ha ? ugmC / ha : null, ugm_ha_total: ha ? ugmT / ha : null, con_ugm: typeof C.ugm === 'function'}; };


 CL.suelo = (zonaId, fecha) => { const s = build(); if (!s) return null; const z0 = zonaDe(zonaId); const Z = (z0 && CL.zonas().find(x => x.id === z0.id)) || z0;
  if (!Z) return null; const sim = Z.pend != null ? simZona(Z) : null; const f = fecha ? String(fecha).slice(0, 10) : hoyF(); const k = s.di.get(f) ?? s.D.length - 1, d = s.D[k];
  const th = d.sm, E = SOIL.ERA, rel = (th - E.wp) / (E.fc - E.wp), sat = (th - E.wp) / (E.sat - E.wp);
  const pend = Z.pend ?? 0, steep = (Z.p30 ?? 0) / 100;
  let n = 0; if (th >= E.fc - 0.01 || d.p3 >= 15) n = 1; if (th >= E.fc + 0.03 || d.p3 >= 30) n = 2; if (th >= E.sat - 0.02 || d.p3 >= 60) n = 3;
  if (n && (pend >= 30 || steep >= 0.5)) n = Math.min(3, n + 1); if (n && pend < 20 && steep < 0.15) n = Math.max(0, n - 1);
  const desl = d.p3 >= 80 && pend >= 30 ? 3 : d.p3 >= 60 && pend >= 30 ? 2 : d.p7 >= 120 && pend >= 25 ? 1 : 0;
  const hum = Math.max(0, Math.min(1, (th - E.fc) / (E.sat - E.fc)));
  const trans = {ganado: n >= 2 ? 'No pastorear: pisoteo y daño a la pradera' : n === 1 ? 'Pastoreo corto, sin cargar las zonas bajas ni las de más pendiente' : 'Apto',
   oruga: Z.oruga != null ? Math.round(Z.oruga * (1 - 0.25 * hum)) : null, ruedas: Z.ruedas != null ? Math.max(0, Math.round(Z.ruedas * (1 - 0.6 * hum) - (n >= 2 ? 8 : 0))) : null};
  const sm = sim?.d[k];
  return {zona: Z.id, nombre: Z.nombre, cota: Z.cota, pendiente: pend, fecha: f, theta: th, theta_rel: rel, saturacion: sat, lluvia24: d.p, lluvia72: d.p3, lluvia7d: d.p7,
   balance: sm ? {TAW: sm.TAW, Dr: sm.Dr, au_pct: 100 * sm.au, ks: sm.ks} : null, encharcado: n >= 2, pisoteo: {nivel: n, txt: NIV[n]}, deslizamiento: {nivel: desl, txt: NIV[desl]},
   transitabilidad: trans, sequia: sm ? (sm.au < 0.2 ? 3 : sm.au < 0.35 ? 2 : sm.au < 0.5 ? 1 : 0) : 0}; };


 const LIM = {viento: 12, racha: 15, lluvia_bloq: 2.5, lluvia_aviso: 0.5, visib: 1.0, alt: 40, capsula_racha: 15};
 CL.LIM = LIM;
 const vueloHora = (s, i) => { const ws = nz(s.WS[i]), wg = nz(s.WG[i]), v40 = uAt(ws, LIM.alt), g40 = wg * 1.1, P = nz(s.P[i]), vis = isNaN(s.VIS[i]) ? (s.RH[i] >= 98 && ws < 2 ? 800 : 20000) : s.VIS[i];
  const cape = nz(s.CAPE[i]), T = s.T[i], mot = [], av = [];
  if (v40 > LIM.viento) mot.push(`viento ${r1(v40)} m/s a ${LIM.alt} m`); else if (v40 > LIM.viento - 2) av.push('viento cerca del límite');
  if (g40 > LIM.racha) mot.push(`racha ${r1(g40)} m/s`); else if (g40 > LIM.racha - 2) av.push('rachas cerca del límite');
  if (P > LIM.lluvia_bloq) mot.push(`lluvia ${r1(P)} mm/h`); else if (P > LIM.lluvia_aviso) av.push('lluvia débil');
  if (vis < LIM.visib * 1000) mot.push(`visibilidad ${r1(vis / 1000)} km`); else if (vis < 3000) av.push('visibilidad reducida');
  if (cape >= 300 && P >= 0.5) mot.push('tormenta (CAPE)'); else if (cape >= 150) av.push('inestabilidad');
  if (T <= 3 && s.RH[i] >= 95 && P > 0) mot.push('engelamiento');
  const capOk = wg <= LIM.capsula_racha && P <= LIM.lluvia_bloq && !(T <= 0.5 && s.RH[i] >= 90) && !(cape >= 300 && P >= 0.5) && !(nz(s.SN[i]) > 0);
  return {ok: !mot.length, capsula_ok: capOk, motivos: mot, avisos: av, v40, g40, P, vis, noche: nz(s.SW[i]) < 5}; };
 CL.ventanasVuelo = (horas = 48) => { const s = build(); if (!s) return null; const i0 = Math.max(0, idxAt(Date.now())), i1 = Math.min(s.n, i0 + horas); const H = [], V = []; let w = null;
  for (let i = i0; i < i1; i++) { const v = vueloHora(s, i); v.t = iso(s.ms[i]); v.i = i; H.push(v);
   if (v.ok && v.capsula_ok) { if (!w) w = {desde: v.t, hasta: null, horas: 0, vmax: 0, gmax: 0, noche: 0, avisos: new Set()}; w.horas++; w.hasta = iso(s.ms[i] + 3.6e6); w.vmax = Math.max(w.vmax, v.v40); w.gmax = Math.max(w.gmax, v.g40); if (v.noche) w.noche++; v.avisos.forEach(a => w.avisos.add(a)); }
   else if (w) { V.push(w); w = null; } }
  if (w) V.push(w); V.forEach(x => x.avisos = [...x.avisos]);
  const ok = H.filter(h => h.ok && h.capsula_ok).length;
  return {limites: LIM, horas: H, ventanas: V, pct_apto: H.length ? 100 * ok / H.length : 0, ahora: H[0] || null}; };


 const zonasTxt = zs => zs.map(z => ({id: z.id, nombre: z.nombre, cota: z.cota}));
 let RC = {k: null, v: null};
 CL.riesgos = (horas = 72) => { const s = build(); if (!s) return []; const key = Math.floor(Date.now() / 3.6e6) + ':' + horas; if (RC.k === key) return RC.v;
  const i0 = Math.max(0, idxAt(Date.now())), i1 = Math.min(s.n, i0 + horas); if (idxAt(Date.now()) < 0 || i0 >= s.n - 1) return [];
  const Z = CL.zonas(), an = ANIM();
  const out = [];

  const fuera = a => donde(a, Z) !== 'nave';
  const fueraCalves = an.filter(a => grupo(a) === 'terneros' && fuera(a));
  const fueraParto = an.filter(a => ['gestantes', 'cria'].includes(grupo(a)) && partoPronto(a) && fuera(a));
  const nG = g => an.filter(a => grupo(a) === g).length;

  const scan = (fn) => { let max = 0, pk = null, a = null, b = null; const win = []; let w = null; const zs = new Set();
   for (let i = i0; i < i1; i++) { const r = fn(i); const n = r ? r.n : 0;
    if (n > 0) { if (a == null) a = i; b = i; (r.zs || []).forEach(z => zs.add(z)); if (!w || w.n !== n) { if (w) win.push(w); w = {desde: iso(s.ms[i]), hasta: iso(s.ms[i] + 3.6e6), n}; } else w.hasta = iso(s.ms[i] + 3.6e6); if (n > max || (n === max && pk && r.v > pk.v)) { max = n; pk = {i, v: r.v, txt: r.txt}; } }
    else if (w) { win.push(w); w = null; } }
   if (w) win.push(w); return max ? {nivel: max, desde: iso(s.ms[a]), hasta: iso(s.ms[b] + 3.6e6), pico: {t: iso(s.ms[pk.i]), v: pk.v, txt: pk.txt}, ventanas: win.slice(0, 24), zs: [...zs]} : null; };
  const add = (id, cat, titulo, r, o) => { if (!r) return; const zs = Z.filter(z => r.zs.includes(z.id));
   out.push({id, cat, titulo, nivel: r.nivel, etiqueta: NIV[r.nivel], sev: SEV(r.nivel), desde: r.desde, hasta: r.hasta, pico: r.pico, ventanas: r.ventanas, parcelas: zonasTxt(o.parcelas || zs), ...o, parcelas_: undefined}); };
  const Tz = (i, z) => s.T[i] + CL.LAPSE * (z.cota - CL.Z0); const RHz = (i, z) => rhFromTd(Tz(i, z), Math.min(s.TD[i], Tz(i, z)));


  add('calor', 'Bienestar', 'Estrés térmico (ITH)', scan(i => { let n = 0, v = 0; const zs = [];
   Z.forEach(z => { const th = thi(Tz(i, z), RHz(i, z)); v = Math.max(v, th); const k = th >= 79 ? 3 : th >= 75 ? 2 : th >= 72 ? 1 : 0; if (k) { zs.push(z.id); n = Math.max(n, k); } });
   const th0 = s.ITH[i]; v = Math.max(v, th0); n = Math.max(n, th0 >= 79 ? 3 : th0 >= 75 ? 2 : th0 >= 72 ? 1 : 0);
   const nv = s.NAV[i]; if (nv >= 75) n = Math.max(n, nv >= 79 ? 3 : 2); v = Math.max(v, nv); return {n, v, zs, txt: `ITH ${Math.round(v)}`}; }),
   {afecta: `Vacas con cría al pie (${nG('cria')}; amamantan y producen más calor), toros (${nG('toros')}; fertilidad en la monta), animales de capa oscura y terneros (${nG('terneros')}) sin sombra. Clases LCI: alerta ≥ 75, peligro ≥ 79, emergencia ≥ 84; ≥ 72 vigilancia de los sensibles`,
    accion: 'Sombra (arbolado o sombrajo) y agua limpia a libre disposición en cada parcela (el consumo sube mucho con el calor y con el amamantamiento); pastoreo al amanecer y al anochecer; no mover, arrear, cargar ni pasar por la manga entre 11 y 18 h; vigilar respiración con la boca abierta y babeo, sobre todo en terneros y en el toro; si hay monta, anotar el episodio: la fertilidad del toro puede tardar unas 6–8 semanas en recuperarse.',
    fuente: 'NRC 1971 (ITH) · LCI 1970 (clases) · Mader 2006 · Amundson 2006 · Hansen 2009'});

  if (fueraCalves.length || fueraParto.length) { const minAge = fueraCalves.length ? Math.min(...fueraCalves.map(edadD)) : 0; const zsA = [...new Set([...fueraCalves, ...fueraParto].map(a => a.zona))];
   add('frio_terneros', 'Bienestar', 'Frío, lluvia y viento: terneros y partos', scan(i => { const moj = nz(s.P[i]) >= 0.2 || nz(s.P[Math.max(0, i - 1)]) >= 0.2; let worst = 0, v = -99;
     zsA.forEach(zid => { const z = Z.find(x => x.id === zid) || {cota: CL.Z0}; const T = Tz(i, z), tef = Math.min(T, wct(T, nz(s.WS[i]))); const lct = lctTernero(fueraParto.length ? 0 : minAge, moj); const def = lct - tef; v = Math.max(v, def);
      worst = Math.max(worst, def > 15 ? 3 : def > 10 ? 2 : def > 5 ? 1 : 0); });
     return {n: worst, v, zs: zsA, txt: `déficit ${r1(v)} °C frente a la LCT`}; }),
    {afecta: `${fueraCalves.length} terneros y ${fueraParto.length} vacas con parto próximo o recién paridas a la intemperie (parcelas u otros pastos)`, accion: 'Recoger en la nave o en un refugio a las vacas a punto de parir y a los terneros < 3 semanas: cama profunda de paja seca, sin corrientes (cortavientos); comprobar que el recién nacido mama el calostro en las primeras horas; con frío intenso, más energía en la ración de las madres y forraje de reserva en el pasto.', fuente: 'Carstens 1994 · NRC 2000 · Ames 1980 · Mader 2010 (CCI neonatos)'}); }

  add('helada', 'Pasto e instalaciones', 'Heladas', scan(i => { let n = 0, v = 99; const zs = []; const rad = nz(s.CC[i]) < 30 && nz(s.WS[i]) < 2 && nz(s.SW[i]) < 5;
   Z.forEach(z => { const T = Tz(i, z); v = Math.min(v, T); const k = T <= -3 ? 3 : T <= 0 ? 2 : (T <= 2 && rad) ? 1 : 0; if (k) { zs.push(z.id); n = Math.max(n, k); } }); return {n, v: -v, zs, txt: `${r1(v)} °C`}; }),
   {afecta: 'Bebederos y tuberías, pradera, dron y robots (hielo)', accion: 'Comprobar boyas y tuberías de los abrevaderos (sensores de nivel); retrasar la salida a pasto hasta que se funda la escarcha; en noches de calma el fondo del valle (8/191, 197 m) puede helar antes que la base por inversión térmica.', fuente: 'ICAO (gradiente) · criterio agrometeorológico'});

  add('tormenta', 'Seguridad', 'Tormenta y rayo', scan(i => { const c = nz(s.CAPE[i]), P = nz(s.P[i]), pp = nz(s.PP[i]); const n = c >= 800 && P >= 2 ? 3 : c >= 300 && P >= 1 ? 2 : c >= 150 && (P >= 0.5 || pp >= 40) ? 1 : 0;
   return {n, v: c, zs: Z.filter(z => z.cota >= 400 || z.cmax >= 450).map(z => z.id), txt: `CAPE ${Math.round(c)} J/kg`}; }),
   {afecta: 'Ganado en cotas altas y junto a árboles aislados o alambradas; dron y box', accion: 'Retirar el ganado de crestas, cotas altas y árboles aislados (a la nave o a vaguadas sin árboles); no volar y mantener el box cerrada; desconectar los pastores eléctricos si es posible.', fuente: 'CAPE de la previsión · criterio NV'});

  add('nieve', 'Pasto e instalaciones', 'Nieve', scan(i => { let n = 0; const zs = []; const sn = nz(s.SN[i]), P = nz(s.P[i]);
   Z.forEach(z => { const T = Tz(i, z); const k = sn >= 1 ? 2 : (sn > 0 || (P >= 0.2 && T <= 1)) ? 1 : 0; if (k) { zs.push(z.id); n = Math.max(n, k); } }); if (sn >= 3) n = 3; return {n, v: sn, zs, txt: `${r1(sn)} cm/h`}; }),
   {afecta: 'Primero las cotas altas (7/238, 561 m)', accion: 'Bajar el ganado de 7/238; forraje de reserva en la nave; accesos y box despejados.', fuente: 'Previsión de nieve · gradiente −0,65 °C/100 m'});

  add('niebla', 'Vuelo', 'Niebla / visibilidad', scan(i => { const vis = isNaN(s.VIS[i]) ? (s.RH[i] >= 98 && nz(s.WS[i]) < 2 ? 800 : 2e4) : s.VIS[i]; const n = vis < 200 ? 3 : vis < 500 ? 2 : vis < 1000 ? 1 : 0;
   return {n, v: -vis, zs: [], txt: `visibilidad ${r1(vis / 1000)} km`}; }),
   {afecta: 'Dron (sin vuelo), conducción y manejo', accion: 'Sin vuelo con visibilidad < 1 km; vigilancia con nodos fijos y robot terrestre; precaución en los caminos.', fuente: 'Límites de operación CUEVA'});

  add('viento_dron', 'Vuelo', 'Viento y rachas (dron / box)', scan(i => { const v = vueloHora(s, i); const n = v.g40 > 20 || v.v40 > 16 ? 3 : (v.v40 > LIM.viento || v.g40 > LIM.racha || nz(s.WG[i]) > LIM.capsula_racha) ? 2 : (v.v40 > LIM.viento - 2 || v.g40 > LIM.racha - 2) ? 1 : 0;
   return {n, v: v.g40, zs: [], txt: `${r1(v.v40)} m/s · racha ${r1(v.g40)} m/s a 40 m`}; }),
   {afecta: 'Pastor aéreo (límite 12 m/s sostenido / 15 m/s racha) y techo del box', accion: 'Bloquear lanzamientos en la ventana; usar el robot terrestre; asegurar el techo del box y los objetos sueltos.', fuente: 'Límites de operación del Pastor aéreo · perfil potencial 1/7'});

  const dU = []; for (let i = i0; i < i1; i++) { const f = s.t[i].slice(0, 10); if (dU[dU.length - 1] !== f) dU.push(f); }
  const daily = (id, cat, titulo, fz, o) => { let max = 0, pk = null, a = null, b = null; const zs = new Set(); const win = [];
   dU.forEach(f => { let n = 0, v = 0; Z.forEach(z => { const r = fz(z, f); if (r.n) zs.add(z.id); if (r.n > n) n = r.n; v = Math.max(v, r.v); }); if (n) { if (!a) a = f; b = f; win.push({desde: iso(msOf(f + 'T00:00')), hasta: iso(msOf(f + 'T23:00') + 3.6e6), n}); if (n > max) { max = n; pk = {t: f, v, txt: o.pico ? o.pico(v) : null}; } } });
   if (max) out.push({...o, id, cat, titulo, nivel: max, etiqueta: NIV[max], sev: SEV(max), desde: iso(msOf(a + 'T00:00')), hasta: iso(msOf(b + 'T23:00') + 3.6e6), pico: {t: iso(msOf(pk.t + 'T12:00')), v: pk.v, txt: pk.txt}, ventanas: win, parcelas: zonasTxt(Z.filter(z => zs.has(z.id)))}); };
  daily('pisoteo', 'Pasto y suelo', 'Encharcamiento y pisoteo', (z, f) => { const r = CL.suelo(z.id, f); return {n: r.pisoteo.nivel, v: r.lluvia72}; },
   {pico: v => `lluvia 72 h ${Math.round(v)} mm`, afecta: 'Pradera (pisoteo, calvas, entrada de malas hierbas), cojeras, robots de ruedas', accion: 'No pastorear las parcelas con el suelo saturado ni las de más pendiente (8/191: el 83 % de la superficie supera el 30 %); usar la parcela base o la nave; limitar el tránsito de ruedas.', fuente: 'ERA5-Land θ 0–7 cm · FAO-56 · criterio NV'});
  daily('deslizamiento', 'Seguridad', 'Riesgo de deslizamiento en ladera', (z, f) => { const r = CL.suelo(z.id, f); return {n: r.deslizamiento.nivel, v: r.lluvia72}; },
   {pico: v => `lluvia 72 h ${Math.round(v)} mm`, afecta: 'Laderas > 30 % con el suelo saturado', accion: 'No meter ganado ni robots en las laderas; revisar los cierres y los taludes de los caminos tras el episodio.', fuente: 'Umbral de lluvia acumulada (NV)'});
  daily('sequia', 'Pasto y suelo', 'Sequía (agua útil del suelo)', (z, f) => { const r = CL.suelo(z.id, f); return {n: r.sequia, v: r.balance ? 100 - r.balance.au_pct : 0}; },
   {pico: v => `agotamiento ${Math.round(v)} % del agua útil`, afecta: 'Crecimiento de la pradera', accion: 'Alargar la rotación, bajar la carga y suplementar con forraje conservado; no dejar residuos por debajo de 5 cm.', fuente: 'FAO-56'});

  const sanD = (f) => s.D[s.di.get(f)] || {};
  const fas = CL.sanidad().fasciola; if (fas.nivel) out.push({id: 'fasciola', cat: 'Sanidad', titulo: 'Fasciola hepática (índice de Ollerenshaw)', nivel: fas.nivel, etiqueta: NIV[fas.nivel], sev: SEV(fas.nivel), desde: iso(Date.now()), hasta: iso(Date.now() + 30 * 864e5), pico: {t: iso(Date.now()), v: fas.mt30, txt: `Mt (30 d) ${Math.round(fas.mt30)}`}, ventanas: [], parcelas: zonasTxt(Z.filter(z => z.cota < 350 || z.pend > 30)),
   afecta: 'Vacas y novillas en pastoreo (parcelas bajas y húmedas)', accion: 'Vallar fuentes, regueros y zonas encharcadas (hábitat de Galba truncatula); coprología o ELISA en suero; tratamiento fasciolicida estratégico prescrito por el veterinario (respetar el tiempo de espera de carne).', fuente: 'Ollerenshaw y Rowlands 1959 · Fox et al. 2011'});
  daily('culicoides', 'Sanidad', 'Culicoides / lengua azul', (z, f) => { const d = sanD(f); const n = d.culi >= 6 && d.tmax >= 20 ? 3 : d.culi >= 5 ? 2 : d.culi >= 3 ? 1 : 0; return {n, v: d.culi || 0}; },
   {pico: v => `${v} h crepusculares favorables`, afecta: 'Todo el rebaño (vectores de BTV y EHD)', accion: 'Estabular al anochecer en los días favorables; repelentes o insecticidas autorizados; eliminar charcos y estiércol húmedo junto a la nave; revisar el calendario vacunal BTV.', fuente: 'Mellor et al. 2000 · Reglamento (CE) 1266/2007'});
  daily('moscas', 'Sanidad', 'Moscas y tábanos', (z, f) => { const d = sanD(f); const n = d.tabano >= 3 || d.mosca >= 9 ? 2 : d.mosca >= 4 ? 1 : 0; return {n, v: d.mosca || 0}; },
   {pico: v => `${v} h de actividad`, afecta: 'Vacas, terneros y toros en pastoreo (Haematobia, Musca autumnalis, tábanos); queratoconjuntivitis, sobre todo en terneros', accion: 'Insecticida autorizado en crotal o pour-on con receta o según prospecto (rotar principios activos), trampas para tábanos, pastoreo en horas frescas; revisar los ojos de los terneros (lagrimeo, ojo blanco) y consultar al veterinario.', fuente: 'Criterio entomológico (P)'});

  const nTer = an.filter(a => grupo(a) === 'terneros'), nNeo = nTer.filter(a => edadD(a) <= 30).length, nPP = an.filter(partoPronto).length;
  if (nTer.length) daily('neumonia', 'Sanidad', 'Neumonía de terneros (frío húmedo y cambios bruscos)', (z, f) => { const d = sanD(f); return {n: d.neuN || 0, v: d.neu || 0, salto: d.salto}; },
   {pico: v => `${v} h de frío húmedo`, afecta: `${nTer.length} terneros lactantes (más riesgo los < 3 meses y en la nave cerrada)`, accion: 'Nave ventilada pero sin corrientes a la altura del ternero, cama seca y abundante, sin hacinar ni mezclar edades; refugio o cortavientos en el pasto; vigilar tos, mocos, fiebre y respiración agitada; plan vacunal respiratorio con el veterinario.', fuente: 'Snowder et al. 2006 (P) · índice propio (NV)'});
  if (nNeo || nPP) daily('diarrea', 'Sanidad', 'Diarreas neonatales (barro y lluvia en las parideras)', (z, f) => { const d = sanD(f); return {n: d.diaN || 0, v: d.p3 || 0}; },
   {pico: v => `lluvia 72 h ${Math.round(v)} mm`, afecta: `${nNeo} terneros ≤ 30 d y ${nPP} vacas con parto próximo o recién paridas`, accion: 'Parideras secas con paja limpia y renovada; cambiar de sitio la zona de partos si se embarra; separar a las vacas por parir de las que ya tienen terneros mayores; calostro en las primeras horas; vigilar diarrea y deshidratación (suero oral) y avisar al veterinario; vacunación preparto de las madres según su criterio.', fuente: 'Cho y Yoon 2014 (P) · índice propio (NV)'});
  out.forEach(r => { delete r.parcelas_; r.horizonte_h = horas; r.prioridad = r.nivel * 100 - Math.min(99, Math.max(0, (Date.parse(r.desde) - Date.now()) / 3.6e6)); });
  out.sort((a, b) => b.prioridad - a.prioridad);
  RC = {k: key, v: out}; return out; };


 let SC = {k: null, v: null};
 const banda = v => v <= 300 ? 'poca o ninguna enfermedad' : v <= 400 ? 'pérdidas ocasionales' : v <= 474 ? 'enfermedad prevalente' : 'epidemia grave';
 CL.bandaOllerenshaw = banda;
 CL.sanidad = () => { const s = build(); if (!s) return null; const f = hoyF(); if (SC.k === f) return SC.v; const k = s.di.get(f) ?? s.D.length - 1;

  const w = s.D.slice(Math.max(0, k - 29), k + 1); const R = w.reduce((a, d) => a + d.p, 0), P = w.reduce((a, d) => a + d.et0, 0), n = w.filter(d => d.p >= 1).length, Tm = w.reduce((a, d) => a + d.tmed, 0) / w.length;
  const mt30 = Tm < 10 ? 0 : clamp(n * ((R - P) / 25.4 + 5), 0, 100);
  const meses = s.M.filter(o => o.completo && !o.src).slice(-12); const anual = meses.reduce((a, o) => a + o.Mt, 0);
  const est = meses.filter(o => { const m = +o.mes.slice(5, 7); return m >= 5 && m <= 10; }).reduce((a, o) => a + o.Mt, 0);
  const nivel = (mt30 >= 75 && est > 474) ? 3 : mt30 >= 75 ? 2 : mt30 >= 40 ? 1 : 0;
  const prox = s.D.slice(k, k + 8); const culi7 = prox.map(d => ({f: d.f, h: d.culi, tmax: d.tmax})), mos7 = prox.map(d => ({f: d.f, h: d.mosca, tab: d.tabano})),
   neu7 = prox.map(d => ({f: d.f, h: d.neu, salto: d.salto, n: d.neuN, tmin: d.tmin, tmax: d.tmax})), dia7 = prox.map(d => ({f: d.f, p3: Math.round(d.p3), n: d.diaN}));

  const libre = []; s.D.forEach((d, j) => { const a = s.D.slice(Math.max(0, j - 13), j + 1); const tx = a.reduce((x, y) => x + y.tmax, 0) / a.length; if (tx < 10 && !d.src) libre.push(d.f); });
  const v = {fasciola: {mt30, n_lluvia: n, R, P, Tm, nivel, anual, estival: est, banda_estival: banda(est), meses: meses.map(o => ({mes: o.mes, Mt: o.Mt, ndl: o.ndl, p: o.p, et0: o.et0, tmed: o.tmed}))},
   culicoides: {proximos: culi7, meses: s.M.filter(o => !o.src).slice(-12).map(o => ({mes: o.mes, dias: o.culi})), dias_libres_estimados: libre.length, libre_desde: libre[0] || null, libre_hasta: libre[libre.length - 1] || null},
   moscas: {proximos: mos7, meses: s.M.filter(o => !o.src).slice(-12).map(o => ({mes: o.mes, dias: o.mosca}))},
   neumonia: {proximos: neu7, meses: s.M.filter(o => !o.src).slice(-12).map(o => ({mes: o.mes, dias: o.neu}))},
   diarrea: {proximos: dia7, meses: s.M.filter(o => !o.src).slice(-12).map(o => ({mes: o.mes, dias: o.barro}))}};
  SC = {k: f, v}; return v; };


 let RA = null;
 CL.resumenAnual = () => { if (RA) return RA; const s = build(); if (!s) return null; const ms = s.M.filter(o => o.completo && !o.src).slice(-12); const f0 = ms[0]?.mes, f1 = ms[ms.length - 1]?.mes; const ds = s.D.filter(d => d.f.slice(0, 7) >= f0 && d.f.slice(0, 7) <= f1 && !d.src);
  const Z = CL.zonas(); const area = Z.reduce((a, z) => a + z.ha, 0) || 1; const pasto = {}; Z.forEach(z => { simZona(z).d.forEach(x => { const m = x.f.slice(0, 7); if (m < f0 || m > f1) return; pasto[m] = (pasto[m] || 0) + x.g * z.ha / area; }); });
  const est = ms.filter(o => { const m = +o.mes.slice(5, 7); return m >= 5 && m <= 10; }).reduce((a, o) => a + o.Mt, 0);
  RA = {desde: f0, hasta: f1, dias: ds.length, tmax: Math.max(...ds.map(d => d.tmax)), tmin: Math.min(...ds.map(d => d.tmin)), lluvia: ds.reduce((a, d) => a + d.p, 0), et0: ds.reduce((a, d) => a + d.et0, 0),
   dias_ith72: ds.filter(d => d.ithmax >= 72).length, dias_ith75: ds.filter(d => d.ithmax >= 75).length, dias_ith79: ds.filter(d => d.ithmax >= 79).length, dias_ith84: ds.filter(d => d.ithmax >= 84).length, dias_ithmed72: ds.filter(d => d.ithmed >= 72).length,
   horas_ith72: ds.reduce((a, d) => a + d.h72, 0), horas_ith75: ds.reduce((a, d) => a + d.h75, 0), heladas: ds.filter(d => d.helada).length, dias_lluvia: ds.filter(d => d.p >= 1).length,
   dias_pastoreo_reducido: ds.filter(d => d.past_red).length, dias_neumonia: ds.filter(d => d.neuN >= 2).length, dias_barro: ds.filter(d => d.diaN >= 2).length,
   ollerenshaw_anual: ms.reduce((a, o) => a + o.Mt, 0), ollerenshaw_estival: est, ollerenshaw_banda: banda(est), culicoides_dias: ms.reduce((a, o) => a + o.culi, 0), pasto_kg_ha: Object.values(pasto).reduce((a, v) => a + v, 0),
   meses: ms.map(o => ({...o, pasto: (pasto[o.mes] || 0) / o.dias}))};
  return RA; };


 CL.simMeteo = () => { const m = CL.now(); if (!m) return null; const vis = m.visib != null ? m.visib : (m.hr >= 98 && nz(m.viento) < 2 ? 0.8 : 20);
  return {viento: +nz(m.viento).toFixed(1), racha: +Math.max(nz(m.racha), nz(m.viento)).toFixed(1), dir: Math.round(nz(m.dir)), temp: +m.temp.toFixed(1), hr: Math.round(m.hr), lluvia: +nz(m.lluvia).toFixed(1),
   presion: Math.round(nz(m.presion) || 1016), visib: +Math.min(50, vis).toFixed(1), rad: Math.round(nz(m.rad)), nubes: Math.round(nz(m.nubes)), real: true, fuente: m.fuente, t: m.t}; };



 let RG = {t: 0, k: null, res: null};
 CL.reglas = (force) => { const now = Date.now(); if (!force && now - RG.t < 20000) return RG.res; RG.t = now; const D = C.db?.data; if (!D || !D.alertas || !C.alert || !build()) return null;
  const k = Math.floor(now / 3.6e6); if (!force && RG.k === k) return RG.res; RG.k = k;
  const rs = CL.riesgos(24); const want = new Map();
  rs.forEach(r => { const pronto = (Date.parse(r.desde) - now) / 3.6e6 <= 6; if (r.nivel >= (r.cat === 'Sanidad' ? 3 : 2)) want.set('cli_' + r.id, {r, sev: r.nivel >= 3 && pronto ? 'b' : 'w'}); });
  want.forEach(({r, sev}, key) => { const zs = r.parcelas.length ? ' · ' + r.parcelas.map(z => z.nombre.match(/\(([^)]+)\)/)?.[1] || z.nombre).join(', ') : '';
   C.alert(key, `Clima · ${r.titulo}: ${r.etiqueta.toLowerCase()} ${CL.hora(r.desde)}–${CL.hora(r.hasta)}${zs}${r.pico?.txt ? ' (' + r.pico.txt + ')' : ''}`, sev, 'clima'); });
  D.alertas.forEach(a => { if (a.estado === 'abierta' && a.key && a.key.startsWith('cli_') && !want.has(a.key)) { a.estado = 'resuelta'; a.cerrada = C.now(); } });
  RG.res = {t: iso(now), abiertas: [...want.keys()]}; return RG.res; };


 CL.FUENTES = [
  {id: 'NRC1971', e: 'P', c: 'National Research Council (1971). A guide to environmental research on animals. National Academy of Sciences, Washington DC.', u: 'https://doi.org/10.17226/20608'},
  {id: 'Yousef1985', e: 'P', c: 'Yousef M.K. (ed.) (1985). Stress Physiology in Livestock, vol. I. CRC Press, Boca Ratón (THI = T + 0,36·Td + 41,2).', u: ''},
  {id: 'LCI1970', e: 'P', c: 'Livestock Conservation Institute (1970). Livestock Weather Safety Index, referencia habitual para vacuno de carne: normal < 75 · alerta 75–78 · peligro 79–83 · emergencia ≥ 84. La franja 72–74 de vigilancia de los animales sensibles es criterio propio (NV).', u: ''},
  {id: 'Amundson2006', e: 'P', c: 'Amundson J.L., Mader T.L., Rasby R.J., Hu Q.S. (2006). Environmental effects on pregnancy rate in beef cattle. J. Anim. Sci. 84:3415–3420 (la tasa de gestación baja con ITH medio ≈ 72 y temperatura media > 23 °C en la época de cubrición).', u: ''},
  {id: 'Hansen2009', e: 'P', c: 'Hansen P.J. (2009). Effects of heat stress on mammalian reproduction. Phil. Trans. R. Soc. B 364:3341–3350 (calor y calidad seminal del toro; recuperación tras un ciclo espermatogénico, del orden de 2 meses).', u: ''},
  {id: 'BrownBrandl2006', e: 'P', c: 'Brown-Brandl T.M., Eigenberg R.A., Nienaber J.A. (2006). Heat stress risk factors of feedlot heifers. Livest. Sci. 105:19–26 (la capa oscura aumenta el riesgo de estrés por calor).', u: ''},
  {id: 'Mader2006', e: 'P', c: 'Mader T.L., Davis M.S., Brown-Brandl T. (2006). Environmental factors influencing heat stress in feedlot cattle. J. Anim. Sci. 84:712–719 (THI ajustado = 4,51 + THI − 1,992·WS + 0,0068·RAD).', u: 'https://doi.org/10.2527/2006.843712x'},
  {id: 'Mader2010', e: 'V', c: 'Mader T.L., Johnson L.J., Gaughan J.B. (2010). A comprehensive index for assessing environmental stress in animals. J. Anim. Sci. 88:2153–2165 (ecuaciones y clases cotejadas con el Livestock Risk Index del Montana Climate Office).', u: 'https://doi.org/10.2527/jas.2009-2586'},
  {id: 'NRC2000', e: 'P', c: 'NRC (2000). Nutrient Requirements of Beef Cattle, 7.ª ed. rev. (actualización 2000): consumo de agua según peso, temperatura y si la vaca está criando (tabla basada en Winchester y Morris 1956) y efectos del frío. La fórmula de agua de este módulo es una estimación propia (NV) ajustada a ese orden de magnitud.', u: 'https://doi.org/10.17226/9791'},
  {id: 'Carstens1994', e: 'P', c: 'Carstens G.E. (1994). Cold thermoregulation in the newborn calf. Vet. Clin. North Am. Food Anim. Pract. 10:69–106 (termorregulación del recién nacido; LCT por edad orientativa).', u: ''},
  {id: 'Snowder2006', e: 'P', c: 'Snowder G.D., Van Vleck L.D., Cundiff L.V., Bennett G.L. (2006). Bovine respiratory disease in feedlot cattle: environmental, genetic, and economic factors. J. Anim. Sci. 84:1999–2008 (los cambios bruscos de temperatura se asocian a más enfermedad respiratoria). Umbrales del índice: propios (NV).', u: ''},
  {id: 'ChoYoon2014', e: 'P', c: 'Cho Y.-I., Yoon K.-J. (2014). An overview of calf diarrhea – infectious etiology, diagnosis, and intervention. J. Vet. Sci. 15:1–17 (higiene del entorno del parto y calostro). Umbrales de lluvia del índice: propios (NV).', u: ''},
  {id: 'Ames1980', e: 'P', c: 'Ames D.R. (1980). Livestock nutrition in cold weather. Vet. Clin. North Am. Large Anim. Pract. 2:211–218 (efecto del pelo mojado sobre la LCT).', u: ''},
  {id: 'WCT2001', e: 'V', c: 'Osczevski R., Bluestein M. (2005). The new wind chill equivalent temperature chart. Bull. Amer. Meteor. Soc. 86:1453–1458 (fórmula JAG/TI 2001 de MSC y NWS).', u: 'https://doi.org/10.1175/BAMS-86-10-1453'},
  {id: 'FAO56', e: 'V', c: 'Allen R.G., Pereira L.S., Raes D., Smith M. (1998). Crop evapotranspiration. FAO Irrigation and Drainage Paper 56.', u: 'https://www.fao.org/3/x0490e/x0490e00.htm'},
  {id: 'Ollerenshaw1959', e: 'V', c: 'Ollerenshaw C.B., Rowlands W.T. (1959). A method of forecasting the incidence of fascioliasis in Anglesey. Vet. Rec. 71:591–598; forma modificada en Fox N.J. et al. (2011) PLoS ONE 6:e16126 (días de lluvia > 1 mm, Mt = 0 si Tmed < 10 °C, tope 100; bandas 300/400/474).', u: 'https://doi.org/10.1371/journal.pone.0016126'},
  {id: 'Mellor2000', e: 'P', c: 'Mellor P.S., Boorman J., Baylis M. (2000). Culicoides biting midges: their role as arbovirus vectors. Annu. Rev. Entomol. 45:307–340.', u: 'https://doi.org/10.1146/annurev.ento.45.1.307'},
  {id: 'R1266_2007', e: 'V', c: 'Reglamento (CE) n.º 1266/2007, anexo V: criterios del periodo estacionalmente libre del vector de la lengua azul.', u: 'https://eur-lex.europa.eu/eli/reg/2007/1266/oj'},
  {id: 'SERIDA2008', e: 'V', c: 'SERIDA (Pastos, SEEP): 12 años de producción de prados y praderas en la costa oriental asturiana; prados ≈ 5,2 t MS/ha·año utilizadas, praderas y rotaciones, más.', u: 'https://polired.upm.es/index.php/pastos/article/download/1016/1031/3519'},
  {id: 'Monteith1977', e: 'P', c: 'Monteith J.L. (1977). Climate and the efficiency of crop production in Britain. Phil. Trans. R. Soc. B 281:277–294 (eficiencia en el uso de la radiación).', u: 'https://doi.org/10.1098/rstb.1977.0140'},
  {id: 'ECMWF_IFS', e: 'P', c: 'ECMWF IFS Cy45r1 Documentation, Part IV, cap. 8 (HTESSEL): textura media θsat 0,439 · θcc 0,347 · θpmp 0,151 m³/m³.', u: 'https://www.ecmwf.int/en/elibrary/18714-part-iv-physical-processes'},
  {id: 'OpenMeteo', e: 'V', c: 'Open-Meteo Historical Weather API (ERA5/ERA5-Land, Copernicus) y Forecast API, CC BY 4.0.', u: 'https://open-meteo.com/en/docs/historical-weather-api'},
 ];
})();
