(function () {
 'use strict';
 const C = window.C, T = window.THREE;
 if (!C) return;
 const MODS = [['hexa_agricola', 'Pastor aéreo', 'Vuelo sobre una parcela de prueba con la antena que lee los crotales desde el aire'],
  ['corzo_r3', 'Corzo', 'Conducción por llano, ladera o relieve real de la finca, con nivelación automática']];
 const CAMS = [['orbita', 'Órbita'], ['persecucion', 'Persecución'], ['cabina', 'Cabina'], ['cenital', 'Cenital']];
 const RAD = Math.PI / 180, G = 9.81, RHO = 1.225;
 const cl = (v, a, b) => v < a ? a : v > b ? b : v;
 const fmt = (n, d = 0) => C.fmt ? C.fmt(n, d) : (+n).toFixed(d);
 const f0 = n => fmt(n, 0), f1 = n => fmt(n, 1), f2 = n => fmt(n, 2);
 const fs = (n, d = 1) => { const r = +(+n).toFixed(d); return (r > 0 ? '+' : r < 0 ? '−' : '') + fmt(Math.abs(r), d); };
 const esc = s => C.esc ? C.esc(s) : String(s);
 const lin = h => new T.Color(h).convertSRGBToLinear();
 const a360 = a => ((a % 360) + 360) % 360, envA = a => Math.atan2(Math.sin(a), Math.cos(a));
 const rumbo = yaw => String(Math.round(a360(90 - yaw / RAD)) % 360).padStart(3, '0');
 const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
 const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
 const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
 const UP = T ? new T.Vector3(0, 1, 0) : null;
 function lienzo(w, h, draw, o = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const tx = new T.CanvasTexture(cv); tx.encoding = o.lineal ? T.LinearEncoding : T.sRGBEncoding; tx.anisotropy = 8;
  if (o.rep) { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(o.rep[0], o.rep[1]); }
  tx._mia = true; return tx;
 }
 function texHierba(rnd, rep, rejilla) {
  return lienzo(512, 512, (g, w, h) => { g.fillStyle = '#4f6d35'; g.fillRect(0, 0, w, h);
   for (let i = 0; i < 14000; i++) { g.fillStyle = `hsl(${78 + rnd() * 34},${28 + rnd() * 26}%,${17 + rnd() * 24}%)`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 2 + rnd() * 5); }
   if (rejilla) { g.strokeStyle = 'rgba(235,245,220,.32)'; g.lineWidth = 2; for (let k = 0; k <= rejilla; k++) { const p = k / rejilla * w; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); } }
  }, {rep});
 }
 function liberar(obj) {
  obj.traverse(o => {
   if (o.geometry && !o.userData.fija) o.geometry.dispose();
   const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
   ms.forEach(m => { ['map', 'emissiveMap'].forEach(k => { if (m[k] && m[k]._mia) m[k].dispose(); }); m.dispose(); });
  });
 }
 function clonMat(mt, map) {
  let c = map.get(mt);
  if (!c) { c = mt.clone(); c.color.convertSRGBToLinear(); c.envMapIntensity = 1; c.userData = {mat: mt.name, base: {o: c.opacity, t: c.transparent}}; map.set(mt, c); }
  return c;
 }
 function arreglarEmblema(veh) {
  veh.traverse(o => { if (o.name !== 'Emblema CUEVA' || !o.material || !o.material.map || o.material.userData.fijo) return;
   const m = o.material.clone(), tx = o.material.map.clone(); tx.encoding = T.sRGBEncoding; tx.needsUpdate = true; tx._mia = true;
   m.map = tx; m.userData.fijo = true; o.material.dispose(); o.material = m; });
 }
 function entorno(R) {
  const pm = new T.PMREMGenerator(R), es = new T.Scene(), sg = new T.SphereGeometry(50, 32, 16), p = sg.attributes.position, cols = [];
  const top = new T.Color(0.42, 0.56, 0.74), hor = new T.Color(0.86, 0.85, 0.80), gnd = new T.Color(0.13, 0.14, 0.11);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50, c = y > 0 ? hor.clone().lerp(top, Math.pow(y, .6)) : hor.clone().lerp(gnd, Math.pow(-y, .35)); cols.push(c.r, c.g, c.b); }
  sg.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  es.add(new T.Mesh(sg, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide})));
  [[14, 30, 8, 14, 1, 14, 3.2], [-30, 14, -10, 1, 10, 16, 1.1], [20, 10, -26, 12, 8, 1, .8]].forEach(([x, y, z, w, h, d, e]) => {
   const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({color: new T.Color(e, e * .98, e * .93)})); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); });
  const rt = pm.fromScene(es, .04);
  es.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); pm.dispose();
  return rt;
 }
 function cielo(top, hor, gnd) {
  const g = new T.SphereGeometry(1, 32, 20), p = g.attributes.position, cols = [], ct = lin(top), ch = lin(hor), cg = lin(gnd);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), c = y > 0 ? ch.clone().lerp(ct, Math.pow(y, .55)) : ch.clone().lerp(cg, Math.pow(-y, .4)); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide, fog: false, depthWrite: false}));
  m.scale.setScalar(900); m.renderOrder = -10; m.frustumCulled = false; m.userData.horizonte = ch; return m;
 }
 function flecha(dir, largo, color) {
  const g = new T.Group(), m = new T.MeshBasicMaterial({color, transparent: true, opacity: .95, depthWrite: false});
  const c = new T.Mesh(new T.CylinderGeometry(.012, .012, largo * .82, 8), m); c.position.y = largo * .41;
  const p = new T.Mesh(new T.ConeGeometry(.05, largo * .18, 12), m); p.position.y = largo * .91; g.add(c, p);
  g.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); g.renderOrder = 6; return g;
 }
 const CSS = `
.g4s .g4-grid{display:grid;grid-template-columns:minmax(0,1fr) 372px;gap:14px;align-items:start}
@media (max-width:1240px){.g4s .g4-grid{grid-template-columns:minmax(0,1fr)}}
.g4s .g4-vc{padding:0;overflow:hidden}
.g4s .g4-view{position:relative;height:clamp(400px,66vh,720px);background:#cfdcc4;border-radius:var(--r) var(--r) 0 0;overflow:hidden}
.g4s .g4-view canvas{position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;outline:none;cursor:grab}
.g4s .g4-ov{position:absolute;pointer-events:none;font:11.5px/1.45 var(--mono);color:#d8ecf2;background:rgba(7,11,13,.74);border:1px solid rgba(255,255,255,.07);border-radius:9px;padding:6px 9px}
.g4s .g4-hud{left:10px;top:10px;max-width:min(46%,330px);z-index:3}
.g4s .g4-hud .hg{display:grid;grid-template-columns:auto auto;column-gap:12px}
.g4s .g4-hud .hg span{color:#8aa1ab}.g4s .g4-hud .hg b{font-weight:600;text-align:right;white-space:nowrap}
.g4s .g4-hud .ht{color:#f5b83d;font-weight:700;letter-spacing:.06em;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g4s .g4-cams{position:absolute;right:10px;top:10px;z-index:3;background:rgba(7,11,13,.78)}
.g4s .g4-al{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;gap:5px;align-items:flex-end;max-width:min(52%,430px);pointer-events:none;z-index:3}
.g4s .g4-al div{background:rgba(70,18,24,.9);border:1px solid #ff5468aa;color:#ffd2d7;border-radius:8px;padding:4px 9px;font-size:11.5px;line-height:1.35}
.g4s .g4-al div.w{background:rgba(61,47,18,.92);border-color:#ffb020aa;color:#ffe1a6}
.g4s .g4-al div.ok{background:rgba(14,44,40,.9);border-color:#2dd4bfaa;color:#bff5ea}
.g4s .g4-keys{left:10px;bottom:10px;max-width:min(44%,360px);font-family:system-ui,"Segoe UI",sans-serif;font-size:11px;color:#9fb3bc;z-index:3}
.g4s .g4-keys b{color:#e9f1f4;font:600 10.5px var(--mono);border:1px solid #2a3b44;border-bottom-width:2px;border-radius:4px;padding:0 4px}
@media (max-width:760px){.g4s .g4-keys{display:none}.g4s .g4-hud{max-width:60%}}
.g4s .g4-lab{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}
.g4s .g4-lab svg{position:absolute;inset:0;width:100%;height:100%}
.g4s .g4-pill{position:absolute;left:0;top:0;white-space:nowrap;font:600 11px/1.5 var(--mono);color:#1a1305;background:#ffd78a;border-radius:6px;padding:0 6px;box-shadow:0 2px 8px #0009}
.g4s .g4-pill.v{background:#3ecf8e;color:#04170f}.g4s .g4-pill.c{background:#2dd4bf;color:#03201c}.g4s .g4-pill.r{background:#ff8a7a;color:#2a0606}.g4s .g4-pill.g{background:#e9f1f4;color:#0b1114}
.g4s .g4-co{position:absolute;left:0;top:0;max-width:200px;font-size:11px;line-height:1.3;color:#e9f1f4;background:rgba(7,11,13,.86);border:1px solid #f5b83d99;border-radius:7px;padding:3px 7px}
.g4s .g4-co small{display:block;color:#ffd78a;font:600 10.5px var(--mono)}
.g4s .g4-ctl{display:flex;flex-wrap:wrap;gap:6px;padding:9px 10px;border-top:1px solid var(--line);align-items:center}
.g4s .g4-ctl .sp{flex:1}
.g4s .g4-gl{font-size:10px;text-transform:uppercase;letter-spacing:.09em;color:var(--dim);margin-right:2px}
.g4s .g4-sep{width:1px;align-self:stretch;background:var(--line2);margin:0 4px}
.g4s .btn.on{border-color:var(--brand);color:var(--ink);background:var(--brand-soft)}
.g4s .btn:disabled{opacity:.4}
.g4s .g4-pad{display:grid;grid-template-columns:repeat(3,30px);gap:3px}.g4s .g4-pad.v{grid-template-columns:30px}
.g4s .g4-pad .btn{justify-content:center;padding:3px 0;user-select:none;touch-action:none}
.g4s .g4-pad .btn.on{background:var(--brand);color:var(--on-brand)}
.g4s .g4-sl{display:grid;grid-template-columns:118px minmax(0,1fr) 66px;gap:8px;align-items:center;margin:3px 0;font-size:11.5px;color:var(--mute)}
.g4s .g4-sl input[type=range]{width:100%;accent-color:var(--brand)}
.g4s .g4-sl select{width:100%}
.g4s .g4-sl b{font:600 11.5px var(--mono);color:var(--ink);text-align:right;white-space:nowrap}
.g4s .g4-ck{display:flex;gap:7px;align-items:center;font-size:11.5px;color:var(--mute);margin:5px 0}
.g4s .g4-sec{font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;color:var(--acc);font-weight:700;margin:11px 0 4px;border-bottom:1px solid var(--line);padding-bottom:3px}
.g4s .g4-side .card+.card{margin-top:12px}
.g4s .g4-cv{display:block;width:100%}
.g4s .g4-ro{font:11.5px/1.55 var(--mono);color:var(--ink)}.g4s .g4-ro span{color:var(--mute)}
.g4s table.t td,.g4s table.t th{padding:4px 6px}
.g4s table.t.mx td{font:11px var(--mono)}
.g4s .g4-kn{display:grid;grid-template-columns:26px minmax(0,1fr) 58px;gap:8px;align-items:center;margin:5px 0;font:11px var(--mono)}
.g4s .g4-kb{position:relative;height:10px;border-radius:5px;background:var(--line)}
.g4s .g4-kb i{position:absolute;top:0;bottom:0;background:var(--brand-soft);border-radius:5px}
.g4s .g4-kb u{position:absolute;top:-2px;bottom:-2px;width:1px;background:var(--mute)}
.g4s .g4-kb b{position:absolute;top:-3px;width:4px;height:16px;margin-left:-2px;border-radius:2px;background:var(--acc);box-shadow:0 0 6px var(--acc2)}
.g4s .g4-kb b.x{background:#ff8a7a;box-shadow:0 0 6px #ff5468}
.g4s .g4-note{font-size:11.5px;line-height:1.45;color:var(--mute);margin-top:6px}
.g4s .g4-note b{color:var(--ink)}`;
 function vaca(i) {
  const g = new T.Group(), pal = [0x5a3b26, 0x2a2422, 0x7a5236, 0xd9d0c0, 0x3b2a20], piel = new T.MeshStandardMaterial({color: lin(pal[i % pal.length]), roughness: .85});
  const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  add(new T.BoxGeometry(1.6, .72, .62), piel, 0, 1.02, 0);
  [[.62, .22], [.62, -.22], [-.62, .22], [-.62, -.22]].forEach(([x, z]) => add(new T.BoxGeometry(.14, .7, .14), piel, x, .35, z));
  add(new T.BoxGeometry(.5, .36, .32), piel, .98, 1.2, 0);
  add(new T.BoxGeometry(.22, .2, .26), new T.MeshStandardMaterial({color: lin(0x3a2c28), roughness: .7}), 1.27, 1.12, 0);
  const cm = new T.MeshStandardMaterial({color: lin(0x23292c), roughness: .45, metalness: .2}), collar = add(new T.TorusGeometry(.2, .04, 8, 20), cm, .74, 1.12, 0); collar.rotation.y = Math.PI / 2;
  return {g, collar, mat: cm};
 }
 function arenaCampo(root, rnd) {
  const g = new T.Group(); root.add(g);
  const suelo = new T.Mesh(new T.PlaneGeometry(1600, 1600), new T.MeshStandardMaterial({map: texHierba(rnd, [400, 400]), roughness: 1, metalness: 0, envMapIntensity: .35}));
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; g.add(suelo);
  const pista = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({map: lienzo(512, 512, (c, w, h) => { c.fillStyle = '#5a7b3b'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,225,.06)'; c.fillRect(0, 0, w / 2, h);
   for (let i = 0; i < 9000; i++) { c.fillStyle = `hsla(${80 + rnd() * 30},40%,${20 + rnd() * 25}%,.8)`; c.fillRect(rnd() * w, rnd() * h, 1.5, 3 + rnd() * 4); }
   c.strokeStyle = 'rgba(240,250,225,.35)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); }, {rep: [8, 8]}), roughness: 1, metalness: 0, envMapIntensity: .35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}));
  pista.rotation.x = -Math.PI / 2; pista.position.y = .004; pista.receiveShadow = true; g.add(pista);
  const hp = new T.Mesh(new T.CircleGeometry(2.2, 48), new T.MeshStandardMaterial({map: lienzo(256, 256, (c, w) => { c.fillStyle = '#2b3236'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill();
   c.strokeStyle = '#f2f2ee'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 16, 0, 7); c.stroke(); c.fillStyle = '#f5b83d'; c.font = 'bold 140px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', w / 2, w / 2 + 6); }),
   roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
  hp.rotation.x = -Math.PI / 2; hp.position.y = .01; hp.receiveShadow = true; g.add(hp);
  const postes = []; for (let s = -40; s < 40; s += 4) postes.push([s, -40], [s + 4, 40], [-40, s + 4], [40, s]);
  const mm = new T.Matrix4(), pm = new T.InstancedMesh(new T.CylinderGeometry(.05, .065, 1.4, 6), new T.MeshStandardMaterial({color: lin(0x6b5a44), roughness: .9}), postes.length);
  postes.forEach(([x, z], i) => { mm.makeTranslation(x, .7, z); pm.setMatrixAt(i, mm); }); pm.castShadow = true; g.add(pm);
  const al = []; [.45, .85, 1.25].forEach(y => [[-40, -40, 40, -40], [40, -40, 40, 40], [40, 40, -40, 40], [-40, 40, -40, -40]].forEach(([a, b, c2, d]) => al.push(a, y, b, c2, y, d)));
  const alg = new T.BufferGeometry(); alg.setAttribute('position', new T.Float32BufferAttribute(al, 3)); g.add(new T.LineSegments(alg, new T.LineBasicMaterial({color: 0x8a9498, transparent: true, opacity: .55})));
  const nT = 70, tr = new T.InstancedMesh(new T.CylinderGeometry(.16, .24, 2.4, 6), new T.MeshStandardMaterial({color: lin(0x4a3a2a), roughness: 1}), nT),
   co = new T.InstancedMesh(new T.IcosahedronGeometry(2.4, 1), new T.MeshStandardMaterial({color: 0xffffff, roughness: .95, flatShading: true}), nT);
  const q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), col = new T.Color();
  for (let i = 0; i < nT; i++) { const a = rnd() * Math.PI * 2, r = 52 + rnd() * 120, x = Math.cos(a) * r, z = Math.sin(a) * r, s = .8 + rnd() * .9;
   mm.compose(ps.set(x, 1.2 * s, z), q, sc.set(s, s, s)); tr.setMatrixAt(i, mm);
   mm.compose(ps.set(x, 4.1 * s, z), q, sc.set(s * (1 + rnd() * .3), s * (1.1 + rnd() * .5), s * (1 + rnd() * .3))); co.setMatrixAt(i, mm);
   co.setColorAt(i, col.setHSL(.27 + rnd() * .07, .45, .16 + rnd() * .1).convertSRGBToLinear()); }
  g.add(tr, co);
  const lomaM = new T.MeshStandardMaterial({color: lin(0x3f5530), roughness: 1});
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + rnd() * .4, r = 330 + rnd() * 160, m = new T.Mesh(new T.SphereGeometry(1, 24, 12), lomaM); m.scale.set(120 + rnd() * 120, 40 + rnd() * 70, 120 + rnd() * 120); m.position.set(Math.cos(a) * r, -10, Math.sin(a) * r); g.add(m); }
  const vacas = [[7.5, 4], [9.5, -2], [-6, 8.5], [3, -9.6], [-9, -3], [16, 12], [-18, 14], [21, -8], [-14, -17], [26, 22]].map(([x, z], i) => {
   const v = vaca(i); v.g.position.set(x, 0, z); v.g.rotation.y = rnd() * 6.28; g.add(v.g); v.g.updateMatrixWorld(true); v.pc = v.collar.getWorldPosition(new T.Vector3()); v.leido = -99; return v; });
  const manga = new T.Group(); manga.position.set(-12, 0, -12); g.add(manga);
  const mastil = new T.Mesh(new T.CylinderGeometry(.04, .05, 5, 8), new T.MeshStandardMaterial({color: lin(0xb8c0c4), metalness: .6, roughness: .4})); mastil.position.y = 2.5; mastil.castShadow = true; manga.add(mastil);
  const piv = new T.Group(); piv.position.y = 4.9; manga.add(piv);
  const cono = new T.Mesh(new T.CylinderGeometry(.16, .3, 1.4, 14, 1, true), new T.MeshStandardMaterial({side: T.DoubleSide, roughness: .8, map: lienzo(64, 64, (c, w, h) => { for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? '#f2f2ee' : '#e0562f'; c.fillRect(0, k * h / 5, w, h / 5); } })}));
  cono.rotation.z = -Math.PI / 2; cono.position.x = .72; cono.castShadow = true; piv.add(cono);
  const NR = 140, rg = new T.BufferGeometry(), rp = new Float32Array(NR * 6); rg.setAttribute('position', new T.BufferAttribute(rp, 3));
  const rachas = new T.LineSegments(rg, new T.LineBasicMaterial({color: 0xe9f1f4, transparent: true, opacity: .32, depthWrite: false})); rachas.frustumCulled = false; g.add(rachas);
  const semillas = Array.from({length: NR}, () => new T.Vector3((rnd() - .5) * 30, rnd() * 10, (rnd() - .5) * 30));
  return {g, inicio: {x: 0, z: 0, yaw: 0}, vacas, manga: piv, rachas: {obj: rachas, pts: semillas}, techo: 60, interior: false};
 }
 function lobulo(R, bore, gain) {
  const grp = new T.Group(); grp.name = 'Patrón de radiación';
  const deform = (geo, color) => { const p = geo.attributes.position, d = new T.Vector3(), cs = color ? new Float32Array(p.count * 3) : null, c = new T.Color();
   for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const g = gain(Math.acos(cl(d.dot(bore), -1, 1))), r = R * Math.sqrt(g); p.setXYZ(i, d.x * r, d.y * r, d.z * r);
    if (cs) { c.setHSL(.62 - .62 * Math.sqrt(g), .95, .52).convertSRGBToLinear(); cs[i * 3] = c.r; cs[i * 3 + 1] = c.g; cs[i * 3 + 2] = c.b; } }
   if (cs) geo.setAttribute('color', new T.BufferAttribute(cs, 3)); geo.computeVertexNormals(); return geo; };
  const sol = new T.Mesh(deform(new T.SphereGeometry(1, 72, 36), true), new T.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .26, depthWrite: false, side: T.DoubleSide}));
  const tmp = deform(new T.SphereGeometry(1, 28, 14)), red = new T.LineSegments(new T.WireframeGeometry(tmp), new T.LineBasicMaterial({color: 0x7fe7ff, transparent: true, opacity: .28, depthWrite: false})); tmp.dispose();
  sol.renderOrder = 4; red.renderOrder = 5; grp.add(sol, red, flecha(bore, R, 0xffd27a));
  return grp;
 }
 function envolvente(R, eje, squint, gain) {
  const pts = []; for (let k = 0; k <= 90; k++) { const th = k / 90 * Math.PI, r = R * Math.sqrt(gain(Math.abs(th - squint))); pts.push(new T.Vector2(Math.max(1e-4, r * Math.sin(th)), eje * r * Math.cos(th))); }
  const m = new T.Mesh(new T.LatheGeometry(pts, 48), new T.MeshBasicMaterial({color: 0x2dd4bf, wireframe: true, transparent: true, opacity: .1, depthWrite: false}));
  m.renderOrder = 3; m.name = 'Cobertura en un giro completo'; return m;
 }
 function invN(A) {
  const n = A.length, M = A.map((r, i) => [...r, ...Array.from({length: n}, (_, j) => i === j ? 1 : 0)]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]];
   const d = M[c][c] || 1e-12; for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
   for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; } }
  return M.map(r => r.slice(n));
 }
 const sl = (k, l, a, b, st, v, u = '') => `<label class="g4-sl"><span>${l}</span><input type="range" data-in="${k}" min="${a}" max="${b}" step="${st}" value="${v}"><b data-v="${k}" data-u="${u}">${fmt(v, st < 1 ? (st < .1 ? 2 : 1) : 0)}${u ? ' ' + u : ''}</b></label>`;
 const pad = extra => `<div class="g4-pad">${[['KeyQ', 'Q', 'Girar a la izquierda'], ['KeyW', 'W', 'Avanzar'], ['KeyE', 'E', 'Girar a la derecha'], ['KeyA', 'A', 'Izquierda'], ['KeyS', 'S', 'Retroceder'], ['KeyD', 'D', 'Derecha']]
  .map(([k, l, t]) => `<button class="btn s" data-k="${k}" title="${t}" aria-label="${t}">${l}</button>`).join('')}</div>${extra || ''}`;
 function bancoHexa(S, id) {
  const ing = {}, rf = {}, alm = false, md = (window.CUEVA_G4_MODELS[id] || {}).medidas_cad || {};
  const root = new T.Group(); S.scene.add(root);
  const rnd = rng(3), arena = arenaCampo(root, rnd);
  S.ambiente(alm ? {cielo: false, niebla: null, sol: [.35, 1, .2], solI: 1.5, hemi: .9, exp: 1.0, sombra: 9} : {cielo: true, niebla: [60, 520], sol: [-.55, .9, .35], solI: 2.6, hemi: .45, exp: 1.0, sombra: 7});
  const m = 25, Ph = 2600, Pcr = 2000, vcr = 10;
  const wH = 2300 * 2 * Math.PI / 60, Wh = 1700, reserva = .2;
  const kT = m * G / (6 * wH * wH), kQ = .85 * Ph / (6 * wH ** 3), kP = Ph / (6 * wH ** 3), wMax = wH * Math.sqrt(2.1), wIdle = wH * .28;
  const Rb = .9, me = .055 * m, Jxz = 3 * me * Rb * Rb + .03 * m * Rb * Rb, J = new T.Vector3(Jxz, 6 * me * Rb * Rb + .05 * m * Rb * Rb, Jxz);
  const vmax = alm ? 2.5 : 8, vzMax = alm ? 1 : 2.5, tiltMax = (alm ? 18 : 25) * RAD, rMax = (alm ? 70 : 50) * RAD, tauM = alm ? .05 : .1;
  const CdA = m * G * Math.tan(tiltMax) / (.5 * RHO * (vmax * 1.3) ** 2), Pav = alm ? 9 : 28, vientoMax = 10;
  const rDron = 1.25, cgY = .34, collarY = 1.2;
  const matsC = new Map(), matsA = new Map();
  const veh = C.buildG4(id, {material: mt => clonMat(mt, matsC)});
  veh.traverse(o => { if (o.isMesh && o.name !== 'Emblema CUEVA') o.userData.fija = true; });
  arreglarEmblema(veh);
  const u = veh.userData.g4, P = u.porNombre, nGuia = P['Guía de media carrera'], nCarro = P['Carro de carrera completa'], nAnt = P['Antena integral móvil'];
  const parteDe = o => { for (let p = o.parent; p && p !== veh; p = p.parent) if (p === nGuia || p === nCarro || p === nAnt) return p; return null; };
  veh.traverse(o => { if (!o.isMesh || !o.userData.fija) return; const a = parteDe(o); if (!a) return; const k = a.name + '|' + o.userData.mat;
   if (!matsA.has(k)) { const c = o.material.clone(); c.userData = {mat: o.userData.mat, rol: a === nGuia ? 'guia' : a === nCarro ? 'carro' : 'antena'}; matsA.set(k, c); } o.material = matsA.get(k); });
  root.add(veh); veh.updateMatrixWorld(true);
  const dProp = md.diametro_helice ? md.diametro_helice / 1000 : .7;
  const rot = u.helices.map((h, i) => { const g = h.userData.giro, p = g.getWorldPosition(new T.Vector3());
   const disc = new T.Mesh(new T.CircleGeometry(dProp / 2, 40), new T.MeshBasicMaterial({color: 0xdfe8ec, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide}));
   disc.rotation.x = -Math.PI / 2; disc.position.set(p.x, p.y + .008, p.z); disc.renderOrder = 3; veh.add(disc);
   return {g, p, s: i % 2 ? -1 : 1, w: 0, wc: 0, T: 0, Tc: 0, ang: rnd() * 6, disc}; });
  const MX = [rot.map(() => 1), rot.map(r => -r.p.z), rot.map(r => -r.s * kQ / kT), rot.map(r => r.p.x)];
  const MMt = MX.map(a => MX.map(b => a.reduce((s, v, i) => s + v * b[i], 0))), inv = invN(MMt);
  const PI6 = rot.map((_, i) => [0, 1, 2, 3].map(a => MX.reduce((s, row, b) => s + row[i] * inv[b][a], 0)));
  const norm = [0, 1, 2, 3].map(a => Math.max(...PI6.map(r => Math.abs(r[a])))) ;
  const carrera = md.carrera || 100, carreraGuia = nGuia && nGuia.userData.ext && nGuia.userData.ext.t1 ? Math.hypot(...nGuia.userData.ext.t1.map((v, i) => v - nGuia.userData.ext.t0[i])) * 1000 : carrera / 2;
  const bbAnt = new T.Box3().setFromObject(nAnt), yLob = alm ? bbAnt.max.y + .01 : bbAnt.min.y - .01;
  const meshDe = (n, mat) => { let r = null; if (n) n.traverse(o => { if (!r && o.isMesh && o.userData.mat === mat) r = o; }); return r; };
  const ancla = (mesh, f) => { if (!mesh) return null; mesh.geometry.computeBoundingBox(); const b = mesh.geometry.boundingBox, c = b.getCenter(new T.Vector3()); if (f) f(c, b); return {mesh, c}; };
  const AN = {guia: ancla(meshDe(nGuia, 'Metal')), carro: ancla(meshDe(nCarro, 'Metal')), cobre: ancla(meshDe(nCarro, 'Cobre'), (c, b) => { c.x = b.max.x; }),
   junta: ancla(meshDe(nAnt, 'Metal')), lam: ancla(meshDe(nAnt, 'Circuito'), (c, b) => { c.x = b.max.x * .72; c.z = b.max.z * .3; })};
  const Rr = 3.7, ejeLob = alm ? 1 : -1, squint = (alm ? 50 : 30) * RAD;
  const gain = psi => { const a = psi / (35 * RAD); let g = Math.exp(-.693 * a * a); if (psi > 70 * RAD && psi < 125 * RAD) g = Math.max(g, .035 * Math.abs(Math.cos(3 * psi))); return Math.max(g, .004); };
  const bore = new T.Vector3(Math.sin(squint), ejeLob * Math.cos(squint), 0);
  const lob = lobulo(Rr, bore, gain); lob.position.set(0, yLob, 0); nAnt.add(lob);
  const env = envolvente(Rr, ejeLob, squint, gain); env.position.set(0, yLob, 0); nCarro.add(env);
  const mecan = new T.Group(), mAmb = new T.MeshBasicMaterial({color: 0xffc24a, depthTest: false, transparent: true}), mCian = new T.LineBasicMaterial({color: 0x7fe7ff, depthTest: false, transparent: true});
  const yC0 = AN.cobre ? AN.cobre.c.y : yLob, rDial = Math.max(.05, (AN.cobre ? AN.cobre.c.x : .03) + .035), xR = rDial + .03, sgnC = alm ? 1 : -1;
  { const v = [xR, yC0, 0, xR, yC0 + sgnC * carrera / 1000, 0]; for (let k = 0; k <= carrera + .1; k += carrera / 4) v.push(xR, yC0 + sgnC * k / 1000, 0, xR + .015, yC0 + sgnC * k / 1000, 0);
   const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const l = new T.LineSegments(g, mCian); l.renderOrder = 12; mecan.add(l); }
  const marca = new T.Mesh(new T.ConeGeometry(.012, .03, 3).rotateZ(Math.PI / 2), mAmb); marca.renderOrder = 13; mecan.add(marca);
  const dial = new T.Group(); { const v = []; for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, b = (k + 1) / 72 * Math.PI * 2; v.push(rDial * Math.cos(a), 0, rDial * Math.sin(a), rDial * Math.cos(b), 0, rDial * Math.sin(b)); if (k % 6 === 0) { const r2 = rDial + (k % 18 === 0 ? .018 : .009); v.push(rDial * Math.cos(a), 0, rDial * Math.sin(a), r2 * Math.cos(a), 0, r2 * Math.sin(a)); } }
   const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const l = new T.LineSegments(g, mCian); l.renderOrder = 12; dial.add(l); }
  { const an = new T.Mesh(new T.RingGeometry(rDial - .004, rDial + .004, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0x7fe7ff, depthTest: false, transparent: true, opacity: .9, side: T.DoubleSide})); an.renderOrder = 12; dial.add(an); }
  dial.position.y = yC0; nCarro.add(dial);
  const aguja = new T.Mesh(new T.BoxGeometry(rDial + .03, .008, .012), mAmb); aguja.position.set((rDial + .03) / 2, yC0, 0); aguja.renderOrder = 13; nAnt.add(aguja);
  veh.add(mecan);
  const huella = new T.Group(); root.add(huella);
  const anMat = new T.MeshBasicMaterial({color: 0x3ecf8e, transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide}), anDisc = new T.MeshBasicMaterial({color: 0x3ecf8e, transparent: true, opacity: .14, depthWrite: false, side: T.DoubleSide});
  let anillo = null, anR = [-1, -1];
  const rect = new T.LineLoop(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)), new T.LineBasicMaterial({color: 0xf5b83d, transparent: true, opacity: .95, depthWrite: false}));
  const rectF = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0xf5b83d, transparent: true, opacity: .07, depthWrite: false})); rect.frustumCulled = false; rect.renderOrder = rectF.renderOrder = 2;
  huella.add(rect, rectF); huella.visible = !alm;
  const HF = 42 * RAD, VF = 33 * RAD;
  const K = {kp: alm ? 30 : 16, ki: alm ? 2 : 1, kd: alm ? 8.5 : 6.5, ky: alm ? 6 : 3};
  const W = {med: alm ? 0 : 3, dir: 250, raf: alm ? 0 : 30, vec: new T.Vector3(), gust: new T.Vector3(), dist: new T.Vector3()};
  const st = {p: new T.Vector3(arena.inicio.x, cgY, arena.inicio.z), v: new T.Vector3(), q: new T.Quaternion().setFromAxisAngle(UP, arena.inicio.yaw), w: new T.Vector3(), estado: 'desarmado', tEst: 0,
   hold: false, pHold: new T.Vector3(), zHold: cgY, iF: 0, iR: 0, iZ: 0, iRo: 0, iPi: 0, rd: 0, pd: 0, E: Wh, Pel: 0, tc: 1, demo: true, auto: null, suelo: true, guard: true, contactos: 0, tCont: -9, hit: '', prox: {d: 99, n: ''}, wp: 0, tDemo: 0,
   sF: 0, sR: 0, sY: 0, sZ: 0, autoAterr: false};
  const A = {k: 0, kT: 0, kv: 0, az: 0, azT: 0, azv: 0, giro: false, recoger: false, manual: false, vLin: alm ? 19 : 24, vAz: 60, aAz: 120};
  const V = {xray: false, corte: false, patron: true, vant: false};
  const plano = new T.Plane(), hist = [];
  S.ctl.innerHTML = `<span class="g4-gl">Vuelo</span><button class="btn s" data-act="armar">Arrancar motores</button><button class="btn s" data-act="despegar">Despegar</button><button class="btn s" data-act="aterrizar">Aterrizar</button>
   <span class="g4-sep"></span><span class="g4-gl">Antena</span><button class="btn s" data-act="antena">Desplegar y girar</button><button class="btn s" data-act="recoger">Recoger</button>
   <button class="btn s on" data-act="patron">Zona de lectura</button>
   <span class="g4-sep"></span><button class="btn s on" data-act="demo">Demo</button><span class="sp"></span>${pad('<div class="g4-pad v"><button class="btn s" data-k="ArrowUp" title="Subir" aria-label="Subir">▲</button><button class="btn s" data-k="ArrowDown" title="Bajar" aria-label="Bajar">▼</button></div>')}`;
  S.side.innerHTML = `<div class="card"><h3>Parcela de prueba</h3>
    <div class="g4-sec">Viento</div>
    ${sl('viento', 'Viento medio', 0, 14, .5, W.med, 'm/s')}${sl('dir', 'Viene del', 0, 355, 5, W.dir, '°')}${sl('rafagas', 'Rachas', 0, 100, 5, W.raf, '%')}
    <div class="g4-sec">Batería</div>
    <label class="g4-sl"><span>Tiempo</span><select class="in" data-in="tc"><option value="1">Real</option><option value="10">10 veces más rápido</option><option value="60">60 veces más rápido</option></select><b></b></label>
    <div class="g4-note">Con viento fuerte el dron se inclina más para mantenerse y gasta más batería; por encima de 10 m/s no debe volar.</div></div>
   <div class="card"><h3>Antena giratoria</h3>${sl('carrera', 'Despliegue', 0, 100, 1, 0, '%')}${sl('azimut', 'Orientación', 0, 359, 1, 0, '°')}
    <div class="g4-ro" data-x="antro"></div>
    <div class="g4-sec">Lectura de crotales</div><div data-x="rf" class="g4-ro"></div>
    <div class="g4-note">La antena gira bajo el dron y lee los crotales electrónicos que pasan por su zona de lectura (anillo verde); a más altura, el dron cuenta el ganado por imagen.</div></div>`;
  S.teclas('<b>W</b>/<b>S</b> avance · <b>A</b>/<b>D</b> lateral · <b>Q</b>/<b>E</b> (<b>←</b>/<b>→</b>) giro · <b>↑</b>/<b>↓</b> altura · <b>Espacio</b> arrancar motores · <b>T</b> despegar · <b>L</b> aterrizar · <b>C</b> cámara');
  S.setCam(alm ? 'persecucion' : 'orbita', alm ? {th: Math.PI, ph: 1.25, d: 3.6, dCh: 3.4, hCh: 1.1, dTop: 9} : {th: 2.45, ph: 1.18, d: 7.5, dCh: 7, hCh: 2.4, dTop: 16});
  const marcar = () => S.ctl.querySelectorAll('[data-act]').forEach(b => { const a = b.dataset.act; if (a in V) b.classList.toggle('on', V[a]); if (a === 'demo') b.classList.toggle('on', st.demo);
   if (a === 'armar') b.textContent = st.estado === 'desarmado' ? 'Arrancar motores' : 'Parar motores'; });
  const FADE = {Blanco: .1, 'Gris satinado': .1, Marino: .14, Resina: .1, Grafito: .14, Caucho: .2, Vidrio: .2, Turquesa: .14, 'Goma aro': .1, Metal: .16, Bateria: .3, Circuito: .35};
  let bordes = null;
  function aplicarVista() {
   const xr = V.xray, cut = V.corte;
   if (xr && !bordes) { bordes = []; const em = new T.LineBasicMaterial({color: 0x9fe4ff, transparent: true, opacity: .5, depthWrite: false});
    veh.traverse(o => { if (o.isMesh && o.userData.fija && !matsA.has((parteDe(o) || {}).name + '|' + o.userData.mat) && ['Blanco', 'Gris satinado', 'Marino', 'Turquesa'].includes(o.userData.mat) && o.geometry.index && o.geometry.index.count < 40000) {
     const l = new T.LineSegments(new T.EdgesGeometry(o.geometry, 28), em); l.renderOrder = 7; o.add(l); bordes.push(l); } }); }
   if (bordes) bordes.forEach(b => b.visible = xr);
   matsC.forEach(mt => { const f = FADE[mt.userData.mat] ?? .2; mt.transparent = xr || mt.userData.base.t; mt.opacity = xr ? f * 1.5 : mt.userData.base.o; mt.depthWrite = !xr; mt.clippingPlanes = cut ? [plano] : null;
    mt.emissive.setRGB(...(xr ? [.05, .13, .18] : [0, 0, 0])); mt.needsUpdate = true; });
   matsA.forEach(mt => { const r = mt.userData.rol, n = mt.userData.mat, casco = r === 'antena' && (n === 'Blanco' || n === 'Marino'); const f = xr && casco ? .16 : xr && r === 'antena' && n === 'Circuito' ? .42 : 1;
    mt.transparent = f < 1; mt.opacity = f; mt.depthWrite = f >= 1; mt.emissive.setRGB(0, 0, 0);
    if (xr) { if (r === 'guia') mt.emissive.setRGB(.04, .3, .42); else if (r === 'carro' && n !== 'Cobre') mt.emissive.setRGB(.35, .22, .02); else if (n === 'Circuito') mt.emissive.setRGB(.04, .28, .1); }
    mt.clippingPlanes = cut && casco ? [plano] : null; mt.needsUpdate = true; });
   S.R.localClippingEnabled = cut; marcar();
  }
  function armar() { if (st.estado === 'desarmado' && st.E > 0) { st.estado = 'armando'; st.tEst = 0; } }
  function desarmar() { if (st.suelo && st.estado !== 'vuelo') { st.estado = 'desarmado'; st.tEst = 0; st.auto = null; } }
  function despegar() { if (st.E < Wh * reserva * .5) return; if (st.estado === 'desarmado') { armar(); st.auto = 'despegar'; } else if (st.estado === 'armado') { st.estado = 'vuelo'; st.tEst = 0; st.zHold = cgY + (alm ? 1.5 : 3); st.hold = false; } else if (st.estado === 'armando') st.auto = 'despegar'; }
  function aterrizar() { if (st.estado === 'vuelo') { st.estado = 'aterrizando'; st.tEst = 0; } }
  const manual = () => { if (st.demo) { st.demo = false; marcar(); } };
  function act(a) {
   if (a === 'armar') { manual(); st.estado === 'desarmado' ? armar() : desarmar(); }
   else if (a === 'despegar') { manual(); despegar(); } else if (a === 'aterrizar') { manual(); aterrizar(); }
   else if (a === 'antena') { A.manual = true; A.kT = 1; A.giro = true; A.recoger = false; }
   else if (a === 'recoger') { A.manual = true; A.recoger = true; }
   else if (a === 'xray' || a === 'corte') { V[a] = !V[a]; aplicarVista(); }
   else if (a === 'patron') { V.patron = !V.patron; marcar(); }
   else if (a === 'vant') { V.vant = !V.vant;
    if (V.vant) { V.patron0 = V.patron; V.patron = false; if (!V.xray) { V.xray = true; aplicarVista(); } S.setCam('orbita', {d: alm ? .8 : 1.0, ph: alm ? .78 : 2.12, th: S.camS.th}); }
    else { V.patron = V.patron0 !== false; S.setCam('orbita', {d: alm ? 4.2 : 7.5, ph: 1.18, th: S.camS.th}); } marcar(); }
   else if (a === 'demo') { st.demo = !st.demo; if (st.demo) A.manual = false; marcar(); }
   else if (a === 'inv' && arena.tags) { arena.tags.leido.fill(-99); arena.tags.n = 0; if (arena.tags.est) arena.tags.est.fill(0); arena.tags.base.forEach((c, i) => arena.tags.im.setColorAt(i, c)); arena.tags.im.instanceColor.needsUpdate = true; }
  }
  function input(k, v) {
   if (k === 'viento') W.med = v; else if (k === 'dir') W.dir = v; else if (k === 'rafagas') W.raf = v; else if (k in K) K[k] = v; else if (k === 'tc') st.tc = v; else if (k === 'guard') st.guard = !!v;
   else if (k === 'carrera') { A.manual = true; A.recoger = false; A.kT = v / 100; }
   else if (k === 'azimut') { A.manual = true; A.recoger = false; A.giro = false; A.azT = A.az + envA((v - A.az) * RAD) / RAD; }
  }
  function tecla(code) {
   if (code === 'Space') { manual(); st.estado === 'desarmado' ? armar() : desarmar(); return true; }
   if (code === 'KeyT') { manual(); despegar(); return true; } if (code === 'KeyL') { manual(); aterrizar(); return true; }
   if (code === 'KeyP') { act('patron'); return true; }
   return false;
  }
  function antena(dt) {
   if (A.recoger) { A.giro = false; const near = Math.round(A.az / 360) * 360; A.azT = near; if (Math.abs(A.az - near) < .8 && Math.abs(A.azv) < 3) { A.kT = 0; A.recoger = false; } }
   const wT = A.giro ? A.vAz : cl((A.azT - A.az) * 2.2, -A.vAz, A.vAz);
   A.azv += cl(wT - A.azv, -A.aAz * dt, A.aAz * dt); A.az += A.azv * dt;
   const vk = A.vLin / carrera, d = cl(A.kT - A.k, -vk * dt, vk * dt); A.kv = dt > 0 ? d / dt * carrera : 0; A.k += d;
  }
  const wrap = a => envA(a);
  function demo(dt, e) {
   if (st.estado === 'desarmado') { if (st.tEst > .6) armar(); return null; }
   if (st.estado === 'armado') { if (st.tEst > .8) despegar(); return null; }
   if (st.estado !== 'vuelo') return null;
   st.tDemo += dt; if (!A.manual) { A.kT = 1; A.giro = true; A.recoger = false; }
   let vW, zT;
   if (!alm) { const dx = st.p.x, dz = st.p.z, r = Math.hypot(dx, dz), rx = r > .1 ? dx / r : 1, rz = r > .1 ? dz / r : 0, sp = 2.2, R0 = 9;
    vW = new T.Vector3(rz * sp + rx * cl(.6 * (R0 - r), -1.5, 1.5), 0, -rx * sp + rz * cl(.6 * (R0 - r), -1.5, 1.5)); zT = cgY + ((st.tDemo % 46) < 28 ? 2.6 : 14); }
   else { const R = arena.ruta, w = R[st.wp % R.length], w0 = R[(st.wp + R.length - 1) % R.length], d = new T.Vector3(w[0] - st.p.x, 0, w[2] - st.p.z), dist = d.length(); zT = w[1] + cgY;
    if (dist < .5 && Math.abs(st.p.y - zT) < .35) st.wp++;
    vW = dist > 1e-3 ? d.multiplyScalar(Math.min(1.3, dist * .9) / dist) : new T.Vector3();
    const sx = w[0] - w0[0], sz = w[2] - w0[2], L2 = sx * sx + sz * sz;
    if (L2 > 1e-6) { const k = cl(((st.p.x - w0[0]) * sx + (st.p.z - w0[2]) * sz) / L2, 0, 1); vW.x += 1.4 * (w0[0] + sx * k - st.p.x); vW.z += 1.4 * (w0[2] + sz * k - st.p.z); } }
   const vh = Math.hypot(vW.x, vW.z), yawT = vh > .3 ? Math.atan2(-vW.z, vW.x) : e.y;
   return {vW, zT, r: cl(1.4 * wrap(yawT - e.y) / rMax, -1, 1)};
  }
  const eu = new T.Euler(), qY = new T.Quaternion(), vt = new T.Vector3(), Fw = new T.Vector3(), tau = new T.Vector3(), dq = new T.Quaternion(), ax = new T.Vector3(), cp = new T.Vector3(), nn = new T.Vector3();
  function obstaculos(fn) {
   const L = arena.lim, p = st.p;
   fn(p.x - L.x0, nn.set(1, 0, 0), 'pared'); fn(L.x1 - p.x, nn.set(-1, 0, 0), 'pared'); fn(p.z - L.z0, nn.set(0, 0, 1), 'pared'); fn(L.z1 - p.z, nn.set(0, 0, -1), 'pared'); fn(L.y1 - p.y, nn.set(0, -1, 0), 'techo');
   arena.obst.forEach(b => { cp.copy(p).clamp(b.min, b.max); const d = p.distanceTo(cp); if (d > 1e-6) nn.copy(p).sub(cp).divideScalar(d); else nn.set(0, 1, 0); fn(d, nn, b.nombre); });
  }
  function paso(h, c) {
   eu.setFromQuaternion(st.q, 'YZX'); const yaw = eu.y, pit = eu.z, rol = eu.x, cy = Math.cos(yaw), sy = Math.sin(yaw);
   const vf = st.v.x * cy - st.v.z * sy, vr = st.v.x * sy + st.v.z * cy, vuelo = st.estado === 'vuelo' || st.estado === 'aterrizando';
   let F = 0, tx = 0, ty = 0, tz = 0;
   if (vuelo) {
    let vfd = 0, vrd = 0, vzd;
    if (c.man) { vfd = c.f * vmax; vrd = c.rr * vmax; st.hold = false; }
    else if (c.vW) { vfd = c.vW.x * cy - c.vW.z * sy; vrd = c.vW.x * sy + c.vW.z * cy; st.hold = false; }
    else { if (!st.hold && Math.hypot(vf, vr) < .35) { st.hold = true; st.pHold.copy(st.p); }
     if (st.hold) { const wx = cl(.9 * (st.pHold.x - st.p.x), -2, 2), wz = cl(.9 * (st.pHold.z - st.p.z), -2, 2); vfd = wx * cy - wz * sy; vrd = wx * sy + wz * cy; } }
    if (st.estado === 'aterrizando') { vzd = st.p.y - cgY > 1.2 ? -1.2 : -.45; st.zHold = st.p.y; }
    else if (Math.abs(c.z) > .05) { vzd = c.z * vzMax; st.zHold = Math.min(arena.techo, st.p.y); }
    else { if (c.zT != null) st.zHold = c.zT; st.zHold = Math.min(st.zHold, arena.techo); vzd = cl(1.1 * (st.zHold - st.p.y), -vzMax, vzMax); }
    if (arena.interior && st.guard) {
     const vd = new T.Vector3(vfd * cy + vrd * sy, vzd, -vfd * sy + vrd * cy);
     obstaculos((d, n) => { const lib = d - rDron; if (lib > 2) return; const lim = Math.max(0, 1.1 * (lib - .3)), hacia = -vd.dot(n); if (hacia > lim) vd.addScaledVector(n, hacia - lim); });
     vfd = vd.x * cy - vd.z * sy; vrd = vd.x * sy + vd.z * cy; vzd = vd.y;
    }
    const aMax = G * Math.tan(tiltMax), aF = cl(1.6 * (vfd - vf) + st.iF, -aMax, aMax), aR = cl(1.6 * (vrd - vr) + st.iR, -aMax, aMax);
    st.iF = cl(st.iF + .5 * (vfd - vf) * h, -3, 3); st.iR = cl(st.iR + .5 * (vrd - vr) * h, -3, 3);
    st.pd = -Math.atan(aF / G); st.rd = Math.atan(aR / G);
    const az = 2.6 * (vzd - st.v.y) + st.iZ; st.iZ = cl(st.iZ + 1.2 * (vzd - st.v.y) * h, -4, 4);
    F = m * (G + az) / Math.max(.6, Math.cos(rol) * Math.cos(pit));
    const er = st.rd - rol, ep = st.pd - pit; st.iRo = cl(st.iRo + er * h, -.4, .4); st.iPi = cl(st.iPi + ep * h, -.4, .4);
    tx = J.x * (K.kp * er + K.ki * st.iRo - K.kd * st.w.x); tz = J.z * (K.kp * ep + K.ki * st.iPi - K.kd * st.w.z); ty = J.y * K.ky * (c.r * rMax - st.w.y);
   } else { st.rd = st.pd = 0; }
   rot.forEach((r, i) => { let wc = 0;
    if (st.estado === 'armando') wc = st.tEst > i * .22 ? wIdle : 0; else if (st.estado === 'armado') wc = wIdle;
    else if (vuelo) { const Ti = PI6[i][0] * F + PI6[i][1] * tx + PI6[i][2] * ty + PI6[i][3] * tz; r.Tc = Ti; wc = cl(Math.sqrt(Math.max(0, Ti) / kT), wIdle, wMax); }
    if (st.E <= 0) wc = 0; r.wc = wc; r.w += (wc - r.w) * Math.min(1, h / tauM); });
   let Tt = 0, Pm = 0; tau.set(0, 0, 0);
   rot.forEach(r => { r.T = kT * r.w * r.w; Tt += r.T; tau.x += -r.p.z * r.T; tau.z += r.p.x * r.T; tau.y += -r.s * kQ * r.w * r.w; Pm += kP * r.w ** 3; });
   if (!st.suelo) tau.add(W.dist);
   tau.x -= .25 * J.x * st.w.x; tau.y -= .25 * J.y * st.w.y; tau.z -= .25 * J.z * st.w.z;
   Fw.set(0, Tt, 0).applyQuaternion(st.q); vt.copy(st.v).sub(W.vec); const vrel = vt.length();
   Fw.addScaledVector(vt, -.5 * RHO * CdA * vrel); Fw.y -= m * G;
   st.v.addScaledVector(Fw, h / m); st.p.addScaledVector(st.v, h);
   const w = st.w, jx = J.x * w.x, jy = J.y * w.y, jz = J.z * w.z;
   w.x += (tau.x - (w.y * jz - w.z * jy)) / J.x * h; w.y += (tau.y - (w.z * jx - w.x * jz)) / J.y * h; w.z += (tau.z - (w.x * jy - w.y * jx)) / J.z * h;
   const wn = w.length(); if (wn > 1e-9) { dq.setFromAxisAngle(ax.copy(w).divideScalar(wn), wn * h); st.q.multiply(dq).normalize(); }
   st.suelo = false;
   if (st.p.y <= cgY) { st.p.y = cgY; if (st.v.y < 0) st.v.y = 0; st.suelo = true;
    if (Tt < m * G * .97) { const fr = Math.exp(-8 * h); st.v.x *= fr; st.v.z *= fr; eu.setFromQuaternion(st.q, 'YZX'); qY.setFromAxisAngle(UP, eu.y); st.q.slerp(qY, Math.min(1, 10 * h)); st.w.multiplyScalar(Math.exp(-12 * h)); st.iRo = st.iPi = st.iF = st.iR = 0; } }
   if (arena.interior) { let hit = ''; obstaculos((d, n, nom) => { if (d < rDron) { st.p.addScaledVector(n, rDron - d); const vn = st.v.dot(n); if (vn < 0) st.v.addScaledVector(n, -1.35 * vn); hit = nom; } });
    if (hit) { if (S.t - st.tCont > .8) st.contactos++; st.tCont = S.t; st.hit = hit; st.w.multiplyScalar(.85); } }
   const vh = Math.hypot(vt.x, vt.z), fTL = 1 - (1 - Pcr / Ph) * Math.pow(Math.min(1, vh / vcr), 1.5);
   st.Pel = (vuelo ? Pm * fTL : Pm) + (st.estado === 'desarmado' ? Pav * .5 : Pav); st.E = Math.max(0, st.E - st.Pel * h * st.tc / 3600);
  }
  function viento(dt) {
   const b = (W.dir + 180) * RAD, s = W.raf / 100, sig = W.med * s * .5 + s * .7, tg = 2.2;
   ['x', 'y', 'z'].forEach(k => { W.gust[k] += -W.gust[k] / tg * dt + sig * (k === 'y' ? .35 : 1) * Math.sqrt(2 * dt / tg) * randn(); W.dist[k] += -W.dist[k] / .6 * dt + .09 * sig * m * Rb * Math.sqrt(2 * dt / .6) * randn() * (k === 'y' ? .3 : 1); });
   W.vec.set(Math.sin(b) * W.med, 0, -Math.cos(b) * W.med).add(W.gust);
   if (arena.manga) { const vw = Math.hypot(W.vec.x, W.vec.z); arena.manga.rotation.set(0, Math.atan2(-W.vec.z, W.vec.x), -(1 - Math.min(1, vw / 7)) * 70 * RAD, 'YZX'); }
   if (arena.rachas) { const R = arena.rachas, pa = R.obj.geometry.attributes.position, vw = W.vec.length(); R.obj.visible = vw > .4; R.obj.material.opacity = Math.min(.4, vw / 18);
    R.pts.forEach((p, i) => { p.addScaledVector(W.vec, dt); const rx = p.x - st.p.x, rz = p.z - st.p.z;
     if (Math.abs(rx) > 15 || Math.abs(rz) > 15 || p.y > st.p.y + 7 || p.y < .2) { p.set(st.p.x - W.vec.x / Math.max(.1, vw) * 14 + (Math.random() - .5) * 26, Math.max(.3, st.p.y + (Math.random() - .5) * 9), st.p.z - W.vec.z / Math.max(.1, vw) * 14 + (Math.random() - .5) * 26); }
     pa.setXYZ(i * 2, p.x, p.y, p.z); pa.setXYZ(i * 2 + 1, p.x - W.vec.x * .22, p.y - W.vec.y * .22, p.z - W.vec.z * .22); }); pa.needsUpdate = true; }
  }
  const antW = new T.Vector3(), boreW = new T.Vector3(), qW = new T.Quaternion(), dvec = new T.Vector3();
  function radios(dh) {
   let rin = -1, rout = -1; for (let rho = 0; rho <= Rr + .01; rho += .04) { const th = Math.atan2(rho, Math.abs(dh)), dist = Math.hypot(rho, dh); if (dist <= Rr * Math.sqrt(gain(Math.abs(th - squint)))) { if (rin < 0) rin = rho; rout = rho; } }
   return [rin, rout];
  }
  let nLeidos = 0, nVistos = 0, enHaz = 0; const CL = new T.Color(), CV = new T.Color(.1, .95, .35), CT = new T.Color(.15, .5, .45);
  function rfUpdate(t) {
   lob.getWorldPosition(antW); lob.getWorldQuaternion(qW); boreW.copy(bore).applyQuaternion(qW);
   const lee = p => { dvec.copy(p).sub(antW); const d = dvec.length(); return d <= Rr * Math.sqrt(gain(Math.acos(cl(dvec.dot(boreW) / Math.max(1e-6, d), -1, 1)))); };
   if (!alm) {
    eu.setFromQuaternion(st.q, 'YZX'); const yaw = eu.y, cy = Math.cos(yaw), sy = Math.sin(yaw), hc = Math.max(.05, st.p.y - cgY + .3), a = hc * Math.tan(VF), b = hc * Math.tan(HF);
    nLeidos = 0; nVistos = 0;
    arena.vacas.forEach(v => { if (lee(v.pc)) v.leido = t; const dx = v.g.position.x - st.p.x, dz = v.g.position.z - st.p.z, df = dx * cy - dz * sy, dr = dx * sy + dz * cy, vis = Math.abs(df) <= a && Math.abs(dr) <= b && st.p.y - cgY > 1.5;
     const on = t - v.leido < 2.5; if (on) nLeidos++; if (vis) nVistos++; v.mat.emissive.setRGB(on ? .1 : vis ? .5 : 0, on ? 1 : vis ? .3 : 0, on ? .35 : 0); });
    const pa = rect.geometry.attributes.position, c = [[a, b], [a, -b], [-a, -b], [-a, b]];
    c.forEach(([f, r], i) => pa.setXYZ(i, st.p.x + f * cy + r * sy, .05, st.p.z - f * sy + r * cy)); pa.needsUpdate = true; rect.geometry.computeBoundingSphere();
    rectF.position.set(st.p.x, .04, st.p.z); rectF.rotation.y = yaw; rectF.scale.set(2 * a, 1, 2 * b);
    rect.visible = rectF.visible = st.p.y - cgY > 1.5;
    const [ri, ro] = radios(antW.y - collarY);
    if (ro > 0 && V.patron) { if (Math.abs(ri - anR[0]) > .03 || Math.abs(ro - anR[1]) > .03) { if (anillo) { huella.remove(anillo); anillo.children.forEach(o => o.geometry.dispose()); }
      anillo = new T.Group(); const r0 = Math.max(0, ri), a1 = new T.Mesh(new T.RingGeometry(Math.max(0, ro - .06), ro, 96), anMat), a2 = new T.Mesh(new T.RingGeometry(r0, ro, 96), anDisc);
      if (r0 > .05) { const a3 = new T.Mesh(new T.RingGeometry(r0, r0 + .05, 96), anMat); a3.rotation.x = -Math.PI / 2; anillo.add(a3); }
      [a1, a2].forEach(o => { o.rotation.x = -Math.PI / 2; anillo.add(o); }); anillo.renderOrder = 3; huella.add(anillo); anR = [ri, ro]; }
     anillo.visible = true; anillo.position.set(antW.x, collarY, antW.z); } else if (anillo) anillo.visible = false;
    S.huellaTxt = {ro, ri, dh: antW.y - collarY, a, b};
   } else {
    const tg = arena.tags, est = tg.est || (tg.est = new Uint8Array(tg.list.length)); let cambio = false; enHaz = 0;
    tg.list.forEach((x, i) => { let e = tg.leido[i] < -50 ? 0 : t - tg.leido[i] < 2.5 ? 1 : 2;
     if (Math.abs(x.p.x - antW.x) <= Rr + .5 && Math.abs(x.p.z - antW.z) <= Rr + .5 && Math.abs(x.p.y - antW.y) <= Rr + .5 && lee(x.p)) { if (tg.leido[i] < -50) tg.n++; tg.leido[i] = t; e = 1; enHaz++; }
     if (e !== est[i]) { est[i] = e; cambio = true; tg.im.setColorAt(i, e === 0 ? tg.base[i] : CL.copy(tg.base[i]).lerp(e === 1 ? CV : CT, e === 1 ? .85 : .55)); } });
    if (cambio) tg.im.instanceColor.needsUpdate = true;
   }
  }
  const eF = new T.Euler(); let tHist = 0;
  function update(dt, t) {
   eF.setFromQuaternion(st.q, 'YZX');
   const k = cd => S.k(cd), sF = (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0), sR = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), sY = (k('KeyQ') || k('ArrowLeft') ? 1 : 0) - (k('KeyE') || k('ArrowRight') ? 1 : 0), sZ = (k('ArrowUp') ? 1 : 0) - (k('ArrowDown') ? 1 : 0);
   if (sF || sR || sY || sZ) { manual(); if (st.auto === 'despegar' && !sZ) st.auto = null; }
   if (sZ > 0 && st.estado === 'armado') despegar(); if (sZ > 0 && st.estado === 'desarmado') { armar(); st.auto = 'despegar'; }
   const kk = Math.min(1, dt * 7); st.sF += (sF - st.sF) * kk; st.sR += (sR - st.sR) * kk; st.sY += (sY - st.sY) * kk; st.sZ += (sZ - st.sZ) * kk;
   st.tEst += dt;
   if (st.estado === 'armando' && st.tEst > 6 * .22 + .5) { st.estado = 'armado'; st.tEst = 0; }
   if (st.estado === 'armado' && st.auto === 'despegar' && st.tEst > .3) { st.auto = null; despegar(); }
   if (st.estado === 'aterrizando' && st.suelo && st.tEst > .5 && Math.abs(st.v.y) < .05) { st.estado = 'armado'; st.tEst = 0; st.autoAterr = false; }
   if (st.estado === 'armado' && !st.demo && st.tEst > 6 && st.suelo) desarmar();
   if (st.E < Wh * reserva * .5 && st.estado === 'vuelo') { aterrizar(); st.autoAterr = true; }
   let c = {man: false, f: 0, rr: 0, r: st.sY, z: st.sZ, vW: null, zT: null};
   if (Math.abs(st.sF) > .03 || Math.abs(st.sR) > .03) { c.man = true; c.f = st.sF; c.rr = st.sR; }
   if (st.demo) { const d = demo(dt, eF); if (d) Object.assign(c, d); }
   viento(dt); antena(dt);
   const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let i = 0; i < n; i++) paso(h, c);
   veh.quaternion.copy(st.q); veh.position.copy(st.p).sub(vt.set(0, cgY, 0).applyQuaternion(st.q));
   C.animateG4(veh, 0, {rpm: 0, antena: A.k, azimut: A.az});
   rot.forEach(r => { r.ang += Math.min(r.w, 38) * dt; r.g.rotation.y = r.s * r.ang; r.disc.material.opacity = cl((r.w / wH - .12) * .5, 0, .3); });
   lob.visible = env.visible = V.patron && S.camS.modo !== 'cabina'; lob.children[0].material.opacity = .1 + .12 * A.k;
   mecan.visible = dial.visible = aguja.visible = V.xray || V.corte || V.vant; marca.position.set(xR - .012, yC0 + sgnC * A.k * carrera / 1000, 0);
   matsA.forEach(mt => { if (mt.userData.mat === 'Cobre') { const g = Math.abs(A.azv) / A.vAz; mt.emissive.setRGB(1, .42, .12).multiplyScalar(V.xray ? .25 + .9 * g : .12 * g); } });
   if (V.corte) { vt.copy(st.p).sub(S.cam.position); vt.y = 0; if (vt.lengthSq() < 1e-6) vt.set(1, 0, 0); plano.setFromNormalAndCoplanarPoint(vt.normalize(), st.p); }
   rfUpdate(t);
   tHist += dt; if (tHist > 1 / 30) { tHist = 0; eF.setFromQuaternion(st.q, 'YZX'); hist.push([eF.x / RAD, st.rd / RAD, eF.z / RAD, st.pd / RAD]); if (hist.length > 180) hist.shift(); }
  }
  const pw = new T.Vector3();
  function frame() {
   dibRPM();
   if (!alm && S.huellaTxt) { const H = S.huellaTxt;
    if (H.ro > 0 && V.patron) S.pill('uhf', pw.set(antW.x + H.ro, collarY, antW.z), `Lectura ${f1(H.ro)} m`, 'v');
    else if (V.patron && st.p.y - cgY > 1) S.pill('uhf', pw.set(st.p.x, collarY, st.p.z), `Fuera de alcance de lectura`, 'r');
    if (rect.visible) S.pill('cam', pw.set(st.p.x + H.a * Math.cos(eF.y) + H.b * Math.sin(eF.y), .05, st.p.z - H.a * Math.sin(eF.y) + H.b * Math.cos(eF.y)), `Cámara ${f0(2 * H.a)} × ${f0(2 * H.b)} m`); }
  }
  function dibRPM() {
   const cv = S.q('rpm'); if (!cv || !cv.clientWidth) return; const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
   if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
   const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
   const cx = w / 2, cy = h / 2 + 4, rr = Math.min(29, h * .14), sc = (Math.min(w, h) / 2 - rr - 6) / Rb;
   g.strokeStyle = '#2a3b44'; g.lineWidth = 3; rot.forEach(r => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + r.p.z * sc, cy - r.p.x * sc); g.stroke(); });
   g.fillStyle = '#131d22'; g.beginPath(); g.arc(cx, cy, 22, 0, 7); g.fill(); g.strokeStyle = '#2a3b44'; g.stroke();
   g.fillStyle = '#f5b83d'; g.beginPath(); g.moveTo(cx, cy - 18); g.lineTo(cx - 5, cy - 10); g.lineTo(cx + 5, cy - 10); g.fill();
   g.textAlign = 'center'; g.fillStyle = '#e9f1f4'; g.font = '600 10.5px ui-monospace,Consolas,monospace'; g.fillText(f0(st.Pel) + ' W', cx, cy + 5);
   const est = st.estado === 'armando';
   rot.forEach((r, i) => { const x = cx + r.p.z * sc, y = cy - r.p.x * sc, f = cl(r.w / wMax, 0, 1), a0 = .75 * Math.PI;
    g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#1d2a31'; g.beginPath(); g.arc(x, y, rr, a0, a0 + 1.5 * Math.PI); g.stroke();
    if (f > .002) { g.strokeStyle = r.s > 0 ? '#2dd4bf' : '#f5b83d'; g.beginPath(); g.arc(x, y, rr, a0, a0 + 1.5 * Math.PI * f); g.stroke(); }
    const ah = a0 + 1.5 * Math.PI * wH / wMax; g.lineCap = 'butt'; g.lineWidth = 2; g.strokeStyle = '#e9f1f4'; g.beginPath(); g.moveTo(x + Math.cos(ah) * (rr - 6), y + Math.sin(ah) * (rr - 6)); g.lineTo(x + Math.cos(ah) * (rr + 6), y + Math.sin(ah) * (rr + 6)); g.stroke();
    g.fillStyle = r.w > 1 ? '#e9f1f4' : '#566c76'; g.font = '600 11px ui-monospace,Consolas,monospace'; g.fillText(f0(r.w * 60 / 2 / Math.PI), x, y + 2);
    g.fillStyle = est && st.tEst > i * .22 && st.tEst < i * .22 + .4 ? '#f5b83d' : '#8aa1ab'; g.font = '10px system-ui,sans-serif'; g.fillText(`M${i + 1} ${r.s > 0 ? '↺' : '↻'}`, x, y + rr - 1); });
   const gc = S.q('graf'); if (!gc || !gc.clientWidth) return; const W2 = gc.clientWidth, H2 = gc.clientHeight;
   if (gc.width !== Math.round(W2 * dpr) || gc.height !== Math.round(H2 * dpr)) { gc.width = Math.round(W2 * dpr); gc.height = Math.round(H2 * dpr); }
   const q = gc.getContext('2d'); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.clearRect(0, 0, W2, H2);
   const mx = Math.max(5, ...hist.map(r => Math.max(...r.map(Math.abs)))) * 1.1, Y = v => H2 / 2 - v / mx * (H2 / 2 - 6), X = i => 30 + i / 179 * (W2 - 34);
   q.strokeStyle = '#1d2a31'; q.lineWidth = 1; [-1, 0, 1].forEach(s => { q.beginPath(); q.moveTo(30, Y(s * mx / 1.1)); q.lineTo(W2 - 4, Y(s * mx / 1.1)); q.stroke(); });
   q.fillStyle = '#566c76'; q.font = '10px ui-monospace,Consolas,monospace'; q.textAlign = 'right'; q.fillText(f0(mx / 1.1) + '°', 27, Y(mx / 1.1) + 3); q.fillText('0', 27, Y(0) + 3); q.fillText('−' + f0(mx / 1.1) + '°', 27, Y(-mx / 1.1) + 3);
   [[0, '#2dd4bf', 2], [1, '#2dd4bf', 1], [2, '#f5b83d', 2], [3, '#f5b83d', 1]].forEach(([k, c, lw]) => { q.strokeStyle = c; q.lineWidth = lw; q.globalAlpha = lw > 1 ? 1 : .55; q.beginPath(); hist.forEach((r, i) => i ? q.lineTo(X(i), Y(r[k])) : q.moveTo(X(i), Y(r[k]))); q.stroke(); });
   q.globalAlpha = 1;
  }
  const ESTX = {desarmado: 'MOTORES PARADOS', armando: 'ARRANCANDO MOTORES', armado: 'LISTO · EN TIERRA', vuelo: 'EN VUELO', aterrizando: 'ATERRIZANDO'};
  function hud() {
   eF.setFromQuaternion(st.q, 'YZX'); const agl = st.p.y - cgY, vh = Math.hypot(st.v.x, st.v.z), soc = st.E / Wh, tl = Math.max(0, (st.E - Wh * reserva) * 60 / Math.max(1, st.Pel)), rpm = avg(rot.map(r => r.w)) * 60 / 2 / Math.PI;
   const est = ESTX[st.estado] + (st.estado === 'vuelo' && st.hold ? ' · QUIETO' : '') + (st.demo ? ' · DEMO' : '');
   const r = [['Altura', f1(agl) + ' m'], ['V. vertical', fs(st.v.y, 1) + ' m/s'], ['V. suelo', f1(vh) + ' m/s'], ['Rumbo', rumbo(eF.y) + '°'], ['Inclinación', f1(Math.hypot(eF.x, eF.z) / RAD) + '°'],
    ['Viento', f1(Math.hypot(W.vec.x, W.vec.z)) + ' m/s'], ['Batería', f0(soc * 100) + ' % · ' + (st.Pel > Pav * 1.5 ? f0(tl) + ' min' : '—')]];
   if (alm) r.push(['Proximidad', st.prox.d < 20 ? f1(st.prox.d) + ' m' : '—']);
   return `<div class="ht">${est}</div><div class="hg">${r.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('')}</div>`;
  }
  function side() {
   if (alm) { let best = {d: 99, n: ''}; obstaculos((d, n, nom) => { if (d - rDron < best.d) best = {d: d - rDron, n: nom}; }); st.prox = best; }
   const ro = S.q('antro'); if (ro) ro.innerHTML = `<span>Despliegue</span> ${f0(A.k * 100)} % ${A.k < .002 ? '· recogida' : A.k > .998 ? '· desplegada' : ''}<br><span>Orientación</span> ${f0(a360(A.az))}° · ${A.giro ? 'girando' : A.recoger ? 'volviendo para recoger' : 'quieta'}`;
   const rfEl = S.q('rf');
   if (rfEl) { const H = S.huellaTxt || {dh: 0, ro: -1, a: 0, b: 0};
    rfEl.innerHTML = `<span>Altura sobre los crotales</span> ${f1(Math.max(0, H.dh))} m<br><span>Zona de lectura</span> ${H.ro > 0 ? `${f1(H.ro)} m alrededor` : '<b style="color:var(--bad)">fuera de alcance</b>'}<br><span>Crotales leídos ahora</span> ${nLeidos} de ${arena.vacas.length}<br><span>Animales en la imagen</span> ${nVistos} de ${arena.vacas.length}<br><span>Lo que ve la cámara</span> ${st.p.y - cgY > 1.5 ? f0(2 * H.a) + ' × ' + f0(2 * H.b) + ' m' : '—'}`; }
   const al = [];
   if (st.demo) al.push({c: 'ok', t: 'Vuelo automático · pulsa W/A/S/D o ↑ para tomar el mando'});
   if (st.E <= Wh * reserva) al.push({t: st.autoAterr ? 'Batería en reserva: aterrizaje automático' : 'Batería en reserva: aterriza'});
   if (Math.hypot(W.vec.x, W.vec.z) > vientoMax) al.push({c: 'w', t: `Viento de ${f1(Math.hypot(W.vec.x, W.vec.z))} m/s: demasiado para volar`});
   if (!alm && st.estado === 'vuelo') { const agl = st.p.y - cgY; if (agl < 10 && arena.vacas.some(v => Math.hypot(v.g.position.x - st.p.x, v.g.position.z - st.p.z) < 6)) al.push({c: 'w', t: `A ${f0(agl)} m sobre el ganado: mejor contar por imagen desde 30 m o más`}); }
   if (alm && S.t - st.tCont < 1.5) al.push({t: `Contacto con ${st.hit}: los aros protegen las hélices`}); else if (alm && st.estado === 'vuelo' && st.prox.d < .6) al.push({c: 'w', t: `Proximidad ${f1(Math.max(0, st.prox.d))} m · ${st.prox.n}`});
   if (st.estado === 'desarmado' && !st.demo) al.push({c: 'ok', t: 'Motores parados · Espacio o «Arrancar motores»'});
   S.alertas(al); marcar();
  }
  function focus() {
   eF.setFromQuaternion(st.q, 'YZX');
   const cab = {pos: veh.localToWorld(new T.Vector3(alm ? .2 : .38, alm ? .17 : .3, 0)), dir: new T.Vector3(Math.cos(22 * RAD), -Math.sin(22 * RAD), 0).applyQuaternion(st.q)};
   if (V.vant) { const p = AN.junta ? AN.junta.mesh.localToWorld(AN.junta.c.clone()) : st.p.clone(); return {pos: p, yaw: eF.y, cabina: cab, dMin: .5, seguir: true}; }
   return {pos: st.p.clone(), yaw: eF.y, cabina: cab, dMin: alm ? 1.2 : 2.2};
  }
  const dentro = (q, m) => arena.obst.some(b => q.x > b.min.x - m && q.x < b.max.x + m && q.y > b.min.y - m && q.y < b.max.y + m && q.z > b.min.z - m && q.z < b.max.z + m);
  const limCam = (p, tgt) => { if (!arena.lim) { if (p.y < .3) p.y = .3; return; }
   const L = arena.lim; p.x = cl(p.x, L.x0 + .3, L.x1 - .3); p.z = cl(p.z, L.z0 + .3, L.z1 - .3); p.y = cl(p.y, .2, L.y1 - .1);
   if (tgt && dentro(p, .15)) { const q = new T.Vector3(); for (let k = 1; k <= 40; k++) { q.lerpVectors(tgt, p, k / 40); if (dentro(q, .15)) { p.lerpVectors(tgt, p, Math.max(0, (k - 1.5) / 40)); break; } } } };
  aplicarVista(); marcar();
  return {update, frame, hud, side, focus, act, input, tecla, limCam, estado: {st, A, V, W, K, veh, rot, arena}, dispose() { S.scene.remove(root); liberar(root); S.R.localClippingEnabled = false; }};
 }
 function bancoCorzo(S) {
  const G4 = C.G4, REC = G4.recorrido, R_W = REC.rueda, ESQ = REC.esquinas, EST = G4.estado;
  const root = new T.Group(); S.scene.add(root); const rnd = rng(11);
  S.ambiente({cielo: true, niebla: [70, 420], sol: [-.5, .95, .45], solI: 2.6, hemi: .45, exp: 1.0, sombra: 4});
  const L0 = EST(0).l, D1 = EST(0).d[1];
  const actLead = !!G4.recorridoActivo, ACT = G4.recorridoActivo || {ext: -55, comp: 55};
  const tab = []; for (let t = ACT.ext; t <= ACT.comp + 1e-9; t += .25) tab.push([t, EST(t).d[1] - D1]);
  const dzMin = tab[0][1], dzMax = tab[tab.length - 1][1];
  const tDeDz = dz => { const n = tab.length; if (dz <= tab[0][1]) return tab[0][0]; if (dz >= tab[n - 1][1]) return tab[n - 1][0]; let lo = 0, hi = n - 1; while (hi - lo > 1) { const mi = (lo + hi) >> 1; if (tab[mi][1] <= dz) lo = mi; else hi = mi; } const [t0, z0] = tab[lo], [t1, z1] = tab[hi]; return t0 + (t1 - t0) * (dz - z0) / (z1 - z0); };
  const cgH = .53, cgL = new T.Vector3(0, .0075 + cgH, 0), pendOp = 26, vCr = 1.2;
  const T2 = window.CUEVA_T2, d10 = T2 && T2.dem10, H0 = T2 && (T2.hires || []).find(h => h.ref === '39100A00800191'), CX = 426140, CY = 4790040;
  const z10 = (X, Y) => { const fx = (X - T2.x0) / d10.cell, fy = (Y - T2.y0) / d10.cell, i = cl(fx | 0, 0, d10.nx - 2), j = cl(fy | 0, 0, d10.ny - 2), tx = cl(fx - i, 0, 1), ty = cl(fy - j, 0, 1), g = (a, b) => d10.z[b * d10.nx + a];
   return g(i, j) * (1 - tx) * (1 - ty) + g(i + 1, j) * tx * (1 - ty) + g(i, j + 1) * (1 - tx) * ty + g(i + 1, j + 1) * tx * ty; };
  const zc = d10 ? z10(CX, CY) : 0;
  const ondas = (x, z) => .2 * Math.sin(x * .45 + .4) * Math.cos(z * .38) + .12 * Math.sin(x * .21 - z * .29 + 1.3) + .045 * Math.sin(x * 1.3 + z * .9) + .03 * Math.sin(z * 1.7 - x * .6);
  const TER = {modo: 'ondulado', p: 40, h: ondas};
  const SZ = 120, NS = 160, tg = new T.PlaneGeometry(SZ, SZ, NS, NS); tg.rotateX(-Math.PI / 2);
  const uv0 = tg.attributes.uv.array.slice(), hierba = texHierba(rnd, [SZ / 2, SZ / 2], 2);
  const terMat = new T.MeshStandardMaterial({map: hierba, roughness: .96, metalness: 0, envMapIntensity: .35});
  const ter = new T.Mesh(tg, terMat); ter.receiveShadow = true; root.add(ter);
  const LG = 800, lg = new T.PlaneGeometry(LG, LG, 100, 100); lg.rotateX(-Math.PI / 2); const luv0 = lg.attributes.uv.array.slice(), hierbaL = texHierba(rnd, [200, 200]);
  const lejosMat = new T.MeshStandardMaterial({map: hierbaL, roughness: 1, metalness: 0, envMapIntensity: .3}), lejos = new T.Mesh(lg, lejosMat); lejos.receiveShadow = true; root.add(lejos);
  let orto = null, ortoCarga = false, ortoL = null, ortoLCarga = false, vivo = true;
  const cargarTex = (url, ok) => new T.TextureLoader().load(url, tx => { if (!vivo) { tx.dispose(); return; } tx.encoding = T.sRGBEncoding; tx.anisotropy = 8; tx._mia = true; ok(tx); }, undefined, () => {  });
  function cargarOrto() {
   if (!T2) return;
   if (!orto && !ortoCarga) { ortoCarga = true; cargarTex(H0 ? H0.url : T2.orto_utm, tx => { orto = tx; if (TER.modo === 'relieve') { terMat.map = orto; terMat.needsUpdate = true; } }); }
   if (!ortoL && !ortoLCarga && T2.orto_utm) { ortoLCarga = true; cargarTex(T2.orto_utm, tx => { ortoL = tx; if (TER.modo === 'relieve') { lejosMat.map = ortoL; lejosMat.needsUpdate = true; } }); }
  }
  function terreno(modo) {
   if (modo === 'relieve' && !d10) modo = 'ondulado';
   TER.modo = modo; TER.h = modo === 'llano' ? () => 0 : modo === 'ondulado' ? ondas : modo === 'ladera' ? (x, z) => -TER.p / 100 * z : (x, z) => z10(CX + x, CY - z) - zc;
   const pa = tg.attributes.position, ua = tg.attributes.uv; for (let i = 0; i < pa.count; i++) pa.setY(i, TER.h(pa.getX(i), pa.getZ(i)));
   if (modo === 'relieve') { const b = H0 || {x0: T2.x0, x1: T2.x1, y0: T2.y0, y1: T2.y1}; for (let i = 0; i < pa.count; i++) ua.setXY(i, (CX + pa.getX(i) - b.x0) / (b.x1 - b.x0), (CY - pa.getZ(i) - b.y0) / (b.y1 - b.y0)); cargarOrto(); terMat.map = orto || hierba; }
   else { ua.array.set(uv0); terMat.map = hierba; }
   pa.needsUpdate = ua.needsUpdate = true; tg.computeVertexNormals(); tg.computeBoundingSphere(); terMat.needsUpdate = true;
   { const la = lg.attributes.position, lu = lg.attributes.uv, off = modo === 'llano' ? .03 : modo === 'ladera' ? .05 : .45;
    for (let i = 0; i < la.count; i++) { const x = la.getX(i), z = la.getZ(i), dentro = Math.abs(x) < SZ / 2 - 1 && Math.abs(z) < SZ / 2 - 1; la.setY(i, TER.h(x, z) - (dentro ? off + 1.5 : off)); }
    if (modo === 'relieve') { for (let i = 0; i < la.count; i++) lu.setXY(i, (CX + la.getX(i) - T2.x0) / (T2.x1 - T2.x0), (CY - la.getZ(i) - T2.y0) / (T2.y1 - T2.y0)); lejosMat.map = ortoL || hierbaL; }
    else { lu.array.set(luv0); lejosMat.map = hierbaL; }
    la.needsUpdate = lu.needsUpdate = true; lg.computeVertexNormals(); lg.computeBoundingSphere(); lejosMat.color.setScalar(modo === 'relieve' ? .78 : 1); lejosMat.needsUpdate = true; }
   terMat.color.setScalar(modo === 'relieve' ? .78 : 1); terMat.envMapIntensity = modo === 'relieve' ? .15 : .35;
   if (S.scene.fog) { S.scene.fog.near = modo === 'relieve' ? 35 : 70; S.scene.fog.far = modo === 'relieve' ? 170 : 420; } R.snap = true;
   S.ctl.querySelectorAll('[data-act="ter"]').forEach(b => { b.classList.toggle('on', b.dataset.v === modo); if (b.dataset.v === 'ladera') b.textContent = `Ladera ${f0(TER.p)} %`; });
  }
  const hT = (x, z) => TER.h(x, z);
  const grad = (x, z) => { const e = .25; return [(hT(x + e, z) - hT(x - e, z)) / (2 * e), (hT(x, z + e) - hT(x, z - e)) / (2 * e)]; };
  const normal = (x, z, out) => { const [gx, gz] = grad(x, z); return out.set(-gx, 1, -gz).normalize(); };
  const mats = new Map(), veh = C.buildG4('corzo_r3', {material: mt => clonMat(mt, mats)});
  veh.traverse(o => { if (o.isMesh && o.name !== 'Emblema CUEVA') o.userData.fija = true; }); arreglarEmblema(veh);
  veh.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(veh); root.add(veh);
  const u = veh.userData.g4, P = u.porNombre, TIPOS = ['sup', 'inf', 'nivel', 'dir', 'camisa', 'varilla', 'muelle'];
  const md = (window.CUEVA_G4_MODELS.corzo_r3 || {}).medidas_cad || {}, cont = md.contorno_mm || [bb.max.x * 2000, 1106, 833];
  const eAlza = P['Elevación de la antena'] && P['Elevación de la antena'].userData.ext, alzaMM = eAlza && eAlza.t1 ? Math.hypot(...eAlza.t1.map((v, i) => v - eAlza.t0[i])) * 1000 : 130;
  const ayudas = new T.Group(); root.add(ayudas);
  const cdg = new T.Mesh(new T.SphereGeometry(.05, 24, 16), new T.MeshBasicMaterial({depthTest: false, map: lienzo(128, 64, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#f5c518'; c.fillRect(i * w / 4, j * h / 2, w / 4, h / 2); } })}));
  cdg.position.copy(cgL); cdg.renderOrder = 20; veh.add(cdg);
  const cotaM = new T.MeshBasicMaterial({color: 0xffd78a, depthTest: false, transparent: true, opacity: .95}), barG = new T.CylinderGeometry(1, 1, 1, 6, 1, true);
  const ponBarra = (m, a, b) => { const d = tmpB.copy(b).sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, l > 1e-9 ? d.divideScalar(l) : UP); m.scale.set(m.userData.r, Math.max(1e-4, l), m.userData.r); };
  const barra = (a, b, r, mat, padre) => { const m = new T.Mesh(barG, mat); m.userData.r = r; m.renderOrder = 15; m.frustumCulled = false; ponBarra(m, a, b); padre.add(m); return m; };
  const tmpB = new T.Vector3();
  const cotas = new T.Group(); veh.add(cotas);
  function cota(a, b, tick, ext) { const v = [a, b, a.clone().addScaledVector(tick, -.05), a.clone().addScaledVector(tick, .05), b.clone().addScaledVector(tick, -.05), b.clone().addScaledVector(tick, .05), ...(ext || [])];
   for (let i = 0; i < v.length; i += 2) barra(v[i], v[i + 1], i ? .004 : .006, cotaM, cotas); return {m: a.clone().add(b).multiplyScalar(.5), a: a.clone(), b: b.clone()}; }
  const yb0 = .03, mL = cota(new T.Vector3(bb.min.x, yb0, bb.max.z + .2), new T.Vector3(bb.max.x, yb0, bb.max.z + .2), new T.Vector3(0, 1, 0), [new T.Vector3(bb.min.x, yb0, bb.max.z), new T.Vector3(bb.min.x, yb0, bb.max.z + .25), new T.Vector3(bb.max.x, yb0, bb.max.z), new T.Vector3(bb.max.x, yb0, bb.max.z + .25)]);
  const mA = cota(new T.Vector3(bb.min.x - .2, yb0, bb.min.z), new T.Vector3(bb.min.x - .2, yb0, bb.max.z), new T.Vector3(0, 1, 0), [new T.Vector3(bb.min.x, yb0, bb.min.z), new T.Vector3(bb.min.x - .25, yb0, bb.min.z), new T.Vector3(bb.min.x, yb0, bb.max.z), new T.Vector3(bb.min.x - .25, yb0, bb.max.z)]);
  const mH = cota(new T.Vector3(bb.max.x + .2, 0, bb.max.z + .2), new T.Vector3(bb.max.x + .2, bb.max.y, bb.max.z + .2), new T.Vector3(1, 0, 0), [new T.Vector3(bb.max.x - .1, bb.max.y, bb.max.z + .2), new T.Vector3(bb.max.x + .25, bb.max.y, bb.max.z + .2)]);
  const polyG = new T.BufferGeometry(); polyG.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); polyG.setIndex([0, 1, 2, 0, 2, 3]);
  const polyM = new T.MeshBasicMaterial({color: 0x3ecf8e, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
  const poly = new T.Mesh(polyG, polyM); poly.frustumCulled = false; poly.renderOrder = 6;
  const polyL = new T.LineLoop(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)), new T.LineBasicMaterial({color: 0x3ecf8e, depthTest: false, transparent: true})); polyL.frustumCulled = false; polyL.renderOrder = 16;
  const plom = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), new T.LineBasicMaterial({color: 0xf5c518, depthTest: false, transparent: true})); plom.frustumCulled = false; plom.renderOrder = 17;
  const pie = new T.Mesh(new T.RingGeometry(.035, .06, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0xf5c518, depthTest: false, transparent: true, side: T.DoubleSide})); pie.renderOrder = 18;
  ayudas.add(poly, polyL, plom, pie);
  const mBl = new T.MeshBasicMaterial({color: 0xffffff, depthTest: false, transparent: true, opacity: .9}), mAm = new T.MeshBasicMaterial({color: 0xffc24a, depthTest: false, transparent: true, opacity: .95}), mCi = new T.MeshBasicMaterial({color: 0x7fe7ff, depthTest: false, transparent: true, opacity: .95});
  const refH = barra(new T.Vector3(), new T.Vector3(0, 1, 0), .009, mBl, ayudas), refS = barra(new T.Vector3(), new T.Vector3(0, 1, 0), .011, mAm, ayudas);
  const refA = new T.Mesh(new T.BufferGeometry(), mAm); refA.renderOrder = 17; refA.frustumCulled = false; ayudas.add(refA); let thA = -1;
  barra(new T.Vector3(bb.min.x - .08, bb.max.y + .02, 0), new T.Vector3(bb.max.x + .08, bb.max.y + .02, 0), .007, mCi, cotas); barra(new T.Vector3(0, bb.max.y + .02, bb.min.z - .08), new T.Vector3(0, bb.max.y + .02, bb.max.z + .08), .007, mCi, cotas);
  const angP = new T.Vector3();
  const R = {x: 0, z: 0, yaw: 0, vx: 0, vy: 0, w: 0, ang: [0, 0, 0, 0], vr: [0, 0, 0, 0], giro: [0, 0, 0, 0], rod: [0, 0, 0, 0], y: 0, pitch: 0, roll: 0, modo: 'normal', nivelar: true, demo: true, tDemo: 0,
   mu: .6, vmax: .8, extra: 0, solver: 'refinado', volcado: false, desl: 0, muReq: 0, snap: true, pose: null, marg: [], limite: false, cotas: true, freno: false};
  const A = {alza: 0, alzaT: 0, inc: 0, incT: 0, az: 0, azT: 0, azv: 0, giro: false, manual: false};
  const tieneDEM = !!d10;
  S.ctl.innerHTML = `<span class="g4-gl">Dirección</span>${[['normal', 'Normal'], ['cangrejo', 'Cangrejo (transversal)'], ['giro', 'Giro en el sitio'], ['ackermann', 'Como un coche']].map(([k, l]) => `<button class="btn s" data-act="dir" data-v="${k}">${l}</button>`).join('')}
   <span class="g4-sep"></span><span class="g4-gl">Terreno</span>${[['llano', 'Llano'], ['ondulado', 'Ondulado'], ['ladera', 'Ladera 40 %'], ['relieve', 'Relieve real de la finca']].map(([k, l]) => `<button class="btn s" data-act="ter" data-v="${k}"${k === 'relieve' && !tieneDEM ? ' disabled' : ''}>${l}</button>`).join('')}
   <span class="g4-sep"></span><button class="btn s on" data-act="nivel">Nivelación activa</button><button class="btn s on" data-act="cotas">Ayudas de equilibrio</button><button class="btn s" data-act="antena">Antena</button><button class="btn s on" data-act="demo">Demo</button><button class="btn s" data-act="reset">Reiniciar</button>
   <span class="sp"></span>${pad('<div class="g4-pad v"><button class="btn s" data-k="Space" title="Freno" aria-label="Freno">■</button></div>')}`;
  S.side.innerHTML = `<div class="card"><h3>Terreno y conducción</h3>
    ${sl('pend', 'Pendiente de la ladera', 0, 45, 1, TER.p, '%')}${sl('vmax', 'Velocidad máxima', .2, vCr, .05, R.vmax, 'm/s')}${sl('extra', 'Altura de marcha', -60, 120, 5, 0, 'mm')}
    <label class="g4-sl"><span>Suelo</span><select class="in" data-in="mu"><option value=".6">Hierba seca</option><option value=".4">Hierba mojada</option><option value=".3">Barro</option><option value=".75">Grava seca</option></select><b></b></label>
    <div class="g4-note">Con la <b>nivelación</b> activa las patas compensan la ladera y el cuerpo del Corzo va horizontal; sin ella, el cuerpo sigue el terreno.</div>
    <div class="g4-sec">Antena</div>${sl('alza', 'Elevación', 0, 100, 1, 0, '%')}${sl('inc', 'Inclinación', 0, 12, .5, 0, '°')}${sl('azc', 'Orientación', 0, 359, 1, 0, '°')}<div class="g4-ro" data-x="antro"></div></div>
   <div class="card"><h3>Patas y nivelación</h3><div data-x="kn"></div>
    <div class="small muted" style="margin-top:4px">Cada barra muestra cuánto sube o baja cada pata para mantener el cuerpo nivelado.</div></div>
   <div class="card"><h3>Equilibrio y agarre</h3><div data-x="est" class="g4-ro"></div></div>`;
  S.teclas('<b>W</b>/<b>S</b> avance · <b>A</b>/<b>D</b> lateral o dirección · <b>Q</b>/<b>E</b> (<b>←</b>/<b>→</b>) giro · <b>Espacio</b> freno · <b>N</b> nivelación · <b>C</b> cámara');
  S.setCam('orbita', {th: 1.95, ph: 1.22, d: 4.8, dCh: 4.2, hCh: 1.7, dTop: 7});
  const marcar = () => S.ctl.querySelectorAll('[data-act]').forEach(b => { const a = b.dataset.act;
   if (a === 'dir') b.classList.toggle('on', b.dataset.v === R.modo); else if (a === 'nivel') b.classList.toggle('on', R.nivelar); else if (a === 'cotas') b.classList.toggle('on', R.cotas);
   else if (a === 'demo') b.classList.toggle('on', R.demo); else if (a === 'antena') b.classList.toggle('on', A.alzaT > .5); });
  const manual = () => { if (R.demo) { R.demo = false; marcar(); } };
  function reset() { Object.assign(R, {x: 0, z: 0, yaw: 0, vx: 0, vy: 0, w: 0, volcado: false, snap: true}); }
  function act(a, el) {
   if (a === 'dir') { R.modo = el.dataset.v; }
   else if (a === 'ter') { const v = el.dataset.v; if (v === 'ladera') { R.nivelar = true; if (S.camS.modo === 'orbita') S.setCam('orbita', {th: .02, ph: 1.45, d: 3.7}); } terreno(v); reset(); }
   else if (a === 'nivel') { R.nivelar = !R.nivelar; }
   else if (a === 'cotas') { R.cotas = !R.cotas; }
   else if (a === 'antena') { A.manual = true; if (A.alzaT < .5) { A.alzaT = 1; A.incT = 8; A.giro = true; } else { A.giro = false; A.azT = Math.round(A.az / 360) * 360; A.incT = 0; A.alzaT = 0; } }
   else if (a === 'demo') { R.demo = !R.demo; if (R.demo) A.manual = false; }
   else if (a === 'reset') reset();
   marcar();
  }
  function input(k, v) {
   if (k === 'pend') { TER.p = v; if (TER.modo === 'ladera') terreno('ladera'); else S.ctl.querySelectorAll('[data-v="ladera"]').forEach(b => b.textContent = `Ladera ${f0(v)} %`); }
   else if (k === 'vmax') R.vmax = v; else if (k === 'extra') R.extra = v / 1000; else if (k === 'mu') R.mu = v;
   else if (k === 'alza') { A.manual = true; A.alzaT = v / 100; } else if (k === 'inc') { A.manual = true; A.incT = v; } else if (k === 'azc') { A.manual = true; A.giro = false; A.azT = A.az + envA((v - A.az) * RAD) / RAD; }
  }
  function tecla(code) { if (code === 'KeyN') { act('nivel'); return true; } if (code === 'KeyR') { reset(); return true; } return false; }
  const nY = (x, z) => { const [gx, gz] = grad(x, z); return 1 / Math.sqrt(1 + gx * gx + gz * gz); };
  function nivelarLocal(x, z, yaw, prev) {
   const c = Math.cos(yaw), s = Math.sin(yaw), span = (dzMax - dzMin) / 1000 - .006; let rod = prev.slice(), res = null;
   for (let it = 0; it < 3; it++) {
    const pts = ESQ.map(([ex, ey], i) => { const az = Math.atan2(ey, ex), rr = EST(rod[i]).d[0] / 1000, lx = rr * Math.cos(az), lz = -rr * Math.sin(az), wx = x + lx * c + lz * s, wz = z - lx * s + lz * c; return {lx, lz, e: hT(wx, wz) + R_W * (1 / nY(wx, wz) - 1)}; });
    const mx = avg(pts.map(p => p.lx)), mz = avg(pts.map(p => p.lz)), me = avg(pts.map(p => p.e)); let sxx = 0, szz = 0, sxz = 0, sxe = 0, sze = 0;
    pts.forEach(p => { const dx = p.lx - mx, dz = p.lz - mz, de = p.e - me; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; sxe += dx * de; sze += dz * de; });
    const det = sxx * szz - sxz * sxz || 1e-9, b = (sxe * szz - sze * sxz) / det, cc = (sze * sxx - sxe * sxz) / det;
    const resid = k => pts.map(p => p.e - k * (b * (p.lx - mx) + cc * (p.lz - mz))), spr = r => Math.max(...r) - Math.min(...r);
    let k = 0; if (spr(resid(0)) > span) { let lo = 0, hi = 1; for (let j = 0; j < 24; j++) { const mi = (lo + hi) / 2; if (spr(resid(mi)) > span) lo = mi; else hi = mi; } k = hi; }
    const r = resid(k); let yb = avg(r) - .0075 + R.extra; yb = cl(yb, Math.max(...r) - .0075 - dzMax / 1000, Math.min(...r) - .0075 - dzMin / 1000);
    rod = r.map(v => tDeDz((v - yb - .0075) * 1000));
    res = {y: yb - k * (b * mx + cc * mz), pitch: Math.atan(k * b), roll: Math.atan(k * cc), rodillas: rod, saturada: k > 1e-3, nivelado: k <= 1e-3, k, fuente: 'local'};
   }
   return res;
  }
  function pose(x, z, yaw) {
   if (R.nivelar) { let r0 = null; if (actLead) { try { const r = G4.poseCorzo(hT, x, z, yaw, {nivelar: true}); if (r && 'nivelado' in r) r0 = r; } catch (e) {  } }
    if (r0 && R.solver === 'integrador') { const r = Object.assign({}, r0); r.y += R_W * (1 / nY(x, z) - 1); r.fuente = 'C.G4.poseCorzo (integrador)'; return r; }
    const r = nivelarLocal(x, z, yaw, r0 ? r0.rodillas : R.rod); r.fuente = r0 ? 'refinado local (semilla C.G4.poseCorzo)' : 'solver local'; return r; }
   const r = Object.assign({}, G4.poseCorzo(hT, x, z, yaw)); r.y += R_W * (1 / nY(x, z) - 1); r.nivelado = Math.abs(r.pitch) < .004 && Math.abs(r.roll) < .004; r.fuente = 'pasiva'; return r;
  }
  function aplicarRodillas(t) {
   C.animateG4(veh, t, {activa: true, rodillas: R.rod, dir: R.ang, giroRueda: R.giro, tapa: {alza: A.alza, inclina: A.inc, azimut: A.az}});
   if (!actLead && R.rod.some(r => r < REC.ext - 1e-6 || r > REC.comp + 1e-6)) u.esquinas.forEach((E, i) => TIPOS.forEach(tp => { const n = E.n[tp]; if (n) G4.marco(E.x, E.y, tp, R.rod[i], R.ang[i]).decompose(n.position, n.quaternion, n.scale); }));
  }
  function margenes(cg, Pc) {
   const pol = [Pc[0], Pc[1], Pc[3], Pc[2]], nom = ['delantero', 'derecho', 'trasero', 'izquierdo'], cen = new T.Vector3(); pol.forEach(p => cen.add(p)); cen.multiplyScalar(.25);
   return pol.map((a, i) => { const b = pol[(i + 1) % 4], ax = b.clone().sub(a).normalize(), l = cg.clone().sub(a); l.addScaledVector(ax, -l.dot(ax));
    const up = new T.Vector3(0, 1, 0); up.addScaledVector(ax, -up.dot(ax)).normalize(); const e2 = new T.Vector3().crossVectors(ax, up), s = Math.sign(cen.clone().sub(a).dot(e2)) || 1;
    return {nom: nom[i], ang: Math.atan2(l.dot(e2) * s, l.dot(up)) / RAD}; });
  }
  function antena(dt) {
   A.alza += cl(A.alzaT - A.alza, -dt * 30 / alzaMM, dt * 30 / alzaMM); A.inc += cl(A.incT - A.inc, -8 * dt, 8 * dt);
   const wT = A.giro ? 40 : cl((A.azT - A.az) * 2, -40, 40); A.azv += cl(wT - A.azv, -80 * dt, 80 * dt); A.az += A.azv * dt;
  }
  const wc = [0, 1, 2, 3].map(() => new T.Vector3()), con = [0, 1, 2, 3].map(() => new T.Vector3()), nrm = new T.Vector3(), cgW = new T.Vector3(), tmp = new T.Vector3();
  function update(dt, t) {
   const k = c => S.k(c), cx = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), cyL = (k('KeyA') ? 1 : 0) - (k('KeyD') ? 1 : 0), cw = (k('KeyQ') || k('ArrowLeft') ? 1 : 0) - (k('KeyE') || k('ArrowRight') ? 1 : 0);
   R.freno = k('Space'); if (cx || cyL || cw || R.freno) manual();
   let tvx = 0, tvy = 0, tw = 0; const V = R.vmax, Wm = .8;
   if (R.demo) { R.tDemo += dt; const sgn = Math.sin(R.tDemo * Math.PI / 12) >= 0 ? 1 : -1;
    if (R.modo === 'normal') { tvx = .5; tw = .5 / 6; } else if (R.modo === 'cangrejo') { tvy = .4 * sgn; } else if (R.modo === 'giro') { tw = .4; } else { tvx = .6; tw = .6 / 5; tvy = .55 * tw; }
    if (!A.manual) { const on = (R.tDemo % 30) > 4; A.alzaT = on ? 1 : 0; A.incT = on ? 6 : 0; A.giro = on; if (!on) A.azT = Math.round(A.az / 360) * 360; } }
   else if (R.modo === 'normal') { tvx = cx * V; tvy = cyL * V; tw = cw * Wm; }
   else if (R.modo === 'cangrejo') { tvx = cx * V; tvy = (cyL || cw) * V; }
   else if (R.modo === 'giro') { tw = (cw || cyL) * Wm; }
   else { tvx = cx * V; const st = cyL || cw; tw = (Math.abs(tvx) > 1e-3 ? tvx : 1e-4) * st / 2.2; tvy = .55 * tw; }
   if (R.freno || R.volcado) { tvx = tvy = tw = 0; }
   const cs = G4.consignas(tvx, tvy, tw, R.ang, 1.6); let al = 1;
   cs.forEach((c, i) => { const d = c.ang - R.ang[i]; R.ang[i] += cl(d, -150 * dt, 150 * dt); al = Math.min(al, Math.max(0, Math.cos((c.ang - R.ang[i]) * RAD))); });
   const f = al ** 4, aL = 1 * dt, aW = 1.5 * dt;
   R.vx += cl(tvx * f - R.vx, -aL, aL); R.vy += cl(tvy * f - R.vy, -aL, aL); R.w += cl(tw * f - R.w, -aW, aW);
   const [gx, gz] = grad(R.x, R.z), sl = Math.hypot(gx, gz), cY = Math.cos(R.yaw), sY = Math.sin(R.yaw);
   const vwx = R.vx * cY - R.vy * sY, vwz = -R.vx * sY - R.vy * cY, vmag = Math.hypot(vwx, vwz), subida = vmag > .02 ? (gx * vwx + gz * vwz) / vmag : 0;
   R.muReq = sl + (subida > 0 ? .04 : 0); const def = R.muReq - R.mu, fT = def > 0 ? cl(1 - def / .06, 0, 1) : 1; R.desl = def > 0 ? Math.min(.6, def * 3) : 0;
   if (!R.volcado) { R.x += (vwx * fT - (sl > 1e-6 ? gx / sl : 0) * R.desl) * dt; R.z += (vwz * fT - (sl > 1e-6 ? gz / sl : 0) * R.desl) * dt; R.yaw += R.w * fT * dt; }
   const lim = SZ / 2 - 6; R.limite = Math.abs(R.x) > lim || Math.abs(R.z) > lim; R.x = cl(R.x, -lim, lim); R.z = cl(R.z, -lim, lim);
   G4.consignas(R.vx * fT, R.vy * fT, R.w * fT, R.ang, 99).forEach((c, i) => { R.vr[i] = c.v; R.giro[i] += c.v * dt / R_W; });
   const Pp = pose(R.x, R.z, R.yaw); R.pose = Pp; const kb = R.snap ? 1 : 1 - Math.exp(-dt * 12), act = R.nivelar;
   R.y += (Pp.y - R.y) * kb; R.pitch += (Pp.pitch - R.pitch) * kb; R.roll += (Pp.roll - R.roll) * kb;
   R.rod = R.rod.map((r, i) => R.snap ? Pp.rodillas[i] : act ? r + cl(Pp.rodillas[i] - r, -70 * dt, 70 * dt) : r + (Pp.rodillas[i] - r) * Math.min(1, dt * 14)); R.snap = false;
   antena(dt);
   veh.position.set(R.x, R.y, R.z); veh.rotation.set(-R.roll, R.yaw, R.pitch, 'YZX');
   aplicarRodillas(t); veh.updateMatrixWorld(true);
   u.esquinas.forEach((E, i) => { (E.rueda.userData.giro || E.rueda).getWorldPosition(wc[i]); normal(wc[i].x, wc[i].z, nrm); con[i].copy(wc[i]).addScaledVector(nrm, -R_W); con[i].y = Math.max(con[i].y, hT(con[i].x, con[i].z)); });
   veh.localToWorld(cgW.copy(cgL)); R.marg = margenes(cgW, con); const mn = Math.min(...R.marg.map(m => m.ang)); if (mn < 0) R.volcado = true;
   const pa = polyG.attributes.position, pl = polyL.geometry.attributes.position; [0, 1, 3, 2].forEach((j, i) => { pa.setXYZ(i, con[j].x, con[j].y + .02, con[j].z); pl.setXYZ(i, con[j].x, con[j].y + .025, con[j].z); }); pa.needsUpdate = pl.needsUpdate = true;
   const col = mn > 15 ? 0x3ecf8e : mn > 8 ? 0xffb020 : 0xff5468; polyM.color.setHex(col); polyL.material.color.setHex(col);
   const hg = hT(cgW.x, cgW.z), pp = plom.geometry.attributes.position; pp.setXYZ(0, cgW.x, cgW.y, cgW.z); pp.setXYZ(1, cgW.x, hg + .02, cgW.z); pp.needsUpdate = true; pie.position.set(cgW.x, hg + .03, cgW.z);
   { const [gx, gz] = grad(R.x, R.z), g = Math.hypot(gx, gz), ok = g > .02; refH.visible = refS.visible = refA.visible = ok;
    if (ok) { const ux = -gx / g, uz = -gz / g, L = 1.7, ox = R.x, oz = R.z, oy = hT(ox, oz) + .02, th = Math.atan(g);
     ponBarra(refH, tmp.set(ox - ux * L, oy, oz - uz * L), pw.set(ox + ux * L, oy, oz + uz * L));
     ponBarra(refS, tmp.set(ox - ux * L * Math.cos(th), oy + L * Math.sin(th), oz - uz * L * Math.cos(th)), pw.set(ox + ux * L * Math.cos(th), oy - L * Math.sin(th), oz + uz * L * Math.cos(th)));
     if (Math.abs(th - thA) > .002) { refA.geometry.dispose(); refA.geometry = new T.TorusGeometry(1.25, .008, 5, 32, Math.max(.001, th)); thA = th; }
     const xa = tmp.set(-ux, 0, -uz), za = pw.crossVectors(xa, UP); refA.matrixAutoUpdate = false; refA.matrix.makeBasis(xa, UP, za).setPosition(ox, oy, oz);
     angP.set(ox - ux * 1.45 * Math.cos(th / 2), oy + 1.45 * Math.sin(th / 2), oz - uz * 1.45 * Math.cos(th / 2)); } R.angTer = ok ? Math.atan(g) : 0; }
   cotas.visible = false; cdg.visible = ayudas.visible = R.cotas;
  }
  const pw = new T.Vector3();
  function frame() {
   if (!R.cotas) return;
   const w = v => veh.localToWorld(pw.copy(v)).clone();
   const largo = c => { const a = S.proy(w(c.a)), b = S.proy(w(c.b)); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
   if (R.angTer > .01) S.pill('ang', angP, `Ladera ${f1(R.angTer / RAD)}° · cuerpo ${f1(Math.hypot(R.pitch, R.roll) / RAD)}°`, 'g');
   const mn = R.marg.reduce((a, m) => m.ang < a.ang ? m : a, {ang: 99}); S.pill('marg', pw.set(pie.position.x, pie.position.y + .02, pie.position.z), `Margen de equilibrio ${f0(mn.ang)}°`, mn.ang > 15 ? 'v' : mn.ang > 8 ? '' : 'r');
  }
  const MODX = {normal: 'DIRECCIÓN NORMAL', cangrejo: 'CANGREJO (DE LADO)', giro: 'GIRO EN EL SITIO', ackermann: 'COMO UN COCHE'};
  function pendientes() { const [gx, gz] = grad(R.x, R.z), cY = Math.cos(R.yaw), sY = Math.sin(R.yaw); return {tot: Math.hypot(gx, gz) * 100, lon: (gx * cY - gz * sY) * 100, lat: (-gx * sY - gz * cY) * 100}; }
  function hud() {
   const pe = pendientes(), v = Math.hypot(R.vx, R.vy), mn = R.marg.reduce((a, m) => m.ang < a.ang ? m : a, {ang: 99, nom: ''}), Pp = R.pose || {};
   const niv = R.nivelar ? (Pp.nivelado ? 'cuerpo horizontal' : 'parcial: patas al tope') : 'desactivada';
   const r = [['Velocidad', f2(v) + ' m/s · ' + fs(R.w / RAD, 0) + ' °/s'], ['Rumbo', rumbo(R.yaw) + '°'], ['Pendiente', `${f0(pe.tot)} % (${f1(Math.atan(pe.tot / 100) / RAD)}°)`],
    ['Inclinación del cuerpo', `${f1(Math.hypot(R.pitch, R.roll) / RAD)}°`], ['Nivelación', niv], ['Margen de equilibrio', `${f0(mn.ang)}°`], ['Agarre', R.muReq > R.mu ? 'insuficiente' : R.muReq > R.mu * .8 ? 'justo' : 'bien']];
   return `<div class="ht">${MODX[R.modo]}${R.demo ? ' · DEMO' : ''}</div><div class="hg">${r.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('')}</div>`;
  }
  const NOM = ['DI', 'DD', 'TI', 'TD'], span = ACT.comp - ACT.ext, pc = t => (t - ACT.ext) / span * 100;
  function side() {
   const kn = S.q('kn'); if (kn) kn.innerHTML = R.rod.map((t, i) => `<div class="g4-kn"><span>${NOM[i]}</span><div class="g4-kb"><i style="left:${pc(REC.ext)}%;width:${pc(REC.comp) - pc(REC.ext)}%"></i><u style="left:${pc(0)}%"></u><b class="${t < REC.ext || t > REC.comp ? 'x' : ''}" style="left:${pc(t)}%"></b></div><span style="text-align:right">${fs(EST(t).d[1] - D1, 0)}</span></div>`).join('');
   const pe = pendientes(), es = S.q('est');
   if (es) { const mn0 = R.marg.reduce((a, m) => Math.min(a, m.ang), 99); es.innerHTML = `<span>Pendiente</span> ${f0(pe.tot)} % · <span>recomendada hasta</span> ${f0(pendOp)} %<br><span>Agarre</span> ${R.muReq > R.mu ? '<b style="color:var(--bad)">insuficiente, resbala</b>' : R.muReq > R.mu * .8 ? 'justo' : 'bien'}<br><span>Margen de equilibrio</span> ${f0(mn0)}° ${mn0 > 15 ? '(holgado)' : mn0 > 8 ? '(atención)' : '(riesgo)'}`; }
   const ro = S.q('antro'); if (ro) ro.innerHTML = `<span>Elevación</span> ${f0(A.alza * 100)} % · <span>inclinación</span> ${f1(A.inc)}°<br><span>Orientación</span> ${f0(a360(A.az))}° ${A.giro ? '(girando)' : ''}`;
   const al = [], Pp = R.pose || {}, mn = Math.min(...R.marg.map(m => m.ang));
   if (R.demo) al.push({c: 'ok', t: 'Conducción automática · pulsa W/A/S/D para conducir'});
   if (R.volcado) al.push({t: 'Vuelco: el Corzo ha perdido el equilibrio · «Reiniciar»'}); else if (mn < 10) al.push({t: `Poco margen de equilibrio (${f0(mn)}°)`});
   if (R.desl > 0) al.push({t: 'Agarre insuficiente: el Corzo resbala ladera abajo'});
   if (pe.tot > pendOp) al.push({c: 'w', t: `Pendiente del ${f0(pe.tot)} %: por encima de lo recomendado (${f0(pendOp)} %)`});
   if (R.nivelar && Pp.saturada) al.push({c: 'w', t: `Patas al tope: nivelación parcial (cuerpo a ${f1(Math.hypot(R.pitch, R.roll) / RAD)}°)`});
   if (!R.nivelar && Math.hypot(R.pitch, R.roll) > 2 * RAD) al.push({c: 'w', t: `Nivelación desactivada: el cuerpo sigue el terreno (${f1(Math.hypot(R.pitch, R.roll) / RAD)}°)`});
   if (R.limite) al.push({c: 'w', t: 'Límite de la zona de prueba'});
   S.alertas(al); marcar();
  }
  function focus() { const c = new T.Vector3(.62, 1.02, 0), d = new T.Vector3(Math.cos(12 * RAD), -Math.sin(12 * RAD), 0); veh.localToWorld(c); d.applyQuaternion(veh.quaternion);
   return {pos: new T.Vector3(R.x, R.y + .5, R.z), yaw: R.yaw, cabina: {pos: c, dir: d}, dMin: 1.4}; }
  const limCam = p => { const h = hT(p.x, p.z); if (p.y < h + .3) p.y = h + .3; };
  terreno('ondulado'); marcar();
  return {update, frame, hud, side, focus, act, input, tecla, limCam, estado: {R, A, TER, veh}, dispose() { vivo = false; S.scene.remove(root); liberar(root); [orto, ortoL, hierba, hierbaL].forEach(t => t && t.dispose()); }};
 }
 C.panelG4 = function (body, sel) {
  if (!T || !window.CUEVA_G4_MODELS || !C.buildG4 || !C.G4) { body.innerHTML = '<div class="card empty">Entorno 3D no disponible en este equipo.</div>'; return {destroy() {}}; }
  let id = MODS.some(m => m[0] === sel) && window.CUEVA_G4_MODELS[sel] ? sel : 'hexa_agricola';
  const css = document.createElement('style'); css.setAttribute('data-g4css', ''); css.textContent = CSS; document.head.appendChild(css);
  body.innerHTML = `<div class="g4s">
   <div class="tb" data-x="sel"><span class="small muted" data-x="sub"></span></div>
   <div class="g4-grid">
    <div class="card g4-vc"><div class="g4-view" data-x="visor">
      <div class="g4-lab" data-x="lab"><svg data-x="svg" xmlns="http://www.w3.org/2000/svg"></svg></div>
      <div class="g4-ov g4-hud" data-x="hud"></div>
      <div class="seg g4-cams" data-x="cams">${CAMS.map(([k, l]) => `<button data-cam="${k}" title="Cámara: ${l}">${l}</button>`).join('')}</div>
      <div class="g4-al" data-x="al"></div><div class="g4-ov g4-keys" data-x="keys"></div></div>
     <div class="g4-ctl" data-x="ctl"></div></div>
    <div class="g4-side" data-x="side"></div></div></div>`;
  const $ = s => body.querySelector(`[data-x="${s}"]`), host = $('visor'), lab = $('lab'), svg = $('svg'), hudEl = $('hud'), alEl = $('al'), keysEl = $('keys'), camsEl = $('cams');
  const R = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1;
  const el = R.domElement; el.tabIndex = 0; el.setAttribute('aria-label', 'Entorno 3D'); host.insertBefore(el, host.firstChild);
  const scene = new T.Scene(), envRT = entorno(R); scene.environment = envRT.texture;
  const sky = cielo(0x5f8fc4, 0xc9d6dc, 0x5b6450); scene.add(sky);
  const sun = new T.DirectionalLight(0xfff1dc, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
  const hemi = new T.HemisphereLight(0xdfeaf2, 0x3a4030, .45); scene.add(hemi);
  const cam = new T.PerspectiveCamera(42, 1, .05, 2000);
  const keys = new Set(), virt = new Set(); let alive = true, raf = 0, suite = null, last = performance.now(), acc = 0, fallo = false;
  const sunDir = new T.Vector3(-.55, .9, .35).normalize(); let sombra = 7;
  const pills = new Map(); let used = new Set(); const cos = new Map(); let coUsed = new Set(); let svgHtml = '';
  const _p = new T.Vector3();
  function proyectar(p) { _p.copy(p).project(cam); if (_p.z > 1 || _p.z < -1) return null; const W = host.clientWidth, H = host.clientHeight; return {x: (_p.x + 1) / 2 * W, y: (1 - _p.y) / 2 * H, W, H}; }
  function pill(key, p, html, cls = '') { if (!p) return; const s = proyectar(p); if (!s || s.x < -60 || s.x > s.W + 60 || s.y < -20 || s.y > s.H + 20) return;
   let e = pills.get(key); if (!e) { e = document.createElement('div'); lab.appendChild(e); pills.set(key, e); e._h = null; e._c = null; }
   if (e._c !== cls) { e.className = 'g4-pill ' + cls; e._c = cls; e._w = 0; } if (e._h !== html) { e.innerHTML = html; e._h = html; e._w = 0; }
   e.style.display = ''; e._x = s.x; e._y = s.y; used.add(key); }
  function callouts(list) {
   const W = host.clientWidth, H = host.clientHeight, hb = hudEl.offsetTop + hudEl.offsetHeight + 10, cb = camsEl.offsetTop + camsEl.offsetHeight + 10;
   const lb = H - (keysEl.offsetHeight ? keysEl.offsetHeight + 20 : 10), rb = H - (alEl.offsetHeight ? alEl.offsetHeight + 20 : 10);
   ['l', 'r'].forEach(side => { const it = list.filter(x => x.side === side).map(x => ({...x, s: proyectar(x.p)})).filter(x => x.s).sort((a, b) => a.s.y - b.s.y);
    let y = side === 'l' ? hb : cb; const yMax = side === 'l' ? lb : rb;
    it.forEach(x => { let e = cos.get(x.key); if (!e) { e = document.createElement('div'); e.className = 'g4-co'; lab.appendChild(e); cos.set(x.key, e); e._h = null; }
     if (e._h !== x.html) { e.innerHTML = x.html; e._h = x.html; } e.style.display = ''; const w = e.offsetWidth, h = e.offsetHeight;
     let ty = Math.max(y, Math.min(x.s.y - h / 2, yMax - h)); y = ty + h + 8; const tx = side === 'l' ? 12 : W - 12 - w;
     e.style.transform = `translate(${tx}px,${ty}px)`; const ax = side === 'l' ? tx + w : tx, ay = ty + h / 2, mx = side === 'l' ? ax + 18 : ax - 18;
     const pts = `${ax.toFixed(1)},${ay.toFixed(1)} ${mx.toFixed(1)},${ay.toFixed(1)} ${x.s.x.toFixed(1)},${x.s.y.toFixed(1)}`;
     svgHtml += `<polyline points="${pts}" fill="none" stroke="#071014" stroke-width="4" opacity=".55"/><polyline points="${pts}" fill="none" stroke="#f5b83d" stroke-width="1.8"/><circle cx="${x.s.x.toFixed(1)}" cy="${x.s.y.toFixed(1)}" r="4.2" fill="#f5b83d" stroke="#071014" stroke-width="1.5"/>`; coUsed.add(x.key); }); });
  }
  function flushRotulos() {
   const vis = []; pills.forEach((e, k) => { if (!used.has(k)) { e.style.display = 'none'; return; } if (!e._w) { e._w = e.offsetWidth; e._hh = e.offsetHeight; } vis.push(e); });
   vis.sort((a, b) => a._y - b._y); const placed = [];
   vis.forEach(e => { let y = e._y; for (let pass = 0; pass < 2; pass++) for (const p of placed) if (Math.abs(p._x - e._x) < (p._w + e._w) / 2 + 4 && Math.abs(p._yy - y) < (p._hh + e._hh) / 2 + 2) y = p._yy + (p._hh + e._hh) / 2 + 2;
    e._yy = y; placed.push(e); e.style.transform = `translate(${Math.round(e._x - e._w / 2)}px,${Math.round(y - e._hh / 2)}px)`; });
   cos.forEach((e, k) => { if (!coUsed.has(k)) e.style.display = 'none'; });
   if (svg._h !== svgHtml) { svg.innerHTML = svgHtml; svg._h = svgHtml; }
   used = new Set(); coUsed = new Set(); svgHtml = '';
  }
  let alHtml = '';
  const camS = {modo: 'orbita', th: 2.4, ph: 1.15, d: 7, tgt: new T.Vector3(), dCh: 6, hCh: 2.2, dTop: 14, ly: 0, lp: 0, snap: true}, _v = new T.Vector3(), _w = new T.Vector3();
  function setCam(m, o = {}) { camS.modo = m; Object.assign(camS, o); camS.ly = camS.lp = 0; camS.snap = true; camsEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.cam === m)); }
  function camara(dt) {
   const f = suite.focus(), k = camS.snap || f.seguir ? 1 : 1 - Math.exp(-dt * 7), k2 = camS.snap ? 1 : 1 - Math.exp(-dt * 3.5); cam.up.set(0, 1, 0);
   const fov = camS.modo === 'cabina' ? 70 : 42; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
   if (camS.modo === 'orbita') { camS.d = Math.max(camS.d, f.dMin * .4); camS.tgt.lerp(f.pos, k); cam.position.set(camS.tgt.x + camS.d * Math.sin(camS.ph) * Math.cos(camS.th), camS.tgt.y + camS.d * Math.cos(camS.ph), camS.tgt.z + camS.d * Math.sin(camS.ph) * Math.sin(camS.th)); }
   else if (camS.modo === 'persecucion') { const fx = Math.cos(f.yaw), fz = -Math.sin(f.yaw); _v.set(f.pos.x - fx * camS.dCh, f.pos.y + camS.hCh, f.pos.z - fz * camS.dCh); cam.position.lerp(_v, k2); camS.tgt.lerp(_w.set(f.pos.x + fx * 2, f.pos.y + .2, f.pos.z + fz * 2), k); }
   else if (camS.modo === 'cabina') { const c = f.cabina, d = c.dir.clone(); const yaw = Math.atan2(-d.z, d.x) + camS.ly, pit = Math.asin(cl(d.y, -1, 1)) + camS.lp; cam.position.copy(c.pos); camS.tgt.set(c.pos.x + Math.cos(pit) * Math.cos(yaw), c.pos.y + Math.sin(pit), c.pos.z - Math.cos(pit) * Math.sin(yaw)); }
   else { camS.tgt.lerp(f.pos, k); cam.up.set(0, 0, -1); cam.position.set(camS.tgt.x, camS.tgt.y + camS.dTop, camS.tgt.z + .001); }
   if (camS.modo !== 'cabina' && suite.limCam) suite.limCam(cam.position, camS.tgt);
   cam.lookAt(camS.tgt); camS.snap = false;
  }
  let drag = null;
  const onDown = e => { drag = {x: e.clientX, y: e.clientY}; try { el.setPointerCapture(e.pointerId); } catch (er) {  } el.style.cursor = 'grabbing'; el.focus({preventScroll: true}); };
  const onMove = e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = {x: e.clientX, y: e.clientY};
   if (camS.modo === 'cabina') { camS.ly -= dx * .004; camS.lp = cl(camS.lp - dy * .004, -1.2, 1.2); } else if (camS.modo === 'persecucion') { camS.hCh = cl(camS.hCh + dy * .01, .2, 20); } else { camS.th += dx * .008; camS.ph = cl(camS.ph - dy * .008, .06, 2.4); } };
  const onUp = () => { drag = null; el.style.cursor = ''; };
  const onWheel = e => { e.preventDefault(); const s = e.deltaY > 0 ? 1.1 : .9; if (camS.modo === 'orbita') camS.d = cl(camS.d * s, .4, 260); else if (camS.modo === 'persecucion') camS.dCh = cl(camS.dCh * s, 1, 60); else if (camS.modo === 'cenital') camS.dTop = cl(camS.dTop * s, 2, 300); };
  const onCtx = e => e.preventDefault();
  el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove); el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp); el.addEventListener('wheel', onWheel, {passive: false}); el.addEventListener('contextmenu', onCtx);
  const visible = () => { const r = host.getBoundingClientRect(); return r.width > 0 && r.bottom > 40 && r.top < innerHeight - 40; };
  const PROPIAS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
  const ignorar = e => { const t = e.target, tn = t && t.tagName; if (e.ctrlKey || e.metaKey || e.altKey) return true; if (tn === 'TEXTAREA' || tn === 'SELECT' || (t && t.isContentEditable)) return true;
   if (tn === 'INPUT') { const ty = (t.type || '').toLowerCase(); if (ty !== 'range' && ty !== 'checkbox') return true; if (/^Arrow/.test(e.code)) return true; } const md = document.getElementById('modal'); return !!(md && md.classList.contains('on')); };
  const onKD = e => { if (!alive || !suite || ignorar(e) || !visible()) return; const c = e.code;
   if (PROPIAS.has(c)) { e.preventDefault(); if (c !== 'Space') keys.add(c); }
   if (e.repeat) return;
   if (suite.tecla && suite.tecla(c)) { e.preventDefault(); if (c === 'Space') keys.add(c); return; }
   if (c === 'Space') keys.add(c);
   if (c === 'KeyC') { const i = CAMS.findIndex(x => x[0] === camS.modo); setCam(CAMS[(i + 1) % CAMS.length][0]); }
   else if (/^Digit[1-4]$/.test(c)) setCam(CAMS[+c.slice(5) - 1][0]); };
  const onKU = e => { keys.delete(e.code); };
  const onBlur = () => { keys.clear(); virt.clear(); body.querySelectorAll('[data-k].on').forEach(b => b.classList.remove('on')); };
  addEventListener('keydown', onKD); addEventListener('keyup', onKU); addEventListener('blur', onBlur);
  const ctl = $('ctl'), side = $('side');
  const S = {scene, R, cam, camS, t: 0, ctl, side, proy: p => proyectar(p), k: c => keys.has(c) || virt.has(c), q: k => side.querySelector(`[data-x="${k}"]`), pill, callouts, setCam,
   teclas: h => { keysEl.innerHTML = h; }, alertas: list => { const h = list.map(a => `<div class="${a.c || ''}">${a.t}</div>`).join(''); if (h !== alHtml) { alEl.innerHTML = h; alHtml = h; } },
   ambiente(o) { sky.visible = !!o.cielo; scene.fog = o.niebla ? new T.Fog(sky.userData.horizonte.clone(), o.niebla[0], o.niebla[1]) : null; sunDir.set(...o.sol).normalize(); sun.intensity = o.solI; hemi.intensity = o.hemi; R.toneMappingExposure = o.exp; sombra = o.sombra;
    const sc = sun.shadow.camera; sc.left = sc.bottom = -sombra; sc.right = sc.top = sombra; sc.near = .5; sc.far = 120; sc.updateProjectionMatrix(); }};
  const onSelClick = e => { const a = e.target.closest('[data-g4]'); if (a) { e.preventDefault(); cargar(a.dataset.g4); } };
  const onCtl = e => { const b = e.target.closest('[data-act]'); if (b && suite && !b.disabled) { e.preventDefault(); suite.act(b.dataset.act, b); } };
  const onCams = e => { const b = e.target.closest('[data-cam]'); if (b) setCam(b.dataset.cam); };
  const onInput = e => { const t = e.target, k = t.dataset && t.dataset.in; if (!k || !suite) return; const v = t.type === 'checkbox' ? t.checked : +t.value;
   const b = side.querySelector(`[data-v="${k}"]`); if (b) { const st = +t.step || 1; b.textContent = fmt(v, st < 1 ? (st < .1 ? 2 : 1) : 0) + (b.dataset.u ? ' ' + b.dataset.u : ''); } suite.input(k, v); };
  const padDown = e => { const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); virt.add(b.dataset.k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (er) {  } };
  const padUp = e => { const b = e.target.closest('[data-k]'); if (!b) return; virt.delete(b.dataset.k); b.classList.remove('on'); };
  $('sel').addEventListener('click', onSelClick); ctl.addEventListener('click', onCtl); camsEl.addEventListener('click', onCams); side.addEventListener('click', onCtl); side.addEventListener('input', onInput); side.addEventListener('change', onInput);
  ctl.addEventListener('pointerdown', padDown); ctl.addEventListener('pointerup', padUp); ctl.addEventListener('pointercancel', padUp); ctl.addEventListener('lostpointercapture', padUp);
  function cargar(nid) {
   if (!window.CUEVA_G4_MODELS[nid]) return; id = nid;
   if (suite) { try { suite.dispose(); } catch (e) { console.warn(e); } suite = null; }
   pills.forEach(e => e.remove()); pills.clear(); cos.forEach(e => e.remove()); cos.clear(); svg.innerHTML = ''; svg._h = ''; alEl.innerHTML = ''; alHtml = ''; keys.clear(); virt.clear(); fallo = false;
   body.querySelectorAll('[data-g4]').forEach(a => a.classList.toggle('on', a.dataset.g4 === id));
   const M = MODS.find(m => m[0] === id); $('sub').textContent = M ? M[2] : '';
   suite = id === 'corzo_r3' ? bancoCorzo(S) : bancoHexa(S, id);
   suite.update(0, S.t); camS.snap = true; hudEl.innerHTML = suite.hud(); suite.side();
  }
  function frame(now, dtFijo, pintar = true) {
   if (!alive) return; if (dtFijo == null) raf = requestAnimationFrame(frame);
   if (!host.isConnected) { api.destroy(); return; }
   const dt = dtFijo != null ? dtFijo : Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; S.t += dt;
   const w = host.clientWidth || 600, h = host.clientHeight || 480; if (el.width !== Math.round(w * R.getPixelRatio()) || el.height !== Math.round(h * R.getPixelRatio())) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
   if (!suite) return;
   try {
    suite.update(dt, S.t); camara(dt);
    const f = suite.focus(); sky.position.copy(cam.position);
    sun.target.position.copy(f.pos); sun.position.copy(f.pos).addScaledVector(sunDir, 50); sun.target.updateMatrixWorld();
    suite.frame(); acc += dt; if (acc > .1) { acc = 0; hudEl.innerHTML = suite.hud(); suite.side(); }
    flushRotulos(); if (pintar) R.render(scene, cam);
   } catch (e) { if (!fallo) { fallo = true; console.error('Entorno 3D:', e); } }
  }
  const api = {destroy() {
   if (!alive) return; alive = false; cancelAnimationFrame(raf);
   removeEventListener('keydown', onKD); removeEventListener('keyup', onKU); removeEventListener('blur', onBlur);
   el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp); el.removeEventListener('wheel', onWheel); el.removeEventListener('contextmenu', onCtx);
   try { if (suite) suite.dispose(); } catch (e) {  } suite = null;
   try { liberar(scene); envRT.dispose(); R.dispose(); R.forceContextLoss(); } catch (e) {  }
   if (el.parentNode) el.parentNode.removeChild(el); css.remove(); keys.clear(); virt.clear();
   if (C.bancoG4 === dbg) delete C.bancoG4;
  }};
  const dbg = {S, camS, get suite() { return suite; }, get estado() { return suite && suite.estado; }, cargar: nid => cargar(nid),
   avanzar(seg, dt = 1 / 60) { for (let t = 0; t < seg - 1e-9; t += dt) { last = performance.now(); frame(last, dt, t + dt >= seg - 1e-9); } return S.t; }};
  C.bancoG4 = dbg;
  cargar(id); raf = requestAnimationFrame(frame);
  return api;
 };
})();
