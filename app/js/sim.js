'use strict';
C.sim = {
 on: true, speed: 10, timer: null, last: Date.now(), meteo: {viento: 5, racha: 7, dir: 250, temp: 11, hr: 86, lluvia: 0, presion: 1016, visib: 10},
 series: {viento: [], temp: [], lecturas: [], bat: []}, lastSeries: 0, manual: {vx: 0, vy: 0, vz: 0},

 start() { if (this.timer) return; this.last = Date.now(); this.timer = setInterval(() => this.tick(), 1000); },
 stop() { clearInterval(this.timer); this.timer = null; },

 tick() {
  if (!this.on) return; const D = C.db.data; const now = Date.now(); const dt = Math.min(5, (now - this.last) / 1000) * this.speed; this.last = now;
  this.meteoStep(dt); this.animalsStep(D, dt); this.vehiclesStep(D, dt); this.nodesStep(D, dt); this.rules(D);

  try { C.alim?.tick?.(dt); } catch (e) { console.error('alim.tick', e); }
  if (!this._lr || now - this._lr > 3000) { this._lr = now; try { C.clima?.reglas?.(); } catch (e) { console.error('clima.reglas', e); } try { C.alim?.reglas?.(); } catch (e) { console.error('alim.reglas', e); } }
  if (now - this.lastSeries > 5000) { this.lastSeries = now; const s = this.series; const push = (a, v) => { a.push(v); if (a.length > 120) a.shift(); };
   push(s.viento, this.meteo.viento); push(s.temp, this.meteo.temp); push(s.bat, D.drones[0]?.bat ?? 0); push(s.lecturas, D.lecturas.filter(l => now - new Date(l.t) < 3.6e6).length); }
  C.bus.emit('tick'); C.db.touchQuiet();
 },

 meteoStep(dt) { const m = this.meteo;

  if (C.clima?.simMeteo && !(m._ovr > Date.now())) { if (!this._mr || Date.now() - this._mr > 30000) { this._mr = Date.now(); try { this.real = C.clima.simMeteo(); } catch (e) { this.real = null; } }
   const r = this.real; if (r) { m.viento = C.clamp((r.viento ?? m.viento) * (1 + (Math.random() - .5) * .15), 0, 30); m.racha = Math.max(m.viento, (r.racha ?? m.viento * 1.4) * (1 + (Math.random() - .5) * .1)); m.dir = r.dir ?? m.dir;
    m.temp = r.temp ?? m.temp; m.hr = r.hr ?? m.hr; m.lluvia = +(r.lluvia ?? 0).toFixed(1); m.presion = r.presion ?? m.presion; m.visib = r.visib ?? m.visib; m.rad = r.rad; m.nubes = r.nubes; m.real = true; return; } }
  m.real = false; m.viento = C.clamp(m.viento + (Math.random() - .5) * .25 * Math.sqrt(dt), 0.5, 18); m.racha = m.viento * C.rnd(1.2, 1.5);
  m.dir = (m.dir + (Math.random() - .5) * 2 + 360) % 360; m.temp = C.clamp(m.temp + (Math.random() - .5) * .03 * Math.sqrt(dt), 2, 24);
  if (Math.random() < .002 * dt) m.lluvia = m.lluvia ? 0 : +(C.rnd(0.2, 3)).toFixed(1); m.hr = C.clamp(m.hr + (Math.random() - .5) * .2, 60, 99); },


 animalsStep(D, dt) {
  D.animales.forEach(a => { if (a.estado === 'baja' || !a.pos) return; const z = C.db.get('zonas', a.zona); if (!z || !z.geom) return;
   if (a.huido) {
    return; }
   a.hdg += (Math.random() - .5) * .9; const v = (a.inmovil ? 0 : 0.06 * a.act) * dt;
   const [x, y] = C.geo.ll2utm(a.pos[0], a.pos[1]); const nx = x + Math.cos(a.hdg) * v, ny = y + Math.sin(a.hdg) * v; const np = C.geo.utm2ll(nx, ny);
   if (C.geo.inGeom(np, z.geom)) a.pos = np; else a.hdg += Math.PI * C.rnd(.6, 1.4);

   if (Math.random() < 0.00045 * dt && z.tipo === 'Prado / pasto') { const p = D.pasos.find(p => p.hacia === z.id); if (p) this.ingestRead({tag: a.eid_lf, tipo: 'LF', lector: p.lector, paso: p.id, sentido: C.pick(['A→B', 'B→A'])}); }

   if (!a.inmovil && Math.random() < 0.000015 * dt) { a.inmovil = Date.now(); }
   else if (a.inmovil && Math.random() < 0.0008 * dt) { a.inmovil = 0; }
   if (!a.huido && z.geocerca && Math.random() < 0.000001 * dt) { const [hx, hy] = C.geo.ll2utm(a.pos[0], a.pos[1]); let p2 = a.pos; for (let k = 0; k < 40; k++) { const c = C.geo.utm2ll(hx + C.rnd(-60, 60), hy + C.rnd(-60, 60)); if (!C.geo.inGeom(c, z.geom)) { p2 = c; break; } } a.pos = p2; a.huido = Date.now(); }
  });
 },


 ingestRead({tag, tipo, lector, paso, sentido, rssi}) { const D = C.db.data; const a = D.animales.find(x => x.eid_lf === tag || x.epc_uhf === tag);
  const L = C.db.get('lectores', lector); const r = {t: C.now(), tag, tipo, lector, paso, sentido, rssi: rssi ?? Math.round(C.rnd(-68, -42)), animal: a?.id || null};
  D.lecturas.unshift(r); if (D.lecturas.length > 1500) D.lecturas.length = 1500; if (L) L.lecturas = (L.lecturas || 0) + 1;
  if (paso) { const p = C.db.get('pasos', paso); if (p) p.cruces = (p.cruces || 0) + 1; }
  if (a) { a.ultima_lectura = {t: r.t, por: L?.nombre || lector}; if (a.huido && tipo !== 'LF') {   } }
  else C.event('rfid', `Etiqueta desconocida ${tag} en ${L?.nombre || lector}`, 'w');
  C.bus.emit('read', r); return r; },


 vehiclesStep(D, dt) {
  [...D.drones.map(v => ['uas', v]), ...D.robots.map(v => ['ugv', v])].forEach(([kind, v]) => {
   const m = v.mision ? C.db.get('misiones', v.mision) : null; const dock = C.db.get('docks', v.dock);
   const pf = C.VEH[v.id] || {}; const P = kind === 'uas' ? {hover: 2285, cruise: 2010, idle: 0, cap: 1875} : {hover: 0, cruise: pf.P || 550, idle: 40, cap: pf.cap || 3840};
   if (v.estado === 'Teleoperación' && kind === 'uas') { const sp = 8, [x, y] = C.geo.ll2utm(v.pos[0], v.pos[1]); const mm = this.manual;
    v.pos = C.geo.utm2ll(x + mm.vx * sp * dt / this.speed, y + mm.vy * sp * dt / this.speed); v.alt = C.clamp((v.alt || 30) + mm.vz * 2 * dt / this.speed, 3, 120);
    v.bat = Math.max(0, v.bat - P.hover * (dt / this.speed) / 3600 / P.cap * 100 * this.speed); this.uasSense(D, v); if (v.bat < 25) { v.estado = 'Regreso a base'; C.event('uas', `${v.nombre}: batería 25 % → RTL automático`, 'w'); } return; }
   if (m && (v.estado === 'En vuelo' || v.estado === 'En ruta' || v.estado === 'Regreso a base')) {
    const target = v.estado === 'Regreso a base' ? [dock.lon, dock.lat, kind === 'uas' ? 40 : 0] : m.wps[v.wp || 0];
    if (!target) { v.estado = 'Regreso a base'; return; }
    const [x, y] = C.geo.ll2utm(v.pos[0], v.pos[1]), [tx, ty] = C.geo.ll2utm(target[0], target[1]); const dd = Math.hypot(tx - x, ty - y);
    const sp = (kind === 'uas' ? (m.vel || 8) : (pf.v || 1.2)) * dt; const ground = C.geo.z(v.pos[0], v.pos[1]) || 0;
    if (kind === 'uas') { const tAlt = target[2] ?? m.alt ?? 40; v.alt += C.clamp(tAlt - v.alt, -3 * dt, 3 * dt); v.amsl = ground + v.alt; }
    if (dd <= sp) { v.pos = [target[0], target[1]]; if (v.estado === 'Regreso a base') { this.land(D, v, m); return; } v.wp = (v.wp || 0) + 1; if (v.wp >= m.wps.length) { v.estado = 'Regreso a base'; C.event(kind, `${v.nombre}: misión «${m.nombre}» completada → regreso`, 'ok'); } }
    else { v.pos = C.geo.utm2ll(x + (tx - x) / dd * sp, y + (ty - y) / dd * sp); v.hdg = Math.atan2(ty - y, tx - x); }
    const w = kind === 'uas' ? (v.alt < 8 ? P.hover : P.cruise) * (1 + this.meteo.viento / 30) : P.cruise; v.bat = Math.max(0, v.bat - w * (dt) / 3600 / P.cap * 100);
    v.horas = (v.horas || 0) + dt / 3600; v.dist = (v.dist || 0) + Math.min(dd, sp);
    if (kind === 'uas') this.uasSense(D, v, m); else this.ugvSense(D, v);
    if (v.bat < 22 && v.estado !== 'Regreso a base') { v.estado = 'Regreso a base'; C.event(kind, `${v.nombre}: reserva de batería → regreso a base`, 'w'); }
    if (kind === 'uas' && this.meteo.racha > 16 && v.estado !== 'Regreso a base') { v.estado = 'Regreso a base'; C.event('uas', `${v.nombre}: racha ${this.meteo.racha.toFixed(1)} m/s → regreso preventivo`, 'w'); }
   } else if ((v.estado || '').includes('cargando')) { v.bat = Math.min(100, v.bat + 100 / (2.2 * 3600) * dt * (kind === 'uas' ? 1 : .7)); if (v.bat >= 99.5) { v.estado = kind === 'uas' ? 'En base · lista' : 'En base'; } }
  });
 },
 land(D, v, m) { v.estado = 'En base · cargando'; v.alt = 0; v.mision = null; v.wp = 0;
  const dock = C.db.get('docks', v.dock); if (dock) dock.estado = 'Cerrada'; if (m) { m.ultima = C.now(); m.ejecuciones = (m.ejecuciones || 0) + 1; }

  (D.vuelos ||= []).unshift({id: C.uid('vlo'), t: C.now(), vehiculo: v.id, mision: m?.nombre || '—', tipo: m?.tipo, dist_m: Math.round(v.dist || 0), bat_usada: Math.round((v._bat0 ?? 100) - v.bat), viento: +C.sim.meteo.viento.toFixed(1), vel: m?.vel, alt: m?.alt, origen: 'gemelo'});
  v.dist = 0; if (D.vuelos.length > 500) D.vuelos.length = 500;
  if (m?.temporal) D.misiones = D.misiones.filter(x => x.id !== m.id);
  C.event(D.drones.includes(v) ? 'uas' : 'ugv', `${v.nombre}: aterrizado en ${dock?.nombre || 'base'} · carga iniciada`, 'ok'); },
 uasSense(D, v, m) { const foot = Math.max(4, (v.alt || 40) * 0.9); const uhf = v.alt <= 7 ? 5.5 : 0;
  D.animales.forEach(a => { if (!a.pos || a.estado === 'baja') return; const d = C.geo.dist(a.pos, v.pos);
   if (uhf && d < uhf && a.epc_uhf && (!a._lastAir || Date.now() - a._lastAir > 60000)) { a._lastAir = Date.now(); this.ingestRead({tag: a.epc_uhf, tipo: 'UHF', lector: 'r1_dron', rssi: Math.round(-70 + (uhf - d) * 4)}); }
   if (d < foot && (!a._lastSeen || Date.now() - a._lastSeen > 120000)) { a._lastSeen = Date.now(); a.visto = {t: C.now(), por: v.nombre, conf: +(C.rnd(.82, .98)).toFixed(2)};
    if (a.huido) { C.event('uas', `${v.nombre} ha localizado a ${a.nombre || a.crotal} fuera de su zona (IA visual ${Math.round(a.visto.conf * 100)} %)`, 'i'); }
    if (a.inmovil) { C.event('uas', `${v.nombre}: ${a.nombre || a.crotal} tumbada/inmóvil · imagen térmica adjunta para revisión`, 'w'); } } });
  if (m && m.tipo === 'Arreo') D.animales.filter(a => a.huido && C.geo.dist(a.pos, v.pos) < 25).forEach(a => { const z = C.db.get('zonas', a.zona); a.pos = C.geo.randomIn(z.geom); a.huido = 0; C.event('uas', `${a.nombre || a.crotal} reconducida a ${z.nombre} por arreo aéreo`, 'ok'); });
 },
 ugvSense(D, v) { D.animales.forEach(a => { if (!a.pos) return; const d = C.geo.dist(a.pos, v.pos);
  if (d < 6 && (!a._lastGnd || Date.now() - a._lastGnd > 60000)) { a._lastGnd = Date.now(); this.ingestRead({tag: a.epc_uhf, tipo: 'UHF', lector: 'r1_robot'}); }
  if (a.huido && d < 20) { const z = C.db.get('zonas', a.zona); a.pos = C.geo.randomIn(z.geom); a.huido = 0; C.event('ugv', `${v.nombre} reconduce a ${a.nombre || a.crotal} a ${z.nombre}`, 'ok'); } }); },

 launch(vehId, misId) { const D = C.db.data; const v = C.db.get('drones', vehId) || C.db.get('robots', vehId); const m = C.db.get('misiones', misId); if (!v || !m) return false;
  const isUas = D.drones.includes(v); const dock = C.db.get('docks', v.dock);
  if (isUas) { const chk = this.preflight(v); if (chk.block.length) { C.toast('Despegue bloqueado: ' + chk.block.join(' · '), 'b'); C.event('uas', `Despegue bloqueado: ${chk.block.join(', ')}`, 'b'); return false; } if (dock) dock.estado = 'Techo abierto'; }
  if (v.bat < 60) { C.toast(`${v.nombre}: batería ${Math.round(v.bat)} % insuficiente`, 'w'); return false; }
  v.mision = m.id; v.wp = 0; v._bat0 = v.bat; v.dist = 0; v.estado = isUas ? 'En vuelo' : 'En ruta'; v.pos = [dock.lon, dock.lat]; v.alt = 0;
  C.event(isUas ? 'uas' : 'ugv', `${v.nombre}: inicio de misión «${m.nombre}»`, 'i'); C.audit('lanzamiento', isUas ? 'drones' : 'robots', v.id, m.nombre); C.db.touch(); return true; },
 preflight(v) { const D = C.db.data, m = this.meteo, dock = C.db.get('docks', v.dock); const block = [], warn = [];
  if (m.viento > (dock?.viento_max || 12)) block.push(`viento ${m.viento.toFixed(1)} m/s > ${dock?.viento_max || 12}`);
  if (m.lluvia > 2.5) block.push(`lluvia ${m.lluvia} mm/h`); if (m.visib < 1) block.push('visibilidad');
  if (m.racha > 15) block.push(`racha ${m.racha.toFixed(1)} m/s > 15`);
  try { (C.clima?.riesgos?.(1) || []).filter(r => r.nivel >= 2 && /tormenta|niebla|viento/i.test(r.id + ' ' + r.titulo) && new Date(r.desde) <= new Date()).forEach(r => block.push(`${r.titulo} (${r.etiqueta || 'riesgo'})`)); } catch (e) {}
  if (!v.n_operador) warn.push('Nº operador AESA sin registrar'); if (!D.drones[0]?.paracaidas) warn.push('sin paracaídas (M2)');
  if (v.bat < 60) block.push('batería < 60 %'); if (C.daysBetween(C.today(), v.seguro_vto) < 0) block.push('seguro vencido');
  return {block, warn}; },


 nodesStep(D, dt) { D.neuronas.forEach(n => { if (n.offline) return; if (Math.random() < .3) n.latido = C.now();
  if (n.alim?.startsWith('Solar')) n.bat = C.clamp((n.bat ?? 90) + (Math.random() - .52) * .02 * dt, 5, 100);
  if (n.funcion?.startsWith('Abrevadero')) { n.nivel = C.clamp((n.nivel ?? 80) - .004 * dt * (1 + D.animales.filter(a => a.zona === n.zona).length / 6), 0, 100); if (n.nivel < 20 && Math.random() < .02) { n.nivel = 95; C.event('nodo', `${n.nombre}: boya de llenado reabierta (nivel 95 %)`, 'i'); } } });
  if (Math.random() < .00002 * dt) { const n = C.pick(D.neuronas.filter(x => x.funcion === 'Control de paso')); if (n) { n.offline = true; n.latido = new Date(Date.now() - 3 * 3.6e6).toISOString(); } }

  D.zonas.forEach(z => { if (z.biomasa == null) return; const n = D.animales.filter(a => a.zona === z.id && a.estado !== 'baja').length; z.biomasa = C.clamp(z.biomasa + (0.0009 - n * 0.00035 / Math.max(1, z.sup_m2 / 1e4)) * dt, 0, 100); });
 },


 rules(D) { const now = Date.now(); const al = (key, txt, sev, ref) => C.alert(key, txt, sev, ref);
  D.animales.forEach(a => { if (a.estado === 'baja') return; const nm = a.nombre || a.crotal || 'Ternero';
   if (a.huido) al('geo_' + a.id, `${nm} fuera de su prado (${C.cercas?.zc ? C.cercas.zc(a.zona) : C.db.get('zonas', a.zona)?.nombre}): la posición de su clip queda fuera del linde`, 'b', a.id);
   if (a.inmovil && now - a.inmovil > 15 * 60 * 1000 / this.speed * 6) al('inm_' + a.id, `${nm} inmóvil de forma prolongada · revisar (parto / cojera / enfermedad)`, 'w', a.id);

   if (a.pendiente_identificar) { const d = C.daysBetween(a.fnac); al('idn_' + a.id, `Ternero sin identificar · día ${d} de 20 (RD 787/2023) · al crotalarlo, ponle también su clip`, d >= 15 ? 'b' : 'w', a.id); } });
  D.neuronas.forEach(n => { const m = (now - new Date(n.latido || 0)) / 6e4; if (m > 120) al('off_' + n.id, `${n.nombre} sin conexión desde ${C.ago(n.latido)}`, 'b', n.id);
   if (n.bat != null && n.bat < 20) al('bat_' + n.id, `${n.nombre}: energía ${Math.round(n.bat)} %`, 'w', n.id);
   if (n.nivel != null && n.nivel < 25) al('agu_' + n.id, `${n.nombre}: abrevadero al ${Math.round(n.nivel)} %`, 'w', n.id); });
  D.inventario.forEach(i => { if (i.stock < i.min) al('stk_' + i.id, `Stock bajo: ${i.nombre} (${i.stock} ${i.ud})`, 'w', i.id); });
  D.maquinaria.forEach(m => { if (m.mant && C.daysBetween(C.today(), m.mant) < 0) al('man_' + m.id, `Mantenimiento vencido: ${m.nombre}`, 'w', m.id); });
  D.zonas.forEach(z => { if (z.biomasa != null && z.biomasa < 30) al('pas_' + z.id, `${z.nombre}: pasto bajo (${Math.round(z.biomasa)} %) · planificar rotación`, 'w', z.id); });
  const v = this.meteo; if (v.racha > (D.docks[0]?.viento_max || 12)) al('met_viento', `Rachas de ${v.racha.toFixed(1)} m/s · vuelos bloqueados`, 'w', 'meteo');

  D.alertas.forEach(x => { if (x.estado !== 'abierta') return; const id = x.ref, k = x.key;
   const ok = k.startsWith('geo_') ? !C.db.get('animales', id)?.huido : k.startsWith('inm_') ? !C.db.get('animales', id)?.inmovil : k.startsWith('off_') ? (now - new Date(C.db.get('neuronas', id)?.latido || 0)) / 6e4 < 120 :
    k.startsWith('lec_') ? true : k.startsWith('agu_') ? (C.db.get('neuronas', id)?.nivel ?? 100) >= 25 : k.startsWith('stk_') ? (C.db.get('inventario', id)?.stock ?? 1e9) >= (C.db.get('inventario', id)?.min ?? 0) : k.startsWith('idn_') ? !C.db.get('animales', id)?.pendiente_identificar :
    k === 'met_viento' ? v.racha <= (D.docks[0]?.viento_max || 12) : k.startsWith('pas_') ? (C.db.get('zonas', id)?.biomasa ?? 100) >= 30 : false;
   if (ok) { x.estado = 'resuelta'; x.cerrada = C.now(); } });
 },
};


