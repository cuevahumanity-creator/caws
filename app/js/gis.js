'use strict';
C.GIS_LAYERS = [
 ['orto', 'Foto aérea (guardada en el equipo)', 'base'], ['relieve', 'Relieve sombreado', 'base'], ['online', 'Foto aérea IGN en línea', 'base'],
 ['zonas', 'Prados y zonas', 'v', 1], ['colind', 'Colindantes catastrales', 'v', 0], ['constr', 'Construcciones', 'v', 1],
 ['pendientes', 'Pendiente del terreno', 'a', 0], ['transit_ruedas', 'Por dónde puede ir el Corzo', 'a', 0],
 ['cobertura_dron40', 'Señal del dron a 40 m', 'a', 0], ['cobertura_nodo', 'Señal de los equipos de campo', 'a', 0],
 ['prc', 'Referenciadores de paso, relés y base', 'v', 1], ['enlaces', 'Enlaces de radio', 'v', 0], ['neuronas', 'Neuronas y sensores (Órbita, Titán, agua, porteras, meteo)', 'v', 1], ['camaras', 'Cámaras', 'v', 0],
 ['animales', 'Animales', 'v', 1], ['vehiculos', 'Pastor aéreo y Corzo', 'v', 1], ['misiones', 'Ronda en curso', 'v', 1], ['alertas', 'Avisos', 'v', 1],
];
C.gisState = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem('cueva.gis') || '{}'); } catch (e) {} C.GIS_LAYERS.forEach(([k, , g, d]) => { if (g !== 'base' && s[k] == null) s[k] = !!d; }); s.base ||= 'orto'; return s; })();
C.saveGis = () => { try { localStorage.setItem('cueva.gis', JSON.stringify(C.gisState)); } catch (e) {} };

