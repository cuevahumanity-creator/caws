'use strict';
(() => {
 let filtro = 'todos';
 const vistosLoc = () => M.pref('vistos', {});
 const marcarVisto = id => { const v = vistosLoc(); v[id] = Date.now(); const lim = Date.now() - 7 * 864e5; Object.keys(v).forEach(k => { if (v[k] < lim) delete v[k]; }); M.setPref('vistos', v); };
 const esVisto = x => !!(x.visto || x.seguimiento || /seguim/i.test(x.estado || '') || vistosLoc()[x.id]);
 M.avisosPendientes = () => (M.datos.resumen()?.salud?.alertas || []).filter(x => !esVisto(x) && x.nivel !== 'i');

 const V = M.vistas.avisos = {titulo: 'Avisos',
  render(el) { const R = M.datos.resumen(); const al = R?.salud?.alertas || [];
   const an = Object.fromEntries(M.datos.animales().map(a => [a.id, a]));
   const urg = al.filter(x => x.nivel === 'b').length, pend = al.filter(x => !esVisto(x)).length;
   const lista = al.filter(x => filtro === 'todos' || (filtro === 'urgentes' ? x.nivel === 'b' : !esVisto(x)));
   const grupos = [['Urgente', lista.filter(x => x.nivel === 'b' && !esVisto(x))], ['Para mirar hoy', lista.filter(x => x.nivel === 'w' && !esVisto(x))], ['Para saber', lista.filter(x => x.nivel === 'i' && !esVisto(x))], ['Ya vistos', lista.filter(esVisto)]];
   el.innerHTML = `<div class="cuerpo"><div class="cab-vista"><h1>Avisos</h1><p>${!R ? 'Cargando…' : al.length ? `${M.plural(pend, 'pendiente')}${urg ? ` · <b style="color:var(--bad)">${urg} urgente${urg > 1 ? 's' : ''}</b>` : ''}` : 'Sin avisos'}</p></div>
    ${al.length ? `<div class="seg" role="group" aria-label="Mostrar">${[['todos', 'Todos'], ['pendientes', 'Pendientes'], ['urgentes', 'Urgentes']].map(([k, t]) => `<button data-f="${k}" aria-pressed="${filtro === k}">${t}</button>`).join('')}</div>
     <p class="pista">${M.icon('info')}Desliza a la derecha: «la he visto» · a la izquierda: «resuelto»</p>` : ''}
    <div class="avisos">${!R ? '<div class="esq" style="height:150px;border-radius:22px"></div><div class="esq" style="height:150px;border-radius:22px"></div>'
     : !lista.length ? `<div class="vacio" style="padding:50px 20px">${M.icon('check')}<div style="font:600 1.15rem var(--display);color:var(--ink);margin:4px 0">${al.length ? 'Nada en esta lista' : 'Todo en orden'}</div><div>${al.length ? 'Prueba con «Todos».' : 'Cuando un animal necesite algo, aparecerá aquí.'}</div></div>`
     : grupos.filter(g => g[1].length).map(([t, g]) => `<div class="grupo-t" style="padding:10px 4px 0">${t} · ${g.length}</div>${g.map(x => tarjeta(x, an[x.animal])).join('')}`).join('')}</div></div>`;
   M.$$('.seg button', el).forEach(b => b.onclick = () => { filtro = b.dataset.f; M.vibrar(); V.render(el); });
   M.$$('.av', el).forEach(c => deslizar(c, el)); }};

 function tarjeta(x, a) { const g = M.guia(x.tipo, x.texto), v = esVisto(x); a = a || {id: x.animal, nombre: x.nombre};
  return `<article class="av n-${x.nivel} ${v ? 'visto' : ''}" data-id="${M.esc(x.id)}" data-animal="${M.esc(x.animal)}" data-tipo="${M.esc(x.tipo)}">
   <div class="fondo" aria-hidden="true"><span class="izq">${M.icon('visto')}${M.cap(M.la(a))} he visto</span><span class="der">Resuelto${M.icon('check')}</span></div>
   <div class="frente toca" tabindex="0" role="button" aria-label="${M.esc(`${a.nombre}: ${g.titulo}. ${M.textoAviso(x)}`)}">
    <div class="l1">${M.avatar({...a, estado: x.nivel === 'b' ? 'urgente' : x.nivel === 'w' ? 'aviso' : 'ok'})}<span class="tx"><b>${M.esc(a.nombre || x.nombre)}</b><small>${M.esc(g.titulo)} · ${M.hace(x.ts)}</small></span>
     <span class="ic-caja ${M.nivelCls(x.nivel)}">${M.icon(g.ic)}</span></div>
    ${x.texto ? `<p class="que">${M.esc(M.textoAviso(x))}</p>` : ''}<p class="hacer">${M.icon('flecha')}<span>${M.esc(g.hacer)}</span></p>
    <div class="botones">${v ? `<span class="chip bien" style="align-self:center">${M.icon('check')}${a.sexo === 'M' ? 'Visto' : 'Vista'}</span>` : `<button class="boton" data-a="visto">${M.icon('visto')}${M.cap(M.la(a))} he visto</button>`}<button class="boton" data-a="resolver">${M.icon('check')}Resuelto</button></div></div></article>`; }

 async function actuar(c, tipo, el) { const id = c.dataset.id, an = c.dataset.animal; M.vibrar(14);
  const r = await M.datos.accion(tipo, tipo === 'resolver' ? {animal: an, tipo: c.dataset.tipo, nota: 'Resuelto desde la app'} : {animal: an});
  if (!r.ok) { M.toast(M.esc(r.texto || 'No se pudo guardar'), {tipo: 'mal'}); M.$('.frente', c).style.transform = ''; return; }
  if (tipo === 'visto') marcarVisto(id);
  c.classList.add('sale'); M.toast(M.esc(r.texto || (tipo === 'visto' ? 'Anotado como visto' : 'Aviso resuelto')));
  setTimeout(() => { M.app.badges(); V.render(el); }, M.reducido() ? 0 : 330); }

 function deslizar(c, el) { const fr = M.$('.frente', c); let x0 = null, y0 = 0, dx = 0, eje = null;
  fr.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { e.stopPropagation(); actuar(c, b.dataset.a, el); return; } if (Math.abs(dx) < 6) M.ficha(c.dataset.animal); });
  fr.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === fr) { e.preventDefault(); M.ficha(c.dataset.animal); } });
  fr.addEventListener('pointerdown', e => { if (e.button > 0 || e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; dx = 0; eje = null; });
  fr.addEventListener('pointermove', e => { if (x0 == null) return; const mx = e.clientX - x0, my = e.clientY - y0;
   if (!eje) { if (Math.abs(mx) < 8 && Math.abs(my) < 8) return; eje = Math.abs(mx) > Math.abs(my) ? 'x' : 'y'; if (eje === 'x') { c.classList.add('arrastrando'); try { fr.setPointerCapture(e.pointerId); } catch (x) {   } } }
   if (eje !== 'x') return; dx = mx; fr.style.transform = `translateX(${dx}px)`; c.classList.toggle('va-der', dx > 0); c.classList.toggle('va-izq', dx < 0); });
  const fin = () => { if (x0 == null) return; x0 = null; c.classList.remove('arrastrando'); const w = c.offsetWidth * .32;
   if (eje === 'x' && Math.abs(dx) > w) { fr.style.transform = `translateX(${dx > 0 ? '110%' : '-110%'})`; actuar(c, dx > 0 ? 'visto' : 'resolver', el); }
   else { fr.style.transform = ''; setTimeout(() => { c.classList.remove('va-der', 'va-izq'); }, 250); }
   setTimeout(() => { dx = 0; }, 30); };
  fr.addEventListener('pointerup', fin); fr.addEventListener('pointercancel', () => { x0 = null; fr.style.transform = ''; c.classList.remove('arrastrando', 'va-der', 'va-izq'); dx = 0; }); }
})();
