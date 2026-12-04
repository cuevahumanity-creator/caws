'use strict';
M.apiEjemplo = () => {
 const G = window.CUEVA_GIS; const H = 36e5, DIA = 864e5, AHORA = Math.floor(Date.now() / 6e5) * 6e5;
 let sd = 20261204; const R = () => (sd = (sd * 1103515245 + 12345) % 2147483648) / 2147483648, RI = (a, b) => a + Math.floor(R() * (b - a + 1)), PK = a => a[Math.floor(R() * a.length)];
 const NOMBRES = {'39100A00700133': 'Cavillas (7/133)', '39100A00700238': 'Cavillas (7/238)', '39100A00700002': 'Castañera Pilón (7/2)', '39100A00800191': 'El Cierro (8/191)', '39100A00800262': 'Campo Galán (8/262)'};
 const feats = (G?.parcelas?.features || []).filter(f => NOMBRES[f.properties.refcat]);
 const inRing = (p, r) => { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (((yi > p[1]) !== (yj > p[1])) && (p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi)) ins = !ins; } return ins; };
 const inGeom = (p, g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some(poly => inRing(p, poly[0]));
 const bbox = g => { let b = [180, 90, -180, -90]; (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(p => p[0].forEach(([x, y]) => { b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; })); return b; };
 const dentro = g => { const b = bbox(g); for (let k = 0; k < 400; k++) { const p = [b[0] + R() * (b[2] - b[0]), b[1] + R() * (b[3] - b[1])]; if (inGeom(p, g)) return p; } return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
 const areaHa = g => { const lat0 = bbox(g)[1] * Math.PI / 180, kx = 111320 * Math.cos(lat0), ky = 110540; let s = 0;
  (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(p => { const r = p[0]; let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * kx * r[i + 1][1] * ky - r[i + 1][0] * kx * r[i][1] * ky; s += Math.abs(a / 2); }); return s / 1e4; };
 const PRADOS = feats.map(f => { const g = f.geometry, b = bbox(g); return {id: 'zon_' + f.properties.refcat.slice(-5), nombre: NOMBRES[f.properties.refcat], ha: +(f.properties.area_ha || areaHa(g)).toFixed(2), geom: g, centro: f.properties.centroide_ll || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]}; })
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
 const P = id => PRADOS.find(p => p.id === id);
 const zid = ref => 'zon_' + ref.slice(-5);
 const Z = {casa: zid('39100A00700133'), c2: zid('39100A00700238'), cas: zid('39100A00700002'), cie: zid('39100A00800191'), gal: zid('39100A00800262')};


 const NH = ['Paloma', 'Morena', 'Lucera', 'Pinta', 'Rubia', 'Golondrina', 'Estrella', 'Canela', 'Campana', 'Duquesa', 'Galana', 'Garbosa', 'Jardinera', 'Marquesa', 'Navarra', 'Perla', 'Romera', 'Tostada', 'Cariñosa', 'Bonita', 'Serrana', 'Gitana', 'Flor', 'Linda', 'Gallarda', 'Careta', 'Castaña', 'Mora', 'Chata', 'Pastora', 'Princesa', 'Reina', 'Lozana', 'Salada', 'Graciosa', 'Bermeja', 'Cordera', 'Rosa', 'Florida', 'Primavera', 'Golosa', 'Vaquera', 'Pajarita', 'Coronela', 'Capitana', 'Generala', 'Gaviota', 'Sombra', 'Luna', 'Nieve', 'Niña', 'Novia', 'Alegre', 'Bailarina', 'Bizcocha', 'Blanca', 'Cachorra', 'Campanera', 'Canaria', 'Caramela', 'Cascabela', 'Cereza', 'Chula', 'Clavela', 'Colorada', 'Corza', 'Coqueta', 'Dalia', 'Dama', 'Diana', 'Esmeralda', 'Faraona', 'Fina', 'Flamenca', 'Fortuna', 'Gacela', 'Gaita', 'Garza', 'Gentil', 'Gloria', 'Guapa', 'Hermosa', 'Hormiga', 'Jacinta', 'Jara', 'Jazmina', 'Lola', 'Madrina', 'Magnolia', 'Manola', 'Margarita', 'Mariposa', 'Marina', 'Maravilla', 'Mimosa', 'Molinera', 'Montañesa', 'Moñuda', 'Muñeca', 'Nevada', 'Paquita', 'Parda', 'Pastorina', 'Peineta', 'Peregrina', 'Piñona', 'Platera', 'Pluma', 'Polvorosa', 'Presumida', 'Rabona', 'Ramona', 'Risueña', 'Roja', 'Rosalía', 'Rosquilla', 'Sardina', 'Sevillana', 'Sirena', 'Soberana', 'Sultana', 'Tiznada', 'Tórtola', 'Trigueña', 'Ventura', 'Verbena', 'Zagala', 'Zarzamora', 'Alondra', 'Bellota', 'Brisa', 'Carmela', 'Cigüeña'];
 const NM = ['Rayo', 'Trueno', 'Capitán', 'Moreno', 'Castaño', 'Rubio', 'Pinto', 'Bravo', 'Chato', 'Gallardo', 'Romero', 'Sereno', 'Tostado', 'Galán', 'Barquero', 'Careto', 'Carbonero', 'Rebeco', 'Gitano', 'Navarro', 'Lucio', 'Valiente'];
 const RAZAS = ['Limusina', 'Limusina', 'Limusina', 'Asturiana de los Valles', 'Asturiana de los Valles', 'Parda de Montaña', 'Parda de Montaña', 'Cruzada', 'Cruzada', 'Tudanca', 'Pirenaica', 'Monchina'];
 let ih = 0, im = 0, seq = 3910045600; const crot = () => 'ES03' + String(seq++).padStart(10, '0');
 const A = [];
 const alta = (o) => { const a = {id: 'ani_' + (seq % 1e6), crotal: crot(), raza: PK(RAZAS), sexo: 'H', ...o}; a.instalado = AHORA - RI(20, 300) * DIA; A.push(a); return a; };
 alta({nombre: 'Moro', categoria: 'Toro reproductor', sexo: 'M', raza: 'Limusina', lote: 'casa', zona: Z.casa});
 alta({nombre: 'Tizón', categoria: 'Toro reproductor', sexo: 'M', raza: 'Asturiana de los Valles', lote: 'otros', zona: Z.cie});
 alta({nombre: 'Lucero', categoria: 'Toro reproductor', sexo: 'M', raza: 'Limusina', lote: 'otros', zona: Z.gal});
 const zonaLote = i => i < 24 ? (i % 3 ? Z.casa : Z.c2) : PK([Z.cas, Z.cie, Z.gal, Z.cie]);
 for (let i = 0; i < 95; i++) alta({nombre: NH[ih++], categoria: 'Vaca', lote: i < 24 ? 'casa' : 'otros', zona: zonaLote(i)});
 for (let i = 0; i < 18; i++) alta({nombre: NH[ih++], categoria: 'Novilla (12-24 m)', lote: 'otros', zona: Z.cas});
 const vacas = A.filter(a => a.categoria === 'Vaca');
 for (let i = 0; i < 34; i++) { const m = vacas[i * 2 % vacas.length], sx = R() < .5 ? 'M' : 'H';
  alta({nombre: sx === 'M' ? NM[im++ % NM.length] + (im > NM.length ? ' II' : '') : NH[ih++ % NH.length] + ' (cría)', categoria: 'Ternero/a (<6 m)', sexo: sx, raza: R() < .5 ? m.raza : 'Cruzada', lote: m.lote, zona: m.zona, madre: m.id}); }
 A.forEach(a => { const p = P(a.zona); const ll = p ? dentro(p.geom) : [-3.9, 43.24]; a.lon = ll[0]; a.lat = ll[1]; a.precision_m = PK([25, 35, 50, 60, 80, 120, 180, 240]);
  a.ts = AHORA - RI(2, 40) * 6e4; a.estado = 'ok'; a.bateria = RI(58, 99); a.actBase = RI(38, 62); a.tBase = 38.3 + R() * .5; });

 const caso = (n, o) => { const a = A.find(x => x.nombre === n); Object.assign(a, o); return a; };
 const caida = caso('Golondrina', {estado: 'urgente', motivo: 'caido'});
 const baja = caso('Lucera', {estado: 'aviso', motivo: 'actividadBaja'});
 const celo = caso('Marquesa', {estado: 'aviso', motivo: 'celo'});
 const parto = caso('Garbosa', {estado: 'aviso', motivo: 'preparto'});
 const temp = caso('Duquesa', {estado: 'aviso', motivo: 'fiebre'});
 const fuera1 = caso('Navarra', {estado: 'aviso', motivo: 'fuera', fuera: true});
 const fuera2 = A.find(a => a.categoria.startsWith('Novilla') && a.nombre !== 'Tostada'); Object.assign(fuera2, {estado: 'aviso', motivo: 'fuera', fuera: true});
 const sin1 = caso('Estrella', {estado: 'sin_senal', motivo: 'sinSenal'}); sin1.ts = AHORA - 31 * H;
 const sin2 = A.filter(a => a.categoria.startsWith('Tern'))[5]; Object.assign(sin2, {estado: 'sin_senal', motivo: 'sinSenal'}); sin2.ts = AHORA - 9 * H;
 [fuera1, fuera2].forEach(a => { const p = P(a.zona), [cx, cy] = p.centro; a.lon = cx + .0021; a.lat = cy - .0012; a.precision_m = 45; });
 A.find(a => a.nombre === 'Paloma').bateria = 11; A.find(a => a.nombre === 'Pinta').bateria = 14;
 const retirar = A.filter(a => a.categoria.startsWith('Tern')).slice(10, 13);


 const KEY = 'cueva.movil.ejemplo'; let S; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
 S.vistos ||= {}; S.resueltos ||= {}; S.notas ||= []; S.retirados ||= {}; S.lotes ||= {};
 const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {   } };

 const TXT = {caido: 'Lleva más de 2 horas tumbada sin moverse', actividadBaja: 'Se mueve un 45 % menos de lo normal desde hace 2 días', celo: 'Pico de actividad: posible celo',
  preparto: 'Inquieta y separada del grupo: parto próximo', fiebre: 'Temperatura orientativa alta (40,1 °C)', fuera: 'Aparece fuera de su prado', sinSenal: 'Sin señal del clip desde hace horas'};
 const NIVEL = {caido: 'b', actividadBaja: 'w', celo: 'i', preparto: 'w', fiebre: 'w', fuera: 'w', sinSenal: 'w'};
 const alertasTodas = () => A.filter(a => a.motivo).map(a => ({id: 'al_' + a.id, animal: a.id, nombre: a.nombre, tipo: a.motivo, nivel: NIVEL[a.motivo],
  texto: a.motivo === 'sinSenal' ? `Sin señal del clip ${M.hace(a.ts)}` : TXT[a.motivo], ts: a.motivo === 'sinSenal' ? a.ts : AHORA - RI(1, 20) * 6e5, ruta: '#salud'}))
  .filter(x => !S.resueltos[x.id]).map(x => ({...x, visto: !!S.vistos[x.id]}));
 const estadoDe = a => { if (S.resueltos['al_' + a.id] || !a.motivo) return a.estado === 'sin_senal' && !S.resueltos['al_' + a.id] ? 'sin_senal' : 'ok'; return a.estado; };
 const pradoNombre = id => P(id)?.nombre || 'Otros pastos';
 const actividadAhora = a => a.motivo === 'caido' ? .05 : a.motivo === 'actividadBaja' ? .55 : a.motivo === 'celo' ? 1.9 : +(.85 + (a.actBase % 30) / 100).toFixed(2);
 const vista = a => ({id: a.id, nombre: a.nombre, crotal: a.crotal, categoria: a.categoria, raza: a.raza, sexo: a.sexo, lote: S.lotes[a.id] || a.lote, zona: a.zona, zonaNombre: pradoNombre(a.zona),
  lat: a.lat, lon: a.lon, precision_m: a.precision_m, ts: a.ts, estado: estadoDe(a), actividad: actividadAhora(a), temp: +(a.motivo === 'fiebre' ? 40.1 : a.tBase).toFixed(1),
  clip: {bateria_pct: a.bateria, instalado: new Date(a.instalado).toISOString(), estado: S.retirados[a.id] ? 'retirado' : a.bateria < 15 ? 'bateria_baja' : 'ok'}});
 const serie = (a, tipo) => { let s2 = a.crotal.slice(-5) * 7 + (tipo === 'temp' ? 3 : 0); const r = () => (s2 = (s2 * 1103515245 + 12345) % 2147483648) / 2147483648; const out = [];
  for (let t = AHORA - 7 * DIA; t <= AHORA; t += H) { const h = new Date(t).getHours(), dia = Math.sin((h - 6) / 24 * Math.PI * 2) * .5 + .5, rec = AHORA - t < 40 * H;
   if (tipo === 'temp') { let v = a.tBase + (dia - .5) * .4 + (r() - .5) * .25; if (a.motivo === 'fiebre' && AHORA - t < 18 * H) v += 1.3 * (1 - (AHORA - t) / (18 * H)) + .3; out.push([t, +v.toFixed(2)]); }
   else { let v = (.55 + dia * .8) + (r() - .5) * .3; if (rec && a.motivo === 'actividadBaja') v *= .55; if (a.motivo === 'caido' && AHORA - t < 2.5 * H) v = .03 + r() * .04; if (a.motivo === 'celo' && AHORA - t < 14 * H) v *= 1.9; out.push([t, +Math.max(0, v).toFixed(2)]); } }
  return out; };

 return {
  resumen() { const an = A.map(vista), al = alertasTodas(); const fuera = A.filter(a => a.fuera && estadoDe(a) !== 'ok').length;
   return {fecha: new Date(AHORA).toISOString(), rebano: {total: an.length, localizados: an.filter(a => a.estado !== 'sin_senal').length, fueraDePrado: fuera, sinSenal: an.filter(a => a.estado === 'sin_senal').length},
    salud: {urgentes: al.filter(x => x.nivel === 'b').length, alertas: al},
    agua: PRADOS.map((p, i) => ({id: 'beb_' + i, nombre: 'Bebedero · ' + p.nombre.split(' (')[0] + (p.nombre.includes('238') ? ' alto' : ''), nivel: [82, 64, 18, 91, 47][i % 5], estado: [82, 64, 18, 91, 47][i % 5] < 25 ? 'bajo' : 'ok'})),
    puertas: [{id: 'pue_1', nombre: 'Portera de la nave', abierta: false}, {id: 'pue_2', nombre: 'Paso a Cavillas (7/238)', abierta: true}, {id: 'pue_3', nombre: 'Portilla de El Cierro', abierta: false}],
    clima: {temp: 9.6, viento: 3.4, lluvia: 0.2, ith: 51, texto: 'Nubes y claros'},
    equipos: {neuronas: [{id: 'orb_1', nombre: 'Neurona Órbita · nave', tipo: 'orbita', estado: 'ok', ultimo: new Date(AHORA - 2 * 6e4).toISOString()},
     {id: 'orb_2', nombre: 'Neurona Órbita solar · Castañera Pilón', tipo: 'orbita', estado: 'ok', ultimo: new Date(AHORA - 4 * 6e4).toISOString()},
     {id: 'tit_1', nombre: 'Punto de lectura · paso de Cavillas', tipo: 'titan', estado: 'ok', ultimo: new Date(AHORA - 11 * 6e4).toISOString()},
     {id: 'met_1', nombre: 'Estación meteorológica', tipo: 'meteo', estado: 'ok', ultimo: new Date(AHORA - 6e4).toISOString()},
     {id: 'orb_3', nombre: 'Neurona Órbita solar · El Cierro', tipo: 'orbita', estado: 'aviso', ultimo: new Date(AHORA - 95 * 6e4).toISOString()}],
     clipsBateriaBaja: A.filter(a => a.bateria < 15).length,
     clipsARetirar: retirar.filter(a => !S.retirados[a.id]).map((a, i) => ({animal: a.id, nombre: a.nombre, motivo: 'Salida a matadero', fecha: new Date(AHORA + (i + 2) * DIA).toISOString().slice(0, 10)}))}};
  },
  animales() { return A.map(vista); },
  animal(id) { const a = A.find(x => x.id === id); if (!a) return null; const v = vista(a);
   const otras = PRADOS.filter(p => p.id !== a.zona), otra = otras[(+a.crotal.slice(-3)) % Math.max(1, otras.length)] || P(a.zona);
   v.serie = {actividad: serie(a, 'act'), temp: serie(a, 'temp')};
   v.estancias = [{zona: a.zona, zonaNombre: pradoNombre(a.zona), desde: new Date(AHORA - 9 * DIA).toISOString(), hasta: null},
    {zona: otra.id, zonaNombre: otra.nombre, desde: new Date(AHORA - 31 * DIA).toISOString(), hasta: new Date(AHORA - 9 * DIA).toISOString()},
    {zona: a.zona, zonaNombre: pradoNombre(a.zona), desde: new Date(AHORA - 52 * DIA).toISOString(), hasta: new Date(AHORA - 31 * DIA).toISOString()}];
   v.eventos = [...S.notas.filter(n => n.animal === id).map(n => ({ts: n.ts, tipo: n.tipo || 'nota', texto: n.texto})),
    ...(a.motivo && !S.resueltos['al_' + a.id] ? [{ts: AHORA - 40 * 6e4, tipo: 'alerta', texto: TXT[a.motivo]}] : []),
    {ts: a.ts, tipo: 'lectura', texto: `Localizado en ${pradoNombre(a.zona)} (±${a.precision_m} m)`},
    {ts: AHORA - 9 * DIA, tipo: 'cambio_prado', texto: `Entra en ${pradoNombre(a.zona)}`},
    {ts: AHORA - 9 * DIA + 3 * H, tipo: 'lectura', texto: 'Leído en el punto de lectura del paso'},
    {ts: a.instalado, tipo: 'clip', texto: 'Clip instalado sobre el crotal'}].sort((x, y) => M.ts(y.ts) - M.ts(x.ts));
   const ma = A.find(x => x.id === a.madre); if (ma) v.madre = {id: ma.id, nombre: ma.nombre, crotal: ma.crotal}; const cr = A.filter(x => x.madre === a.id).map(x => ({id: x.id, nombre: x.nombre, crotal: x.crotal})); if (cr.length) v.crias = cr;
   return v; },
  prados() { const an = A.map(vista), r = this.resumen();
   return PRADOS.map((p, i) => ({id: p.id, nombre: p.nombre, ha: p.ha, geom: p.geom, centro: p.centro, animales: an.filter(a => a.zona === p.id).length, ocupado: an.some(a => a.zona === p.id),
    bebedero: r.agua[i] ? {nivel: r.agua[i].nivel, estado: r.agua[i].estado} : null, puerta: i === 1 ? {abierta: true} : i === 0 ? {abierta: false} : null})); },
  accion(tipo, d = {}) { const t = Date.now(); const a = A.find(x => x.id === d.animal);
   if (tipo === 'visto') { const id = d.alerta || 'al_' + d.animal; S.vistos[id] = t; S.notas.push({animal: d.animal || id.slice(3), ts: t, tipo: 'visto', texto: 'Visto en el prado'}); guardar(); return {ok: true, texto: a ? `${a.nombre}: anotado que la has visto` : 'Anotado como visto'}; }
   if (tipo === 'resolver') { const id = d.alerta || 'al_' + d.animal; S.resueltos[id] = t; S.notas.push({animal: id.slice(3), ts: t, tipo: 'resuelto', texto: d.texto || 'Aviso resuelto'}); guardar(); return {ok: true, texto: 'Aviso resuelto'}; }
   if (tipo === 'nota') { if (!d.texto) return {ok: false, texto: 'La nota está vacía'}; S.notas.push({animal: d.animal, ts: t, tipo: 'nota', texto: d.texto}); guardar(); return {ok: true, texto: 'Nota guardada'}; }
   if (tipo === 'retirar_clip') { S.retirados[d.animal] = t; S.notas.push({animal: d.animal, ts: t, tipo: 'clip', texto: 'Clip retirado para reacondicionar'}); guardar(); return {ok: true, texto: `Clip de ${a?.nombre || 'el animal'} retirado`}; }
   if (tipo === 'mover_lote') { (d.animales || [d.animal]).forEach(id => { S.lotes[id] = d.lote; }); guardar(); return {ok: true, texto: 'Lote actualizado'}; }
   return {ok: false, texto: 'Acción no reconocida'}; },
  certificado(o = {}) { const LT = {lote_casa: 'casa', lote_otros: 'otros'}; const an = A.map(vista).filter(a => o.animales ? o.animales.includes(a.id) : !o.lote || o.lote === 'rebano' || o.lote === 'todos' ? true : a.lote === (LT[o.lote] || o.lote));
   const d0 = o.desde || new Date(AHORA - 90 * DIA).toISOString().slice(0, 10), d1 = o.hasta || new Date(AHORA).toISOString().slice(0, 10);
   const filas = an.map(a => ({animal: a.nombre, crotal: a.crotal, prado: a.zonaNombre, desde: d0, hasta: d1, dias: Math.round((new Date(d1) - new Date(d0)) / DIA) + 1}));
   const titulo = `Certificado de estancia y pastoreo · ${an.length === 1 ? an[0].nombre : an.length + ' animales'}`;
   const qr = `CUEVA|PASTOREO|${d0}|${d1}|${an.length}|${an.slice(0, 6).map(a => a.crotal).join(',')}`;
   const html = `<!doctype html><meta charset="utf-8"><title>${M.esc(titulo)}</title><style>body{font:14px system-ui;margin:28px;color:#1f2a1c}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:6px;text-align:left}h1{font-size:20px}</style><h1>${M.esc(titulo)}</h1><p>Periodo: ${d0} – ${d1} · Datos de ejemplo</p><table><tr><th>Animal</th><th>Crotal</th><th>Prado</th><th>Días</th></tr>${filas.map(f => `<tr><td>${M.esc(f.animal)}</td><td>${f.crotal}</td><td>${M.esc(f.prado)}</td><td>${f.dias}</td></tr>`).join('')}</table><p style="color:#777;font-size:12px">Tecnología CUEVA para la ganadería</p>`;
   return {titulo, filas, qr_texto: qr, html}; },
 };
};
