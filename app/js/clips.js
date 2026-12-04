'use strict';
(() => {
if (!window.C) return;
const D = () => C.db?.data, DIA = 864e5;
const CFG = C.CLIP = {vida_d: 2190, baja: 15, critica: 8, cambio_bat: 20};
const addD = (f, n) => new Date(Date.parse(String(f).slice(0, 10) + 'T12:00:00Z') + n * DIA).toISOString().slice(0, 10);
const dias = (a, b) => Math.round((Date.parse(String(b).slice(0, 10) + 'T12:00:00Z') - Date.parse(String(a).slice(0, 10) + 'T12:00:00Z')) / DIA);
const hs = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 2246822507); h ^= h >>> 16; return h >>> 0; };
const rn = s => hs(s) / 4294967296;
const an = id => C.db.get('animales', id);
const nom = a => a ? (a.nombre || a.crotal || 'Animal sin nombre') : '—';
const usuario = por => por || D()?.sesion?.usuario || 'usuario';
const DIAS_SEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const cuando = f => { const n = dias(C.today(), f); if (n === 0) return 'hoy'; if (n === 1) return 'mañana'; if (n === -1) return 'ayer'; if (n > 1 && n < 7) return 'el ' + DIAS_SEM[new Date(f + 'T12:00:00').getDay()]; if (n < 0) return `hace ${-n} días`; return 'el ' + f.slice(8, 10) + '/' + f.slice(5, 7); };


let IDX = {k: null, m: null};
const idx = () => { const L = D()?.clips || []; const k = L.length + ':' + (D()?.clips_rev || 0); if (IDX.k === k && IDX.m) return IDX.m; const m = new Map(); L.forEach(c => { if (c.estado === 'en_animal' && c.animal) m.set(c.animal, c); }); IDX = {k, m}; return m; };
const tocar = () => { const d = D(); d.clips_rev = (d.clips_rev || 0) + 1; IDX.k = null; C.db.touch(); };
const hist = (c, tipo, animal, nota) => { (c.hist ||= []).push({f: C.today(), tipo, animal: animal || null, nota: nota || ''}); };


