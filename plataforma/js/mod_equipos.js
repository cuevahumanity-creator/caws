'use strict';
(() => {
const D = () => C.db.data, esc = C.esc, fmt = C.fmt;
const zc = z => C.cercas?.zc ? C.cercas.zc(z) : (C.db.get('zonas', z)?.nombre || z || '—');
const an = id => C.db.get('animales', id);
const nom = a => a ? (a.nombre || a.crotal || '—') : '—';
const DISP = () => window.CUEVA_DISP || {categorias: [], equipos: []};
const cat = id => (DISP().categorias || []).find(c => c.id === id) || {};
const vida = dias => dias == null ? '—' : dias >= 365 ? `${fmt(dias / 365, 1)} años` : dias >= 60 ? `${Math.round(dias / 30.4)} meses` : `${dias} días`;
const batBar = p => `<span style="display:inline-block;width:52px;height:8px;border-radius:4px;background:var(--line);overflow:hidden;vertical-align:middle;margin-right:5px"><i style="display:block;height:100%;width:${Math.max(3, p)}%;background:${p < (C.clips?.CFG.baja ?? 15) ? 'var(--bad)' : p < 40 ? 'var(--warn)' : 'var(--ok)'}"></i></span>${Math.round(p)} %`;
const EST = {en_animal: ['en un animal', 'ok'], retirado: ['retirado · por reacondicionar', 'w'], disponible: ['disponible', 'i'], perdido: ['perdido', 'b']};
const CSS = `<style>.eq-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.eq-card{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--panel);display:flex;flex-direction:column;gap:6px}
.eq-card.kit{border-color:var(--ok);box-shadow:inset 4px 0 0 var(--ok)}.eq-card.amp{box-shadow:inset 4px 0 0 var(--info)}.eq-card.sug{border-style:dashed;box-shadow:inset 4px 0 0 var(--acc)}
.eq-card h4{margin:0;font-size:14px;display:flex;gap:8px;align-items:center}.eq-card .n{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;margin-left:auto}
.eq-card .q{font-size:12px;color:var(--mute)}.eq-card .add{font-size:12.5px}.eq-card .add b{color:var(--ink)}
.eq-map{height:520px;border-radius:10px;border:1px solid var(--line);overflow:hidden;background:var(--bg2)}
.eq-pin{display:grid;place-items:center;border-radius:7px;border:2px solid var(--vio);background:var(--panel);color:var(--ink);font:700 11px system-ui;box-shadow:0 1px 3px #0004}
.eq-flow{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12.5px}.eq-flow .st{border:1px solid var(--line2);border-radius:8px;padding:4px 9px;background:var(--bg2)}.eq-flow .ar{color:var(--dim)}
</style>`;

const inventario = () => { const d = D(), P = d.puntos || [], R = C.clips?.resumen ? C.clips.resumen() : null;
 const orb = P.filter(p => p.tipo === 'orbita'), kit = orb.filter(p => p.modulo === 'kit'), orbS = orb.filter(p => p.modulo !== 'kit');
 return {kit, orbS, tit: P.filter(p => p.tipo === 'titan'), son: P.filter(p => p.tipo === 'bebedero'), por: P.filter(p => p.tipo === 'puerta'), met: P.filter(p => p.tipo === 'meteo'), R}; };
const sugerencias = () => { const d = D(), out = [], I = inventario(), E = C.salud?.calcular ? C.salud.calcular() : null;
 const prados = (d.zonas || []).filter(z => z.tipo === 'Prado / pasto'); const sinTit = prados.filter(z => !C.cercas?.titanDe?.(z.id));

 const otros = (E?.estados || []).filter(f => f.a.zona === 'zon_otros' && f.dir7 != null), cob = otros.length ? otros.reduce((s, f) => s + f.dir7, 0) / otros.length : null;
 out.push({cat: 'orbita', t: 'Neurona Órbita solar para el puerto', q: 'Para cuando el rebaño sube al puerto en verano o a los pastos comunales más alejados.', add: `Cubre a los animales que ahora solo se oyen a ratos${cob != null ? ` (cobertura directa media en los otros pastos: ${Math.round(cob * 100)} %)` : ''}: avisos más rápidos de caídas y de animales apartados, y localización por zona en el monte.`});
 if (sinTit.length) out.push({cat: 'titan', t: `Punto de lectura Titán en ${sinTit.length === 1 ? 'el paso de ' + zc(sinTit[0]) : sinTit.length + ' pasos más'}`, q: sinTit.map(z => zc(z)).join(' · '), add: 'Lectura exacta de cada entrada y salida del prado: certificados de pastoreo con la prueba más fuerte y recuento del lote al pasar.'});
 out.push({cat: 'titan', t: 'Punto Titán en el saladero o en el bebedero de los otros pastos', q: 'Donde el rebaño se reúne cada día fuera del plano.', add: 'Pasa lista al rebaño de los otros pastos todos los días: quién ha venido a beber o al saladero y quién falta.'});
 out.push({cat: 'sonda', t: 'Sonda en el bebedero de los otros pastos', q: 'El agua del rebaño que no está en los cinco prados.', add: 'Avisa de falta de agua, fugas y heladas también fuera del plano.'});
 const gest = (d.animales || []).filter(a => a.estado !== 'baja' && a.estado_rep === 'Gestante').length, disp = I.R?.porEstado?.disponible || 0, ret = I.R?.porEstado?.retirado || 0;
 if (gest > disp + ret) out.push({cat: 'clip', t: 'Clips para los terneros de la próxima paridera', q: `${gest} vacas y novillas gestantes · ${disp} clips disponibles y ${ret} por reacondicionar.`, add: 'Cada ternero lleva su clip desde que se crotala: se vigila su actividad (diarreas, neumonías) y se sabe dónde está con su madre.'});
 return out; };

C.register('equipos', {
 TABS: [['kit', 'Kit de arranque y ampliaciones'], ['clips', 'Clips'], ['cobertura', 'Cobertura']],
 render(el, arg) { this._off(); const [tab0] = (arg || 'kit').split('/'); const tab = this.TABS.some(t => t[0] === tab0) ? tab0 : 'kit';
  const R = C.clips?.resumen ? C.clips.resumen() : null, nCl = R ? R.aRetirar.length + R.porEstado.retirado : 0;
  el.innerHTML = `${CSS}<h1 class="pg">Equipos y cobertura</h1><div class="pgsub">Lo que tiene la explotación: el <b>kit de arranque</b> (neurona Órbita) y las ampliaciones por módulos, los <b>clips</b> de los animales con su ciclo de vida, y la <b>cobertura</b> de las neuronas. Equipos de diseño propio CUEVA, en desarrollo.</div>
   <div class="tabs">${this.TABS.map(([k, t]) => `<a href="#equipos/${k}" class="${k === tab ? 'on' : ''}">${t}${k === 'clips' && nCl ? `<span class="bd">${nCl}</span>` : ''}</a>`).join('')}</div><div id="eqB"></div>`;
  this[tab](C.$('#eqB', el)); },
 _off() { this.mp?.remove?.(); this.mp = null; },
 destroy() { this._off(); },

 kit(b) { const I = inventario(), R = I.R, X = DISP();
  const card = (cls, c, t, n, q, add, extra = '') => `<div class="eq-card ${cls}"><h4><span>${esc(c.icono || '')}</span>${esc(t)}<span class="n">${n}</span></h4><div class="q">${q}</div><div class="add">${add}</div>${extra}</div>`;
  const lista = L => L.length ? `<div class="small">${L.map(p => `<span class="tag ${p.estado === 'ok' ? 'ok' : 'w'}" style="margin:2px 3px 0 0">${esc(p.nombre.replace(/^Neurona (Órbita|Titán)( solar)? · /, ''))}</span>`).join('')}</div>` : '';
  b.innerHTML = `<div class="card"><h3>Cómo funciona</h3><div class="eq-flow"><span class="st">🏷️ Clip en cada animal</span><span class="ar">→ radio LoRaWAN →</span><span class="st">📡 Neurona Órbita (proceso en la finca)</span><span class="ar">→ red móvil →</span><span class="st">Plataforma y app</span><span class="ar">+</span><span class="st">🎯 Titán en pasos y bebederos</span><span class="st">💧 Sondas</span><span class="st">🚪 Porteras</span><span class="st">🌦️ Meteo</span></div>
    <div class="small muted" style="margin-top:8px">${esc(X.arquitectura?.kit || '')}</div></div>
   <h3 style="margin:16px 0 8px">Lo que tiene la explotación</h3>
   <div class="eq-grid">
    ${card('kit', cat('orbita'), 'Kit de arranque · Neurona Órbita', I.kit.length, 'En la nave, con red eléctrica: armario y mástil, la app y la plataforma, y la instalación.', 'Recibe a todos los clips y sensores, procesa en la finca y lo envía por red móvil. <b>Con el kit y los clips ya tienes</b>: animales localizados por prado, aviso si salen de su prado, caídas, actividad baja, celos y partos, y las estancias para certificar.', lista(I.kit))}
    ${card('kit', cat('clip'), 'Clips LoRa en los animales', R ? R.porEstado.en_animal : '—', `Sobre el crotal de cada animal, terneros incluidos. ${R ? `${R.porEstado.disponible} disponibles · ${R.porEstado.retirado} por reacondicionar` : ''}`, 'Actividad, postura, temperatura orientativa de la oreja y posición aproximada. Se retiran en cada salida y se reacondicionan. <a href="#equipos/clips">Inventario de clips</a>')}
    ${card('amp', cat('orbita'), 'Neuronas Órbita solares', I.orbS.length, 'Ampliación · en mástil con placa solar, para las fincas que no ve la Órbita de la nave.', 'Más cobertura: localización por prado en todas las fincas y avisos sin esperas.', lista(I.orbS))}
    ${card('amp', cat('titan'), 'Puntos de lectura Titán', I.tit.length, 'Ampliación · en pasos, bebederos y la entrada de la nave.', 'Lectura exacta del clip y del crotal al pasar: posición exacta, entradas y salidas de cada prado para los certificados y control del embarque.', lista(I.tit))}
    ${card('amp', cat('sonda'), 'Sondas de bebedero', I.son.length, 'Ampliación · una por bebedero.', 'Nivel, caudal y temperatura del agua: aviso de boya atascada, fuga o helada antes de que el ganado se quede sin agua.', lista(I.son))}
    ${card('amp', cat('portera'), 'Sensores de portera', I.por.length, 'Ampliación · en las porteras de los pasos.', 'Aviso de portera abierta con animales dentro.', lista(I.por))}
    ${card('amp', cat('meteo'), 'Estación meteorológica', I.met.length, 'Ampliación · una en la base.', 'Temperatura del aire para compensar la de la oreja, índice de calor del ganado y estado del pasto.', lista(I.met))}
   </div>
   <h3 style="margin:18px 0 8px">Ampliaciones sugeridas para esta explotación</h3>
   <div class="eq-grid">${sugerencias().map(s => card('sug', cat(s.cat), s.t, '＋', esc(s.q), esc(s.add))).join('')}</div>
   <div class="small muted" style="margin-top:10px">Se amplía por módulos cuando haga falta: cada uno se suma a la misma Órbita y a la misma app. ${esc(X.estado || '')}. Las características son objetivos de diseño que se validan con el rebaño.</div>
   <div class="card" style="margin-top:14px"><h3>Catálogo de la familia de equipos CUEVA</h3><div class="tw" style="max-height:none"><table class="t"><tr><th>Equipo</th><th>Qué es</th><th>Mide</th><th>Radio</th><th>Energía</th></tr>${(X.equipos || []).map(e => `<tr><td><b>${esc(e.nombre)}</b>${e.tamano ? `<br><span class="small muted">${esc(e.tamano)}</span>` : ''}<br><span class="tag ${cat(e.categoria).modulo === 'kit' ? 'ok' : cat(e.categoria).modulo === 'animal' ? 'i' : 'm'}">${cat(e.categoria).modulo === 'kit' ? 'kit de arranque' : cat(e.categoria).modulo === 'animal' ? 'en cada animal' : 'ampliación'}</span></td><td class="small">${esc(cat(e.categoria).que || '')}</td><td class="small">${esc((e.mide || []).join(', ') || '—')}</td><td class="small">${esc(e.radio || '')}</td><td class="small">${esc(e.bateria || '')}</td></tr>`).join('')}</table></div></div>`; },

 clips(b) { if (!C.clips) { b.innerHTML = '<div class="empty">Inventario de clips no disponible</div>'; return; }
  const draw = () => { const R = C.clips.resumen(), L = C.clips.lista(), Q = R.porEstado;
   const k = (v, l, s, c) => `<div class="card kpi"><div class="v" style="${c ? `color:var(--${c})` : ''}">${v}</div><div class="l">${l}</div><div class="d">${s}</div></div>`;
   b.innerHTML = `<div class="grid g4">${k(Q.en_animal, 'En animales', `${R.sinClip.length + R.pendientesCrotal.length} animal(es) sin clip`)}${k(R.aRetirar.length, 'A retirar', R.aRetirar[0] ? `próxima salida ${C.clips.cuando(R.aRetirar[0].fecha)}` : 'ninguna salida prevista', R.aRetirar.length ? 'warn' : '')}${k(Q.retirado, 'Por reacondicionar', 'retirados de animales que salieron', Q.retirado ? 'warn' : '')}${k(Q.disponible, 'Disponibles', 'listos para un animal nuevo', '')}</div>
    <div class="grid g4" style="margin-top:10px">${k(Q.perdido, 'Perdidos', 'se soltaron o se rompieron', Q.perdido ? 'bad' : '')}${k(R.bateriaBaja.length, 'Con poca batería', `menos del ${C.clips.CFG.baja} %`, R.bateriaBaja.length ? 'warn' : '')}${k(R.bateriaMedia != null ? Math.round(R.bateriaMedia) + ' %' : '—', 'Batería media', 'vida de seis años')}${k(L.length, 'Clips en total', 'de la explotación')}</div>
    <div class="card" style="margin-top:14px"><h3>Ciclo de vida del clip</h3><div class="eq-flow"><span class="st">Disponible</span><span class="ar">→</span><span class="st">Se pone al crotalar (o al llegar el animal)</span><span class="ar">→</span><span class="st">En el animal: vigila y localiza</span><span class="ar">→</span><span class="st">Se retira en la manga antes de la salida (destete, desvieje, matadero, venta) o tras una baja</span><span class="ar">→</span><span class="st">Reacondicionado: limpieza, revisión, cierre nuevo (y batería si hace falta)</span><span class="ar">→</span><span class="st">Disponible</span></div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card eq-ret"><h3>A retirar: próximas salidas y bajas</h3>${R.aRetirar.length ? `<table class="t"><tr><th>Cuándo</th><th>Animal</th><th>Motivo</th><th>Clip</th><th></th></tr>${R.aRetirar.map(x => `<tr><td><b>${esc(C.clips.cuando(x.fecha))}</b><br><span class="small muted">${C.d(x.fecha)}</span></td><td><a href="#salud/animal/${esc(x.animal)}">${esc(x.nombre)}</a><br><span class="small muted mono">${esc(x.crotal)}</span></td><td class="small">${esc(x.motivo)}${x.guia ? `<br><a href="#trazabilidad/${x.guia_estado === 'Borrador' ? 'nueva-guia' : 'guia'}/${esc(x.guia)}">guía ${esc(x.guia_estado === 'Borrador' ? '(borrador)' : '')}</a>` : ''}</td><td class="mono">${esc(x.num)}</td><td><button class="btn s p" data-ret="${esc(x.animal)}" data-mot="${esc(x.motivo)}">Retirado</button></td></tr>`).join('')}</table>` : '<div class="empty">Ninguna salida prevista con clips puestos.</div>'}
      <div class="small muted" style="margin-top:6px">Las salidas previstas salen de las guías en preparación y de las bajas registradas. En el embarque de la guía también se marca cada clip retirado.</div></div>
     <div class="card"><h3>Por reacondicionar</h3>${L.filter(c => c.estado === 'retirado').length ? `<table class="t"><tr><th>Clip</th><th>Retirado</th><th>Batería</th><th>Usos</th><th></th></tr>${L.filter(c => c.estado === 'retirado').map(c => `<tr><td class="mono"><b>${esc(c.num)}</b></td><td class="small">${C.d(c.retirado?.f)} · ${esc(nom(an(c.retirado?.animal)))}<br><span class="muted">${esc(c.retirado?.motivo || '')}</span></td><td>${batBar(C.clips.bateria(c))}</td><td class="n">${c.ciclos || 1}</td><td><button class="btn s" data-rea="${esc(c.id)}">Reacondicionado</button></td></tr>`).join('')}</table>` : '<div class="empty">Nada pendiente.</div>'}
      <div class="small muted" style="margin-top:6px">Si la batería está por debajo del ${C.clips.CFG.cambio_bat} %, el reacondicionado incluye el cambio de batería.</div></div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Animales sin clip</h3>${R.sinClip.length + R.pendientesCrotal.length ? `<table class="t">${[...R.sinClip.map(id => [id, true]), ...R.pendientesCrotal.map(id => [id, false])].map(([id, ok]) => `<tr><td>${esc(nom(an(id)))}<br><span class="small muted">${esc(an(id)?.categoria || '')}</span></td><td class="small">${ok ? 'tiene crotal' : 'pendiente de crotalar: el clip se pone a la vez'}</td><td>${ok ? `<button class="btn s p" data-pon="${esc(id)}">＋ Poner clip</button>` : '<a class="btn s" href="#tramites">Identificación</a>'}</td></tr>`).join('')}</table>` : '<div class="empty">Todo el rebaño lleva clip.</div>'}</div>
     <div class="card"><h3>Perdidos</h3>${L.filter(c => c.estado === 'perdido').length ? `<table class="t">${L.filter(c => c.estado === 'perdido').map(c => `<tr><td class="mono"><b>${esc(c.num)}</b></td><td class="small">${C.d(c.perdido?.f)} · ${esc(c.perdido?.nota || '')}</td><td><button class="btn s" data-enc="${esc(c.id)}">Encontrado</button></td></tr>`).join('')}</table>` : '<div class="empty">Ninguno.</div>'}
      <div class="cer-row" style="margin-top:10px;display:flex;gap:8px;align-items:center"><button class="btn" id="eqAlta">＋ Alta de clips nuevos</button><span class="small muted">para reponer los perdidos o crecer el rebaño</span></div></div></div>
    <div class="card" style="margin-top:14px"><h3>Todos los clips</h3><div id="eqT"></div></div>`;
   const rows = L.map(c => ({id: c.id, num: c.num, estado: c.estado, animal: c.animal ? nom(an(c.animal)) : '', aid: c.animal, bat: C.clips.bateria(c), vida: C.clips.vidaRestante(c), inst: c.instalado, ciclos: c.ciclos || 0}));
   C.$('#eqT', b).appendChild(C.table(rows, [{k: 'num', t: 'Clip', f: x => `<b class="mono">${esc(x.num)}</b>`}, {k: 'estado', t: 'Estado', f: x => `<span class="tag ${EST[x.estado]?.[1] || 'm'}">${esc(EST[x.estado]?.[0] || x.estado)}</span>`},
    {k: 'animal', t: 'Animal', f: x => x.aid ? `<a href="#salud/animal/${esc(x.aid)}">${esc(x.animal)}</a>` : '—'}, {k: 'bat', t: 'Batería', n: 1, f: x => x.estado === 'perdido' ? '—' : batBar(x.bat)}, {k: 'vida', t: 'Le queda', n: 1, f: x => x.estado === 'perdido' ? '—' : vida(x.vida)},
    {k: 'inst', t: 'Puesto', f: x => x.inst ? C.d(x.inst) : '—'}, {k: 'ciclos', t: 'Animales que ha llevado', n: 1}], {sort: 'bat', h: '420px'})); };
  b.onclick = e => { const t = e.target; let r = null;
   if (t.closest('[data-ret]')) { const x = t.closest('[data-ret]'); r = C.clips.retirar(x.dataset.ret, x.dataset.mot); }
   else if (t.closest('[data-rea]')) r = C.clips.reacondicionar(t.closest('[data-rea]').dataset.rea);
   else if (t.closest('[data-pon]')) r = C.clips.instalar(t.closest('[data-pon]').dataset.pon);
   else if (t.closest('[data-enc]')) r = C.clips.encontrado(t.closest('[data-enc]').dataset.enc);
   else if (t.id === 'eqAlta') { const n = parseInt(prompt('¿Cuántos clips nuevos entran en el almacén?', '5'), 10); if (n > 0 && n <= 500) r = C.clips.alta(n); }
   if (r) { C.toast(esc(r.texto), r.ok ? 'ok' : 'w'); draw(); } };
  draw(); },

 cobertura(b) { const d = D(), P = d.puntos || [], O = P.filter(p => p.tipo === 'orbita'), prados = (d.zonas || []).filter(z => z.tipo === 'Prado / pasto');
  b.innerHTML = `<div class="split"><div><div id="eqMap" class="eq-map"></div><div class="small muted" style="margin-top:6px">Círculos: alcance orientativo de cada neurona Órbita (${fmt(2500)} m en campo abierto; menos en vaguadas). ▲ Órbita · ◎ punto Titán. La cobertura real se comprueba al instalar, con un recorrido por las fincas.</div></div>
   <div class="grid" style="align-content:start"><div class="card"><h3>Cobertura estimada por prado</h3><table class="t"><tr><th>Prado</th><th>Órbita más cercana</th><th>Calidad</th><th>Titán</th></tr>${prados.map(z => { const c = C.geo.centroid(z.geom), cb = C.cercas?.cobertura ? C.cercas.cobertura({tipo: 'x', lat: c[1], lon: c[0], zona: z.id}) : {}, t = C.cercas?.titanDe?.(z.id);
     return `<tr><td>${esc(zc(z))}</td><td class="small">${esc(cb.gateway?.nombre?.replace(/^Neurona /, '') || '—')}<br><span class="muted">${fmt(cb.dist_m)} m</span></td><td>${cb.calidad === 'buena' ? '<span class="tag ok">buena</span>' : cb.calidad === 'justa' ? '<span class="tag w">justa</span>' : cb.calidad ? '<span class="tag b">' + esc(cb.calidad) + '</span>' : '—'}</td><td class="small">${t ? esc(t.sitio || 'sí') : '—'}</td></tr>`; }).join('')}
     <tr><td>Otros pastos</td><td class="small">${esc(O.find(o => o.zona === 'zon_otros')?.nombre?.replace(/^Neurona /, '') || 'sin Órbita')}</td><td><span class="tag w">a ratos</span></td><td>—</td></tr></table>
     <div class="small muted" style="margin-top:6px">Calidad estimada con la distancia y el relieve real de cada parcela (MDT del IGN). En «a ratos» el clip guarda sus lecturas y las envía al volver a la cobertura.</div></div>
    <div class="card"><h3>Neuronas</h3>${[...O, ...P.filter(p => p.tipo === 'titan')].map(p => `<div class="li" style="margin-bottom:5px"><div class="tx"><b>${esc(p.nombre)}</b><span>${esc(p.alimentacion || '')}${p.enlace ? ' · ' + esc(p.enlace) : ''} · ${p.modulo === 'kit' ? 'kit de arranque' : 'ampliación'} · ${p.estado === 'ok' ? 'con señal' : esc(p.estado)} ${C.ago(p.ultimo)}${p.nota ? ' · ' + esc(p.nota) : ''}</span></div></div>`).join('')}</div></div></div>`;
  if (!window.L) { C.$('#eqMap', b).innerHTML = '<div class="empty">Mapa no disponible</div>'; return; }
  const T2 = window.CUEVA_T2, cc = window.CUEVA_GIS?.resumen?.circulo_minimo?.centro_ll || [d.explotacion.lon, d.explotacion.lat];
  const map = this.mp = L.map(C.$('#eqMap', b), {zoomControl: true, attributionControl: false, maxZoom: 19, minZoom: 11, zoomSnap: .25}).setView([cc[1], cc[0]], 14);
  if (T2?.orto_ll && T2?.ll_bounds) L.imageOverlay(T2.orto_ll, T2.ll_bounds, {opacity: .85}).addTo(map);
  const vio = getComputedStyle(document.documentElement).getPropertyValue('--vio').trim() || '#8b5cf6';
  const g = L.featureGroup().addTo(map); [...prados, C.db.get('zonas', 'zon_nave')].filter(Boolean).forEach(z => L.geoJSON(z.geom, {style: {color: z.color || '#4aa3ff', weight: 2, dashArray: '6 5', fillOpacity: .1}}).bindTooltip(esc(zc(z))).addTo(g));
  O.filter(o => Number.isFinite(o.lat)).forEach(o => { L.circle([o.lat, o.lon], {radius: o.alcance_m || 2500, color: vio, weight: 1.5, dashArray: '4 6', fillColor: vio, fillOpacity: .06}).addTo(map);
   L.marker([o.lat, o.lon], {icon: L.divIcon({className: '', html: '<div class="eq-pin" style="width:24px;height:24px">▲</div>', iconSize: [24, 24], iconAnchor: [12, 12]}), zIndexOffset: 500}).bindTooltip(esc(o.nombre)).addTo(map); });
  P.filter(p => p.tipo === 'titan' && Number.isFinite(p.lat)).forEach(p => L.marker([p.lat, p.lon], {icon: L.divIcon({className: '', html: '<div class="eq-pin" style="width:20px;height:20px;border-color:var(--acc)">◎</div>', iconSize: [20, 20], iconAnchor: [10, 10]})}).bindTooltip(esc(p.nombre)).addTo(map));
  setTimeout(() => { map.invalidateSize(); try { map.fitBounds(g.getBounds(), {padding: [30, 30]}); } catch (e) {} }, 120); },
});

const insignia = () => { const e = typeof document !== 'undefined' && C.$('#nEq'); if (!e) return; let n = 0; try { n = (C.clips?.avisos?.() || []).filter(a => a.nivel === 'w').length + (D().puntos || []).filter(p => p.tipo === 'orbita' && p.estado !== 'ok').length; } catch (x) {} e.hidden = !n; e.textContent = n; };
let ti = 0; C.bus.on('tick', () => { if (++ti % 5 === 0) insignia(); }); C.bus.on('clips', insignia); C.bus.on('data', () => setTimeout(insignia, 50));

C.guia?.add?.([
 {t: 'Kit de arranque y ampliaciones', d: 'Lo que tiene la explotación (neurona Órbita del kit de arranque, clips, Órbitas solares, puntos Titán, sondas, porteras, meteo) y qué añadiría cada ampliación. Sin precios.', ruta: '#equipos/kit', sel: '.eq-grid', k: ['kit de arranque', 'kit', 'arranque', 'ampliaciones', 'modulos', 'orbita', 'equipos', 'neurona']},
 {t: 'Retirar el clip antes de la salida', d: 'Lista de los animales que salen (destete, desvieje, matadero, venta) o se han dado de baja y aún llevan el clip; «Retirado» lo deja pendiente de reacondicionar.', ruta: '#equipos/clips', sel: '.eq-ret', k: ['retirar clip', 'retirar', 'quitar clip', 'salida', 'matadero', 'destete', 'cebadero']},
 {t: 'Inventario de clips', d: 'Clips en animales, por reacondicionar, disponibles y perdidos, con la batería (vida de seis años) y cuántos animales ha llevado cada uno.', ruta: '#equipos/clips', sel: '#eqT', k: ['clips', 'inventario', 'batería', 'reacondicionar', 'perdidos', 'disponibles']},
 {t: 'Poner un clip a un ternero', d: 'Al crotalar un ternero (o al llegar un animal nuevo) se le coloca un clip disponible: desde ese momento se vigila y se localiza.', ruta: '#equipos/clips', sel: '[data-pon], .eq-ret', k: ['poner clip', 'ternero', 'crotalar', 'nuevo', 'instalar']},
 {t: 'Mapa de cobertura de las neuronas', d: 'Alcance orientativo de cada Órbita y los puntos Titán sobre las fincas, con la calidad estimada por prado.', ruta: '#equipos/cobertura', sel: '#eqMap', k: ['cobertura', 'alcance', 'señal', 'mapa', 'orbita', 'titan', 'radio']},
]);
})();
