'use strict';
(() => {
if (!window.C) return;
const D = () => C.db?.data;
const DIA = 864e5, H = 3.6e6;
const iso = ms => ms == null || !Number.isFinite(+ms) ? null : new Date(+ms).toISOString();
const r1 = x => Number.isFinite(x) ? Math.round(x * 10) / 10 : null;
const r2 = x => Number.isFinite(x) ? Math.round(x * 100) / 100 : null;
const vivos = () => (D()?.animales || []).filter(a => a.estado !== 'baja');
const zonaNombre = zid => { if (!zid) return ''; if (C.cercas?.zc) return C.cercas.zc(zid); return C.db.get('zonas', zid)?.nombre || zid; };
const listoData = () => { if (!D()) throw new Error('CUEVA: datos sin cargar; llame antes a C.arrancarDatos()'); };

const salud = () => { if (!C.salud?.calcular) return null; let E = C.salud.calcular(); if (E && (E.parcial || E.calculando) && !(E.estados || []).length) E = C.salud.calcular('sync'); return E; };
const refrescar = () => { try { C.cercas?.tick?.(); } catch (e) {   } };


const clima = () => { let c = null; try { c = C.clima?.now?.() || null; } catch (e) { c = null; } const m = (C.sim?.timer || !c) ? (C.sim?.meteo || {}) : {};
 const temp = Number.isFinite(m.temp) ? m.temp : c?.temp, hr = Number.isFinite(m.hr) ? m.hr : c?.hr, viento = Number.isFinite(m.viento) ? m.viento : (c?.viento ?? 0), lluvia = Number.isFinite(m.lluvia) ? m.lluvia : (c?.lluvia ?? 0);
 let ith = null; try { const ix = C.clima?.indices ? C.clima.indices(c || {temp, hr, viento, lluvia}) : null; ith = ix ? (ix.ith ?? ix.thi ?? null) : null; } catch (e) { ith = null; }
 if (ith == null && Number.isFinite(temp) && Number.isFinite(hr)) ith = (1.8 * temp + 32) - (0.55 - 0.0055 * hr) * (1.8 * temp - 26);
 ith = ith == null ? null : Math.round(ith);
 const conf = ith == null ? '' : ith >= 72 ? 'estrés por calor' : ith >= 68 ? 'calor leve' : 'confort';
 const texto = [Number.isFinite(temp) ? `${C.fmt(temp, 1)} °C` : null, `viento ${C.fmt(viento, 1)} m/s`, lluvia > 0 ? `lluvia ${C.fmt(lluvia, 1)} mm/h` : 'sin lluvia', ith != null ? `${conf} (ITH ${ith})` : null].filter(Boolean).join(' · ');
 return {temp: r1(temp), viento: r1(viento), lluvia: r1(lluvia), ith, texto}; };


const ORD = {b: 0, w: 1, i: 2};
const estadoDe = f => { if (!f) return 'ok'; const al = (f.alertas || []).filter(a => a.tipo !== 'bateria');
 if (al.some(a => a.nivel === 'b' && a.tipo !== 'sinSenal')) return 'urgente';
 if (al.some(a => a.tipo === 'sinSenal')) return 'sin_senal';
 if (al.length) return 'aviso'; return 'ok'; };
const fila = (a, E) => { const f = E?.porId?.[a.id] || null, q = f?.q || {}; const L = C.cercas?.loc ? C.cercas.loc(a, f) : null; const clip = C.clips?.de ? C.clips.de(a.id) : null;
 return {id: a.id, nombre: a.nombre || '', crotal: a.crotal || '', categoria: a.categoria || '', raza: a.raza || '', sexo: a.sexo || '', lote: a.lote || '',
  zona: a.zona || '', zonaNombre: zonaNombre(a.zona), lat: L?.lat ?? null, lon: L?.lon ?? null, precision_m: L?.precision_m ?? null, ts: L?.ts || iso(q.ultimo) || null,
  estado: estadoDe(f), actividad: Number.isFinite(q.act) ? r2(Math.min(3, q.act)) : null, temp: Number.isFinite(q.temp) ? r1(q.temp) : null,
  clip: clip ? {bateria_pct: Math.round(C.clips.bateria(clip)), instalado: clip.instalado || null, estado: clip.estado} : null}; };
const filtrar = (L, filtro) => { if (!filtro) return L; const o = typeof filtro === 'string' ? {q: filtro} : filtro; const q = String(o.q || '').toLowerCase().trim();
 return L.filter(x => (!q || `${x.nombre} ${x.crotal}`.toLowerCase().includes(q)) && (!o.zona || x.zona === o.zona) && (!o.lote || x.lote === o.lote) && (!o.estado || x.estado === o.estado) && (!o.categoria || String(x.categoria).startsWith(o.categoria))); };


const api = C.api = {
 version: 1,
 resumen() { listoData(); refrescar(); const d = D(), E = salud(), A = vivos(); const loc = C.cercas?.localizacion ? C.cercas.localizacion(E) : {localizados: 0, fuera: [], sinSenal: []};
  const al = (E?.alertas || []).filter(x => x.tipo !== 'bateria').map(x => ({id: `sal_${x.tipo}_${x.animal}`, animal: x.animal, nombre: x.nombre, tipo: x.tipo, nivel: x.nivel, texto: x.texto, ts: iso(x.desde), ruta: x.ruta}))
   .sort((x, y) => ORD[x.nivel] - ORD[y.nivel]);
  const K = C.cercasResumen ? C.cercasResumen() : {bebederos: [], puertas: []};
  const neur = (d.puntos || []).filter(p => p.tipo === 'orbita' || p.tipo === 'titan').map(p => ({id: p.id, nombre: p.nombre, tipo: p.tipo, estado: p.estado || 'ok', ultimo: p.ultimo || null}));
  const R = C.clips?.resumen ? C.clips.resumen() : null;
  return {fecha: new Date().toISOString(), rebano: {total: A.length, localizados: loc.localizados, fueraDePrado: loc.fuera.length, sinSenal: loc.sinSenal.length},
   salud: {urgentes: al.filter(x => x.nivel === 'b').length, alertas: al},
   agua: (K.bebederos || []).map(b => ({id: b.id, nombre: b.nombre, nivel: b.nivel, estado: b.estado})),
   puertas: (K.puertas || []).map(p => ({id: p.id, nombre: p.nombre, abierta: !!p.abierta})),
   clima: clima(),
   equipos: {neuronas: neur, clipsBateriaBaja: R ? R.bateriaBaja.length : 0, clipsARetirar: (R ? R.aRetirar : []).map(x => ({animal: x.animal, nombre: x.nombre, motivo: x.motivo, fecha: x.fecha}))}}; },
 animales(filtro) { listoData(); refrescar(); const E = salud(); return filtrar(vivos().map(a => fila(a, E)), filtro); },
 animal(id) { listoData(); const a = C.db.get('animales', id); if (!a) return null; const E = salud(), base = fila(a, E), f = E?.porId?.[id];
  const serie = C.salud?.serieHoraria ? C.salud.serieHoraria(id, 7) : {actividad: [], temp: []};
  const est = (C.cercas?.estanciasDe ? C.cercas.estanciasDe(id) : []).map(s => ({zona: s.zona, zonaNombre: zonaNombre(s.zona), desde: s.desde, hasta: s.hasta || null}));
  const ev = []; const P = (ts, tipo, texto) => { if (ts) ev.push({ts: typeof ts === 'number' ? iso(ts) : String(ts), tipo, texto}); };
  (f?.E || []).forEach(e => P(e.t0, 'salud', (C.saludAlg?.TIPOS?.[e.tipo] || e.tipo) + (e.activo ? ' (en curso)' : '')));
  (D().salud_eventos || []).filter(x => x.animal === id).forEach(x => { P(x.t0, 'episodio', `${x.titulo || x.tipo} · ${x.estado}`); (x.notas || []).forEach(n => P(n.t, 'nota', n.txt)); });
  (a.notas || []).forEach(n => P(n.t, 'nota', n.txt));
  (D().tratamientos || []).filter(t => t.animal === id).forEach(t => P(t.fecha + 'T12:00:00', 'tratamiento', `${t.medicamento}${t.motivo ? ' · ' + t.motivo : ''}`));
  (D().reproduccion || []).filter(r => r.animal === id).forEach(r => P(r.fecha + 'T12:00:00', 'reproduccion', `${r.tipo}${r.detalle ? ' · ' + r.detalle : ''}`));
  (C.clips?.historiaDe ? C.clips.historiaDe(id) : []).forEach(h => P(h.f + 'T09:00:00', 'clip', h.texto));
  if (a.visto) P(a.visto.t, 'visto', `Visto${a.visto.por ? ' · ' + a.visto.por : ''}`);
  ev.sort((x, y) => String(y.ts).localeCompare(String(x.ts)));
  const out = {...base, serie, estancias: est, eventos: ev.slice(0, 80), alertas: (f?.alertas || []).map(x => ({id: `sal_${x.tipo}_${x.animal}`, tipo: x.tipo, nivel: x.nivel, texto: x.texto, ts: iso(x.desde)}))};
  const m = C.madreDe ? C.madreDe(a) : null; if (m) out.madre = {id: m.id, nombre: m.nombre || '', crotal: m.crotal || ''};
  const cr = C.criasDe ? C.criasDe(a) : []; if (cr.length) out.crias = cr.map(t => ({id: t.id, nombre: t.nombre || '', crotal: t.crotal || ''}));
  return out; },
 prados(opts = {}) { listoData(); refrescar(); const d = D(); const occ = C.cercas?.ocupacion ? C.cercas.ocupacion() : {};
  const P = d.zonas.filter(z => z.tipo === 'Prado / pasto' || (opts.todas && (z.id === 'zon_nave' || z.id === 'zon_otros')));
  const pts = d.puntos || [], pu = d.cercas_puertas || {};
  return P.map(z => { const be = (d.bebederos || []).find(b => b.zona === z.id), pt = pts.find(p => p.tipo === 'puerta' && p.zona === z.id); const n = (occ[z.id] || []).length;
   let centro = null; try { centro = z.geom ? C.geo.centroid(z.geom) : null; } catch (e) { centro = null; }
   return {id: z.id, nombre: zonaNombre(z.id), ha: z.sup_m2 ? r2(z.sup_m2 / 1e4) : null, geom: z.geom || null, centro, animales: n, ocupado: n > 0,
    bebedero: be ? {nivel: be.nivel, estado: be.estado} : null, puerta: pt ? {abierta: !!pu[pt.id]?.abierta} : null}; }); },
 accion(tipo, datos = {}) { listoData(); const a = datos.animal ? C.db.get('animales', datos.animal) : null; const no = t => ({ok: false, texto: t});
  try {
   switch (tipo) {
    case 'visto': if (!a) return no('Animal no encontrado'); return C.salud?.visto ? C.salud.visto(a.id, datos.nota, 'app') : no('Salud no disponible');
    case 'resolver': if (!a) return no('Animal no encontrado'); return C.salud?.resolverAuto ? C.salud.resolverAuto(a.id, datos.tipo, datos.nota, 'app') : no('Salud no disponible');
    case 'nota': if (!a) return no('Animal no encontrado'); if (!String(datos.texto || '').trim()) return no('Nota vacía'); return C.salud?.nota ? C.salud.nota(a.id, String(datos.texto).trim(), 'app') : no('Salud no disponible');
    case 'retirar_clip': if (!a) return no('Animal no encontrado'); return C.clips ? C.clips.retirar(a.id, datos.motivo || 'Retirado desde la app') : no('Clips no disponibles');
    case 'poner_clip': if (!a) return no('Animal no encontrado'); return C.clips ? C.clips.instalar(a.id, datos.clip) : no('Clips no disponibles');
    case 'mover_lote': { const z = C.db.get('zonas', datos.zona); if (!z) return no('Zona no encontrada'); if (!C.cercas?.mover) return no('Prados no disponibles');
     const ids = Array.isArray(datos.animales) && datos.animales.length ? datos.animales : (C.cercas.sugerencia?.()?.animales || vivos().filter(x => x.lote === 'casa').map(x => x.id));
     const n = C.cercas.mover(z.id, ids); return {ok: n > 0, texto: n ? `${n} animales movidos a ${zonaNombre(z.id)}` : `Ya estaban en ${zonaNombre(z.id)}`}; }
    case 'puerta': { const p = C.db.get('puntos', datos.puerta); if (!p || p.tipo !== 'puerta' || !C.cercas?.puerta) return no('Puerta no encontrada'); C.cercas.puerta(p.id, !!datos.abierta); return {ok: true, texto: `${p.nombre}: ${datos.abierta ? 'abierta' : 'cerrada'}`}; }
    default: return no('Acción no reconocida: ' + tipo);
   } } catch (e) { console.error('C.api.accion', e); return no('Error: ' + (e.message || e)); } },
 certificado(o = {}) { listoData(); const T = C.traz; if (!T?.certDatos) return null; const hoy = C.today();
  let ids = Array.isArray(o.animales) ? o.animales.filter(id => C.db.get('animales', id)) : null;
  if (!ids || !ids.length) { const L = (T.lotes ? T.lotes() : []).find(l => l.id === (o.lote || 'rebano')); ids = L ? L.ids : []; }
  if (!ids.length) return null;
  const desde = o.desde || C.addDays(hoy, -119), hasta = o.hasta || hoy;
  const A = ids.map(id => C.db.get('animales', id)).filter(Boolean), lote = ids.length > 1;
  const titulo = lote ? `Certificado de estancia y pastoreo · ${ids.length} animales · ${C.d(desde)}–${C.d(hasta)}` : `Certificado de estancia y pastoreo · ${A[0].crotal || A[0].nombre} · ${C.d(desde)}–${C.d(hasta)}`;
  let cd, sello = null; if (o.sellar && T.emitirCert) { const r = T.emitirCert(ids, desde, hasta, titulo); cd = r?.cd; sello = r?.c?.ledger || null; } else cd = T.certDatos(ids, desde, hasta);
  if (!cd) return null;
  const filas = cd.rows.map(r => { const a = C.db.get('animales', r.animal) || {}; return {crotal: a.crotal || '', nombre: a.nombre || '', zona: r.zona, zonaNombre: zonaNombre(r.zona), sigpac: C.db.get('zonas', r.zona)?.sigpac || '', desde: r.d1, hasta: r.d2, dias: r.dias, fuente: (T.FUENTE || {})[r.fuente] || r.fuente}; });
  const qr = T.certQR ? T.certQR(cd, sello) : `CUEVA-CE1|T=${lote ? 'L' : 'A'}|R=${T.rega?.() || ''}|P=${desde}_${hasta}|D=${cd.dias_pasto_animal}|H=${cd.raiz.slice(0, 16)}`;
  let html = ''; try { html = T.certHTML(cd, {sello}); } catch (e) { console.warn('certHTML', e); }
  return {titulo, filas, qr_texto: qr, html, raiz: cd.raiz, sello}; },
 listo() { if (C.salud?.listo) return C.salud.listo().then(() => true); return Promise.resolve(true); },
 suscribir(fn) { if (typeof fn !== 'function' || !C.bus) return () => {}; let t = null; const h = () => { clearTimeout(t); t = setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, 250); };
  ['data', 'salud', 'salud-listo'].forEach(e => C.bus.on(e, h)); let k = 0; const tk = () => { if (++k % 5 === 0) h(); }; C.bus.on('tick', tk);
  return () => { ['data', 'salud', 'salud-listo'].forEach(e => { C.bus.h[e] = (C.bus.h[e] || []).filter(x => x !== h); }); C.bus.h.tick = (C.bus.h.tick || []).filter(x => x !== tk); }; },
};
})();
