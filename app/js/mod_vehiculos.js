(function () {
  'use strict';
  const C = window.C;
  if (!C || !C.register) return;
  const ENVS = [
    ['dron', 'Pastor aéreo', 'Vuela sobre una parcela de prueba: cámaras, viento y la antena que lee los crotales desde el aire.', 'dron'],
    ['corzo', 'Corzo', 'Conduce el robot de tierra por llano, ladera o el relieve real de la finca y mira cómo se nivela.', 'corzo'],
    ['base', 'Base del dron y garaje', 'El box donde descansa y carga el Pastor aéreo y el garaje del Corzo.', 'base'],
  ];
  const ALIAS = { g4: 'dron', hexa_agricola: 'dron', pastor: 'dron', uas: 'dron', pa6: 'dron', corzo_r3: 'corzo', ugv: 'corzo', robot: 'corzo', infra_g4: 'base', box: 'base', garaje: 'base', box_pastor: 'base', garaje_corzo: 'base' };
  let S = null;
  const estado = id => { const D = C.db.data; const v = id === 'dron' ? D.drones?.[0] : id === 'corzo' ? D.robots?.[0] : null;
    return v ? `<span class="tag st ${v.mision ? 'i' : v.estado?.includes('cargando') ? 'w' : 'ok'}">${C.esc(v.estado || '')} · ${Math.round(v.bat || 0)} %</span>` : ''; };
  function abrir(id) {
    if (!S) return;
    if (S.visor) { try { S.visor.destroy(); } catch (e) { console.warn(e); } S.visor = null; }
    S.env = id;
    S.el.querySelectorAll('[data-env]').forEach(b => { const on = b.dataset.env === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const body = S.el.querySelector('[data-x="body"]'); body.innerHTML = '';
    try {
      if (id === 'base') S.visor = C.panelInfraG4 ? C.panelInfraG4(body, 'base') : (body.innerHTML = '<div class="card empty">Entorno no disponible.</div>', null);
      else S.visor = C.panelG4 ? C.panelG4(body, id === 'corzo' ? 'corzo_r3' : 'hexa_agricola') : (body.innerHTML = '<div class="card empty">Entorno no disponible.</div>', null);
    } catch (e) { console.error(e); body.innerHTML = '<div class="card empty">No se pudo abrir el entorno 3D en este equipo.</div>'; }
  }
  C.register('vehiculos', {
    render(el, arg) {
      S = { el, env: null, visor: null };
      const a = String(arg || '').split('/')[0]; const id = ENVS.some(e => e[0] === a) ? a : ALIAS[a] || 'dron';
      el.innerHTML = `<h1 class="pg">Pastor aéreo y Corzo</h1>
        <div class="pgsub">La evolución robótica de CUEVA, para verla y manejarla: el Pastor aéreo recorre las parcelas desde el aire y el Corzo por tierra. Aquí puedes volar y conducir en un entorno de prueba; las rondas reales se preparan en <a href="#rutas">Rondas</a> y se siguen en el <a href="#gis/3d">mapa 3D</a>.</div>
        <div class="envs" id="vehEnv" role="group" aria-label="Entornos">${ENVS.map(([k, t, s, ic]) => `<button type="button" class="env" data-env="${k}" aria-pressed="false"><span class="ic">${C.svg(ic)}</span><span><b>${C.esc(t)}</b><small>${C.esc(s)}</small>${estado(k)}</span></button>`).join('')}</div>
        <div data-x="body"></div>`;
      el.querySelector('#vehEnv').onclick = e => { const b = e.target.closest('[data-env]'); if (!b || b.dataset.env === S.env) return; history.replaceState(null, '', '#vehiculos/' + b.dataset.env); abrir(b.dataset.env); };
      abrir(id);
    },
    destroy() { if (S && S.visor) { try { S.visor.destroy(); } catch (e) {   } } S = null; },
  });
})();
