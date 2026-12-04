'use strict';
(() => {
 const TABS = [['plano', 'Plano', 'gis'], ['3d', '3D', 'gemelo'], ['relieve', 'Pendientes y relieve', 'relieve'], ['radio', 'Cobertura radio', 'comms']];
 const PR = () => C.db.data.zonas.filter(z => z.tipo === 'Prado / pasto' && z.refcat);
 const T2 = () => window.CUEVA_T2 || {};
 const st = (rc) => T2().radio?.por_parcela?.[String(rc || '').slice(0, 14)] || null;

 const mapaLocal = (el, capas, opt = {}) => { const keep = C.gisState; const S = {base: 'orto'}; C.GIS_LAYERS.forEach(([k, , g]) => { if (g !== 'base') S[k] = false; }); Object.assign(S, capas);
  C.gisState = S; let gm; try { gm = C.GisMap(el, opt); } finally { C.gisState = keep; } gm.S = S; return gm; };
 const medir = (gm, canvas, txt) => { const map = gm.map; let mode = null, pts = [], line = null;
  const set = m => { mode = mode === m ? null : m; pts = []; line?.remove(); map.getContainer().style.cursor = mode ? 'crosshair' : ''; return mode; };
  map.on('click', e => { if (!mode) return; pts.push(e.latlng); line?.remove(); line = L.polyline(pts, {color: '#fffdf7', weight: 2.5, dashArray: '5 5'}).addTo(map);
   const d = pts.reduce((s, p, i) => i ? s + map.distance(pts[i - 1], p) : 0, 0); line.bindTooltip(`${C.fmt(d)} m`, {permanent: true}).openTooltip(e.latlng);
   if (mode === 'per' && pts.length === 2 && canvas) { const n = 120, z = []; for (let k = 0; k <= n; k++) { const lat = pts[0].lat + (pts[1].lat - pts[0].lat) * k / n, lon = pts[0].lng + (pts[1].lng - pts[0].lng) * k / n; z.push(C.geo.z(lon, lat) ?? 0); }
    const cs = getComputedStyle(document.documentElement); C.chart(canvas, [{data: z, color: cs.getPropertyValue('--brand2').trim() || '#4f8f4a', fill: 1}, {data: z.map(v => v + 40), color: cs.getPropertyValue('--sky').trim() || '#2f7fc1'}]);
    const sl = Math.max(...z.slice(1).map((v, i) => Math.abs(v - z[i]) / (d / n) * 100));
    if (txt) txt.textContent = `${C.fmt(d)} m · desnivel ${C.fmt(Math.max(...z) - Math.min(...z))} m · pendiente máxima ${Math.round(sl)} % · azul = vuelo del dron a 40 m`; mode = null; map.getContainer().style.cursor = ''; } });
  return set; };
 const sig = (pct) => { const c = pct >= 80 ? 'ok' : pct >= 50 ? 'warn' : 'bad'; return `<span class="sig"><i style="background:var(--${c})"></i>${pct} %</span>`; };

 C.register('gis', { full: true,
  render(el, arg) { const parts = String(arg || '').split('/'); let tab = TABS.some(t => t[0] === parts[0]) ? parts.shift() : (parts[0] ? 'plano' : this.tab || 'plano');
   const target = parts.filter(Boolean).length >= 2 ? parts.slice(0, 2) : null; if (target && !arg?.startsWith(tab)) tab = '3d';
   el.innerHTML = `<div class="hub"><div class="hub-bar"><h1 class="pg">Mapa de la finca</h1><div class="htabs" id="gisTabs" role="tablist" aria-label="Vista del mapa">${TABS.map(([k, t, ic]) => `<button role="tab" data-gt="${k}" aria-selected="false">${C.svg(ic)}${t}</button>`).join('')}</div><span class="sp"></span><span class="small muted" id="gisNote"></span></div><div id="gisBody" style="flex:1;min-height:0;display:flex;flex-direction:column"></div></div>`;
   C.$('#gisTabs').onclick = e => { const b = e.target.closest('[data-gt]'); if (b && b.dataset.gt !== this.tab) { history.replaceState(null, '', '#gis/' + b.dataset.gt); this.show(b.dataset.gt); } };
   this.show(tab, target); },
  show(tab, target) { this.clean(); this.tab = tab; C.$$('#gisTabs [data-gt]').forEach(b => { const on = b.dataset.gt === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
   const body = C.$('#gisBody'); body.innerHTML = ''; try { this[tab](body, target); } catch (e) { console.error(e); body.innerHTML = `<div class="card" style="margin:12px"><b>No se pudo abrir esta vista.</b></div>`; } },
  clean() { (this._off || []).forEach(f => { try { f(); } catch (e) { console.warn(e); } }); this._off = []; },
  destroy() { this.clean(); },


  plano(body) { const D = C.db.data, R = window.CUEVA_GIS.resumen, T = T2();
   body.innerHTML = `<div class="sala c3"><section class="tree"><div class="ph">Capas</div><div class="pb" id="lp"></div></section>
    <section class="view"><div class="ph">Plano de la finca<span class="sp"></span><button class="btn s" id="bMed">Medir</button><button class="btn s" id="bPer">Perfil</button><button class="btn s" id="bExp">Exportar GeoJSON</button></div><div style="position:relative;flex:1"><div id="gm" style="position:absolute;inset:0"></div><div class="coords" id="crd">—</div></div></section>
    <section class="side" id="gisSide"><div class="ph">Parcelas</div><div class="pb" id="an"></div></section></div>`;
   const gm = C.GisMap(C.$('#gm'), {coords: C.$('#crd')}); C.layerPanel(C.$('#lp'), gm); this._off.push(() => gm.destroy());
   C.$('#an').innerHTML = `<div class="small"><b>${C.fmt(R.superficie_total_ha, 2)} ha</b> en ${PR().length} parcelas · relieve del IGN y foto aérea PNOA guardados en este equipo.${T.dem10 ? ` Cotas de ${Math.round(T.dem10.zmin)} a ${Math.round(T.dem10.zmax)} m.` : ''}</div>
    <table class="t" style="margin-top:8px"><thead><tr><th>Parcela</th><th class="n">ha</th><th class="n">Pend.</th><th class="n">Corzo</th><th class="n">Dron</th></tr></thead><tbody>${PR().map(z => { const s = st(z.refcat) || {}; const ha = z.geom ? C.geo.areaM2(z.geom) / 1e4 : null;
     return `<tr data-z="${z.id}" style="cursor:pointer"><td><span class="sw" style="background:${z.color}"></span> ${C.esc(z.nombre)}</td><td class="n">${C.fmt(ha, 2)}</td><td class="n">${s.pend_media ?? '—'} %</td><td class="n">${s.pct_ruedas_ok != null ? sig(s.pct_ruedas_ok) : '—'}</td><td class="n">${s.dron40 ? sig(s.dron40.despejado_pct) : '—'}</td></tr>`; }).join('')}</tbody></table>
    <p class="small muted">Corzo = superficie por la que puede circular · Dron = superficie con señal directa desde la base a 40 m de altura.</p>
    <div class="isec">Perfil del terreno</div><canvas id="pf" style="width:100%;height:150px"></canvas><div class="small muted" id="pft">Pulsa «Perfil» y marca dos puntos en el mapa.</div>`;
   C.$('#an').onclick = e => { const r = e.target.closest('[data-z]'); if (r) C.select('zona', r.dataset.z); };
   const set = medir(gm, C.$('#pf'), C.$('#pft'));
   C.$('#bMed').onclick = () => C.$('#bMed').classList.toggle('on', set('med') === 'med'); C.$('#bPer').onclick = () => C.$('#bPer').classList.toggle('on', set('per') === 'per');
   C.$('#bExp').onclick = () => C.download('cueva_zonas.geojson', JSON.stringify({type: 'FeatureCollection', features: D.zonas.filter(z => z.geom).map(z => ({type: 'Feature', properties: {id: z.id, nombre: z.nombre, tipo: z.tipo, refcat: z.refcat}, geometry: z.geom}))}));
   C.$('#gisNote').textContent = 'Toca cualquier animal, prado o paso para ver su ficha'; },


  '3d'(body, target) { const D = C.db.data;
   body.innerHTML = `<div class="sala c2"><section class="view"><div class="ph">La finca en 3D<span class="sp"></span>
     <div class="seg" id="pv"><button data-p="def">General</button><button data-p="top">Desde arriba</button><button data-p="base">Base</button></div>
     <div class="seg" id="ovl"><button data-o="orto" class="on">Foto aérea</button><button data-o="pendientes">Pendiente</button><button data-o="transit_ruedas">Paso del Corzo</button><button data-o="cobertura_dron40">Cobertura dron</button><button data-o="cobertura_nodo">Cobertura nodos</button></div></div>
     <div id="w" style="position:relative;flex:1"></div></section>
    <section class="side" id="gisSide"><div class="ph">Seguir y capas</div><div class="pb">
     <div class="small muted">Seguir a</div>${[...D.drones, ...D.robots].map(v => `<button class="btn s" data-f="${v.id}" style="margin:3px 3px 0 0">${C.esc(v.nombre)}</button>`).join('')}
     <div class="small muted" style="margin-top:10px">Capas</div>${[['links', 'Enlaces de radio', 0], ['fence', 'Cercados', 1], ['bld', 'Construcciones', 1], ['prc', 'Referenciadores, relés, box, garaje y bebederos', 1], ['cows', 'Animales', 1], ['veh', 'Robots', 1], ['trail', 'Estelas', 1], ['path', 'Recorrido de la ronda', 1]].map(([k, t, on]) => `<label class="lyr"><input type="checkbox" data-l="${k}" ${on ? 'checked' : ''}> ${t}</label>`).join('')}
     <div class="small muted" style="margin-top:10px">Luz</div><div class="seg" id="luz"><button data-z="real" class="${C.World.luz === 'real' ? 'on' : ''}">Sol real (hora y lugar)</button><button data-z="dia" class="${C.World.luz === 'dia' ? 'on' : ''}">Siempre de día</button></div>
     <div class="small muted" style="margin-top:6px">Tiempo ${C.sim.meteo.real ? 'real de la finca' : 'simulado'} · ${C.sim.meteo.temp?.toFixed?.(1)} °C · viento ${C.sim.meteo.viento?.toFixed?.(1)} m/s${C.sim.meteo.lluvia ? ' · lluvia ' + C.sim.meteo.lluvia + ' mm/h' : ''}</div>
     <div class="small muted" style="margin-top:10px">Velocidad de la simulación</div><div class="seg" id="spd">${[1, 5, 10, 30, 60].map(v => `<button data-s="${v}" class="${C.sim.speed === v ? 'on' : ''}">${v}×</button>`).join('')}</div>
     <div class="small muted" style="margin-top:10px">Probar situaciones</div><div class="row" style="gap:4px">${[['huida', 'Animal fuera'], ['inm', 'Animal quieto'], ['viento', 'Racha de viento'], ['nodo', 'Nodo sin señal'], ['calma', 'Volver a la normalidad']].map(([k, t]) => `<button class="btn s" data-sc="${k}">${t}</button>`).join('')}</div>
     <p class="small muted" style="margin-top:12px">Arrastra para girar · Mayús o botón derecho para desplazar · rueda para acercar · clic para ver la ficha. El anillo bajo cada robot indica la precisión de su posición.</p></div></section></div>`;
   const w = C.World.attach(C.$('#w')); w.preset('def'); this._off.push(() => w.destroy());
   C.$('#pv').onclick = e => { const b = e.target.closest('button'); if (b) w.preset(b.dataset.p); };
   C.$('#ovl').onclick = e => { const b = e.target.closest('button'); if (!b) return; C.$$('#ovl button').forEach(x => x.classList.toggle('on', x === b)); C.World.setOverlay(b.dataset.o); };
   const side = C.$('#gisSide');
   side.onclick = e => { const f = e.target.closest('[data-f]'); if (f) w.follow(f.dataset.f); const s = e.target.closest('[data-s]'); if (s) { C.sim.speed = +s.dataset.s; C.$$('#spd button').forEach(x => x.classList.toggle('on', x === s)); } const sc = e.target.closest('[data-sc]'); if (sc) C.scenario(sc.dataset.sc); const z = e.target.closest('[data-z]'); if (z) { C.World.luz = z.dataset.z; C.$$('#luz button').forEach(x => x.classList.toggle('on', x === z)); } };
   side.onchange = e => { const l = e.target.dataset.l; if (l) C.World.layer(l, e.target.checked); };
   const m = D.misiones.find(x => x.id === D.drones[0]?.mision); if (m) C.World.showPath(m.wps);
   if (target) { const [t, id] = target; const tm = setTimeout(() => { if (t === 'dron' || t === 'robot') w.follow(id); else if (t === 'mision') { const mi = C.db.get('misiones', id); if (mi) { C.World.showPath(mi.wps); w.preset('top'); } } else w.focus(t, id, t === 'zona' ? 420 : 60); }, 200); this._off.push(() => clearTimeout(tm)); }
   C.$('#gisNote').textContent = 'Relieve real de la finca con su foto aérea'; },


  relieve(body) { const T = T2();
   body.innerHTML = `<div class="sala c2"><section class="view"><div class="ph">Pendientes y relieve<span class="sp"></span><div class="seg" id="rov"><button data-o="pendientes" class="on">Pendiente</button><button data-o="transit_ruedas">Paso del Corzo</button><button data-o="ninguna">Solo relieve</button></div><button class="btn s" id="bPer">Perfil</button></div>
     <div style="position:relative;flex:1"><div id="gm" style="position:absolute;inset:0"></div><div class="coords" id="crd">—</div></div></section>
    <section class="side" id="gisSide"><div class="ph">Lectura del terreno</div><div class="pb">
     <div class="lgd"><span>llano</span><span class="gr" style="background:linear-gradient(90deg,#3ecf8e,#ffb020,#ff5468)"></span><span>muy empinado</span></div>
     <p class="small muted" id="rtx">Verde: se trabaja sin problema. Naranja: con cuidado, sobre todo con hierba mojada. Rojo: pendiente fuerte.</p>
     <table class="t"><thead><tr><th>Parcela</th><th class="n">Pendiente media</th><th class="n">Transitable</th></tr></thead><tbody>${PR().map(z => { const s = st(z.refcat) || {}; return `<tr data-z="${z.id}" style="cursor:pointer"><td><span class="sw" style="background:${z.color}"></span> ${C.esc(z.nombre)}</td><td class="n">${s.pend_media ?? '—'} %</td><td class="n">${s.pct_ruedas_ok != null ? sig(s.pct_ruedas_ok) : '—'}</td></tr>`; }).join('')}</tbody></table>
     ${T.dem10 ? `<p class="small muted">Cotas entre ${Math.round(T.dem10.zmin)} y ${Math.round(T.dem10.zmax)} m sobre el nivel del mar.</p>` : ''}
     <div class="isec">Perfil entre dos puntos</div><canvas id="pf" style="width:100%;height:150px"></canvas><div class="small muted" id="pft">Pulsa «Perfil» y marca dos puntos en el mapa.</div></div></section></div>`;
   const gm = mapaLocal(C.$('#gm'), {base: 'relieve', zonas: true, pendientes: true}, {coords: C.$('#crd')}); this._off.push(() => gm.destroy());
   C.$('#rov').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; C.$$('#rov button').forEach(x => x.classList.toggle('on', x === b)); ['pendientes', 'transit_ruedas'].forEach(k => gm.S[k] = k === b.dataset.o); gm.apply();
    C.$('#rtx').textContent = b.dataset.o === 'transit_ruedas' ? 'Verde: el Corzo circula sin problema. Naranja: al límite. Rojo: zonas que el Corzo debe evitar.' : b.dataset.o === 'pendientes' ? 'Verde: se trabaja sin problema. Naranja: con cuidado, sobre todo con hierba mojada. Rojo: pendiente fuerte.' : 'Relieve sombreado de la finca.'; };
   C.$('#gisSide').onclick = e => { const r = e.target.closest('[data-z]'); if (r) C.select('zona', r.dataset.z); };
   const set = medir(gm, C.$('#pf'), C.$('#pft')); C.$('#bPer').onclick = () => C.$('#bPer').classList.toggle('on', set('per') === 'per');
   C.$('#gisNote').textContent = 'Dónde es más empinado y por dónde puede ir el Corzo'; },


  radio(body) { const D = C.db.data, T = T2(), R = T.radio || {};
   const zDe = rc => D.zonas.find(z => z.refcat && z.refcat.startsWith(String(rc).slice(0, 14)));
   const nom = id => { if (id === 'capsula') return 'Base'; const z = zDe(id); const p = z && D.pasos.find(p => p.hacia === z.id); return p?.prc?.id || z?.nombre || String(id).slice(-5); };
   body.innerHTML = `<div class="sala c2"><section class="view"><div class="ph">Cobertura radio<span class="sp"></span><div class="seg" id="cov"><button data-o="cobertura_dron40" class="on">Dron a 40 m</button><button data-o="cobertura_nodo">Nodos de campo</button></div><label class="lyr" style="text-transform:none;letter-spacing:0;font-weight:500"><input type="checkbox" id="cEn" checked> Enlaces</label></div>
     <div style="position:relative;flex:1"><div id="gm" style="position:absolute;inset:0"></div><div class="coords" id="crd">—</div></div></section>
    <section class="side" id="gisSide"><div class="ph">Señal en la finca</div><div class="pb" id="rs"></div></section></div>`;
   const gm = mapaLocal(C.$('#gm'), {zonas: true, cobertura_dron40: true, enlaces: true, prc: true, neuronas: true, vehiculos: true}, {coords: C.$('#crd')}); this._off.push(() => gm.destroy());
   C.$('#cov').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; C.$$('#cov button').forEach(x => x.classList.toggle('on', x === b)); ['cobertura_dron40', 'cobertura_nodo'].forEach(k => gm.S[k] = k === b.dataset.o); gm.apply(); };
   C.$('#cEn').onchange = e => { gm.S.enlaces = e.target.checked; gm.apply(); };
   const draw = () => { const rel = C.ref?.relesOperativos?.() || false; let L = []; try { L = C.comms?.enlaces?.() || []; } catch (e) { console.error(e); }
    const directos = L.filter(l => !l.rele && l.a === 'capsula');
    const q = l => !l.best ? ['bad', 'Sin enlace'] : l.best.margen >= 20 ? ['ok', 'Buena'] : l.best.margen >= 10 ? ['warn', 'Justa'] : ['bad', 'Débil'];
    C.$('#rs').innerHTML = `<div class="lgd"><span>sin señal</span><span class="gr" style="background:linear-gradient(90deg,#ff5468,#ffb020,#3ecf8e)"></span><span>señal directa</span></div>
     <div class="isec">Dron sobre cada parcela</div><table class="t"><thead><tr><th>Parcela</th><th class="n">Desde la base</th><th class="n">Con relés</th></tr></thead><tbody>${PR().map(z => { const s = st(z.refcat); const cr = R.reles?.cobertura_dron_pct_por_parcela?.[z.refcat.slice(0, 14)];
      return `<tr><td><span class="sw" style="background:${z.color}"></span> ${C.esc(z.nombre)}</td><td class="n">${s ? sig(s.dron40.despejado_pct) : '—'}</td><td class="n">${cr != null ? sig(cr) : '—'}</td></tr>`; }).join('')}</tbody></table>
     <div class="isec">Pasos y base</div><table class="t"><thead><tr><th>Paso</th><th class="n">Distancia</th><th>Señal</th></tr></thead><tbody>${directos.map(l => { const [c, t] = q(l); return `<tr><td>${C.esc(nom(l.b))}</td><td class="n">${C.fmt(l.dist)} m</td><td><span class="sig"><i style="background:var(--${c})"></i>${t}</span></td></tr>`; }).join('') || '<tr><td colspan="3" class="empty">Sin datos</td></tr>'}</tbody></table>
     <div class="isec">Referenciadores de paso</div>${(C.ref?.prcs?.() || []).map(p => `<div class="li" style="margin-bottom:5px"><div class="tx"><b>${C.esc(p.prc.id)}</b><span>${p.tipo === 'paso' ? C.esc(C.db.get('pasos', p.ref)?.nombre || '') : 'Relé de radio'} · revisado ${C.ago(p.prc.ultima_verificacion)}</span></div><span class="tag ${p.prc.estado === 'Operativo' ? 'ok' : 'w'}">${C.esc(p.prc.estado === 'Operativo' ? 'en servicio' : String(p.prc.estado || '').toLowerCase())}</span><button class="btn s" data-ver="${p.ref}">Revisar con el dron</button></div>`).join('')}
     <label class="small" style="display:flex;gap:8px;margin-top:10px;align-items:center"><input type="checkbox" id="relOn" ${rel ? 'checked' : ''}> Relés de radio instalados (simulación)</label>
     <p class="small muted">Los referenciadores de los pasos dan al dron y al Corzo una posición precisa. Con los relés, el dron tiene señal en todas las parcelas.</p>`; };
   draw();
   C.$('#rs').onclick = e => { const b = e.target.closest('[data-ver]'); if (b && C.ref?.verify) C.ref.verify(b.dataset.ver); };
   C.$('#rs').onchange = e => { if (e.target.id !== 'relOn') return; D.neuronas.filter(n => n.prc && n.funcion?.startsWith('Relé')).forEach(n => n.prc.estado = e.target.checked ? 'Operativo' : 'Propuesto'); C.db.touch(); C.toast(e.target.checked ? 'Relés en servicio: señal en todas las parcelas' : 'Relés retirados: algunas parcelas quedan sin señal directa', 'ok'); draw(); };
   C.$('#gisNote').textContent = 'Dónde llega la señal del dron y de los nodos de campo'; },
 });


 const redirige = (dest) => ({ full: true, navId: 'gis', render(el, arg) { el.innerHTML = '<div class="empty">Abriendo el mapa…</div>'; const h = '#gis/' + dest + (arg ? '/' + encodeURIComponent(arg) : '');
  setTimeout(() => { history.replaceState(null, '', h); C.render(); }, 0); } });
 C.register('gemelo', redirige('3d'));
 C.redirigeMapa = redirige;
})();


