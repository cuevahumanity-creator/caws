'use strict';
(() => {
 const ORDEN = [['hoy', 'Hoy', 'hoy'], ['mapa', 'Mapa', 'mapa'], ['rebano', 'Rebaño', 'rebano'], ['avisos', 'Avisos', 'avisos'], ['mas', 'Más', 'mas']];
 const sucias = new Set(ORDEN.map(x => x[0])); let actual = null, aviso = null;
 const barra = M.$('#barra'), tit = M.$('#barra .t');

 const A = M.app = {instalable: false,
  marcarSucia(v) { sucias.add(v); if (v === actual) pintar(v); },
  badges() { const n = M.avisosPendientes ? M.avisosPendientes() : []; const b = M.$('#tab-avisos .insignia'); if (!b) return;
   b.hidden = !n.length; b.textContent = n.length > 99 ? '99+' : n.length; b.classList.toggle('aviso', !n.some(x => x.nivel === 'b'));
   M.$('#tab-avisos').setAttribute('aria-label', `Avisos${n.length ? `, ${n.length} pendientes` : ''}`); },
  aplicarAjustes() { const r = document.documentElement, t = M.pref('tema', 'auto'); const oscuro = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
   r.dataset.theme = oscuro ? 'dark' : 'light'; r.dataset.letra = M.pref('letra', false) ? 'grande' : ''; const m = M.$('meta[name="theme-color"]'); if (m) m.content = oscuro ? '#10150f' : '#f4efe3'; },
  async instalar() { if (!aviso) return; aviso.prompt(); try { await aviso.userChoice; } catch (e) {   } aviso = null; A.instalable = false; A.marcarSucia('mas'); },
 };
 matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => A.aplicarAjustes());
 addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e; A.instalable = true; sucias.add('mas'); });

 const tabs = M.$('#pestanas');
 tabs.innerHTML = ORDEN.map(([id, t, ic]) => `<button id="tab-${id}" data-v="${id}" aria-label="${t}"><span class="pil">${M.icon(ic)}</span><span>${t}</span>${id === 'avisos' ? '<span class="insignia" hidden></span>' : ''}</button>`).join('');
 tabs.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; M.vibrar(6);
  if (b.dataset.v === actual) { const el = M.$('#v-' + actual); el.scrollTo({top: 0, behavior: M.reducido() ? 'auto' : 'smooth'}); return; } M.ir(b.dataset.v); });
 M.ir = v => { if (!M.vistas[v]) v = 'hoy'; M.cerrarHojas(); if (location.hash !== '#' + v) history.replaceState(history.state, '', '#' + v); mostrar(v); };
 addEventListener('hashchange', () => mostrar((location.hash.slice(1) || 'hoy').split('/')[0]));

 function mostrar(v) { if (!M.vistas[v]) v = 'hoy'; const prev = actual; actual = v;
  ORDEN.forEach(([id]) => { const el = M.$('#v-' + id), on = id === v; el.classList.toggle('activa', on); el.setAttribute('aria-hidden', String(!on)); el.inert = !on;
   M.$('#tab-' + id).setAttribute('aria-current', on ? 'page' : 'false'); });
  const V = M.vistas[v], el = M.$('#v-' + v); tit.textContent = V.titulo; barra.classList.toggle('sobre-mapa', !!V.sinBarra); barra.classList.toggle('solida', el.scrollTop > 40);
  if (sucias.has(v) || prev === null) pintar(v);
  if (prev !== v && !V.sinBarra) { el.classList.remove('entrando'); void el.offsetWidth; el.classList.add('entrando'); clearTimeout(el._tEnt); el._tEnt = setTimeout(() => el.classList.remove('entrando'), 400); }
  V.alMostrar?.(el); document.title = `${V.titulo} · CUEVA`; }
 function pintar(v) { const el = M.$('#v-' + v); sucias.delete(v); try { M.vistas[v].render(el); } catch (e) { console.error(e); el.innerHTML = `<div class="vacio">${M.icon('alerta')}<div>Algo ha fallado al pintar esta pantalla.</div></div>`; } }

 ORDEN.forEach(([id]) => { const el = M.$('#v-' + id); el.addEventListener('scroll', () => { if (id !== actual) return; const s = el.scrollTop > 40; barra.classList.toggle('solida', s); el.classList.toggle('desplazada', el.scrollTop > 60); }, {passive: true}); });

 const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
 const marcar = (txt, q) => { const t = String(txt || ''), n = norm(q).trim(); if (!n) return M.esc(t); const i = norm(t).indexOf(n); return i < 0 ? M.esc(t) : M.esc(t.slice(0, i)) + '<mark>' + M.esc(t.slice(i, i + n.length)) + '</mark>' + M.esc(t.slice(i + n.length)); };
 const marcarCrotal = (c, q) => { const dig = String(q).replace(/\D/g, ''); const s = String(c || ''); if (!dig || dig.length < 2) return M.crotal(c); const i = s.lastIndexOf(dig); if (i < 0) return M.crotal(c);
  return M.esc(s.slice(0, i)) + '<mark>' + M.esc(dig) + '</mark>' + M.esc(s.slice(i + dig.length)); };
 M.buscar = (o = {}) => { const el = M.$('#buscador'); const prev = document.activeElement;
  el.innerHTML = `<div class="arriba"><label class="caja-buscar">${M.icon('buscar')}<input type="search" enterkeyhint="search" autocomplete="off" placeholder="${o.modo === 'mapa' ? '¿Dónde está…? Nombre o crotal' : 'Nombre o dígitos del crotal'}" aria-label="Buscar animal o prado"></label><button class="b-icono" data-x aria-label="Cerrar búsqueda">${M.icon('cerrar')}</button></div><div class="res" role="listbox" aria-label="Resultados"></div>`;
  el.hidden = false; requestAnimationFrame(() => el.classList.add('on')); history.pushState({...(history.state || {}), buscador: 1}, '');
  const inp = M.$('input', el), res = M.$('.res', el); let cerrado = false;
  const cerrar = (desdeHist) => { if (cerrado) return; cerrado = true; el.classList.remove('on'); setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 260); removeEventListener('popstate', pop); if (!desdeHist && history.state?.buscador) history.back(); try { prev?.focus?.({preventScroll: true}); } catch (e) {   } };
  const pop = () => { if (!history.state?.buscador) cerrar(true); }; addEventListener('popstate', pop);
  const elegir = a => { cerrar(); setTimeout(() => o.alElegir ? o.alElegir(a) : M.ficha(a.id), 120); };
  const pintarRes = () => { const q = inp.value; const an = M.datos.animales();
   if (!q.trim()) { const urg = an.filter(a => a.estado === 'urgente' || a.estado === 'aviso');
    res.innerHTML = `<div class="pistas">${M.datos.prados().map(p => `<button class="chip sel" data-prado="${M.esc(p.id)}">${M.icon('prado')}${M.esc(p.nombre)}</button>`).join('')}</div>
     ${urg.length ? `<div class="grupo-t" style="padding:4px 4px 8px">Requieren atención</div><div class="lista">${urg.slice(0, 8).map(a => filaRes(a, '')).join('')}</div>` : ''}
     <p class="tenue" style="font-size:.875rem;padding:14px 4px">Escribe el nombre o los últimos dígitos del crotal (por ejemplo «${M.esc(M.corto(an[0]?.crotal) || '5600')}»).</p>`; }
   else { const L = M.datos.buscar(q).slice(0, 40), P = M.datos.prados().filter(p => norm(p.nombre).includes(norm(q)));
    res.innerHTML = (P.length ? `<div class="grupo-t" style="padding:4px 4px 8px">Prados</div><div class="lista" style="margin-bottom:14px">${P.map(p => `<button class="fila toca" data-prado="${M.esc(p.id)}"><span class="ic-caja marca">${M.icon('prado')}</span><span class="tx"><b>${marcar(p.nombre, q)}</b><small>${M.plural(p.animales || 0, 'animal', 'animales')}</small></span><span class="der">${M.icon('chev')}</span></button>`).join('')}</div>` : '')
     + (L.length ? `<div class="grupo-t" style="padding:4px 4px 8px">Animales · ${L.length}</div><div class="lista">${L.map(a => filaRes(a, q)).join('')}</div>` : (P.length ? '' : `<div class="vacio">${M.icon('buscar')}<div>Nada con «${M.esc(q)}»</div></div>`)); }
   M.$$('[data-id]', res).forEach(b => b.onclick = () => elegir(an.find(a => a.id === b.dataset.id)));
   M.$$('[data-prado]', res).forEach(b => b.onclick = () => { cerrar(); M.mapaFoco = {prado: b.dataset.prado}; setTimeout(() => M.ir('mapa'), 120); }); };
  const filaRes = (a, q) => `<button class="fila toca" role="option" data-id="${M.esc(a.id)}">${M.avatar(a)}<span class="tx"><b>${marcar(a.nombre, q)}</b><small class="cr">${marcarCrotal(a.crotal, q)} · ${M.esc(a.zonaNombre || '')}</small></span><span class="der">${a.estado !== 'ok' ? M.chip(a.estado) : ''}${M.icon('chev')}</span></button>`;
  inp.addEventListener('input', M.debounce(pintarRes, 50));
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = M.$('[data-id],[data-prado]', res); if (f && inp.value.trim()) f.click(); } if (e.key === 'Escape') cerrar(); });
  el.onkeydown = e => { if (e.key === 'Escape') cerrar(); };
  M.$('[data-x]', el).onclick = () => cerrar(); pintarRes(); setTimeout(() => inp.focus(), 60); };
 M.$('#bBuscar').onclick = () => { M.vibrar(); M.buscar(); };
 addEventListener('keydown', e => { if (e.key === '/' && !e.target.closest('input,textarea,select') && M.$('#buscador').hidden) { e.preventDefault(); M.buscar(); } });

 M.datos.on(motivo => { ORDEN.forEach(([id]) => sucias.add(id)); if (actual) pintar(actual); A.badges();
  if (motivo === 'externo' && Date.now() - (A._tExt || 0) > 60e3) { A._tExt = Date.now(); M.toast('Datos al día con la plataforma', {icono: 'reloj'}); } });

 A.aplicarAjustes(); M.$('#barra .marca').innerHTML = M.marca();
 mostrar((location.hash.slice(1) || 'hoy').split('/')[0]); A.badges();
 setTimeout(() => { M.datos.iniciar(); M.bienvenida(); }, 30);
 if ('serviceWorker' in navigator && /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname) || location.protocol === 'https:')
  addEventListener('load', () => navigator.serviceWorker?.register('sw.js').catch(e => console.warn('Sin modo sin conexión:', e.message)));
})();
