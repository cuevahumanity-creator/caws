'use strict';

if (window.L && L.Map && !L.Map.prototype._cuevaGuard) { const gp = L.Map.prototype._getMapPanePos; L.Map.prototype._getMapPanePos = function () { return this._mapPane ? gp.call(this) : new L.Point(0, 0); }; L.Map.prototype._cuevaGuard = true; }
(() => {
 if (!window.CUEVA_GIS || !window.CUEVA_T2) { document.body.innerHTML = '<div style="padding:40px;font:15px system-ui;color:#1f2a1c;background:#f4efe3">Faltan los datos del mapa de la finca (carpeta data/). Vuelve a copiar la plataforma completa.</div>'; return; }

 const r = C.arrancarDatos(); if (!r.ok) { document.body.innerHTML = `<div style="padding:40px;font:15px system-ui;color:#1f2a1c;background:#f4efe3">${C.esc(r.error || 'No se han podido cargar los datos')}</div>`; return; }
 const D = C.db.data;

 const TK = 'cueva5.theme', root = document.documentElement;
 const setTheme = t => { root.dataset.theme = t === 'dark' ? 'dark' : 'light'; const b = C.$('#bTheme'); if (b) b.title = root.dataset.theme === 'dark' ? 'Pasar al tema claro' : 'Pasar al tema oscuro'; };
 try { setTheme(localStorage.getItem(TK) || 'light'); } catch (e) { setTheme('light'); }
 C.buildNav(); C.palette.init();
 C.$('#bTheme').onclick = () => { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); try { localStorage.setItem(TK, root.dataset.theme); } catch (e) {} C.bus.emit('theme', root.dataset.theme); };
 C.$('#bTrailer').onclick = () => window.open('trailer.html', '_blank', 'noopener');
 const bmv = C.$('#bMovil'); if (bmv) bmv.onclick = () => window.open('movil/index.html', '_blank', 'noopener');

 C.bus.on('datos-externos', () => { try { C.salud?.invalidar?.(); if (C.cercas) { C.cercas._ec = null; C.cercas._t = 0; } } catch (e) { console.error(e); } });
 C.bus.on('tick', () => { if (C.db._pendRender && !C.$('#modal.on') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { C.db._pendRender = false; C.render(); } });
 const bm = C.$('#bMenu'); if (bm) bm.onclick = () => C.$('#nav').classList.toggle('open');
 const key = (el, fn) => { el.onclick = fn; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } }; };
 key(C.$('#farm'), () => C.go('explotaciones')); key(C.$('#pAl'), () => C.go('monitor'));
 C.$('#farmName').textContent = D.explotacion.nombre; const sub = () => { C.$('#farmSub').textContent = `${D.explotacion.municipio} · ${D.animales.filter(a => a.estado !== 'baja').length} cabezas · ${C.fmt(D.explotacion.superficie_ha, 2)} ha · ${D.zonas.filter(z => z.tipo === 'Prado / pasto').length} parcelas`; }; sub(); C.bus.on('data', sub);
 const badge = (id, n) => { const e = C.$('#' + id); if (e) { e.hidden = !n; e.textContent = n || ''; } };
 const top = () => { const m = C.sim.meteo, u = D.drones[0]; const al = D.alertas.filter(a => a.estado === 'abierta'); const bad = al.filter(a => a.sev === 'b').length;
  C.$('#pMeteo').innerHTML = `${m.temp.toFixed(1)} °C · viento ${m.viento.toFixed(1)} m/s${m.lluvia ? ` · lluvia ${m.lluvia}` : ''}`;
  C.$('#pUas').innerHTML = u ? `<span class="dot ${u.mision ? 'i pulse' : u.estado?.includes('cargando') ? 'w' : ''}"></span>${C.esc(u.nombre || 'Pastor aéreo')} · ${Math.round(u.bat)} %` : '';
  C.$('#pAl').innerHTML = `<span class="dot ${bad ? 'b pulse' : al.length ? 'w' : ''}"></span>${al.length} ${al.length === 1 ? 'aviso' : 'avisos'}`;
  const off = C.offline(); C.$('#pNet').innerHTML = `<span class="dot ${off ? 'm' : ''}"></span>${off ? 'Solo local' : 'Local + mapas IGN'}`;
  badge('nAl', al.length);
  badge('nTr', (D.tramites || []).filter(t => ['Pendiente revisión', 'Borrador', 'Bloqueado'].includes(t.estado)).length);
  try { const c = C.cercasResumen?.(); badge('nCe', c ? (c.avisos || []).filter(a => a.nivel !== 'i').length : 0); } catch (e) {   }
  try { const s = C.saludResumen?.(); badge('nSa', s ? (s.alertas || []).filter(a => a.nivel !== 'i').length : 0); } catch (e) {   }
  C.navBadges(); };
 C.bus.on('tick', top); C.bus.on('tick', () => { C.ref.update(); C.histo.tick(); }); top();
 const clk = () => C.$('#clock').textContent = new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'}); clk(); setInterval(clk, 10000);
 if (!location.hash) location.hash = '#sala';
 C.sim.start(); C.render();
})();
