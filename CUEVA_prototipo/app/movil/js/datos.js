'use strict';
(() => {
 const BASE = '../';

 const SCRIPTS_PLATAFORMA = ['data/gis_data.js', 'data/terreno_v2.js', 'js/core.js', 'js/schemas.js', 'js/seed.js', 'js/seed_gestion.js', 'js/ledger.js', 'js/sim.js',
  'data/dispositivos.js', 'js/clips.js', 'js/mod_salud.js', 'js/mod_cercas.js', 'vendor/qrcode/qrcode.js', 'js/mod_trazabilidad.js', 'js/arranque_datos.js', 'js/api.js'];
 const CLAVE_DB = 'cueva.ganado.v3', CLAVE_INST = 'cueva.movil.instantanea', FRANJA = 6e5;
 const franja = () => Math.floor(Date.now() / FRANJA);
 const oyentes = new Set();
 let api = null, cache = {}, cacheFranja = franja(), inst = null, resolver;

 const D = M.datos = {
  modo: null, listo: false, error: null,
  esperar: new Promise(r => { resolver = r; }),
  on(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },
  emitir(motivo) { oyentes.forEach(f => { try { f(motivo); } catch (e) { console.error(e); } }); },
  invalidar() { cache = {}; cacheFranja = franja(); },
  refrescar() { D.invalidar(); if (D.listo) guardarInstantanea(); D.emitir('manual'); },

  async iniciar() {
   const forzarEjemplo = /[?&]ejemplo\b/.test(location.search);
   try { inst = JSON.parse(localStorage.getItem(CLAVE_INST) || 'null'); } catch (e) { inst = null; }
   if (inst && (inst.modo === 'ejemplo') !== forzarEjemplo) inst = null;
   if (inst) D.emitir('instantanea');
   try {
    if (forzarEjemplo || !SCRIPTS_PLATAFORMA) throw new Error('modo ejemplo');
    await M.scripts(SCRIPTS_PLATAFORMA.map(s => BASE + s));
    if (typeof C === 'undefined' || !C.api) throw new Error('La plataforma no expone C.api');
    const r = C.arrancarDatos ? C.arrancarDatos({simular: false}) : {ok: true};
    if (r && r.ok === false) throw new Error(r.error || 'No se pudieron preparar los datos');
    api = C.api; D.modo = 'real';
    try { await Promise.race([api.listo?.(), new Promise(ok => setTimeout(ok, 4000))]); } catch (e) {   }
    simulacion();
   } catch (e) {
    if (!forzarEjemplo && SCRIPTS_PLATAFORMA) { console.warn('CUEVA móvil: sin datos de la plataforma, uso datos de ejemplo.', e); D.error = String(e.message || e); }
    await M.scripts([BASE + 'data/gis_data.js', 'js/ejemplo.js']);
    api = M.apiEjemplo(); D.modo = 'ejemplo';
   }
   D.listo = true; D.invalidar(); guardarInstantanea(); resolver(); D.emitir('listo');


   let tExt = null, ultimaLectura = 0;
   const releer = () => { tExt = null; ultimaLectura = Date.now(); const antes = firma();
    try { if (C.db?.load) C.db.load(); } catch (x) {   } D.invalidar(); const despues = firma();
    if (antes !== despues) { guardarInstantanea(); D.emitir('externo'); } };
   addEventListener('storage', e => { if (e.key !== CLAVE_DB || D.modo !== 'real') return; externo = Date.now();
    if (C.sim?.timer) C.sim.stop();
    if (!tExt) tExt = setTimeout(releer, Math.max(1500, 15e3 - (Date.now() - ultimaLectura))); });

   setInterval(() => { if (franja() !== cacheFranja) { D.invalidar(); guardarInstantanea(); D.emitir('franja'); } }, 30e3);
  },


  resumen() { return memo('resumen', () => api.resumen(), () => inst?.resumen || null); },
  animales(f) { const todos = memo('animales', () => api.animales() || [], () => inst?.animales || []); return f ? filtrar(todos, f) : todos; },

  prados() { return memo('prados', () => api.prados({todas: true}) || [], () => inst?.prados || []); },
  animal(id) { if (!D.listo) return null; return memo('animal:' + id, () => api.animal(id), () => null); },
  buscar(q) { return buscar(D.animales(), q); },

  fueraIds() { if (D.modo !== 'real') return null; return memo('fuera', () => { const L = C.cercas?.localizacion?.(C.salud?.calcular?.()); return Array.isArray(L?.fuera) ? L.fuera.map(x => typeof x === 'string' ? x : x?.id || x?.animal).filter(Boolean) : null; }, () => null); },


  async accion(tipo, datos) { await D.esperar; let r;
   try { r = await api.accion(tipo, datos); } catch (e) { console.error(e); r = {ok: false, texto: 'No se pudo guardar: ' + (e.message || e)}; }
   r = r || {ok: false, texto: 'Sin respuesta'};
   if (r.ok) { try { if (D.modo === 'real' && C.db?.save) C.db.save(); } catch (e) {   } D.invalidar(); guardarInstantanea(); D.emitir('accion'); }
   return r; },
  async certificado(o) { await D.esperar; return api.certificado(o); },


  ortoLimites() { const T = window.CUEVA_T2; return T?.ll_bounds && T?.orto_ll ? {url: BASE + T.orto_ll, limites: T.ll_bounds} : null; },
  base: BASE,
 };



 let externo = 0;
 function simulacion() { setInterval(() => { if (D.modo !== 'real' || !C.sim) return; const libre = Date.now() - externo > 20e3;
  if (libre && !C.sim.timer && !document.hidden) C.sim.start(); else if ((!libre || document.hidden) && C.sim.timer) { C.sim.stop(); try { C.db.save(); } catch (e) {   } } }, 5e3); }


 function firma() { try { const r = D.resumen() || {}; return JSON.stringify([r.rebano, (r.salud?.alertas || []).map(x => x.id + x.nivel + (x.visto ? 1 : 0)), (r.agua || []).map(b => b.estado + Math.round((b.nivel || 0) / 10)), (r.puertas || []).map(p => p.abierta), (r.equipos?.neuronas || []).map(n => n.estado), (r.equipos?.clipsARetirar || []).length]); } catch (e) { return String(Math.random()); } }

 function memo(k, vivo, previo) { if (!D.listo) return previo();
  if (franja() !== cacheFranja) D.invalidar();
  if (!(k in cache)) { try { cache[k] = vivo(); } catch (e) { console.error('CUEVA móvil · ' + k, e); cache[k] = previo(); } }
  return cache[k]; }

 function guardarInstantanea() { try { const r = D.resumen(), an = D.animales(), pr = D.prados();
  const lig = an.map(a => ({id: a.id, nombre: a.nombre, crotal: a.crotal, categoria: a.categoria, raza: a.raza, sexo: a.sexo, lote: a.lote, zona: a.zona, zonaNombre: a.zonaNombre,
   lat: a.lat, lon: a.lon, precision_m: a.precision_m, ts: a.ts, estado: a.estado, actividad: a.actividad, temp: a.temp, clip: a.clip}));
  inst = {franja: franja(), t: Date.now(), modo: D.modo, resumen: r, animales: lig, prados: pr};
  localStorage.setItem(CLAVE_INST, JSON.stringify(inst)); } catch (e) {   } }

 const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
 function filtrar(lista, f) { return lista.filter(a => (!f.lote || a.lote === f.lote) && (!f.zona || a.zona === f.zona)
  && (!f.estado || (Array.isArray(f.estado) ? f.estado.includes(a.estado) : a.estado === f.estado))
  && (!f.categoria || M.cat(a).startsWith(f.categoria)) && (!f.q || coincide(a, f.q))); }
 function coincide(a, q) { const n = norm(q).trim(); if (!n) return true; const dig = n.replace(/\D/g, '');
  if (dig && dig.length === n.replace(/\s/g, '').length) return String(a.crotal || '').replace(/\D/g, '').includes(dig);
  return norm(a.nombre).includes(n) || norm(a.crotal).replace(/\s/g, '').includes(n.replace(/\s/g, '')); }
 function buscar(lista, q) { const n = norm(q).trim(); if (!n) return []; const dig = n.replace(/\D/g, '');
  return lista.filter(a => coincide(a, q)).map(a => { const cr = String(a.crotal || '').replace(/\D/g, ''); let p = 0;
   if (dig && cr.endsWith(dig)) p += 6; if (norm(a.nombre) === n) p += 8; else if (norm(a.nombre).startsWith(n)) p += 5; p += 3 - M.est(a.estado).orden; return [p, a]; })
   .sort((x, y) => y[0] - x[0] || String(x[1].nombre).localeCompare(y[1].nombre, 'es')).map(x => x[1]); }
})();
