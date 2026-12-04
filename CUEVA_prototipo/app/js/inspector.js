'use strict';
(() => {
 const D = () => C.db.data;
 const near = (pos, r) => D().animales.filter(a => a.pos && a.estado !== 'baja' && C.geo.dist(a.pos, pos) < r);

 C.links.register('animal', id => { const a = C.entity('animal', id), out = []; if (!a) return out;
  const z = C.db.get('zonas', a.zona); if (z) out.push({tipo: 'zona', id: z.id, label: z.nombre, k: 'está en'});
  const p = D().pasos.find(p => p.hacia === a.zona); if (p) out.push({tipo: 'paso', id: p.id, label: `${p.prc?.id || ''} ${p.nombre}`, k: 'paso de su zona'});
  const m = D().animales.find(x => x.crotal && x.crotal === a.madre); if (m) out.push({tipo: 'animal', id: m.id, label: m.nombre, k: 'madre'});
  D().animales.filter(x => x.madre && x.madre === a.crotal).forEach(h => out.push({tipo: 'animal', id: h.id, label: h.nombre, k: 'cría'}));
  D().tratamientos.filter(t => t.animal === id).forEach(t => out.push({tipo: 'tratamiento', id: t.id, label: t.medicamento, k: 'tratamiento', t: C.d(t.fecha)}));
  D().tramites.filter(t => t.key?.includes(id) || t.datos?.codigo === a.crotal).forEach(t => out.push({tipo: 'tramite', id: t.id, label: t.titulo, k: 'trámite', t: t.estado}));
  D().alertas.filter(x => x.ref === id && x.estado !== 'resuelta').forEach(x => out.push({tipo: 'alerta', id: x.id, label: x.txt, k: 'alerta'}));
  return out; });
 C.links.register('zona', id => { const z = C.entity('zona', id), out = []; if (!z) return out;
  D().animales.filter(a => a.zona === id && a.estado !== 'baja').forEach(a => out.push({tipo: 'animal', id: a.id, label: a.nombre || a.crotal, k: 'animal'}));
  D().pasos.filter(p => p.hacia === id || p.desde === id).forEach(p => out.push({tipo: 'paso', id: p.id, label: p.nombre, k: 'paso'}));
  D().neuronas.filter(n => n.zona === id).forEach(n => out.push({tipo: 'neurona', id: n.id, label: n.nombre, k: 'nodo de campo'}));
  D().misiones.filter(m => (m.zonas || []).includes(id) && !m.temporal).forEach(m => out.push({tipo: 'mision', id: m.id, label: m.nombre, k: 'misión'}));
  return out; });
 C.links.register('paso', id => { const p = C.entity('paso', id), out = []; if (!p) return out;
  [p.desde, p.hacia].forEach(z => { const zz = C.db.get('zonas', z); if (zz) out.push({tipo: 'zona', id: z, label: zz.nombre, k: z === p.hacia ? 'da acceso a' : 'desde'}); });
  const n = C.db.get('neuronas', p.neurona); if (n) out.push({tipo: 'neurona', id: n.id, label: n.nombre, k: 'nodo de campo'}); const l = C.db.get('lectores', p.lector); if (l) out.push({tipo: 'lector', id: l.id, label: l.nombre, k: 'lector'});
  (D().camaras || []).filter(c => c.paso === id).forEach(c => out.push({tipo: 'camara', id: c.id, label: c.nombre, k: 'cámara'}));
  D().lecturas.filter(r => r.paso === id).slice(0, 6).forEach(r => { const a = C.db.get('animales', r.animal); out.push({tipo: 'animal', id: r.animal, label: `${a?.nombre || r.tag} (${r.tipo} ${r.sentido || ''})`, k: 'leído', t: C.ago(r.t)}); });
  return out; });
 const vehLinks = id => { const v = C.db.get('drones', id) || C.db.get('robots', id), out = []; if (!v) return out;
  const m = C.db.get('misiones', v.mision); if (m) out.push({tipo: 'mision', id: m.id, label: m.nombre, k: 'misión activa'}); const dk = C.db.get('docks', v.dock); if (dk) out.push({tipo: 'dock', id: dk.id, label: dk.nombre, k: 'base'});
  (D().camaras || []).filter(c => c.vehiculo === id).forEach(c => out.push({tipo: 'camara', id: c.id, label: c.nombre, k: 'cámara'}));
  if (v.loc?.ultimo_fix) { const p = C.db.get('pasos', v.loc.ultimo_fix.ref) || C.db.get('neuronas', v.loc.ultimo_fix.ref); if (p) out.push({tipo: p.prc && p.hacia ? 'paso' : 'neurona', id: p.id, label: `${p.prc?.id} · ${v.loc.ultimo_fix.metodo}`, k: 'última referencia', t: C.ago(v.loc.ultimo_fix.t)}); }
  if (v.pos) near(v.pos, 30).forEach(a => out.push({tipo: 'animal', id: a.id, label: a.nombre, k: 'cerca (30 m)'}));
  D().vuelos?.filter(f => f.vehiculo === id).slice(0, 4).forEach(f => out.push({tipo: 'mision', id: null, label: `${f.mision} · ${C.fmt(f.dist_m)} m`, k: 'registro', t: C.ago(f.t)}));
  return out; };
 C.links.register('dron', vehLinks); C.links.register('robot', vehLinks);
 C.links.register('neurona', id => { const n = C.entity('neurona', id), out = []; if (!n) return out; const z = C.db.get('zonas', n.zona); if (z) out.push({tipo: 'zona', id: z.id, label: z.nombre, k: 'zona'});
  D().lectores.filter(l => l.neurona === id).forEach(l => out.push({tipo: 'lector', id: l.id, label: l.nombre, k: 'lector'})); D().pasos.filter(p => p.neurona === id).forEach(p => out.push({tipo: 'paso', id: p.id, label: p.nombre, k: 'paso'})); return out; });
 C.links.register('alerta', id => { const a = C.entity('alerta', id); if (!a) return []; const t = ['animal', 'neurona', 'zona'].map(k => [k, C.entity(k, a.ref)]).find(x => x[1]); return t ? [{tipo: t[0], id: a.ref, label: C.ENT[t[0]].label(t[1]), k: 'origen'}] : []; });
 C.links.register('mision', id => { const m = C.entity('mision', id); if (!m) return []; return (m.zonas || []).map(z => ({tipo: 'zona', id: z, label: C.db.get('zonas', z)?.nombre, k: 'cubre'})).concat(m.ancla ? [{tipo: 'paso', id: m.ancla, label: C.db.get('pasos', m.ancla)?.prc?.id, k: 'anclada a'}] : []); });
 C.links.register('tratamiento', id => { const t = C.entity('tratamiento', id); return t ? [{tipo: 'animal', id: t.animal, label: C.db.get('animales', t.animal)?.nombre, k: 'animal'}] : []; });


 const grupoLote = a => [...(C.grupoManejo && C.GRUPOS_MANEJO ? [['Grupo de manejo', C.GRUPOS_MANEJO[C.grupoManejo(a)] || '—']] : []), ...(C.LOTES && a.lote ? [['Lote', C.LOTES[a.lote]?.nombre || a.lote]] : [])];
 const crias = a => { if (a.categoria !== 'Vaca') return []; const L = C.criasDe ? C.criasDe(a) : D().animales.filter(x => x.estado !== 'baja' && x.madre && x.madre === a.crotal && /Ternero/i.test(x.categoria || '')); const partos = (D().reproduccion || []).filter(r => r.animal === a.id && r.tipo === 'Parto').length;
  return [['Cría al pie', L.length ? L.map(x => x.crotal || x.nombre || 'sin identificar').join(', ') : 'no'], ['Partos registrados', partos]]; };
 const KV = {
  animal: a => [['Código oficial', a.crotal || 'SIN IDENTIFICAR'], ['EID LF', a.eid_lf], ['Clip CUEVA', C.clips?.texto ? C.clips.texto(a.id) : '—'], ...(C.cercas?.loc ? (L => L && Number.isFinite(L.lat) ? [['Posición', L.fuente === 'titan' ? 'exacta (punto Titán)' : `aproximada ±${L.precision_m} m${a.huido ? ' · FUERA DE SU PRADO' : ''}`]] : [])(C.cercas.loc(a)) : []), ['Raza · sexo', `${a.raza} · ${a.sexo}`], ['Edad', C.edad(a.fnac)], ['Categoría', a.categoria], ...grupoLote(a), ['Estado', a.estado_rep], ...crias(a), ['Peso · CC', `${a.peso || '—'} kg · ${a.cc || '—'}`], ['Sanidad', a.calif], ['Última lectura', a.ultima_lectura ? `${C.ago(a.ultima_lectura.t)} · ${a.ultima_lectura.por}` : '—'], ['Visto por dron', a.visto ? `${C.ago(a.visto.t)} · IA ${Math.round(a.visto.conf * 100)} %` : '—'], ['En tiempo de espera (carne)', (C.enEspera ? C.enEspera() : []).filter(t => t.animal === a.id).map(t => `hasta ${C.d(t.fin_carne)} · ${t.medicamento || ''}`).join(' / ') || 'no']],
  zona: z => [['Tipo', z.tipo], ['Ref. catastral', z.refcat], ['SIGPAC', z.sigpac], ['Superficie', z.sup_m2 ? C.fmt(z.sup_m2 / 1e4, 2) + ' ha' : '—'], ['Cota media · pendiente', `${z.cota ? C.fmt(z.cota) + ' m' : '—'} · ${z.pendiente ?? '—'} %`], ['Capacidad', z.cap_ugm + ' UGM'], ['Pasto (estimado)', z.biomasa != null ? Math.round(z.biomasa) + ' %' : '—'], ...C.zonaRadio(z)],
  paso: p => [['Referenciador de paso', p.prc?.id], ['Estado', p.prc?.estado], ['Posición', p.prc ? `topografiada · ±${p.prc.topografia.precision_h_m * 100} cm · ${C.d(p.prc.topografia.fecha)}` : '—'], ['Última verificación', p.prc ? C.ago(p.prc.ultima_verificacion) : '—'], ['Tipo', p.tipo], ['Cruces hoy', p.cruces || 0], ['Coordenadas', `${p.lat?.toFixed(6)}, ${p.lon?.toFixed(6)}`]],
  punto: p => [['Tipo', {orbita: 'Neurona Órbita', titan: 'Neurona Titán (punto de lectura)', puerta: 'Sensor de portera', bebedero: 'Sonda de bebedero', meteo: 'Estación meteorológica'}[p.tipo] || p.tipo], ['Módulo', p.modulo === 'kit' ? 'kit de arranque' : 'ampliación'], ['Sitio', C.cercas?.zc ? C.cercas.zc(p.zona) : p.zona], ['Energía', /Red/.test(p.alimentacion || '') ? 'red eléctrica' : (p.bateria != null ? p.bateria + ' %' : '—')], ['Estado', p.estado], ['Última señal', C.ago(p.ultimo)]],
  neurona: n => [['Función', n.funcion], ['Enlace · alimentación', `${n.enlace} · ${n.alim}`], ['Energía', n.bat != null ? Math.round(n.bat) + ' %' : '—'], ['Nivel agua', n.nivel != null ? Math.round(n.nivel) + ' %' : '—'], ['Latido', C.ago(n.latido)], ['Software', n.fw], ...(n.prc ? [['Referenciador', `${n.prc.id} · ${n.prc.estado}`]] : [])],
  dron: v => [['Modelo', v.modelo], ['Estado', v.estado], ['Batería', Math.round(v.bat) + ' %'], ['Altura', (v.alt ? Math.round(v.alt) : 0) + ' m AGL'], ['Localización', `σ ${C.fmt(v.loc?.err_m || 0, 2)} m · ${v.loc?.fuente || '—'}`], ['Categoría', v.categoria], ['Horas', C.fmt(v.horas || 0, 1)]],
  robot: v => [['Modelo', v.modelo], ['Tracción', v.traccion], ['Estado', v.estado], ['Batería', Math.round(v.bat) + ' %'], ['Localización', `σ ${C.fmt(v.loc?.err_m || 0, 2)} m · ${v.loc?.fuente || '—'}`], ['Marcado CE', v.ce ? 'sí' : 'pendiente (Reg. 2023/1230)']],
  dock: d => [['Tipo', d.tipo], ['Estado', d.estado], ['Carga', d.carga], ['Viento máx.', d.viento_max + ' m/s'], ['Comunicaciones', d.comms]],
  alerta: a => [['Severidad', a.sev === 'b' ? 'Crítica' : 'Aviso'], ['Estado', a.estado], ['Inicio', C.dt(a.t)], ['Asignada a', a.asignada || '—'], ['Procedimiento', (C.SOP[a.key?.split('_')[0]] || C.SOP.def).titulo]],
  mision: m => [['Tipo', m.tipo], ['Vehículo', vNom(m.vehiculo)], ['Distancia', C.fmt(m.dist_m) + ' m'], ['Duración', C.fmt(m.dur_s / 60, 1) + ' min'], ['Cargas de batería', m.ciclos || 1], ['Altura', m.alt + ' m AGL'], ['Programación', m.prog?.activa ? m.prog.hora : 'manual'], ['Anclada a', m.ancla ? C.db.get('pasos', m.ancla)?.prc?.id : 'no']],
  camara: c => [['Tipo', c.tipo], ['Vehículo', c.vehiculo ? vNom(c.vehiculo) : '—'], ['Altura', c.h ? c.h + ' m' : '—']],
  tramite: t => [['Estado', t.estado], ['Modo', t.modo], ['Vence', C.d(t.vence)], ['Norma', t.norma], ['Destino', t.sistema]],
  tratamiento: t => [['Fecha', C.d(t.fecha)], ['Medicamento', t.medicamento], ['Motivo', t.motivo], ['Receta', t.receta], ['Espera carne', `${t.espera_carne_d ?? 0} d`]],
 };
 C.zonaRadio = z => { const r = window.CUEVA_T2?.radio?.por_parcela?.[z.refcat?.slice(0, 14)]; const rr = window.CUEVA_T2?.radio?.reles?.cobertura_dron_pct_por_parcela?.[z.refcat?.slice(0, 14)]; if (!r) return [];
  return [['Cobertura dron (desde el box)', `${r.dron40.despejado_pct} %` + (rr != null ? ` → ${rr} % con relés` : '')], ['Transitable para el Corzo', `${r.pct_ruedas_ok} %`]]; };

 C.SOP = {
  geo: {titulo: 'Animal fuera de geocerca', pasos: ['Confirmar en cámara/dron (IA visual)', 'Enviar dron en modo arreo (aproximación < 3 m/s, > 8 m)', 'Si no responde, enviar robot o vaquero', 'Revisar cercado en el punto de salida (misión de inspección)'], acc: ['arreo', 'robot', 'inspeccion']},
  inm: {titulo: 'Inmovilidad prolongada', pasos: ['Ver térmica del dron (fiebre / parto)', 'Avisar a vaquero', 'Si parto: preparar identificación del ternero (≤ 20 días)', 'Si enfermedad: avisar al veterinario'], acc: ['ident', 'vet']},
  off: {titulo: 'Neurona sin conexión', pasos: ['Reinicio remoto', 'Comprobar energía solar / batería', 'Ruta de inspección con robot'], acc: ['reboot']},
  agu: {titulo: 'Abrevadero bajo', pasos: ['Comprobar boya de llenado', 'Revisar caudal y fugas', 'Abastecer con cuba si es necesario'], acc: []},
  idn: {titulo: 'Ternero sin identificar', pasos: ['Colocar crotal (dcha.) + electrónico (izda.)', 'Leer el EID con el lector y vincular', 'Validar la notificación de nacimiento (7 días)'], acc: ['tramites']},
  lec: {titulo: 'Sin señal del clip', pasos: ['Ver su última posición en Prados y localización', 'Comprobar si calla también parte de su grupo (fuera de cobertura)', 'Buscarlo en persona y revisar el clip'], acc: ['localizar']},
  cli: {titulo: 'Riesgo meteorológico para el ganado', pasos: ['Revisar la previsión y la ventana de riesgo (módulo Clima)', 'Calor: sombra, agua extra, pastoreo nocturno, ventilación de la nave', 'Frío / lluvia / viento: terneros y partos a la nave, cama seca', 'Tormenta: retirar el ganado de cotas altas y árboles aislados; no volar', 'Encharcamiento: no pastorear parcelas bajas o en pendiente (pisoteo)'], acc: []},
  sil: {titulo: 'Silo de pienso', pasos: ['Comprobar el nivel (radar) y el consumo', 'Confirmar el pedido propuesto en el ERP', 'Avisar al proveedor con el plazo de entrega'], acc: []},
  pur: {titulo: 'Fosa de purines', pasos: ['Revisar días hasta el llenado', 'Planificar la aplicación según el calendario y la meteo (no con suelo saturado)', 'Registrar la aplicación por parcela'], acc: []},
  agu2: {titulo: 'Agua', pasos: ['Revisar consumo frente a necesidad', 'Buscar fugas', 'Comprobar la boya'], acc: []},
  for: {titulo: 'Balance forrajero', pasos: ['Revisar la oferta de pasto frente a la demanda', 'Ajustar la rotación y la carga', 'Suplementar con forraje conservado'], acc: []},
  def: {titulo: 'Revisión', pasos: ['Revisar y resolver'], acc: []},
 };
 const ACTIONS = {
  animal: a => [['Ficha completa', () => C.go('activos', 'animales/' + a.id)], ['Trazabilidad', () => C.go('trazabilidad', 'animal/' + a.id)], ['📍 Localizar con dron', () => { const m = C.planner.point(a.pos, 'Localizar ' + (a.nombre || a.crotal)); if (C.sim.launch(D().drones[0].id, m.id)) C.toast('Dron en camino (identificación a 5 m)', 'ok'); }], ['Ver en 3D', () => C.go('gemelo', 'animal/' + a.id)]],
  zona: z => [['Ronda de vigilancia', () => { const m = C.planner.build({nombre: 'Ronda ' + z.nombre, zonas: [z.id], alt: 45, vel: 8}); D().misiones.push(m); C.db.touch(); if (C.sim.launch(D().drones[0].id, m.id)) C.toast('Ronda lanzada', 'ok'); }], ['Inspección de cercas', () => { const m = C.planner.build({nombre: 'Cercas ' + z.nombre, tipo: 'Inspección de cercas', zonas: [z.id], alt: 15, vel: 5}); D().misiones.push(m); C.db.touch(); C.sim.launch(D().drones[0].id, m.id); }], ['Ver en 3D', () => C.go('gemelo', 'zona/' + z.id)]],
  paso: p => [['Verificar con el dron', () => C.ref?.verify(p.id)], ['Anclar misión', () => C.go('referencias', p.id)], ['Simular lectura LF', () => { const a = D().animales.find(x => x.zona === p.hacia && x.eid_lf); if (a) C.sim.ingestRead({tag: a.eid_lf, tipo: 'LF', lector: p.lector, paso: p.id, sentido: 'A→B'}); }], ['Ver en 3D', () => C.go('gemelo', 'paso/' + p.id)]],
  dron: v => [['Seguir en 3D', () => C.go('gemelo', 'dron/' + v.id)], ['Ver en el entorno', () => C.go('vehiculos', 'dron')], ['Volver a base', () => { if (v.mision) v.estado = 'Regreso a base'; }], ['Ronda de vigilancia', () => { const m = D().misiones.find(m => m.tipo === 'Vigilancia' && m.vehiculo.startsWith('uas')); if (m) C.sim.launch(v.id, m.id); }]],
  robot: v => [['Seguir en 3D', () => C.go('gemelo', 'robot/' + v.id)], ['Ver en el entorno', () => C.go('vehiculos', 'corzo')], ['Patrulla', () => { const m = D().misiones.find(m => m.vehiculo.startsWith('ugv')); if (m) C.sim.launch(v.id, m.id); }], ['Volver a base', () => { if (v.mision) v.estado = 'Regreso a base'; }]],
  alerta: a => [['Reconocer', () => { a.estado = 'reconocida'; a.asignada = D().sesion?.usuario; C.db.touch(); C.inspect('alerta', a.id); }], ['Resolver', () => { a.estado = 'resuelta'; a.cerrada = C.now(); C.db.touch(); C.inspect('alerta', a.id); }], ...((C.SOP[a.key?.split('_')[0]] || C.SOP.def).acc.includes('arreo') ? [['✈ Enviar dron (arreo)', () => { const an = C.db.get('animales', a.ref); const m = C.planner.point(an.pos, 'Arreo · ' + an.nombre, 'Arreo'); C.sim.launch(D().drones[0].id, m.id); }]] : []), ...((C.SOP[a.key?.split('_')[0]] || C.SOP.def).acc.includes('robot') ? [['⛟ Enviar robot', () => { const an = C.db.get('animales', a.ref); C.ref?.sendRobotTo(an.pos, an); }]] : [])],
  mision: m => [['Lanzar', () => { const v = m.vehiculo.startsWith('uas') ? D().drones[0] : D().robots.find(r => r.id === m.vehiculo) || D().robots[0]; C.sim.launch(v.id, m.id); }], ['Abrir en Rondas', () => C.go('rutas', m.id)], ['Ver trayectoria 3D', () => { C.World?.showPath?.(m.wps); C.go('gemelo'); }]],
  tramite: t => [['Abrir trámite', () => { C.go('tramites'); setTimeout(() => C.mods.tramites.open?.(t.id), 300); }]],
  tratamiento: t => [['Ir a sanidad', () => C.go('sanidad')]],
  neurona: n => [['Reiniciar remoto', () => { n.offline = false; n.latido = C.now(); C.toast('Reinicio enviado', 'ok'); }], ['Ver en 3D', () => C.go('gemelo', 'neurona/' + n.id)]],
  camara: c => [['Ver en Hoy en la finca', () => C.go('sala')]],
 };
 const TIPO = {animal: 'Animal', zona: 'Zona', paso: 'Paso', neurona: 'Nodo de campo', lector: 'Lector', dron: 'Dron', robot: 'Robot', dock: 'Base', camara: 'Cámara', mision: 'Ronda', alerta: 'Aviso', tramite: 'Trámite', tratamiento: 'Tratamiento', operario: 'Persona', maquina: 'Máquina', contacto: 'Contacto'};
 const vNom = id => (C.db.get('drones', id) || C.db.get('robots', id))?.nombre || id || '—';
 C.inspect = (type, id) => { const box = C.$('#insp'); const e = C.entity(type, id), E = C.ENT[type]; if (!e || !E) { box.classList.remove('on'); return; }
  const kv = (KV[type] || (() => []))(e); const links = C.links.of(type, id); const acts = (ACTIONS[type] || (() => []))(e);
  const hist = D().eventos.filter(ev => { const l = E.label(e) || ''; const nm = e.nombre || e.crotal; return nm && ev.txt.includes(nm); }).slice(0, 8);
  const sop = type === 'alerta' ? (C.SOP[e.key?.split('_')[0]] || C.SOP.def) : null;
  box.innerHTML = `<div class="ih"><div style="font-size:24px">${E.ic}</div><div class="ttl"><h3>${C.esc(E.label(e))}</h3><div class="sub">${C.esc(TIPO[type] || type)}</div></div><button class="btn s" data-x>✕</button></div>
   <div class="ib"><dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${C.esc(v ?? '—')}</dd>`).join('')}</dl>
   ${sop ? `<div class="isec">Procedimiento · ${C.esc(sop.titulo)}</div><ol class="small" style="margin:0;padding-left:18px">${sop.pasos.map(p => `<li>${C.esc(p)}</li>`).join('')}</ol>` : ''}
   <div class="isec">Relaciones (${links.length})</div>${links.map((l, i) => `<div class="rel" data-i="${i}"><span class="k">${C.esc(l.k)}</span><span>${C.ENT[l.tipo]?.ic || ''} ${C.esc(l.label || '—')}</span><span class="t">${C.esc(l.t || '')}</span></div>`).join('') || '<div class="small muted">Sin relaciones</div>'}
   ${hist.length ? `<div class="isec">Historia reciente</div>${hist.map(h => `<div class="small" style="padding:3px 0;border-bottom:1px solid var(--line)"><span class="muted">${C.ago(h.t)}</span> · ${C.esc(h.txt)}</div>`).join('')}` : ''}</div>
   <div class="ia">${acts.map((a, i) => `<button class="btn s ${i ? '' : 'p'}" data-a="${i}">${a[0]}</button>`).join('')}</div>`;
  box.classList.add('on'); C.$('[data-x]', box).onclick = () => box.classList.remove('on');
  C.$$('.rel', box).forEach(r => r.onclick = () => { const l = links[+r.dataset.i]; if (l.id) C.select(l.tipo, l.id); });
  C.$$('[data-a]', box).forEach(b => b.onclick = () => acts[+b.dataset.a][1]()); };
 addEventListener('keydown', e => { if (e.key === 'Escape') C.$('#insp')?.classList.remove('on'); });
})();
