'use strict';
(() => {
const D = () => C.db.data, esc = C.esc, fmt = C.fmt, DAY = 864e5, HR = 3.6e6;
const hs = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 2246822507); h ^= h >>> 16; return h >>> 0; };
const rn = s => hs(s) / 4294967296;
const addD = (d, n) => new Date(Date.parse(String(d).slice(0, 10)) + n * DAY).toISOString().slice(0, 10);
const dBet = (a, b) => Math.round((Date.parse(String(b).slice(0, 10)) - Date.parse(String(a).slice(0, 10))) / DAY);
const hoy = () => C.today();
const NAVE = 'zon_nave', OTROS = 'zon_otros';
const ZORD = ['zon_00133', 'zon_00238', 'zon_00002', 'zon_00262', 'zon_00191'];
const hayDOM = typeof document !== 'undefined';
const cssv = (n, fb) => { try { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || fb; } catch (e) { return fb; } };
const ACENTO = {PILON: 'Pilón', GALAN: 'Galán'};

const zc = z => { if (typeof z === 'string') z = C.db.get('zonas', z); if (!z) return '—'; if (z.id === OTROS) return 'Otros pastos'; if (z.tipo !== 'Prado / pasto') return z.id === NAVE ? 'Nave' : z.nombre;
 const m = /^(.*?)\s*\((\d+\/\d+)\)\s*$/.exec(z.nombre || ''); if (!m) return z.nombre;
 return m[1].split(/\s+/).map(w => ACENTO[w.toUpperCase()] || (w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join(' ') + ` (${m[2]})`; };
const zref = z => { if (typeof z === 'string') z = C.db.get('zonas', z); return (/\((\d+\/\d+)\)/.exec(z?.nombre || '') || [])[1] || ''; };
const prados = () => (D().zonas || []).filter(z => z.tipo === 'Prado / pasto').sort((a, b) => { const ia = ZORD.indexOf(a.id), ib = ZORD.indexOf(b.id); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
const ha = z => (z?.sup_m2 || 0) / 1e4;
const durOf = z => C.clamp(Math.round(ha(z) * 1.2) + 4, 5, 12);
const ugm = a => C.ugm ? C.ugm(a) : (a.categoria === 'Vaca' || a.categoria === 'Toro reproductor' ? 1 : a.categoria?.startsWith('Novilla') ? .6 : .4);
const vivos = () => (D().animales || []).filter(a => a.estado !== 'baja');
const estacion = f => { const m = +String(f).slice(5, 7); return m >= 3 && m <= 5 ? 'primavera' : m >= 6 && m <= 8 ? 'verano' : m >= 9 && m <= 11 ? 'otono' : 'invierno'; };
const EST_TXT = {primavera: 'primavera', verano: 'verano', otono: 'otoño', invierno: 'invierno'};

const LITROS = a => a.categoria === 'Vaca' ? (C.conCria?.(a) ? 55 : 42) : a.categoria === 'Toro reproductor' ? 55 : a.categoria?.startsWith('Novilla') ? 32 : C.daysBetween(a.fnac || C.today()) > 90 ? 15 : 8;
const TMES = [8, 8.5, 10, 11, 13.5, 16.5, 18.5, 19, 17.5, 14.5, 10.5, 8.5];
const tf = t => C.clamp(1 + .03 * (t - 12), .7, 1.6);
const ringOf = z => { const g = z?.geom; if (!g) return []; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; let best = polys[0][0]; polys.forEach(p => { if (p[0].length > best.length) best = p[0]; }); return best; };
const offLL = (ll, dx, dy) => { const [x, y] = C.geo.ll2utm(ll[0], ll[1]); return C.geo.utm2ll(x + dx, y + dy); };
const toward = (ll, to, m) => { const [x, y] = C.geo.ll2utm(ll[0], ll[1]), [x2, y2] = C.geo.ll2utm(to[0], to[1]); const d = Math.hypot(x2 - x, y2 - y) || 1; return C.geo.utm2ll(x + (x2 - x) / d * m, y + (y2 - y) / d * m); };

const distFuera = (p, z) => { if (!z?.geom || C.geo.inGeom(p, z.geom)) return 0; const r = ringOf(z), P = C.geo.ll2utm(p[0], p[1]); let best = 1e12;
 for (let i = 0; i < r.length - 1; i++) { const a = C.geo.ll2utm(r[i][0], r[i][1]), b = C.geo.ll2utm(r[i + 1][0], r[i + 1][1]), dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = C.clamp(((P[0] - a[0]) * dx + (P[1] - a[1]) * dy) / L, 0, 1); best = Math.min(best, Math.hypot(P[0] - a[0] - t * dx, P[1] - a[1] - t * dy)); }
 return best; };
const NIV = {b: 0, w: 1, i: 2};
const dias_ = n => `${n} día${n === 1 ? '' : 's'}`;
const ALCANCE_ORBITA = 2500;

function buildPuntos(d) { const P = [], now = C.now(), N = id => (d.neuronas || []).find(n => n.id === id);
 const add = o => P.push({bateria: 62 + hs(o.id) % 37, ultimo: now, estado: 'ok', alimentacion: 'Solar + batería', ...o});
 (d.neuronas || []).filter(n => /Órbita/.test(n.funcion || '')).forEach(n => add({id: 'pt_' + n.id.replace('nrn_', ''), nombre: n.nombre, tipo: 'orbita', neurona: n.id, lon: n.lon ?? null, lat: n.lat ?? null, zona: n.zona, modulo: n.modulo || 'ampliacion',
  alimentacion: n.alim === 'Red 230 V' ? 'Red eléctrica (nave)' : 'Placa solar con batería', enlace: n.enlace, mastil_m: n.mastil_m || 6, alcance_m: ALCANCE_ORBITA, bateria: n.alim === 'Red 230 V' ? 100 : n.bat, nota: n.nota}));
 (d.neuronas || []).filter(n => /Titán/.test(n.funcion || '')).forEach(n => { const paso = (d.pasos || []).find(p => p.lector && (d.lectores || []).find(l => l.id === p.lector)?.neurona === n.id);
  add({id: 'pt_' + n.id.replace('nrn_', ''), nombre: n.nombre, tipo: 'titan', neurona: n.id, lon: n.lon, lat: n.lat, zona: n.zona, modulo: 'ampliacion', alimentacion: n.alim === 'Red 230 V' ? 'Red eléctrica (nave)' : 'Placa solar con batería', bateria: n.alim === 'Red 230 V' ? 100 : n.bat,
   lector: (d.lectores || []).find(l => l.neurona === n.id)?.id || null, paso: paso?.id || null, sitio: n.id === 'nrn_tit1' ? 'entrada de la nave y manga' : paso ? 'paso del prado' : 'bebedero'}); });
 d.pasos.forEach((p, i) => { const n = i + 1, z = d.zonas.find(x => x.id === p.hacia); const g = offLL([p.lon, p.lat], 2.5, 2);
  add({id: 'pt_pta_' + n, nombre: 'Portera del paso · ' + zc(z), tipo: 'puerta', neurona: 'nrn_p' + n, lon: g[0], lat: g[1], zona: p.hacia, paso: p.id, modulo: 'ampliacion', alimentacion: 'Pila de larga duración', bateria: N('nrn_p' + n)?.bat ?? 90}); });
 (d.neuronas || []).filter(n => n.funcion?.startsWith('Abrevadero') && n.lat).forEach(n => { const k = n.id.replace('nrn_a', '');
  add({id: 'pt_beb_' + k, nombre: 'Sonda del bebedero · ' + zc(n.zona), tipo: 'bebedero', neurona: n.id, lon: n.lon, lat: n.lat, zona: n.zona, bebedero: 'beb_' + k, modulo: 'ampliacion', bateria: n.bat}); });
 const mt = N('nrn_meteo'); if (mt?.lat) add({id: 'pt_meteo', nombre: 'Estación meteorológica · base', tipo: 'meteo', neurona: mt.id, lon: mt.lon, lat: mt.lat, zona: 'zon_base', modulo: 'ampliacion', bateria: mt.bat});
 const s = P.filter(p => p.tipo === 'puerta'); if (s[3]) s[3].bateria = 17;
 return P; }
function buildBebederos(d) { return (d.neuronas || []).filter(n => n.funcion?.startsWith('Abrevadero') && n.lat).map(n => { const k = n.id.replace('nrn_a', '');
 return {id: 'beb_' + k, nombre: 'Bebedero · ' + zc(n.zona), zona: n.zona, neurona: n.id, punto: 'pt_beb_' + k, lat: n.lat, lon: n.lon, capacidad_l: 600 + (hs(n.id) % 3) * 100,
  tipo: 'Bebedero de nivel constante con boya', nivel: n.nivel ?? 90, caudal_lmin: 0, temp_c: null, consumo_d: 0, estado: 'ok'}; }); }

C.seedCercas = d => { if (!d || !d.zonas || !d.pasos) return;
 if ((d.cercas_v || 0) < 2) {
  const now = Date.now(), T = hoy();
  delete d.cerca_tramos; d.puntos = buildPuntos(d); d.bebederos = buildBebederos(d);
  d.cercas_hist = {t0: C.now(), extra: [], fijos: {}}; d.cercas_mov = []; d.cercas_puertas = {}; d.prado_notas = d.prado_notas || {};
  d.cercas_cfg = {descanso: {primavera: 21, verano: 35, otono: 28, invierno: 40}, invernada: '12-15', salida: '03-15'};

  d.animales.filter(a => a.zona === OTROS || (a.lote === 'otros' && a.estado !== 'baja')).forEach(a => { d.cercas_hist.fijos[a.id] = OTROS; if (a.estado !== 'baja') { a.zona = OTROS; a.pos = null; } });

  const plan = C.cercas.plan(addD(T, -2), T); const cur = plan[plan.length - 1], prev = plan[plan.length - 2];
  const zcur = d.zonas.find(z => z.id === cur?.zona && z.geom) || prados()[0];
  const nuevo = vivos().filter(a => a.zona === NAVE && C.daysBetween(a.fnac) < 15);
  nuevo.forEach(a => { d.cercas_hist.fijos[a.id] = NAVE; const m = a.madre && d.animales.find(x => x.crotal === a.madre); if (m) { d.cercas_hist.extra.push({a: m.id, z: NAVE, f: a.fnac + 'T09:30:00.000Z', nota: 'Parto: vaca y ternero a la nave'}); m.zona = NAVE; m.pos = C.geo.randomIn(d.zonas.find(z => z.id === NAVE).geom); } });
  vivos().forEach(a => { if (d.cercas_hist.fijos[a.id] || d.cercas_hist.extra.some(x => x.a === a.id)) return; if (zcur && a.zona !== zcur.id) { a.zona = zcur.id; a.pos = C.geo.randomIn(zcur.geom); } });

  d.cerca_fallos = [];
  const bcur = d.bebederos.find(b => b.zona === zcur?.id); if (bcur) d.cerca_fallos.push({id: 'fal_3', tipo: 'boya', bebedero: bcur.id, zona: bcur.zona, desde: now - 5 * HR, hasta: null, nivel0: 95});
  if (prev && prev.zona !== zcur?.id) { const p = d.pasos.findIndex(x => x.hacia === prev.zona); if (p >= 0) d.cercas_puertas['pt_pta_' + (p + 1)] = {abierta: true, desde: new Date(Date.parse(addD(T, -1)) + 18.66 * HR).toISOString()}; }
  const casos = d.salud?.casos || {}; const ter = vivos().find(a => a.zona === zcur?.id && /^Ternero/.test(a.categoria || '') && a.crotal && !casos[a.id]);
  if (ter && zcur?.geom) { const r = ringOf(zcur), c = C.geo.centroid(zcur.geom); const v = r[Math.floor(r.length * 0.37)] || r[0]; const o = toward(c, v, C.geo.dist(c, v) + 85); if (!C.geo.inGeom(o, zcur.geom)) { ter.pos = o; ter.huido = now - 40 * 6e4; } }
  d.cercas_v = 2; }

 try { Object.defineProperty(d, 'estancias', {configurable: true, enumerable: false, get: () => C.cercas.estancias(), set: () => {}}); } catch (e) { console.warn('estancias', e); }
 if (!C.cercas._hooked) { C.cercas._hooked = true; C.bus.on('tick', () => C.cercas.tick()); }
 try { C.cercas.update(true); } catch (e) { console.warn('cercas.update', e); } };

C.cercas = {
 zc, zref, hs, addD, dBet, prados, NAVE, OTROS, distFuera,
 cfg() { return D().cercas_cfg || {descanso: {primavera: 21, verano: 35, otono: 28, invierno: 40}, invernada: '12-15', salida: '03-15'}; },

 plan(desde, hasta) { const P = prados(); if (!P.length) return []; const y0 = +desde.slice(0, 4) - 1, y1 = +hasta.slice(0, 4); const segs = [];
  for (let y = y0; y <= y1; y++) { segs.push({zona: NAVE, desde: `${y - 1}-12-15`, hasta: `${y}-03-15`}); let f = `${y}-03-15`, i = 0; const end = `${y}-12-15`;
   while (f < end) { const z = P[i % P.length]; let h2 = addD(f, Math.max(3, durOf(z) + (hs(y + ':' + i) % 3) - 1)); if (h2 > end) h2 = end; segs.push({zona: z.id, desde: f, hasta: h2}); f = h2; i++; } }
  return segs.filter(s => s.hasta > desde && s.desde <= hasta); },
 inicio() { const T = hoy(), y = T.slice(0, 4) + '-01-01', w = addD(T, -120); return y < w ? y : w; },

 clipDesde(a) { let f = null; (D().clips || []).forEach(c => (c.hist || []).forEach(h => { if (h.animal === a.id && h.tipo === 'instalado' && (!f || h.f < f)) f = h.f; })); return f; },
 tieneClip(a) { return !!(C.clips?.de && C.clips.de(a.id)); },

 titanDe(zid) { return (D().puntos || []).find(p => p.tipo === 'titan' && p.zona === zid) || null; },
 orbitas() { return (D().puntos || []).filter(p => p.tipo === 'orbita'); },
 orbitaDe(zid, pos) { const O = this.orbitas(); if (zid === OTROS) return O.find(p => p.zona === OTROS) || null; let best = null, bd = 1e12; O.filter(p => Number.isFinite(p.lat)).forEach(p => { const d = pos ? C.geo.dist(pos, [p.lon, p.lat]) : 0; if (d < bd) { bd = d; best = p; } }); return best; },

 loc(a, f) { if (!a) return null; const clip = C.clips?.de ? C.clips.de(a.id) : null; const now = Date.now();
  if (!f && C.salud?.estado) { try { f = C.salud.estado(a.id); } catch (e) { f = null; } }
  const q = f?.q || {}, sinS = (f?.alertas || []).some(x => x.tipo === 'sinSenal'), suelto = (f?.alertas || []).some(x => x.tipo === 'clipCaido');
  const ts = q.ultimo ? new Date(q.ultimo).toISOString() : new Date(now - (hs(a.id + Math.floor(now / 6e5)) % 8) * 6e4).toISOString();
  if (!clip) return {lat: null, lon: null, precision_m: null, ts: null, fuente: 'sin_clip', zona: a.zona, fuera: false, orbitas: 0, sin_senal: false};
  if (a.zona === OTROS || !a.pos) return {lat: null, lon: null, precision_m: null, ts, fuente: 'fuera_plano', zona: a.zona, fuera: false, orbitas: 1, sin_senal: sinS, suelto};

  const tit = this.titanDe(a.zona), slot = Math.floor(now / HR), lt = a.lectura_titan;
  let leido = lt && now - Date.parse(lt.t) < 20 * 6e4 ? (D().puntos || []).find(p => p.id === lt.punto) : null;
  if (!leido && tit && !a.huido && !sinS) { const m = hs(a.id + ':' + slot) % 60; if (rn(a.id + '#' + slot) < 0.14 && now - (slot * HR + m * 6e4) >= 0 && now - (slot * HR + m * 6e4) < 15 * 6e4) leido = tit; }
  if (leido && Number.isFinite(leido.lat)) return {lat: leido.lat, lon: leido.lon, precision_m: 3, ts: lt?.t && now - Date.parse(lt.t) < 20 * 6e4 ? lt.t : new Date(slot * HR + (hs(a.id + ':' + slot) % 60) * 6e4).toISOString(), fuente: 'titan', punto: leido.id, zona: a.zona, fuera: false, orbitas: 2, sin_senal: false};
  const O = this.orbitas().filter(p => Number.isFinite(p.lat)), dist = O.map(p => C.geo.dist(a.pos, [p.lon, p.lat])), oyen = dist.filter(x => x <= ALCANCE_ORBITA).length || 1, dmin = Math.min(...dist, 3000);
  const k = Math.floor(now / 6e5); let prec = Math.round(C.clamp((oyen >= 2 ? 22 : 110) + 0.025 * dmin + 22 * rn(a.id + ':p' + k), 15, 300)); if (sinS) prec *= 2;
  const ang = 2 * Math.PI * rn(a.id + ':a' + k), r = prec * 0.45 * rn(a.id + ':r' + k); const z = C.db.get('zonas', a.zona);
  let est = offLL(a.pos, r * Math.cos(ang), r * Math.sin(ang)); if (!a.huido && z?.geom && !C.geo.inGeom(est, z.geom)) est = offLL(a.pos, r * 0.25 * Math.cos(ang), r * 0.25 * Math.sin(ang)); if (!a.huido && z?.geom && !C.geo.inGeom(est, z.geom)) est = a.pos;
  const df = a.huido && z ? Math.round(distFuera(a.pos, z)) : 0;
  return {lat: est[1], lon: est[0], precision_m: prec, ts, fuente: 'orbita', zona: a.zona, fuera: !!a.huido, dist_fuera_m: df, orbitas: oyen, sin_senal: sinS, suelto}; },

 localizacion(E) { E = E || (C.salud?.calcular ? C.salud.calcular() : null); const V = vivos(), out = {total: V.length, localizados: 0, fuera: [], sinSenal: [], sinClip: [], sueltos: []};
  V.forEach(a => { const f = E?.porId?.[a.id], clip = C.clips?.de ? C.clips.de(a.id) : null; if (!clip) { out.sinClip.push(a.id); return; }
   const al = f?.alertas || []; if (al.some(x => x.tipo === 'sinSenal')) out.sinSenal.push(a.id); else if (al.some(x => x.tipo === 'clipCaido')) out.sueltos.push(a.id); else out.localizados++;
   if (a.huido) out.fuera.push(a.id); }); return out; },

 estancias() { const d = D(); if (!d?.animales) return []; const h = d.cercas_hist || {t0: C.now(), extra: [], fijos: {}}; const T = hoy();
  const key = [T, (d.cercas_mov || []).length, d.animales.length, h.t0, d.clips_rev || 0].join('|'); if (this._ec && this._ek === key) return this._ec;
  const t0d = h.t0.slice(0, 10), S = addD(this.inicio(), -45); const plan = this.plan(S, t0d); const byA = {};
  [...(h.extra || []).map(m => ({...m, src: 'extra'})), ...(d.cercas_mov || []).map(m => ({...m, src: 'mov'}))].forEach(m => (byA[m.a] ||= []).push(m));
  const out = [];
  d.animales.forEach(a => { if (!a.id) return; const born = String(a.fnac || a.f_alta || S).slice(0, 10), alta = String(a.f_alta || born).slice(0, 10);
   let ev = []; const fijo = h.fijos?.[a.id], post = alta > t0d;
   if (fijo || post) ev.push({f: alta, z: fijo || a.zona, src: post ? 'alta' : 'nac'}); else plan.forEach(s => ev.push({f: s.desde, z: s.zona, src: 'plan'}));
   const my = (byA[a.id] || []).map(m => ({f: m.f.slice(0, 10), z: m.z, src: m.src, m})).sort((x, y) => x.f.localeCompare(y.f));
   if (my.length) ev = ev.filter(e => e.src !== 'plan' || e.f < my[0].f);
   ev = [...ev, ...my].sort((x, y) => x.f.localeCompare(y.f) || (x.src === 'plan' ? -1 : 1));
   const st = born > S ? born : S; const pre = ev.filter(e => e.f <= st); let lst = ev.filter(e => e.f > st); if (pre.length) lst.unshift({...pre[pre.length - 1], f: st, f0: pre[pre.length - 1].f, src: born > S ? 'nac' : pre[pre.length - 1].src, clip: born <= S});
   const fin = a.estado === 'baja' && a.baja?.fecha ? String(a.baja.fecha).slice(0, 10) : null; if (fin) lst = lst.filter(e => e.f < fin);
   const red = []; lst.forEach(e => { const last = red[red.length - 1]; if (last && last.f === e.f) red[red.length - 1] = e; else if (!last || last.z !== e.z) red.push(e); });
   const clip = this.clipDesde(a);
   red.forEach((e, i) => { const nx = red[i + 1], desde = e.f, hasta = nx ? nx.f : fin; const pt = this.titanDe(e.z); const evid = []; let fuente = 'manual';
    if (e.src === 'plan' || e.src === 'extra') { const fe = e.clip ? e.f0 : desde; if (pt && clip && clip <= fe && rn(a.id + fe) > .04) { evid.push(`E~${a.id}~${fe}~${pt.id}~i`); fuente = 'punto'; } }
    else if (e.src === 'mov') { if (e.m?.ev) { evid.push(`L~${a.id}~${e.m.ev.t}~${e.m.ev.lector || ''}~${pt?.id || ''}`); fuente = 'punto'; } }
    else evid.push(`N~${a.id}~${desde}`);
    if (hasta && nx && (nx.src === 'plan' || nx.src === 'extra') && pt && clip && clip <= hasta && rn(a.id + hasta + 'o') > .04) evid.push(`E~${a.id}~${hasta}~${pt.id}~o`);
    const pf = hasta ? addD(hasta, -1) : T; if (clip && clip <= pf) { const o = this.orbitaDe(e.z, C.db.get('zonas', e.z)?.geom ? C.geo.centroid(C.db.get('zonas', e.z).geom) : null), p0 = clip > desde ? clip : desde;
     evid.push(`P~${a.id}~${p0}~${pf}~${o?.id || 'pt_gw'}`); if (fuente === 'manual' && p0 === desde) fuente = 'clip'; }
    if (!evid.length || (fuente === 'manual' && !evid.some(x => x[0] === 'M'))) evid.push(`M~${a.id}~${desde}~${e.src === 'mov' ? 'mov' : 'plan'}`);
    out.push({id: `est_${a.id.slice(4)}_${desde.replace(/-/g, '')}`, animal: a.id, zona: e.z, desde, hasta: hasta || null, fuente, evidencia: evid}); }); });
  this._ec = out; this._ek = key; this._occ = null; return out; },
 estanciasDe(aid) { return this.estancias().filter(s => s.animal === aid); },

 evento(id) { const p = String(id).split('~'), a = C.db.get('animales', p[1]), base = {id, animal: p[1], crotal: a?.crotal || '', eid: a?.eid_lf || ''}; const pn = x => C.db.get('puntos', x)?.nombre || x;
  if (p[0] === 'E') { const s = hs(id) % 2400, hh = p[4] === 'i' ? 8 : 18; const t = `${p[2]}T${String(hh + (s / 3600 | 0)).padStart(2, '0')}:${String((s / 60 | 0) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
   return {...base, tipo: 'lectura_punto', t, punto: p[3], punto_nombre: pn(p[3]), sentido: p[4] === 'i' ? 'entrada' : 'salida', tecnologia: 'Clip CUEVA + crotal electrónico LF', rssi_dbm: -48 - hs(id + 'r') % 22}; }
  if (p[0] === 'L') return {...base, tipo: 'lectura_punto', t: p[2], lector: p[3], punto: p[4], punto_nombre: pn(p[4]), sentido: 'entrada', tecnologia: 'Clip CUEVA + crotal electrónico LF', registrada: true};
  if (p[0] === 'P') return {...base, tipo: 'localizacion_clip', desde: p[2], hasta: p[3], punto: p[4], punto_nombre: pn(p[4]), dias: dBet(p[2], p[3]) + 1, posiciones_dia: 120 + hs(id) % 24, precision_media_m: 35 + hs(id + 'm') % 40};
  if (p[0] === 'N') return {...base, tipo: 'registro_nacimiento_o_alta', fecha: p[2]};
  return {...base, tipo: 'anotacion_ganadero', fecha: p[2], motivo: p[3] === 'mov' ? 'movimiento anotado sin lectura' : 'sin lectura registrada · confirmado por el titular'}; },
 hashEvento(ev) { return C.sha256 ? C.sha256(C.canon ? C.canon(ev) : JSON.stringify(ev)) : String(hs(JSON.stringify(ev))); },
 raiz(hashes) { return C.sha256 ? C.sha256(hashes.join('|')) : String(hs(hashes.join('|'))); },

 occ() { const E = this.estancias(); if (this._occ && this._occK === this._ek) return this._occ; const T = hoy(), m = {};
  E.forEach(s => { const a = C.db.get('animales', s.animal); if (!a) return; const u = ugm(a), L = LITROS(a); const end = s.hasta ? addD(s.hasta, -1) : T;
   for (let f = s.desde; f <= end; f = addD(f, 1)) { const o = ((m[f] ||= {})[s.zona] ||= {n: 0, ugm: 0, litros: 0}); o.n++; o.ugm += u; o.litros += L; } });
  this._occ = m; this._occK = this._ek; return m; },
 ocupacionDia(f) { return this.occ()[f] || {}; },
 diasPastoreo(year = +hoy().slice(0, 4)) { const m = this.occ(), y0 = `${year}-01-01`, y1 = `${year}-12-31`, T = hoy(); const Z = {}, ex = {dias: 0, ugm_dia: 0, primera: null, ultima: null, dias_nave: 0}; const P = prados(); const set = new Set(P.map(z => z.id));
  Object.keys(m).sort().forEach(f => { if (f < y0 || f > y1 || f > T) return; let any = false, u = 0; Object.entries(m[f]).forEach(([z, o]) => { if (!set.has(z) || !o.n) { if (z === NAVE && o.n) ex.dias_nave++; return; } any = true; u += o.ugm;
    const r = (Z[z] ||= {dias: 0, ugm_dia: 0, primera: f, ultima: f, n_max: 0}); r.dias++; r.ugm_dia += o.ugm; r.ultima = f; r.n_max = Math.max(r.n_max, o.n); });
   if (any) { ex.dias++; ex.ugm_dia += u; ex.primera ||= f; ex.ultima = f; } });
  const sup = P.reduce((s, z) => s + ha(z), 0); ex.ha = sup; ex.carga = ex.dias ? ex.ugm_dia / ex.dias / sup : 0; ex.ugm_media = ex.dias ? ex.ugm_dia / ex.dias : 0; return {zonas: Z, expl: ex, year}; },
 ocupacion() { const o = {}; vivos().forEach(a => { (o[a.zona] ||= []).push(a.id); }); return o; },
 descanso(zid) { const m = this.occ(), T = hoy(); for (let k = 0; k < 400; k++) { const f = addD(T, -k); if (m[f]?.[zid]?.n) return k; } return 400; },

 fallosBeb(b) { const now = Date.now(); return (D().cerca_fallos || []).filter(f => f.bebedero === b.id && f.desde <= now && !f.hasta); },
 consumoEsperado(zid, temp) { const o = this.ocupacion()[zid] || []; return o.reduce((s, id) => s + LITROS(C.db.get('animales', id) || {}), 0) * tf(temp); },
 bebAt(b, ms) { const temp = (C.sim?.meteo?.temp ?? 11); const F = (D().cerca_fallos || []).filter(f => f.bebedero === b.id && f.desde <= ms && (!f.hasta || f.hasta > ms)); const hel = F.find(f => f.tipo === 'helada');
  const t = hel ? -2.5 : temp; const cons = this.consumoEsperado(b.zona, Math.max(t, 4)); const dt = new Date(ms), h = dt.getHours() + dt.getMinutes() / 60; const dia = h >= 7 && h <= 20 ? 1.25 : .45;
  let nivel = cons > 0 ? 84 + 12 * (.5 + .5 * Math.sin(ms / (1.7 * HR) * 2 * Math.PI + hs(b.id) % 7)) : 97 + rn(b.id + Math.floor(ms / 9e5)) * 2; let caudal = cons > 0 ? cons / 1440 * dia * (.8 + .4 * rn(b.id + Math.floor(ms / 3e5))) : 0;
  const boya = F.find(f => f.tipo === 'boya'); if (boya) { const L = cons * (ms - boya.desde) / DAY; nivel = Math.max(0, (boya.nivel0 ?? 95) - L / b.capacidad_l * 100); caudal = 0; }
  if (F.find(f => f.tipo === 'fuga')) caudal += 2.8;
  if (hel) caudal = 0;
  return {nivel: C.clamp(nivel, 0, 100), caudal, temp_agua: hel ? .3 : Math.max(.5, t + 1.5), consumo_d: cons, fallos: F}; },
 consumoHist(b, dias = 14) { const m = this.occ(), out = []; for (let k = dias - 1; k >= 0; k--) { const f = addD(hoy(), -k); const o = m[f]?.[b.zona]; const t = TMES[+f.slice(5, 7) - 1] + (rn(b.id + f) - .5) * 3;
   const esp = (o?.litros || 0) * tf(t); const ms = Date.parse(f) + 12 * HR; const fuga = (D().cerca_fallos || []).some(x => x.bebedero === b.id && x.tipo === 'fuga' && x.desde <= ms + 12 * HR && (!x.hasta || x.hasta > ms - 12 * HR));
   out.push({f, esperado: Math.round(esp), medido: Math.round(esp * (.9 + .18 * rn(b.id + f + 'm')) + (fuga ? 4032 : 0)), animales: o?.n || 0}); } return out; },

 tick() { const now = Date.now(); if (this._t && now - this._t < 4000) return; this._t = now; try { this.update(); } catch (e) { console.error('cercas.update', e); } },
 update(first) { const d = D(); if (!d?.puntos) return; const now = Date.now();
  (d.bebederos || []).forEach(b => { const s = this.bebAt(b, now); b.nivel = Math.round(s.nivel); b.caudal_lmin = +s.caudal.toFixed(2); b.temp_c = +s.temp_agua.toFixed(1); b.consumo_d = Math.round(s.consumo_d);
   b.estado = s.fallos.length ? (s.fallos.some(f => f.tipo === 'boya') ? 'sin caudal' : s.fallos.some(f => f.tipo === 'fuga') ? 'posible fuga' : 'riesgo de helada') : b.temp_c <= 1 ? 'riesgo de helada' : 'ok';
   const n = C.db.get('neuronas', b.neurona); if (n) n.nivel = b.nivel; });
  (d.puntos || []).forEach(p => { const n = p.neurona ? C.db.get('neuronas', p.neurona) : null; const off = n && (n.offline || now - Date.parse(n.latido || 0) > 2 * HR);
   if (n && n.bat != null && p.tipo !== 'puerta') p.bateria = Math.round(n.bat); p.ultimo = off ? n.latido : new Date(now - (hs(p.id + Math.floor(now / 6e5)) % 9) * 6e4).toISOString(); p.estado = off ? 'sin señal' : p.bateria < 20 ? 'batería baja' : 'ok'; });

  if (!first) { const E = this.estancias(), last = {}; E.forEach(s => { if (!last[s.animal] || s.desde >= last[s.animal].desde) last[s.animal] = s; }); let ch = 0;
   vivos().forEach(a => { const l = last[a.id]; if (l && !l.hasta && l.zona !== a.zona && a.zona && C.db.get('zonas', a.zona)) { (d.cercas_mov ||= []).push({a: a.id, z: a.zona, f: C.now(), ev: null}); ch++; } }); if (ch) C.db.touchQuiet?.(); }
  const R = this.resumen(); this._res = R;
  const n = hayDOM && C.$('#nCe'); if (n) { const k = R.avisos.filter(a => a.nivel !== 'i').length; n.hidden = !k; n.textContent = k; }

  if (C.alert && d.alertas) { const act = new Set(); R.avisos.filter(a => a.nivel !== 'i' && a.tipo !== 'geocerca').forEach(a => { act.add('cer_' + a.key); C.alert('cer_' + a.key, a.texto, a.nivel, a.zona); });
   d.alertas.forEach(x => { if (x.estado === 'abierta' && String(x.key).startsWith('cer_') && !act.has(x.key)) { x.estado = 'resuelta'; x.cerrada = C.now(); } }); }

  if (C.ledger?.hooked && d.cercas_sello !== hoy()) { try { const f = addD(hoy(), -1), E = this.estancias(); const ids = []; E.forEach(s => { const end = s.hasta ? addD(s.hasta, -1) : hoy(); if (s.desde <= f && end >= f) s.evidencia.forEach(e => ids.push(e)); });
    const hsh = ids.map(e => this.hashEvento(this.evento(e))); const oc = {}; Object.entries(this.ocupacionDia(f)).forEach(([z, o]) => oc[zref(z) || z] = o.n);
    C.ledger.append('pastoreo_diario', {fecha: f, ocupacion: oc, n_evidencias: ids.length, raiz: this.raiz(hsh), nota: 'Raíz SHA-256 de las evidencias de estancia (lecturas en puntos Titán, posiciones del clip, anotaciones) del día'}); d.cercas_sello = hoy(); } catch (e) { console.warn('sello pastoreo', e); } } },

 avisos() { const d = D(), out = [], occ = this.ocupacion(); const A = (o) => out.push(o);
  vivos().filter(a => a.huido && a.pos).forEach(a => { const z = C.db.get('zonas', a.zona), L = this.loc(a), df = z ? Math.round(distFuera(a.pos, z)) : 0;
   A({key: 'geo_' + a.id, tipo: 'geocerca', nivel: 'b', zona: a.zona, ref: a.id, texto: `${a.nombre || a.crotal || 'Animal'} fuera de su prado (${zc(z)}): su clip está a unos ${Math.max(10, Math.round(df / 10) * 10)} m del linde (precisión ±${L?.precision_m ?? '—'} m). Comprueba la portera y la cerca de ese lado.`, ruta: '#cercas/ahora/' + a.id, accion: 'devuelto'}); });
  (d.bebederos || []).forEach(b => { const z = zc(b.zona), con = (occ[b.zona] || []).length;
   if (b.estado === 'sin caudal') A({key: b.id, tipo: 'agua', nivel: !con ? 'i' : b.nivel < 15 ? 'b' : 'w', zona: b.zona, ref: b.id, texto: con ? `Bebedero de ${z} al ${b.nivel} % y bajando: no entra agua. Revisar la boya o la llave de paso. Beben ${con} animales.` : `Bebedero de ${z} (prado vacío, ${b.nivel} %): la boya no abre o no llega agua. Revisarlo antes de volver con el rebaño.`, ruta: '#cercas/agua/' + b.id, accion: 'reparar'});
   else if (b.estado === 'posible fuga') A({key: b.id, tipo: 'agua', nivel: 'w', zona: b.zona, ref: b.id, texto: `Bebedero de ${z}: entra agua sin parar (${fmt(b.caudal_lmin, 1)} L/min, también de noche): posible fuga en la tubería o boya que no cierra.`, ruta: '#cercas/agua/' + b.id, accion: 'reparar'});
   else if (b.estado === 'riesgo de helada') A({key: b.id, tipo: 'agua', nivel: con ? 'w' : 'i', zona: b.zona, ref: b.id, texto: `Riesgo de helada en el bebedero de ${z} (agua a ${fmt(b.temp_c, 1)} °C): romper el hielo o abrir el desagüe y proteger la tubería.`, ruta: '#cercas/agua/' + b.id, accion: 'reparar'});
   else if (b.nivel < 30 && con) A({key: b.id + '_n', tipo: 'agua', nivel: 'w', zona: b.zona, ref: b.id, texto: `Bebedero de ${z} con poca agua (${b.nivel} %).`, ruta: '#cercas/agua/' + b.id}); });
  const P = d.cercas_puertas || {}; (d.puntos || []).filter(p => p.tipo === 'puerta' && P[p.id]?.abierta).forEach(p => { const con = (occ[p.zona] || []).length;
   A({key: p.id, tipo: 'puerta', nivel: con ? 'w' : 'i', zona: p.zona, ref: p.id, texto: `${p.nombre.replace('Portera del paso · ', 'Portera del paso de ')} abierta ${C.ago(P[p.id].desde)}${con ? ` con ${con} animales dentro` : ' (prado vacío)'}.`, ruta: '#cercas/ahora', accion: 'cerrar'}); });
  (d.puntos || []).forEach(p => { if (p.estado === 'batería baja') A({key: 'bat_' + p.id, tipo: 'punto', nivel: 'i', zona: p.zona, ref: p.id, texto: `${p.nombre}: batería al ${p.bateria} %. ${p.alimentacion?.startsWith('Pila') ? 'Cambiar la pila' : 'Limpiar la placa solar o revisar la batería'} en la próxima vuelta.`, ruta: '#cercas/puntos'});
   if (p.estado === 'sin señal') A({key: 'off_' + p.id, tipo: 'punto', nivel: p.tipo === 'orbita' ? 'b' : 'w', zona: p.zona, ref: p.id, texto: `${p.nombre} sin señal desde ${C.ago(p.ultimo)}${p.tipo === 'orbita' ? ': los clips de su zona guardan sus lecturas hasta que vuelva' : ''}.`, ruta: '#cercas/puntos'}); });
  try { const s = this.sugerencia(); if (s && s.toca) A({key: 'rot', tipo: 'prado', nivel: 'i', zona: s.cur, texto: s.texto, ruta: '#cercas/prados', accion: 'mover'}); } catch (e) {}
  return out.sort((a, b) => NIV[a.nivel] - NIV[b.nivel]); },

 sugerencia() { const d = D(), T = hoy(), cfg = this.cfg(), N = cfg.descanso?.[estacion(T)] ?? 28; const occ = this.ocupacion(); const P = prados();
  const reb = vivos().filter(a => !(d.cercas_hist?.fijos || {})[a.id]); const cnt = {}; reb.forEach(a => cnt[a.zona] = (cnt[a.zona] || 0) + 1); const cur = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!cur) return null;
  const E = this.estancias(); const st = E.filter(s => s.zona === cur && !s.hasta && reb.some(a => a.id === s.animal)).map(s => s.desde).sort()[0] || T; const dias = dBet(st, T) + 1;
  const zcur = C.db.get('zonas', cur), prev = zcur && zcur.tipo === 'Prado / pasto' ? durOf(zcur) : null; const md = T.slice(5); const inv = md >= (cfg.invernada || '12-15') || md < (cfg.salida || '03-15');
  const cand = P.filter(z => z.id !== cur).map(z => ({z, descanso: this.descanso(z.id), biomasa: z.biomasa ?? 60, ocupado: (occ[z.id] || []).length})).filter(c => !c.ocupado).sort((a, b) => { const A = a.descanso >= N, B = b.descanso >= N; if (A !== B) return B - A; return A ? (b.biomasa - a.biomasa || b.descanso - a.descanso) : b.descanso - a.descanso; });
  const sig = inv ? {z: C.db.get('zonas', NAVE), descanso: null} : cand[0]; const ugmL = reb.reduce((s, a) => s + ugm(a), 0);
  const toca = inv ? cur !== NAVE : prev != null && dias >= prev; let texto;
  if (inv && cur !== NAVE) texto = `Llega la invernada: conviene pasar el lote de casa a la nave (lleva ${dias} días en ${zc(cur)}).`;
  else if (cur === NAVE) texto = `El lote de casa está en la nave. Salida a pasto prevista a partir del ${(cfg.salida || '03-15').split('-').reverse().join('/')}.`;
  else if (!sig) texto = `No hay prados libres: el lote de casa sigue en ${zc(cur)}.`;
  else if (toca) texto = `El lote de casa lleva ${dias} días en ${zc(cur)} (previsto ${prev}): toca mover a ${zc(sig.z)}, que descansa desde hace ${dias_(sig.descanso)}${sig.descanso < N ? ` (menos de los ${N} recomendados en ${EST_TXT[estacion(T)]})` : ''}.`;
  else texto = `El lote de casa lleva ${dias} de ${prev} días previstos en ${zc(cur)}. Siguiente: ${zc(sig.z)} (descansa ${dias_(sig.descanso)}; mínimo ${N} en ${EST_TXT[estacion(T)]}).`;
  return {cur, dias, previsto: prev, siguiente: sig?.z?.id || null, descanso: sig?.descanso ?? null, N, toca, texto, ugm: ugmL, animales: reb.filter(a => a.zona === cur).map(a => a.id), densidad: zcur && ha(zcur) ? ugmL / ha(zcur) : null}; },

 mover(zid, ids) { const d = D(), z = C.db.get('zonas', zid); if (!z) return 0; const tit = this.titanDe(zid); const lector = tit?.lector || (zid === NAVE ? 'r1_manga' : null); let n = 0;
  ids.forEach(aid => { const a = C.db.get('animales', aid); if (!a || a.estado === 'baja' || a.zona === zid) return; let r = null; try { if (a.eid_lf && lector && C.sim?.ingestRead) r = C.sim.ingestRead({tag: a.eid_lf, tipo: 'LF', lector, paso: tit?.paso || null, sentido: 'entrada'}); } catch (e) {}
   a.zona = zid; a.pos = z.geom ? C.geo.randomIn(z.geom) : null; a.huido = 0; if (r && tit) a.lectura_titan = {t: r.t, punto: tit.id}; (d.cercas_mov ||= []).push({a: aid, z: zid, f: C.now(), ev: r ? {t: r.t, lector: r.lector, paso: r.paso || null} : null}); n++; });
  if (n) { C.audit('movimiento de lote', 'animales', zid, `${n} animales → ${zc(zid)}`); C.event?.('pastoreo', `${n} animales movidos a ${zc(zid)}${tit ? ' (lecturas en el punto Titán)' : ' (posiciones del clip)'}`, 'i'); this._t = 0; C.db.touch(); this.update(); } return n; },
 devuelto(aid) { const a = C.db.get('animales', aid); if (!a) return false; const z = C.db.get('zonas', a.zona); a.huido = 0; if (z?.geom) a.pos = C.geo.randomIn(z.geom); C.audit('devuelto a su prado', 'animales', aid); C.event?.('pastoreo', `${a.nombre || a.crotal} devuelto a ${zc(z)}`, 'ok'); C.db.touch(); this.update(); return true; },
 simular(tipo, ref) { const d = D(), now = Date.now(); const id = C.uid('fal');
  if (['boya', 'fuga', 'helada'].includes(tipo)) { const b = C.db.get('bebederos', ref); if (!b) return; d.cerca_fallos.push({id, tipo, bebedero: b.id, zona: b.zona, desde: now - (tipo === 'boya' ? 3 * HR : 0), hasta: null, nivel0: b.nivel, demo: true}); }
  else if (tipo === 'fuga_animal') { const a = C.pick(vivos().filter(x => x.pos && !x.huido && C.db.get('zonas', x.zona)?.tipo === 'Prado / pasto')); if (!a) return; const z = C.db.get('zonas', a.zona); const c = C.geo.centroid(z.geom), r = ringOf(z), v = r[Math.floor(rn(id) * (r.length - 1))]; const o = toward(c, v, C.geo.dist(c, v) + 70); if (!C.geo.inGeom(o, z.geom)) { a.pos = o; a.huido = now; } }
  C.audit('simulación', 'cerca_fallos', id, tipo); this._t = 0; C.db.touch(); this.update(); },
 reparar(ref) { const d = D(), now = Date.now(); let n = 0; (d.cerca_fallos || []).forEach(f => { if (!f.hasta && f.desde <= now && f.bebedero === ref) { f.hasta = now; n++; } });
  C.audit('reparación', 'cerca_fallos', ref, n + ' fallos cerrados'); this._t = 0; C.db.touch(); this.update(); return n; },
 puerta(ptId, abierta) { const d = D(); (d.cercas_puertas ||= {})[ptId] = {abierta, desde: C.now()}; C.audit(abierta ? 'apertura' : 'cierre', 'puertas', ptId); this._t = 0; C.db.touch(); this.update(); },

 cobertura(p) { if (p.tipo === 'orbita') return {calidad: 'pasarela', rssi: null, gateway: null}; const O = this.orbitas().filter(o => Number.isFinite(o.lat)); if (!O.length || !Number.isFinite(p.lat)) return {calidad: '—'};
  let g = null, bd = 1e12; O.forEach(o => { const dd = C.geo.dist([p.lon, p.lat], [o.lon, o.lat]); if (dd < bd) { bd = dd; g = o; } });
  const z = C.db.get('zonas', p.zona), st = z?.refcat ? window.CUEVA_T2?.radio?.por_parcela?.[z.refcat.slice(0, 14)] : null; const sl = st?.nodo?.sin_los_pct ?? 30; const pen = sl > 80 ? 14 : sl > 40 ? 7 : 0;
  const rssi = Math.round(-38 - 20 * Math.log10(Math.max(30, bd)) - pen); return {gateway: g, dist_m: Math.round(bd), rssi, calidad: rssi > -105 ? 'buena' : rssi > -118 ? 'justa' : 'débil'}; },
 resumen() { const d = D(); const occ = this.ocupacion(), P = d.cercas_puertas || {}; let L = {total: 0, localizados: 0, fuera: [], sinSenal: [], sinClip: [], sueltos: []}; try { L = this.localizacion(); } catch (e) {   }
  return {avisos: this.avisos().map(({tipo, nivel, texto, ruta, zona, key, ref}) => ({tipo, nivel, texto, ruta, zona, key, ref})),
   bebederos: (d.bebederos || []).map(b => ({id: b.id, nombre: b.nombre, zona: b.zona, nivel: b.nivel, estado: b.estado})),
   puertas: (d.puntos || []).filter(p => p.tipo === 'puerta').map(p => ({id: p.id, nombre: p.nombre, zona: p.zona, abierta: !!P[p.id]?.abierta})), puertasAbiertas: Object.values(P).filter(p => p.abierta).length,
   neuronas: (d.puntos || []).filter(p => p.tipo === 'orbita' || p.tipo === 'titan').map(p => ({id: p.id, nombre: p.nombre, tipo: p.tipo, estado: p.estado, ultimo: p.ultimo})),
   animales: L.total, localizados: L.localizados, fueraDePrado: L.fuera.length, sinSenal: L.sinSenal.length, sueltos: L.sueltos.length,
   ocupacion: [...prados(), C.db.get('zonas', NAVE), C.db.get('zonas', OTROS)].filter(Boolean).map(z => ({zona: z.id, nombre: z.id === OTROS ? 'Otros pastos' : zc(z), animales: (occ[z.id] || []).length, fuera: z.id === OTROS}))}; },
};
C.cercasResumen = () => { try { return C.cercas.resumen(); } catch (e) { console.warn('cercasResumen', e); return {avisos: [], bebederos: [], puertas: [], puertasAbiertas: 0, neuronas: [], animales: 0, localizados: 0, fueraDePrado: 0, sinSenal: 0, sueltos: 0, ocupacion: []}; } };
if (C.SOP) C.SOP.geo = {titulo: 'Animal fuera de su prado', pasos: ['Ver su posición aproximada en «Prados, localización y agua» (el círculo es la precisión)', 'Ir a devolverlo a su prado (o al más cercano) y anotarlo como devuelto', 'Revisar la portera y la cerca de ese lado'], acc: ['localizar', 'arreo']};

const svgChart = (series, o = {}) => { const W = o.w || 640, Hh = o.h || 190, L = 40, B = 22, T = 10, R = 10; const all = series.flatMap(s => s.data).filter(v => v != null);
 const mn = o.min ?? Math.min(0, ...all), mx = o.max ?? (Math.max(1, ...all) * 1.1); const n = Math.max(...series.map(s => s.data.length), 2);
 const X = i => L + (W - L - R) * i / (n - 1), Y = v => Hh - B - (Hh - B - T) * (v - mn) / ((mx - mn) || 1); let s = '';
 for (let k = 0; k <= 4; k++) { const v = mn + (mx - mn) * k / 4; s += `<line class="gr" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${L - 4}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end">${fmt(v, o.dec ?? 0)}</text>`; }
 (o.labels || []).forEach((l, i) => { if (l && i % Math.ceil(n / (o.nl || 7)) === 0) s += `<text x="${X(i).toFixed(1)}" y="${Hh - 6}" text-anchor="middle">${esc(l)}</text>`; });
 (o.lines || []).forEach(l => { s += `<line x1="${L}" x2="${W - R}" y1="${Y(l.v).toFixed(1)}" y2="${Y(l.v).toFixed(1)}" style="stroke:${l.color};stroke-dasharray:5 4;stroke-width:1.2"/><text x="${W - R - 2}" y="${(Y(l.v) - 3).toFixed(1)}" text-anchor="end" style="fill:${l.color}">${esc(l.txt)}</text>`; });
 series.forEach(se => { if (se.bar) { const bw = Math.max(3, (W - L - R) / n * .6); se.data.forEach((v, i) => { if (v == null) return; s += `<rect x="${(X(i) - bw / 2).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, Y(mn) - Y(v)).toFixed(1)}" rx="2" style="fill:${se.color};opacity:${se.op ?? .8}"><title>${esc((o.labels || [])[i] || '')} · ${fmt(v, o.dec ?? 0)} ${esc(o.unit || '')}</title></rect>`; }); }
  else { const pts = se.data.map((v, i) => v == null ? null : `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).filter(Boolean); if (se.fill) s += `<polygon points="${X(0)},${Y(mn)} ${pts.join(' ')} ${X(se.data.length - 1)},${Y(mn)}" style="fill:${se.color};opacity:.12"/>`;
   s += `<polyline points="${pts.join(' ')}" style="fill:none;stroke:${se.color};stroke-width:${se.w || 2};${se.dash ? 'stroke-dasharray:4 3' : ''}"/>`; } });
 return `<svg class="cer-ch" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(o.title || 'gráfico')}">${s}</svg>`; };

const CSS = `<style>.cer-lejos .leaflet-marker-icon:has(> .cer-pin:not(.cer-beb)){display:none}
.cer-kpi .v{font-size:26px}.cer-kpi.b .v{color:var(--bad)}.cer-kpi.w .v{color:var(--warn)}.cer-kpi.ok .v{color:var(--ok)}
.cer-map{height:560px;border-radius:10px;border:1px solid var(--line);overflow:hidden;background:var(--bg2)}
.cer-al{display:grid;gap:6px}.cer-al .li{align-items:center}.cer-al .li.b{border-left:4px solid var(--bad)}.cer-al .li.w{border-left:4px solid var(--warn)}.cer-al .li.i{border-left:4px solid var(--info)}
.cer-dot{display:inline-block;width:10px;height:10px;border-radius:50%;vertical-align:-1px;margin-right:5px}.cer-dot.ok{background:var(--ok)}.cer-dot.w{background:var(--warn)}.cer-dot.b{background:var(--bad)}.cer-dot.i{background:var(--info)}.cer-dot.m{background:var(--dim)}
.cer-ch{width:100%;height:auto;display:block}.cer-ch text{fill:var(--mute);font-size:10.5px;font-family:system-ui,sans-serif}.cer-ch .gr{stroke:var(--line);stroke-width:1}
.cer-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.cer-sp{flex:1}
.cer-beb{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.cer-tank{width:34px;height:84px;border:2px solid var(--line2);border-radius:6px;position:relative;overflow:hidden;background:var(--bg2);flex:none}.cer-tank i{position:absolute;left:0;right:0;bottom:0;background:var(--info);opacity:.75;transition:height .6s}
.cer-tank.w i{background:var(--warn)}.cer-tank.b i{background:var(--bad)}
.cer-big{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}
.cer-pin{display:grid;place-items:center;border-radius:7px;border:2px solid var(--info);background:var(--panel);color:var(--ink);font:700 10px system-ui;box-shadow:0 1px 3px #0004}
.cer-cnt{background:var(--panel);color:var(--ink);border:2px solid var(--acc);border-radius:12px;padding:1px 8px;font:700 12px system-ui;white-space:nowrap;box-shadow:0 1px 4px #0005}
.cer-flt{animation:cerP 1.2s infinite}@keyframes cerP{0%{box-shadow:0 0 0 0 var(--bad)}100%{box-shadow:0 0 0 12px transparent}}
.cer-g text{font-size:10.5px;fill:var(--mute);font-family:system-ui,sans-serif}
.cer-note{border-left:3px solid var(--acc);padding:6px 10px;background:var(--bg2);border-radius:6px;font-size:12.5px}
.cer-sel{border-color:var(--acc)!important;box-shadow:0 0 0 2px var(--acc) inset}
.cer-tbl td,.cer-tbl th{white-space:nowrap}.cer-tbl td.wrap{white-space:normal;min-width:220px}
.cer-leg{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--mute);margin-top:6px}.cer-leg span{display:inline-flex;align-items:center;gap:5px}.cer-leg i{display:inline-block;width:11px;height:11px;border-radius:50%}
</style>`;

const COLE = {ok: '--ok', aviso: '--warn', urgente: '--bad', sin_senal: '--dim', fuera: '--bad'};
function mapa(host, opts = {}) { const d = D(), T2 = window.CUEVA_T2; if (!window.L) { host.innerHTML = '<div class="empty">Mapa no disponible</div>'; return {refresh() {}, destroy() {}, focus() {}}; }
 const cc = window.CUEVA_GIS?.resumen?.circulo_minimo?.centro_ll || [d.explotacion.lon, d.explotacion.lat];
 const map = L.map(host, {zoomControl: true, attributionControl: false, maxZoom: 20, minZoom: 12, zoomSnap: .25}).setView([cc[1], cc[0]], 15);
 if (T2?.orto_ll && T2?.ll_bounds) L.imageOverlay(T2.orto_ll, T2.ll_bounds, {opacity: .9}).addTo(map);
 const col = k => cssv(k, '#2f7fd6');
 const gz = L.featureGroup().addTo(map), gcov = L.layerGroup().addTo(map), gp = L.layerGroup().addTo(map), gc = L.layerGroup().addTo(map), ga = L.layerGroup().addTo(map), bl = {};

 [...prados(), C.db.get('zonas', NAVE)].filter(Boolean).forEach(z => { L.geoJSON(z.geom, {style: {color: z.id === NAVE ? '#ffffff' : (z.color || col('--info')), weight: 2.2, dashArray: z.id === NAVE ? null : '7 5', opacity: .95, fillColor: z.color || col('--info'), fillOpacity: .08}})
  .bindTooltip(() => `${esc(zc(z))}${z.id === NAVE ? '' : ' · geocerca virtual (linde del Catastro)'}`).on('click', () => C.select('zona', z.id)).addTo(gz); });

 if (opts.cobertura !== false) C.cercas.orbitas().filter(o => Number.isFinite(o.lat)).forEach(o => L.circle([o.lat, o.lon], {radius: o.alcance_m || ALCANCE_ORBITA, color: col('--vio'), weight: 1, dashArray: '4 6', fillOpacity: .035, interactive: false}).addTo(gcov));
 const icon = (html, s = 22) => L.divIcon({className: '', html, iconSize: [s, s], iconAnchor: [s / 2, s / 2]});
 const SYM = {orbita: ['▲', '--vio', 24], titan: ['◎', '--acc', 22], puerta: ['▯', '--mute', 20], meteo: ['☁', '--info', 20]};
 (d.puntos || []).forEach(p => { if (p.tipo === 'bebedero' || !Number.isFinite(p.lat)) return; const [s, c, sz] = SYM[p.tipo] || ['•', '--mute', 18];
  L.marker([p.lat, p.lon], {icon: icon(`<div class="cer-pin" style="width:${sz}px;height:${sz}px;border-color:var(${c});font-size:${p.tipo === 'orbita' ? 12 : 11}px">${s}</div>`, sz), zIndexOffset: p.tipo === 'orbita' ? 600 : 300})
   .bindTooltip(() => `${esc(p.nombre)}<br>${p.tipo === 'orbita' ? 'recibe los clips y sensores' : p.tipo === 'titan' ? 'lectura exacta al pasar' : p.tipo === 'puerta' ? ((d.cercas_puertas || {})[p.id]?.abierta ? 'ABIERTA' : 'cerrada') : ''} · ${C.ago(p.ultimo)}`).on('click', () => C.select('punto', p.id)).addTo(gp); });
 const bebIcon = b => icon(`<div class="cer-pin cer-beb" style="width:38px;height:22px;border-color:${b.estado === 'ok' ? 'var(--info)' : 'var(--warn)'}">💧${b.nivel}%</div>`, 38);
 (d.bebederos || []).forEach(b => { bl[b.id] = L.marker([b.lat, b.lon], {icon: bebIcon(b), zIndexOffset: 400}).on('click', () => C.go('cercas', 'agua/' + b.id)).bindTooltip(() => `${esc(b.nombre)} · ${b.nivel} % · ${fmt(b.caudal_lmin, 1)} L/min`).addTo(gp); });
 const am = {}; let E = null;
 const refresh = () => { (d.bebederos || []).forEach(b => bl[b.id]?.setIcon(bebIcon(b))); gc.clearLayers(); const occ = C.cercas.ocupacion();
  [...prados(), C.db.get('zonas', NAVE)].filter(Boolean).forEach(z => { const n = (occ[z.id] || []).length; const c = offLL(C.geo.centroid(z.geom), 0, z.id === NAVE ? -45 : 55); L.marker([c[1], c[0]], {icon: L.divIcon({className: '', html: `<div class="cer-cnt">${esc(zc(z).replace(/\s*\(.*/, ''))} · ${n ? n + ' 🐄' : 'libre'}</div>`, iconSize: [130, 22], iconAnchor: [65, 11]}), interactive: false}).addTo(gc); });

  try { E = C.salud?.calcular ? C.salud.calcular() : null; } catch (e) { E = null; }
  const vistos = new Set();
  vivos().filter(a => a.pos && a.zona !== OTROS).forEach(a => { const f = E?.porId?.[a.id], Lc = C.cercas.loc(a, f); if (!Lc || !Number.isFinite(Lc.lat)) return; vistos.add(a.id);
   const al = (f?.alertas || []).filter(x => x.tipo !== 'bateria'); const st = a.huido ? 'fuera' : al.some(x => x.tipo === 'sinSenal') ? 'sin_senal' : al.some(x => x.nivel === 'b') ? 'urgente' : al.length ? 'aviso' : 'ok'; const c = col(COLE[st]);
   let o = am[a.id]; const ll = [Lc.lat, Lc.lon];
   if (!o) { o = am[a.id] = {c: L.circle(ll, {radius: Lc.precision_m, color: c, weight: 1, fillOpacity: .06, interactive: false}).addTo(ga), m: L.circleMarker(ll, {radius: a.categoria?.startsWith('Ternero') ? 4 : 5.5, color: '#1b1b1b', weight: 1, fillColor: c, fillOpacity: .95}).addTo(ga)};
    o.m.on('click', () => C.select('animal', a.id)); }
   o.c.setLatLng(ll); o.c.setRadius(Lc.precision_m); o.c.setStyle({color: c}); o.m.setLatLng(ll); o.m.setStyle({fillColor: c, weight: st === 'fuera' ? 3 : 1, color: st === 'fuera' ? c : '#1b1b1b'});
   o.m.bindTooltip(`<b>${esc(a.nombre || a.crotal || '')}</b> · ${esc(zc(a.zona))}<br>${Lc.fuente === 'titan' ? 'lectura exacta en ' + esc(C.db.get('puntos', Lc.punto)?.nombre || 'punto Titán') : `posición aproximada ±${Lc.precision_m} m · oída por ${Lc.orbitas} ${Lc.orbitas === 1 ? 'Órbita' : 'Órbitas'}`}${st === 'fuera' ? '<br><b>FUERA DE SU PRADO</b>' : ''}${al[0] ? '<br>' + esc(al[0].texto) : ''}<br>${C.ago(Lc.ts)}`); });
  Object.keys(am).forEach(id => { if (!vistos.has(id)) { ga.removeLayer(am[id].c); ga.removeLayer(am[id].m); delete am[id]; } }); };
 const lejos = () => host.classList.toggle('cer-lejos', map.getZoom() < 15.5); map.on('zoomend', lejos); lejos();
 refresh(); const ro = new ResizeObserver(() => map.invalidateSize()); ro.observe(host); setTimeout(() => { map.invalidateSize(); try { map.fitBounds(gz.getBounds(), {padding: [20, 20]}); } catch (e) {} if (opts.focus) foco(opts.focus); }, 120);
 const foco = aid => { const a = C.db.get('animales', aid); const Lc = a && C.cercas.loc(a); if (Lc && Number.isFinite(Lc.lat)) { map.flyTo([Lc.lat, Lc.lon], 18, {duration: .5}); setTimeout(() => am[aid]?.m.openTooltip(), 700); } };
 return {map, refresh, foco, focus(ll, z = 18) { map.flyTo([ll[1], ll[0]], z, {duration: .5}); }, destroy() { ro.disconnect(); map.remove(); }}; }

const tagEst = e => `<span class="tag ${e === 'ok' ? 'ok' : e === 'batería baja' || e === 'posible fuga' || e === 'riesgo de helada' ? 'w' : 'b'}">${esc(e === 'ok' ? 'bien' : e)}</span>`;
const TIPO_PT = {orbita: 'Neurona Órbita', titan: 'Neurona Titán (punto de lectura)', puerta: 'Sensor de portera', bebedero: 'Sonda de bebedero', meteo: 'Estación meteorológica'};
const alertaHTML = a => `<div class="li ${a.nivel}"><span class="cer-dot ${a.nivel}"></span><div class="tx">${esc(a.texto)}</div>${a.accion === 'reparar' ? `<button class="btn s" data-rep="${esc(a.key.replace(/_n$/, ''))}">Revisado / arreglado</button>` : a.accion === 'cerrar' ? `<button class="btn s" data-cer="${esc(a.key)}">Cerrada</button>` : a.accion === 'devuelto' ? `<button class="btn s" data-dev="${esc(a.ref)}">Devuelto a su prado</button>` : a.accion === 'mover' ? '<a class="btn s" href="#cercas/prados">Ver rotación</a>' : ''}${a.ruta ? `<a class="btn s" href="${a.ruta}">Ver</a>` : ''}</div>`;

C.register('cercas', {
 TABS: [['ahora', 'Ahora'], ['localizacion', 'Localización'], ['agua', 'Agua'], ['prados', 'Prados'], ['puntos', 'Equipos de campo']],
 render(el, arg) { this._off(); let [tab0, id] = (arg || 'ahora').split('/'); if (tab0 === 'cercas') tab0 = 'localizacion'; const tab = this.TABS.some(t => t[0] === tab0) ? tab0 : 'ahora'; const R = C.cercasResumen(); const nA = R.avisos.filter(a => a.nivel !== 'i').length;
  el.innerHTML = `${CSS}<h1 class="pg">Prados, localización y agua</h1><div class="pgsub">Dónde está cada animal (por su clip), quién ha salido de su prado, el agua de los bebederos, las porteras y los prados en un vistazo. Las posiciones del clip y las lecturas en los puntos Titán quedan guardadas y sirven para certificar dónde ha pastado cada animal.</div>
  <div class="tabs">${this.TABS.map(([k, t]) => `<a href="#cercas/${k}" class="${k === tab ? 'on' : ''}">${t}${k === 'ahora' && nA ? `<span class="bd">${nA}</span>` : ''}</a>`).join('')}</div><div id="cerB"></div>`;
  const b = C.$('#cerB', el); b.addEventListener('click', e => { const r = e.target.closest('[data-rep]'); if (r) { const n = C.cercas.reparar(r.dataset.rep); C.toast(n ? 'Anotado como arreglado' : 'Revisión anotada', 'ok'); this._redraw?.(); }
   const c = e.target.closest('[data-cer]'); if (c) { C.cercas.puerta(c.dataset.cer, false); C.toast('Portera cerrada', 'ok'); this._redraw?.(); }
   const dv = e.target.closest('[data-dev]'); if (dv) { C.cercas.devuelto(dv.dataset.dev); C.toast('Anotado: devuelto a su prado', 'ok'); this._redraw?.(); } });
  this[tab](b, id); },
 _hs: [], _on(ev, f) { C.bus.on(ev, f); this._hs.push([ev, f]); },
 _off() { this._hs.forEach(([e, f]) => { C.bus.h[e] = (C.bus.h[e] || []).filter(x => x !== f); }); this._hs = []; this.mp?.destroy(); this.mp = null; this._redraw = null; },
 destroy() { this._off(); },
 _every(fn, ms = 4000) { let last = 0; this._on('tick', () => { const n = Date.now(); if (n - last < ms) return; last = n; try { fn(); } catch (e) { console.error(e); } }); },

 ahora(b, foco) { const d = D();
  b.innerHTML = `<div class="grid g4" id="cK"></div><div class="split" style="margin-top:14px"><div><div id="cMap" class="cer-map"></div><div class="cer-leg"><span><i style="background:var(--ok)"></i>en su prado</span><span><i style="background:var(--warn)"></i>aviso de salud</span><span><i style="background:var(--bad)"></i>urgente o fuera de su prado</span><span><i style="background:var(--dim)"></i>sin señal</span><span>círculo = precisión de la posición · línea discontinua = geocerca (linde real) · ▲ Órbita · ◎ punto Titán · ▯ portera · 💧 bebedero</span></div></div>
   <div class="grid" style="align-content:start"><div class="card"><h3>Qué hay que hacer</h3><div class="cer-al" id="cAl"></div></div><div class="card"><h3>Animales por prado</h3><div id="cOc"></div></div></div></div>`;
  this.mp = mapa(C.$('#cMap', b), {focus: C.db.get('animales', foco) ? foco : null});
  const draw = () => { const R = C.cercasResumen(), ba = R.bebederos.filter(x => x.nivel < 40 || x.estado !== 'ok').length;
   C.$('#cK', b).innerHTML = [[`${R.localizados}/${R.animales}`, 'Animales localizados', `${R.sinSenal} sin señal${R.sueltos ? ` · ${R.sueltos} clip suelto` : ''}`, R.sinSenal ? 'w' : 'ok'], [R.fueraDePrado, 'Fuera de su prado', R.fueraDePrado ? 'revisar ahora' : 'todos dentro de su geocerca', R.fueraDePrado ? 'b' : 'ok'],
    [ba, 'Bebederos con problema', `${R.bebederos.length} bebederos con sonda`, ba ? 'w' : 'ok'], [R.puertasAbiertas, 'Porteras abiertas', `${R.puertas.length} porteras con sensor`, R.puertasAbiertas ? 'w' : 'ok']].map(([v, l, s, c]) => `<div class="card kpi cer-kpi ${c}"><div class="v">${v}</div><div class="l">${l}</div><div class="d">${s}</div></div>`).join('');
   C.$('#cAl', b).innerHTML = R.avisos.length ? R.avisos.map(alertaHTML).join('') : '<div class="empty">Todo en orden: animales en su prado, agua y porteras bien.</div>';
   C.$('#cOc', b).innerHTML = `<table class="t"><tr><th>Prado</th><th>Animales</th><th>Pasto</th><th>Agua</th></tr>${R.ocupacion.map(o => { const z = C.db.get('zonas', o.zona); const be = (d.bebederos || []).find(x => x.zona === o.zona);
    return `<tr><td><a href="javascript:void 0" data-z="${o.zona}">${esc(o.nombre)}</a></td><td class="n"><b>${o.animales || '—'}</b></td><td class="n">${z?.biomasa != null ? Math.round(z.biomasa) + ' %' : '—'}</td><td class="n">${be ? `${be.nivel} %` : '—'}</td></tr>`; }).join('')}</table>`;
   this.mp?.refresh(); };
  b.addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (z) { const zz = C.db.get('zonas', z.dataset.z); if (zz) { if (zz.geom) this.mp?.focus(C.geo.centroid(zz.geom), 17); C.select('zona', zz.id, {inspect: true}); } } });
  draw(); this._redraw = draw; this._every(draw); },

 localizacion(b) { const d = D();
  b.innerHTML = `<div class="grid g4" id="lK"></div>
   <div class="card" style="margin-top:14px"><h3>Dónde está cada animal</h3><div class="small muted" style="margin-bottom:6px">Posición del clip: aproximada (de decenas a cientos de metros según cuántas neuronas Órbita lo oyen) y exacta al pasar por un punto Titán. Los animales de los otros pastos se ven por su Órbita solar; esas parcelas aún no están en el plano.</div><div id="lT"></div></div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Lecturas en los puntos Titán</h3><div id="lL" class="small"></div></div>
   <div class="card"><h3>Geocercas virtuales</h3><div class="small">Cada prado tiene como geocerca su <b>linde real</b> del Catastro. Si la posición de un clip queda fuera del linde más allá de su precisión en lecturas seguidas, o un punto de lectura lo ve fuera, CUEVA avisa «Animal fuera de su prado» con la distancia aproximada al linde. No hace falta cerca eléctrica para vigilarlo: el aviso sirve para ir a tiempo y revisar la portera o la cerca de ese lado.</div>
    <div class="cer-row" style="margin-top:10px"><button class="btn" id="lSim">Probar: un animal sale de su prado</button><span class="small muted">demostración · se resuelve con «Devuelto a su prado»</span></div>
    <table class="t" style="margin-top:10px"><tr><th>Prado</th><th>Superficie</th><th>Perímetro</th><th>Animales</th></tr>${prados().map(z => { const r = ringOf(z); let per = 0; for (let i = 0; i < r.length - 1; i++) per += C.geo.dist(r[i], r[i + 1]); return `<tr><td>${esc(zc(z))}</td><td class="n">${fmt(ha(z), 2)} ha</td><td class="n">${fmt(per)} m</td><td class="n">${(C.cercas.ocupacion()[z.id] || []).length || '—'}</td></tr>`; }).join('')}</table></div></div>`;
  const draw = () => { const E = C.salud?.calcular ? C.salud.calcular() : null, R = C.cercasResumen();
   C.$('#lK', b).innerHTML = [[`${R.localizados}/${R.animales}`, 'Localizados', 'con señal del clip', 'ok'], [R.fueraDePrado, 'Fuera de su prado', 'geocerca virtual', R.fueraDePrado ? 'b' : 'ok'], [R.sinSenal, 'Sin señal', 'fuera de cobertura o clip perdido', R.sinSenal ? 'w' : 'ok'], [C.cercas.orbitas().length + ' · ' + (d.puntos || []).filter(p => p.tipo === 'titan').length, 'Órbitas · puntos Titán', 'neuronas que oyen a los clips', '']]
    .map(([v, l, s, c]) => `<div class="card kpi cer-kpi ${c}"><div class="v">${v}</div><div class="l">${l}</div><div class="d">${s}</div></div>`).join('');
   const rows = vivos().map(a => { const f = E?.porId?.[a.id], L = C.cercas.loc(a, f), al = (f?.alertas || []).filter(x => x.tipo !== 'bateria');
    const st = !L || L.fuente === 'sin_clip' ? 'sin clip' : a.huido ? 'fuera de su prado' : L.sin_senal ? 'sin señal' : L.suelto ? 'clip suelto' : L.fuente === 'fuera_plano' ? 'en otros pastos' : 'en su prado';
    return {id: a.id, nombre: a.nombre || '', crotal: a.crotal || '', zona: zc(a.zona), st, prec: L?.precision_m, fuente: L?.fuente, ts: L?.ts, n: L?.orbitas, al: al[0]?.texto || ''}; });
   const T = C.table(rows, [{k: 'nombre', t: 'Animal', f: x => `<a href="javascript:void 0" data-ver="${esc(x.id)}">${esc(x.nombre || x.crotal)}</a><br><span class="small muted mono">${esc(x.crotal)}</span>`}, {k: 'zona', t: 'Prado'},
    {k: 'st', t: 'Estado', f: x => `<span class="tag ${x.st === 'en su prado' ? 'ok' : x.st === 'en otros pastos' ? 'i' : x.st === 'fuera de su prado' ? 'b' : 'w'}">${esc(x.st)}</span>`},
    {k: 'prec', t: 'Precisión', n: 1, s: x => x.prec ?? 9999, f: x => x.fuente === 'titan' ? '<b>exacta</b>' : x.prec ? `±${x.prec} m` : x.fuente === 'fuera_plano' ? 'zona' : '—'},
    {k: 'fuente', t: 'Cómo se sabe', f: x => x.fuente === 'titan' ? 'punto Titán' : x.fuente === 'orbita' ? `${x.n} ${x.n === 1 ? 'Órbita' : 'Órbitas'}` : x.fuente === 'fuera_plano' ? 'Órbita de los otros pastos' : '—'}, {k: 'ts', t: 'Último dato', s: x => x.ts || '', f: x => C.ago(x.ts)},
    {k: 'al', t: 'Aviso', f: x => `<span class="small">${esc(x.al)}</span>`}], {h: '520px', sort: 'st'});
   const host = C.$('#lT', b), q = C.$('input', host)?.value; host.innerHTML = ''; host.appendChild(T); if (q) { const i = C.$('input', host); i.value = q; i.dispatchEvent(new Event('input')); }
   const LT = new Set((d.lectores || []).filter(l => /Titán/.test(l.nombre || '')).map(l => l.id)); const lec = (d.lecturas || []).filter(l => LT.has(l.lector)).slice(0, 14);
   C.$('#lL', b).innerHTML = (lec.length ? `<table class="t"><tr><th>Hora</th><th>Animal</th><th>Punto</th></tr>${lec.map(l => `<tr><td>${C.dt(l.t)}</td><td>${esc(C.db.get('animales', l.animal)?.nombre || l.tag)}</td><td>${esc(C.db.get('lectores', l.lector)?.nombre || l.lector)}</td></tr>`).join('')}</table>` : '<div class="muted">Aún no hay lecturas hoy en los puntos Titán. Se registran al mover el lote o al pasar por la manga.</div>') +
    `<div class="muted" style="margin-top:6px">El punto Titán lee el clip y el crotal electrónico al pasar: es la prueba más fuerte de entrada y salida de cada prado para los certificados.</div>`; };
  b.addEventListener('click', e => { const v = e.target.closest('[data-ver]'); if (v) C.go('cercas', 'ahora/' + v.dataset.ver); if (e.target.id === 'lSim') { C.cercas.simular('fuga_animal'); C.toast('Prueba en marcha: mira el aviso en «Ahora»', 'w'); draw(); } });
  draw(); this._redraw = draw; this._every(draw, 8000); },

 agua(b, sel) { const d = D(); const B = d.bebederos || []; sel = C.db.get('bebederos', sel) ? sel : (B.find(x => x.estado !== 'ok') || B[0])?.id;
  b.innerHTML = `<div class="cer-beb" id="aC"></div><div class="grid g2" style="margin-top:14px"><div class="card"><h3 id="aHt">Nivel últimas 48 horas</h3><div id="aH"></div></div><div class="card"><h3 id="aCt">Consumo diario</h3><div id="aCo"></div><div class="small muted" id="aCx"></div></div></div>
   <div class="card" style="margin-top:14px"><h3>Probar avisos de agua (demostración)</h3><div class="cer-row"><button class="btn" data-simb="boya">Boya atascada (no entra agua)</button><button class="btn" data-simb="fuga">Fuga</button><button class="btn" data-simb="helada">Helada</button><button class="btn p" data-repb="1">Revisado / arreglado</button><span class="small muted">sobre el bebedero seleccionado</span></div></div>`;
  const draw = () => { const occ = C.cercas.ocupacion();
   C.$('#aC', b).innerHTML = B.map(x => { const n = (occ[x.zona] || []).length, cls = x.estado !== 'ok' ? (x.nivel < 15 ? 'b' : 'w') : x.nivel < 30 ? 'w' : '';
    return `<div class="card ${x.id === sel ? 'cer-sel' : ''}" data-b="${x.id}" style="cursor:pointer"><div class="cer-row" style="align-items:flex-start"><div class="cer-tank ${cls}"><i style="height:${x.nivel}%"></i></div><div style="flex:1;min-width:0"><b>${esc(zc(x.zona))}</b><div class="cer-big">${x.nivel} %</div>
     <div class="small">${fmt(x.caudal_lmin, 1)} L/min · agua a ${fmt(x.temp_c, 1)} °C</div><div class="small muted">${n} animales · beben ≈ ${fmt(x.consumo_d)} L/día</div><div style="margin-top:4px">${tagEst(x.estado)}</div></div></div></div>`; }).join('');
   const x = C.db.get('bebederos', sel); if (!x) return; const now = Date.now(), N = 96, lv = [], lab = [];
   for (let i = 0; i < N; i++) { const ms = now - (N - 1 - i) * HR / 2; const s = C.cercas.bebAt(x, ms); lv.push(+s.nivel.toFixed(1)); const dt = new Date(ms); lab.push(dt.getMinutes() < 30 && dt.getHours() % 6 === 0 ? `${dt.getHours()} h` : ''); }
   C.$('#aHt', b).textContent = `Nivel últimas 48 horas · ${zc(x.zona)}`; C.$('#aH', b).innerHTML = svgChart([{data: lv, color: 'var(--info)', fill: true}], {min: 0, max: 100, labels: lab, nl: 96, unit: '%', lines: [{v: 30, color: 'var(--warn)', txt: 'nivel bajo'}], title: 'Nivel del bebedero'});
   const H = C.cercas.consumoHist(x, 14); C.$('#aCt', b).textContent = `Consumo diario · ${zc(x.zona)}`;
   C.$('#aCo', b).innerHTML = svgChart([{data: H.map(h => h.medido), color: 'var(--info)', bar: true}, {data: H.map(h => h.esperado), color: 'var(--acc)', dash: true}], {min: 0, labels: H.map(h => h.f.slice(8) + '/' + h.f.slice(5, 7)), nl: 7, unit: 'L', title: 'Consumo diario'});
   const last = H[H.length - 1]; C.$('#aCx', b).innerHTML = `Barras: litros medidos por la sonda. Línea: lo esperado para los animales que había ese día (${last.animales} hoy). Si lo medido sube mucho sin más animales, suele ser una fuga.`; };
  b.addEventListener('click', e => { const c = e.target.closest('[data-b]'); if (c) { sel = c.dataset.b; try { history.replaceState(null, '', '#cercas/agua/' + sel); } catch (x) {} draw(); }
   const s = e.target.closest('[data-simb]'); if (s && sel) { C.cercas.simular(s.dataset.simb, sel); C.toast('Prueba en marcha', 'w'); draw(); }
   if (e.target.closest('[data-repb]') && sel) { C.cercas.reparar(sel); C.toast('Bebedero anotado como arreglado', 'ok'); draw(); } });
  draw(); this._redraw = draw; this._every(draw, 5000); },

 prados(b) { const d = D(), cfg = C.cercas.cfg();
  b.innerHTML = `<div class="card"><h3>Rotación del lote de casa</h3><div id="pS"></div></div>
   <div class="card" style="margin-top:14px"><h3>Prados</h3><div class="tw" style="max-height:none"><table class="t cer-tbl" id="pT"></table></div></div>
   <div class="card" style="margin-top:14px"><h3>Ocupación de los últimos 120 días</h3><div id="pG"></div><div class="small muted">Cada barra es el tiempo que el lote de casa (o parte del rebaño) estuvo en ese prado, en la nave o en los otros pastos, reconstruido con las posiciones de los clips y las lecturas en los puntos Titán. Es la base de los certificados de pastoreo.</div></div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Notas del estado del pasto</h3><div class="cer-row"><select class="in" id="pNz">${prados().map(z => `<option value="${z.id}">${esc(zc(z))}</option>`).join('')}</select><input class="in" id="pNt" placeholder="p. ej. mucho junco en la parte baja, rebrote bueno…" style="flex:1;min-width:200px"><button class="btn p" id="pNb">Guardar nota</button></div><div id="pNl" style="margin-top:8px"></div></div>
   <div class="card"><h3>Regla de descanso</h3><div class="small">Antes de volver a un prado conviene dejarlo descansar para que rebrote: <b>${cfg.descanso.primavera} días en primavera</b>, <b>${cfg.descanso.verano} en verano</b>, <b>${cfg.descanso.otono} en otoño</b>. Los días de estancia previstos dependen de la superficie (unos 5 a 12 días con el lote de casa). Invernada en la nave desde el ${cfg.invernada.split('-').reverse().join('/')} y salida a pasto desde el ${cfg.salida.split('-').reverse().join('/')}.</div>
    <div class="cer-row" style="margin-top:8px">${['primavera', 'verano', 'otono'].map(k => `<label class="small">${EST_TXT[k]} <input class="in" type="number" min="7" max="90" data-dk="${k}" value="${cfg.descanso[k]}" style="width:64px"></label>`).join('')}<button class="btn s" id="pDs">Guardar</button></div></div></div>`;
  const draw = () => { const keep = C.$('#pMz', b)?.value; const s = C.cercas.sugerencia(), occ = C.cercas.ocupacion(), P = prados(), dp = C.cercas.diasPastoreo(), N = s?.N ?? 28;
   C.$('#pS', b).innerHTML = s ? `<div class="cer-note">${esc(s.texto)}</div><div class="cer-row" style="margin-top:8px">${s.siguiente ? `<button class="btn ${s.toca ? 'p' : ''}" data-mv="${s.siguiente}">Mover el lote a ${esc(zc(s.siguiente))}</button>` : ''}<select class="in" id="pMz">${[...P, C.db.get('zonas', NAVE)].filter(Boolean).map(z => `<option value="${z.id}">${esc(zc(z))}</option>`).join('')}</select><button class="btn" id="pMo">Mover a otro sitio</button><span class="small muted">${s.animales.length} animales · ${fmt(s.ugm, 1)} UGM${s.densidad ? ` · ${fmt(s.densidad, 1)} UGM/ha en el prado actual` : ''}. Al mover se registran las lecturas en el punto Titán (si el prado lo tiene) y las posiciones del clip lo confirman.</span></div>${(() => { const V = vivos(), uT = V.reduce((x, a) => x + ugm(a), 0), fuera = V.filter(a => a.zona === OTROS), uF = fuera.reduce((x, a) => x + ugm(a), 0), sup = P.reduce((x, z) => x + ha(z), 0);
     return `<div class="cer-note" style="margin-top:8px"><b>Carga.</b> Las ${P.length} parcelas del plano (${fmt(sup, 2)} ha) mantienen el lote de casa: ${fmt(uT - uF, 1)} UGM (${fmt((uT - uF) / (sup || 1), 2)} UGM/ha de media en temporada). El resto del rebaño, ${fuera.length} animales (${fmt(uF, 1)} UGM), está en <b>otros pastos fuera del plano</b> (arrendados, comunales y el puerto en verano) y en invierno come hierba ensilada y heno. Todo el rebaño (${fmt(uT, 1)} UGM) sobre estas ${fmt(sup, 2)} ha serían ${fmt(uT / (sup || 1), 1)} UGM/ha: la carga de la PAC se calcula con toda la superficie declarada, incluidos los pastos comunales. Para afinarla, conviene dar de alta esos pastos en el plano.</div>`; })()}` : '<div class="empty">Sin rebaño</div>'; if (keep && C.$('#pMz', b)) C.$('#pMz', b).value = keep;
   C.$('#pT', b).innerHTML = `<tr><th>Prado</th><th>Ref. catastral · SIGPAC</th><th>ha</th><th>Cota · pendiente</th><th>Animales</th><th>Estado</th><th>Días pastados ${dp.year}</th><th>Punto Titán</th><th>Pasto</th></tr>` + P.map(z => { const n = (occ[z.id] || []).length, ds = C.cercas.descanso(z.id), r = dp.zonas[z.id] || {dias: 0}, tt = C.cercas.titanDe(z.id);
    const est = n ? `<span class="tag i">ocupado</span>` : ds >= N ? `<span class="tag ok">listo · ${ds} d descanso</span>` : `<span class="tag w">descansando ${ds}/${N} d</span>`;
    return `<tr><td><a href="javascript:void 0" data-z="${z.id}">${esc(zc(z))}</a></td><td class="small mono">${esc(z.refcat || '')}<br>${esc(z.sigpac || '')}</td><td class="n">${fmt(ha(z), 2)}</td><td class="n">${fmt(z.cota)} m · ${fmt(z.pendiente)} %</td><td class="n"><b>${n || '—'}</b></td><td>${est}</td><td class="n">${r.dias}</td><td class="small">${tt ? esc(tt.sitio || 'sí') : '—'}</td><td><div class="bar" style="width:80px"><i style="width:${Math.round(z.biomasa ?? 50)}%;background:${(z.biomasa ?? 50) < 30 ? 'var(--warn)' : 'var(--ok)'}"></i></div></td></tr>`; }).join('');
   const days = 120, T = hoy(), rows = [...P, C.db.get('zonas', NAVE), C.db.get('zonas', OTROS)].filter(Boolean), W = 1100, L = 150, RH = 22, Hh = rows.length * RH + 26, X = k => L + (W - L - 6) * k / days; let g = ''; const m = C.cercas.occ();
   rows.forEach((z, r) => { const y = 4 + r * RH; g += `<text x="4" y="${y + 14}">${esc(zc(z))}</text><rect x="${L}" y="${y + 2}" width="${W - L - 6}" height="${RH - 6}" rx="3" style="fill:var(--bg2)"/>`; let run = null;
    for (let k = 0; k <= days; k++) { const f = addD(T, k - days), o = m[f]?.[z.id]; const on = k < days + 1 && o?.n; if (on && !run) run = {k, n: o.n}; if ((!on || k === days) && run) { const k2 = on ? k + 1 : k; g += `<rect x="${X(run.k).toFixed(1)}" y="${y + 2}" width="${Math.max(2, X(k2) - X(run.k)).toFixed(1)}" height="${RH - 6}" rx="3" style="fill:${z.id === NAVE ? 'var(--dim)' : z.id === OTROS ? 'var(--info)' : 'var(--ok)'};opacity:.85"><title>${esc(zc(z))} · desde ${addD(T, run.k - days)} · ${run.n} animales</title></rect>`; run = null; } } });
   for (let k = 0; k <= days; k += 15) g += `<text x="${X(k).toFixed(1)}" y="${Hh - 4}" text-anchor="middle">${addD(T, k - days).slice(8)}/${addD(T, k - days).slice(5, 7)}</text>`;
   C.$('#pG', b).innerHTML = `<svg class="cer-ch cer-g" viewBox="0 0 ${W} ${Hh}">${g}</svg>`;
   const zn = C.$('#pNz', b).value, notas = (d.prado_notas || {})[zn] || []; C.$('#pNl', b).innerHTML = notas.slice().reverse().map(n => `<div class="li" style="margin-bottom:4px"><div class="tx"><span>${C.d(n.f)}</span>${esc(n.txt)}</div></div>`).join('') || '<div class="small muted">Sin notas para este prado.</div>'; };
  b.addEventListener('click', e => { const mv = e.target.closest('[data-mv]'); const s = C.cercas.sugerencia();
   const go = zid => { const n = C.cercas.mover(zid, s?.animales || []); C.toast(n ? `${n} animales movidos a ${esc(zc(zid))}` : 'Ya estaban allí', n ? 'ok' : ''); draw(); };
   if (mv) go(mv.dataset.mv); if (e.target.id === 'pMo') go(C.$('#pMz', b).value);
   const z = e.target.closest('[data-z]'); if (z) C.select('zona', z.dataset.z);
   if (e.target.id === 'pNb') { const t = C.$('#pNt', b).value.trim(); if (!t) return; const zn = C.$('#pNz', b).value; ((d.prado_notas ||= {})[zn] ||= []).push({f: C.now(), txt: t, por: d.sesion?.usuario || ''}); C.$('#pNt', b).value = ''; C.db.touch(); draw(); }
   if (e.target.id === 'pDs') { C.$$('[data-dk]', b).forEach(i => { cfg.descanso[i.dataset.dk] = C.clamp(+i.value || 28, 7, 90); }); d.cercas_cfg = cfg; C.db.touch(); C.toast('Regla de descanso guardada', 'ok'); draw(); } });
  C.$('#pNz', b).onchange = draw; draw(); this._redraw = draw; this._every(draw, 8000); },

 puntos(b) { const d = D(), P = d.puntos || [], cnt = t => P.filter(p => p.tipo === t).length; const R = C.ref?.prcs ? C.ref.prcs() : [];
  b.innerHTML = `<div class="grid g4">${[[cnt('orbita'), 'Neuronas Órbita', 'reciben clips y sensores'], [cnt('titan'), 'Puntos de lectura Titán', 'lectura exacta al pasar'], [cnt('bebedero'), 'Sondas de bebedero', 'nivel, caudal y helada'], [cnt('puerta') + cnt('meteo'), 'Porteras y meteo', `${cnt('puerta')} porteras · ${cnt('meteo')} estación`]].map(([v, l, s]) => `<div class="card kpi cer-kpi"><div class="v">${v}</div><div class="l">${l}</div><div class="d">${s}</div></div>`).join('')}</div>
   <div class="card" style="margin-top:14px"><h3>Equipos de campo<span class="sp"></span><a class="btn s" href="#equipos/kit">Kit de arranque y ampliaciones</a></h3><div id="pp"></div></div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Cobertura de radio</h3><div class="small">Los clips, las sondas, las porteras y la estación meteorológica envían por radio de largo alcance (LoRaWAN) a las neuronas Órbita. Una Órbita en alto oye a cientos de metros, también en ladera; en vaguadas o pastos lejanos se añade otra Órbita solar. La calidad se estima con la distancia y el relieve real; los puntos «justa» conviene comprobarlos al instalar. <a href="#equipos/cobertura">Ver el mapa de cobertura</a>.</div></div>
   <div class="card"><h3>Referencias de posición para dron y robots</h3><div class="small">Los ${d.pasos.length} pasos están topografiados con precisión centimétrica y llevan una diana visual: sirven de referencia para que el dron y los robots (evolución de la plataforma) aterricen y corrijan su posición en laderas y valles.${R.length ? ` Hay ${R.length} puntos de referencia (${R.filter(p => p.prc?.estado === 'Operativo').length} verificados).` : ''}</div><a class="btn" href="#referencias" style="margin-top:10px">Abrir referencias de posición</a></div></div>`;
  const rows = P.map(p => ({...p, cob: C.cercas.cobertura(p)}));
  C.$('#pp', b).appendChild(C.table(rows, [{k: 'nombre', t: 'Equipo', f: x => `<b>${esc(x.nombre)}</b>`}, {k: 'tipo', t: 'Tipo', f: x => TIPO_PT[x.tipo] || x.tipo}, {k: 'modulo', t: 'Módulo', f: x => x.modulo === 'kit' ? '<span class="tag ok">kit de arranque</span>' : '<span class="tag i">ampliación</span>'}, {k: 'zona', t: 'Sitio', f: x => esc(zc(x.zona))},
   {k: 'bateria', t: 'Energía', n: 1, f: x => /Red/.test(x.alimentacion || '') ? 'red' : `<span style="color:${x.bateria < 20 ? 'var(--bad)' : x.bateria < 40 ? 'var(--warn)' : 'var(--ink)'}">${x.bateria} %</span>`}, {k: 'ultimo', t: 'Última señal', f: x => C.ago(x.ultimo)},
   {k: 'cob', t: 'Cobertura', s: x => x.cob.rssi ?? 0, f: x => x.tipo === 'orbita' ? `<span class="small">${esc(x.enlace || '')}</span>` : !x.cob.gateway ? '—' : `${x.cob.calidad === 'buena' ? '<span class="tag ok">buena</span>' : x.cob.calidad === 'justa' ? '<span class="tag w">justa</span>' : '<span class="tag b">débil</span>'} <span class="small muted">${esc(x.cob.gateway?.nombre || '')} · ${fmt(x.cob.dist_m)} m</span>`},
   {k: 'estado', t: 'Estado', f: x => tagEst(x.estado)}], {h: '460px', onRow: id => C.select('punto', id)})); },
});

C.guia.add([
 {t: 'Ver dónde están los animales ahora', d: 'Mapa con la posición aproximada de cada animal por su clip (el círculo es la precisión), las geocercas de los prados, las neuronas Órbita, los puntos Titán, las porteras y los bebederos.', ruta: '#cercas/ahora', sel: '#cMap', k: ['localizar', 'donde esta', 'donde esta la vaca', 'vaca', 'posicion', 'mapa', 'animales', 'gps']},
 {t: 'Animal fuera del prado', d: 'Si la posición del clip queda fuera del linde de su prado (geocerca virtual), aviso urgente con la distancia aproximada al linde. «Devuelto a su prado» lo cierra.', ruta: '#cercas/ahora', sel: '#cAl', k: ['fuera del prado', 'fuera', 'escapado', 'geocerca', 'se ha salido', 'cerca']},
 {t: 'Qué hay que hacer hoy en la finca', d: 'Lista de avisos en palabras sencillas: animales fuera de su prado, bebederos sin agua, porteras abiertas, equipos sin señal.', ruta: '#cercas/ahora', sel: '#cAl', k: ['avisos', 'alertas', 'tareas']},
 {t: 'Localización de cada animal', d: 'Tabla del rebaño entero: prado, estado (en su prado, fuera, sin señal, otros pastos), precisión de la posición y si la dio una Órbita o un punto Titán.', ruta: '#cercas/localizacion', sel: '#lT', k: ['localizacion', 'precision', 'orbita', 'titan', 'sin señal']},
 {t: 'Geocercas virtuales de los prados', d: 'Cada prado vigila su linde real del Catastro: sin cerca eléctrica, el clip dice si un animal se ha salido.', ruta: '#cercas/localizacion', sel: '#lSim', k: ['geocerca', 'linde', 'virtual', 'cerca virtual']},
 {t: 'Agua de los bebederos', d: 'Nivel, caudal, temperatura y consumo diario comparado con el que corresponde a los animales del prado. Avisa si no entra agua, si hay fuga o riesgo de helada.', ruta: '#cercas/agua', sel: '#aC', k: ['agua', 'bebedero', 'abrevadero', 'boya', 'fuga', 'helada', 'sonda']},
 {t: 'Rotación de prados', d: 'Cuántos días lleva el lote de casa en el prado, la carga de los 5 prados frente a la del rebaño completo, cuánto descansa cada uno y a cuál toca mover según la regla de descanso por estación.', ruta: '#cercas/prados', sel: '#pS', k: ['rotación', 'descanso', 'prado', 'pastoreo', 'mover']},
 {t: 'Mover el lote de prado', d: 'Al mover el lote desde CUEVA se registran las lecturas en el punto Titán (si lo hay) y las posiciones del clip confirman la estancia para certificarla.', ruta: '#cercas/prados', sel: '[data-mv]', k: ['mover', 'lote', 'paso', 'lectura']},
 {t: 'Ocupación de los últimos 120 días', d: 'Diagrama con el tiempo que pasó el ganado en cada prado, en la nave y en los otros pastos, reconstruido con las posiciones del clip y las lecturas en los puntos Titán.', ruta: '#cercas/prados', sel: '#pG', k: ['ocupación', 'estancias', 'historial', 'prados']},
 {t: 'Notas del estado del pasto', d: 'Apunta cómo está cada prado (rebrote, junco, encharcado) para decidir la rotación.', ruta: '#cercas/prados', sel: '#pNt', k: ['notas', 'pasto', 'hierba']},
 {t: 'Equipos de campo y cobertura', d: 'Neuronas Órbita, puntos Titán, sondas de bebedero, porteras y estación meteorológica con su energía, última señal y cobertura de radio.', ruta: '#cercas/puntos', sel: '#pp', k: ['puntos', 'lectores', 'antena', 'batería', 'cobertura', 'orbita', 'titan', 'portera']},
 {t: 'Referencias de posición para dron y robots', d: 'Los pasos topografiados sirven también de referencia para aterrizar y corregir la posición del dron y los robots.', ruta: '#referencias', sel: '#rmap', k: ['referencias', 'dron', 'robot', 'precisión']},
]);
})();