C.seedClips = d => {
 if (!d || !d.animales) return; if ((d.clips_v || 0) >= 1 && Array.isArray(d.clips)) return;
 const T = C.today(), out = []; let n = 1; const num = () => String(n++).padStart(4, '0');
 const A = d.animales.filter(a => a.estado !== 'baja' && a.crotal);
 const bajo = {}; const fij = (nombre, pct) => { const a = A.find(x => x.nombre === nombre); if (a) bajo[a.id] = pct; };
 fij('Estrella', 6);
 A.filter(a => a.lote === 'otros' && a.categoria === 'Vaca' && !bajo[a.id]).slice(4, 6).forEach((a, i) => { bajo[a.id] = [13, 11][i]; });
 A.forEach(a => { const s = a.id, cat = a.categoria || '', nac = String(a.fnac || T).slice(0, 10);
  let inst; if (/^Ternero/.test(cat) || /^Novilla/.test(cat)) inst = addD(nac, 3 + Math.floor(rn(s + 'i') * 14));
  else inst = addD(T, -(40 + Math.floor(rn(s + 'i') * 1500)));
  if (inst < addD(nac, 3)) inst = addD(nac, 3); if (inst > T) inst = T;
  const reuso = /^Ternero/.test(cat) ? rn(s + 'r') < .7 : rn(s + 'r') < .45;
  let bd = reuso ? addD(inst, -Math.floor(90 + rn(s + 'b') * 1300)) : inst; if (dias(bd, T) > 1750) bd = addD(T, -(1450 + Math.floor(rn(s + 'c') * 300))); if (bd > inst) bd = inst;
  if (bajo[a.id] != null) bd = addD(T, -Math.round(CFG.vida_d * (1 - bajo[a.id] / 100)));
  const ciclos = Math.max(1, Math.floor(dias(bd, inst) / 270) + 1);
  out.push({id: 'clp_' + num(), num: String(n - 1).padStart(4, '0'), estado: 'en_animal', animal: a.id, instalado: inst, bat_desde: bd, ciclos, hist: [{f: inst, tipo: 'instalado', animal: a.id, nota: ciclos > 1 ? 'Clip reacondicionado' : 'Clip nuevo'}], demo: true}); });

 const salidos = ['ani_h1', 'ani_h4', 'ani_h3', 'ani_h2'].map(id => d.animales.find(a => a.id === id)).filter(Boolean);
 salidos.forEach((a, i) => { const f = String(a.baja?.fecha || addD(T, -10 - i * 6)).slice(0, 10), bd = addD(f, -Math.floor(200 + rn(a.id + 'b') * 900));
  out.push({id: 'clp_' + num(), num: String(n - 1).padStart(4, '0'), estado: 'retirado', animal: null, instalado: null, bat_desde: bd, ciclos: 1 + Math.floor(dias(bd, f) / 270), retirado: {f, animal: a.id, motivo: a.baja?.tipo || 'Salida'},
   hist: [{f: addD(f, -Math.min(200, dias(bd, f))), tipo: 'instalado', animal: a.id}, {f, tipo: 'retirado', animal: a.id, nota: a.baja?.tipo || 'Salida'}], demo: true}); });
 for (let k = 0; k < 10; k++) { const bd = addD(T, -Math.floor(rn('disp' + k) * (k < 6 ? 1100 : 40))); out.push({id: 'clp_' + num(), num: String(n - 1).padStart(4, '0'), estado: 'disponible', animal: null, instalado: null, bat_desde: bd, ciclos: k < 6 ? 1 + Math.floor(dias(bd, T) / 270) : 0,
  hist: [{f: k < 6 ? addD(T, -Math.floor(5 + rn('dr' + k) * 60)) : bd, tipo: k < 6 ? 'reacondicionado' : 'alta', nota: k < 6 ? 'Limpieza, revisión y cierre nuevo' : 'Clip nuevo en el almacén'}], demo: true}); }
 out.push({id: 'clp_' + num(), num: String(n - 1).padStart(4, '0'), estado: 'perdido', animal: null, instalado: null, bat_desde: addD(T, -700), ciclos: 3, perdido: {f: addD(T, -38), nota: 'Se soltó en los otros pastos; no se encontró junto a la última posición'}, hist: [{f: addD(T, -38), tipo: 'perdido', nota: 'Se soltó en los otros pastos'}], demo: true});
 out.push({id: 'clp_' + num(), num: String(n - 1).padStart(4, '0'), estado: 'perdido', animal: null, instalado: null, bat_desde: addD(T, -1500), ciclos: 6, perdido: {f: addD(T, -95), nota: 'Roto al pasar por la manga; se da de baja'}, hist: [{f: addD(T, -95), tipo: 'perdido', nota: 'Roto en la manga'}], demo: true});
 d.clips = out;

 const G = d.guias ||= []; const prox = (() => { for (let k = 1; k <= 7; k++) { const f = addD(T, k); if (new Date(f + 'T12:00:00').getDay() === 4) return f; } return addD(T, 6); })();
 if (!G.some(g => g.id === 'gui_prev_destete')) { const ter = d.animales.filter(a => a.estado !== 'baja' && a.crotal && /^Ternero/.test(a.categoria || '') && a.lote === 'otros').sort((x, y) => String(x.fnac).localeCompare(String(y.fnac))).slice(0, 3);
  if (ter.length) G.push({id: 'gui_prev_destete', sentido: 'salida', estado: 'Borrador', rega_origen: d.explotacion?.rega || '', titular_origen: d.explotacion?.titular || '', fecha_salida: prox, destino_tipo: 'Cebadero', motivo: 'Cebo', rega_destino: 'ES390750004321', titular_destino: 'Cebadero comprador de terneros (DEMO)', animales: ter.map(a => a.id), crotales: ter.map(a => a.crotal), transportista: {nombre: 'Transportes de ganado (DEMO)', autorizacion: '', matricula: ''}, demo: true, prevista: true}); }
 if (!G.some(g => g.id === 'gui_prev_desvieje')) { const dv = d.animales.filter(a => a.estado !== 'baja' && a.estado_rep === 'Desvieje').slice(0, 2);
  if (dv.length) G.push({id: 'gui_prev_desvieje', sentido: 'salida', estado: 'Borrador', rega_origen: d.explotacion?.rega || '', titular_origen: d.explotacion?.titular || '', fecha_salida: addD(T, 12), destino_tipo: 'Matadero', motivo: 'Sacrificio', rega_destino: 'ES390590001111', titular_destino: 'Matadero comarcal (DEMO)', animales: dv.map(a => a.id), crotales: dv.map(a => a.crotal), transportista: {nombre: '', autorizacion: '', matricula: ''}, demo: true, prevista: true}); }
 d.clips_v = 1; d.clips_rev = (d.clips_rev || 0) + 1;
};


