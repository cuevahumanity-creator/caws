'use strict';
C.register('dashboard', {
 render(el) {
  const D = C.db.data, R = window.CUEVA_GIS.resumen;
  const act = D.animales.filter(a => a.estado !== 'baja'); const vacas = act.filter(a => a.categoria === 'Vaca');
  const cria = vacas.filter(a => C.conCria(a)).length, ter = act.filter(a => String(a.categoria).startsWith('Ternero')).length; const ugm = act.reduce((s, a) => s + C.ugm(a), 0);
  const espera = C.enEspera(); const sal = (D.guias || []).filter(g => g.sentido === 'salida' && C.daysBetween(g.fecha_salida || g.fecha_emision) <= 60);
  el.innerHTML = `<h1 class="pg">${C.esc(D.explotacion.nombre)}</h1>
  <div class="pgsub">${C.fmt(R.superficie_total_ha, 2)} ha en 5 parcelas reales (Catastro) · cotas ${R.terreno.cota_min_fincas_m | 0}–${R.terreno.cota_max_fincas_m | 0} m · base a ${R.base_propuesta.cota_m | 0} m · cada animal con su crotal oficial y su clip LoRa CUEVA</div>
  <div class="grid g6" id="kp"></div>
  <div class="grid g3" style="margin-top:14px">
   <div class="card" style="grid-column:span 2"><h3>Situación en el gemelo<span class="sp"></span><a class="btn s" href="#gemelo">Abrir gemelo ↗</a></h3><div id="mini" class="map" style="height:380px"></div></div>
   <div class="card"><h3>Alertas abiertas<span class="sp"></span><a class="btn s" href="#monitor">Todas</a></h3><div class="list" id="al"></div></div>
  </div>
  <div class="grid g3" style="margin-top:14px">
   <div class="card"><h3>Rebaño por grupo de manejo</h3><div id="chL"></div><div class="small muted">Salidas (60 d): ${sal.reduce((s, g) => s + (g.animales || []).length, 0)} animales en ${sal.length} guías</div></div>
   <div class="card"><h3>Viento en base y lecturas RFID/h</h3><canvas class="chart" id="chW"></canvas><div class="legend"><span><i style="background:#4aa3ff"></i>viento m/s</span><span><i style="background:#3ecf8e"></i>lecturas última hora</span></div></div>
   <div class="card"><h3>Trámites y plazos</h3><div class="list" id="tr"></div></div>
  </div>
  <div class="grid g2" style="margin-top:14px">
   <div class="card"><h3>Pasto por parcela (estimación) y carga</h3><div id="pz"></div></div>
   <div class="card"><h3>Actividad reciente</h3><div class="list" id="ev" style="max-height:300px;overflow:auto"></div></div>
  </div>`;
  const kp = [[act.length, 'Animales activos', `${vacas.length} vacas · ${cria} con cría · ${ter} terneros`], [C.fmt(ugm, 1), 'UGM', `${C.fmt(act.filter(a => a.lote === 'casa').reduce((s, a) => s + C.ugm(a), 0), 1)} UGM en los 5 prados · el resto en otros pastos`],
   [espera.length, 'En tiempo de espera', espera.length ? 'salida a matadero/cebadero bloqueada' : 'sin bloqueos'], [D.lecturas.filter(l => Date.now() - new Date(l.t) < 864e5).length, 'Lecturas RFID 24 h', `${D.pasos.length} pasos · dron · robot`],
   [D.neuronas.filter(n => (Date.now() - new Date(n.latido || 0)) < 72e5).length + '/' + D.neuronas.length, 'Nodos de campo en línea', ''], [D.drones[0].estado, 'Pastor aéreo', `batería ${Math.round(D.drones[0].bat)} %`]];
  C.$('#kp').innerHTML = kp.map(([v, l, d]) => `<div class="card kpi"><div class="v">${v}</div><div class="l">${l}</div><div class="d">${d}</div></div>`).join('');
  const draw = () => {
   const al = D.alertas.filter(a => a.estado === 'abierta').slice(0, 7);
   C.$('#al').innerHTML = al.length ? al.map(a => `<div class="li"><span class="dot ${a.sev === 'b' ? 'b' : 'w'}"></span><div class="tx"><b>${C.esc(a.txt)}</b><span>${C.ago(a.t)}</span></div></div>`).join('') : '<div class="empty">Sin alertas abiertas ✓</div>';
   C.$('#ev').innerHTML = D.eventos.slice(0, 14).map(e => `<div class="li"><span class="dot ${e.sev === 'b' ? 'b' : e.sev === 'w' ? 'w' : e.sev === 'ok' ? '' : 'i'}"></span><div class="tx">${C.esc(e.txt)}<span> · ${e.cat}</span></div><span class="tm">${C.ago(e.t)}</span></div>`).join('') || '<div class="empty">—</div>';
   C.$('#pz').innerHTML = D.zonas.filter(z => z.biomasa != null).map(z => { const n = act.filter(a => a.zona === z.id).length;
    return `<div style="display:grid;grid-template-columns:190px 1fr 90px;gap:10px;align-items:center;margin:5px 0"><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${z.color};margin-right:6px"></i>${C.esc(z.nombre)}</span><div class="bar"><i style="width:${z.biomasa}%;background:${z.biomasa < 35 ? 'var(--bad)' : z.biomasa < 60 ? 'var(--warn)' : 'var(--ok)'}"></i></div><span class="small muted right">${n} anim. · ${C.fmt(z.sup_m2 / 1e4, 2)} ha</span></div>`; }).join('');
   C.chart(C.$('#chW'), [{data: C.sim.series.viento, color: '#4aa3ff'}, {data: C.sim.series.lecturas, color: '#3ecf8e'}]);
  };
  { const G = C.GRUPOS_MANEJO || {}, cnt = {}; act.forEach(a => { const g = C.grupoManejo ? C.grupoManejo(a) : a.categoria; cnt[g] = (cnt[g] || 0) + 1; }); C.$('#chL').innerHTML = Object.entries(cnt).map(([g, n]) => `<div style="display:grid;grid-template-columns:200px 1fr 40px;gap:8px;align-items:center;margin:4px 0"><span class="small">${C.esc(G[g] || g)}</span><div class="bar"><i style="width:${n / act.length * 100}%;background:var(--acc)"></i></div><span class="small right">${n}</span></div>`).join(''); }
  const tr = (D.tramites || []).filter(t => t.estado !== 'Presentado' && t.estado !== 'Archivado').sort((a, b) => (a.vence || '').localeCompare(b.vence || '')).slice(0, 6);
  C.$('#tr').innerHTML = tr.length ? tr.map(t => `<div class="li"><span class="tag ${t.modo === 'AUTO' ? 'ok' : t.modo === 'REVISION' ? 'w' : 'm'}">${t.modo}</span><div class="tx"><b>${C.esc(t.titulo)}</b><span>${C.esc(t.estado)} · vence ${C.d(t.vence)}</span></div></div>`).join('') : '<div class="empty">Sin trámites pendientes</div>';
  draw(); this._h = () => draw(); C.bus.on('tick', this._h);
  this.map = C.miniMap(C.$('#mini'), {small: true});
 },
 destroy() { C.bus.h.tick = (C.bus.h.tick || []).filter(f => f !== this._h); this.map?.destroy(); },
});


