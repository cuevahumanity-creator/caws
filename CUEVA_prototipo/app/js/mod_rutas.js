'use strict';

C.uasModel = {mtow: 22.62, rotors: 6, coax: false, prop_in: 30, fm: .70, eta: .80, cda: .12, payload_w: 60, bat_wh: 2930, usable: .80, reserve: .20, vmax: 15};
C.energy = {
 rho: 1.20,
 power(v, M = C.uasModel, wind = 0) { const T = M.mtow * 9.81, r = M.prop_in * .0254 / 2; const A = (M.coax ? M.rotors / 2 : M.rotors) * Math.PI * r * r; const k = M.coax ? 1.28 : 1;
  const va = Math.abs(v) + wind * .7; const vh = Math.sqrt(T / (2 * this.rho * A)); let vi = vh; for (let i = 0; i < 30; i++) vi = vh * vh / Math.sqrt(va * va + vi * vi);
  return (k * T * vi / M.fm + .5 * this.rho * M.cda * va ** 3) / M.eta + M.payload_w; },
 hover(M = C.uasModel) { return this.power(0, M); },
 usableWh(M = C.uasModel) { return M.bat_wh * M.usable * (1 - M.reserve); },
};
C.planner = {

 sweep(geom, spacing, fixedAng) { const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates; const ring = polys[0][0].map(([lo, la]) => C.geo.ll2utm(lo, la));
  let best = null; const angs = fixedAng != null ? [fixedAng] : Array.from({length: 18}, (_, i) => i * 10);
  angs.forEach(deg => { const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); const rp = ring.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
   const ys = rp.map(p => p[1]); const y0 = Math.min(...ys) + spacing / 2, y1 = Math.max(...ys); const lanes = [];
   for (let y = y0; y < y1; y += spacing) { const xs = []; for (let i = 0; i < rp.length - 1; i++) { const [xa, ya] = rp[i], [xb, yb] = rp[i + 1]; if ((ya > y) !== (yb > y)) xs.push(xa + (y - ya) * (xb - xa) / (yb - ya)); }
    xs.sort((p, q) => p - q); if (xs.length >= 2) lanes.push([xs[0], xs[xs.length - 1], y]); }
   if (!lanes.length) return; const len = lanes.reduce((s, l) => s + (l[1] - l[0]), 0) + lanes.length * spacing; const cost = len + lanes.length * 40;
   if (!best || cost < best.cost) best = {deg, cost, lanes, ca, sa}; });
  if (!best) return []; const {lanes, ca, sa} = best; const back = (x, y) => C.geo.utm2ll(x * ca - y * sa, x * sa + y * ca);
  const out = []; lanes.forEach((l, i) => { const p = i % 2 ? [[l[1], l[2]], [l[0], l[2]]] : [[l[0], l[2]], [l[1], l[2]]]; p.forEach(q => out.push(back(q[0], q[1]))); }); out.angle = best.deg; return out; },

 order(zs, base) { const c = zs.map(z => C.geo.centroid(z.geom)); let idx = [], left = zs.map((_, i) => i), cur = base;
  while (left.length) { let bi = 0, bd = 1e12; left.forEach((i, k) => { const d = C.geo.dist(cur, c[i]); if (d < bd) { bd = d; bi = k; } }); const i = left.splice(bi, 1)[0]; idx.push(i); cur = c[i]; }
  const tour = t => [base, ...t.map(i => c[i]), base].reduce((s, p, k, a) => k ? s + C.geo.dist(a[k - 1], p) : 0, 0); let imp = true;
  while (imp) { imp = false; for (let i = 0; i < idx.length - 1; i++) for (let j = i + 1; j < idx.length; j++) { const n = [...idx.slice(0, i), ...idx.slice(i, j + 1).reverse(), ...idx.slice(j + 1)]; if (tour(n) < tour(idx) - .1) { idx = n; imp = true; } } }
  return idx.map(i => zs[i]); },
 build({nombre, tipo = 'Vigilancia', zonas, alt = 50, vel = 8, overlap = .2, vehiculo = 'uas_pa01', angle = null}) { const D = C.db.data; const dk = D.docks[0], base = [dk.lon, dk.lat];
  const zs = this.order(zonas.map(id => C.db.get('zonas', id)).filter(Boolean), base); let wps = [[base[0], base[1], 40]];
  zs.forEach(z => { if (tipo === 'Inspección de cercas') { const ring = (z.geom.type === 'Polygon' ? z.geom.coordinates : z.geom.coordinates[0])[0]; const step = Math.max(1, (ring.length / 60) | 0); ring.forEach((p, i) => { if (i % step === 0) wps.push([p[0], p[1], alt]); }); }
   else { const foot = 2 * alt * Math.tan(32 * Math.PI / 180); const sp = Math.max(6, foot * (1 - overlap)); this.sweep(z.geom, sp, angle).forEach(p => wps.push([p[0], p[1], alt])); } });
  wps.push([base[0], base[1], 40]);
  const m = {id: C.uid('mis'), nombre, tipo, vehiculo, zonas, alt, vel, overlap, wps, creada: C.now(), prog: {activa: false, hora: '08:00', dias: [1, 2, 3, 4, 5, 6, 7]}};
  Object.assign(m, this.estimate(m)); return m; },
 point(pos, nombre, tipo = 'Identificación') { const D = C.db.data, dk = D.docks[0]; const [x, y] = C.geo.ll2utm(pos[0], pos[1]); const ring = [];
  for (let k = 0; k <= 8; k++) { const a = k / 8 * 2 * Math.PI; ring.push([...C.geo.utm2ll(x + 6 * Math.cos(a), y + 6 * Math.sin(a)), tipo === 'Arreo' ? 15 : 5]); }
  const m = {id: C.uid('mis'), nombre, tipo, vehiculo: 'uas_pa01', zonas: [], alt: tipo === 'Arreo' ? 15 : 5, vel: 6, wps: [[dk.lon, dk.lat, 40], [pos[0], pos[1], 30], ...ring, [dk.lon, dk.lat, 40]], creada: C.now(), temporal: true, prog: {activa: false}};
  Object.assign(m, this.estimate(m)); C.db.data.misiones.push(m); C.db.touch(); return m; },
 estimate(m, M = C.uasModel, wind = C.sim.meteo.viento) { let dist = 0, climb = 0; const isU = (m.vehiculo || '').startsWith('uas');
  for (let i = 1; i < m.wps.length; i++) { const a = m.wps[i - 1], b = m.wps[i]; dist += C.geo.dist(a, b); const za = (C.geo.z(a[0], a[1]) || 0) + (a[2] || 0), zb = (C.geo.z(b[0], b[1]) || 0) + (b[2] || 0); climb += Math.max(0, zb - za); }
  if (!isU) { const v = 1.2, t = dist / v; return {dist_m: Math.round(dist), dur_s: Math.round(t), energia_wh: Math.round(550 * t / 3600), ciclos: 1, ascenso_m: Math.round(climb)}; }
  const turns = m.wps.length; const t = dist / m.vel + turns * 3 + 60; const P = C.energy.power(m.vel, M, wind); const Ec = M.mtow * 9.81 * climb / 3600 / .6;
  const E = P * t / 3600 + Ec + C.energy.hover(M) * 90 / 3600; const cyc = Math.ceil(E / C.energy.usableWh(M));
  return {dist_m: Math.round(dist), dur_s: Math.round(t), energia_wh: Math.round(E), ciclos: cyc, ascenso_m: Math.round(climb), potencia_w: Math.round(P)}; },
 defaults() { const D = C.db.data; const pr = D.zonas.filter(z => z.tipo === 'Prado / pasto').map(z => z.id);
  D.misiones.push(this.build({nombre: 'Ronda de vigilancia matinal (todas las fincas)', tipo: 'Vigilancia', zonas: pr, alt: 50, vel: 9}));
  D.misiones.push(this.build({nombre: 'Inspección de cercas y portillas', tipo: 'Inspección de cercas', zonas: pr, alt: 15, vel: 5}));
  D.misiones.push(this.build({nombre: 'Recuento Cavillas (7/133)', tipo: 'Vigilancia', zonas: [pr[1]], alt: 40, vel: 7}));
  D.misiones.push(this.build({nombre: 'Patrulla terrestre Cavillas', tipo: 'Vigilancia', zonas: [pr[1]], alt: 0, vel: 1.2, overlap: .1, vehiculo: 'ugv_c1'}));
  D.misiones[0].prog = {activa: true, hora: '07:30', dias: [1, 2, 3, 4, 5, 6, 7]}; D.misiones[1].prog = {activa: true, hora: '17:00', dias: [1, 4]}; },
 exportPlan(m) { const items = m.wps.map((w, i) => ({type: 'SimpleItem', autoContinue: true, command: i === 0 ? 22 : 16, doJumpId: i + 1, frame: 10, params: [0, 0, 0, null, w[1], w[0], w[2]], AMSLAltAboveTerrain: null, Altitude: w[2], AltitudeMode: 3}));
  const dk = C.db.data.docks[0]; items.push({type: 'SimpleItem', autoContinue: true, command: 20, doJumpId: items.length + 1, frame: 2, params: [0, 0, 0, 0, 0, 0, 0]});
  return JSON.stringify({fileType: 'Plan', version: 1, groundStation: 'CUEVA', mission: {version: 2, firmwareType: 3, vehicleType: 2, cruiseSpeed: m.vel, hoverSpeed: m.vel, plannedHomePosition: [dk.lat, dk.lon, dk.cota || 448], items},
   geoFence: {version: 2, circles: [], polygons: C.db.data.zonas.filter(z => z.tipo === 'Prado / pasto').map(z => ({inclusion: true, version: 1, polygon: (z.geom.type === 'Polygon' ? z.geom.coordinates : z.geom.coordinates[0])[0].map(p => [p[1], p[0]])}))}, rallyPoints: {version: 2, points: [[dk.lat, dk.lon, 40]]}}, null, 1); },
 exportWaypoints(m) { const dk = C.db.data.docks[0]; return 'QGC WPL 110\n' + `0\t1\t0\t16\t0\t0\t0\t0\t${dk.lat}\t${dk.lon}\t${dk.cota || 448}\t1\n` + m.wps.map((w, i) => `${i + 1}\t0\t10\t${i === 0 ? 22 : 16}\t0\t0\t0\t0\t${w[1].toFixed(7)}\t${w[0].toFixed(7)}\t${w[2]}\t1`).join('\n') + `\n${m.wps.length + 1}\t0\t2\t20\t0\t0\t0\t0\t0\t0\t0\t1\n`; },

 schedule() { const D = C.db.data, now = new Date(); const hhmm = now.toTimeString().slice(0, 5), dow = now.getDay() || 7;
  D.misiones.forEach(m => { if (!m.prog?.activa || m.prog.hora !== hhmm || !m.prog.dias.includes(dow) || m._lastRun === C.today() + hhmm) return; m._lastRun = C.today() + hhmm;
   const v = m.vehiculo.startsWith('uas') ? C.db.get('drones', m.vehiculo) : C.db.get('robots', m.vehiculo); if (v && !v.mision) C.sim.launch(v.id, m.id); }); },
};
setInterval(() => C.db.data && C.planner.schedule(), 20000);

