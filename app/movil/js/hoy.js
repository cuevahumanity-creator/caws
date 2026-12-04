'use strict';
(() => {

 M.guia = (tipo = '', texto = '') => guia1(String(tipo).toLowerCase()) || guia1(String(texto).toLowerCase()) || {ic: 'info', titulo: M.cap(String(tipo).replace(/_/g, ' ')) || 'Aviso', hacer: 'Échale un vistazo cuando pases por el prado.'};
 const guia1 = t => { if (!t) return null;
  if (/clipca|clip suelto|suelto/.test(t)) return {ic: 'clip', titulo: 'Clip suelto', hacer: 'Puede haberse soltado del crotal: búscalo cerca de la última posición y vuelve a ponerlo.'};
  if (/ca[ií]d|inm[oó]vil|tumbad|hipoterm/.test(t)) return {ic: 'alerta', titulo: 'Posible animal caído', hacer: 'Ve a verla cuanto antes. Si no se levanta o está hinchada, llama al veterinario.'};
  if (/sinse|sin se[ñn]al|sin_senal|sindatos|sin datos/.test(t)) return {ic: 'sinsenal', titulo: 'Sin señal del clip', hacer: 'Puede estar en un rincón sin cobertura o haber perdido el clip. Al pasar por un punto de lectura se confirma.'};
  if (/fuera|geocerca|escap/.test(t)) return {ic: 'fuera', titulo: 'Fuera de su prado', hacer: 'Revisa la cerca y la portera más cercana: puede haber un paso abierto.'};
  if (/parto/.test(t)) return {ic: 'estrella', titulo: 'Parto próximo', hacer: 'Vigílala hoy. Si puedes, acércala a la nave o a un prado cerca de casa.'};
  if (/celo/.test(t)) return {ic: 'corazon', titulo: 'En celo', hacer: 'Buen momento para cubrirla o inseminarla en las próximas 12 horas.'};
  if (/fiebre|temperat|calor|estr[eé]s/.test(t)) return {ic: 'termo', titulo: 'Temperatura alta (orientativa)', hacer: 'Mírala: si está apática o no come, avisa al veterinario. La temperatura del clip es orientativa.'};
  if (/actividad|cojer|cojera|quiet|poco/.test(t)) return {ic: 'actividad', titulo: 'Se mueve menos de lo normal', hacer: 'Obsérvala andar: puede ser una cojera o el principio de una enfermedad.'};
  if (/bater/.test(t)) return {ic: 'bateria', titulo: 'Batería del clip baja', hacer: 'Cambia el clip la próxima vez que pase por la manga.'};
  return null; };
 M.textoAviso = x => { let t = String(x?.texto || ''); const n = String(x?.nombre || '').trim(); if (n && t.toLowerCase().startsWith(n.toLowerCase() + ':')) t = t.slice(n.length + 1).trim(); return M.cap(t); };
 M.nivelCls = n => n === 'b' ? 'mal' : n === 'i' ? 'info' : 'aviso';


 M.fueraDePrado = () => { const R = M.datos.resumen(), an = M.datos.animales(), pr = M.datos.prados();
  const exacta = M.datos.fueraIds?.(); if (exacta) { const s = new Set(exacta); return an.filter(a => s.has(a.id)); }
  const ids = new Set((R?.salud?.alertas || []).filter(x => /fuera|geocerca/i.test(x.tipo)).map(x => x.animal));
  if (!ids.size && pr.length && (R?.rebano?.fueraDePrado ?? 1) > 0) { const G = {}; pr.filter(p => p.geom && (p.ha || 0) >= .1).forEach(p => { G[p.id] = p.geom; });
   an.forEach(a => { const g = G[a.zona]; if (g && a.lat != null && a.lon != null && !M.enGeom([a.lon, a.lat], g)) ids.add(a.id); }); }
  return an.filter(a => ids.has(a.id)); };
 M.enGeom = (p, g) => { const ring = (pt, r) => { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) ins = !ins; } return ins; };
  return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some(poly => ring(p, poly[0]) && !poly.slice(1).some(h => ring(p, h))); };


 M.atencion = () => { const R = M.datos.resumen(); if (!R) return []; const an = M.datos.animales(), porId = Object.fromEntries(an.map(a => [a.id, a])); const vis = new Map();
  const ord = {b: 0, w: 1, i: 2};
  (R.salud?.alertas || []).forEach(x => { const p = vis.get(x.animal); if (!p || ord[x.nivel] < ord[p.nivel]) vis.set(x.animal, x); });
  return [...vis.values()].sort((a, b) => ord[a.nivel] - ord[b.nivel] || (M.ts(b.ts) || 0) - (M.ts(a.ts) || 0)).map(x => ({alerta: x, animal: porId[x.animal] || {id: x.animal, nombre: x.nombre}})); };

 const saludo = () => { const h = new Date().getHours(); return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'; };
 const icTiempo = c => !c ? 'nube' : c.lluvia > 0.1 ? 'lluvia' : c.viento > 8 ? 'viento' : /nub|cubiert/i.test(c.texto || '') ? 'nube' : 'sol';
 let deckIdx = 0;

 const V = M.vistas.hoy = {titulo: 'Hoy',
  render(el) { const R = M.datos.resumen();
   const nombre = M.pref('nombre', ''); const hoy = new Date().toLocaleDateString('es-ES', {weekday: 'long', day: 'numeric', month: 'long'});
   const c = R?.clima;
   let html = `<div class="cuerpo"><div class="saludo"><div class="tx"><p>${M.cap(hoy)}</p><h1>${saludo()}${nombre ? ', ' + M.esc(nombre) : ''}</h1></div>
    ${c ? `<button class="tiempo toca" data-ir="tiempo" aria-label="Tiempo: ${M.esc(c.texto || '')}">${M.icon(icTiempo(c))}<span class="num">${M.num(c.temp, 0)}°</span><small>${M.num(c.viento, 0)} m/s</small></button>` : '<span class="esq" style="width:96px;height:42px;border-radius:21px"></span>'}</div>`;
   if (M.datos.modo === 'ejemplo') html += `<div class="aviso-modo">${M.icon('info')}<span>Datos de ejemplo: la plataforma no está disponible ahora.</span></div>`;
   if (!R) { html += `<div style="padding:0 16px"><div class="esq" style="height:210px;border-radius:28px"></div><div class="esq" style="height:280px;margin-top:22px;border-radius:22px"></div></div></div>`; el.innerHTML = html; return; }
   html += heroe(R) + deck(R) + prados() + `<div class="vacio" style="padding:18px"><button class="boton" data-ir="refrescar" style="min-height:40px;font-size:.875rem">${M.icon('reloj')}Datos de las ${M.hora(R.fecha)} · Actualizar</button></div></div>`;
   el.innerHTML = html; enlazar(el); }};

 function heroe(R) { const rb = R.rebano || {}, al = M.atencion(), urg = al.filter(x => x.alerta.nivel === 'b').length;
  const fuera = M.fueraDePrado().filter(a => !al.some(x => x.animal.id === a.id)).length;
  const agua = (R.agua || []).filter(b => b.estado && b.estado !== 'ok').length, neu = (R.equipos?.neuronas || []).filter(n => n.estado && n.estado !== 'ok').length;
  const n = al.length + fuera + agua + neu; const cls = urg ? 'mal' : n ? 'aviso' : '';
  const tit = urg ? `${urg === 1 ? 'Un aviso urgente' : urg + ' avisos urgentes'}` : n ? `${n === 1 ? 'Una cosa' : n + ' cosas'} que mirar` : 'Todo en orden';
  const sub = urg ? (n - urg ? `y ${n - urg === 1 ? 'otra cosa' : (n - urg) + ' cosas más'} que mirar` : 'Ve a verlo cuanto antes') : n ? 'Nada grave: échale un vistazo cuando puedas' : 'El rebaño está tranquilo y localizado';
  const tot = rb.total || 1, ok = Math.max(0, (rb.localizados || 0) - (rb.fueraDePrado || 0));
  return `<button class="heroe ${cls} toca" data-ir="${n ? 'avisos' : 'rebano'}" aria-label="${M.esc(tit + '. ' + sub)}">
   <div class="arriba"><span class="sello">${M.icon(urg ? 'alerta' : n ? 'visto' : 'check')}</span><div><h2>${tit}</h2><p>${sub}</p></div></div>
   <div class="barra-reb" aria-hidden="true"><i style="flex-grow:${ok};background:rgba(255,255,255,.92)"></i><i style="flex-grow:${rb.fueraDePrado || 0};background:var(--hay)"></i><i style="flex-grow:${rb.sinSenal || 0};background:rgba(255,255,255,.38)"></i><i style="flex-grow:${Math.max(0, tot - (rb.localizados || 0) - (rb.sinSenal || 0))};background:rgba(255,255,255,.18)"></i></div>
   <div class="cifras"><div><b>${M.num(rb.localizados)}<small style="font-size:.9rem;opacity:.75">/${M.num(rb.total)}</small></b><span><i style="background:rgba(255,255,255,.92)"></i>localizados</span></div>
    <div><b>${M.num(rb.fueraDePrado || 0)}</b><span><i style="background:var(--hay)"></i>fuera de prado</span></div>
    <div><b>${M.num(rb.sinSenal || 0)}</b><span><i style="background:rgba(255,255,255,.38)"></i>sin señal</span></div></div>
   ${n ? `<span class="act">Ver qué pasa ${M.icon('flecha')}</span>` : ''}</button>`; }

 function deck(R) { const al = M.atencion(), fuera = M.fueraDePrado(), agua = R.agua || [], pu = R.puertas || [], eq = R.equipos || {}, neu = eq.neuronas || [], ret = eq.clipsARetirar || [];
  const on = neu.filter(n => !n.estado || n.estado === 'ok').length; const abiertas = pu.filter(p => p.abierta).length; const bajos = agua.filter(b => b.estado && b.estado !== 'ok').length;
  const cartas = [
   {id: 'atencion', t: 'Requieren atención', chip: `Atención${al.length ? ' · ' + al.length : ''}`, n: al.length, ic: al.some(x => x.alerta.nivel === 'b') ? 'mal' : al.length ? 'aviso' : 'bien', icono: 'avisos',
    cuerpo: al.length ? al.slice(0, 4).map(({alerta: x, animal: a}) => `<button class="fila toca" data-animal="${M.esc(a.id)}">${M.avatar({...a, estado: x.nivel === 'b' ? 'urgente' : 'aviso'}, 's')}<span class="tx"><b>${M.esc(a.nombre || x.nombre)}</b><small>${M.esc(M.guia(x.tipo, x.texto).titulo)} · ${M.hace(x.ts)}</small></span><span class="der">${M.icon('chev')}</span></button>`).join('')
     : vacio('check', 'Ningún animal necesita atención'), pie: al.length > 4 ? `<button class="boton suave ancho" data-ir="avisos">Ver los ${al.length} avisos</button>` : al.length ? `<button class="boton suave ancho" data-ir="avisos">Ir a avisos</button>` : ''},
   {id: 'fuera', t: 'Fuera de su prado', chip: `Fuera de prado${fuera.length ? ' · ' + fuera.length : ''}`, n: fuera.length, ic: fuera.length ? 'aviso' : 'bien', icono: 'fuera',
    cuerpo: fuera.length ? fuera.slice(0, 4).map(a => `<button class="fila toca" data-animal="${M.esc(a.id)}">${M.avatar(a, 's')}<span class="tx"><b>${M.esc(a.nombre)}</b><small>Su prado: ${M.esc(a.zonaNombre || '—')} · ${M.hace(a.ts)}</small></span><span class="der">${M.icon('chev')}</span></button>`).join('')
     : vacio('check', 'Todos dentro de su prado'), pie: `<button class="boton suave ancho" data-ir="mapa">${M.icon('mapa')}Ver en el mapa</button>`},
   {id: 'agua', t: 'Agua de los bebederos', chip: `Agua${bajos ? ' · ' + bajos + ' a revisar' : ''}`, n: agua.length ? Math.round(agua.reduce((s, b) => s + (+b.nivel || 0), 0) / agua.length) + '%' : '—', ic: bajos ? 'aviso' : 'info', icono: 'gota',
    cuerpo: agua.length ? `<div class="agua">${agua.map(b => { const nv = Math.max(0, Math.min(100, +b.nivel || 0)); const bajo = b.estado && b.estado !== 'ok'; const nom = corto(b.nombre, agua);
     return `<div class="tanque ${bajo ? 'bajo' : ''}" role="img" aria-label="${M.esc(b.nombre)}: ${nv} %${bajo ? ', ' + M.esc(b.estado) : ''}"><div class="vaso"><div class="liq" style="height:${nv}%"></div></div><b>${nv}%</b><span title="${M.esc(b.nombre)}">${M.esc(nom)}</span>${bajo ? `<em class="chip aviso" style="font-size:.625rem;padding:1px 6px">${M.esc(b.estado)}</em>` : ''}</div>`; }).join('')}</div>` : vacio('gota', 'Sin sondas de nivel instaladas'),
    pie: bajos ? `<p class="tenue" style="margin:0;font-size:.875rem">${M.icon('info', '')} ${bajos === 1 ? 'Un bebedero necesita' : bajos + ' bebederos necesitan'} una revisión: mira la boya y la toma.</p>` : '<p class="tenue" style="margin:0;font-size:.875rem">Medido por las sondas de nivel.</p>'},
   {id: 'puertas', t: 'Puertas', chip: `Puertas${abiertas ? ' · ' + abiertas + ' abierta' + (abiertas > 1 ? 's' : '') : ''}`, n: pu.length ? `${abiertas}/${pu.length}` : '—', ic: abiertas ? 'aviso' : 'bien', icono: 'puerta',
    cuerpo: pu.length ? pu.slice(0, 5).map(p => `<button class="fila toca puerta-f" data-ir="mapa"><span class="ic-caja ${p.abierta ? 'aviso' : 'bien'}">${M.icon('puerta')}</span><span class="tx"><b>${M.esc(p.nombre)}</b><small class="estado">${p.abierta ? 'Abierta' : 'Cerrada'}</small></span><span class="interr-vis ${p.abierta ? 'on' : ''}" aria-hidden="true"></span></button>`).join('') : vacio('puerta', 'Sin sensores de portera'),
    pie: '<p class="tenue" style="margin:0;font-size:.875rem">Lo que indican los sensores de portera.</p>'},
   {id: 'clips', t: 'Clips a retirar', chip: `Clips${ret.length ? ' · ' + ret.length : ''}`, n: ret.length, ic: ret.length ? 'info' : 'bien', icono: 'clip',
    cuerpo: (ret.length ? ret.slice(0, 4).map(x => `<button class="fila toca" data-animal="${M.esc(x.animal)}"><span class="ic-caja info">${M.icon('clip')}</span><span class="tx"><b>${M.esc(x.nombre)}</b><small>${M.esc(x.motivo || 'Próxima salida')}${x.fecha ? ' · ' + M.fecha(x.fecha, {weekday: 'short', day: 'numeric', month: 'short'}) : ''}</small></span><span class="der">${M.icon('chev')}</span></button>`).join('') : vacio('clip', 'No hay salidas próximas'))
     + (eq.clipsBateriaBaja ? `<p class="tenue" style="margin:8px 4px 0;font-size:.875rem">${M.plural(eq.clipsBateriaBaja, 'clip')} con batería baja.</p>` : ''),
    pie: '<p class="tenue" style="margin:0;font-size:.875rem">Quítalo antes de que salga y se reacondiciona para otro animal.</p>'},
   {id: 'neuronas', t: 'Neuronas', chip: `Neuronas · ${on}/${neu.length}`, n: `${on}/${neu.length}`, ic: on === neu.length ? 'bien' : 'aviso', icono: 'neurona',
    cuerpo: neu.length ? neu.slice(0, 5).map(n => { const ok = !n.estado || n.estado === 'ok'; return `<button class="fila toca" data-ir="equipos"><span class="neuro"><span class="pt ${ok ? '' : /mal|off|caid|sin/i.test(n.estado) ? 'mal' : 'aviso'}"></span></span><span class="tx"><b>${M.esc(n.nombre)}</b><small>${ok ? 'En línea' : M.cap(String(n.estado))} · ${M.hace(n.ultimo)}</small></span></button>`; }).join('') : vacio('neurona', 'Sin neuronas'),
    pie: `<button class="boton suave ancho" data-ir="equipos">${M.icon('equipos')}Ver equipos</button>`},
  ];
  V._cartas = cartas;
  return `<section class="seccion" style="padding:0"><h2 class="tit-sec" style="margin:0 20px 10px">Para hoy</h2>
   <div class="pestanas-deck" role="tablist" aria-label="Tarjetas">${cartas.map((c, i) => `<button class="chip sel" role="tab" data-carta="${i}" aria-pressed="${i === deckIdx}">${M.esc(c.chip)}</button>`).join('')}</div>
   <div class="deck" tabindex="0" aria-label="Tarjetas de hoy: desliza para ver más">${cartas.map(c => `<article class="carta tarjeta" aria-label="${M.esc(c.t)}"><div class="cc"><span class="ic-caja ${c.ic}">${M.icon(c.icono)}</span><h3>${M.esc(c.t)}</h3><span class="n num">${c.n}</span></div>${c.cuerpo}${c.pie ? `<div class="pie">${c.pie}</div>` : ''}</article>`).join('')}</div>
   <div class="puntos" aria-hidden="true">${cartas.map((c, i) => `<i class="${i === deckIdx ? 'on' : ''}"></i>`).join('')}</div></section>`; }

 const corto = (n, todos) => { const s = x => String(x).replace(/^Bebedero\s*[·:-]?\s*/i, ''), sin = x => s(x).replace(/\s*\(.*\)\s*$/, '');
  return todos.filter(b => sin(b.nombre) === sin(n)).length > 1 ? s(n) : sin(n); };
 const vacio = (ic, t) => `<div class="vacio" style="padding:18px 8px">${M.icon(ic)}<div>${M.esc(t)}</div></div>`;

 function prados() { const P = [...M.datos.prados()].sort((x, y) => (y.animales || 0) - (x.animales || 0) || String(x.nombre).localeCompare(y.nombre, 'es')); if (!P.length) return ''; const mx = Math.max(1, ...P.map(p => p.animales || 0));
  return `<section class="seccion prados-bar"><h2>Dónde está el rebaño<span class="sp"></span><button class="ver" data-ir="mapa">Mapa</button></h2><div class="lista">${P.map(p => `<button class="fila toca" data-prado="${M.esc(p.id)}">
   <span class="ic-caja ${p.ocupado ? 'marca' : ''}">${M.icon(p.geom ? ((p.ha || 0) < .1 ? 'casa' : 'prado') : 'mapa')}</span><span class="tx"><b>${M.esc(p.nombre)}</b><small>${p.ha ? M.num(p.ha, 2) + ' ha' : ''}${p.bebedero ? ` · agua ${M.num(p.bebedero.nivel)} %` : ''}${p.puerta?.abierta ? ' · portera abierta' : ''}</small>
   <span class="medidor" aria-hidden="true"><i style="width:${(p.animales || 0) / mx * 100}%"></i></span></span><span class="der"><b class="num" style="color:var(--ink);font-size:1.15rem">${M.num(p.animales || 0)}</b>${M.icon('chev')}</span></button>`).join('')}</div></section>`; }

 function enlazar(el) {
  el.querySelectorAll('[data-animal]').forEach(b => b.onclick = () => M.ficha(b.dataset.animal));
  el.querySelectorAll('[data-prado]').forEach(b => b.onclick = () => { const p = M.datos.prados().find(x => x.id === b.dataset.prado); M.vibrar();
   if (p?.geom) { M.mapaFoco = {prado: p.id}; M.ir('mapa'); } else { M.rebanoFiltrar({zona: b.dataset.prado}); M.ir('rebano'); } });
  el.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { const d = b.dataset.ir; M.vibrar();
   if (d === 'refrescar') { M.datos.refrescar(); M.toast('Datos actualizados'); return; }
   if (d === 'equipos') return M.equipos(); if (d === 'tiempo') return tiempo(); M.ir(d); });
  const dk = M.$('.deck', el), chips = M.$$('.pestanas-deck .chip', el), pts = M.$$('.puntos i', el);
  if (dk) { requestAnimationFrame(() => { const c = dk.children[deckIdx]; if (c) dk.scrollLeft = c.offsetLeft - 16; });
   dk.addEventListener('scroll', M.debounce(() => { const w = dk.children[0]?.offsetWidth + 12 || 1; const i = Math.round(dk.scrollLeft / w); if (i === deckIdx) return; deckIdx = i;
    chips.forEach((c, k) => c.setAttribute('aria-pressed', k === i)); pts.forEach((p, k) => p.classList.toggle('on', k === i));
    chips[i]?.scrollIntoView({inline: 'nearest', block: 'nearest', behavior: M.reducido() ? 'auto' : 'smooth'}); }, 60), {passive: true});
   chips.forEach(c => c.onclick = () => { const i = +c.dataset.carta; const t = dk.children[i]; dk.scrollTo({left: t.offsetLeft - 16, behavior: M.reducido() ? 'auto' : 'smooth'}); }); } }

 function tiempo() { const c = M.datos.resumen()?.clima; if (!c) return;
  M.hoja({titulo: 'Tiempo en la finca', contenido: `<div class="rejilla">
   <div class="dato"><div class="et">${M.icon('termo')}Temperatura</div><div class="v">${M.num(c.temp, 1)}<small> °C</small></div></div>
   <div class="dato"><div class="et">${M.icon('viento')}Viento</div><div class="v">${M.num(c.viento, 1)}<small> m/s</small></div></div>
   <div class="dato"><div class="et">${M.icon('lluvia')}Lluvia</div><div class="v">${M.num(c.lluvia, 1)}<small> mm/h</small></div></div>
   <div class="dato"><div class="et">${M.icon('sol')}Confort (ITH)</div><div class="v">${c.ith ?? '—'}</div><div class="s">${c.ith == null ? '' : c.ith >= 72 ? 'Estrés por calor: sombra y agua' : c.ith >= 68 ? 'Calor leve' : 'Sin estrés por calor'}</div></div></div>
   <p class="tenue" style="font-size:.875rem">${M.esc(c.texto || '')}</p><p class="tenue" style="font-size:.8125rem">Estación meteorológica de la finca.</p>`}); }
})();
