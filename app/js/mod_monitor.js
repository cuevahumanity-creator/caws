'use strict';
C.register('monitor', {
 render(el, arg) {
  const D = C.db.data; const tab = arg || 'alertas';
  const T = {alertas: 'Avisos', lecturas: 'Lecturas en puntos de lectura', neuronas: 'Neuronas y sensores', entorno: 'Entorno y meteo', eventos: 'Registro de eventos', auditoria: 'Auditoría'};
  el.innerHTML = `<h1 class="pg">Avisos</h1><div class="pgsub">Todo lo que la finca te avisa en tiempo real: animales fuera de su prado, salud, agua, porteras, clips que retirar, energía de las neuronas, meteo y existencias.</div>
   <div class="tabs">${Object.entries(T).map(([k, v]) => `<a href="#monitor/${k}" class="${k === tab ? 'on' : ''}">${v}</a>`).join('')}</div><div id="body"></div>`;
  const b = C.$('#body'); this[tab](b, D);
 },
 alertas(b, D) { const draw = () => { const rows = D.alertas.slice(0, 300);
   b.innerHTML = ''; b.appendChild(C.table(rows, [{k: 'sev', t: '', f: x => `<span class="dot ${x.sev === 'b' ? 'b' : 'w'} ${x.estado === 'abierta' ? 'pulse' : ''}"></span>`},
    {k: 'txt', t: 'Aviso'}, {k: 't', t: 'Inicio', f: x => C.dt(x.t)}, {k: 'estado', t: 'Estado', f: x => `<span class="tag ${x.estado === 'abierta' ? 'b' : x.estado === 'reconocida' ? 'w' : 'ok'}">${x.estado}</span>`},
    {k: 'acc', t: 'Acciones', f: x => x.estado === 'resuelta' ? (x.cerrada ? `<span class="small muted">${C.ago(x.cerrada)}</span>` : '') : `<button class="btn s" data-act="ack">Reconocer</button> <button class="btn s" data-act="ok">Resolver</button>${x.key.startsWith('geo_') || x.key.startsWith('inm_') ? ' <button class="btn s p" data-act="uas">Enviar dron</button>' : ''}`}],
    {sort: 't', onAct: (a, id) => { const x = D.alertas.find(y => y.id === id); if (a === 'ack') x.estado = 'reconocida'; if (a === 'ok') { x.estado = 'resuelta'; x.cerrada = C.now(); }
      if (a === 'uas') { const an = C.db.get('animales', x.ref); const m = C.planner.point(an.pos, (x.key.startsWith('geo_') ? 'Arreo · ' : 'Inspección · ') + (an.nombre || an.crotal), x.key.startsWith('geo_') ? 'Arreo' : 'Identificación'); C.sim.launch(D.drones[0].id, m.id); }
      C.audit('alerta ' + a, 'alertas', id); C.db.touch(); draw(); }})); };
  draw(); },
 lecturas(b, D) { b.innerHTML = `<div class="grid g4" id="lk"></div><div class="card" style="margin-top:12px"><h3>Flujo en vivo<span class="sp"></span><span class="small muted">LF = crotal oficial leído en los puntos Titán (pasos, bebederos, manga) · UHF = lectura del dron o el robot (evolución)</span></h3><div id="lt"></div></div>`;
  const draw = () => { const h = D.lecturas.filter(l => Date.now() - new Date(l.t) < 864e5);
   C.$('#lk').innerHTML = [[h.length, 'Lecturas 24 h'], [h.filter(l => l.tipo === 'LF').length, 'LF oficiales'], [h.filter(l => l.lector === 'r1_dron').length, 'Desde el dron'], [new Set(h.map(l => l.animal).filter(Boolean)).size + '/' + D.animales.filter(a => a.estado !== 'baja').length, 'Animales leídos 24 h']].map(([v, l]) => `<div class="card kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('');
   C.$('#lt').innerHTML = `<table class="t"><tr><th>Hora</th><th>Tipo</th><th>Etiqueta</th><th>Animal</th><th>Lector</th><th>Sentido</th><th>RSSI</th></tr>${D.lecturas.slice(0, 60).map(l => { const a = C.db.get('animales', l.animal);
    return `<tr><td>${C.dt(l.t)}</td><td><span class="tag ${l.tipo === 'LF' ? 'ok' : 'i'}">${l.tipo}</span></td><td class="mono">${C.esc(l.tag)}</td><td>${a ? `<a href="#activos/animales/${a.id}">${C.esc(a.nombre || a.crotal)}</a>` : '<span class="tag w">desconocida</span>'}</td><td>${C.esc(C.db.get('lectores', l.lector)?.nombre || l.lector)}</td><td>${l.sentido || '—'}</td><td class="n">${l.rssi}</td></tr>`; }).join('')}</table>`; };
  draw(); this._h = draw; C.bus.on('read', draw); },
 neuronas(b, D) { const draw = () => { b.innerHTML = `<div class="grid g3">${D.neuronas.map(n => { const m = (Date.now() - new Date(n.latido || 0)) / 6e4;
   return `<div class="card"><h3 style="text-transform:none;letter-spacing:0;color:var(--ink)">🧠 ${C.esc(n.nombre)}<span class="sp"></span>${C.onlineTag(n)}</h3><div class="small muted">${C.esc(n.funcion)} · ${C.esc(n.enlace)} · ${C.esc(n.alim)}</div>
    <div class="small" style="margin-top:6px">Latido: ${C.ago(n.latido)} · software ${C.esc(n.fw)}</div>
    ${n.bat != null ? `<div class="small" style="margin-top:6px">Energía ${Math.round(n.bat)} %</div><div class="bar"><i style="width:${n.bat}%"></i></div>` : ''}
    ${n.nivel != null ? `<div class="small" style="margin-top:6px">Nivel abrevadero ${Math.round(n.nivel)} %</div><div class="bar"><i style="width:${n.nivel}%;background:var(--info)"></i></div>` : ''}
    ${m > 120 ? `<button class="btn s" style="margin-top:8px" data-r="${n.id}">Reiniciar remoto</button>` : ''}</div>`; }).join('')}</div>`;
  C.$$('[data-r]', b).forEach(x => x.onclick = () => { const n = C.db.get('neuronas', x.dataset.r); n.offline = false; n.latido = C.now(); C.event('nodo', `${n.nombre}: reinicio remoto OK`, 'ok'); draw(); }); };
  draw(); this._h = draw; C.bus.on('tick', draw); },
 entorno(b, D) { b.innerHTML = `<div class="grid g4" id="mk"></div><div class="grid g2" style="margin-top:12px"><div class="card"><h3>Viento (m/s) · límite despegue ${D.docks[0].viento_max} m/s</h3><canvas class="chart" id="c1"></canvas></div><div class="card"><h3>Temperatura (°C)</h3><canvas class="chart" id="c2"></canvas></div></div>
   <div class="card" style="margin-top:12px"><h3>Nave (sensor ambiental)</h3><div class="small">NH₃ ${C.fmt(C.rnd(4, 9), 1)} ppm · T ${C.fmt(C.sim.meteo.temp + 4, 1)} °C · HR ${Math.round(C.sim.meteo.hr - 5)} % · ITH ${C.fmt(C.ith(C.sim.meteo.temp + 4, C.sim.meteo.hr - 5), 0)} (estrés térmico >68)</div></div>`;
  const draw = () => { const m = C.sim.meteo; C.$('#mk').innerHTML = [[m.viento.toFixed(1) + ' m/s', `Viento medio · dir ${Math.round(m.dir)}°`], [m.racha.toFixed(1) + ' m/s', 'Racha'], [m.temp.toFixed(1) + ' °C', `HR ${Math.round(m.hr)} %`], [m.lluvia + ' mm/h', 'Precipitación']].map(([v, l]) => `<div class="card kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('');
   C.chart(C.$('#c1'), [{data: C.sim.series.viento, color: '#4aa3ff', fill: 1}, {data: C.sim.series.viento.map(() => D.docks[0].viento_max), color: '#ff5d5d'}], {min: 0}); C.chart(C.$('#c2'), [{data: C.sim.series.temp, color: '#f2b632'}], {dec: 1}); };
  draw(); this._h = draw; C.bus.on('tick', draw); },
 eventos(b, D) { b.appendChild(C.table(D.eventos, [{k: 't', t: 'Hora', f: x => C.dt(x.t)}, {k: 'cat', t: 'Origen', f: x => `<span class="tag">${x.cat}</span>`}, {k: 'txt', t: 'Evento'}])); },
 auditoria(b, D) { b.innerHTML = '<p class="small muted">Registro inmutable de altas, modificaciones, bajas, envíos y lanzamientos (trazabilidad y RGPD art. 30).</p>'; b.appendChild(C.table(D.auditoria, [{k: 't', t: 'Hora', f: x => C.dt(x.t)}, {k: 'usuario', t: 'Usuario'}, {k: 'accion', t: 'Acción'}, {k: 'coleccion', t: 'Colección'}, {k: 'id', t: 'Registro', f: x => `<span class="mono">${C.esc(x.id)}</span>`}, {k: 'detalle', t: 'Detalle'}])); },
 destroy() { if (this._h) { ['tick', 'read'].forEach(e => C.bus.h[e] = (C.bus.h[e] || []).filter(f => f !== this._h)); this._h = null; } },
});
C.ith = (t, hr) => (1.8 * t + 32) - (0.55 - 0.0055 * hr) * (1.8 * t - 26);