C.GisMap = function (el, opt = {}) {
 const D = C.db.data, T = window.CUEVA_T2, S = C.gisState; const cc = window.CUEVA_GIS.resumen.circulo_minimo.centro_ll;
 const map = L.map(el, {zoomControl: !opt.small, attributionControl: !opt.small, maxZoom: 21, minZoom: 11, zoomSnap: .25}).setView([cc[1], cc[0]], 15);
 const B = T.ll_bounds; const lay = {};

 const rel = window.CUEVA_relieve && window.CUEVA_relieve();
 lay.orto = L.imageOverlay(T.orto_ll, B, {attribution: 'PNOA © IGN'}); lay.relieve = rel ? L.imageOverlay(rel.url, rel.bounds) : L.layerGroup();
 const off = C.offline && C.offline(); lay.online = off ? L.layerGroup() : L.tileLayer('https://www.ign.es/wmts/pnoa-ma?request=GetTile&service=WMTS&VERSION=1.0.0&Layer=OI.OrthoimageCoverage&Style=default&Format=image/jpeg&TileMatrixSet=GoogleMapsCompatible&TileMatrix={z}&TileRow={y}&TileCol={x}', {maxZoom: 21, maxNativeZoom: 19, attribution: 'PNOA © IGN'});

 ['pendientes', 'transit_ruedas', 'transit_oruga', 'cobertura_dron40', 'cobertura_nodo'].forEach(k => lay[k] = L.imageOverlay(T.overlays[k], B, {opacity: .7, className: 'px'}));

 lay.zonas = L.layerGroup(); D.zonas.forEach(z => { if (!z.geom) return; const g = L.geoJSON(z.geom, {style: {color: z.color || '#fff', weight: z.tipo === 'Prado / pasto' ? 2.6 : 1.4, fillOpacity: .1}});
  g.on('click', e => { L.DomEvent.stopPropagation(e); C.select('zona', z.id); }); g.bindTooltip(z.nombre, z.tipo === 'Prado / pasto' && !opt.small ? {permanent: true, direction: 'center', className: 'lbl'} : {}); g.addTo(lay.zonas); });
 lay.colind = L.geoJSON(window.CUEVA_GIS.colindantes, {style: {color: '#fff', weight: .8, opacity: .5, fillOpacity: 0, dashArray: '3 4'}, onEachFeature: (f, l) => l.bindTooltip(`${f.properties.refcat} · ${C.fmt(f.properties.area_m2)} m²`)});
 lay.constr = L.geoJSON(window.CUEVA_GIS.construcciones, {style: f => ({color: f.properties.en_finca ? '#ff6b5e' : '#a77', weight: 1, fillOpacity: .5})});
 const icon = (html, s = 22) => L.divIcon({className: '', html, iconSize: [s, s], iconAnchor: [s / 2, s / 2]});
 lay.prc = L.layerGroup(); const prcMk = {};
 D.pasos.forEach(p => { prcMk[p.id] = L.marker([p.lat, p.lon], {icon: icon(`<div title="${C.esc(p.prc?.id)}" style="width:22px;height:22px;border-radius:6px;background:#0b1114;border:2px solid #4aa3ff;display:grid;place-items:center;font:700 9px system-ui;color:#9cf">${((String(p.prc?.id || '').match(/\d+$/) || ['P'])[0])}</div>`)}).on('click', () => C.select('paso', p.id)).addTo(lay.prc); });
 D.neuronas.filter(n => n.funcion?.startsWith('Relé')).forEach(n => { prcMk[n.id] = L.marker([n.lat, n.lon], {icon: icon(`<div style="width:22px;height:22px;border-radius:50%;background:#0b1114;border:2px solid #a78bfa;display:grid;place-items:center;font:700 9px system-ui;color:#cbf">R${n.id.slice(-1)}</div>`)}).on('click', () => C.select('neurona', n.id)).addTo(lay.prc); });
 D.docks.forEach(d => L.marker([d.lat, d.lon], {icon: icon('<div style="width:24px;height:24px;border-radius:7px;background:#f5b83d;border:2px solid #111;display:grid;place-items:center;font-size:12px;color:#111">⌂</div>', 24)}).on('click', () => C.select('dock', d.id)).addTo(lay.prc));
 lay.enlaces = L.layerGroup(); const nodes = {capsula: [D.docks[0].lat, D.docks[0].lon]}; (T.pasos_ref || []).forEach(p => nodes[p.refcat] = [p.lat, p.lon]);
 (T.radio?.enlaces || []).forEach(e => { const a = nodes[e.a], b = nodes[e.b]; if (a && b) L.polyline([a, b], {color: e.estado === 'despejado' ? '#3ecf8e' : e.estado === 'fresnel' ? '#ffb020' : '#ff5468', weight: 2, dashArray: '6 6', opacity: .85}).bindTooltip(`${e.a === 'capsula' ? 'Base' : e.a.slice(-5)} ↔ ${e.b.slice(-5)} · ${e.dist_m} m · ${e.estado}`).addTo(lay.enlaces); });
 D.neuronas.filter(n => n.funcion?.startsWith('Relé')).forEach(n => L.polyline([nodes.capsula, [n.lat, n.lon]], {color: '#a78bfa', weight: 2.5}).bindTooltip('Base ↔ relé · señal directa').addTo(lay.enlaces));
 lay.neuronas = L.layerGroup(); D.neuronas.filter(n => n.lat && !n.funcion.startsWith('Control') && !n.funcion.startsWith('Relé')).forEach(n => L.circleMarker([n.lat, n.lon], {radius: 4.5, color: '#111', weight: 1, fillColor: n.funcion.startsWith('Abrev') ? '#4aa3ff' : '#a78bfa', fillOpacity: 1}).on('click', () => C.select('neurona', n.id)).bindTooltip(n.nombre).addTo(lay.neuronas));
 lay.camaras = L.layerGroup(); (D.camaras || []).filter(c => c.tipo === 'fija').forEach(c => { const [x, y] = C.geo.ll2utm(c.lon, c.lat), [mx, my] = C.geo.ll2utm(c.mira[0], c.mira[1]); const a = Math.atan2(my - y, mx - x), R = 70;
  const p1 = C.geo.utm2ll(x + R * Math.cos(a - .5), y + R * Math.sin(a - .5)), p2 = C.geo.utm2ll(x + R * Math.cos(a + .5), y + R * Math.sin(a + .5));
  L.polygon([[c.lat, c.lon], [p1[1], p1[0]], [p2[1], p2[0]]], {color: '#2dd4bf', weight: 1, fillOpacity: .12}).bindTooltip(c.nombre).on('click', () => C.select('camara', c.id)).addTo(lay.camaras); });
 lay.animales = L.layerGroup(); lay.vehiculos = L.layerGroup(); lay.misiones = L.layerGroup(); lay.alertas = L.layerGroup(); lay.ghost = L.layerGroup().addTo(map);
 const mk = {}, vk = {}; const col = a => a.huido ? '#ff5468' : a.inmovil ? '#ffb020' : a.categoria?.startsWith('Ternero') ? '#9ccbff' : a.categoria === 'Toro reproductor' ? '#a78bfa' : '#ffffff';
 const vIcon = v => icon(D.drones.includes(v) ? '<div style="font-size:20px;filter:drop-shadow(0 0 3px #000);color:#f5b83d">✈</div>' : `<div style="width:15px;height:15px;background:${v.traccion?.startsWith('Ruedas') ? '#3a6ea5' : '#4aa3ff'};border:2px solid #111;border-radius:4px"></div>`, 20);
 let lastMis = null;
 const upd = () => { if (C.replayT) return;
  D.animales.forEach(a => { if (!a.pos || a.estado === 'baja') { if (mk[a.id]) { lay.animales.removeLayer(mk[a.id]); delete mk[a.id]; } return; }
   if (!mk[a.id]) mk[a.id] = L.circleMarker([a.pos[1], a.pos[0]], {radius: 4.6, weight: 1.5, color: '#111', fillOpacity: 1}).on('click', () => C.select('animal', a.id)).bindTooltip(() => `${C.esc(a.nombre || '')} ${C.esc(a.crotal || '')}`).addTo(lay.animales);
   mk[a.id].setLatLng([a.pos[1], a.pos[0]]).setStyle({fillColor: col(a), radius: C.sel?.id === a.id ? 8 : 4.6, color: C.sel?.id === a.id ? '#f5b83d' : '#111'}); });
  [...D.drones, ...D.robots].forEach(v => { if (!v.pos) return; let o = vk[v.id]; if (!o) { o = vk[v.id] = {m: L.marker([v.pos[1], v.pos[0]], {icon: vIcon(v), zIndexOffset: 900}).on('click', () => C.select(D.drones.includes(v) ? 'dron' : 'robot', v.id)).bindTooltip('').addTo(lay.vehiculos), e: L.circle([v.pos[1], v.pos[0]], {radius: 1, color: '#f5b83d', weight: 1, fillOpacity: .15}).addTo(lay.vehiculos)}; }
   o.m.setLatLng([v.pos[1], v.pos[0]]).setTooltipContent(`${v.nombre} · ${v.estado}${v.alt ? ' · ' + Math.round(v.alt) + ' m de altura' : ''} · ${Math.round(v.bat)} % · posición ±${C.fmt(v.loc?.err_m || 0, 2)} m`);
   o.e.setLatLng([v.pos[1], v.pos[0]]).setRadius(Math.max(.3, (v.loc?.err_m || .05) * 3)).setStyle({color: (v.loc?.err_m || 0) < .2 ? '#3ecf8e' : (v.loc?.err_m || 0) < 1 ? '#f5b83d' : '#ff5468'}); });
  const m = D.misiones.find(x => x.id === (D.drones[0].mision || D.robots.find(r => r.mision)?.mision)); if (m?.id !== lastMis) { lastMis = m?.id; lay.misiones.clearLayers(); if (m) L.polyline(m.wps.map(w => [w[1], w[0]]), {color: m.vehiculo.startsWith('ugv') ? '#4aa3ff' : '#f5b83d', weight: 2, dashArray: '7 5'}).addTo(lay.misiones); }
  lay.alertas.clearLayers(); D.alertas.filter(a => a.estado === 'abierta').forEach(a => { const e = C.alertPos(a); if (e) L.marker(e, {icon: icon(`<div class="pulse" style="width:18px;height:18px;border-radius:50%;background:${a.sev === 'b' ? '#ff5468' : '#ffb020'};box-shadow:0 0 0 4px ${a.sev === 'b' ? '#ff546855' : '#ffb02055'};display:grid;place-items:center;color:#111;font-weight:900;font-size:11px">!</div>`, 18), zIndexOffset: 1000}).on('click', () => C.select('alerta', a.id)).addTo(lay.alertas); }); };
 const apply = () => { ['orto', 'relieve', 'online'].forEach(k => map.removeLayer(lay[k])); lay[S.base]?.addTo(map); lay[S.base]?.bringToBack?.();
  C.GIS_LAYERS.filter(l => l[2] !== 'base').forEach(([k]) => { if (!lay[k]) return; if (S[k]) lay[k].addTo(map); else map.removeLayer(lay[k]); }); };
 apply(); upd(); C.bus.on('tick', upd);

 const onSel = s => { if (opt.noFollowSel) return; const p = C.entityPos(s.type, s.id); if (p) map.flyTo([p[1], p[0]], Math.max(map.getZoom(), s.type === 'zona' ? 16 : 17.5), {duration: .6}); upd(); };
 C.bus.on('select', onSel);

 if (opt.coords) map.on('mousemove', e => { const [x, y] = C.geo.ll2utm(e.latlng.lng, e.latlng.lat); const z = C.geo.z(e.latlng.lng, e.latlng.lat); opt.coords.textContent = `${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)} · UTM30 ${x.toFixed(0)} ${y.toFixed(0)} · z ${z == null ? '—' : z.toFixed(1) + ' m'}`; });

 const fb = L.featureGroup(lay.zonas.getLayers()).getBounds(); let touched = false, lastW = 0; map.on('mousedown wheel touchstart', () => touched = true);
 const refit = () => { if (!el.isConnected || el.clientWidth < 50) return; map.invalidateSize(); if (!touched && Math.abs(el.clientWidth - lastW) > 20) { lastW = el.clientWidth; map.fitBounds(fb, {padding: [24, 24]}); } };
 const ro = new ResizeObserver(refit); ro.observe(el); setTimeout(refit, 150);
 return {map, lay, upd, apply, ghost: lay.ghost, prcMk,
  destroy() { ro.disconnect(); C.bus.h.tick = C.bus.h.tick.filter(f => f !== upd); C.bus.h.select = (C.bus.h.select || []).filter(f => f !== onSel); map.remove(); }};
};

