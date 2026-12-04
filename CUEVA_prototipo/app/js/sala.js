'use strict';

C.histo = {buf: [], tick() { const D = C.db.data; if (this._l && Date.now() - this._l < 10000) return; this._l = Date.now();
 this.buf.push({t: Date.now(), a: Object.fromEntries(D.animales.filter(a => a.pos && a.estado !== 'baja').map(a => [a.id, [a.pos[0], a.pos[1]]])), v: Object.fromEntries([...D.drones, ...D.robots].filter(v => v.pos).map(v => [v.id, [v.pos[0], v.pos[1]]]))});
 if (this.buf.length > 360) this.buf.shift(); }};


(() => {
 const lv = n => { const s = String(n ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (['b', 'bad', 'alta', 'alto', 'critica', 'critico', 'urgente', 'grave', 'roja', 'rojo', '3', '4'].includes(s)) return 'b';
  if (['w', 'warn', 'media', 'medio', 'aviso', 'moderado', 'moderada', 'naranja', 'amarillo', '2'].includes(s)) return 'w';
  if (['ok', 'bien', 'verde'].includes(s)) return 'ok'; return 'i'; };
 const safe = f => { try { return f(); } catch (e) { console.error(e); return null; } };
 const ORD = {b: 0, w: 1, i: 2, ok: 3};
 C.hoy = {
  nivel: lv,
  ir(r) { if (!r) return; const h = '#' + String(r).replace(/^#/, ''); if (location.hash === h) C.render(); else location.hash = h; },
  cercas: () => typeof C.cercasResumen === 'function' ? safe(C.cercasResumen) : null,
  salud: () => typeof C.saludResumen === 'function' ? safe(C.saludResumen) : null,
  meteo() { const m = C.sim.meteo || {}, c = safe(() => C.clima?.now?.()) || {}; let ix = null, rz = [];
   ix = safe(() => C.clima?.indices ? C.clima.indices(c.temp != null ? c : null) : null); rz = safe(() => C.clima?.riesgos?.(48)) || [];
   const ith = ix ? Math.round(ix.ith ?? ix.thi ?? 0) : (C.ith ? Math.round(C.ith(m.temp, m.hr)) : null);
   return {temp: m.temp ?? c.temp, hr: m.hr ?? c.hr, viento: m.viento ?? c.viento ?? 0, racha: m.racha, lluvia: m.lluvia ?? c.lluvia ?? 0, real: !!m.real, tmax: c.dia?.tmax, tmin: c.dia?.tmin, ith, riesgos: rz, vuela: safe(() => C.vueloApto?.()) };
  },
  clips: () => C.clips?.resumen ? safe(() => C.clips.resumen()) : null,

  atencion() { const D = C.db.data, out = []; const S = this.salud(), K = this.cercas();
   (S?.alertas || []).filter(a => a.tipo !== 'bateria').forEach(a => out.push({src: 'salud', ic: a.tipo === 'sinSenal' ? 'sinsenal' : a.tipo === 'bateria' || a.tipo === 'clipCaido' ? 'clip' : a.tipo === 'preparto' ? 'parto' : 'salud', n: lv(a.nivel), t: a.texto || a.tipo || 'Aviso de salud', m: [a.nombre, C.saludAlg?.TIPOS?.[a.tipo] || a.tipo].filter(Boolean).join(' · '), ruta: a.ruta || 'salud', t0: a.desde ? new Date(a.desde).toISOString() : ''}));
   (K?.avisos || []).forEach(a => { const t = String(a.tipo || '').toLowerCase(); out.push({src: 'cercas', ic: /agua|bebed|abrev/.test(t) ? 'agua' : /puert|cancill/.test(t) ? 'puerta' : /geocerca/.test(t) ? 'prado' : /punto/.test(t) ? 'orbita' : 'cercas', n: lv(a.nivel), t: a.texto || 'Aviso de prados', m: {geocerca: 'Fuera de su prado', agua: 'Agua', puerta: 'Porteras', punto: 'Equipos de campo', prado: 'Rotación'}[a.tipo] || 'Prados y agua', ruta: a.ruta || 'cercas'}); });
   (C.clips?.avisos ? safe(() => C.clips.avisos()) || [] : []).filter(a => !String(a.key).startsWith('clipcrotal_')).forEach(a => out.push({src: 'clips', ic: 'clip', n: lv(a.nivel), t: a.texto, m: 'Clips CUEVA', ruta: a.ruta || 'equipos/clips'}));

   (D.alertas || []).filter(a => a.estado !== 'resuelta' && !/^(sal|cer|geo|agu)_/.test(String(a.key || ''))).forEach(a => out.push({src: 'aviso', ic: 'alerta', n: a.sev === 'b' ? 'b' : 'w', t: a.txt, m: `${C.ago(a.t)}${a.estado === 'reconocida' ? ' · reconocido' : ''}`, al: a.id, t0: a.t}));
   const lim = C.addDays(C.today(), 7);
   (D.tramites || []).filter(t => t.vence && !['Presentado', 'Archivado', 'Cerrado', 'Resuelto'].includes(t.estado) && t.vence <= lim).forEach(t => out.push({src: 'tramite', ic: 'tramites', n: t.vence < C.today() ? 'b' : 'w', t: t.titulo || 'Trámite', m: `${t.vence < C.today() ? 'venció' : 'vence'} el ${C.d(t.vence)} · ${t.estado || ''}`, ruta: 'tramites'}));
   safe(() => (this.meteo().riesgos || []).filter(r => (r.nivel || 0) >= 2).slice(0, 2).forEach(r => out.push({src: 'clima', ic: 'clima', n: r.nivel >= 3 ? 'b' : 'w', t: r.titulo || 'Riesgo de clima', m: `próximas 48 h${r.etiqueta ? ' · ' + r.etiqueta : ''}`, ruta: 'clima/riesgos'})));
   return out.sort((a, b) => ORD[a.n] - ORD[b.n] || String(b.t0 || '').localeCompare(String(a.t0 || ''))); },
  kpis() { const S = this.salud(), K = this.cercas(), Q = this.clips(), D = C.db.data, out = [];
   const nd = (k, l, ic, go, txt) => out.push({k, l, ic, go, v: '—', s: txt, st: 'm', nd: true});
   if (K) { const tot = +K.animales || 0, loc = +K.localizados || 0;
    out.push({k: 'localizados', l: 'Animales localizados', ic: 'activos', go: 'cercas/localizacion', v: `${loc}/${tot}`, s: tot - loc ? `${tot - loc} sin posición reciente` : 'todo el rebaño con señal', st: loc >= tot ? 'ok' : loc >= tot * .95 ? 'i' : 'w', pct: tot ? loc / tot * 100 : null});
    const fu = +K.fueraDePrado || 0; out.push({k: 'fuera', l: 'Fuera de su prado', ic: 'prado', go: 'cercas', v: fu, s: fu ? 'ir a devolverlos' : 'todos dentro de su geocerca', st: fu ? 'b' : 'ok'});
   } else { nd('localizados', 'Animales localizados', 'activos', 'cercas', 'pendiente de conectar'); nd('fuera', 'Fuera de su prado', 'prado', 'cercas', 'pendiente de conectar'); }
   if (S) { const al = (S.alertas || []).filter(a => !['bateria', 'sinSenal', 'clipCaido'].includes(a.tipo)), crit = al.filter(a => lv(a.nivel) === 'b').length, inf = al.filter(a => lv(a.nivel) === 'i').length;
    out.push({k: 'alertas', l: 'Avisos de salud', ic: 'salud', go: 'salud/avisos', v: al.length, s: al.length ? (crit ? `${crit} urgentes` : inf === al.length ? 'celos y avisos leves' : 'para revisar hoy') : 'rebaño sin avisos', st: crit ? 'b' : al.length - inf ? 'w' : al.length ? 'i' : 'ok'});
    const sd = (+S.sinSenal || 0) + (+S.clipCaido || 0); out.push({k: 'sinsenal', l: 'Sin señal', ic: 'sinsenal', go: 'salud/avisos', v: sd, s: sd ? `${S.sinSenal || 0} sin señal${S.clipCaido ? ` · ${S.clipCaido} clip suelto` : ''}` : `${S.conClip ?? '—'} de ${S.animales ?? '—'} con clip`, st: sd ? 'w' : 'ok'});
   } else { nd('alertas', 'Avisos de salud', 'salud', 'salud', 'pendiente de conectar'); nd('sinsenal', 'Sin señal', 'sinsenal', 'salud', 'pendiente de conectar'); }
   if (Q) { const bb = Q.bateriaBaja.filter(b => b.estado === 'en_animal'), cr = bb.filter(b => b.pct < (C.clips.CFG?.critica ?? 8)).length;
    out.push({k: 'bateria', l: 'Clips con batería baja', ic: 'clip', go: 'equipos/clips', v: bb.length, s: bb.length ? (cr ? `${cr} casi sin batería` : 'cambiar en el próximo manejo') : `batería media ${Q.bateriaMedia != null ? Math.round(Q.bateriaMedia) + ' %' : '—'}`, st: cr ? 'w' : bb.length ? 'i' : 'ok'});
    const ar = Q.aRetirar, prox = ar[0], dd = prox ? C.daysBetween(C.today(), prox.fecha) : null, grp = prox ? ar.filter(x => x.fecha === prox.fecha).length : 0;
    out.push({k: 'retirar', l: 'Clips a retirar', ic: 'clip', go: 'equipos/clips', v: ar.length, s: prox ? `${grp} ${grp === 1 ? 'sale' : 'salen'} ${C.clips.cuando ? C.clips.cuando(prox.fecha) : C.d(prox.fecha)}` : 'ninguna salida prevista', st: prox && dd <= 1 ? 'w' : ar.length ? 'i' : 'ok'});
   } else { nd('bateria', 'Clips con batería baja', 'clip', 'equipos', 'pendiente de conectar'); nd('retirar', 'Clips a retirar', 'clip', 'equipos', 'pendiente de conectar'); }
   if (K) { const bb = (K.bebederos || []).filter(b => b && b.nivel != null), mn = bb.length ? bb.reduce((a, b) => +b.nivel < +a.nivel ? b : a) : null, mal = bb.filter(b => b.estado !== 'ok').length;
    out.push({k: 'bebederos', l: 'Bebederos', ic: 'agua', go: 'cercas/agua', v: mn ? `${Math.round(mn.nivel)} %` : '—', s: mn ? (mal ? `${mal} con problema · el más bajo: ${mn.nombre.replace('Bebedero · ', '')}` : `el más bajo: ${mn.nombre.replace('Bebedero · ', '')}`) : 'sin lecturas', st: !mn ? 'm' : mn.nivel < 25 || mal ? 'b' : mn.nivel < 50 ? 'w' : 'ok', pct: mn ? +mn.nivel : null});
    const pa = +K.puertasAbiertas || 0; out.push({k: 'puertas', l: 'Porteras abiertas', ic: 'puerta', go: 'cercas', v: pa, s: pa ? 'revisa si deben estarlo' : 'todas cerradas', st: pa ? 'w' : 'ok'});
    const nn = K.neuronas || [], orb = nn.filter(n => n.tipo === 'orbita'), okO = orb.filter(n => n.estado === 'ok').length, malT = nn.filter(n => n.tipo === 'titan' && n.estado !== 'ok').length;
    out.push({k: 'neuronas', l: 'Neuronas Órbita', ic: 'orbita', go: 'equipos', v: `${okO}/${orb.length}`, s: okO < orb.length ? `${orb.length - okO} sin señal` : `con señal${malT ? ` · ${malT} Titán con aviso` : ` · ${nn.length - orb.length} puntos Titán bien`}`, st: okO < orb.length ? 'b' : malT ? 'w' : 'ok'});
   } else { nd('bebederos', 'Bebederos', 'agua', 'cercas', 'pendiente de conectar'); nd('puertas', 'Porteras abiertas', 'puerta', 'cercas', 'pendiente de conectar'); nd('neuronas', 'Neuronas Órbita', 'orbita', 'equipos', 'pendiente de conectar'); }
   const tr = (D.tramites || []).filter(t => !['Presentado', 'Archivado'].includes(t.estado)), venc = tr.filter(t => t.vence && t.vence < C.today()).length;
   out.push({k: 'tramites', l: 'Trámites en curso', ic: 'tramites', go: 'tramites', v: tr.length, s: venc ? `${venc} fuera de plazo` : 'en plazo', st: venc ? 'b' : 'ok'});
   return out; },
 };
})();

C.register('sala', {
 render(el, arg) { this.tab = arg === 'control' ? 'control' : 'resumen'; el.className = this.tab === 'control' ? 'full hoy-ctl' : '';
  const bar = `<div class="hoy-bar"><div class="seg" id="hoyTabs" role="tablist" aria-label="Vista"><button data-ht="resumen" role="tab" class="${this.tab === 'resumen' ? 'on' : ''}" aria-selected="${this.tab === 'resumen'}">Resumen del día</button><button data-ht="sala" role="tab" class="${this.tab === 'control' ? 'on' : ''}" aria-selected="${this.tab === 'control'}">Sala de control</button></div><span class="sp"></span><span class="small muted" id="hoyUpd"></span></div>`;
  if (this.tab === 'control') { el.innerHTML = bar + '<div id="hoySala"></div>'; this.control(C.$('#hoySala')); }
  else { el.innerHTML = bar + '<div class="hoy" id="hoyRes"></div>'; this.resumen(C.$('#hoyRes')); }
  C.$('#hoyTabs').onclick = e => { const b = e.target.closest('[data-ht]'); if (!b) return; if (b.dataset.ht === 'sala') C.go('sala', 'control'); else C.go('sala'); }; },


 resumen(host) { const D = C.db.data, H = C.hoy;
  const h = new Date().getHours(), saludo = h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  const fecha = new Date().toLocaleDateString('es-ES', {weekday: 'long', day: 'numeric', month: 'long'});
  host.innerHTML = `<section class="hoy-hero" id="hoyHero" aria-label="El tiempo y el resumen de hoy"><div><h1 class="pg">${saludo} · hoy en la finca</h1><div class="fecha">${C.esc(fecha)} · ${C.esc(D.explotacion?.municipio || '')}</div><div class="frase" id="hoyFrase"></div></div><div class="wx" id="hoyWx"></div></section>
   <section class="hoy-kpis" id="hoyKpis" aria-label="Indicadores de hoy"></section>
   <div class="hoy-cols"><section class="card" aria-labelledby="hAt"><h3 id="hAt">Lo que requiere tu atención<span class="sp"></span><span class="tag" id="hoyNat">0</span></h3><div class="att" id="hoyAtencion"></div></section>
    <div class="grid" style="align-content:start"><section class="card" aria-labelledby="hQl"><h3 id="hQl">Accesos rápidos</h3><div class="ql" id="hoyLinks"></div></section>
     <section class="card" aria-labelledby="hZn"><h3 id="hZn">Dónde está el ganado</h3><div class="zn" id="hoyZn"></div></section>
     <section class="card" aria-labelledby="hRb"><h3 id="hRb">Robótica hoy<span class="sp"></span><a class="btn s" href="#vehiculos">Entornos</a></h3><div id="hoyRb"></div></section></div></div>`;
  const ql = [['cercas', 'Prados y localización', 'dónde está cada animal, agua, porteras', 'prado'], ['salud', 'Salud del rebaño', 'caídos, actividad, partos, celos', 'salud'], ['equipos', 'Equipos y cobertura', 'clips, Órbitas, ampliaciones', 'orbita'], ['trazabilidad', 'Pastoreo y certificados', 'días de pasto, sellos', 'traza'],
   ['gis', 'Mapa de la finca', 'plano, 3D, relieve', 'gis'], ['monitor', 'Avisos', 'todo lo que ha pasado', 'monitor'], ['clima', 'Clima y bienestar', 'calor, frío, pasto', 'clima'], ['activos', 'Animales', 'fichas y crotales', 'activos']].filter(([id]) => C.mods[id]);
  C.$('#hoyLinks').innerHTML = ql.map(([id, t, s, ic]) => `<a href="#${id}"><span class="ic">${C.svg(ic)}</span><span>${C.esc(t)}<small>${C.esc(s)}</small></span></a>`).join('');
  C.$('#hoyKpis').onclick = e => { const k = e.target.closest('[data-go]'); if (k) H.ir(k.dataset.go); };
  C.$('#hoyAtencion').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const it = this._at?.[+b.dataset.i]; if (!it) return; if (it.al) C.select('alerta', it.al); else H.ir(it.ruta); };
  C.$('#hoyZn').onclick = e => { const z = e.target.closest('[data-z]'); if (z) C.select('zona', z.dataset.z); };
  C.$('#hoyRb').onclick = e => { const v = e.target.closest('[data-v]'); if (v) C.select(v.dataset.t, v.dataset.v); };
  const sig = {}; const put = (id, key, html) => { if (sig[id] === key) return false; sig[id] = key; C.$('#' + id).innerHTML = html; return true; };
  const draw = () => { if (!host.isConnected) return;

   const M = H.meteo(); const lluvia = +M.lluvia > 0, hh = new Date().getHours(), noche = hh < 7 || hh > 20;
   const cielo = lluvia ? 'lluvia' : (M.hr > 90 ? 'nube' : noche ? 'luna' : 'sol');
   const svgW = {sol: '<circle cx="24" cy="24" r="9" style="fill:var(--hay)"/><g style="stroke:var(--hay);stroke-width:2.4;stroke-linecap:round"><path d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M11.3 36.7l2.8-2.8M33.9 14.1l2.8-2.8"/></g>',
    luna: '<path d="M30 8a15 15 0 1 0 10 25A12 12 0 0 1 30 8z" style="fill:var(--sky)"/>', nube: '<circle cx="18" cy="18" r="7" style="fill:var(--hay)"/><path d="M14 38a8 8 0 0 1-.6-16 11 11 0 0 1 21-2.4A8 8 0 0 1 35 38z" style="fill:var(--panel);stroke:var(--mute);stroke-width:2"/>',
    lluvia: '<path d="M14 30a8 8 0 0 1-.6-16 11 11 0 0 1 21-2.4A8 8 0 0 1 35 30z" style="fill:var(--panel);stroke:var(--mute);stroke-width:2"/><g style="stroke:var(--sky);stroke-width:2.4;stroke-linecap:round"><path d="M17 35l-2 5M25 35l-2 5M33 35l-2 5"/></g>'}[cielo];
   const ithS = M.ith == null ? '' : M.ith >= 72 ? 'b' : M.ith >= 68 ? 'w' : 'ok', vS = M.viento > 10 ? 'b' : M.viento > 7 ? 'w' : 'ok';
   const rz = (M.riesgos || [])[0];
   put('hoyWx', [Math.round(M.temp * 2), Math.round(M.viento), lluvia, M.ith, M.vuela, cielo, rz?.titulo].join('|'), `<div class="w0"><svg viewBox="0 0 48 48" aria-hidden="true">${svgW}</svg><div><div class="t">${C.fmt(M.temp, 1)} °C</div><div class="s">${M.tmin != null ? `mín. ${C.fmt(M.tmin, 0)} · máx. ${C.fmt(M.tmax, 0)} °C · ` : ''}humedad ${C.fmt(M.hr, 0)} %</div></div></div>
    <div class="wc ${vS}"><b>${C.fmt(M.viento, 1)} m/s</b><span>viento${M.racha ? ` · rachas ${C.fmt(M.racha, 0)}` : ''}</span></div>
    <div class="wc ${lluvia ? 'i' : 'ok'}"><b>${lluvia ? C.fmt(M.lluvia, 1) + ' mm/h' : 'Seco'}</b><span>${lluvia ? 'lloviendo ahora' : 'sin lluvia'}</span></div>
    ${M.ith != null ? `<div class="wc ${ithS}"><b>${ithS === 'ok' ? 'Confort' : ithS === 'w' ? 'Calor leve' : 'Estrés por calor'}</b><span>índice ITH ${M.ith}</span></div>` : ''}
    ${M.vuela != null ? `<div class="wc ${M.vuela ? 'ok' : 'w'}"><b>${M.vuela ? 'Se puede volar' : 'Mejor no volar'}</b><span>Pastor aéreo</span></div>` : ''}
    ${rz ? `<div class="wc ${rz.nivel >= 3 ? 'b' : rz.nivel >= 2 ? 'w' : 'i'}"><b>${C.esc(rz.titulo || 'Riesgo')}</b><span>próximas 48 h</span></div>` : ''}`);

   const K = H.kpis();
   put('hoyKpis', JSON.stringify(K.map(k => [k.v, k.s, k.st, Math.round(k.pct ?? -1)])), K.map((k, i) => `<button type="button" class="kc ${k.nd ? 'nd' : ''}" data-kpi="${k.k}" data-s="${k.st}" ${k.nd ? '' : `data-go="${k.go}"`} style="--i:${i}" ${k.nd ? 'aria-disabled="true"' : ''}><span class="ki">${C.svg(k.ic)}</span><span class="v">${C.esc(k.v)}</span><span class="l">${C.esc(k.l)}</span><span class="s">${C.esc(k.s)}</span>${k.pct != null ? `<span class="mt"><i style="width:${C.clamp(k.pct, 0, 100)}%;background:var(--${k.st === 'b' ? 'bad' : k.st === 'w' ? 'warn' : 'ok'})"></i></span>` : ''}</button>`).join(''));

   const A = H.atencion(); this._at = A.slice(0, 14); C.$('#hoyNat').textContent = A.length; C.$('#hoyNat').className = 'tag ' + (A.some(a => a.n === 'b') ? 'b' : A.length ? 'w' : 'ok');
   const nb = A.filter(a => a.n === 'b').length;
   put('hoyFrase', A.length + ':' + nb, A.length ? `${nb ? `<b>${nb} ${nb === 1 ? 'asunto urgente' : 'asuntos urgentes'}</b> y ` : ''}${A.length - nb} ${A.length - nb === 1 ? 'cosa' : 'cosas'} para revisar hoy. Empieza por la lista de abajo.` : 'Todo en orden por ahora: el rebaño está en sus prados y ni el agua ni la salud piden nada. Buen día de campo.');
   put('hoyAtencion', JSON.stringify(this._at.map(a => [a.t, a.m, a.n])), this._at.length ? this._at.map((a, i) => `<div class="at ${a.n}" style="--i:${i}"><span class="ai">${C.svg(a.ic)}</span><span class="tx">${C.esc(a.t)}</span><span class="btn s" role="button" tabindex="0" data-i="${i}">Ver ${C.svg('flecha')}</span><span class="mt">${C.esc(a.m)}</span></div>`).join('') + (A.length > this._at.length ? `<a class="btn s" href="#monitor" style="align-self:flex-start">Ver los ${A.length} avisos</a>` : '')
    : `<div class="fin">${C.svg('ok')}<div><b>Nada urgente hoy.</b><div class="small muted">Si aparece algo en los prados, el agua, la salud, los clips o los papeles, saldrá aquí.</div></div></div>`);

   const K2 = H.cercas(); let oc = (K2?.ocupacion || []).map(o => ({id: o.zona, n: o.nombre, a: +o.animales || 0}));
   if (!oc.length) oc = D.zonas.filter(z => z.tipo === 'Prado / pasto').map(z => ({id: z.id, n: z.nombre, a: D.animales.filter(a => a.zona === z.id && a.estado !== 'baja').length}));
   const mx = Math.max(1, ...oc.map(o => o.a));
   put('hoyZn', JSON.stringify(oc), oc.length ? oc.sort((a, b) => b.a - a.a).map(o => `<div class="z" data-z="${C.esc(o.id)}" style="cursor:pointer"><span>${C.esc(o.n)}</span><b>${o.a}</b><div class="meter"><i style="width:${o.a / mx * 100}%;background:var(--brand2)"></i></div></div>`).join('') : '<div class="empty">Sin datos</div>');

   const rb = [...D.drones.map(v => ['dron', v]), ...D.robots.map(v => ['robot', v])];
   put('hoyRb', JSON.stringify(rb.map(([, v]) => [v.estado, Math.round(v.bat), !!v.mision])), rb.map(([t, v]) => `<div class="flt" data-t="${t}" data-v="${v.id}"><span class="ico">${C.svg(t === 'dron' ? 'dron' : 'corzo')}</span><span class="n">${C.esc(v.nombre)}</span><span class="tag ${v.mision ? 'i' : v.estado?.includes('cargando') ? 'w' : 'ok'}">${C.esc(v.estado)}</span><div class="s">batería ${Math.round(v.bat)} %<div class="meter" style="margin-top:4px"><i style="width:${v.bat}%;background:${v.bat < 30 ? 'var(--bad)' : v.bat < 60 ? 'var(--warn)' : 'var(--ok)'}"></i></div></div></div>`).join(''));
   const u = C.$('#hoyUpd'); if (u) u.textContent = 'Actualizado ' + new Date().toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'});
  };
  draw(); setTimeout(() => host.classList.add('quiet'), 1200); this._h = draw; C.bus.on('tick', draw); C.bus.on('data', draw);
  C.$('#hoyAtencion').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-i]')) { e.preventDefault(); e.target.click(); } };
 },


 control(host) { const D = C.db.data; this.mode ||= 'split';
  host.innerHTML = `<div class="sala">
   <section class="kp" id="kp"></section>
   <section class="tree"><div class="ph"><div class="seg" id="tsg"><button data-t="arbol" class="on">Explotación</button><button data-t="capas">Capas</button></div><span class="sp"></span></div><div class="pb" id="tb"></div></section>
   <section class="view"><div class="ph"><div class="seg" id="vsg"><button data-v="2d">Plano</button><button data-v="3d">3D</button><button data-v="split">Dividida</button></div><span class="sp"></span>
     <div class="seg" id="ovl"><button data-o="orto" class="on">Foto aérea</button><button data-o="pendientes">Pendiente</button><button data-o="transit_ruedas">Paso del Corzo</button><button data-o="cobertura_dron40">Cobertura</button></div>
     <button class="btn s" id="bFol" title="Seguir al Pastor aéreo">Seguir al dron</button></div>
    <div style="position:relative;flex:1;display:flex;min-height:0"><div id="v2d" style="position:relative;flex:1;min-width:0"></div><div id="v3d" style="position:relative;flex:1;min-width:0;border-left:1px solid var(--line)"></div>
     <div class="timeline" id="tl"><span title="Repetición">⟲</span><input type="range" id="rp" min="0" max="0" value="0" aria-label="Repetición de la última hora"><span id="rpt" class="mono">en vivo</span><button class="btn s" id="rpl">En vivo</button></div>
     <div class="coords" id="crd">—</div></div></section>
   <section class="side"><div class="ph">Avisos y qué hacer<span class="sp"></span><span id="alc" class="tag b">0</span></div><div class="pb" id="aq" style="flex:1.4"></div>
    <div class="ph">Robots y referenciadores</div><div class="pb" id="fl" style="flex:1"></div></section>
   <section class="cams"><div class="ph">Cámaras<span class="sp"></span><span class="small" style="text-transform:none;letter-spacing:0">clic = ampliar · el dron ve en térmica</span></div><div class="cw" id="cw"></div></section></div>`;
  const dot = c => `<span class="dot ${c}"></span>`;

  const tb = C.$('#tb'); const drawTree = () => { const zs = D.zonas; const veh = [...D.drones.map(v => ['dron', v]), ...D.robots.map(v => ['robot', v])];
   tb.innerHTML = `<div class="tr"><details open><summary><span class="sw" style="background:var(--live)"></span><b>${C.esc(D.explotacion.nombre)}</b><span class="cnt">${C.fmt(D.explotacion.superficie_ha, 2)} ha</span></summary>
    ${zs.map(z => { const an = D.animales.filter(a => a.zona === z.id && a.estado !== 'baja'); return `<details><summary data-sel="zona:${z.id}"><span class="sw" style="background:${z.color}"></span>${C.esc(z.nombre)}<span class="cnt">${an.length}</span></summary>
      ${an.map(a => `<div class="it ${C.sel?.id === a.id ? 'sel' : ''}" data-sel="animal:${a.id}">${dot(a.huido ? 'b' : a.inmovil ? 'w' : 'm')} ${C.esc(a.nombre || 'Sin nombre')}<span class="m">${C.esc((a.crotal || '—').slice(-6))}</span></div>`).join('')}
      ${D.pasos.filter(p => p.hacia === z.id).map(p => `<div class="it" data-sel="paso:${p.id}">${dot('i')} ${C.esc(p.prc?.id || p.nombre || 'Paso')}<span class="m">${p.cruces || 0} pasos</span></div>`).join('')}</details>`; }).join('')}
    <details open><summary>Robots<span class="cnt">${veh.length}</span></summary>${veh.map(([t, v]) => `<div class="it" data-sel="${t}:${v.id}">${dot(v.mision ? 'i' : 'ok')} ${C.esc(v.nombre)}<span class="m">${Math.round(v.bat)} %</span></div>`).join('')}</details>
    <details><summary>Nodos de campo<span class="cnt">${D.neuronas.length}</span></summary>${D.neuronas.map(n => `<div class="it" data-sel="neurona:${n.id}">${dot((Date.now() - new Date(n.latido || 0)) < 72e5 ? 'ok' : 'b')} ${C.esc(n.nombre)}</div>`).join('')}</details>
    <details><summary>Cámaras<span class="cnt">${(D.camaras || []).length}</span></summary>${(D.camaras || []).map(c => `<div class="it" data-cam="${c.id}">${dot('m')} ${C.esc(c.nombre)}</div>`).join('')}</details></details></div>`; };
  tb.onclick = e => { const s = e.target.closest('[data-sel]'); if (s) { const [t, id] = s.dataset.sel.split(':'); C.select(t, id); e.preventDefault(); } const c = e.target.closest('[data-cam]'); if (c) this.setCam(0, c.dataset.cam); };
  C.$('#tsg').onclick = e => { const b = e.target.closest('button'); if (!b) return; C.$$('#tsg button').forEach(x => x.classList.toggle('on', x === b)); if (b.dataset.t === 'capas') C.layerPanel(tb, this.gm, (k, on) => { if (k?.startsWith('cobertura') || k?.startsWith('transit') || k === 'pendientes') C.World.setOverlay(on ? k : null); if (k === 'enlaces') C.World.layer('links', on); }); else drawTree(); };
  drawTree();

  const setMode = m => { this.mode = m; C.$$('#vsg button').forEach(b => b.classList.toggle('on', b.dataset.v === m)); C.$('#v2d').style.display = m === '3d' ? 'none' : ''; C.$('#v3d').style.display = m === '2d' ? 'none' : ''; C.$('#tl').style.display = m === '3d' ? 'none' : ''; };
  C.$('#vsg').onclick = e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.v); };
  setMode(this.mode); this.gm = C.GisMap(C.$('#v2d'), {coords: C.$('#crd')}); this.w3 = C.World.attach(C.$('#v3d'), {r: 1500});
  C.$('#ovl').onclick = e => { const b = e.target.closest('button'); if (!b) return; C.$$('#ovl button').forEach(x => x.classList.toggle('on', x === b)); C.World.setOverlay(b.dataset.o);
   ['pendientes', 'transit_ruedas', 'transit_oruga', 'cobertura_dron40'].forEach(k => C.gisState[k] = k === b.dataset.o); this.gm.apply(); };
  C.$('#bFol').onclick = () => { this.w3.follow(D.drones[0].id); if (this.mode === '2d') setMode('split'); };
  this._sel = s => { this.w3?.focus(s.type, s.id); if (C.$('#tsg button.on')?.dataset.t === 'arbol') drawTree(); }; C.bus.on('select', this._sel);

  const rp = C.$('#rp'); rp.oninput = () => { const Hb = C.histo.buf; if (!Hb.length) return; const i = +rp.value; if (i >= Hb.length - 1) return live(); const s = Hb[i]; C.replayT = s.t; C.$('#rpt').textContent = new Date(s.t).toLocaleTimeString('es-ES');
   const g = this.gm.ghost; g.clearLayers(); Object.entries(s.a).forEach(([id, p]) => L.circleMarker([p[1], p[0]], {radius: 4, color: '#1f8a70', weight: 1, fillColor: '#4fd1b0', fillOpacity: .9}).bindTooltip(C.db.get('animales', id)?.nombre || id).addTo(g));
   Object.entries(s.v).forEach(([id, p]) => L.circleMarker([p[1], p[0]], {radius: 7, color: '#d98a3a', weight: 2, fillOpacity: 0}).bindTooltip(C.db.get('drones', id)?.nombre || C.db.get('robots', id)?.nombre || id).addTo(g)); this.gm.lay.animales.remove(); this.gm.lay.vehiculos.remove(); };
  const live = () => { C.replayT = null; this.gm.ghost.clearLayers(); C.$('#rpt').textContent = 'en vivo'; rp.value = rp.max; this.gm.apply(); }; C.$('#rpl').onclick = live;

  const kp = C.$('#kp'), aq = C.$('#aq'), fl = C.$('#fl');
  const draw = () => { const act = D.animales.filter(a => a.estado !== 'baja'); const leid = act.filter(a => (a.ultima_lectura && Date.now() - new Date(a.ultima_lectura.t) < 864e5) || (a.visto && Date.now() - new Date(a.visto.t) < 864e5) || !!C.clipVisto?.(a)).length;
   const al = D.alertas.filter(a => a.estado !== 'resuelta'); const crit = al.filter(a => a.sev === 'b').length; const m = C.sim.meteo; const vuela = C.vueloApto();
   const prc = C.ref.prcs(); const tr = (D.tramites || []).filter(t => !['Presentado', 'Archivado'].includes(t.estado)); const venc = tr.filter(t => t.vence && t.vence < C.today()).length;
   const bats = D.neuronas.filter(n => n.bat != null).map(n => n.bat), minBat = bats.length ? Math.min(...bats) : null;
   const cov = Object.values(window.CUEVA_T2?.radio?.por_parcela || {}), covPct = C.ref.relesOperativos() ? 100 : cov.length ? Math.round(cov.reduce((s, x) => s + x.dron40.despejado_pct, 0) / cov.length) : null;
   const K = [['animales', `${leid}/${act.length}`, 'Animales con señal en 24 h', `${act.filter(a => a.huido).length} fuera de su prado · ${act.filter(a => a.inmovil).length} quietos`, 'activos'],
    ['al', `${crit} · ${al.length - crit}`, 'Avisos urgentes · otros', `${al.filter(a => a.estado === 'reconocida').length} reconocidos`, 'monitor'],
    ['flota', `${[...D.drones, ...D.robots].filter(v => v.mision).length}/${D.drones.length + D.robots.length}`, 'Robots en ronda', D.drones[0] ? `${D.drones[0].nombre} ${Math.round(D.drones[0].bat)} %` : '', 'rutas'],
    ['vuelo', vuela ? 'Sí' : 'No', '¿Se puede volar?', `viento ${m.viento.toFixed(1)} m/s · rachas ${m.racha.toFixed(1)}`, 'clima/vuelo'],
    ['prc', `${prc.filter(p => p.prc.estado === 'Operativo').length}/${prc.length}`, 'Referenciadores de paso', C.ref.relesOperativos() ? 'relés funcionando' : 'relés propuestos', 'gis/radio'],
    ['rad', covPct == null ? '—' : covPct + ' %', 'Cobertura radio del dron', 'sobre las parcelas', 'gis/radio'],
    ['tra', `${tr.length}`, 'Trámites abiertos', venc ? `${venc} fuera de plazo` : 'en plazo', 'tramites'], ['espera', C.enEspera ? C.enEspera().length : '—', 'Animales en espera', 'plazo de supresión', 'sanidad'],
    ['ener', minBat == null ? '—' : Math.round(minBat) + ' %', 'Energía más baja de equipos', 'neuronas y sensores de campo', 'equipos']];
   try { if (C.clima?.indices) { const ix = C.clima.indices(C.clima.now()); const rz = (C.clima.riesgos?.(48) || [])[0];
     K.splice(4, 0, ['cli', `ITH ${Math.round(ix.ith ?? ix.thi ?? 0)}`, 'Confort del ganado · 48 h', rz ? `${rz.titulo || rz.id} · ${rz.etiqueta || rz.nivel}` : 'sin riesgos en 48 h', 'clima/riesgos', rz ? (rz.nivel >= 3 ? 'b' : rz.nivel >= 2 ? 'w' : '') : '']); } } catch (e) { console.error('kpi clima', e); }
   try { (C.alim?.kpis?.() || []).slice(0, 3).forEach(a => K.push([a.k, a.v, a.l, a.s || '', a.go || 'alimentacion', a.sev])); } catch (e) { console.error('kpi alim', e); }
   kp.innerHTML = K.map(([k, v, l, s, go, sev]) => `<div class="k" data-go="${go}"><div class="v" style="${k === 'al' && crit ? 'color:var(--bad)' : k === 'vuelo' ? `color:${vuela ? 'var(--ok)' : 'var(--bad)'}` : sev === 'b' ? 'color:var(--bad)' : sev === 'w' ? 'color:var(--warn)' : ''}">${v}</div><div class="l">${l}</div><div class="s">${C.esc(s)}</div></div>`).join('');
   C.$('#alc').textContent = al.length;
   aq.innerHTML = `<div class="aq">${al.slice(0, 30).map(a => { const sop = C.SOP[a.key?.split('_')[0]] || C.SOP.def; return `<div class="al ${a.sev === 'b' ? 'b' : ''} ${a.estado === 'reconocida' ? 'ack' : ''}" data-al="${a.id}"><div class="t">${C.esc(a.txt)}</div><div class="m"><span>${C.ago(a.t)}</span><span>${C.esc(sop.titulo)}</span>${a.asignada ? `<span>${C.esc(a.asignada)}</span>` : ''}</div>
     <div class="acts">${a.estado === 'abierta' ? '<button class="btn s" data-x="ack">Reconocer</button>' : ''}${sop.acc.includes('arreo') ? '<button class="btn s p" data-x="arreo">Arreo con dron</button>' : ''}${sop.acc.includes('robot') ? '<button class="btn s" data-x="robot">Enviar Corzo</button>' : ''}${sop.acc.includes('reboot') ? '<button class="btn s" data-x="reboot">Reiniciar</button>' : ''}${sop.acc.includes('localizar') ? '<button class="btn s" data-x="loc">Localizar</button>' : ''}<button class="btn s" data-x="ok">Resolver</button></div></div>`; }).join('') || '<div class="empty">Sin avisos</div>'}</div>`;
   fl.innerHTML = [...D.drones.map(v => ['dron', v, 'dron']), ...D.robots.map(v => ['robot', v, 'corzo'])].map(([t, v, ic]) => `<div class="flt" data-sel="${t}:${v.id}"><span class="ico">${C.svg(ic)}</span><span class="n">${C.esc(v.nombre)}</span><span class="tag ${v.mision ? 'i' : v.estado?.includes('cargando') ? 'w' : 'ok'}">${C.esc(v.estado)}</span>
     <div class="s">${Math.round(v.bat)} % · posición ±${C.fmt(v.loc?.err_m || 0, 2)} m<div class="meter" style="margin-top:4px"><i style="width:${v.bat}%;background:${v.bat < 30 ? 'var(--bad)' : v.bat < 60 ? 'var(--warn)' : 'var(--ok)'}"></i></div></div></div>`).join('') +
    `<div class="small muted" style="margin-top:6px">${prc.map(p => `<span class="tag ${p.prc.estado === 'Operativo' ? 'ok' : 'w'}" style="margin:2px">${C.esc(p.prc.id)}</span>`).join('')}</div>`;
   const Hb = C.histo.buf; rp.max = Math.max(0, Hb.length - 1); if (!C.replayT) rp.value = rp.max; };
  kp.onclick = e => { const k = e.target.closest('[data-go]'); if (k) C.hoy.ir(k.dataset.go); };
  fl.onclick = e => { const s = e.target.closest('[data-sel]'); if (s) { const [t, id] = s.dataset.sel.split(':'); C.select(t, id); } };
  aq.onclick = e => { const card = e.target.closest('[data-al]'); if (!card) return; const a = D.alertas.find(x => x.id === card.dataset.al); const x = e.target.closest('[data-x]')?.dataset.x;
   if (!x) return C.select('alerta', a.id); const an = C.db.get('animales', a.ref);
   if (x === 'ack') { a.estado = 'reconocida'; a.asignada = D.sesion?.usuario; }
   if (x === 'ok') { a.estado = 'resuelta'; a.cerrada = C.now(); }
   if (x === 'arreo' && an) { const m = C.planner.point(an.pos, 'Arreo · ' + an.nombre, 'Arreo'); C.sim.launch(D.drones[0].id, m.id); a.estado = 'reconocida'; }
   if (x === 'robot' && an) { C.ref.sendRobotTo(an.pos, an); a.estado = 'reconocida'; }
   if (x === 'loc' && an) { const m = C.planner.point(an.pos, 'Localizar ' + an.nombre); C.sim.launch(D.drones[0].id, m.id); }
   if (x === 'reboot') { const n = C.db.get('neuronas', a.ref); if (n) { n.offline = false; n.latido = C.now(); } }
   C.audit('alerta ' + x, 'alertas', a.id); C.db.touch(); draw(); };
  draw(); this._h = draw; C.bus.on('tick', draw);

  const cw = C.$('#cw'); const ids = (D.camaras || []).map(c => c.id); this.camIds = (this.camIds || ['cam_uas', 'cam_ugv', 'cam_dock', 'cam_p2', 'cam_nave']).map((id, i) => ids.includes(id) ? id : ids[i] || id);
  cw.innerHTML = this.camIds.map((id, i) => `<div class="cam" data-i="${i}"><div class="lb"><span class="rec"></span><span class="nm"></span></div><div class="md"></div><div class="bt"><span class="b1"></span><span class="b2"></span></div></div>`).join('');
  const cells = C.$$('.cam', cw).map((c, i) => ({el: c, id: this.camIds[i], onFrame: def => { c.querySelector('.nm').textContent = def.nombre; const v = def.vehiculo && (C.db.get('drones', def.vehiculo) || C.db.get('robots', def.vehiculo));
   c.querySelector('.md').textContent = def.id === 'cam_uas' ? 'Térmica' : 'Vídeo'; c.querySelector('.b1').textContent = v ? `${v.estado} · ${Math.round(v.bat)} %${v.alt ? ' · ' + Math.round(v.alt) + ' m' : ''}` : new Date().toLocaleTimeString('es-ES'); c.querySelector('.b2').textContent = v ? `±${C.fmt(v.loc?.err_m || 0, 2)} m` : 'grabando'; }}));
  this.cells = cells; this.wall = C.World.wall(cw, cells);
  cw.onclick = e => { const c = e.target.closest('.cam'); if (!c) return; c.classList.toggle('big'); if (c.classList.contains('big')) { const id = this.camIds[+c.dataset.i]; const d = C.db.get('camaras', id); if (d) C.select('camara', id, {inspect: false}); } };
 },
 setCam(i, id) { if (!this.camIds) return; this.camIds[i] = id; if (this.cells?.[i]) this.cells[i].id = id; },
 destroy() { C.bus.h.tick = (C.bus.h.tick || []).filter(f => f !== this._h); C.bus.h.data = (C.bus.h.data || []).filter(f => f !== this._h); C.bus.h.select = (C.bus.h.select || []).filter(f => f !== this._sel);
  C.replayT = null; try { this.gm?.destroy(); } catch (e) {} try { this.w3?.destroy(); } catch (e) {} try { this.wall?.destroy(); } catch (e) {} this.gm = this.w3 = this.wall = this.cells = null; this._sel = null; },
});
