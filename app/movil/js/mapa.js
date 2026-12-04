'use strict';
(() => {
 const B = () => M.datos.base; let map = null, capaAn = null, capaHalo = null, capaPr = null, orto = null, yo = null, sel = null, montando = null;
 const COL = {urgente: '#e0402f', aviso: '#e39a2a', sin_senal: '#8a8f84', ok: '#3f8f4c'};
 const ZOOM_UNO = 17.5;

 const V = M.vistas.mapa = {titulo: 'Mapa', clase: 'vista-mapa', sinBarra: true,
  render(el) { if (!el.dataset.montada) { el.dataset.montada = 1;
    el.innerHTML = `<div class="cuerpo"><div id="mapa" role="application" aria-label="Mapa de los prados con los animales"><div class="mapa-carga">${M.icon('mapa')} Cargando el mapa…</div></div>
     <div class="mapa-arriba"><button class="pildora-buscar toca" data-m="buscar">${M.icon('buscar')}<span>¿Dónde está…?</span></button></div>
     <div class="mapa-botones"><button class="b-icono cristal" data-m="yo" aria-label="Mi posición">${M.icon('ubicar')}</button><button class="b-icono cristal on" data-m="capa" aria-label="Ortofoto sí/no" aria-pressed="true">${M.icon('capas')}</button><button class="b-icono cristal" data-m="encuadre" aria-label="Ver toda la finca">${M.icon('encuadre')}</button></div>
     <div class="mapa-ley" aria-hidden="true"></div><div class="mapa-sel-caja"></div></div>`;
    M.$$('[data-m]', el).forEach(b => b.onclick = () => boton(b.dataset.m, b)); }
   if (map) dibujar(); },
  alMostrar(el) { montar(el).then(() => { map.invalidateSize(); foco(); }).catch(e => { console.error(e); const c = M.$('.mapa-carga', el); if (c) c.innerHTML = 'No se pudo cargar el mapa.'; }); },
 };

 function montar(el) { return montando ||= (async () => {
  await Promise.all([M.css(B() + 'vendor/leaflet/leaflet.css'), M.script(B() + 'vendor/leaflet/leaflet.js')]);
  if (!window.CUEVA_T2) await M.script(B() + 'data/terreno_v2.js').catch(() => null);
  await M.datos.esperar;
  const div = M.$('#mapa', el); div.innerHTML = '';
  map = L.map(div, {zoomControl: false, attributionControl: true, minZoom: 13, maxZoom: 20, zoomSnap: .25, tap: true, inertia: true});
  map.attributionControl.setPrefix('');
  const O = M.datos.ortoLimites(); if (O) { orto = L.imageOverlay(O.url, O.limites, {attribution: 'Ortofoto PNOA © IGN (copia local)'}).addTo(map); }
  capaPr = L.layerGroup().addTo(map); capaHalo = L.layerGroup().addTo(map); capaAn = L.layerGroup().addTo(map);
  map.on('zoomend', () => dibujar()); map.on('click', () => seleccionar(null));
  encuadre(false); if (!map._loaded) map.setView([43.2505, -3.909], 15); dibujar();
 })(); }

 function encuadre(anim = true) { const P = M.datos.prados().filter(p => p.geom); if (!P.length || !map) return;
  const b = L.geoJSON({type: 'FeatureCollection', features: P.map(p => ({type: 'Feature', geometry: p.geom}))}).getBounds();
  map.fitBounds(b, {paddingTopLeft: [24, 96], paddingBottomRight: [72, 120], animate: anim && !M.reducido()}); }

 function dibujar() { if (!map) return; capaPr.clearLayers(); const conBurbuja = new Set(M.datos.animales().filter(a => a.lat != null).map(a => a.zona));
  M.datos.prados().filter(p => p.geom).forEach(p => {
   L.geoJSON(p.geom, {style: {color: '#1b2a17', weight: 5, opacity: .35, fill: false}, interactive: false}).addTo(capaPr);
   L.geoJSON(p.geom, {style: {color: '#fffdf7', weight: 2.2, opacity: .95, fillColor: p.ocupado ? '#5d9650' : '#d9b25c', fillOpacity: p.ocupado ? .16 : .08}})
    .on('click', e => { L.DomEvent.stopPropagation(e); M.vibrar(); infoPrado(p); }).addTo(capaPr);
   const c = p.centro || null; if (c && (map.getZoom() >= ZOOM_UNO || !conBurbuja.has(p.id))) L.marker([c[1], c[0]], {icon: L.divIcon({className: 'etq-prado', html: `<b>${M.esc(p.nombre)}</b>`, iconSize: [0, 0]}), interactive: false, keyboard: false}).addTo(capaPr); });
  dibujarAnimales(); leyenda(); }

 function dibujarAnimales() { if (!map || !map._loaded) return; capaAn.clearLayers(); capaHalo.clearLayers();
  const an = M.datos.animales().filter(a => a.lat != null && a.lon != null); const cerca = map.getZoom() >= ZOOM_UNO;
  const fuera = new Set(M.fueraDePrado().map(a => a.id));
  const suelto = a => cerca || a.estado === 'urgente' || fuera.has(a.id) || sel === a.id;
  const grupos = {};
  an.forEach(a => { if (suelto(a)) { punto(a); return; } (grupos[a.zona] ||= []).push(a); });
  const PR = Object.fromEntries(M.datos.prados().map(p => [p.id, p]));
  const puestos = [];
  Object.values(grupos).sort((x, y) => y.length - x.length).forEach(g => { const pc = PR[g[0].zona]?.centro; const lat = pc ? pc[1] : g.reduce((s, a) => s + a.lat, 0) / g.length, lon = pc ? pc[0] : g.reduce((s, a) => s + a.lon, 0) / g.length;
   const n = {urgente: 0, aviso: 0, sin_senal: 0, ok: 0}; g.forEach(a => { n[M.ESTADO[a.estado] ? a.estado : 'ok']++; });
   let acc = 0; const seg = ['urgente', 'aviso', 'sin_senal', 'ok'].filter(k => n[k]).map(k => { const d = acc, h = acc + n[k] / g.length * 360; acc = h; return `${COL[k]} ${d}deg ${h}deg`; }).join(',');
   const tam = Math.round(40 + Math.sqrt(g.length) * 3.2);

   const pt = map.latLngToLayerPoint([lat, lon]); let dx = 0;
   for (let k = 0; k < 6; k++) { const choca = puestos.find(q => Math.hypot(q.x - (pt.x + dx), q.y - pt.y) < (q.r + tam / 2 + 6)); if (!choca) break; dx = choca.x - pt.x + choca.r + tam / 2 + 8; }
   puestos.push({x: pt.x + dx, y: pt.y, r: tam / 2});
   L.marker([lat, lon], {icon: L.divIcon({className: '', html: `<div class="mk-grupo" style="width:${tam}px;height:${tam}px;background:conic-gradient(${seg})"><span><b>${g.length}</b></span><em>${M.esc(PR[g[0].zona]?.nombre || g[0].zonaNombre || '')}</em></div>`, iconSize: [tam, tam], iconAnchor: [tam / 2 - dx, tam / 2]}),
    title: `${g.length} animales en ${g[0].zonaNombre}`, keyboard: true, riseOnHover: true})
    .on('click', e => { L.DomEvent.stopPropagation(e); M.vibrar(); map.flyTo([lat, lon], ZOOM_UNO + .5, {duration: M.reducido() ? 0 : .6}); }).addTo(capaAn); });
  if (sel) { const a = an.find(x => x.id === sel); if (a && a.precision_m) L.circle([a.lat, a.lon], {radius: a.precision_m, color: COL[a.estado] || COL.ok, weight: 1.5, opacity: .8, fillOpacity: .12, interactive: false}).addTo(capaHalo); } }

 function punto(a) { if (map.getZoom() >= ZOOM_UNO && a.precision_m && a.estado !== 'ok' && sel !== a.id)
   L.circle([a.lat, a.lon], {radius: a.precision_m, stroke: false, fillColor: COL[a.estado] || COL.ok, fillOpacity: .1, interactive: false}).addTo(capaHalo);
  L.marker([a.lat, a.lon], {icon: L.divIcon({className: `mk-animal e-${a.estado}`, iconSize: [16, 16]}), title: `${a.nombre} · ${M.corto(a.crotal)}`, keyboard: true, riseOnHover: true, zIndexOffset: a.estado === 'urgente' ? 900 : a.estado === 'aviso' ? 500 : 0})
   .on('click', e => { L.DomEvent.stopPropagation(e); M.vibrar(); seleccionar(a.id, false); }).addTo(capaAn); }

 function leyenda() { const an = M.datos.animales(); const sin = an.filter(a => a.lat == null).length; const el = M.$('#v-mapa .mapa-ley'); if (!el) return;
  const n = k => an.filter(a => a.lat != null && a.estado === k).length;
  el.innerHTML = [['ok', 'Bien'], ['aviso', 'A mirar'], ['urgente', 'Urgente'], ['sin_senal', 'Sin señal']].filter(([k]) => n(k)).map(([k, t]) => `<span class="chip"><i style="background:${COL[k]}"></i>${t} ${n(k)}</span>`).join('')
   + (sin ? `<span class="chip">${M.icon('info')}${sin} fuera del plano</span>` : ''); }

 function seleccionar(id, volar = true) { sel = id; const caja = M.$('#v-mapa .mapa-sel-caja'); dibujarAnimales();
  if (!id) { caja.innerHTML = ''; M.$('#v-mapa .mapa-ley').hidden = false; return; }
  const a = M.datos.animales().find(x => x.id === id); if (!a) return;
  if (volar && a.lat != null) map.flyTo([a.lat, a.lon], Math.max(map.getZoom(), 18), {duration: M.reducido() ? 0 : .7});
  M.$('#v-mapa .mapa-ley').hidden = true;
  caja.innerHTML = `<div class="mapa-sel tarjeta">${M.avatar(a)}<div class="tx"><b>${M.esc(a.nombre)}</b><small>${M.esc(a.zonaNombre || '')}${a.precision_m ? ` · ±${M.num(a.precision_m)} m` : ''} · ${M.hace(a.ts)}</small></div><button class="boton prim" data-f>Ficha</button><button class="b-icono" data-x aria-label="Quitar selección">${M.icon('cerrar')}</button></div>`;
  M.$('.mapa-sel', caja).onclick = e => { if (!e.target.closest('[data-x]')) M.ficha(a.id); }; M.$('[data-x]', caja).onclick = () => seleccionar(null); }

 function infoPrado(p) { const an = M.datos.animales().filter(a => a.zona === p.id);
  const h = M.hoja({titulo: p.nombre, contenido: `<div class="rejilla"><div class="dato"><div class="et">${M.icon('lote')}Animales</div><div class="v">${an.length}</div></div><div class="dato"><div class="et">${M.icon('prado')}Superficie</div><div class="v">${p.ha ? M.num(p.ha, 2) : '—'}<small> ha</small></div></div>
   ${p.bebedero ? `<div class="dato"><div class="et">${M.icon('gota')}Bebedero</div><div class="v">${M.num(p.bebedero.nivel)}<small> %</small></div><div class="s">${p.bebedero.estado === 'ok' ? 'Bien' : M.cap(String(p.bebedero.estado || ''))}</div></div>` : ''}
   ${p.puerta ? `<div class="dato"><div class="et">${M.icon('puerta')}Portera</div><div class="v" style="font-size:1.2rem">${p.puerta.abierta ? 'Abierta' : 'Cerrada'}</div></div>` : ''}</div>
   <div class="dos"><button class="boton" data-l>${M.icon('rebano')}Ver la lista</button><button class="boton prim" data-z>${M.icon('encuadre')}Acercar</button></div>`});
  M.$('[data-l]', h.cuerpo).onclick = () => { h.cerrar(); M.rebanoFiltrar({zona: p.id}); M.ir('rebano'); };
  M.$('[data-z]', h.cuerpo).onclick = () => { h.cerrar(); map.flyToBounds(L.geoJSON(p.geom).getBounds(), {padding: [50, 50], duration: M.reducido() ? 0 : .7}); }; }

 function foco() { const f = M.mapaFoco; M.mapaFoco = null; if (!f || !map) return;
  if (f.animal) seleccionar(f.animal);
  if (f.prado) { const p = M.datos.prados().find(x => x.id === f.prado); if (p?.geom) map.flyToBounds(L.geoJSON(p.geom).getBounds(), {padding: [50, 50], duration: M.reducido() ? 0 : .7}); } }

 function boton(t, b) { M.vibrar();
  if (t === 'buscar') return M.buscar({modo: 'mapa', alElegir: a => { if (a.lat == null) { M.toast(`${M.esc(a.nombre)} está fuera del plano (${M.esc(a.zonaNombre || 'otros pastos')})`, {icono: 'info'}); return; } seleccionar(a.id); }});
  if (t === 'encuadre') return encuadre();
  if (t === 'capa') { if (!orto) return; const on = map.hasLayer(orto); on ? map.removeLayer(orto) : orto.addTo(map); b.classList.toggle('on', !on); b.setAttribute('aria-pressed', String(!on)); return; }
  if (t === 'yo') { if (!navigator.geolocation) { M.toast('Este dispositivo no da la posición', {tipo: 'mal'}); return; } b.classList.add('on');
   navigator.geolocation.getCurrentPosition(p => { const ll = [p.coords.latitude, p.coords.longitude];
    if (yo) yo.forEach(x => x.remove()); yo = [L.circle(ll, {radius: p.coords.accuracy, color: '#2f7fc1', weight: 1, fillOpacity: .1, interactive: false}).addTo(map), L.marker(ll, {icon: L.divIcon({className: 'mk-yo', iconSize: [18, 18]}), title: 'Estás aquí'}).addTo(map)];
    const lejos = map.getBounds().pad(4).contains(ll) === false; if (lejos) M.toast('Estás lejos de la finca: no muevo el mapa', {icono: 'ubicar'}); else map.flyTo(ll, Math.max(map.getZoom(), 17), {duration: M.reducido() ? 0 : .7}); },
   e => { b.classList.remove('on'); M.toast(e.code === 1 ? 'Sin permiso para ver tu posición' : 'No se pudo obtener tu posición', {tipo: 'mal'}); }, {enableHighAccuracy: true, timeout: 12000, maximumAge: 30000}); } }
 M.mapaSeleccionar = id => { M.mapaFoco = {animal: id}; };
})();