C.register('explotaciones', {
 render(el) { const D = C.db.data; D.explotaciones ||= [];
  el.innerHTML = `<h1 class="pg">Explotaciones</h1><div class="pgsub">Tus explotaciones en CUEVA. Puedes dar de alta una nueva con los ficheros GML del Catastro (Sede Electrónica → descarga de parcela): geometría, superficie y perímetro al momento. Los animales, nodos y robots se configuran después en cada explotación.</div>
  <div class="split"><div><div id="em" class="map" style="height:560px"></div></div><div class="grid" style="align-content:start">
   <div class="card"><h3>Alta desde GML del Catastro<span class="sp"></span></h3><input type="file" id="gml" accept=".gml,.xml" multiple class="in" style="width:100%"><p class="small muted">Puedes elegir varios GML (uno por parcela). Se leen en este equipo; no se envía nada a ningún servidor.</p><input class="in" id="enom" placeholder="Nombre de la explotación" style="width:100%"><button class="btn p" id="bAdd" style="margin-top:8px" disabled>Crear explotación</button><div id="prev" class="small" style="margin-top:8px"></div></div>
   <div class="card"><h3>Tus explotaciones</h3><div id="el"></div></div></div></div>`;
  const map = L.map(C.$('#em'), {maxZoom: 20, minZoom: 5}).setView([43.25, -3.9], 12); C.baseLayers()._def.addTo(map); this.map = map; const grp = L.featureGroup().addTo(map);
  const draw = () => { grp.clearLayers(); C.$('#el').innerHTML = D.explotaciones.map(e => `<div class="li" data-e="${e.id}" style="cursor:pointer"><div class="tx"><b>${C.esc(e.nombre)}</b><span>${C.esc(e.municipio || '')} · ${C.fmt(e.ha, 2)} ha · ${e.parcelas} parcelas${e.real ? ' · en marcha' : ' · importada'}</span></div><span class="tag ${e.activa ? 'ok' : ''}">${e.activa ? 'activa' : '—'}</span></div>`).join('') || '<div class="empty">Sin explotaciones</div>';
   D.zonas.filter(z => z.tipo === 'Prado / pasto').forEach(z => L.geoJSON(z.geom, {style: {color: '#d98a3a', weight: 2, fillOpacity: .15}}).addTo(grp));
   D.explotaciones.filter(e => e.geo).forEach(e => L.geoJSON(e.geo, {style: {color: '#2f7fc1', weight: 2, fillOpacity: .15}}).bindTooltip(e.nombre).addTo(grp)); if (grp.getLayers().length) map.fitBounds(grp.getBounds(), {padding: [30, 30], maxZoom: 16}); };
  C.$('#el').onclick = e => { const r = e.target.closest('[data-e]'); if (!r) return; const x = D.explotaciones.find(y => y.id === r.dataset.e); if (x.geo) map.fitBounds(L.geoJSON(x.geo).getBounds(), {padding: [30, 30]}); else C.go('sala'); };
  let pending = null;
  C.$('#gml').onchange = async e => { const feats = []; for (const f of e.target.files) { try { feats.push(...C.parseCatastroGML(await f.text())); } catch (x) { C.toast(`${C.esc(f.name)}: ${C.esc(x.message)}`, 'b'); } }
   if (!feats.length) return; pending = {type: 'FeatureCollection', features: feats}; const ha = feats.reduce((s, f) => s + f.properties.area_m2, 0) / 1e4;
   C.$('#prev').innerHTML = `${feats.length} parcela(s): ${feats.map(f => `<span class="tag">${C.esc(f.properties.refcat)}</span>`).join(' ')}<br>Superficie oficial ${C.fmt(ha, 2)} ha`; C.$('#bAdd').disabled = false;
   const g = L.geoJSON(pending, {style: {color: '#2f7fc1', weight: 2}}).addTo(grp); map.fitBounds(g.getBounds(), {padding: [30, 30]}); };
  C.$('#bAdd').onclick = () => { if (!pending) return; const ha = pending.features.reduce((s, f) => s + f.properties.area_m2, 0) / 1e4;
   D.explotaciones.push({id: C.uid('exp'), nombre: C.$('#enom').value || 'Explotación importada', municipio: pending.features[0].properties.municipio, ha, parcelas: pending.features.length, geo: pending, real: false, activa: false, creada: C.now()});
   C.audit('alta', 'explotaciones', '-'); C.db.touch(); pending = null; C.toast('Explotación creada', 'ok'); C.render(); };
  draw(); },
 destroy() { this.map?.remove(); this.map = null; },
});

