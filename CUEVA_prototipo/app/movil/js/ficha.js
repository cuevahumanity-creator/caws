'use strict';
(() => {
 const COLORES = ['#2f6a3c', '#2f7fc1', '#d9b25c', '#c4683a', '#4f8f4a', '#6b4ea6', '#8a7258'];
 const colorZona = (() => { const m = {}; let i = 0; return z => m[z] ||= COLORES[i++ % COLORES.length]; })();
 const actTxt = v => v == null ? {t: 'Sin dato', c: 'gris'} : v < .6 ? {t: 'Baja', c: 'aviso'} : v > 1.45 ? {t: 'Alta', c: 'info'} : {t: 'Normal', c: 'bien'};
 const actFrase = v => v == null ? '' : v < .95 ? `${Math.round((1 - v) * 100)} % menos de lo normal` : v > 1.05 ? `${Math.round((v - 1) * 100)} % más de lo normal` : 'como siempre a esta hora';
 const alertasDe = (id, a) => { const R = M.datos.resumen(); const L = (a?.alertas?.length ? a.alertas : (R?.salud?.alertas || []).filter(x => x.animal === id)); const o = {b: 0, w: 1, i: 2}; return [...L].sort((x, y) => o[x.nivel] - o[y.nivel]); };
 const aRetirar = id => (M.datos.resumen()?.equipos?.clipsARetirar || []).find(x => x.animal === id);

 M.ficha = (id) => { const lig = M.datos.animales().find(a => a.id === id) || {id, nombre: 'Animal'};
  const h = M.hoja({titulo: null, alto: true, clase: 'ficha', contenido: esqueleto(lig), pie: '<div class="acciones"></div>'});
  h.el.setAttribute('aria-label', 'Ficha de ' + (lig.nombre || 'animal'));
  const pintar = () => { const a = M.datos.animal(id); if (!a) { h.cuerpo.innerHTML = `<div class="vacio">${M.icon('info')}<div>No encuentro este animal.</div></div>`; return; }
   const top = h.cuerpo.scrollTop; h.cuerpo.innerHTML = cuerpo(a); h.cuerpo.scrollTop = top; h.pie.innerHTML = acciones(a); enlazar(h, a); };
  M.datos.esperar.then(pintar);
  const off = M.datos.on(m => { if (m !== 'instantanea' && M.hojas.includes(h)) pintar(); });
  const cerrarOrig = h.cerrar; h.cerrar = d => { off(); cerrarOrig(d); };
  return h; };

 function esqueleto(a) { return `<div class="ficha-cab">${M.avatar(a, 'l')}<div><h2>${M.esc(a.nombre)}</h2><div class="cr">${M.crotal(a.crotal)}</div></div></div>
  <div class="esq" style="height:84px;margin-bottom:12px"></div><div class="rejilla"><div class="esq" style="height:150px;grid-column:1/-1"></div><div class="esq" style="height:110px"></div><div class="esq" style="height:110px"></div></div>`; }

 function cuerpo(a) { const al = alertasDe(a.id, a), est = M.est(a.estado), ret = aRetirar(a.id);
  const acto = actTxt(a.actividad), serA = a.serie?.actividad || [], serT = a.serie?.temp || [], banda = M.banda(serA);
  const bat = a.clip?.bateria_pct; const est0 = a.estancias || [];
  let h = `<div class="ficha-cab">${M.avatar(a, 'l')}<div style="min-width:0"><h2>${M.esc(a.nombre)}</h2><div class="cr">${M.crotal(a.crotal)}</div>
   <div class="chips">${M.chip(a.estado)}<span class="chip">${M.esc(M.cat(a))}</span>${a.raza ? `<span class="chip">${M.esc(a.raza)}</span>` : ''}<span class="chip">${M.esc(M.loteNombre(a.lote))}</span></div></div></div>`;

  if (al.length) h += al.slice(0, 3).map(x => { const g = M.guia(x.tipo, x.texto); return `<div class="motivo ${x.nivel === 'b' ? 'mal' : x.nivel === 'i' ? 'gris' : ''}">${M.icon(g.ic)}<div><b>${M.esc(g.titulo)}</b><p>${M.esc(M.textoAviso({...x, nombre: a.nombre}))}${x.ts ? ` · ${M.hace(x.ts)}` : ''}</p><p><strong>Qué hacer:</strong> ${M.esc(g.hacer)}</p></div></div>`; }).join('');
  else if (a.estado === 'sin_senal') { const g = M.guia('sinSenal'); h += `<div class="motivo gris">${M.icon(g.ic)}<div><b>${g.titulo}</b><p>Última señal ${M.hace(a.ts)}.</p><p><strong>Qué hacer:</strong> ${g.hacer}</p></div></div>`; }
  else h += `<div class="motivo" style="background:var(--ok-soft)">${M.icon('check')}<div><b>Está bien</b><p>Actividad ${acto.t.toLowerCase()} y sin avisos abiertos.</p></div></div>`;
  if (ret) h += `<div class="motivo gris">${M.icon('clip')}<div><b>Retirar el clip antes de su salida</b><p>${M.esc(ret.motivo || 'Salida prevista')}${ret.fecha ? ' · ' + M.fecha(ret.fecha, {weekday: 'long', day: 'numeric', month: 'long'}) : ''}</p></div></div>`;

  h += `<div class="rejilla"><div class="dato ancho"><div class="et">${M.icon('pin')}Dónde está ahora</div><div class="v" style="font-size:1.3rem">${M.esc(a.zonaNombre || 'Sin localizar')}</div>
   <div class="s">${a.lat != null ? `Posición aproximada${a.precision_m ? ` (±${M.num(a.precision_m)} m)` : ''} · ` : 'Fuera del plano · '}${M.hace(a.ts)}</div>
   ${a.lat != null ? `<button class="boton suave" data-acc="mapa">${M.icon('mapa')}Ver en el mapa</button>` : ''}</div>`;

  h += `<div class="dato ancho"><div class="et">${M.icon('actividad')}Actividad · 7 días</div><div class="v">${acto.t} <span class="chip ${acto.c}" style="vertical-align:middle">${a.actividad != null ? M.num(a.actividad * 100) + ' %' : '—'}</span></div>
   <div class="s">${M.esc(actFrase(a.actividad))}</div>${M.spark(serA, {banda, dias: true, label: 'Actividad de los últimos 7 días', color: a.estado === 'urgente' ? 'var(--bad)' : a.estado === 'aviso' ? 'var(--acc)' : 'var(--brand)'})}
   <div class="ley-spark"><span><i></i>Lo normal para ${a.sexo === 'M' ? 'él' : 'ella'}</span><span>— últimos 7 días, hora a hora</span></div></div>`;

  const tAlta = al.some(x => /temperat|fiebre/i.test(x.tipo));
  h += `<div class="dato"><div class="et">${M.icon('termo')}Temperatura</div><div class="v" style="${tAlta ? 'color:var(--bad)' : ''}">${a.temp != null ? M.num(a.temp, 1) : '—'}<small> °C</small></div><div class="s">${tAlta ? 'Más alta de lo esperado' : 'Orientativa, en la oreja'}</div>
   ${serT.length > 1 ? M.spark(serT.slice(-48), {h: 40, label: 'Temperatura de las últimas 48 h', color: tAlta ? 'var(--bad)' : 'var(--clay)'}) : ''}</div>
   <div class="dato"><div class="et">${M.icon('clip')}Clip</div>${a.clip ? `<div class="v">${bat != null ? M.num(bat) : '—'}<small> %</small></div>
   <div class="bat"><span class="pila ${bat != null && bat < 20 ? 'baja' : ''}"><i style="width:${Math.max(4, bat || 0)}%"></i></span><span class="s">${/retir/i.test(a.clip.estado || '') ? 'Retirado' : bat != null && bat < 20 ? 'Batería baja' : 'Funciona'}</span></div>
   <div class="s">Puesto ${a.clip.instalado ? M.fecha(a.clip.instalado, {day: 'numeric', month: 'short', year: 'numeric'}) : '—'}</div>` : '<div class="v" style="font-size:1.1rem">Sin clip</div><div class="s">No lleva clip ahora</div>'}</div></div>`;

  if (est0.length) { const t0 = Math.min(...est0.map(s => M.ts(s.desde))), t1 = Date.now(), tot = Math.max(1, t1 - t0);
   h += `<div class="bloque"><h3>${M.icon('prado')}Prados en los que ha estado <small>· ${M.dias(t0)} días</small></h3>
    <div class="estancias" role="img" aria-label="Reparto del tiempo por prado">${[...est0].sort((x, y) => M.ts(x.desde) - M.ts(y.desde)).map(s => `<i style="flex-grow:${((M.ts(s.hasta) || t1) - M.ts(s.desde)) / tot};background:${colorZona(s.zona)}" title="${M.esc(s.zonaNombre)}"></i>`).join('')}</div>
    <div class="lista">${est0.slice(0, 6).map(s => `<div class="fila" style="min-height:54px"><span class="ic-caja" style="background:${colorZona(s.zona)};color:#fff;width:14px;height:14px;border-radius:4px"></span><span class="tx"><b>${M.esc(s.zonaNombre)}</b><small>${M.fecha(s.desde)} → ${s.hasta ? M.fecha(s.hasta) : 'ahora'}</small></span><span class="der num">${M.dias(s.desde, s.hasta || Date.now())} d</span></div>`).join('')}</div></div>`; }

  const fam = [...(a.madre ? [{...a.madre, rel: 'Madre'}] : []), ...(a.crias || []).map(c => ({...c, rel: 'Cría'}))];
  if (fam.length) h += `<div class="bloque"><h3>${M.icon('lote')}Familia</h3><div class="familia">${fam.map(f => { const l = M.datos.animales().find(x => x.id === f.id) || f;
   return `<button class="toca" data-ver="${M.esc(f.id)}">${M.avatar(l, 's')}<span>${M.esc(f.nombre || M.corto(f.crotal))}<small class="tenue" style="display:block;font-weight:500;font-size:.75rem">${f.rel}</small></span></button>`; }).join('')}</div></div>`;

  const ev = a.eventos || [];
  if (ev.length) h += `<div class="bloque"><h3>${M.icon('reloj')}Historial</h3><ul class="linea-t">${ev.slice(0, 10).map(e => `<li><span class="pt ${M.esc(e.tipo)}"></span><div><b>${M.esc(e.texto)}</b><small>${M.fecha(e.ts, {day: 'numeric', month: 'short'})} · ${M.hora(e.ts)}</small></div></li>`).join('')}</ul>
   ${ev.length > 10 ? `<button class="boton ancho" data-acc="mas-ev" style="min-height:44px;margin-top:6px">Ver todo (${ev.length})</button>` : ''}</div>`;
  return h + '<div style="height:8px"></div>'; }

 function acciones(a) { const al = alertasDe(a.id, a), ret = aRetirar(a.id); const clipPuesto = a.clip && !/retir/i.test(a.clip.estado || '');
  return `<div class="acciones"><button class="boton prim" data-acc="visto">${M.icon('visto')}${M.cap(M.la(a))} he visto</button><button class="boton" data-acc="vet">${M.icon('vet')}Avisar al veterinario</button>
   <button class="boton" data-acc="nota">${M.icon('nota')}Añadir nota</button>
   ${al.length ? `<button class="boton" data-acc="resolver">${M.icon('check')}Resolver aviso</button>` : ret && clipPuesto ? `<button class="boton acc" data-acc="retirar">${M.icon('clip')}Retirar clip</button>` : `<button class="boton" data-acc="mapa">${M.icon('mapa')}En el mapa</button>`}
   ${al.length && ret && clipPuesto ? `<button class="boton acc ancho" data-acc="retirar">${M.icon('clip')}Retirar clip antes de la salida</button>` : ''}</div>`; }

 function enlazar(h, a) { const q = s => [...h.cuerpo.querySelectorAll(s), ...(h.pie ? h.pie.querySelectorAll(s) : [])];
  q('[data-ver]').forEach(b => b.onclick = () => { h.cerrar(); setTimeout(() => M.ficha(b.dataset.ver), 260); });
  q('[data-acc]').forEach(b => b.onclick = async () => { const t = b.dataset.acc; M.vibrar();
   if (t === 'mapa') { M.mapaFoco = {animal: a.id}; M.cerrarHojas(); history.replaceState(null, '', location.pathname + location.search + '#mapa'); M.ir('mapa'); return; }
   if (t === 'mas-ev') { M.hoja({titulo: `Historial de ${a.nombre}`, contenido: `<ul class="linea-t">${a.eventos.map(e => `<li><span class="pt ${M.esc(e.tipo)}"></span><div><b>${M.esc(e.texto)}</b><small>${M.fecha(e.ts, {day: 'numeric', month: 'short', year: 'numeric'})} · ${M.hora(e.ts)}</small></div></li>`).join('')}</ul>`}); return; }
   if (t === 'vet') return veterinario(a);
   if (t === 'nota') { const tx = await M.pedirTexto({titulo: `Nota para ${a.nombre}`, etiqueta: 'Qué has visto o hecho', ph: 'Ej.: cojea de la pata trasera izquierda', sugerencias: ['Come bien', 'Cojea', 'Tos', 'Tumbada', 'Parida', 'Tratada']});
    if (tx) hacer('nota', {animal: a.id, texto: tx}, 'Nota guardada'); return; }
   if (t === 'visto') return hacer('visto', {animal: a.id}, `Anotado: has visto a ${a.nombre}`, b);
   if (t === 'resolver') return hacer('resolver', {animal: a.id, nota: 'Resuelto desde la app'}, 'Aviso resuelto', b);
   if (t === 'retirar') return retirar(a); }); }

 async function hacer(tipo, datos, ok, boton) { if (boton) { boton.disabled = true; boton.classList.add('cargando'); }
  const r = await M.datos.accion(tipo, datos); if (boton) boton.disabled = false;
  if (r.ok) { M.vibrar(14); M.toast(M.esc(r.texto || ok)); } else M.toast(M.esc(r.texto || 'No se pudo hacer'), {tipo: 'mal'});
  return r; }
 M.hacer = hacer;

 function retirar(a) { const f = document.createElement('div');
  f.innerHTML = `<div class="motivo gris">${M.icon('clip')}<div><b>Quita el clip del crotal</b><p>Quedará como «retirado, pendiente de reacondicionar» y deja de localizar a ${M.esc(a.nombre)}. Después se reacondiciona para otro animal.</p></div></div>
   <div class="dos"><button class="boton" data-x>Cancelar</button><button class="boton acc" data-si>${M.icon('check')}Retirado</button></div>`;
  const h = M.hoja({titulo: `Retirar el clip de ${a.nombre}`, contenido: f}); M.$('[data-x]', f).onclick = () => h.cerrar();
  M.$('[data-si]', f).onclick = async e => { const r = await hacer('retirar_clip', {animal: a.id, motivo: 'Salida de la explotación'}, 'Clip retirado', e.currentTarget); if (r.ok) h.cerrar(); }; }


 function veterinario(a) { const al = alertasDe(a.id, a); const R = M.datos.resumen();
  const que = al.length ? al.map(x => '· ' + (M.textoAviso({...x, nombre: a.nombre}) || M.guia(x.tipo).titulo)).join('\n') : '· (escribe aquí lo que has visto)';
  const txt = `Hola. Te escribo por un animal de la explotación de vacuno de Villafufre.

${a.nombre} (${M.cat(a)}${a.raza ? ', ' + a.raza : ''}) · crotal ${M.crotal(a.crotal, false)}
Qué pasa:
${que}
Datos del clip (orientativos): ${a.temp != null ? 'temperatura de la oreja ' + M.num(a.temp, 1) + ' °C, ' : ''}actividad ${a.actividad != null ? M.num(a.actividad * 100) + ' % de lo normal' : 'sin dato'}.
Dónde está: ${a.zonaNombre || 'sin localizar'} (${M.hace(a.ts)}).

¿Puedes pasar a ver${M.la(a)} o llamarme? Gracias.`;
  const f = document.createElement('div');
  f.innerHTML = `<p class="tenue" style="margin:0 0 10px;font-size:.9rem">Revisa el mensaje y compártelo por WhatsApp, SMS o correo. <b>La app no envía nada por su cuenta.</b></p>
   <textarea class="entrada texto-vet" rows="11" aria-label="Mensaje para el veterinario">${M.esc(txt)}</textarea>
   <div class="dos"><button class="boton" data-c>${M.icon('copiar')}Copiar</button><button class="boton prim" data-s>${M.icon('compartir')}Compartir…</button></div>`;
  M.hoja({titulo: 'Avisar al veterinario', contenido: f});
  const ta = M.$('textarea', f);
  M.$('[data-c]', f).onclick = async () => { M.toast((await M.copiar(ta.value)) ? 'Mensaje copiado: pégalo donde quieras' : 'No se pudo copiar', {tipo: ''}); };
  M.$('[data-s]', f).onclick = async () => { const r = await M.compartir({titulo: `${a.nombre} · ${M.corto(a.crotal)}`, texto: ta.value});
   if (r === 'copiado') M.toast('Este navegador no comparte: mensaje copiado'); else if (r === 'error') M.toast('No se pudo compartir', {tipo: 'mal'}); }; }
 M.veterinario = veterinario;
})();