C.ugm = a => a.categoria === 'Vaca' || a.categoria === 'Toro reproductor' ? 1 : a.categoria?.startsWith('Novilla') ? 0.6 : a.categoria?.startsWith('Añojo') ? 0.6 : 0.4;
C.enEspera = () => { const D = C.db.data, hoy = C.today(); return (D.tratamientos || []).map(t => { const fin = C.addDays(t.fecha, (t.duracion || 1) - 1);
 return {...t, fin_carne: C.addDays(fin, t.espera_carne_d || 0)}; }).filter(t => t.fin_carne >= hoy); };



C.offline = () => { try { return localStorage.getItem('cueva.offline') === '1' || !navigator.onLine; } catch (e) { return !navigator.onLine; } };
C.baseLayers = () => { const rel = window.CUEVA_relieve && window.CUEVA_relieve(); const out = {};
 if (window.CUEVA_T2?.orto_ll) { out['Ortofoto PNOA (copia local)'] = L.imageOverlay(window.CUEVA_T2.orto_ll, window.CUEVA_T2.ll_bounds, {attribution: 'PNOA © IGN (local)'}); out._def = out['Ortofoto PNOA (copia local)']; }
 const local = rel ? L.imageOverlay(rel.url, rel.bounds, {attribution: 'Relieve local · MDT25 IGN'}) : L.layerGroup(); out['Relieve local (sin internet)'] = local;
 if (!C.offline()) { const wmts = (svc, layer) => `https://www.ign.es/wmts/${svc}?request=GetTile&service=WMTS&VERSION=1.0.0&Layer=${layer}&Style=default&Format=image/jpeg&TileMatrixSet=GoogleMapsCompatible&TileMatrix={z}&TileRow={y}&TileCol={x}`;
  out['Ortofoto PNOA (IGN, en línea)'] = L.tileLayer(wmts('pnoa-ma', 'OI.OrthoimageCoverage'), {maxZoom: 21, maxNativeZoom: 19, attribution: 'PNOA © IGN'});
  out['Mapa IGN (en línea)'] = L.tileLayer(wmts('ign-base', 'IGNBaseTodo'), {maxZoom: 21, maxNativeZoom: 17}); out._def ||= out['Ortofoto PNOA (IGN, en línea)']; }
 out._def ||= local; return out; };