C.parseCatastroGML = txt => { const x = new DOMParser().parseFromString(txt, 'application/xml'); if (x.querySelector('parsererror')) throw new Error('XML no válido');
 const out = []; const ps = [...x.getElementsByTagNameNS('*', 'CadastralParcel')]; if (!ps.length) throw new Error('no contiene parcelas catastrales');
 ps.forEach(p => { const ref = p.getElementsByTagNameNS('*', 'nationalCadastralReference')[0]?.textContent; const area = +p.getElementsByTagNameNS('*', 'areaValue')[0]?.textContent || 0;
  const srs = p.getElementsByTagNameNS('*', 'MultiSurface')[0]?.getAttribute('srsName') || ''; const zone = /2582(\d)/.exec(srs)?.[1] ? +/2582(\d)/.exec(srs)[1] + 20 : 30; if (zone !== 30) throw new Error('de momento solo se admite el huso 30 (EPSG:25830)');
  const polys = [...p.getElementsByTagNameNS('*', 'PolygonPatch')].map(pp => { const ring = el => { const v = el.textContent.trim().split(/\s+/).map(Number); const r = []; for (let i = 0; i < v.length; i += 2) r.push(C.geo.utm2ll(v[i], v[i + 1])); return r; };
   const ext = pp.getElementsByTagNameNS('*', 'exterior')[0]; const ints = [...pp.getElementsByTagNameNS('*', 'interior')]; return [ring(ext.getElementsByTagNameNS('*', 'posList')[0]), ...ints.map(i => ring(i.getElementsByTagNameNS('*', 'posList')[0]))]; });
  out.push({type: 'Feature', properties: {refcat: ref, area_m2: area, municipio: ref ? `INE ${ref.slice(0, 5)}` : ''}, geometry: {type: 'MultiPolygon', coordinates: polys}}); }); return out; };


C.avisoNeutro = (el, titulo, extra = '') => { el.innerHTML = `<div class="card aviso">${C.svg('doc')}<div><h1 class="pg" style="font-size:20px">${C.esc(titulo)}</h1><p class="muted">Esta sección no está disponible en esta versión de la plataforma.</p><div class="row" style="gap:8px"><a class="btn p" href="#sala">Ir a Hoy en la finca</a><a class="btn" href="#gis">Mapa de la finca</a></div>${extra}</div></div>`; };
C.register('docs', { render(el) { C.avisoNeutro(el, 'Documentación', `<div class="small muted" style="margin-top:16px"><b>Fuentes de datos y licencias.</b> Catastro: GML INSPIRE y servicio OVC (Dirección General del Catastro). Relieve y foto aérea PNOA: © Instituto Geográfico Nacional, CC BY 4.0 (copias locales). Leaflet y Three.js: licencia MIT. Normativa: BOE, EUR-Lex y Gobierno de Cantabria (ver «Normativa»).</div>`); } });
