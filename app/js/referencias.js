'use strict';
C.ref = {
 hist: {}, last: Date.now(), lastFix: {},
 relesOperativos() { return C.db.data.neuronas.some(n => n.funcion?.startsWith('Relé') && n.prc?.estado === 'Operativo'); },
 slopeAt(lon, lat) { const [x, y] = C.geo.ll2utm(lon, lat), z = (dx, dy) => { const p = C.geo.utm2ll(x + dx, y + dy); return C.geo.z(p[0], p[1]) ?? 0; };
  return Math.hypot((z(10, 0) - z(-10, 0)) / 20, (z(0, 10) - z(0, -10)) / 20) * 100; },

 nombre(ref) { const p = C.db.get('pasos', ref); if (p) return 'Referencia del ' + (C.cercas?.zc ? 'paso · ' + C.cercas.zc(p.hacia) : p.nombre); const n = C.db.get('neuronas', ref); return n ? 'Repetidor ' + String(n.id).replace(/\D/g, '') : ref; },
 prcs() { const D = C.db.data; return [...D.pasos.map(p => ({ref: p.id, prc: p.prc, lon: p.lon, lat: p.lat, tipo: 'paso'})), ...D.neuronas.filter(n => n.prc).map(n => ({ref: n.id, prc: n.prc, lon: n.lon, lat: n.lat, tipo: 'neurona'}))]; },
 update() { const D = C.db.data, now = Date.now(), dt = Math.min(5, (now - this.last) / 1000) * (C.sim.speed || 1); this.last = now; const T = window.CUEVA_T2; const P = this.prcs();
  const fix = (v, p, metodo, err) => { v.loc.err_m = Math.min(v.loc.err_m, err); v.loc.fuente = `${metodo} ${p.prc.id}`; const k = v.id + p.ref; if (!this.lastFix[k] || now - this.lastFix[k] > 45000) { this.lastFix[k] = now; v.loc.ultimo_fix = {ref: p.ref, metodo, t: C.now()}; C.World?.flashFix([p.lon, p.lat], v.id, metodo === 'Fiducial' ? 0x2dd4bf : 0xa78bfa); C.event('ref', `${v.nombre}: posición corregida (${metodo}) en ${this.nombre(p.ref)} (σ ${C.fmt(err * 100, 0)} cm)`, 'i');
    if (p.prc.pendienteVerif) { p.prc.ultima_verificacion = C.now(); p.prc.estado = 'Operativo'; p.prc.pendienteVerif = false; C.toast(`${this.nombre(p.ref)} verificada por ${v.nombre}: diana legible, desviación < 3 cm`, 'ok'); C.audit('verificación PRC', 'pasos', p.ref); } } };
  D.drones.forEach(v => { v.loc ||= {err_m: .03, fuente: 'RTK'}; if (!v.pos) return; const flying = (v.alt || 0) > .5;
   if (!flying) { v.loc.err_m = .02; v.loc.fuente = 'En el box (diana)'; return; }
   const z = D.zonas.find(z => z.tipo === 'Prado / pasto' && C.geo.inGeom(v.pos, z.geom)); const st = z && T?.radio?.por_parcela?.[z.refcat.slice(0, 14)];
   const enlace = this.relesOperativos() || !z || (st && st.dron40.despejado_pct > 50) || C.geo.dist(v.pos, [D.docks[0].lon, D.docks[0].lat]) < 300;
   if (enlace) { v.loc.err_m += (.03 - v.loc.err_m) * Math.min(1, dt * .5); v.loc.fuente = this.relesOperativos() ? 'RTK fijo (vía relé)' : 'RTK fijo (base)'; }
   else { v.loc.err_m = Math.min(2.4, v.loc.err_m + .012 * dt); v.loc.fuente = 'GNSS autónomo (sin enlace de correcciones)'; }
   P.forEach(p => { if ((v.alt || 0) < 45 && C.geo.dist(v.pos, [p.lon, p.lat]) < 25) fix(v, p, 'Fiducial', .05); }); });
  D.robots.forEach(v => { v.loc ||= {err_m: .05, fuente: 'RTK'}; if (!v.pos) return; if (!v.mision) { v.loc.err_m = .03; v.loc.fuente = 'En base (fiducial)'; return; }
   const s = this.slopeAt(v.pos[0], v.pos[1]); if (s > 30) { v.loc.err_m = Math.min(1.2, v.loc.err_m + .01 * dt); v.loc.fuente = `RTK flotante (multitrayecto en ladera ${Math.round(s)} %)`; } else { v.loc.err_m += (.05 - v.loc.err_m) * Math.min(1, dt * .3); v.loc.fuente = 'RTK fijo (NTRIP por LTE)'; }
   P.forEach(p => { const d = C.geo.dist(v.pos, [p.lon, p.lat]); if (d < 8) fix(v, p, 'Fiducial', .03); else if (d < (p.prc.uwb?.alcance_m || 120)) { if (v.loc.err_m > .3) fix(v, p, 'UWB', .3); } }); });
  if (!this._t || now - this._t > 4000) { this._t = now; [...D.drones, ...D.robots].forEach(v => { const h = (this.hist[v.id] ||= []); h.push(+(v.loc?.err_m || 0).toFixed(3)); if (h.length > 150) h.shift(); }); } },
 verify(ref) { const D = C.db.data, p = this.prcs().find(x => x.ref === ref); if (!p) return; p.prc.pendienteVerif = true; const m = C.planner.point([p.lon, p.lat], `Verificación ${p.prc.id}`, 'Identificación'); m.wps = m.wps.map((w, i) => i && i < m.wps.length - 1 ? [w[0], w[1], 18] : w);
  if (C.sim.launch(D.drones[0].id, m.id)) C.toast(`Dron en camino a ${this.nombre(ref)}: lectura de la diana a 18 m de altura`, 'ok'); },

 sendRobotTo(pos, animal) { const D = C.db.data, dk = D.docks.find(d => d.id === 'dck_2') || D.docks[0]; const a = [dk.lon, dk.lat]; const [x1, y1] = C.geo.ll2utm(a[0], a[1]), [x2, y2] = C.geo.ll2utm(pos[0], pos[1]); const n = Math.max(4, Math.round(Math.hypot(x2 - x1, y2 - y1) / 25));
  const wps = Array.from({length: n + 1}, (_, k) => { const p = C.geo.utm2ll(x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n); return [p[0], p[1], 0]; }); const smax = Math.max(...wps.map(w => this.slopeAt(w[0], w[1])));

  const z = D.zonas.find(z => z.geom && C.geo.inGeom(pos, z.geom)); let wet = false; try { const s = z && C.clima?.suelo?.(z.id); wet = !!(s && (s.encharcado || s.riesgo_pisoteo === 'alto' || (s.humedad_rel ?? 0) > .9)); } catch (e) {}
  const cands = D.robots.filter(r => !r.mision && (r.bat ?? 0) > 40).map(r => { const p = C.VEH?.[r.id] || {v: 1.2, pend: 40}; return {r, v: p.v, pend: p.pend - (wet && !/Orugas/.test(p.tipo || '') ? 8 : 0)}; });
  const ok = cands.filter(c => c.pend >= smax + 5).sort((a, b) => b.v - a.v); const pick = ok[0] || cands.sort((a, b) => b.pend - a.pend)[0]; const rob = pick?.r; if (!rob) { C.toast('No hay robot disponible', 'w'); return; }
  const m = {id: C.uid('mis'), nombre: `Intervención terrestre${animal ? ' · ' + (animal.nombre || animal.crotal) : ''}`, tipo: 'Arreo', vehiculo: rob.id, zonas: [], alt: 0, vel: 1.2, wps, temporal: true, creada: C.now(), prog: {activa: false}};
  Object.assign(m, C.planner.estimate(m)); D.misiones.push(m); if (C.sim.launch(rob.id, m.id)) C.toast(`${rob.nombre} enviado · pendiente máx. del trayecto ${Math.round(smax)} %${wet ? ' · suelo encharcado' : ''} → ${rob.traccion}${ok.length ? '' : ' (al límite)'}`, ok.length ? 'ok' : 'w'); },
 anchor(misId, ref) { const D = C.db.data, m = C.db.get('misiones', misId), p = this.prcs().find(x => x.ref === ref); if (!m || !p) return; const [px, py] = C.geo.ll2utm(p.lon, p.lat);
  m.ancla = ref; m.rel = m.wps.map(w => { const [x, y] = C.geo.ll2utm(w[0], w[1]); return [+(x - px).toFixed(2), +(y - py).toFixed(2), w[2]]; }); C.db.touch(); C.audit('anclaje misión', 'misiones', misId, p.prc.id); C.toast(`«${m.nombre}» anclada a ${p.prc.id}: sus waypoints se recalculan si el PRC se re-topografía`, 'ok'); },
 resurvey(ref, dE = 0, dN = 0) { const D = C.db.data, p = this.prcs().find(x => x.ref === ref); if (!p) return; const e = C.db.get('pasos', ref) || C.db.get('neuronas', ref); const [x, y] = C.geo.ll2utm(e.lon, e.lat); const q = C.geo.utm2ll(x + dE, y + dN); e.lon = q[0]; e.lat = q[1];
  e.prc.topografia = {...e.prc.topografia, fecha: C.today()}; D.misiones.filter(m => m.ancla === ref && m.rel).forEach(m => { m.wps = m.rel.map(([a, b, h]) => { const r = C.geo.utm2ll(x + dE + a, y + dN + b); return [r[0], r[1], h]; }); });
  C.db.touch(); C.toast(`${e.prc.id} re-topografiado (Δ ${dE.toFixed(2)} / ${dN.toFixed(2)} m) · misiones ancladas actualizadas`, 'ok'); },

 fiducialSVG(prc) { let s = (prc.fiducial.id * 2654435761) >>> 0, cells = ''; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { s = (s * 1103515245 + 12345) >>> 0; if (s & 0x10000) cells += `<rect x="${2 + c}" y="${2 + r}" width="1" height="1" fill="#fff"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 12.2" width="${prc.fiducial.lado_m * 1000}mm" height="${prc.fiducial.lado_m * 1220}mm"><rect width="10" height="10" fill="#fff"/><rect x="1" y="1" width="8" height="8" fill="#000"/>${cells}<text x="5" y="11.3" font-size=".7" text-anchor="middle" font-family="sans-serif">${prc.id} · ${prc.fiducial.familia} id ${prc.fiducial.id} · ${prc.fiducial.lado_m * 1000} mm · PATRÓN DE DEMOSTRACIÓN</text></svg>`; },
};

C.register('referencias', {
 render(el, arg) { const D = C.db.data, P = C.ref.prcs(); const R = window.CUEVA_T2?.radio;
  el.innerHTML = `<div class="small" style="margin-bottom:6px"><a href="#cercas/puntos">← Prados, localización y agua › Equipos de campo</a></div><h1 class="pg">Referencias de posición para dron y robots</h1><div class="pgsub">Los puntos de lectura de los pasos son también la referencia de posición del dron y de los robots: topografía de precisión centimétrica, diana visual de gran formato y baliza de radio de corto alcance. Anclan las rondas, permiten aterrizar y atracar con precisión y corrigen la deriva del GPS en laderas y valles.</div>
  <div class="grid g4">${[[P.length, 'Puntos de referencia', `${D.pasos.length} pasos + ${P.length - D.pasos.length} repetidores`], [P.filter(p => p.prc.estado === 'Operativo').length, 'Operativos', 'verificados'], [P.filter(p => p.prc.rtk_base).length, 'Bases RTK', 'difunden correcciones'], [(R?.reles?.cobertura_total_pct ?? '—') + ' %', 'Cobertura dron con relés', `vs ${Math.round(Object.values(R?.por_parcela || {}).reduce((s, x) => s + x.dron40.despejado_pct, 0) / 5)} % solo desde la base`]].map(([v, l, s]) => `<div class="card kpi"><div class="v">${v}</div><div class="l">${l}</div><div class="d">${s}</div></div>`).join('')}</div>
  <div class="split" style="margin-top:14px"><div><div id="rmap" class="map" style="height:520px"></div></div><div class="grid" style="align-content:start">
   <div class="card"><h3>Precisión por método</h3><table class="t"><tr><th>Método</th><th>σ horizontal</th><th>Alcance</th></tr><tr><td>RTK fijo (base PRC / NTRIP)</td><td>±2 cm</td><td>enlace radio/LTE</td></tr><tr><td>Fiducial AprilTag 0,8–1 m</td><td>±5 cm</td><td>dron < 45 m AGL · robot < 8 m</td></tr><tr><td>UWB (canal 9)</td><td>±10–30 cm</td><td>≤ 120–150 m</td></tr><tr><td>GNSS autónomo</td><td>±1,5–2,5 m</td><td>sin correcciones</td></tr></table></div>
   <div class="card"><h3>Localización de vehículos (σ, m)</h3><canvas class="chart" id="cl" style="height:140px"></canvas><div class="legend"><span><i style="background:#f5b83d"></i>Pastor aéreo</span><span><i style="background:#4aa3ff"></i>Corzo</span></div></div>
   <div class="card"><h3>Relés</h3><div class="small">${(R?.reles?.reles || []).map(r => `<b>${r.id}</b> en ${r.refcat.slice(-5)} · cota ${r.cota_m} m · mástil ${r.mastil_m} m`).join('<br>') || '—'}<br><span class="muted">${C.esc(R?.reles?.criterio || '')}</span></div>
    <label class="small" style="display:flex;gap:8px;margin-top:8px"><input type="checkbox" id="relOn" ${C.ref.relesOperativos() ? 'checked' : ''}> Relés instalados y operativos (simulación)</label></div></div></div>
  <div class="card" style="margin-top:14px"><h3>Referenciadores</h3><div id="pt"></div></div>`;
  this.gm = C.GisMap(C.$('#rmap'), {noFollowSel: false}); C.gisState.prc = true; C.gisState.enlaces = true; this.gm.apply();
  C.$('#relOn').onchange = e => { D.neuronas.filter(n => n.prc && n.funcion.startsWith('Relé')).forEach(n => n.prc.estado = e.target.checked ? 'Operativo' : 'Propuesto'); C.db.touch(); C.toast(e.target.checked ? 'Relés operativos: correcciones RTK en las 5 fincas' : 'Relés desactivados: 7/2 y 8/191 sin enlace directo', 'ok'); };
  C.$('#pt').appendChild(C.table(P.map(p => ({id: p.ref, ...p})), [{k: 'prc', t: 'Referencia', f: x => `<b>${C.esc(C.ref.nombre(x.ref))}</b>`, s: x => x.prc.id}, {k: 'tipo', t: 'Soporte', f: x => x.tipo === 'paso' ? 'Puerta del prado (lector de paso)' : 'Repetidor de radio'},
   {k: 'topo', t: 'Topografía', f: x => `${C.esc(x.prc.topografia.metodo)}<br><span class="small muted">±${x.prc.topografia.precision_h_m * 100} cm · ${C.d(x.prc.topografia.fecha)}</span>`}, {k: 'fid', t: 'Fiducial', f: x => `${x.prc.fiducial.familia} #${x.prc.fiducial.id} · ${x.prc.fiducial.lado_m} m`},
   {k: 'uwb', t: 'UWB / RTK', f: x => `${x.prc.uwb.alcance_m} m${x.prc.rtk_base ? ' · <span class="tag ok">base RTK</span>' : ''}`}, {k: 'est', t: 'Estado', f: x => `<span class="tag ${x.prc.estado === 'Operativo' ? 'ok' : 'w'}">${x.prc.estado}</span><br><span class="small muted">verif. ${C.ago(x.prc.ultima_verificacion)}</span>`},
   {k: 'mis', t: 'Misiones ancladas', f: x => D.misiones.filter(m => m.ancla === x.ref).map(m => `<span class="tag i">${C.esc(m.nombre)}</span>`).join(' ') || '—'},
   {k: 'a', t: '', f: () => '<button class="btn s" data-act="ver">Verificar (dron)</button> <button class="btn s" data-act="anc">Anclar misión</button> <button class="btn s" data-act="top">Re-topografiar</button> <button class="btn s" data-act="fid">Fiducial</button>'}],
   {onRow: id => C.select(C.db.get('pasos', id) ? 'paso' : 'neurona', id), onAct: (a, id) => { const p = P.find(x => x.ref === id);
    if (a === 'ver') C.ref.verify(id);
    if (a === 'anc') { const f = C.form([{k: 'm', t: 'Misión', type: 'select', req: 1, opts: D.misiones.filter(m => !m.temporal).map(m => [m.id, m.nombre])}]); C.modal(`Anclar ronda a ${C.ref.nombre(id)}`, f, [{label: 'Cancelar'}, {label: 'Anclar', cls: 'p', fn: () => { const v = f.read(); if (!v) return false; C.ref.anchor(v.m, id); C.render(); }}]); }
    if (a === 'top') { const f = C.form([{k: 'e', t: 'Δ Este (m)', type: 'number', step: '0.01', def: 0}, {k: 'n', t: 'Δ Norte (m)', type: 'number', step: '0.01', def: 0}]); C.modal(`Nueva topografía de ${C.ref.nombre(id)}`, f, [{label: 'Cancelar'}, {label: 'Aplicar', cls: 'p', fn: () => { const v = f.read(); C.ref.resurvey(id, +v.e || 0, +v.n || 0); C.render(); }}]); }
    if (a === 'fid') C.download(`${p.prc.id}_fiducial.svg`, C.ref.fiducialSVG(p.prc), 'image/svg+xml'); }}));
  const draw = () => { const h = C.ref.hist; C.chart(C.$('#cl'), [{data: h.uas_pa01 || [0], color: '#f5b83d'}, {data: h.ugv_c1 || [0], color: '#4aa3ff'}], {min: 0, dec: 2}); };
  draw(); this._h = draw; C.bus.on('tick', draw); if (arg) setTimeout(() => C.select('paso', arg), 300); },
 destroy() { C.bus.h.tick = C.bus.h.tick.filter(f => f !== this._h); this.gm?.destroy(); },
});