C.miniMap = (el, o = {}) => {
 const D = C.db.data; const cc = window.CUEVA_GIS.resumen.circulo_minimo.centro_ll; const map = L.map(el, {zoomControl: !o.small, attributionControl: !o.small, maxZoom: 21, minZoom: 10}).setView([cc[1], cc[0]], 14);
 const base = C.baseLayers(); base._def.addTo(map); delete base._def;
 const zl = L.layerGroup().addTo(map), al = L.layerGroup().addTo(map), il = L.layerGroup().addTo(map), vl = L.layerGroup().addTo(map), ml = L.layerGroup().addTo(map);
 D.zonas.forEach(z => { if (!z.geom) return; L.geoJSON(z.geom, {style: {color: z.color || '#fff', weight: z.tipo === 'Prado / pasto' ? 2.5 : 1.5, fillOpacity: .12}}).bindTooltip(z.nombre, o.small ? {} : {permanent: z.tipo === 'Prado / pasto', direction: 'center', className: 'lbl'}).addTo(zl); });
 D.pasos.forEach(p => L.circleMarker([p.lat, p.lon], {radius: 5, color: '#4aa3ff', fillOpacity: 1}).bindPopup(`<b>${C.esc(p.nombre)}</b><br>Lector ${C.esc(p.lector)} · cruces ${p.cruces || 0}`).addTo(il));
 D.neuronas.filter(n => n.lat && !n.funcion.startsWith('Control')).forEach(n => L.circleMarker([n.lat, n.lon], {radius: 3.5, color: '#b18cff', fillOpacity: 1}).bindPopup(`<b>${C.esc(n.nombre)}</b><br>${C.esc(n.funcion)}${n.nivel != null ? `<br>Nivel ${Math.round(n.nivel)} %` : ''}`).addTo(il));
 D.docks.forEach(d => L.marker([d.lat, d.lon], {icon: L.divIcon({className: '', html: '<div style="width:18px;height:18px;border-radius:4px;background:#f2b632;border:2px solid #111;display:grid;place-items:center;font-size:10px">⌂</div>', iconSize: [18, 18]})}).bindPopup(`<b>${C.esc(d.nombre)}</b>`).addTo(il));
 const mk = {}; const col = a => a.huido ? '#ff5d5d' : a.inmovil ? '#ffb020' : a.categoria?.startsWith('Ternero') ? '#9ccbff' : a.categoria === 'Toro reproductor' ? '#b18cff' : '#ffffff';
 const uasIc = L.divIcon({className: '', html: '<div style="font-size:20px;filter:drop-shadow(0 0 3px #000)">✈</div>', iconSize: [20, 20], iconAnchor: [10, 10]});
 const ugvIc = L.divIcon({className: '', html: '<div style="width:14px;height:14px;background:#4aa3ff;border:2px solid #111;border-radius:3px"></div>', iconSize: [14, 14]});
 let uM, gM, foot;
 const upd = () => { D.animales.forEach(a => { if (!a.pos || a.estado === 'baja') { if (mk[a.id]) { al.removeLayer(mk[a.id]); delete mk[a.id]; } return; }
   if (!mk[a.id]) mk[a.id] = L.circleMarker([a.pos[1], a.pos[0]], {radius: 4.5, weight: 1.5, color: '#111', fillOpacity: 1}).bindPopup(() => C.animalPopup(a)).addTo(al);
   mk[a.id].setLatLng([a.pos[1], a.pos[0]]).setStyle({fillColor: col(a)}); });
  const u = D.drones[0]; if (u.pos) { if (!uM) uM = L.marker([u.pos[1], u.pos[0]], {icon: uasIc}).addTo(vl).bindTooltip(''); uM.setLatLng([u.pos[1], u.pos[0]]).setTooltipContent(`${u.nombre} · ${u.estado} · ${Math.round(u.alt || 0)} m AGL · ${Math.round(u.bat)} %`);
   const fl = (u.alt || 0) > .5; if (fl) { if (!foot) foot = L.circle([u.pos[1], u.pos[0]], {radius: 10, color: '#3ecf8e', weight: 1, fillOpacity: .1}).addTo(vl); foot.setLatLng([u.pos[1], u.pos[0]]).setRadius(Math.max(4, u.alt * .9)); } else if (foot) { vl.removeLayer(foot); foot = null; } }
  const r = D.robots[0]; if (r.pos) { if (!gM) gM = L.marker([r.pos[1], r.pos[0]], {icon: ugvIc}).addTo(vl).bindTooltip(''); gM.setLatLng([r.pos[1], r.pos[0]]).setTooltipContent(`${r.nombre} · ${r.estado} · ${Math.round(r.bat)} %`); } };
 upd(); C.bus.on('tick', upd);
 if (!o.small) L.control.layers(base, {'Zonas': zl, 'Animales': al, 'Infraestructura IoT': il, 'Vehículos': vl, 'Misiones': ml}).addTo(map);
 const b = L.featureGroup(zl.getLayers()).getBounds(); map.fitBounds(b, {padding: [20, 20]});

 let touched = false, lastW = 0; map.on('mousedown wheel touchstart', () => { touched = true; });
 const refit = () => { if (!el.isConnected || el.clientWidth < 50 || el.clientHeight < 50) return; map.invalidateSize(); if (!touched && Math.abs(el.clientWidth - lastW) > 20) { lastW = el.clientWidth; map.fitBounds(b, {padding: [20, 20]}); } };
 const ro = new ResizeObserver(refit); ro.observe(el); setTimeout(refit, 150);
 return {map, misLayer: ml, upd, destroy() { ro.disconnect(); C.bus.h.tick = C.bus.h.tick.filter(f => f !== upd); map.remove(); }};
};
C.animalPopup = a => { const z = C.db.get('zonas', a.zona); return `<b>${C.esc(a.nombre || 'Sin nombre')}</b> <span class="mono">${C.esc(a.crotal || 'SIN IDENTIFICAR')}</span><br>${C.esc(a.raza || '')} · ${C.esc(a.categoria || '')} · ${C.edad(a.fnac)}<br>Zona: ${C.esc(z?.nombre || '—')}<br>Última lectura: ${a.ultima_lectura ? C.ago(a.ultima_lectura.t) + ' (' + C.esc(a.ultima_lectura.por) + ')' : '—'}${a.visto ? `<br>Visto por dron: ${C.ago(a.visto.t)} (IA ${Math.round(a.visto.conf * 100)} %)` : ''}${a.huido ? '<br><b style="color:#ff5d5d">FUERA DE GEOCERCA</b>' : ''}${a.inmovil ? '<br><b style="color:#ffb020">Inmóvil</b>' : ''}<br><a href="#activos/animales/${a.id}">Ficha completa →</a>`; };
