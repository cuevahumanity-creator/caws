'use strict';
C.register('activos', {
 render(el, arg) {
  const D = C.db.data; const [col, id] = (arg || 'animales').split('/'); const S = C.SCHEMAS[col] || C.SCHEMAS.animales;
  el.innerHTML = `<h1 class="pg">Animales y equipos</h1><div class="pgsub">Animales, prados, personas, máquinas y equipos de campo: todo queda registrado, situado en el mapa y vinculado a sus obligaciones.</div>
   <div class="tabs">${Object.entries(C.SCHEMAS).map(([k, s]) => `<a href="#activos/${k}" class="${k === col ? 'on' : ''}">${s.ic} ${s.tp || s.t + 's'}<span class="bd">${(D[k] || []).filter(x => x.estado !== 'baja').length}</span></a>`).join('')}</div><div id="body"></div>`;
  const body = C.$('#body');
  if (id && col === 'animales') return this.ficha(body, id);
  const rows = (D[col] || []).filter(x => col !== 'animales' || x.estado !== 'baja');
  const tools = [C.btn(`＋ Alta de ${S.t.toLowerCase()}`, () => this.edit(col), 'p')];
  if (col === 'animales') tools.push(C.btn('📡 Alta por lectura RFID', () => this.altaRFID()), C.btn('⬇ Libro de registro (CSV)', () => this.libro()));
  tools.push(C.btn('⬇ CSV', () => C.download(`${col}.csv`, C.csv([S.fields.filter(f => f.k).map(f => f.t), ...rows.map(r => S.fields.filter(f => f.k).map(f => Array.isArray(r[f.k]) ? r[f.k].join('|') : r[f.k]))]), 'text/csv')));
  body.appendChild(C.table(rows, [...S.cols, {k: '_a', t: '', f: () => '<button class="btn s" data-act="ed">Editar</button>'}], {
   tools, onAct: (a, rid) => this.edit(col, rid), onRow: rid => col === 'animales' ? C.go('activos', 'animales/' + rid) : this.edit(col, rid)}));
  if (col === 'animales') body.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:12px"><h3>Identificación: lo que exige la norma y lo que añade CUEVA</h3><div class="small">
   <b>Oficial (RD 787/2023):</b> crotal convencional en la oreja derecha y crotal electrónico LF ISO 11784/11785 en la izquierda, en ≤20 días y antes de salir de la explotación; nacimiento notificado en 7 días. Lectura LF a corta distancia: manga y puntos de lectura Titán.<br>
   <b>Clip CUEVA:</b> pieza pequeña que se engancha <b>sobre el crotal</b> (no es un tercer crotal ni identificación oficial, art. 15.3): actividad, postura, temperatura orientativa y posición del animal. Se pone al crotalar, se retira antes de cada salida y se reacondiciona para otro animal. No aplica estímulos eléctricos (RD 1053/2022 art. 7.3.e). <a href="#equipos/clips">Inventario de clips</a></div></div>`);
 },
 edit(col, id) { const S = C.SCHEMAS[col]; const o = id ? C.db.get(col, id) : {}; const f = C.form(S.fields, o);
  const btns = [{label: 'Cancelar'}, {label: id ? 'Guardar' : 'Dar de alta', cls: 'p', fn: () => { const v = f.read(); if (!v) return false;
   if (col === 'animales' && v.crotal && C.db.data.animales.some(a => a.crotal === v.crotal && a.id !== id)) { C.toast('Código ya existe en la explotación', 'b'); return false; }
   const obj = {...o, ...v}; if (!id && col === 'animales') { const z = C.db.get('zonas', v.zona) || C.db.data.zonas[0]; obj.pos = z.geom ? C.geo.randomIn(z.geom) : null; obj.hdg = 0; obj.act = .6; obj.estado = 'activa'; if (!v.crotal) obj.pendiente_identificar = true;
    if (v.origen !== 'Nacido en la explotación') C.tramites.create('cambios', {animal: obj, motivo: 'Entrada por ' + v.origen.toLowerCase()}); else C.tramites.create('nac', {animal: obj}); }
   let clipTxt = ''; if (col === 'animales' && id && o.pendiente_identificar && v.crotal) { obj.pendiente_identificar = false; obj.f_ident = C.today(); C.tramites.create('nac', {animal: obj}); obj._clip = true; }
   if (['neuronas', 'pasos', 'docks'].includes(col) && !obj.latido) obj.latido = C.now();
   const ponClip = obj._clip || (!id && col === 'animales' && v.crotal); delete obj._clip; C.db.upsert(col, obj);
   if (ponClip && C.clips) { const r = C.clips.instalar(obj.id); clipTxt = r.ok ? ` · ${r.texto}: colócalo sobre el crotal` : ` · ${r.texto}`; }
   C.tramites.scan(); C.toast(`${S.t} ${id ? 'actualizado' : 'dado de alta'}${C.esc(clipTxt)}`, 'ok'); C.render(); }}];
  if (id) btns.unshift({label: col === 'animales' ? 'Registrar baja…' : 'Eliminar', cls: 'd', fn: () => { if (col === 'animales') { setTimeout(() => this.baja(id), 50); return; } if (confirm('¿Eliminar este registro?')) { C.db.remove(col, id); C.render(); } }});
  C.modal(`${S.ic} ${id ? 'Editar' : 'Alta de'} ${S.t.toLowerCase()}`, f, btns); },
 baja(id) { const a = C.db.get('animales', id); const f = C.form([{k: 'tipo', t: 'Tipo de baja', type: 'select', req: 1, opts: ['Muerte en explotación', 'Sacrificio de urgencia', 'Venta a otra explotación', 'Salida a matadero', 'Traslado a otra explotación propia']},
   {k: 'fecha', t: 'Fecha', type: 'date', def: C.today(), req: 1}, {k: 'destino', t: 'REGA destino / matadero'}, {k: 'causa', t: 'Causa / observaciones', type: 'textarea', w: 1}]);
  C.modal(`Baja de ${C.esc(a.nombre || a.crotal)}`, f, [{label: 'Cancelar'}, {label: 'Registrar baja', cls: 'p', fn: () => { const v = f.read(); if (!v) return false;
   const esp = C.enEspera().find(t => t.animal === id && t.fin_carne >= v.fecha); if (esp && v.tipo === 'Salida a matadero') { C.toast(`BLOQUEADO: tiempo de espera de carne hasta ${C.d(esp.fin_carne)} (${C.esc(esp.medicamento)})`, 'b'); return false; }
   Object.assign(a, {estado: 'baja', baja: v}); C.db.upsert('animales', a);
   if (v.tipo.startsWith('Muerte') || v.tipo.startsWith('Sacrificio')) { C.tramites.create('muerte', {animal: a, fecha: v.fecha}); C.tramites.create('sandach', {animal: a, fecha: v.fecha}); }
   else C.tramites.create('guia', {animales: [a], fecha: v.fecha, destino: v.destino, motivo: v.tipo});
   const cl = C.clips?.de?.(id); C.toast(`Baja registrada · trámites generados para revisión${cl ? ` · recupera su clip ${C.esc(cl.num)} (aviso en «Equipos y cobertura»)` : ''}`, 'ok'); C.go('tramites'); }}]); },
 ficha(el, id) { const D = C.db.data, a = C.db.get('animales', id); if (!a) { el.innerHTML = '<div class="empty">No encontrado</div>'; return; }
  const tr = D.tratamientos.filter(t => t.animal === id), lec = D.lecturas.filter(l => l.animal === id).slice(0, 30), esp = C.enEspera().filter(t => t.animal === id);
  const hijos = D.animales.filter(x => x.madre && x.madre === a.crotal);
  const crias = a.categoria === 'Vaca' ? (C.criasDe ? C.criasDe(a) : hijos.filter(x => x.estado !== 'baja' && /Ternero/i.test(x.categoria || ''))) : []; const partos = (D.reproduccion || []).filter(r => r.animal === id && r.tipo === 'Parto').length;
  const grupo = C.grupoManejo && C.GRUPOS_MANEJO ? C.GRUPOS_MANEJO[C.grupoManejo(a)] : ''; const lote = a.lote ? (C.LOTES?.[a.lote]?.nombre || a.lote) : '';
  el.innerHTML = `<div class="tb"><a class="btn s" href="#activos/animales">← Rebaño</a><h2 style="margin:0">${C.esc(a.nombre || '—')} <span class="mono muted">${C.esc(a.crotal || 'SIN IDENTIFICAR')}</span></h2><span class="sp"></span>
   <button class="btn" id="bEd">Editar</button><button class="btn" id="bTr">＋ Tratamiento</button><a class="btn" href="#cercas/ahora/${C.esc(id)}">📍 Dónde está</a><a class="btn" href="#salud/animal/${C.esc(id)}">Salud</a><button class="btn" id="bLoc">Localizar con dron</button><button class="btn d" id="bBaja">Baja</button></div>
   ${esp.length ? `<div class="card" style="border-color:var(--bad);margin-bottom:12px"><b style="color:var(--bad)">⛔ En tiempo de espera (carne)</b> · ${esp.map(t => `${C.esc(t.medicamento)}: carne hasta ${C.d(t.fin_carne)}`).join(' · ')}<br><span class="small muted">CUEVA bloquea la salida a matadero y a cebadero hasta que termine (Reg. (UE) 2019/6 · RD 666/2023)</span></div>` : ''}
   <div class="grid g3"><div class="card"><h3>Identificación</h3><table class="t">
    ${[['Código oficial', a.crotal], ['EID LF (ISO 11784)', a.eid_lf], ['Soporte', a.tipo_eid], ['Clip CUEVA', C.clips?.texto ? C.clips.texto(a.id) : '—'], ['Nacimiento', C.d(a.fnac) + ' · ' + C.edad(a.fnac)], ['Sexo / raza', `${a.sexo} · ${a.raza}`], ['Madre', a.madre], ['Padre', a.padre], ['Origen', a.origen]].map(([k, v]) => `<tr><td class="muted">${k}</td><td class="mono">${C.esc(v || '—')}</td></tr>`).join('')}</table></div>
   <div class="card"><h3>Estado y manejo</h3><table class="t">
    ${[['Categoría', a.categoria], ['Grupo de manejo', grupo], ['Lote', lote], ['Estado reproductivo', a.estado_rep], ['Zona', C.db.get('zonas', a.zona)?.nombre], ['Peso / CC', `${a.peso || '—'} kg · CC ${a.cc || '—'}`], ...(a.categoria === 'Vaca' ? [['Cría al pie', crias.length ? crias.map(h => h.crotal || h.nombre || 'sin identificar').join(', ') : 'no'], ['Partos registrados', String(partos)]] : []), ['Sanidad', a.calif], ['Última lectura', a.ultima_lectura ? `${C.ago(a.ultima_lectura.t)} · ${a.ultima_lectura.por}` : '—'], ['Visto por dron', a.visto ? `${C.ago(a.visto.t)} · IA ${Math.round(a.visto.conf * 100)} %` : '—'], ['Crías', hijos.map(h => h.nombre).join(', ') || '—']].map(([k, v]) => `<tr><td class="muted">${k}</td><td>${C.esc(v || '—')}</td></tr>`).join('')}</table></div>
   <div class="card"><h3>Posición</h3><div id="fm" class="map" style="height:260px"></div></div></div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Tratamientos (Reg. 2019/6 art. 108)</h3>${tr.length ? `<table class="t"><tr><th>Fecha</th><th>Medicamento</th><th>Receta</th><th>Espera carne</th></tr>${tr.map(t => `<tr><td>${C.d(t.fecha)}</td><td>${C.esc(t.medicamento)}<br><span class="muted small">${C.esc(t.motivo)}</span></td><td class="mono">${C.esc(t.receta)}</td><td>${t.espera_carne_d ?? 0} d</td></tr>`).join('')}</table>` : '<div class="empty">Sin tratamientos</div>'}</div>
   <div class="card"><h3>Lecturas RFID</h3>${lec.length ? `<table class="t"><tr><th>Hora</th><th>Tipo</th><th>Lector</th><th>RSSI</th></tr>${lec.map(l => `<tr><td>${C.dt(l.t)}</td><td><span class="tag ${l.tipo === 'LF' ? 'ok' : 'i'}">${l.tipo}</span></td><td>${C.esc(C.db.get('lectores', l.lector)?.nombre || l.lector)}</td><td>${l.rssi} dBm</td></tr>`).join('')}</table>` : '<div class="empty">Sin lecturas registradas</div>'}</div></div>`;
  C.$('#bEd').onclick = () => this.edit('animales', id); C.$('#bBaja').onclick = () => this.baja(id); C.$('#bTr').onclick = () => C.mods.sanidad.addTrat(id);
  C.$('#bLoc').onclick = () => { if (!a.pos) return; const m = C.planner.point(a.pos, 'Localizar ' + (a.nombre || a.crotal)); if (C.sim.launch(D.drones[0].id, m.id)) C.toast('Dron en camino: identificación a 5 m AGL', 'ok'); };
  if (a.pos) { const m = L.map(C.$('#fm'), {maxZoom: 21}).setView([a.pos[1], a.pos[0]], 17); C.baseLayers()._def.addTo(m);
   const z = C.db.get('zonas', a.zona); if (z?.geom) L.geoJSON(z.geom, {style: {color: z.color, fillOpacity: .1}}).addTo(m); L.circleMarker([a.pos[1], a.pos[0]], {radius: 7, color: '#111', fillColor: '#f2b632', fillOpacity: 1}).addTo(m); this._fm = m; } },
 altaRFID() { const D = C.db.data; const b = document.createElement('div');
  b.innerHTML = `<p class="small muted">Acerque el lector (LF) al crotal electrónico o seleccione una lectura reciente sin animal asociado. El sistema propone la ficha con el código leído (724 + 12 cifras → ES + 12 cifras).</p>
  <div class="row"><input class="in" id="tag" placeholder="724031234567890" style="flex:1"><button class="btn" id="sim">Simular lectura LF</button></div><div id="unk" style="margin-top:10px"></div>`;
  const unk = D.lecturas.filter(l => !l.animal).slice(0, 8); C.modal('📡 Alta por lectura RFID', b, [{label: 'Cancelar'}, {label: 'Continuar', cls: 'p', fn: () => { const t = C.$('#tag').value.trim(); if (C.validEID(t)) { C.toast(C.validEID(t), 'b'); return false; }
   setTimeout(() => { C.mods.activos.edit('animales'); C.$('#f_eid_lf').value = t; C.$('#f_crotal').value = 'ES' + t.slice(3); }, 60); }}]);
  C.$('#unk').innerHTML = unk.length ? '<b class="small">Lecturas sin animal:</b> ' + unk.map(l => `<button class="btn s" data-t="${l.tag}">${l.tag}</button>`).join(' ') : '';
  C.$('#unk').onclick = e => { const t = e.target.dataset.t; if (t) C.$('#tag').value = t; };
  C.$('#sim').onclick = () => { C.$('#tag').value = '72403' + String(Math.floor(Math.random() * 1e10)).padStart(10, '0'); }; },
 libro() { const D = C.db.data; const rows = [['Código identificación', 'Fecha nacimiento', 'Sexo', 'Raza/morfotipo', 'Código madre', 'Fecha alta', 'Causa alta', 'REGA origen', 'Fecha baja', 'Causa baja', 'Destino', 'Tipo identificador']];
  D.animales.forEach(a => rows.push([a.crotal, a.fnac, a.sexo, a.raza, a.madre, a.f_alta, a.origen, a.rega_origen, a.baja?.fecha, a.baja?.tipo, a.baja?.destino, a.tipo_eid]));
  C.download(`libro_registro_${D.explotacion.rega || 'REGA'}_${C.today()}.csv`, C.csv(rows), 'text/csv'); C.audit('exportación', 'libro_registro', '-'); },
 destroy() { this._fm?.remove(); this._fm = null; },
});