C.VEH = {ugv_c1: {v: 1.2, P: 420, cap: 1600, pend: 26, tipo: 'Corzo'}};

C.vueloApto = () => { const v = C.db.data.drones[0]; try { return C.sim.preflight({...v, bat: 100, seguro_vto: v.seguro_vto || C.addDays(C.today(), 1)}).block.length === 0; } catch (e) { return false; } };
C.event = (cat, txt, sev = 'i') => { const D = C.db.data; D.eventos.unshift({t: C.now(), cat, txt, sev}); if (D.eventos.length > 600) D.eventos.length = 600; C.bus.emit('event'); };
C.alert = (key, txt, sev, ref) => { const D = C.db.data; const ex = D.alertas.find(a => a.key === key && a.estado === 'abierta'); if (ex) { ex.txt = txt; ex.sev = sev; return ex; }
 const a = {id: C.uid('al'), key, txt, sev, ref, t: C.now(), estado: 'abierta'}; D.alertas.unshift(a); if (D.alertas.length > 400) D.alertas.length = 400;
 C.event('alerta', txt, sev); if (sev === 'b') C.toast('⚠ ' + C.esc(txt), 'b'); return a; };
C.db.touchQuiet = function () { clearTimeout(this._tq); this._tq = setTimeout(() => this.save(), 3000); };
