'use strict';
(() => {
 const F = M.filtroRebano = {q: '', estado: '', lote: '', zona: '', cat: ''};
 const GRUPOS = [['urgente', 'Urgentes'], ['aviso', 'A mirar'], ['sin_senal', 'Sin señal'], ['ok', 'Bien']];

 const V = M.vistas.rebano = {titulo: 'Rebaño',
  render(el) {
   if (!el.dataset.montada) { el.dataset.montada = 1;
    el.innerHTML = `<div class="cuerpo"><div class="cab-vista"><h1>Rebaño</h1><p class="sub">&nbsp;</p></div>
     <div class="pegajosa"><label class="caja-buscar">${M.icon('buscar')}<span class="sr">Buscar animal</span><input type="search" enterkeyhint="search" autocomplete="off" placeholder="Nombre o dígitos del crotal" aria-label="Buscar por nombre o dígitos del crotal"><button class="b-icono limpiar" aria-label="Borrar búsqueda" hidden>${M.icon('cerrar')}</button></label>
      <div class="filtros" role="group" aria-label="Filtros"></div></div>
     <div class="cuenta" aria-live="polite"></div><div class="lista lista-animales" role="list"></div></div>`;
    const inp = M.$('input', el), lim = M.$('.limpiar', el);
    inp.value = F.q; lim.hidden = !F.q;
    inp.addEventListener('input', M.debounce(() => { F.q = inp.value; lim.hidden = !F.q; lista(el); }, 70));
    lim.onclick = () => { inp.value = ''; F.q = ''; lim.hidden = true; lista(el); inp.focus(); };
    M.$('.lista-animales', el).addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { M.vibrar(); M.ficha(b.dataset.id); } });
    el.addEventListener('change', e => { const s = e.target.closest('select[data-f]'); if (!s) return; F[s.dataset.f] = s.value; filtros(el); lista(el); });
    el.addEventListener('click', e => { const b = e.target.closest('[data-estado]'); if (!b) return; M.vibrar(); F.estado = F.estado === b.dataset.estado ? '' : b.dataset.estado; filtros(el); lista(el); });
   }
   const an = M.datos.animales(), P = M.datos.prados();
   M.$('.sub', el).textContent = an.length ? `${M.plural(an.length, 'animal', 'animales')} · ${M.plural(P.filter(p => p.geom && (p.ha || 0) >= .1).length, 'prado')}` : 'Cargando…';
   filtros(el); lista(el); }};
 M.rebanoFiltrar = (o) => { Object.assign(F, {q: '', estado: '', lote: '', zona: '', cat: ''}, o); const el = M.$('#v-rebano'); if (el?.dataset.montada) { M.$('input', el).value = F.q; V.render(el); } };

 function filtros(el) { const an = M.datos.animales(), P = M.datos.prados(); const n = e => an.filter(a => e === 'avisos' ? a.estado === 'urgente' || a.estado === 'aviso' : a.estado === e).length;
  const lotes = [...new Set(an.map(a => a.lote).filter(Boolean))];
  const sel = (f, lbl, ops) => `<select class="chip sel ${F[f] ? 'activo' : ''}" data-f="${f}" aria-label="${lbl}"><option value="">${lbl}</option>${ops.map(([v, t]) => `<option value="${M.esc(v)}" ${F[f] === v ? 'selected' : ''}>${M.esc(t)}</option>`).join('')}</select>`;
  M.$('.filtros', el).innerHTML = `<button class="chip sel" data-estado="" aria-pressed="${!F.estado}">Todos <span class="n">${an.length}</span></button>
   <button class="chip sel" data-estado="avisos" aria-pressed="${F.estado === 'avisos'}">Con aviso <span class="n">${n('avisos')}</span></button>
   <button class="chip sel" data-estado="sin_senal" aria-pressed="${F.estado === 'sin_senal'}">Sin señal <span class="n">${n('sin_senal')}</span></button>
   ${sel('zona', 'Prado', [...P.map(p => [p.id, p.nombre]), ...[...new Set(an.filter(a => a.zona && !P.some(p => p.id === a.zona)).map(a => a.zona))].map(z => [z, an.find(a => a.zona === z)?.zonaNombre || z])])}
   ${sel('lote', 'Lote', lotes.map(l => [l, M.loteNombre(l)]))}
   ${sel('cat', 'Tipo', [['Vaca', 'Vacas'], ['Novilla', 'Novillas'], ['Tern', 'Terneros'], ['Toro', 'Toros']])}`; }

 function lista(el) { let an = M.datos.animales(); const box = M.$('.lista-animales', el);
  if (!M.datos.listo && !an.length) { box.innerHTML = Array.from({length: 8}, () => `<div class="fila"><span class="esq" style="width:44px;height:44px;border-radius:50%"></span><span class="tx"><span class="esq" style="display:block;height:14px;width:50%"></span><span class="esq" style="display:block;height:11px;width:70%;margin-top:6px"></span></span></div>`).join(''); return; }
  an = an.filter(a => (!F.estado || (F.estado === 'avisos' ? a.estado === 'urgente' || a.estado === 'aviso' : a.estado === F.estado)) && (!F.lote || a.lote === F.lote) && (!F.zona || a.zona === F.zona) && (!F.cat || String(a.categoria).startsWith(F.cat)));
  if (F.q) { const ids = new Set(M.datos.buscar(F.q).map(a => a.id)); an = an.filter(a => ids.has(a.id)); }
  const activos = [F.q, F.estado, F.lote, F.zona, F.cat].filter(Boolean).length;
  M.$('.cuenta', el).innerHTML = `<span>${M.plural(an.length, 'animal', 'animales')}${activos ? ' con estos filtros' : ''}</span><span class="sp"></span>${activos ? '<button class="ver" data-quitar style="color:var(--brand);font-weight:600">Quitar filtros</button>' : '<span>Primero lo urgente</span>'}`;
  const q = M.$('[data-quitar]', el); if (q) q.onclick = () => { M.rebanoFiltrar({}); };
  if (!an.length) { box.innerHTML = `<div class="vacio">${M.icon('buscar')}<div>No hay animales que coincidan.</div></div>`; return; }
  const porNombre = (x, y) => String(x.nombre).localeCompare(String(y.nombre), 'es');
  box.innerHTML = GRUPOS.map(([e, t]) => { const g = an.filter(a => (M.ESTADO[a.estado] ? a.estado : 'ok') === e).sort(porNombre); if (!g.length) return '';
   return `<div class="grupo-t" role="presentation">${t} · ${g.length}</div>` + g.map(fila).join(''); }).join(''); }

 const fila = a => `<button class="fila toca" role="listitem" data-id="${M.esc(a.id)}">${M.avatar(a)}<span class="tx"><b>${M.esc(a.nombre)}</b><small><span class="cr">${a.crotal ? '…<b>' + M.esc(M.corto(a.crotal)) + '</b>' : 'sin crotal'}</span> · ${M.esc(M.cat(a))} · ${M.esc(a.zonaNombre || '—')}</small></span>
  <span class="der">${a.estado && a.estado !== 'ok' ? M.chip(a.estado) : `<span>${M.hace(a.ts).replace('hace ', '')}</span>`}${M.icon('chev')}</span></button>`;
})();
