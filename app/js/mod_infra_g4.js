(function () {
 'use strict';
 const C = window.C, T = window.THREE;
 if (!C || !T) return;
 const esc = s => C.esc ? C.esc(s) : String(s);
 const nf = (n, d = 0) => C.fmt ? C.fmt(n, d) : (+n).toFixed(d);
 const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
 const CSS = `
.ig4{display:grid;grid-template-columns:210px minmax(0,1fr) 330px;gap:12px;min-height:560px}
.ig4 .ig4-l{display:flex;flex-direction:column;gap:6px}
.ig4 .ig4-l button{text-align:left;padding:8px 10px;border-radius:9px;border:1px solid var(--line,#2a3238);background:var(--panel,#141a1e);color:inherit;cursor:pointer;font-size:12.5px;line-height:1.25}
.ig4 .ig4-l button small{display:block;color:var(--mute,#8a979e);font-size:10.5px;margin-top:2px}
.ig4 .ig4-l button.on{border-color:var(--acc,#f5b83d);box-shadow:0 0 0 1px var(--acc,#f5b83d) inset}
.ig4 .ig4-v{position:relative;border-radius:12px;overflow:hidden;background:#0d1114;height:560px;min-width:0}
.ig4 .ig4-v canvas{position:absolute;inset:0;display:block;width:100%;height:100%;cursor:grab}
.ig4 .ig4-hud{position:absolute;left:12px;top:10px;font-size:11.5px;color:#cfd8dc;text-shadow:0 1px 2px #000;pointer-events:none}
.ig4 .ig4-hud b{color:#fff;font-size:14px}
.ig4 .ig4-tip{position:absolute;left:12px;bottom:10px;font-size:10.5px;color:#9aa6ad;pointer-events:none}
.ig4 .ig4-r{display:flex;flex-direction:column;gap:10px;max-height:640px;overflow:auto;padding-right:4px}
.ig4 .ig4-sl{display:grid;grid-template-columns:118px minmax(0,1fr) 54px;gap:8px;align-items:center;margin:3px 0;font-size:11.5px;color:var(--mute,#8a979e)}
.ig4 .ig4-sl input[type=range]{width:100%;accent-color:var(--acc,#f5b83d)}
.ig4 .ig4-sl output{text-align:right;color:inherit;font-variant-numeric:tabular-nums}
.ig4 table{width:100%;font-size:11.5px;border-collapse:collapse}
.ig4 td{padding:3px 4px;border-bottom:1px solid var(--line,#232b30);vertical-align:top}
.ig4 td.n{text-align:right;white-space:nowrap}
.ig4 ul{margin:4px 0 0 16px;padding:0;font-size:11.5px;line-height:1.4}
.ig4 h4{margin:0 0 6px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--acc,#f5b83d)}
@media (max-width:1100px){.ig4{grid-template-columns:1fr}.ig4 .ig4-l{flex-direction:row;flex-wrap:wrap}.ig4 .ig4-v{height:420px}}`;

 const CONTROLES = {
  box_pastor: [['apertura', 'Apertura del techo', 0, 1, .01, 0], ['centrado', 'Centrado del dron', 0, 1, .01, 1], ['carga', 'Carga del dron', 0, 1, .01, .6], ['cajon', 'Cajón de baterías', 0, 1, .01, 0], ['viento', 'Viento (m/s)', 0, 14, .5, 4], ['vientoDir', 'Dirección (°)', 0, 359, 1, 30]],
  garaje_corzo: [['puerta', 'Puerta', 0, 1, .01, 1], ['brazo', 'Cambio de batería', 0, 1, .01, 0], ['conector', 'Conector de carga', 0, 1, .01, 0], ['tapa', 'Tapa del Corzo', 0, 1, .01, 0]]
 };
 const LEDS = [['ok', 'Operativo'], ['carga', 'Cargando'], ['alerta', 'Alerta'], ['apagado', 'Apagado']];

 const VISIBLES = ['box_pastor', 'garaje_corzo'], ALIAS = {base: 'box_pastor', box: 'box_pastor', dron: 'box_pastor', garaje: 'garaje_corzo', corzo: 'garaje_corzo'};
 const fichaHTML = it => it.descripcion ? `<div class="card"><h4>Qué hace</h4><div class="small">${esc(it.descripcion)}</div></div>` : '';

 C.panelInfraG4 = function (body, sel) {
  const items = (C.INFRA_G4 || []).filter(i => VISIBLES.includes(i.id));
  if (!C.buildInfraG4 || !items.length) { body.innerHTML = '<div class="card empty">El visor de la base no está disponible.</div>'; return {destroy() {}}; }
  sel = ALIAS[sel] || sel; let cur = items.some(i => i.id === sel) ? sel : 'box_pastor';
  body.innerHTML = `<style>${CSS}</style><div class="ig4">
   <div class="ig4-l">${items.map(i => `<button data-ig4="${i.id}"><b>${esc(i.nombre)}</b><small>${esc(i.familia || '')}</small></button>`).join('')}</div>
   <div class="ig4-v"><canvas></canvas><div class="ig4-hud"></div><div class="ig4-tip">Arrastrar = orbitar · rueda = zoom · Mayús + arrastrar = desplazar</div></div>
   <div class="ig4-r"><div class="card ig4-c"></div><div class="ig4-f"></div></div></div>`;
  const cv = body.querySelector('canvas'), vp = body.querySelector('.ig4-v'), hud = body.querySelector('.ig4-hud'), pc = body.querySelector('.ig4-c'), pf = body.querySelector('.ig4-f');


  const R = new T.WebGLRenderer({canvas: cv, antialias: true}); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene(); S.background = new T.Color(0x151b1f); S.fog = new T.Fog(0x151b1f, 40, 120);

  { const es = new T.Scene(), sg = new T.SphereGeometry(10, 32, 16), col = [], p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, c = y > 0 ? new T.Color(0x9fb4c4).lerp(new T.Color(0xe8eef2), y) : new T.Color(0x4a5248).lerp(new T.Color(0x23281f), -y); c.convertSRGBToLinear(); col.push(c.r, c.g, c.b); }
   sg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); es.add(new T.Mesh(sg, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide})));
   const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(es, .02).texture; pm.dispose(); }
  S.add(new T.HemisphereLight(0xdfe8ef, 0x3a4236, .55));
  const sun = new T.DirectionalLight(0xfff3e0, 2.1); sun.position.set(7, 11, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 40}); S.add(sun, sun.target);
  const suelo = new T.Mesh(new T.CircleGeometry(30, 64), new T.MeshStandardMaterial({color: new T.Color(0x34402b).convertSRGBToLinear(), roughness: 1, envMapIntensity: .35})); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; S.add(suelo);
  const rej = new T.GridHelper(20, 20, 0x56634a, 0x4a5640); rej.position.y = .003; rej.material.transparent = true; rej.material.opacity = .35; S.add(rej);
  const cam = new T.PerspectiveCamera(38, 1, .05, 300);
  const orb = {th: .85, ph: 1.08, r: 9, tg: new T.Vector3(0, 1, 0)};
  const ponCam = () => { const s = Math.sin(orb.ph); cam.position.set(orb.tg.x + orb.r * s * Math.sin(orb.th), orb.tg.y + orb.r * Math.cos(orb.ph), orb.tg.z + orb.r * s * Math.cos(orb.th)); cam.lookAt(orb.tg); };
  let drag = null; cv.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, pan: e.shiftKey || e.button === 2}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
   if (drag.pan) { const k = orb.r * .0016, rx = new T.Vector3().setFromMatrixColumn(cam.matrix, 0), uy = new T.Vector3().setFromMatrixColumn(cam.matrix, 1); orb.tg.addScaledVector(rx, -dx * k).addScaledVector(uy, dy * k); }
   else { orb.th -= dx * .008; orb.ph = cl(orb.ph - dy * .006, .12, 1.52); } });
  cv.addEventListener('pointerup', () => { drag = null; }); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); orb.r = cl(orb.r * Math.exp(e.deltaY * .0012), 1.2, 60); }, {passive: false});


  let obj = null, est = {}, seq = null, t0 = performance.now();
  const ficha = id => items.find(i => i.id === id) || {};
  function montar(id) {
   if (obj) { S.remove(obj); obj.traverse(o => { if (o.geometry) o.geometry.dispose(); }); obj = null; }
   cur = id; seq = null; body.querySelectorAll('[data-ig4]').forEach(b => b.classList.toggle('on', b.dataset.ig4 === id));
   est = {led: 'ok', pulso: 0}; (CONTROLES[id] || []).forEach(([k, , , , , v]) => { est[k] = v; }); if (id === 'garaje_corzo') Object.assign(est, {cargando: [.95, .55, true], luz: true});
   try { obj = C.buildInfraG4(id, {dron: id === 'box_pastor', corzo: id === 'garaje_corzo', estado: est}); } catch (e) { console.error(e); pc.innerHTML = `<div class="empty">Error al construir ${esc(id)}</div>`; return; }
   obj.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } }); S.add(obj);
   const bb = new T.Box3().setFromObject(obj), sz = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3()), dmax = Math.max(sz.x, sz.y, sz.z);
   orb.tg.set(c.x, Math.min(c.y, sz.y * .45), c.z); orb.r = dmax * 1.9 + 1.2; orb.th = .85; orb.ph = 1.1;
   const sc = Math.max(4, dmax * .9); Object.assign(sun.shadow.camera, {left: -sc, right: sc, top: sc, bottom: -sc}); sun.shadow.camera.updateProjectionMatrix();
   const it = ficha(id), u = obj.userData.infra || {};
   hud.innerHTML = `<b>${esc(it.nombre || id)}</b><br>${esc(it.familia || '')}`; void u;
   controles(id); pf.innerHTML = fichaHTML(it);
  }
  function controles(id) {
   const cs = CONTROLES[id] || [];
   let h = cs.map(([k, l, a, b, s, v]) => `<label class="ig4-sl"><span>${l}</span><input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}" value="${v}"><output data-o="${k}">${b > 1 ? nf(v, 0) : Math.round(v * 100) + ' %'}</output></label>`).join('');
   h += `<label class="ig4-sl"><span>Estado LED</span><select data-led>${LEDS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><span></span></label>`;
   if (id === 'box_pastor') h += `<div class="tb" style="margin-top:6px"><button class="btn p s" data-act="seq">▶ Aterrizaje y carga</button> <button class="btn s" data-act="rpm">Hélices</button></div>`;
   else if (id === 'garaje_corzo') h += `<div class="tb" style="margin-top:6px"><button class="btn p s" data-act="relevo">▶ Cambio de batería</button> <button class="btn s" data-act="luz">Luz</button></div>`;
   else h += `<div class="tb" style="margin-top:6px"><button class="btn p s" data-act="lectura">◉ Simular lectura</button></div>`;
   pc.innerHTML = `<h4>Controles</h4>${h}<div class="small muted ig4-st" style="margin-top:6px"></div>`;
   pc.querySelectorAll('input[data-k]').forEach(inp => inp.oninput = () => { const k = inp.dataset.k, v = +inp.value; est[k] = v; seq = null; const o = pc.querySelector(`[data-o="${k}"]`); if (o) o.textContent = +inp.max > 1 ? nf(v, 0) : Math.round(v * 100) + ' %'; });
   pc.querySelector('[data-led]').onchange = e => { est.led = e.target.value; };
   pc.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { const a = b.dataset.act, now = (performance.now() - t0) / 1000;
    if (a === 'seq') seq = {tipo: 'box', t: now, dur: 16}; else if (a === 'relevo') seq = {tipo: 'gar', t: now, dur: 9}; else if (a === 'lectura') seq = {tipo: 'lec', t: now, dur: 1.2};
    else if (a === 'luz') est.luz = !est.luz; else if (a === 'rpm') est.dron = Object.assign({}, est.dron, {rpm: (est.dron && est.dron.rpm) ? 0 : 1600}); });
  }
  const sinc = () => (CONTROLES[cur] || []).forEach(([k, , , b]) => { const inp = pc.querySelector(`input[data-k="${k}"]`), o = pc.querySelector(`[data-o="${k}"]`); if (inp && est[k] != null) { inp.value = est[k]; if (o) o.textContent = b > 1 ? nf(est[k], 0) : Math.round(est[k] * 100) + ' %'; } });


  let raf = 0, vivo = true, ultimo = -1;
  let tam = '';
  const ajusta = () => { const w = vp.clientWidth || 600, h = vp.clientHeight || 520, k = w + 'x' + h; if (k === tam) return; tam = k; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = window.ResizeObserver ? new ResizeObserver(ajusta) : null; if (ro) ro.observe(vp); ajusta();
  function frame() {
   if (!vivo) return; raf = requestAnimationFrame(frame); if (!cv.isConnected) return; const t = (performance.now() - t0) / 1000;
   if (seq) { const u = cl((t - seq.t) / seq.dur), st = pc.querySelector('.ig4-st');
    if (seq.tipo === 'box') { const s = C.INFRA_G4_CALC.secuenciaBox(u); Object.assign(est, s); if (st) st.textContent = u < .3 ? 'Se abre el techo · el dron se acerca' : u < .5 ? 'Aterrizaje sobre la diana' : u < .65 ? 'Centrado del dron' : u < .8 ? 'Se cierra el techo' : 'Cargando'; }
    else if (seq.tipo === 'gar') { est.puerta = 1; est.brazo = u; est.conector = u > .1 && u < .9 ? 1 : 0; est.tapa = u > .15 && u < .85 ? 1 : 0; if (st) st.textContent = u < .5 ? 'Retirando la batería gastada del Corzo' : 'Colocando una batería cargada'; }
    else if (seq.tipo === 'lec') { est.pulso = 1 - u; if (st) st.textContent = 'Lectura del crotal al pasar'; }
    sinc(); if (u >= 1) { seq = null; est.pulso = 0; if (st) st.textContent = ''; } }
   ajusta(); if (obj) C.animateInfraG4(obj, t, est);
   ponCam(); R.render(S, cam); ultimo = t;
  }
  body.querySelectorAll('[data-ig4]').forEach(b => b.onclick = () => montar(b.dataset.ig4));
  montar(cur); frame();
  window.__ig4 = {montar, get est() { return est; }, get obj() { return obj; }};
  return {destroy() { vivo = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); try { R.dispose(); R.forceContextLoss(); } catch (e) {   } if (window.__ig4) delete window.__ig4; void ultimo; }};
 };
})();
