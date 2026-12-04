'use strict';
C.register('normativa', {
 _q: '', _area: '', _ver: '', _modo: '',
 render(el) { const N = C.NORMATIVA, M = C.NORMATIVA_META || {}; const areas = [...new Set(N.map(n => n.area))]; const esc = C.esc;
  const cnt = k => N.filter(n => n.ver === k).length;
  el.innerHTML = `<h1 class="pg">Normativa</h1><div class="pgsub">Base ${esc(M.version || '')} · revisada el ${C.d(M.revisada)} · ${esc(M.ambito || '')}. Estado de verificación: <span class="tag ok">V ${cnt('V')}</span> fuente oficial (BOE / EUR-Lex) · <span class="tag w">P ${cnt('P')}</span> prensa o secundaria · <span class="tag b">NV ${cnt('NV')}</span> no verificada. ${esc(M.nota || '')}</div>
  <div class="card" style="margin-bottom:12px"><div class="row" style="align-items:center"><input class="in" id="nq" placeholder="Buscar: crotal, guía, receta, 7 días, PAC, DNC, art. 108…" style="flex:1;min-width:240px;font-size:14px" value="${esc(this._q)}">
   <select class="in" id="na"><option value="">Todas las áreas</option>${areas.map(a => `<option ${a === this._area ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
   <select class="in" id="nv"><option value="">V / P / NV</option>${['V', 'P', 'NV'].map(v => `<option ${v === this._ver ? 'selected' : ''}>${v}</option>`).join('')}</select>
   <select class="in" id="nm"><option value="">Todos los modos</option>${['AUTO', 'REVISION', 'MANUAL'].map(v => `<option ${v === this._modo ? 'selected' : ''}>${v}</option>`).join('')}</select><span class="small muted" id="nc"></span></div></div>
  <div id="nl"></div>
  <div class="card" style="margin-top:14px"><h3>Lo que la norma exige a la plataforma</h3><div class="grid g3 small">${(C.NORMA_DECISIONES || []).map(([t, x, id]) => `<div class="li"><div class="tx"><b>${esc(t)}</b><span style="color:var(--ink)">${esc(x)}</span>${id ? `<span><a href="#" data-q="${esc(id)}">ver obligación →</a></span>` : ''}</div></div>`).join('')}</div></div>
  <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Fuentes</h3>${(C.NORMA_FUENTES || []).map(([t, u, v]) => `<div style="margin:3px 0"><span class="tag ${v === 'V' ? 'ok' : v === 'P' ? 'w' : 'b'}">${v || '—'}</span> <a href="${u}" target="_blank" rel="noopener">${esc(t)} ↗</a></div>`).join('')}</div>
  <div class="card"><h3>Control de versiones</h3>${(C.NORMA_CAMBIOS || []).map(([f, v, t]) => `<div class="li" style="margin-bottom:6px"><span class="tag i">${esc(v)}</span><div class="tx"><b>${C.d(f)}</b><span>${esc(t)}</span></div></div>`).join('')}<div class="small muted" style="margin-top:6px">Revise periódicamente: Cantabria está desplegando IRACAN (Portal Ganadero) y hay medidas sanitarias temporales (DNC). Cada ficha guarda su fecha de revisión.</div></div></div>`;
  const draw = () => { const q = this._q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
   const L = N.filter(n => (!this._area || n.area === this._area) && (!this._ver || n.ver === this._ver) && (!this._modo || n.modo === this._modo) && (!q || q.split(/\s+/).every(w => norm([n.id, n.area, n.ob, n.norma, n.plazo, n.sistema, n.canal, n.cueva, n.integ].join(' ')).includes(w))));
   const hl = s => { let h = esc(s); if (!q) return h; q.split(/\s+/).filter(w => w.length > 1).forEach(w => { h = h.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>'); }); return h; };
   C.$('#nc', el).textContent = `${L.length} de ${N.length} obligaciones`;
   const ar = [...new Set(L.map(n => n.area))];
   C.$('#nl', el).innerHTML = ar.length ? ar.map(a => `<div class="card" style="margin-bottom:10px"><h3>${esc(a)} <span class="tag">${L.filter(n => n.area === a).length}</span></h3>${L.filter(n => n.area === a).map(n => `<div class="li" style="margin-bottom:5px"><span class="tag ${n.modo === 'AUTO' ? 'ok' : n.modo === 'REVISION' ? 'w' : 'm'}">${n.modo}</span><div class="tx"><b>${hl(n.ob)}</b>
    <span>${n.url ? `<a href="${n.url}" target="_blank" rel="noopener">${hl(n.norma)} ↗</a>` : hl(n.norma)} · plazo: ${hl(n.plazo)} · ${hl(n.sistema)} · canal: ${hl(n.canal)}</span><span style="display:block;color:var(--ink)">CUEVA: ${hl(n.cueva)}</span><span>Integración: ${esc(n.integ || '—')} · revisado ${C.d(n.rev)} · id <span class="mono">${esc(n.id)}</span>${C.TRAMITE_PLANTILLAS?.[n.id] ? ` · <a href="#tramites/plantillas">plantilla</a>` : ''}</span></div><span class="tag ${n.ver === 'V' ? 'ok' : n.ver === 'P' ? 'w' : 'b'}" title="V verificado · P prensa/secundaria · NV no verificado">${n.ver}</span></div>`).join('')}</div>`).join('') : '<div class="empty">Sin resultados</div>'; };
  C.$('#nq', el).oninput = e => { this._q = e.target.value; draw(); }; C.$('#na', el).onchange = e => { this._area = e.target.value; draw(); };
  C.$('#nv', el).onchange = e => { this._ver = e.target.value; draw(); }; C.$('#nm', el).onchange = e => { this._modo = e.target.value; draw(); };
  el.addEventListener('click', e => { const a = e.target.closest('[data-q]'); if (!a) return; e.preventDefault(); this._q = a.dataset.q; this._area = this._ver = this._modo = ''; C.$('#nq', el).value = this._q; draw(); el.scrollTop = 0; });
  draw(); },
});