C.entityPos = (type, id) => { const e = C.entity(type, id); if (!e) return null;
 if (e.pos) return e.pos; if (e.lon != null) return [e.lon, e.lat]; if (e.geom) return C.geo.centroid(e.geom);
 if (type === 'alerta') { const p = C.alertPos(e); return p ? [p[1], p[0]] : null; } if (type === 'mision') return e.wps?.[1]; return null; };
C.alertPos = a => { const t = ['animales', 'neuronas', 'zonas', 'maquinaria', 'inventario'].map(c => C.db.get(c, a.ref)).find(Boolean); if (!t) return null; if (t.pos) return [t.pos[1], t.pos[0]]; if (t.lat) return [t.lat, t.lon]; if (t.geom) { const c = C.geo.centroid(t.geom); return [c[1], c[0]]; } return null; };

C.layerPanel = (host, gm, onChange) => { const S = C.gisState;
 host.innerHTML = `<div class="small muted" style="margin:2px 0 4px">Mapa base</div>` + C.GIS_LAYERS.filter(l => l[2] === 'base').map(([k, t]) => `<label class="lyr"><input type="radio" name="gb_${host.id || 'x'}" value="${k}" ${S.base === k ? 'checked' : ''}> ${t}</label>`).join('') +
  `<div class="small muted" style="margin:8px 0 4px">Capas</div>` + C.GIS_LAYERS.filter(l => l[2] !== 'base').map(([k, t, g]) => `<label class="lyr"><input type="checkbox" value="${k}" ${S[k] ? 'checked' : ''}> ${g === 'a' ? '<span class="sw" style="background:linear-gradient(90deg,#3ecf8e,#ffb020,#ff5468)"></span>' : ''}${t}</label>`).join('');
 host.onchange = e => { const i = e.target; if (i.type === 'radio') S.base = i.value; else S[i.value] = i.checked; C.saveGis(); gm?.apply(); onChange?.(i.value, i.checked); }; };
