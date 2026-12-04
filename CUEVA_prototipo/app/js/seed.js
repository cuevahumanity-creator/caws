'use strict';

C.LOTES = {casa: {id: 'casa', nombre: 'Lote de casa · vacas con cría (rotación en los 5 prados)', corto: 'Lote de casa'}, otros: {id: 'otros', nombre: 'Otros pastos · gestantes, novillas y toros', corto: 'Otros pastos'}};
C.GRUPOS_MANEJO = {cria: 'Vacas con cría al pie', gestantes: 'Vacas sin cría (gestantes o vacías)', novillas: 'Novillas de reposición', toros: 'Toros', terneros: 'Terneros lactantes (al pie)'};
C._criasIdx = () => { const A = C.db?.data?.animales || [], k = A.length + ':' + Math.floor(Date.now() / 2000); if (C._criasK === k && C._criasM) return C._criasM;
 const m = new Map(); A.forEach(t => { if (t.madre && t.estado !== 'baja' && String(t.categoria || '').startsWith('Ternero')) { if (!m.has(t.madre)) m.set(t.madre, []); m.get(t.madre).push(t); } }); C._criasK = k; C._criasM = m; return m; };
C.criasDe = a => !a || !a.crotal ? [] : (C._criasIdx().get(a.crotal) || []);
C.conCria = a => C.criasDe(a).length > 0;
C.madreDe = t => t?.madre ? (C.db?.data?.animales || []).find(a => a.crotal === t.madre) || null : null;
C.grupoManejo = a => { const c = String(a?.categoria || ''); if (c.startsWith('Ternero')) return 'terneros'; if (c.startsWith('Toro')) return 'toros'; if (c.startsWith('Novilla') || c.startsWith('Añojo')) return 'novillas'; return C.conCria(a) ? 'cria' : 'gestantes'; };
C.seed = () => {
 const G = window.CUEVA_GIS, R0 = G.resumen, base = R0.base_propuesta.ll;
 const d = {version: 6, demo: true, creado: C.now(), sesion: {usuario: 'admin'}, auditoria: [], eventos: [], alertas: [], lecturas: [], telemetria: {},
  explotacion: {nombre: 'Explotación vacuno · Villafufre', rega: '', titular: '(cliente)', municipio: 'Villafufre', provincia: 'Cantabria', cp: '39638',
   especie: 'Bovino', clasif: 'Reproducción para producción de carne', sistema: 'Semiextensivo', grupo: 'II (20-180 UGM)', capacidad_ugm: 130,
   calif_tb: 'T3 (oficialmente indemne)', calif_br: 'B4 (oficialmente indemne)', calif_lbe: 'L4 (indemne leucosis)', riesgo: 'Bajo', prox_visita: C.addDays(C.today(), 96),
   veterinario: '', oca: 'OCA Pas-Pisueña (a confirmar)', lat: base[1], lon: base[0], cota: R0.base_propuesta.cota_m, superficie_ha: R0.superficie_total_ha}};


 const ZC = ['#f2b632','#3ecf8e','#4aa3ff','#ff7a45','#b18cff'];
 d.zonas = G.parcelas.features.map((f, i) => { const p = f.properties, t = p.terreno || {};
  return {id: 'zon_' + p.refcat.slice(-5), nombre: `${p.paraje || 'Prado'} (${p.poligono}/${p.parcela})`, tipo: 'Prado / pasto', refcat: p.refcat20,
   sigpac: `39:100:0:0:${p.poligono}:${p.parcela}`, uso_sigpac: 'PS Pastizal', sup_m2: p.area_oficial_m2, cap_ugm: +(p.area_ha * 2).toFixed(1), dias_descanso: 28,
   cota: t.cota_media_m, pendiente: t.pendiente_media_pct, geocerca: true, color: ZC[i], geom: f.geometry, biomasa: Math.round(C.rnd(45, 90)), real: true}; });
 const off = (m, ang) => { const [x, y] = C.geo.ll2utm(base[0], base[1]); return C.geo.utm2ll(x + m * Math.cos(ang), y + m * Math.sin(ang)); };
 const sq = (c, w, h) => { const [x, y] = C.geo.ll2utm(c[0], c[1]); return {type: 'Polygon', coordinates: [[[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h], [x - w, y - h]].map(([a, b]) => C.geo.utm2ll(a, b))]}; };
 const nave = G.construcciones.features.filter(c => c.properties.refcat === '39100A00700133').sort((a, b) => b.properties.area_m2 - a.properties.area_m2)[0];
 d.zonas.push(
  {id: 'zon_nave', nombre: 'Nave / establo (7/133)', tipo: 'Establo / nave', refcat: '39100A007001330000LE', sup_m2: 199, cap_ugm: 0, cota: R0.base_propuesta.cota_m, geom: nave ? nave.geometry : sq(base, 6, 4), color: '#ff5d5d', geocerca: false, real: true},
  {id: 'zon_base', nombre: 'Base del dron (box)', tipo: 'Base dron / dock', refcat: '39100A007001330000LE', sup_m2: 24, geom: sq(off(14, 0.6), 3, 2), color: '#f2b632', geocerca: false},
  {id: 'zon_manga', nombre: 'Manga y embarcadero', tipo: 'Manga / embarcadero', refcat: '39100A007001330000LE', sup_m2: 60, geom: sq(off(22, 2.4), 5, 3), color: '#8ea3ad', geocerca: false},
 );
 const prados = d.zonas.filter(z => z.tipo === 'Prado / pasto');


 const near = z => { const polys = z.geom.type === 'Polygon' ? [z.geom.coordinates] : z.geom.coordinates; let best = null, bd = 1e9;
  polys.forEach(p => p[0].forEach(v => { const dd = C.geo.dist(v, base); if (dd < bd) { bd = dd; best = v; } })); return best; };
 const ago = m => new Date(Date.now() - m * 6e4).toISOString();


 d.neuronas = [{id: 'nrn_gw', nombre: 'Neurona Órbita · nave', funcion: 'Neurona Órbita (pasarela LoRaWAN)', zona: 'zon_nave', lat: base[1], lon: base[0], alim: 'Red 230 V', enlace: 'LTE (red móvil) + LoRaWAN 868', fw: 'al día', mqtt: 'cueva/villafufre/orbita/nave', bat: 100, latido: ago(1), modulo: 'kit'},
  {id: 'nrn_meteo', nombre: 'Estación meteorológica de la base', funcion: 'Estación meteo', zona: 'zon_base', lat: base[1] + 0.00008, lon: base[0], alim: 'Solar + batería estacionaria', enlace: 'LoRaWAN 868', fw: 'al día', mqtt: 'cueva/villafufre/nrn/meteo', bat: 92, latido: ago(2), modulo: 'ampliacion'},
  {id: 'nrn_nave', nombre: 'Sensor ambiental de la nave', funcion: 'Sensor ambiental nave (NH₃, T, HR)', zona: 'zon_nave', lat: base[1] - 0.00005, lon: base[0] + 0.00005, alim: 'Red 230 V', enlace: 'Wi-Fi', fw: 'al día', mqtt: 'cueva/villafufre/nrn/nave', bat: 100, latido: ago(1)},
  {id: 'nrn_manga', nombre: 'Báscula de la manga', funcion: 'Báscula de paso', zona: 'zon_manga', lat: off(22, 2.4)[1], lon: off(22, 2.4)[0], alim: 'Red 230 V', enlace: 'Ethernet', fw: 'al día', mqtt: 'cueva/villafufre/nrn/manga', bat: 100, latido: ago(3)},
  {id: 'nrn_dron', nombre: 'Nodo a bordo · Pastor aéreo', funcion: 'Nodo dron (a bordo)', zona: 'zon_base', alim: 'A bordo (dron/robot)', enlace: '4G/5G', fw: 'al día', mqtt: 'cueva/villafufre/uas/dron', bat: 100, latido: ago(1)},
  {id: 'nrn_robot', nombre: 'Nodo a bordo · Corzo', funcion: 'Nodo robot (a bordo)', zona: 'zon_base', alim: 'A bordo (dron/robot)', enlace: '4G/5G', fw: 'al día', mqtt: 'cueva/villafufre/ugv/corzo', bat: 100, latido: ago(1)}];
 d.lectores = [{id: 'r1_manga', nombre: 'Neurona Titán · entrada de la nave', banda: 'Clip CUEVA + crotal LF', potencia: 2, antenas: 4, neurona: 'nrn_tit1', montaje: 'Manga', lecturas: 0},
  {id: 'r1_dron', nombre: 'Lector a bordo · Pastor aéreo', banda: 'UHF 865-868 MHz (ISO 18000-63)', potencia: 2, antenas: 1, neurona: 'nrn_dron', montaje: 'Dron (antena orientable)', lecturas: 0},
  {id: 'r1_robot', nombre: 'Lector a bordo · Corzo', banda: 'Dual LF + UHF', potencia: 2, antenas: 2, neurona: 'nrn_robot', montaje: 'Robot terrestre', lecturas: 0}];
 d.pasos = [];

 const TITAN_PASO = 'zon_00133';
 prados.forEach((z, i) => { const p = near(z), n = i + 1, tit = z.id === TITAN_PASO;
  d.neuronas.push({id: 'nrn_p' + n, nombre: `Sensor de portera · paso ${n}`, funcion: 'Sensor de portera', zona: z.id, lat: p[1], lon: p[0], alim: 'Pila de larga duración', enlace: 'LoRaWAN 868', fw: 'al día', mqtt: `cueva/villafufre/portera/paso${n}`, bat: Math.round(C.rnd(70, 99)), latido: ago(C.rnd(1, 8)), modulo: 'ampliacion'});
  d.neuronas.push({id: 'nrn_a' + n, nombre: `Sonda de bebedero ${n}`, funcion: 'Abrevadero (sonda de nivel)', zona: z.id, lat: C.geo.centroid(z.geom)[1], lon: C.geo.centroid(z.geom)[0], alim: 'Solar + batería estacionaria', enlace: 'LoRaWAN 868', fw: 'al día', mqtt: `cueva/villafufre/sonda/agua${n}`, bat: Math.round(C.rnd(60, 99)), nivel: Math.round(C.rnd(55, 95)), latido: ago(C.rnd(1, 10)), modulo: 'ampliacion'});
  if (tit) { d.neuronas.push({id: 'nrn_tit2', nombre: 'Neurona Titán · paso de ' + (C.cercas?.zc ? C.cercas.zc(z).replace(/\s*\(.*/, '') : z.nombre.split(' (')[0]), funcion: 'Neurona Titán (punto de lectura)', zona: z.id, lat: p[1], lon: p[0], alim: 'Solar + batería estacionaria', enlace: 'LoRaWAN 868', fw: 'al día', mqtt: `cueva/villafufre/titan/paso${n}`, bat: 94, latido: ago(2), modulo: 'ampliacion'});
   d.lectores.push({id: 'r1_p' + n, nombre: d.neuronas[d.neuronas.length - 1].nombre, banda: 'Clip CUEVA + crotal LF', potencia: 2, antenas: 4, neurona: 'nrn_tit2', montaje: 'Control de paso (portilla)', lecturas: 0}); }
  d.pasos.push({id: 'pas_' + n, nombre: `Paso ${n} · ${z.nombre.split(' (')[0]}`, desde: 'zon_nave', hacia: z.id, lector: tit ? 'r1_p' + n : null, neurona: 'nrn_p' + n, lat: p[1], lon: p[0], tipo: tit ? 'Pasillo de lectura (1 animal)' : 'Portilla abierta', direccion: tit, camara: true, cruces: 0}); });

 { const zc2 = prados.find(z => z.id === 'zon_00002') || prados[0]; let alto = null, bz = -1e9; const polys = zc2.geom.type === 'Polygon' ? [zc2.geom.coordinates] : zc2.geom.coordinates;
  polys.forEach(pp => pp[0].forEach(v => { const zz = C.geo.z(v[0], v[1]); if (zz != null && zz > bz) { bz = zz; alto = v; } })); alto ||= C.geo.centroid(zc2.geom);
  const cen = C.geo.centroid(zc2.geom), [ax, ay] = C.geo.ll2utm(alto[0], alto[1]), [cx, cy] = C.geo.ll2utm(cen[0], cen[1]), dd = Math.hypot(cx - ax, cy - ay) || 1, o2 = C.geo.utm2ll(ax + (cx - ax) / dd * 12, ay + (cy - ay) / dd * 12);
  const nomZ = C.cercas?.zc ? C.cercas.zc(zc2).replace(/\s*\(.*/, '') : zc2.nombre.split(' (')[0];
  d.neuronas.push({id: 'nrn_orb2', nombre: 'Neurona Órbita solar · ' + nomZ, funcion: 'Neurona Órbita (pasarela LoRaWAN)', zona: zc2.id, lat: o2[1], lon: o2[0], alim: 'Solar + batería estacionaria', enlace: 'Radio con la Órbita de la nave + LTE', fw: 'al día', mqtt: 'cueva/villafufre/orbita/solar1', bat: 91, latido: ago(1), mastil_m: 6, modulo: 'ampliacion'});
  const bb = C.geo.centroid(zc2.geom); d.neuronas.push({id: 'nrn_tit3', nombre: 'Neurona Titán · bebedero de ' + nomZ, funcion: 'Neurona Titán (punto de lectura)', zona: zc2.id, lat: bb[1] + 0.00004, lon: bb[0] + 0.00004, alim: 'Solar + batería estacionaria', enlace: 'LoRaWAN 868', fw: 'al día', mqtt: 'cueva/villafufre/titan/bebedero', bat: 88, latido: ago(3), modulo: 'ampliacion'});
  d.lectores.push({id: 'r1_beb', nombre: 'Neurona Titán · bebedero de ' + nomZ, banda: 'Clip CUEVA + crotal LF', potencia: 2, antenas: 2, neurona: 'nrn_tit3', montaje: 'Abrevadero', lecturas: 0}); }
 { const pm = off(22, 2.4); d.neuronas.push({id: 'nrn_tit1', nombre: 'Neurona Titán · entrada de la nave', funcion: 'Neurona Titán (punto de lectura)', zona: 'zon_nave', lat: pm[1] + 0.00002, lon: pm[0] + 0.00002, alim: 'Red 230 V', enlace: 'Cable a la Órbita de la nave', fw: 'al día', mqtt: 'cueva/villafufre/titan/nave', bat: 100, latido: ago(1), modulo: 'ampliacion'}); }
 d.neuronas.push({id: 'nrn_orb3', nombre: 'Neurona Órbita solar · otros pastos', funcion: 'Neurona Órbita (pasarela LoRaWAN)', zona: 'zon_otros', alim: 'Solar + batería estacionaria', enlace: 'LTE (red móvil)', fw: 'al día', mqtt: 'cueva/villafufre/orbita/solar2', bat: 84, latido: ago(2), modulo: 'ampliacion', nota: 'En el bebedero donde se reúne el rebaño en los otros pastos (parcelas aún sin cargar en el plano)'});


 d.zonas.push({id: 'zon_otros', nombre: 'Otros pastos (fuera del plano)', tipo: 'Otros pastos', sup_m2: null, cap_ugm: null, geom: null, color: '#9aa58a', geocerca: false, real: false,
  nota: 'Pastos arrendados y comunales (y el puerto en verano) que usa el resto del rebaño. Aún no están cargados en el plano: con las 5 parcelas solo se mantiene el lote de casa.'});



 let sd = 20261127; const R = () => (sd = (sd * 1103515245 + 12345) % 2147483648) / 2147483648, RI = (a, b) => a + Math.floor(R() * (b - a + 1)), PK = a => a[Math.floor(R() * a.length)];
 const T = C.today(), add = C.addDays;
 const NH = ['Paloma','Morena','Lucera','Pinta','Rubia','Golondrina','Estrella','Canela','Campana','Duquesa','Galana','Garbosa','Jardinera','Marquesa','Navarra','Perla','Romera','Tostada','Cariñosa','Bonita',
  'Serrana','Gitana','Flor','Linda','Gallarda','Careta','Castaña','Mora','Chata','Pastora','Princesa','Reina','Lozana','Salada','Graciosa','Bermeja','Cordera','Rosa','Florida','Primavera',
  'Golosa','Vaquera','Pajarita','Coronela','Capitana','Generala','Gaviota','Sombra','Luna','Nieve','Niña','Novia','Alegre','Bailarina','Bizcocha','Blanca','Cachorra','Campanera','Canaria','Caramela',
  'Cascabela','Cereza','Chula','Clavela','Colorada','Corza','Coqueta','Dalia','Dama','Diana','Esmeralda','Faraona','Fina','Flamenca','Fortuna','Gacela','Gaita','Garza','Gentil','Gloria',
  'Guapa','Hermosa','Hormiga','Jacinta','Jara','Jazmina','Lola','Madrina','Magnolia','Manola','Margarita','Mariposa','Marina','Maravilla','Mimosa','Molinera','Montañesa','Moñuda','Muñeca','Nevada',
  'Paquita','Parda','Pastorina','Peineta','Peregrina','Piñona','Platera','Pluma','Polvorosa','Presumida','Rabona','Ramona','Risueña','Roja','Rosalía','Rosquilla','Sardina','Sevillana','Sirena','Soberana',
  'Sultana','Tiznada','Tórtola','Trigueña','Ventura','Verbena','Zagala','Zarzamora','Alondra','Bellota','Brisa','Carmela','Cigüeña','Golondrina'].filter((x, i, A) => A.indexOf(x) === i);
 const NM = ['Rayo','Trueno','Capitán','Moreno','Castaño','Rubio','Pinto','Bravo','Chato','Gallardo','Romero','Sereno','Tostado','Galán','Barquero','Careto','Carbonero','Rebeco','Gitano','Navarro','Lucio','Valiente'];
 const RESERVA = ['Golondrina', 'Lucera', 'Marquesa', 'Duquesa', 'Garbosa', 'Campana', 'Navarra', 'Estrella', 'Tostada'], usados = new Set(RESERVA), puestos = new Set();
 const nomH = pref => { const n = pref && !puestos.has(pref) ? pref : NH.find(x => !usados.has(x)); usados.add(n); puestos.add(n); return n; };
 let im = 0; const nomM = () => NM[im++ % NM.length];
 const RAZA_V = ['Limusina', 'Limusina', 'Limusina', 'Asturiana de los Valles', 'Asturiana de los Valles', 'Asturiana de los Valles', 'Parda de Montaña', 'Parda de Montaña', 'Cruzada', 'Cruzada', 'Tudanca', 'Pirenaica', 'Monchina'];
 let seq = 3910045600; const crotal = () => 'ES03' + String(seq++).padStart(10, '0');
 const epc = () => ('E2803' + Array.from({length: 19}, () => '0123456789ABCDEF'[RI(0, 15)]).join('')).slice(0, 24);
 const prado0 = prados[1] || prados[0];
 const base_ = (o) => { const cr = o.crotal === '' ? '' : crotal(); const casa = o.lote === 'casa'; const z = casa ? prado0 : null;
  return {id: o.id || 'ani_' + cr.slice(-6), crotal: cr, eid_lf: cr ? '724' + cr.slice(2) : '', tipo_eid: 'Crotal electrónico', epc_uhf: epc(), soporte_uhf: '', origen: 'Nacido en la explotación', calif: 'Saneada', estado: 'activa', aptitud: 'Carne',
   zona: casa ? z.id : 'zon_otros', pos: casa ? C.geo.randomIn(z.geom) : null, hdg: R() * 6.28, act: .3 + R() * .7, cc: +(2.5 + R() * 1.0).toFixed(2), lote: o.lote,
   ultima_lectura: casa ? {t: ago(RI(30, 1400)), por: 'Neurona Titán · paso de Cavillas'} : {t: ago(RI(3, 40) * 1440), por: 'Neurona Titán · entrada de la nave'}, ...o, crotal: cr}; };
 d.animales = [];

 const toros = [['Moro', 'Limusina', 'casa', 2300], ['Tizón', 'Asturiana de los Valles', 'otros', 2900], ['Lucero', 'Limusina', 'otros', 1250]].map(([n, r, l, e]) => base_({nombre: n, sexo: 'M', raza: r, lote: l, categoria: 'Toro reproductor', estado_rep: '', fnac: add(T, -e), f_alta: add(T, -e), peso: RI(950, 1150), origen: e < 1500 ? 'Entrada por compra' : 'Nacido en la explotación', padre: '—'}));
 toros[2].f_alta = add(T, -200); toros[2].rega_origen = 'ES390590000000 (DEMO)';
 d.animales.push(...toros);
 const toroDe = l => l === 'casa' ? toros[0] : PK([toros[1], toros[2]]);


 const plan = [];
 [['Golondrina', 'cria_o'], ['Lucera', 'cria_o'], ['Marquesa', 'cria_o'], ['Duquesa', 'cria_o']].forEach(([n, t]) => plan.push([n, 'casa', t]));
 for (let i = 0; i < 14; i++) plan.push([null, 'casa', 'cria_o']);
 plan.push(['Garbosa', 'casa', 'preparto'], ['Campana', 'casa', 'parida']);
 plan.push(['Navarra', 'otros', 'cria_o']); for (let i = 0; i < 7; i++) plan.push([null, 'otros', 'cria_o']); for (let i = 0; i < 7; i++) plan.push([null, 'otros', 'cria_v']);
 plan.push(['Estrella', 'otros', 'gest']); for (let i = 0; i < 55; i++) plan.push([null, 'otros', 'gest']);
 plan.push([null, 'otros', 'vacia'], [null, 'otros', 'vacia'], [null, 'otros', 'desvieje'], [null, 'otros', 'desvieje']);
 const rep = d.reproduccion = []; let nr = 0; const R_ = (animal, fecha, tipo, detalle) => rep.push({id: 'rep_' + (nr++), animal, fecha, tipo, detalle, demo: true});
 const terneros = [];
 plan.forEach(([n, lote, tipo]) => { const raza = PK(RAZA_V); const edad = tipo === 'desvieje' ? RI(4300, 5200) : RI(1150, 4600); const partos = Math.max(1, Math.floor((edad - 900) / 375));
  const v = base_({nombre: nomH(n), sexo: 'H', raza, lote, categoria: 'Vaca', fnac: add(T, -edad), f_alta: add(T, -edad), peso: RI(raza === 'Limusina' || raza === 'Pirenaica' ? 600 : 520, raza === 'Limusina' ? 740 : 660), partos, padre: '—'});
  const toro = toroDe(lote);
  if (tipo === 'cria_o' || tipo === 'cria_v' || tipo === 'parida') { const ec = tipo === 'parida' ? 4 : tipo === 'cria_o' ? RI(8, 85) : RI(130, 172); const fn = add(T, -ec);
   v.estado_rep = tipo === 'parida' ? 'Parida (puerperio)' : tipo === 'cria_v' ? 'Gestante' : (ec > 70 && R() < .5 ? 'Inseminada' : 'Vacía'); v.ultimo_parto = fn;
   R_(v.id, add(fn, -283), 'Monta natural', 'Toro ' + toro.nombre); R_(v.id, fn, 'Parto', tipo === 'parida' ? 'Parto eutócico · ternero en la nave' : 'Parto eutócico');
   if (v.estado_rep === 'Inseminada') R_(v.id, add(T, -RI(3, 12)), 'IA', 'IA · Limusina (catálogo DEMO)');
   if (tipo === 'cria_v') { const cub = add(T, -RI(40, 70)); R_(v.id, cub, 'Monta natural', 'Toro ' + toro.nombre); R_(v.id, add(cub, 38), 'Diagnóstico gestación (+)', 'Ecografía 38 d'); }
   if (tipo !== 'parida') { const sx = R() < .5 ? 'H' : 'M';
    terneros.push(base_({nombre: sx === 'H' ? nomH() : nomM(), sexo: sx, raza: raza === toro.raza ? raza : 'Cruzada', lote, categoria: 'Ternero/a (<6 m)', madre: v.crotal, padre: 'Monta · ' + toro.nombre + ' (' + toro.raza + ')',
     fnac: fn, f_alta: fn, peso: Math.round(40 + ec * (sx === 'M' ? 1.05 : .95)), cc: 3, estado_rep: ''})); }
   else v.cria_pendiente = true; }
  else if (tipo === 'preparto') { v.estado_rep = 'Gestante'; R_(v.id, add(T, -380 - RI(0, 30)), 'Parto', 'Parto eutócico'); R_(v.id, add(T, -277), 'Monta natural', 'Toro ' + toro.nombre); R_(v.id, add(T, -230), 'Diagnóstico gestación (+)', 'Ecografía 47 d'); }
  else if (tipo === 'gest') { const cub = add(T, -RI(100, 185)), pt = add(cub, -RI(60, 95)); v.estado_rep = 'Gestante'; v.ultimo_parto = pt;
   R_(v.id, pt, 'Parto', 'Parto eutócico · ternero vendido al destete'); R_(v.id, cub, 'Monta natural', 'Toro ' + toro.nombre); R_(v.id, add(cub, 40), 'Diagnóstico gestación (+)', 'Ecografía 40 d'); }
  else if (tipo === 'vacia') { const pt = add(T, -RI(230, 260)); v.estado_rep = 'Vacía'; R_(v.id, pt, 'Parto', 'Parto eutócico · ternero vendido al destete'); R_(v.id, add(T, -60), 'Diagnóstico gestación (-)', 'Ecografía: vacía · revisar con el veterinario'); }
  else { v.estado_rep = 'Desvieje'; v.cc = 2.5; R_(v.id, add(T, -RI(240, 270)), 'Parto', 'Último parto'); R_(v.id, add(T, -60), 'Diagnóstico gestación (-)', 'Vacía · edad: desvieje'); }
  d.animales.push(v); });

 for (let i = 0; i < 17; i++) { const e = RI(380, 720), raza = PK(RAZA_V); const nv = base_({nombre: nomH(i === 3 ? 'Tostada' : null), sexo: 'H', raza, lote: 'otros', categoria: 'Novilla (12-24 m)', fnac: add(T, -e), f_alta: add(T, -e), peso: Math.round(240 + e * .3), padre: 'Monta · ' + PK(toros).nombre, estado_rep: 'Vacía'});
  if (e > 600 && nv.nombre !== 'Tostada') { const cub = add(T, -RI(90, 150)); nv.estado_rep = 'Gestante'; R_(nv.id, cub, 'Monta natural', 'Toro ' + toros[1].nombre); R_(nv.id, add(cub, 40), 'Diagnóstico gestación (+)', 'Ecografía 40 d'); }
  d.animales.push(nv); }
 d.animales.push(...terneros);

 const madre = d.animales.find(a => a.cria_pendiente) || d.animales.find(a => a.categoria === 'Vaca'); delete madre.cria_pendiente;
 const nave_ = d.zonas.find(z => z.id === 'zon_nave');
 madre.zona = 'zon_nave'; madre.pos = C.geo.randomIn(nave_.geom);
 d.animales.push({id: 'ani_nuevo1', crotal: '', nombre: 'Ternero de ' + madre.nombre, fnac: add(T, -4), sexo: 'H', raza: madre.raza === 'Limusina' ? 'Limusina' : 'Cruzada', madre: madre.crotal, padre: 'Monta · Moro (Limusina)', origen: 'Nacido en la explotación', f_alta: add(T, -4),
  categoria: 'Ternero/a (<6 m)', aptitud: 'Carne', lote: 'casa', zona: 'zon_nave', peso: 42, calif: 'Pendiente prueba', estado: 'activa', estado_rep: '', pos: C.geo.centroid(nave_.geom), pendiente_identificar: true});


 d.operarios = [
  {id: 'ope_tit', nombre: 'Titular de la explotación', rol: 'Titular', turno: 'Partido', cert_bienestar: true, cert_uas: '—', permisos: ['Lectura', 'Animales', 'Sanidad', 'Trámites (firma)', 'ERP', 'CRM', 'Administración']},
  {id: 'ope_vaq', nombre: 'Vaquero/a 1', rol: 'Ganadero / vaquero', turno: 'Mañana', cert_bienestar: true, cert_uas: 'A1/A3', permisos: ['Lectura', 'Animales', 'Sanidad']},
  {id: 'ope_vet', nombre: 'Veterinario/a de explotación', rol: 'Veterinario de explotación', turno: 'Partido', cert_bienestar: true, permisos: ['Lectura', 'Sanidad']},
  {id: 'ope_pil', nombre: 'Piloto remoto CUEVA', rol: 'Piloto UAS', turno: 'Noche / guardia', cert_uas: 'Específica', permisos: ['Lectura', 'Dron (teleoperación)']}];
 d.maquinaria = [
  {id: 'maq_tr', nombre: 'Tractor 4RM 110 CV', tipo: 'Tractor', marca: '—', anio: 2016, horas: 6210, itv: C.addDays(C.today(), 45), mant: C.addDays(C.today(), 12), valor: 38000},
  {id: 'maq_ro', nombre: 'Rotoempacadora', tipo: 'Segadora / rotoempacadora', anio: 2014, horas: 2100, mant: C.addDays(C.today(), 160), valor: 9000},
  {id: 'maq_en', nombre: 'Encintadora de bolas', tipo: 'Encintadora', anio: 2017, horas: 1400, mant: C.addDays(C.today(), 90), valor: 6500},
  {id: 'maq_ga', nombre: 'Remolque de ganado (8 cabezas)', tipo: 'Remolque ganadero', anio: 2019, itv: C.addDays(C.today(), 130), mant: C.addDays(C.today(), -3), valor: 7000},
  {id: 'maq_ma', nombre: 'Manga de manejo con báscula', tipo: 'Manga / báscula', anio: 2020, mant: C.addDays(C.today(), 20), valor: 5200},
  {id: 'maq_qd', nombre: 'Quad / UTV', tipo: 'Quad / UTV', anio: 2021, horas: 820, itv: C.addDays(C.today(), 200), valor: 9500}];
 const dockLL = C.geo.centroid(d.zonas.find(z => z.id === 'zon_base').geom);
 d.docks = [{id: 'dck_1', nombre: 'Box del Pastor aéreo', tipo: 'Box de atraque con techo que se abre', lat: dockLL[1], lon: dockLL[0], cota: R0.base_propuesta.cota_m, carga: 'Carga automática al posarse · baterías de relevo', meteo: true, viento_max: 12, comms: 'LTE + satélite (respaldo)', estado: 'Cerrada'},
  {id: 'dck_2', nombre: 'Garaje del Corzo', tipo: 'Garaje con puerta enrollable y carga automática', lat: dockLL[1] - 0.0001, lon: dockLL[0] - 0.0001, carga: 'Carga automática al entrar · baterías de relevo', meteo: false, estado: 'Cerrada'}];
 d.drones = [{id: 'uas_pa01', nombre: 'Pastor aéreo', modelo: 'Pastor aéreo CUEVA · dron de vigilancia y arreo', n_operador: '', remote_id: 'DRI pendiente',
  categoria: 'Específica (autorización de vuelo)', dock: 'dck_1', paracaidas: true, estado: 'En base · lista', bat: 100, horas: 0, pos: [dockLL[0], dockLL[1]], alt: 0, seguro_vto: C.addDays(C.today(), 300)}];
 d.robots = [{id: 'ugv_c1', nombre: 'Corzo', modelo: 'Corzo CUEVA · robot de campo que se nivela en ladera', traccion: 'Cuatro ruedas orientables', ce: false, dock: 'dck_2', estado: 'En base', bat: 100, pos: [dockLL[0] - 0.0001, dockLL[1] - 0.0001]}];


 d.misiones = [];

 const vaca = n => d.animales.find(a => a.nombre === n && a.categoria === 'Vaca');
 const vacas = d.animales.filter(a => a.categoria === 'Vaca'), nov = d.animales.filter(a => a.categoria.startsWith('Novilla')), ter = d.animales.filter(a => a.categoria.startsWith('Ternero') && a.crotal);
 const otraCasa = vacas.filter(a => a.lote === 'casa' && !['Golondrina', 'Lucera', 'Marquesa', 'Duquesa', 'Garbosa'].includes(a.nombre) && a.estado_rep !== 'Parida (puerperio)');
 d.tratamientos = [
  {id: 'tra_1', animal: (vaca('Lucera') || vacas[1]).id, fecha: add(T, -2), medicamento: 'Oxitetraciclina LA 200 mg/ml (inyectable)', motivo: 'Pododermatitis infecciosa (flemón interdigital) mano derecha', dosis: '1 ml/10 kg IM', duracion: 1, receta: 'RX-2026-11-0412', prescriptor: 'Veterinario/a de explotación', proveedor: 'Distribuidor autorizado', lote: 'OX2611A', espera_carne_d: 28, antimicrobiano: true},
  {id: 'tra_2', animal: otraCasa[3].id, fecha: add(T, -20), medicamento: 'Meloxicam 20 mg/ml', motivo: 'Cojera posterior izquierda', dosis: '2,5 ml/100 kg', duracion: 1, receta: 'RX-2026-10-0377', prescriptor: 'Veterinario/a de explotación', espera_carne_d: 15, antimicrobiano: false},
  {id: 'tra_3', animal: nov[0].id, fecha: add(T, -1), medicamento: 'Ivermectina 1% pour-on', motivo: 'Desparasitación externa (novillas)', dosis: '1 ml/10 kg', duracion: 1, receta: 'RX-2026-11-0420', prescriptor: 'Veterinario/a de explotación', espera_carne_d: 28, antimicrobiano: false},
  {id: 'tra_4', animal: ter[2].id, fecha: add(T, -9), medicamento: 'Florfenicol 300 mg/ml (inyectable)', motivo: 'Neumonía de ternero (tos y fiebre)', dosis: '1 ml/15 kg IM, 2 dosis', duracion: 2, receta: 'RX-2026-11-0398', prescriptor: 'Veterinario/a de explotación', proveedor: 'Distribuidor autorizado', lote: 'FF2609', espera_carne_d: 30, antimicrobiano: true}];
 d.pruebas = [{id: 'pru_1', fecha: add(T, -210), tipo: 'Saneamiento TB (IDTB) + Brucelosis + Leucosis', resultado: 'Todos negativos', veterinario: 'Veterinario/a habilitado/a', animales: d.animales.filter(a => !a.categoria.startsWith('Ternero')).length, calif: 'T3 B4 L4'}];
 d.vacunas = [{id: 'vac_1', fecha: add(T, -150), vacuna: 'Lengua azul BTV-4/8', lote: 'BT26-77', animales: 'Todo el rebaño (>3 m)', proxima: add(T, 215)},
  {id: 'vac_2', fecha: add(T, -60), vacuna: 'IBR marcada (gE-)', lote: 'IB26-15', animales: 'Vacas, novillas y toros', proxima: add(T, 120)},
  {id: 'vac_3', fecha: add(T, -35), vacuna: 'Clostridiosis (polivalente)', lote: 'CL26-08', animales: 'Terneros de otoño y novillas', proxima: add(T, 330)}];
 d.visitas = [{id: 'vis_1', fecha: add(T, -3), nombre: 'Técnico de la asociación de criadores', motivo: 'Control de pesos al destete', vehiculo: '1234-ABC', desinfeccion: true}];

 d.tramites = [];

 d.inventario = [
  {id: 'inv_1', nombre: 'Pienso de arranque para terneros 18 % PB', cat: 'Alimentación', ud: 'kg', stock: 1800, min: 1000, coste: 0.42},
  {id: 'inv_2', nombre: 'Hierba ensilada (bolas)', cat: 'Forraje', ud: 'bola', stock: 210, min: 120, coste: 42},
  {id: 'inv_3', nombre: 'Corrector vitamínico-mineral con magnesio', cat: 'Alimentación', ud: 'kg', stock: 420, min: 200, coste: 1.6},
  {id: 'inv_4', nombre: 'Crotales oficiales (par + electrónico)', cat: 'Identificación', ud: 'juego', stock: 3, min: 5, coste: 4.9},
  {id: 'inv_5', nombre: 'Pasadores de cierre para clips CUEVA (reacondicionado)', cat: 'Equipo CUEVA', ud: 'ud', stock: 40, min: 20, coste: null},
  {id: 'inv_6', nombre: 'Oxitetraciclina LA 200 mg/ml', cat: 'Medicamento (con receta)', ud: 'vial 100 ml', stock: 3, min: 2, coste: 14},
  {id: 'inv_7', nombre: 'Gasóleo agrícola B', cat: 'Combustible', ud: 'L', stock: 420, min: 300, coste: 1.02},
  {id: 'inv_8', nombre: 'Baterías de relevo del Pastor aéreo (juego)', cat: 'Equipo CUEVA', ud: 'juego', stock: 2, min: 2, coste: null},
  {id: 'inv_9', nombre: 'Heno (bolas)', cat: 'Forraje', ud: 'bola', stock: 90, min: 50, coste: 48},
  {id: 'inv_10', nombre: 'Paja (bolas)', cat: 'Cama', ud: 'bola', stock: 60, min: 30, coste: 30}];
 const mes = T.slice(0, 7), mesA = add(mes + '-01', -15).slice(0, 7);
 d.economia = [
  {id: 'eco_1', fecha: mesA + '-24', tipo: 'Ingreso', concepto: 'Venta de 24 terneros al destete (cebadero)', importe: 25200, cat: 'Venta de terneros'},
  {id: 'eco_2', fecha: mes + '-09', tipo: 'Ingreso', concepto: 'Venta de 22 terneros al destete (cebadero)', importe: 22900, cat: 'Venta de terneros'},
  {id: 'eco_3', fecha: mes + '-12', tipo: 'Ingreso', concepto: 'Venta de 6 terneras para vida (recría)', importe: 7300, cat: 'Venta de terneros'},
  {id: 'eco_4', fecha: mes + '-14', tipo: 'Ingreso', concepto: 'Vaca de desvieje a matadero', importe: 1150, cat: 'Venta de vacas'},
  {id: 'eco_5', fecha: mesA + '-20', tipo: 'Ingreso', concepto: 'Anticipo de ayudas PAC (importe de ejemplo, DEMO)', importe: 18000, cat: 'Ayudas PAC'},
  {id: 'eco_6', fecha: mes + '-03', tipo: 'Gasto', concepto: 'Pienso de arranque para terneros 2 t', importe: 840, cat: 'Alimentación'},
  {id: 'eco_7', fecha: mes + '-05', tipo: 'Gasto', concepto: 'Corrector mineral con magnesio y bloques', importe: 460, cat: 'Alimentación'},
  {id: 'eco_8', fecha: mes + '-06', tipo: 'Gasto', concepto: 'Honorarios veterinarios y saneamiento', importe: 980, cat: 'Sanidad'},
  {id: 'eco_9', fecha: mes + '-02', tipo: 'Gasto', concepto: 'Gasóleo agrícola', importe: 410, cat: 'Energía'},
  {id: 'eco_10', fecha: mes + '-08', tipo: 'Gasto', concepto: 'Compra de hierba ensilada (40 bolas)', importe: 1680, cat: 'Forraje'},
  {id: 'eco_11', fecha: mes + '-10', tipo: 'Gasto', concepto: 'Arrendamiento de pastos (otros pastos)', importe: 1500, cat: 'Pastos'},
  {id: 'eco_12', fecha: mes + '-11', tipo: 'Gasto', concepto: 'Recorte de pezuñas', importe: 220, cat: 'Sanidad'},
  {id: 'eco_13', fecha: mes + '-15', tipo: 'Gasto', concepto: 'Seguro de la explotación y de retirada de cadáveres', importe: 640, cat: 'Seguros'}];

 d.contactos = [
  {id: 'crm_1', nombre: 'Cebadero (comprador de terneros)', tipo: 'Cliente', rol: 'Compra de terneros al destete', tel: '', email: '', estado: 'Activo'},
  {id: 'crm_2', nombre: 'Clínica veterinaria comarcal', tipo: 'Proveedor', rol: 'Veterinario de explotación / recetas', estado: 'Activo'},
  {id: 'crm_3', nombre: 'Cooperativa de piensos', tipo: 'Proveedor', rol: 'Pienso de arranque y corrector', estado: 'Activo'},
  {id: 'crm_4', nombre: 'OCA Pas-Pisueña', tipo: 'Administración', rol: 'Trámites REGA / guías / identificación', estado: 'Activo'},
  {id: 'crm_5', nombre: 'Mercado Nacional de Ganados Torrelavega', tipo: 'Cliente', rol: 'Venta de terneros y vacas', estado: 'Activo'},
  {id: 'crm_6', nombre: 'Servicio recogida de cadáveres', tipo: 'Proveedor', rol: 'SANDACH', estado: 'Activo'},
  {id: 'crm_7', nombre: 'Tratante de ganado', tipo: 'Cliente', rol: 'Compra de recría', estado: 'Potencial'},
  {id: 'crm_8', nombre: 'Aseguradora agraria', tipo: 'Proveedor', rol: 'Seguro explotación + RC dron', estado: 'Activo'},
  {id: 'crm_9', nombre: 'Matadero comarcal', tipo: 'Cliente', rol: 'Vacas de desvieje', estado: 'Activo'},
  {id: 'crm_10', nombre: 'Junta vecinal (pastos comunales)', tipo: 'Administración', rol: 'Pastos comunales y puerto', estado: 'Activo'}];
 d.oportunidades = [{id: 'opo_1', contacto: 'crm_7', titulo: 'Venta de 4 novillas para recría', importe: 6400, etapa: 'Negociación', prob: 60, cierre: add(T, 20)},
  {id: 'opo_2', contacto: 'crm_1', titulo: 'Terneros de otoño: destete en primavera (34 previstos)', importe: 0, etapa: 'Propuesta', prob: 70, cierre: add(T, 150)}];
 d.interacciones = [{id: 'int_1', contacto: 'crm_2', fecha: add(T, -2), canal: 'Visita', nota: 'Pododermatitis vaca ' + (vaca('Lucera')?.nombre || '')}];
 C.seedV2(d);
 return d;
};


C.seedV2 = d => {
 d.version = 6; const T = window.CUEVA_T2; const ago = m => new Date(Date.now() - m * 6e4).toISOString();

 d.pasos.forEach((p, i) => { p.prc = {id: 'Paso ' + (i + 1), topografia: {fecha: C.addDays(C.today(), -20 - i), metodo: 'GNSS RTK fijo (red ERGNSS-IGN)', precision_h_m: 0.02, precision_v_m: 0.03},
  fiducial: {familia: 'AprilTag 36h11', id: 10 + i, lado_m: 0.80, altura_m: 2.2}, uwb: {canal: 9, alcance_m: 120}, rtk_base: i === 1, estado: 'Operativo', ultima_verificacion: ago(60 * (6 + i * 5))}; });

 (T?.radio?.reles?.reles || []).forEach((r, i) => {
  d.neuronas.push({id: 'nrn_rel' + (i + 1), nombre: `Relé radio ${i + 1}`, funcion: 'Relé radio / referenciador', zona: 'zon_00133', lat: r.ll[1], lon: r.ll[0], alim: 'Solar + batería estacionaria', enlace: 'LoRaWAN 868', fw: 'al día', mqtt: `cueva/villafufre/nrn/rele${i + 1}`, bat: 88, latido: ago(2),
   prc: {id: 'Relé ' + (i + 1), topografia: {fecha: C.addDays(C.today(), -15), metodo: 'GNSS RTK fijo', precision_h_m: 0.02, precision_v_m: 0.03}, fiducial: {familia: 'AprilTag 36h11', id: 30 + i, lado_m: 1.0, altura_m: 5.5}, uwb: {canal: 9, alcance_m: 150}, rtk_base: false, mastil_m: r.mastil_m, cota_m: r.cota_m, estado: 'Propuesto'}}); });

 const nave = d.zonas.find(z => z.id === 'zon_nave'); const nc = C.geo.centroid(nave.geom); const dk = d.docks[0];
 d.camaras = [{id: 'cam_uas', nombre: 'Pastor aéreo · térmica/RGB', tipo: 'a bordo', vehiculo: 'uas_pa01'}, {id: 'cam_ugv', nombre: 'Corzo · cámara del mástil', tipo: 'a bordo', vehiculo: 'ugv_c1'},
  {id: 'cam_dock', nombre: 'Box · exterior', tipo: 'fija', lon: dk.lon + 0.00012, lat: dk.lat - 0.00008, h: 4, mira: [dk.lon, dk.lat]},
  {id: 'cam_nave', nombre: 'Nave · patio', tipo: 'fija', lon: nc[0] + 0.0002, lat: nc[1] + 0.00015, h: 5, mira: [nc[0], nc[1]]},
  ...d.pasos.slice(0, 5).map((p, i) => ({id: 'cam_p' + (i + 1), nombre: `${p.prc.id} · ${p.nombre.split('· ')[1] || p.nombre}`, tipo: 'fija', lon: p.lon, lat: p.lat, h: 3, mira: C.geo.centroid(C.db?.get ? (d.zonas.find(z => z.id === p.hacia).geom) : d.zonas[0].geom), paso: p.id}))];
 d.camaras.push({id: 'cam_c1', nombre: 'Corzo · cámara frontal', tipo: 'a bordo', vehiculo: 'ugv_c1'});
 d.misiones = d.misiones || [];

 [...d.drones, ...d.robots].forEach(v => { v.loc = {err_m: 0.03, fuente: 'RTK', ultimo_fix: null}; });
 d.explotaciones = [{id: 'exp_villafufre', nombre: d.explotacion.nombre, municipio: 'Villafufre', provincia: 'Cantabria', ha: d.explotacion.superficie_ha, parcelas: 5, real: true, activa: true}];
 d.estado_rep = d.estado_rep || {};
 d.nombres_v5 = 2;
};



C.migrarNombres = D => {
 if (!D || (D.nombres_v5 || 0) >= 2) return false;
 const arr = k => Array.isArray(D[k]) ? D[k] : [];
 const TXT = [
  [/Pastor A[ée]reo(?: G4)?(?: · Agrícola[^·,)]*)?(?: PA-?0?1| PA-6L?)?/g, 'Pastor aéreo'], [/\bPA-6L?\b/g, 'Pastor aéreo'], [/\bPA-0?1\b/g, 'Pastor aéreo'],
  [/Corzo (?:G4|R3|C1)(?: \(rodilla articulada\))?/g, 'Corzo'], [/Pastor Terrestre (?:T1|R1)(?: \(ruedas\))?/g, 'Corzo'], [/\bT1 · mástil\b/g, 'Corzo · cámara del mástil'],
  [/Box CUEVA-0?1(?: \([^)]*\))?/g, 'Box del Pastor aéreo'], [/Garaje-estación Corzo/g, 'Garaje del Corzo'], [/Box · exterior/g, 'Box · exterior'],
  [/NRN-RELÉ (\d+)(?: \([^)]*\))?/g, 'Relé radio $1'], [/PRC-R(\d+)/g, 'Relé $1'], [/PRC-0?(\d+)/g, 'Paso $1'],
  [/NRN-AIR[^·,)]*/g, 'Nodo a bordo · Pastor aéreo'], [/NRN-GND[^·,)]*/g, 'Nodo a bordo · Corzo'], [/NRN-PASO Manga/g, 'Báscula de la manga'], [/NRN-PASO (\d+)/g, 'Control de paso $1'],
  [/NRN-AGUA (\d+)/g, 'Bebedero $1'], [/NRN-GW Base/g, 'Pasarela de la base'], [/NRN-METEO Base/g, 'Estación meteo de la base'], [/NRN-AMB Nave/g, 'Sensor ambiental de la nave'],
  [/R1-Paso (\d+)/g, 'Lector paso $1'], [/R1-Manga/g, 'Lector de la manga'], [/R1-AIR[^·,)]*/g, 'Lector a bordo · Pastor aéreo'], [/R1-GND[^·,)]*/g, 'Lector a bordo · Corzo'],
  [/\b(?:T1|R4c|C1)\b/g, 'Corzo'], [/Generación 4 ?/g, ''], [/ ?\bG4\b/g, '']];
 const fix = t => typeof t === 'string' ? TXT.reduce((s, [re, b]) => s.replace(re, b), t).replace(/\s{2,}/g, ' ').trim() : t;
 let S = null; try { S = C.seed(); } catch (e) { S = null; }
 const pick = (k, id) => S && (S[k] || []).find(x => x.id === id);

 arr('drones').forEach(v => { const s = pick('drones', v.id) || pick('drones', 'uas_pa01'); ['mtom', 'dim', 'estructura', 'n_serie', 'autopiloto'].forEach(f => delete v[f]);
  if (s) { v.nombre = s.nombre; v.modelo = s.modelo; v.categoria = s.categoria; } else { v.nombre = fix(v.nombre); v.modelo = fix(v.modelo); } });

 if (Array.isArray(D.robots)) { const fuera = D.robots.filter(r => r.id !== 'ugv_c1').map(r => r.id); let c = D.robots.find(r => r.id === 'ugv_c1');
  if (!c) { c = {...(pick('robots', 'ugv_c1') || {id: 'ugv_c1', nombre: 'Corzo', estado: 'En base', bat: 100, dock: 'dck_2', ce: false})}; if (D.robots[0]?.pos) c.pos = D.robots[0].pos; c.loc ||= {err_m: 0.03, fuente: 'RTK', ultimo_fix: null}; }
  const s = pick('robots', 'ugv_c1'); ['bat_kwh', 'serie', 'masa'].forEach(f => delete c[f]); if (s) { c.nombre = s.nombre; c.modelo = s.modelo; c.traccion = s.traccion; } else c.nombre = 'Corzo';
  if (fuera.length && c.mision && !D.misiones?.some(m => m.id === c.mision)) c.mision = null;
  D.robots = [c];
  arr('misiones').forEach(m => { if (fuera.includes(m.vehiculo)) m.vehiculo = 'ugv_c1'; });
  arr('camaras').forEach(k => { if (fuera.includes(k.vehiculo)) k.vehiculo = 'ugv_c1'; });
  arr('vuelos').forEach(f => { if (fuera.includes(f.vehiculo)) f.vehiculo = 'ugv_c1'; }); }
 arr('docks').forEach(d => { const s = pick('docks', d.id); if (s) ['nombre', 'tipo', 'carga', 'comms'].forEach(f => { if (s[f] !== undefined) d[f] = s[f]; }); else d.nombre = fix(d.nombre); });
 arr('neuronas').forEach(n => { const s = pick('neuronas', n.id); delete n.serie; n.nombre = s ? s.nombre : fix(n.nombre); if (s?.mqtt) n.mqtt = s.mqtt;
  if (typeof n.funcion === 'string') n.funcion = n.funcion.replace('Relé radio / PRC', 'Relé radio / referenciador'); if (/^cueva-nrn/.test(n.fw || '')) n.fw = 'al día'; if (n.prc?.id) n.prc.id = fix(n.prc.id); });
 const NA = {nrn_sil1: 'Silo 1 (radar)', nrn_sil2: 'Silo 2 (radar)', nrn_fosa: 'Fosa de purines (nivel)', nrn_gaso: 'Depósito de gasóleo (nivel)', nrn_agua: 'Contador general de agua'};
 arr('neuronas').forEach(n => { if (NA[n.id]) n.nombre = NA[n.id]; });
 arr('lectores').forEach(l => { const s = pick('lectores', l.id); delete l.serie; l.nombre = s ? s.nombre : fix(l.nombre); if (s?.montaje) l.montaje = s.montaje; });
 arr('zonas').forEach(z => { if (z.id === 'zon_base') z.nombre = 'Base del dron (box)'; });
 arr('pasos').forEach(p => { if (p.prc?.id) p.prc.id = fix(p.prc.id); });
 arr('camaras').forEach(k => { const s = pick('camaras', k.id); k.nombre = s ? s.nombre : fix(k.nombre); });
 arr('animales').forEach(a => { if (a.ultima_lectura?.por) a.ultima_lectura.por = fix(a.ultima_lectura.por); if (a.visto?.por) a.visto.por = fix(a.visto.por); });
 arr('inventario').forEach(i => { if (i.id === 'inv_8') i.nombre = 'Baterías de relevo del Pastor aéreo (juego)'; });
 arr('operarios').forEach(o => { if (o.cert_uas === 'Específica (SORA)') o.cert_uas = 'Específica'; });
 arr('misiones').forEach(m => { m.nombre = fix(m.nombre); });
 ['eventos', 'alertas', 'lecturas', 'vuelos'].forEach(k => arr(k).forEach(e => ['txt', 'por', 'mision', 'lector'].forEach(f => { if (typeof e[f] === 'string' && !/^[a-z0-9]+_[a-z0-9_]+$/.test(e[f])) e[f] = fix(e[f]); })));
 arr('tramites').forEach(t => { if (typeof t.titulo === 'string') t.titulo = fix(t.titulo); });
 D.nombres_v5 = 2; try { C.db?.touch?.(); } catch (e) {   }
 return true;
};