C.register('rutas', {
 render(el, arg) { const D = C.db.data; let sel = C.db.get('misiones', arg) || D.misiones.find(m => !m.temporal) || D.misiones[0];
  el.innerHTML = `<h1 class="pg">Rondas</h1><div class="pgsub">Rondas del Pastor aéreo y del Corzo: barrido de cada prado por pasadas, orden de fincas más corto desde el box, altura constante sobre el terreno y estimación de cargas de batería. Exporta a los programas de vuelo habituales.</div>
  <div class="split"><div><div id="rm" class="map tall"></div></div><div class="grid" style="align-content:start">
   <div class="card"><h3>Misiones<span class="sp"></span><button class="btn s p" id="bNew">＋ Nueva</button></h3><div class="list" id="ml"></div></div>
   <div class="card" id="det"></div></div></div>`;
  this.mm = C.miniMap(C.$('#rm')); const lay = this.mm.misLayer;
  const show = m => { sel = m; lay.clearLayers(); if (!m) return; L.polyline(m.wps.map(w => [w[1], w[0]]), {color: m.vehiculo.startsWith('ugv') ? '#4aa3ff' : '#f2b632', weight: 2, dashArray: '6 5'}).addTo(lay);
   m.wps.forEach((w, i) => { if (i % Math.max(1, (m.wps.length / 30) | 0) === 0) L.circleMarker([w[1], w[0]], {radius: 3, color: '#f2b632', fillOpacity: 1}).bindTooltip(`WP${i} · ${w[2]} m AGL`).addTo(lay); });
   const e = C.planner.estimate(m); const M = C.uasModel; const isU = m.vehiculo.startsWith('uas'); const veh = vehDe(m);
   const pct = isU ? Math.min(100, Math.round(e.energia_wh / C.energy.usableWh(M) * 100)) : Math.min(100, Math.round(e.energia_wh / ((C.VEH?.[m.vehiculo]?.cap) || 1600) * 100));
   C.$('#det').innerHTML = `<h3>${C.esc(m.nombre)}</h3><table class="t">${[['Tipo', m.tipo], ['Vehículo', veh?.nombre || (isU ? 'Pastor aéreo' : 'Corzo')], ['Puntos de paso', m.wps.length], ['Distancia', C.fmt(e.dist_m) + ' m'], ['Duración', C.fmt(e.dur_s / 60, 1) + ' min'], ['Altura', isU ? m.alt + ' m sobre el terreno' : 'suelo'], ['Ascenso acumulado', e.ascenso_m + ' m'],
    ['Batería estimada', e.ciclos > 1 ? `${e.ciclos} cargas (relevo de batería en el box)` : `≈ ${pct} % de una carga`], ['Viento considerado', C.fmt(C.sim.meteo.viento, 1) + ' m/s'], ['Programación', m.prog?.activa ? `${m.prog.hora} · días ${m.prog.dias.join(',')}` : 'manual']].map(([k, v]) => `<tr><td class="muted">${k}</td><td>${C.esc(v)}</td></tr>`).join('')}</table>
    <div class="row" style="margin-top:10px"><button class="btn p" id="bGo">▶ Lanzar</button><button class="btn" id="bProg">⏱ Programar</button><button class="btn" id="b3d">Ver en 3D</button><button class="btn" id="bPlan">⬇ .plan QGC</button><button class="btn" id="bWp">⬇ .waypoints</button><button class="btn" id="bJs">⬇ JSON</button><button class="btn d" id="bDel">Eliminar</button></div>
    <div class="small muted" style="margin-top:8px">Antes del despegue: comprobación meteo (viento ≤ ${D.docks[0].viento_max} m/s), batería, seguro, geocerca de fincas + zonas ENAIRE, Remote ID. Vuelos fuera del alcance visual solo con autorización de AESA.</div>`;
   C.$('#bGo').onclick = () => { const v = veh; if (!v) { C.toast('Vehículo no disponible', 'w'); return; } if (v.mision) { C.toast('Vehículo ocupado', 'w'); return; } if (C.sim.launch(v.id, m.id)) C.toast('Misión lanzada', 'ok'); };
   C.$('#bProg').onclick = () => this.prog(m); C.$('#b3d').onclick = () => { C.World?.showPath?.(m.wps, isU ? 0xf5b83d : 0x4aa3ff); C.go('gemelo', (isU ? 'dron/' : 'robot/') + (veh?.id || m.vehiculo)); };
   C.$('#bPlan').onclick = () => C.download(m.nombre.replace(/\W+/g, '_') + '.plan', C.planner.exportPlan(m)); C.$('#bWp').onclick = () => C.download(m.nombre.replace(/\W+/g, '_') + '.waypoints', C.planner.exportWaypoints(m), 'text/plain');
   C.$('#bJs').onclick = () => C.download(m.nombre.replace(/\W+/g, '_') + '.json', JSON.stringify(m, null, 1));
   C.$('#bDel').onclick = () => { if (confirm('¿Eliminar misión?')) { C.db.remove('misiones', m.id); C.render(); } }; list(); };
  const vehDe = m => (m.vehiculo || '').startsWith('uas') ? (C.db.get('drones', m.vehiculo) || D.drones[0]) : (C.db.get('robots', m.vehiculo) || D.robots[0]);
  const list = () => C.$('#ml').innerHTML = D.misiones.filter(m => !m.temporal).map(m => `<div class="li" style="cursor:pointer;${m === sel ? 'border-color:var(--acc)' : ''}" data-id="${m.id}"><div class="tx"><b>${C.esc(m.nombre)}</b><span>${m.tipo} · ${C.fmt(m.dist_m)} m · ${C.fmt(m.dur_s / 60, 0)} min · ${m.ciclos} carga(s)${m.prog?.activa ? ' · ⏱ ' + m.prog.hora : ''}</span></div><span class="tag ${m.vehiculo.startsWith('uas') ? 'w' : 'i'}">${m.vehiculo.startsWith('uas') ? 'dron' : 'robot'}</span></div>`).join('');
  C.$('#ml').onclick = e => { const d = e.target.closest('[data-id]'); if (d) show(C.db.get('misiones', d.dataset.id)); };
  C.$('#bNew').onclick = () => this.nueva(); show(sel); },
 nueva() { const D = C.db.data; const f = C.form([{k: 'nombre', t: 'Nombre', req: 1}, {k: 'tipo', t: 'Tipo', type: 'select', req: 1, opts: ['Vigilancia', 'Identificación', 'Inspección de cercas', 'Búsqueda'], def: 'Vigilancia'},
  {k: 'vehiculo', t: 'Vehículo', type: 'select', req: 1, opts: () => [...D.drones, ...D.robots].map(v => [v.id, v.nombre]), def: 'uas_pa01'},
  {k: 'zonas', t: 'Zonas', type: 'multi', opts: D.zonas.filter(z => z.tipo === 'Prado / pasto').map(z => [z.id, z.nombre]), w: 1}, {k: 'alt', t: 'Altura AGL (m)', type: 'number', def: 50, help: 'Vigilancia 40–60 · lectura de crotales 4–6 · arreo 10–20'},
  {k: 'vel', t: 'Velocidad (m/s)', type: 'number', def: 8, step: '0.5'}, {k: 'overlap', t: 'Solape entre pasadas (0–0,6)', type: 'number', def: .2, step: '0.05'}]);
  C.modal('Nueva misión', f, [{label: 'Cancelar'}, {label: 'Generar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; if (!v.zonas.length) { C.toast('Seleccione al menos una zona', 'w'); return false; }
   if (v.vehiculo.startsWith('ugv')) { v.alt = 0; v.vel = 1.2; } const m = C.planner.build(v); C.db.data.misiones.push(m); C.db.touch(); C.go('rutas', m.id); C.render(); }}]); },
 prog(m) { const f = C.form([{k: 'activa', t: 'Programación activa', type: 'check'}, {k: 'hora', t: 'Hora', type: 'time'}, {k: 'dias', t: 'Días', type: 'multi', opts: [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado'], [7, 'Domingo']]}], {...m.prog, dias: (m.prog?.dias || []).map(String)});
  C.modal('Programar ronda', f, [{label: 'Cancelar'}, {label: 'Guardar', cls: 'p', fn: () => { const v = f.read(); m.prog = {activa: v.activa, hora: v.hora, dias: v.dias.map(Number)}; C.db.touch(); C.render(); }}]); },
 destroy() { this.mm?.destroy(); this.mm = null; },
});
