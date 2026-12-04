'use strict';
(() => {
 const V = M.vistas.mas = {titulo: 'Más',
  render(el) { const tema = M.pref('tema', 'auto'), grande = M.pref('letra', false), vib = M.pref('vibrar', true), nombre = M.pref('nombre', '');
   const R = M.datos.resumen(), neu = R?.equipos?.neuronas || [], on = neu.filter(n => !n.estado || n.estado === 'ok').length;
   el.innerHTML = `<div class="cuerpo"><div class="cab-vista"><h1>Más</h1><p>Certificados, equipos y ajustes</p></div>
    <div class="mas-grupo"><h2>Tu explotación</h2><div class="lista">
     <button class="fila toca" data-a="cert"><span class="ic-caja marca">${M.icon('certificado')}</span><span class="tx"><b>Certificados de pastoreo</b><small>Estancia por animal o lote, con QR</small></span><span class="der">${M.icon('chev')}</span></button>
     <button class="fila toca" data-a="equipos"><span class="ic-caja info">${M.icon('equipos')}</span><span class="tx"><b>Equipos</b><small>${neu.length ? `Neuronas ${on}/${neu.length} en línea` : 'Neuronas, cobertura y clips'}${R?.equipos?.clipsBateriaBaja ? ` · ${R.equipos.clipsBateriaBaja} clips con batería baja` : ''}</small></span><span class="der">${M.icon('chev')}</span></button>
    </div></div>
    <div class="mas-grupo"><h2>Ajustes</h2><div class="lista">
     <div class="fila"><span class="ic-caja">${M.icon(tema === 'dark' ? 'luna' : tema === 'light' ? 'sol' : 'auto')}</span><span class="tx"><b>Tema</b><small>Auto sigue al del teléfono</small></span></div>
     <div class="seg" role="group" aria-label="Tema" style="margin:0 16px 12px">${[['light', 'Claro'], ['dark', 'Oscuro'], ['auto', 'Auto']].map(([k, t]) => `<button data-tema="${k}" aria-pressed="${tema === k}">${t}</button>`).join('')}</div>
     <label class="fila"><span class="ic-caja">${M.icon('letra')}</span><span class="tx"><b>Letra grande</b><small>Más fácil de leer al sol</small></span><span class="interruptor"><input type="checkbox" data-p="letra" ${grande ? 'checked' : ''}><i></i></span></label>
     <label class="fila"><span class="ic-caja">${M.icon('movil')}</span><span class="tx"><b>Vibración al tocar</b><small>Un toque suave al confirmar</small></span><span class="interruptor"><input type="checkbox" data-p="vibrar" ${vib ? 'checked' : ''}><i></i></span></label>
     <label class="fila"><span class="ic-caja">${M.icon('casa')}</span><span class="tx"><b>Tu nombre</b><small>Para el saludo de «Hoy» (opcional)</small></span></label>
     <div style="padding:0 16px 14px"><input class="entrada" data-nombre maxlength="30" autocomplete="given-name" placeholder="Escribe tu nombre" value="${M.esc(nombre)}" aria-label="Tu nombre para el saludo"></div>
    </div></div>
    <div class="mas-grupo"><h2>CUEVA</h2><div class="lista">
     <a class="fila toca" target="_top" href="${M.datos.base}index.html#sala"><span class="ic-caja marca">${M.icon('externo')}</span><span class="tx"><b>Abrir la plataforma completa</b><small>La sala de control en el ordenador</small></span><span class="der">${M.icon('chev')}</span></a>
     <a class="fila toca" target="_top" href="${M.datos.base}trailer.html"><span class="ic-caja">${M.icon('play')}</span><span class="tx"><b>Ver el tráiler</b><small>Cómo funciona, en dos minutos</small></span><span class="der">${M.icon('chev')}</span></a>
     <button class="fila toca" data-a="pasos"><span class="ic-caja">${M.icon('info')}</span><span class="tx"><b>Primeros pasos</b><small>La guía de bienvenida</small></span><span class="der">${M.icon('chev')}</span></button>
     ${M.app.instalable ? `<button class="fila toca" data-a="instalar"><span class="ic-caja marca">${M.icon('movil')}</span><span class="tx"><b>Instalar en el móvil</b><small>Como una app, también sin conexión</small></span><span class="der">${M.icon('chev')}</span></button>` : ''}
    </div></div>
    <div class="vacio" style="padding:6px 20px 30px"><div style="width:44px;height:44px;margin:0 auto 8px">${M.marca()}</div><b style="color:var(--ink)">Tecnología CUEVA para la ganadería</b>
     <div style="font-size:.8125rem;margin-top:4px">${M.datos.modo === 'real' ? 'Datos de la plataforma, guardados en este dispositivo.' : M.datos.modo === 'ejemplo' ? 'Datos de ejemplo.' : 'Cargando datos…'}${R?.fecha ? ` Actualizado a las ${M.hora(R.fecha)}.` : ''}</div></div></div>`;
   M.$$('[data-a]', el).forEach(b => b.onclick = () => { M.vibrar(); const a = b.dataset.a; if (a === 'cert') M.certificados(); if (a === 'equipos') M.equipos(); if (a === 'pasos') M.bienvenida(true); if (a === 'instalar') M.app.instalar(); });
   M.$$('[data-tema]', el).forEach(b => b.onclick = () => { M.setPref('tema', b.dataset.tema); M.app.aplicarAjustes(); M.vibrar(); V.render(el); });
   M.$$('[data-p]', el).forEach(i => i.onchange = () => { M.setPref(i.dataset.p, i.checked); M.app.aplicarAjustes(); M.vibrar(); });
   const n = M.$('[data-nombre]', el); n.onchange = () => { M.setPref('nombre', n.value.trim()); M.app.marcarSucia('hoy'); M.toast(n.value.trim() ? `Hola, ${M.esc(n.value.trim())}` : 'Saludo sin nombre'); }; }};

 M.certificados = (pre = {}) => { const st = {modo: pre.animal ? 'animal' : 'lote', animal: pre.animal || null, lote: 'rebano', periodo: 90, desde: '', hasta: ''};
  const f = document.createElement('div'); const h = M.hoja({titulo: 'Certificado de pastoreo', contenido: f, alto: true});
  const LOTES = [['rebano', 'Todo el rebaño'], ['lote_casa', 'Lote de casa'], ['lote_otros', 'Resto del rebaño']];
  const pintar = () => { const an = st.animal ? M.datos.animales().find(a => a.id === st.animal) : null;
   f.innerHTML = `<p class="tenue" style="margin:0 0 12px;font-size:.9rem">En qué prados ha estado y cuántos días, con las lecturas del clip y de los puntos de lectura. Sirve para Sanidad, una inspección o los días de pastoreo.</p>
    <div class="seg" role="group" aria-label="Para quién" style="margin:0 0 14px">${[['animal', 'Un animal'], ['lote', 'Un lote']].map(([k, t]) => `<button data-modo="${k}" aria-pressed="${st.modo === k}">${t}</button>`).join('')}</div>
    ${st.modo === 'animal' ? (an ? `<div class="fila tarjeta" style="padding:10px 12px;margin-bottom:14px">${M.avatar(an)}<span class="tx"><b>${M.esc(an.nombre)}</b><small>${M.crotal(an.crotal)}</small></span><button class="boton" data-cambiar style="min-height:40px">Cambiar</button></div>`
     : `<label class="caja-buscar" style="margin:0 0 8px">${M.icon('buscar')}<input data-q placeholder="Nombre o dígitos del crotal" aria-label="Buscar animal"></label><div class="lista" data-res style="margin-bottom:14px;max-height:240px;overflow:auto"></div>`)
     : `<div class="filtros" style="padding:0 0 14px;flex-wrap:wrap">${LOTES.map(([k, t]) => `<button class="chip sel" data-lote="${k}" aria-pressed="${st.lote === k}">${t}</button>`).join('')}</div>`}
    <div class="lbl" style="margin-bottom:8px">Periodo</div>
    <div class="filtros" style="padding:0 0 12px;flex-wrap:wrap">${[[30, '30 días'], [90, '90 días'], [365, 'Un año'], [0, 'Elegir fechas']].map(([k, t]) => `<button class="chip sel" data-per="${k}" aria-pressed="${st.periodo === k}">${t}</button>`).join('')}</div>
    ${st.periodo === 0 ? `<div class="dos" style="margin-bottom:12px"><div class="campo"><label for="c_d">Desde</label><input id="c_d" class="entrada" type="date" value="${st.desde}"></div><div class="campo"><label for="c_h">Hasta</label><input id="c_h" class="entrada" type="date" value="${st.hasta || M.iso(Date.now())}"></div></div>` : ''}
    <button class="boton prim ancho" data-gen ${st.modo === 'animal' && !an ? 'disabled' : ''}>${M.icon('certificado')}Generar certificado</button><div data-out></div>`;
   M.$$('[data-modo]', f).forEach(b => b.onclick = () => { st.modo = b.dataset.modo; pintar(); });
   M.$$('[data-lote]', f).forEach(b => b.onclick = () => { st.lote = b.dataset.lote; pintar(); });
   M.$$('[data-per]', f).forEach(b => b.onclick = () => { st.periodo = +b.dataset.per; if (!st.periodo && !st.desde) st.desde = M.iso(Date.now() - 90 * 864e5); pintar(); });
   const cb = M.$('[data-cambiar]', f); if (cb) cb.onclick = () => { st.animal = null; pintar(); setTimeout(() => M.$('[data-q]', f)?.focus(), 50); };
   const q = M.$('[data-q]', f); if (q) { const res = M.$('[data-res]', f); const busca = () => { const L = q.value.trim() ? M.datos.buscar(q.value).slice(0, 12) : [];
     res.innerHTML = L.map(a => `<button class="fila toca" data-el="${M.esc(a.id)}">${M.avatar(a, 's')}<span class="tx"><b>${M.esc(a.nombre)}</b><small>…${M.esc(M.corto(a.crotal))} · ${M.esc(a.zonaNombre || '')}</small></span></button>`).join('') || (q.value ? '<div class="vacio">Sin resultados</div>' : '');
     M.$$('[data-el]', res).forEach(b => b.onclick = () => { st.animal = b.dataset.el; pintar(); }); }; q.oninput = M.debounce(busca, 60); }
   M.$('[data-gen]', f).onclick = generar; };
  async function generar(e) { const b = e.currentTarget; b.disabled = true; b.innerHTML = `${M.icon('reloj')}Preparando…`;
   const desde = st.periodo ? M.iso(Date.now() - st.periodo * 864e5) : (M.$('#c_d', f)?.value || ''), hasta = st.periodo ? M.iso(Date.now()) : (M.$('#c_h', f)?.value || M.iso(Date.now()));
   st.desde = desde; st.hasta = hasta;
   const o = st.modo === 'animal' ? {animales: [st.animal], desde, hasta} : {lote: st.lote, desde, hasta};
   let c = null; try { await M.script(M.datos.base + 'vendor/qrcode/qrcode.js').catch(() => null); c = await M.datos.certificado(o); } catch (x) { console.error(x); }
   b.disabled = false; b.innerHTML = `${M.icon('certificado')}Generar de nuevo`;
   const out = M.$('[data-out]', f);
   if (!c) { out.innerHTML = `<div class="vacio">${M.icon('info')}<div>No hay estancias registradas en ese periodo.</div></div>`; return; }
   const filas = Array.isArray(c.filas) ? c.filas : []; const n = new Set(filas.map(r => r.crotal || r.nombre || r.animal)).size;
   const dias = filas.reduce((s, r) => s + (+r.dias || 0), 0), prados = new Set(filas.map(r => r.zonaNombre || r.prado || r.zona)).size;
   let qr = ''; try { qr = window.CUEVA_QR && c.qr_texto ? CUEVA_QR.svg(c.qr_texto, {ecl: 'M', scale: 4, margin: 2}) : ''; } catch (x) { qr = ''; }
   out.innerHTML = `<div class="bloque"><h3>${M.icon('check')}${M.esc(c.titulo || 'Certificado')}</h3>
    <div class="rejilla"><div class="dato"><div class="et">Animales</div><div class="v">${n}</div></div><div class="dato"><div class="et">Días de pastoreo</div><div class="v">${M.num(dias)}</div><div class="s">en ${M.plural(prados, 'prado')}</div></div></div>
    ${qr ? `<div class="cert-qr" role="img" aria-label="Código QR del certificado">${qr}<small>${M.esc(c.qr_texto)}</small></div>` : ''}
    <div class="tabla-caja"><table class="tabla"><thead><tr><th>Animal</th><th>Prado</th><th>Días</th></tr></thead><tbody>${filas.slice(0, 60).map(r => `<tr><td>${M.esc(r.nombre || r.animal || '')}<br><small class="tenue">…${M.esc(M.corto(r.crotal))}</small></td><td>${M.esc(r.zonaNombre || r.prado || r.zona || '')}<br><small class="tenue">${M.fecha(r.desde)} → ${M.fecha(r.hasta)}</small></td><td class="num">${M.num(r.dias)}</td></tr>`).join('')}</tbody></table></div>
    ${filas.length > 60 ? `<p class="tenue" style="font-size:.8125rem">Y ${filas.length - 60} filas más en el documento.</p>` : ''}
    <div class="dos" style="margin-top:12px"><button class="boton" data-imp>${M.icon('imprimir')}Imprimir o PDF</button><button class="boton prim" data-comp>${M.icon('compartir')}Compartir</button></div></div>`;
   M.$('[data-imp]', out).onclick = () => imprimir(c);
   M.$('[data-comp]', out).onclick = async () => { const r = await M.compartir({titulo: c.titulo, texto: `${c.titulo}\nPeriodo: ${M.fecha(desde, {day: 'numeric', month: 'short', year: 'numeric'})} – ${M.fecha(hasta, {day: 'numeric', month: 'short', year: 'numeric'})}\n${n} animales · ${M.num(dias)} días de pastoreo en ${prados} prados\nCódigo: ${c.qr_texto || ''}\n\nTecnología CUEVA para la ganadería`});
    if (r === 'copiado') M.toast('Resumen copiado'); };
   setTimeout(() => out.scrollIntoView({behavior: M.reducido() ? 'auto' : 'smooth', block: 'start'}), 60); M.vibrar(14); }
  pintar(); return h; };

 function imprimir(c) { if (!c.html) { M.toast('Este certificado no tiene versión para imprimir', {tipo: 'mal'}); return; }
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(fr); const doc = fr.contentWindow.document; doc.open(); doc.write(/<html/i.test(c.html) ? c.html : `<!doctype html><meta charset="utf-8"><title>${M.esc(c.titulo)}</title>${c.html}`); doc.close();
  setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { M.toast('No se pudo abrir la impresión', {tipo: 'mal'}); } setTimeout(() => fr.remove(), 60e3); }, 400); }

 const TIPO = {orbita: 'Neurona Órbita', titan: 'Punto de lectura', meteo: 'Estación meteorológica'};
 M.equipos = () => { const R = M.datos.resumen() || {}, eq = R.equipos || {}, neu = eq.neuronas || [], an = M.datos.animales(), rb = R.rebano || {};
  const conClip = an.filter(a => a.clip && !/retir/i.test(a.clip.estado || '')), bats = conClip.map(a => a.clip.bateria_pct).filter(v => v != null);
  const media = bats.length ? Math.round(bats.reduce((s, v) => s + v, 0) / bats.length) : null; const cob = rb.total ? Math.round((rb.localizados || 0) / rb.total * 100) : null;
  const bajos = conClip.filter(a => a.clip.bateria_pct != null && a.clip.bateria_pct < 20).sort((x, y) => x.clip.bateria_pct - y.clip.bateria_pct);
  const h = M.hoja({titulo: 'Equipos', alto: true, contenido: `<div class="rejilla">
    <div class="dato"><div class="et">${M.icon('neurona')}Cobertura</div><div class="v">${cob ?? '—'}<small> %</small></div><div class="s">${M.num(rb.localizados)} de ${M.num(rb.total)} se oyen ahora</div></div>
    <div class="dato"><div class="et">${M.icon('clip')}Clips</div><div class="v">${conClip.length}</div><div class="s">${media != null ? `Batería media ${media} %` : ''}</div></div></div>
   <div class="bloque"><h3>${M.icon('neurona')}Kit de neuronas <small>· ${neu.filter(n => !n.estado || n.estado === 'ok').length}/${neu.length} en línea</small></h3><div class="lista">${neu.map(n => { const ok = !n.estado || n.estado === 'ok';
     return `<div class="fila envuelve"><span class="neuro"><span class="pt ${ok ? '' : /mal|off|caid|sin/i.test(n.estado) ? 'mal' : 'aviso'}"></span></span><span class="tx"><b>${M.esc(n.nombre)}</b><small>${M.esc(TIPO[n.tipo] || M.cap(n.tipo || ''))} · ${ok ? 'en línea' : M.esc(n.estado)}</small></span><span class="der">${M.hace(n.ultimo)}</span></div>`; }).join('') || '<div class="vacio">Sin neuronas registradas</div>'}</div></div>
   <div class="bloque"><h3>${M.icon('bateria')}Clips con batería baja <small>· ${eq.clipsBateriaBaja ?? bajos.length}</small></h3>${bajos.length ? `<div class="lista">${bajos.slice(0, 8).map(a => `<button class="fila toca" data-an="${M.esc(a.id)}">${M.avatar(a, 's')}<span class="tx"><b>${M.esc(a.nombre)}</b><small>…${M.esc(M.corto(a.crotal))}</small></span><span class="der"><span class="bat"><span class="pila baja"><i style="width:${Math.max(4, a.clip.bateria_pct)}%"></i></span></span>${a.clip.bateria_pct} %</span></button>`).join('')}</div>` : '<p class="tenue">Ninguno: las baterías duran unos 6 años.</p>'}</div>
   <div class="bloque"><h3>${M.icon('clip')}Clips a retirar <small>· próximas salidas</small></h3>${(eq.clipsARetirar || []).length ? `<div class="lista">${eq.clipsARetirar.map(x => `<button class="fila toca" data-an="${M.esc(x.animal)}"><span class="ic-caja info">${M.icon('clip')}</span><span class="tx"><b>${M.esc(x.nombre)}</b><small>${M.esc(x.motivo || '')}${x.fecha ? ' · ' + M.fecha(x.fecha, {weekday: 'short', day: 'numeric', month: 'short'}) : ''}</small></span><span class="der">${M.icon('chev')}</span></button>`).join('')}</div>` : '<p class="tenue">No hay salidas próximas.</p>'}</div>
   <p class="tenue" style="font-size:.8125rem;margin-top:16px">La localización es aproximada (decenas a cientos de metros, según cuántas neuronas oyen el clip) y exacta al pasar por un punto de lectura.</p>`});
  M.$$('[data-an]', h.cuerpo).forEach(b => b.onclick = () => M.ficha(b.dataset.an)); };

 const ILUS = [
  `<svg viewBox="0 0 300 300" aria-hidden="true"><defs><clipPath id="il1"><circle cx="150" cy="150" r="130"/></clipPath></defs><circle cx="150" cy="150" r="130" fill="var(--brand-soft)"/>
   <g clip-path="url(#il1)"><path d="M0 232Q80 192 150 216T300 206V300H0z" fill="var(--brand2)" opacity=".45"/><path d="M0 258Q100 228 190 250T300 242V300H0z" fill="var(--brand)" opacity=".55"/></g>
   <path d="M114 106C97 102 87 90 89 75c9 12 19 16 31 18z" fill="#efe2c4"/><path d="M186 106c17-4 27-16 25-31-9 12-19 16-31 18z" fill="#efe2c4"/>
   <ellipse cx="86" cy="128" rx="30" ry="14" transform="rotate(-16 86 128)" fill="#a0562a"/><ellipse cx="214" cy="128" rx="30" ry="14" transform="rotate(16 214 128)" fill="#a0562a"/>
   <path d="M112 96q38-13 76 0 9 44-1 82-9 37-37 38-28-1-37-38-10-38-1-82z" fill="#b8662f"/><path d="M140 98q10-4 20 0l-4 52q-6 6-12 0z" fill="#d98b4e"/>
   <ellipse cx="150" cy="194" rx="35" ry="25" fill="#f1d9c0"/><ellipse cx="138" cy="195" rx="4.5" ry="6.5" fill="#7a4a2c"/><ellipse cx="162" cy="195" rx="4.5" ry="6.5" fill="#7a4a2c"/>
   <circle cx="127" cy="140" r="6.5" fill="#2a1a10"/><circle cx="173" cy="140" r="6.5" fill="#2a1a10"/><circle cx="129" cy="138" r="2" fill="#fff"/><circle cx="175" cy="138" r="2" fill="#fff"/>
   <path d="M64 134h20v26q0 7-7 7h-6q-7 0-7-7z" fill="var(--hay)"/><rect x="66" y="146" width="16" height="11" rx="3" fill="var(--brand)"/><circle cx="74" cy="139" r="2.2" fill="#7a5a20"/>
   <path d="M56 128a22 22 0 0 1 14-15M44 122a36 36 0 0 1 22-26" stroke="var(--sky)" stroke-width="5" fill="none" stroke-linecap="round"/>
   <path d="M236 54c-14 0-25 10-25 24 0 18 25 40 25 40s25-22 25-40c0-14-11-24-25-24z" fill="var(--acc)"/><circle cx="236" cy="78" r="8.5" fill="#fff"/></svg>`,
  `<svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="130" fill="var(--acc-soft)"/><rect x="93" y="40" width="114" height="214" rx="24" fill="var(--ink)"/><rect x="101" y="52" width="98" height="190" rx="16" fill="var(--panel)"/>
   <rect x="110" y="70" width="80" height="46" rx="11" fill="var(--bad-soft)"/><circle cx="126" cy="93" r="10" fill="var(--bad)"/><path d="M126 87v7M126 99h.01" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><rect x="141" y="85" width="40" height="7" rx="3.5" fill="var(--bad)" opacity=".75"/><rect x="141" y="97" width="28" height="6" rx="3" fill="var(--bad)" opacity=".4"/>
   <rect x="110" y="124" width="80" height="40" rx="11" fill="var(--warn-soft)"/><circle cx="126" cy="144" r="9" fill="var(--warn-2)"/><rect x="141" y="137" width="38" height="6" rx="3" fill="var(--warn-2)" opacity=".75"/><rect x="141" y="148" width="26" height="5" rx="2.5" fill="var(--warn-2)" opacity=".4"/>
   <rect x="110" y="172" width="80" height="40" rx="11" fill="var(--ok-soft)"/><path d="m120 192 5 5 10-10" stroke="var(--ok)" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="141" y="185" width="38" height="6" rx="3" fill="var(--ok)" opacity=".6"/><rect x="141" y="196" width="24" height="5" rx="2.5" fill="var(--ok)" opacity=".35"/>
   <circle cx="212" cy="64" r="28" fill="var(--acc)"/><path d="M201 73v-10a11 11 0 0 1 22 0v10l3.5 4h-29z" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/><path d="M207.5 81a4.5 4.5 0 0 0 9 0" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="130" fill="var(--sky-soft)"/><rect x="78" y="46" width="144" height="200" rx="16" fill="var(--panel)" stroke="var(--line2)" stroke-width="2"/>
   <rect x="96" y="66" width="84" height="10" rx="5" fill="var(--ink)" opacity=".85"/><rect x="96" y="86" width="108" height="6" rx="3" fill="var(--mute)" opacity=".45"/><rect x="96" y="98" width="88" height="6" rx="3" fill="var(--mute)" opacity=".45"/>
   <path d="M98 124l40-7 10 30-36 8z" fill="var(--brand2)" opacity=".75"/><path d="M152 118l50 5-6 30-40-5z" fill="var(--hay)" opacity=".85"/><path d="M118 160l30-4 4 14-30 5z" fill="var(--clay)" opacity=".6"/>
   <g fill="var(--ink)"><rect x="160" y="172" width="18" height="18" rx="2"/><rect x="186" y="172" width="18" height="18" rx="2"/><rect x="160" y="198" width="18" height="18" rx="2"/><rect x="186" y="198" width="6" height="6"/><rect x="196" y="206" width="8" height="10"/><rect x="186" y="210" width="6" height="6"/></g>
   <g fill="var(--panel)"><rect x="164" y="176" width="10" height="10"/><rect x="190" y="176" width="10" height="10"/><rect x="164" y="202" width="10" height="10"/></g><g fill="var(--ink)"><rect x="166.5" y="178.5" width="5" height="5"/><rect x="192.5" y="178.5" width="5" height="5"/><rect x="166.5" y="204.5" width="5" height="5"/></g>
   <circle cx="116" cy="204" r="22" fill="var(--brand)"/><path d="m106 204 7 7 13-14" stroke="var(--on-brand)" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`];
 const PASOS = [['Tu rebaño, en el bolsillo', 'Cada animal lleva un clip CUEVA sobre el crotal: sabes en qué prado está y cómo se mueve, sin ir a buscarlo.'],
  ['Te avisa de lo importante', 'Si una vaca se queda caída, se mueve menos o va a parir, te llega un aviso claro y qué hacer. Desliza para marcarlo como visto.'],
  ['Pruebas de pastoreo con un toque', 'Genera el certificado de estancia y pastoreo de un animal o de un lote, con su código QR, para Sanidad o una inspección.']];
 M.bienvenida = (forzar) => { if (!forzar && M.pref('bienvenida', false)) return; const el = document.createElement('div'); el.className = 'bienvenida'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Primeros pasos');
  el.innerHTML = `<button class="saltar">Saltar</button><div class="pasos">${PASOS.map(([t, p], i) => `<section class="paso" aria-label="Paso ${i + 1} de 3"><div class="ilus">${ILUS[i]}</div><h2>${t}</h2><p>${p}</p></section>`).join('')}</div>
   <div class="abajo"><div class="puntos">${PASOS.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div><button class="boton prim">Siguiente</button></div>`;
  document.body.appendChild(el); const pasos = M.$('.pasos', el), pts = M.$$('.puntos i', el), btn = M.$('.boton', el); let i = 0;
  const cerrar = () => { M.setPref('bienvenida', true); el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 260); };
  pasos.addEventListener('scroll', M.debounce(() => { i = Math.round(pasos.scrollLeft / pasos.clientWidth); pts.forEach((p, k) => p.classList.toggle('on', k === i)); btn.textContent = i === 2 ? 'Empezar' : 'Siguiente'; }, 40), {passive: true});
  btn.onclick = () => { M.vibrar(); if (i >= 2) return cerrar(); pasos.scrollTo({left: (i + 1) * pasos.clientWidth, behavior: M.reducido() ? 'auto' : 'smooth'}); };
  M.$('.saltar', el).onclick = cerrar; el.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); }); setTimeout(() => btn.focus(), 50); };
})();