const K = C.clips = {
 CFG,
 lista: () => D()?.clips || [],
 get: id => (D()?.clips || []).find(c => c.id === id) || null,
 de: aid => idx().get(aid) || null,

 bateria(c, ms = Date.now()) { if (!c) return null; const d = (ms - Date.parse(c.bat_desde + 'T12:00:00Z')) / DIA; const w = (hs(c.id) % 5) * 0.3; return Math.max(0, Math.min(100, 100 * (1 - d / CFG.vida_d) - w)); },
 vidaRestante(c) { const p = this.bateria(c); return p == null ? null : Math.round(p / 100 * CFG.vida_d); },
 texto(aid) { const c = this.de(aid); if (!c) { const a = an(aid); return a && !a.crotal ? 'pendiente: se pone al crotalar' : 'sin clip'; } return `Clip ${c.num} · batería ${Math.round(this.bateria(c))} % · desde ${C.d(c.instalado)}`; },

 aRetirar() { const d = D(); if (!d) return []; const out = [], T = C.today(), vistos = new Set();
  (d.guias || []).filter(g => g.sentido !== 'entrada' && !['Anulada', 'Recibida'].includes(g.estado) && g.fecha_salida && dias(T, g.fecha_salida) >= -3).forEach(g => {
   const clase = g.destino_tipo === 'Matadero' || g.motivo === 'Sacrificio' ? 'Desvieje · matadero' : g.destino_tipo === 'Cebadero' || g.motivo === 'Cebo' ? 'Destete · cebadero' : g.motivo === 'Vida' ? 'Venta para vida' : g.motivo === 'Traslado propio' ? 'Traslado' : (g.destino_tipo || 'Salida');
   (g.animales || []).forEach(id => { const c = this.de(id), a = an(id); if (!c || !a || vistos.has(id)) return; vistos.add(id); out.push({animal: id, nombre: nom(a), crotal: a.crotal || '', clip: c.id, num: c.num, motivo: clase, fecha: g.fecha_salida, guia: g.id, guia_estado: g.estado, categoria: a.categoria || ''}); }); });
  (d.animales || []).filter(a => a.estado === 'baja' && !vistos.has(a.id)).forEach(a => { const c = this.de(a.id); if (!c) return; out.push({animal: a.id, nombre: nom(a), crotal: a.crotal || '', clip: c.id, num: c.num, motivo: 'Baja · ' + (a.baja?.tipo || 'registrada'), fecha: String(a.baja?.fecha || T).slice(0, 10), guia: a.baja?.guia || null, baja: true, categoria: a.categoria || ''}); });
  return out.sort((x, y) => x.fecha.localeCompare(y.fecha)); },
 resumen() { const L = this.lista(), por = {en_animal: 0, retirado: 0, disponible: 0, perdido: 0}; L.forEach(c => { por[c.estado] = (por[c.estado] || 0) + 1; });
  const bateriaBaja = L.filter(c => c.estado !== 'perdido' && this.bateria(c) < CFG.baja).map(c => ({clip: c.id, num: c.num, animal: c.animal, nombre: c.animal ? nom(an(c.animal)) : '', pct: Math.round(this.bateria(c)), estado: c.estado})).sort((x, y) => x.pct - y.pct);
  const vivos = (D()?.animales || []).filter(a => a.estado !== 'baja');
  const sinClip = vivos.filter(a => a.crotal && !this.de(a.id)).map(a => a.id), pendientesCrotal = vivos.filter(a => !a.crotal).map(a => a.id);
  const enUso = L.filter(c => c.estado === 'en_animal'), media = enUso.length ? enUso.reduce((s, c) => s + this.bateria(c), 0) / enUso.length : null;
  return {total: L.length, porEstado: por, bateriaMedia: media, bateriaBaja, aRetirar: this.aRetirar(), sinClip, pendientesCrotal}; },

 avisos() { const out = [], R = this.resumen(); const A = o => out.push({tipo: 'clip', ...o});
  const grp = {}; R.aRetirar.filter(x => !x.baja).forEach(x => { const k = x.fecha + '|' + x.motivo; (grp[k] ||= {fecha: x.fecha, motivo: x.motivo, L: []}).L.push(x); });
  Object.values(grp).forEach(g => { const n = g.L.length, d0 = dias(C.today(), g.fecha), ter = g.L.every(x => /^Ternero/.test(x.categoria)), vac = g.L.every(x => x.categoria === 'Vaca');
   const quien = n === 1 ? g.L[0].nombre : `${n} ${ter ? 'terneros' : vac ? 'vacas' : 'animales'}`;
   A({key: 'clipsal_' + g.fecha + '_' + g.motivo.replace(/\W+/g, ''), nivel: d0 <= 1 ? 'w' : 'i', texto: `${quien} ${n === 1 ? 'sale' : 'salen'} ${cuando(g.fecha)} (${g.motivo.toLowerCase()}): retira ${n === 1 ? 'su clip' : 'sus clips'} en la manga antes de subirlos al camión.`, ruta: '#equipos/clips', animales: g.L.map(x => x.animal), fecha: g.fecha}); });
  R.aRetirar.filter(x => x.baja).forEach(x => A({key: 'clipbaja_' + x.animal, nivel: 'w', texto: `${x.nombre} (${x.motivo.toLowerCase()}): recupera su clip ${x.num} y márcalo como retirado.`, ruta: '#equipos/clips', animales: [x.animal], fecha: x.fecha}));
  R.bateriaBaja.filter(b => b.pct < CFG.critica && b.estado === 'en_animal').forEach(b => A({key: 'clipbat_' + b.clip, nivel: 'w', texto: `Clip de ${b.nombre} al ${b.pct} % de batería: cámbialo en el próximo manejo (le quedan semanas).`, ruta: '#equipos/clips', animales: [b.animal]}));
  const bb = R.bateriaBaja.filter(b => b.pct >= CFG.critica); if (bb.length) A({key: 'clipbat_lote', nivel: 'i', texto: `${bb.length} ${bb.length === 1 ? 'clip' : 'clips'} con poca batería (menos del ${CFG.baja} %): planifica el cambio en el próximo saneamiento.`, ruta: '#equipos/clips'});
  if (R.sinClip.length) A({key: 'clipsin', nivel: 'i', texto: `${R.sinClip.length === 1 ? nom(an(R.sinClip[0])) + ' no lleva' : R.sinClip.length + ' animales no llevan'} clip: colócalo${R.porEstado.disponible ? ` (hay ${R.porEstado.disponible} disponibles)` : ''}.`, ruta: '#equipos/clips', animales: R.sinClip});
  R.pendientesCrotal.forEach(id => A({key: 'clipcrotal_' + id, nivel: 'i', texto: `${nom(an(id))}: al ponerle el crotal, colócale también un clip${R.porEstado.disponible ? ` (hay ${R.porEstado.disponible} disponibles)` : ''}.`, ruta: '#equipos/clips', animales: [id]}));
  if (R.porEstado.retirado) A({key: 'clipreac', nivel: 'i', texto: `${R.porEstado.retirado} ${R.porEstado.retirado === 1 ? 'clip retirado pendiente' : 'clips retirados pendientes'} de reacondicionar.`, ruta: '#equipos/clips'});
  return out; },

 instalar(aid, clipId, por) { const a = an(aid); if (!a) return {ok: false, texto: 'Animal no encontrado'}; if (a.estado === 'baja') return {ok: false, texto: 'El animal está dado de baja'};
  if (this.de(aid)) return {ok: false, texto: `${nom(a)} ya lleva el clip ${this.de(aid).num}`};
  const disp = this.lista().filter(c => c.estado === 'disponible'); const c = clipId ? this.get(clipId) : disp.sort((x, y) => this.bateria(y) - this.bateria(x))[0];
  if (!c) return {ok: false, texto: 'No hay clips disponibles: reacondiciona los retirados'}; if (c.estado !== 'disponible') return {ok: false, texto: `El clip ${c.num} no está disponible`};
  Object.assign(c, {estado: 'en_animal', animal: aid, instalado: C.today(), retirado: null}); hist(c, 'instalado', aid, 'Colocado por ' + usuario(por));
  C.audit('clip colocado', 'clips', c.id, nom(a)); tocar(); C.bus.emit('clips', {tipo: 'instalado', clip: c.id, animal: aid}); return {ok: true, texto: `Clip ${c.num} colocado a ${nom(a)} (batería ${Math.round(this.bateria(c))} %)`, clip: c.id}; },
 retirar(aid, motivo, por) { const a = an(aid); const c = this.de(aid); if (!c) return {ok: false, texto: a ? `${nom(a)} no lleva clip` : 'Animal no encontrado'};
  Object.assign(c, {estado: 'retirado', animal: null, retirado: {f: C.today(), animal: aid, motivo: motivo || 'Retirado'}}); hist(c, 'retirado', aid, (motivo || 'Retirado') + ' · ' + usuario(por));
  C.audit('clip retirado', 'clips', c.id, `${nom(a)} · ${motivo || ''}`); tocar(); C.bus.emit('clips', {tipo: 'retirado', clip: c.id, animal: aid});
  return {ok: true, texto: `Clip ${c.num} retirado de ${nom(a)}: queda pendiente de reacondicionar`, clip: c.id}; },
 reacondicionar(clipId, por) { const c = this.get(clipId); if (!c) return {ok: false, texto: 'Clip no encontrado'}; if (!['retirado'].includes(c.estado)) return {ok: false, texto: `El clip ${c.num} no está pendiente de reacondicionar`};
  const b = this.bateria(c), cambio = b < CFG.cambio_bat; if (cambio) c.bat_desde = C.today(); c.estado = 'disponible'; c.ciclos = (c.ciclos || 1) + 1;
  hist(c, 'reacondicionado', null, (cambio ? 'Limpieza, revisión, cierre nuevo y cambio de batería' : 'Limpieza, revisión y cierre nuevo') + ' · ' + usuario(por)); C.audit('clip reacondicionado', 'clips', c.id); tocar();
  return {ok: true, texto: `Clip ${c.num} reacondicionado${cambio ? ' con batería nueva' : ''}: disponible para otro animal`}; },
 perdido(clipId, nota, por) { const c = this.get(clipId); if (!c) return {ok: false, texto: 'Clip no encontrado'}; const aid = c.animal;
  Object.assign(c, {estado: 'perdido', animal: null, perdido: {f: C.today(), animal: aid || null, nota: nota || ''}}); hist(c, 'perdido', aid, (nota || 'Perdido') + ' · ' + usuario(por)); C.audit('clip perdido', 'clips', c.id, nota || ''); tocar();
  return {ok: true, texto: `Clip ${c.num} marcado como perdido${aid ? `: ${nom(an(aid))} queda sin clip (ponle otro)` : ''}`}; },
 encontrado(clipId, por) { const c = this.get(clipId); if (!c || c.estado !== 'perdido') return {ok: false, texto: 'El clip no está perdido'}; c.estado = 'retirado'; c.retirado = {f: C.today(), animal: c.perdido?.animal || null, motivo: 'Encontrado'}; hist(c, 'encontrado', c.perdido?.animal, usuario(por)); tocar();
  return {ok: true, texto: `Clip ${c.num} encontrado: pendiente de reacondicionar`}; },
 alta(n = 1, por) { const L = this.lista(); let mx = L.reduce((m, c) => Math.max(m, +c.num || 0), 0); const nuevos = [];
  for (let k = 0; k < n; k++) { mx++; const c = {id: 'clp_' + String(mx).padStart(4, '0') + '_' + Date.now().toString(36).slice(-3), num: String(mx).padStart(4, '0'), estado: 'disponible', animal: null, instalado: null, bat_desde: C.today(), ciclos: 0, hist: [{f: C.today(), tipo: 'alta', nota: 'Clip nuevo · ' + usuario(por)}]}; L.push(c); nuevos.push(c); }
  D().clips = L; tocar(); return {ok: true, texto: `${n} ${n === 1 ? 'clip nuevo' : 'clips nuevos'} en el almacén`}; },
 historiaDe(aid) { const out = []; this.lista().forEach(c => (c.hist || []).forEach(h => { if (h.animal === aid) out.push({f: h.f, texto: `Clip ${c.num} ${{instalado: 'colocado', retirado: 'retirado', perdido: 'perdido', encontrado: 'encontrado'}[h.tipo] || h.tipo}${h.nota ? ' · ' + h.nota : ''}`}); })); return out.sort((x, y) => y.f.localeCompare(x.f)); },
 cuando,
};
})();
