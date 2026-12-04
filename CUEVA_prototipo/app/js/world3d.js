'use strict';
C.World = (() => {
 let hiresMeshes = [], hemi, sun, rain, sock, lastWx = 0, vientoBox = 3;

 const solar = (d = new Date(), lat = 43.2506, lon = -3.9069) => { const rad = Math.PI / 180, jd = d / 864e5 + 2440587.5, n = jd - 2451545, L = (280.46 + .9856474 * n) % 360, g = (357.528 + .9856003 * n) % 360;
  const lam = (L + 1.915 * Math.sin(g * rad) + .02 * Math.sin(2 * g * rad)) * rad, eps = (23.439 - 4e-7 * n) * rad; const dec = Math.asin(Math.sin(eps) * Math.sin(lam)), ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24, ha = (gmst * 15 + lon) * rad - ra; const el = Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat * rad) - Math.sin(lat * rad) * Math.cos(ha)); return {el, az}; };
 function weather(dt, tgt) { const m = C.sim.meteo; if (!scene) return; rain.visible = (m.lluvia || 0) > .2;
  if (rain.visible && tgt) { rain.position.set(tgt.x, tgt.y, tgt.z); const p = rain.geometry.attributes.position; const vy = 9 * dt, wx = (m.viento || 0) * Math.sin((m.dir || 0) * Math.PI / 180) * dt * .6;
   for (let i = 0; i < p.count; i++) { let y = p.getY(i) - vy; if (y < 0) y += 220; p.setY(i, y); p.setX(i, ((p.getX(i) - wx + 200) % 400) - 200); } p.needsUpdate = true; rain.material.opacity = Math.min(.8, .25 + (m.lluvia || 0) * .12); }
  vientoBox = m.viento ?? vientoBox; if (sock) sock.rotation.y = -((m.dir || 0) + 180) * Math.PI / 180 + Math.PI / 2, sock.children[0].rotation.z = -Math.min(1.4, (m.viento || 0) / 9);
  const now = Date.now(); if (now - lastWx < 1000) return; lastWx = now; const s = solar(); const el = C.World.luz === 'dia' ? Math.max(s.el, .85) : s.el, cl = (m.nubes ?? 40) / 100;
  sun.position.set(Math.sin(s.az) * Math.cos(el) * -2000, Math.max(30, Math.sin(el) * 2000), Math.cos(s.az) * Math.cos(el) * 2000); const day = C.clamp((el + .1) / .5, 0, 1);
  sun.intensity = (.15 + .8 * day) * (1 - .55 * cl); hemi.intensity = .25 + .6 * day; const sky = new THREE.Color().setHSL(.58, .35 * (1 - cl), .05 + .17 * day * (1 - .4 * cl));
  if (!scene.userData.thermal) { scene.background = sky; const vis = (m.visib ?? 20) * 1000; scene.fog.color.copy(sky); scene.fog.near = Math.min(1500, vis * .3); scene.fog.far = C.clamp(vis * 1.2 + (m.lluvia ? -800 : 0), 400, 6000); } } let built = false, scene, T, bx, by, zb, terrain, overlayMesh, groups = {}, objs = {cows: {}, veh: {}, prc: {}}, views = [], walls = [], raf = 0, last = performance.now(), texLoader;
 const D = () => C.db.data;


 const z10 = (x, y) => { const d = T.dem10, fx = (x - T.x0) / d.cell, fy = (y - T.y0) / d.cell; const i = C.clamp(fx | 0, 0, d.nx - 2), j = C.clamp(fy | 0, 0, d.ny - 2); const tx = C.clamp(fx - i, 0, 1), ty = C.clamp(fy - j, 0, 1), g = (a, b) => d.z[b * d.nx + a];
  return g(i, j) * (1 - tx) * (1 - ty) + g(i + 1, j) * tx * (1 - ty) + g(i, j + 1) * (1 - tx) * ty + g(i + 1, j + 1) * tx * ty; };
 const inExt = (x, y) => x >= T.x0 && x <= T.x1 && y >= T.y0 && y <= T.y1;
 const L = (lon, lat, agl = 0) => { const [x, y] = C.geo.ll2utm(lon, lat); return new THREE.Vector3(x - bx, (inExt(x, y) ? z10(x, y) : zb) - zb + agl, -(y - by)); };
 const toLL = v => C.geo.utm2ll(v.x + bx, -v.z + by);
 const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };

 function build() {
  if (built) return; built = true; T = window.CUEVA_T2; const R = window.CUEVA_GIS.resumen; [bx, by] = R.base_propuesta.utm; zb = R.base_propuesta.cota_m;

  C.geo.z = (lon, lat) => { const [x, y] = C.geo.ll2utm(lon, lat); return inExt(x, y) ? z10(x, y) : null; };
  texLoader = new THREE.TextureLoader();
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a1418); scene.fog = new THREE.Fog(0x0a1418, 2200, 5200);
  hemi = new THREE.HemisphereLight(0xdfefff, 0x34402a, .78); scene.add(hemi); sun = new THREE.DirectionalLight(0xfff4e0, .85); sun.position.set(-900, 1400, 500); scene.add(sun);

  const rg = new THREE.BufferGeometry(), rp = new Float32Array(2400 * 3); for (let i = 0; i < 2400; i++) { rp[i * 3] = (Math.random() - .5) * 400; rp[i * 3 + 1] = Math.random() * 220; rp[i * 3 + 2] = (Math.random() - .5) * 400; }
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rain = new THREE.Points(rg, new THREE.PointsMaterial({color: 0xb8d8ff, size: .9, transparent: true, opacity: .55, depthWrite: false})); rain.visible = false; scene.add(rain);
  Object.assign(groups, {fence: new THREE.Group(), bld: new THREE.Group(), prc: new THREE.Group(), cows: new THREE.Group(), veh: new THREE.Group(), links: new THREE.Group(), path: new THREE.Group(), trail: new THREE.Group(), labels: new THREE.Group(), fix: new THREE.Group(), cer: new THREE.Group()});
  Object.values(groups).forEach(g => scene.add(g));

  const d = T.dem10, W = (d.nx - 1) * d.cell, H = (d.ny - 1) * d.cell; const geo = new THREE.PlaneGeometry(W, H, d.nx - 1, d.ny - 1); geo.rotateX(-Math.PI / 2);
  const cx = T.x0 + W / 2 - bx, cz = -(T.y0 + H / 2 - by), pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
  for (let k = 0; k < pos.count; k++) { const i = k % d.nx, r = Math.floor(k / d.nx), j = d.ny - 1 - r, z = d.z[j * d.nx + i]; pos.setX(k, pos.getX(k) + cx); pos.setZ(k, pos.getZ(k) + cz); pos.setY(k, z - zb);
   const t = C.clamp((z - d.zmin) / (d.zmax - d.zmin), 0, 1), c = new THREE.Color().setHSL(.26 - t * .14, .34, .22 + t * .2); cols.set([c.r, c.g, c.b], k * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({color: 0xffffff, vertexColors: false}); terrain = new THREE.Mesh(geo, mat); terrain.userData = {type: 'terreno'}; scene.add(terrain);
  const orto = C.offline && C.offline() && location.protocol === 'file:' ? null : T.orto_utm;
  texLoader.load(T.orto_utm, tx => { tx.anisotropy = 8; mat.map = tx; mat.needsUpdate = true; terrain.userData.orto = tx; }, undefined, () => { mat.vertexColors = true; mat.needsUpdate = true; });
  overlayMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2})); overlayMesh.visible = false; overlayMesh.renderOrder = 2; scene.add(overlayMesh);

  (T.hires || []).forEach(h => { const w = h.x1 - h.x0, hh = h.y1 - h.y0, st = 4, nx = Math.round(w / st), ny = Math.round(hh / st); const g = new THREE.PlaneGeometry(w, hh, nx, ny); g.rotateX(-Math.PI / 2);
   const pp = g.attributes.position; for (let k = 0; k < pp.count; k++) { const x = pp.getX(k) + h.x0 + w / 2, y = -pp.getZ(k) + h.y0 + hh / 2; pp.setX(k, x - bx); pp.setZ(k, -(y - by)); pp.setY(k, z10(x, y) - zb + .05); } g.computeVertexNormals();
   const m = new THREE.MeshLambertMaterial({color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}); const mesh = new THREE.Mesh(g, m); mesh.userData = {type: 'terreno'}; mesh.renderOrder = 1; mesh.visible = false; scene.add(mesh); hiresMeshes.push(mesh);
   texLoader.load(h.url, tx => { tx.anisotropy = 8; m.map = tx; m.needsUpdate = true; mesh.visible = true; }); });

  const skirt = new THREE.Mesh(new THREE.BoxGeometry(W, 40, H), new THREE.MeshLambertMaterial({color: 0x18231c})); skirt.position.set(cx, d.zmin - zb - 20.5, cz); scene.add(skirt);

  const postGeo = new THREE.CylinderGeometry(.06, .07, 1.35, 5), postPts = [];
  D().zonas.filter(z => z.tipo === 'Prado / pasto').forEach(z => { const polys = z.geom.type === 'Polygon' ? [z.geom.coordinates] : z.geom.coordinates;
   polys.forEach(p => { const ring = p[0]; const wire1 = [], wire2 = [], line = [];
    for (let k = 0; k < ring.length - 1; k++) { const a = C.geo.ll2utm(...ring[k]), b = C.geo.ll2utm(...ring[k + 1]), len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 5));
     for (let s = 0; s < n; s++) { const x = a[0] + (b[0] - a[0]) * s / n, y = a[1] + (b[1] - a[1]) * s / n, h = z10(x, y) - zb; postPts.push([x - bx, h, -(y - by)]); wire1.push(new THREE.Vector3(x - bx, h + .65, -(y - by))); wire2.push(new THREE.Vector3(x - bx, h + 1.15, -(y - by))); line.push(new THREE.Vector3(x - bx, h + .25, -(y - by))); } }
    [wire1, wire2].forEach(w => { w.push(w[0].clone()); groups.fence.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(w), new THREE.LineBasicMaterial({color: 0xcfd8dc, transparent: true, opacity: .55}))); });
    line.push(line[0].clone()); const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), new THREE.LineBasicMaterial({color: new THREE.Color(z.color)})); ln.userData = {type: 'zona', id: z.id}; groups.fence.add(ln); }); });
  const inst = new THREE.InstancedMesh(postGeo, new THREE.MeshLambertMaterial({color: 0x6b5a45}), postPts.length); const m4 = new THREE.Matrix4();
  postPts.forEach((p, i) => { m4.makeTranslation(p[0], p[1] + .67, p[2]); inst.setMatrixAt(i, m4); }); groups.fence.add(inst);

  try { buildCercas(); } catch (e) { console.warn('cercas 3D', e); }

  window.CUEVA_GIS.construcciones.features.forEach(f => { const ring = f.geometry.coordinates[0].map(([lo, la]) => { const [x, y] = C.geo.ll2utm(lo, la); return [x - bx, -(y - by)]; });
   const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, z))); const pl = f.properties.plantas === 'II' ? 2 : 1, h = pl * 3.2 + .8;
   const g = new THREE.ExtrudeGeometry(shape, {depth: h, bevelEnabled: false}); g.rotateX(Math.PI / 2); const zs = f.geometry.coordinates[0].map(([lo, la]) => C.geo.z(lo, la) ?? zb);
   const mesh = new THREE.Mesh(g, [new THREE.MeshLambertMaterial({color: f.properties.en_finca ? 0x8c3b33 : 0x6d5d55}), new THREE.MeshLambertMaterial({color: f.properties.en_finca ? 0xd8cbb8 : 0xb7aca0})]);
   mesh.position.y = Math.min(...zs) - zb + h; mesh.userData = {type: 'construccion', refcat: f.properties.refcat}; groups.bld.add(mesh); });

  const dk = D().docks[0], cap = new THREE.Group(); cap.add(mk(new THREE.BoxGeometry(2.9, 1.3, 2.9), 0x39444a, [0, .65, 0]));
  const roofL = mk(new THREE.BoxGeometry(1.45, .12, 2.9), 0xf5b83d, [-.72, 1.36, 0]), roofR = mk(new THREE.BoxGeometry(1.45, .12, 2.9), 0xf5b83d, [.72, 1.36, 0]); cap.add(roofL, roofR);
  cap.add(mk(new THREE.CylinderGeometry(.04, .04, 3.2, 6), 0x9aa, [1.3, 2.9, 1.3])); cap.add(mk(new THREE.BoxGeometry(.5, .04, .35), 0x1b2a40, [1.3, 4.3, 1.3]));

  sock = new THREE.Group(); const cone = new THREE.Mesh(new THREE.ConeGeometry(.18, .9, 10, 1, true), new THREE.MeshLambertMaterial({color: 0xff6a2a, side: THREE.DoubleSide})); cone.rotation.z = -Math.PI / 2; cone.geometry.translate(0, -.45, 0);
  const pivot = new THREE.Group(); pivot.add(cone); sock.add(pivot); sock.position.set(1.3, 4.4, -1.3); cap.add(sock); cap.add(mk(new THREE.CylinderGeometry(.03, .03, 4.4, 6), 0xbbbbbb, [1.3, 2.2, -1.3]));
  cap.position.copy(L(dk.lon, dk.lat, 0)); cap.userData = {type: 'dock', id: dk.id, roofL, roofR}; groups.prc.add(cap); objs.dock = cap;

  if (C.buildInfraG4) { try { const bx4 = C.buildInfraG4('box_pastor', {estado: {centrado: 1, carga: .9}}); bx4.position.copy(cap.position); bx4.rotation.y = Math.PI / 2;
    groups.prc.remove(cap); bx4.userData = Object.assign(bx4.userData, {type: 'dock', id: dk.id, g4: true}); bx4.traverse(o => { if (o.isMesh && o !== bx4) o.userData.type = o.userData.type || 'dock', o.userData.id = o.userData.id || dk.id; }); groups.prc.add(bx4); objs.dock = bx4; sock = null; } catch (e) { console.warn('box G4', e); }
   const d2 = (D().docks || []).find(x => x.id === 'dck_2'); if (d2) try { const gar = C.buildInfraG4('garaje_corzo', {estado: {puerta: 1, cargando: [.95, .6, true], luz: true}}); const gp = L(d2.lon, d2.lat + .000065, 0);
    gar.position.copy(gp); gar.rotation.y = -Math.PI / 2;
    gar.userData = Object.assign(gar.userData, {type: 'dock', id: 'dck_2', g4: true}); groups.prc.add(gar); objs.garaje = gar; } catch (e) { console.warn('garaje G4', e); } }

  const tagTex = id => canvasTex(128, 128, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#000'; g.fillRect(8, 8, w - 16, w - 16); g.fillStyle = '#fff'; let s = id * 2654435761 >>> 0;
   for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { s = (s * 1103515245 + 12345) >>> 0; if (s & 0x10000) g.fillRect(24 + c * 13.3, 24 + r * 13.3, 13.3, 13.3); } });
  const prc2 = (n, h, color, type, id) => { const g = new THREE.Group(); let p = null; try { p = C.buildInfraG4('prc2_poste', {semilla: n.prc?.fiducial?.id || 7}); } catch (e) { return null; }
   if (h > 3.5) { g.add(mk(new THREE.CylinderGeometry(.06, .08, h - 2.6, 8), 0xa7aeb3, [0, (h - 2.6) / 2, 0])); p.position.y = h - 2.6; } g.add(p);
   const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.5, 32), new THREE.MeshBasicMaterial({color, transparent: true, opacity: .55, side: THREE.DoubleSide})); ring.rotation.x = -Math.PI / 2; ring.position.y = .15; g.add(ring);
   g.userData = {type, id, ring, infra: p}; g.position.copy(L(n.lon, n.lat, 0)); return g; };
  const prcObj = (n, h, panel, color, type, id) => { if (C.buildInfraG4) { const q = prc2(n, h, color, type, id); if (q) return q; } const g = new THREE.Group(); g.add(mk(new THREE.CylinderGeometry(.07, .09, h, 6), 0x9aa6ad, [0, h / 2, 0]));
   const pm = new THREE.Mesh(new THREE.PlaneGeometry(panel, panel), new THREE.MeshBasicMaterial({map: tagTex(n.prc?.fiducial?.id || 1), side: THREE.DoubleSide})); pm.position.set(0, h - panel / 2 - .2, .1); g.add(pm);
   g.add(mk(new THREE.BoxGeometry(.6, .03, .4), 0x1b2a40, [0, h + .05, -.2], [-.5, 0, 0])); g.add(mk(new THREE.CylinderGeometry(.015, .015, .9, 4), 0xdddddd, [.2, h + .45, 0]));
   const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.5, 32), new THREE.MeshBasicMaterial({color, transparent: true, opacity: .55, side: THREE.DoubleSide})); ring.rotation.x = -Math.PI / 2; ring.position.y = .15; g.add(ring); g.userData = {type, id, ring};
   g.position.copy(L(n.lon, n.lat, 0)); return g; };
  D().pasos.forEach(p => { const o = prcObj(p, 3, .8, 0x4aa3ff, 'paso', p.id); groups.prc.add(o); objs.prc[p.id] = o; });
  D().neuronas.filter(n => n.funcion?.startsWith('Relé')).forEach(n => { const o = prcObj(n, 6, 1.0, 0xa78bfa, 'neurona', n.id); groups.prc.add(o); objs.prc[n.id] = o; });
  D().neuronas.filter(n => n.funcion?.startsWith('Abrevadero') && n.lat).forEach(n => { if (C.buildInfraG4) try { const g = new THREE.Group(), b = C.buildInfraG4('ant_bebedero'); g.add(b); g.position.copy(L(n.lon, n.lat, 0)); g.userData = {type: 'neurona', id: n.id, infra: b}; groups.prc.add(g); objs.prc[n.id] = g; return; } catch (e) { console.warn('bebedero G4', e); }
   const g = new THREE.Group(); g.add(mk(new THREE.BoxGeometry(2.2, .55, .7), 0x7d878c, [0, .28, 0]));
   const w = mk(new THREE.BoxGeometry(2.05, .02, .55), 0x2f7fd6, [0, .5, 0]); g.add(w); g.position.copy(L(n.lon, n.lat, 0)); g.userData = {type: 'neurona', id: n.id, water: w}; groups.prc.add(g); objs.prc[n.id] = g; });

  const nodes = {capsula: [dk.lon, dk.lat, 6]}; (T.pasos_ref || []).forEach(p => nodes[p.refcat] = [p.lon, p.lat, 2.5]);
  (T.radio?.enlaces || []).forEach(e => { const a = nodes[e.a], b = nodes[e.b]; if (!a || !b) return; const col = e.estado === 'despejado' ? 0x3ecf8e : e.estado === 'fresnel' ? 0xffb020 : 0xff5468;
   const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([L(a[0], a[1], a[2]), L(b[0], b[1], b[2])]), new THREE.LineDashedMaterial({color: col, dashSize: 10, gapSize: 6, transparent: true, opacity: .85})); l.computeLineDistances(); groups.links.add(l); });
  D().neuronas.filter(n => n.funcion?.startsWith('Relé')).forEach(n => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([L(dk.lon, dk.lat, 6), L(n.lon, n.lat, 6)]), new THREE.LineBasicMaterial({color: 0xa78bfa})); groups.links.add(l); });
  groups.links.visible = false;
  syncVehicles(true);
  loop();
 }


 let cerT = 0;
 function buildCercas() { const d = D(); if (!d.puntos) return; objs.cer = {puntos: {}};
  const G = {mast: new THREE.CylinderGeometry(.05, .07, 1, 6), box: new THREE.BoxGeometry(.32, .26, .16), panel: new THREE.BoxGeometry(.6, .03, .4), led: new THREE.SphereGeometry(.08, 8, 6), ant: new THREE.CylinderGeometry(.02, .02, 1, 5)};
  const M = {mast: new THREE.MeshLambertMaterial({color: 0x9aa6ad}), box: new THREE.MeshLambertMaterial({color: 0x2f3a40}), orb: new THREE.MeshLambertMaterial({color: 0xe8e2d4}), panel: new THREE.MeshLambertMaterial({color: 0x1b2a40}), tit: new THREE.MeshLambertMaterial({color: 0xf2b632})};
  (d.puntos || []).forEach(p => { if (p.tipo === 'bebedero' || !Number.isFinite(p.lat)) return;
   const g = new THREE.Group(), h = p.tipo === 'orbita' ? (p.mastil_m || 6) : p.tipo === 'titan' ? 1.6 : p.tipo === 'meteo' ? 2.5 : 1.2;
   const ms = new THREE.Mesh(G.mast, M.mast); ms.scale.y = h; ms.position.y = h / 2; g.add(ms);
   const bxm = new THREE.Mesh(G.box, p.tipo === 'orbita' ? M.orb : p.tipo === 'titan' ? M.tit : M.box); bxm.position.y = h * (p.tipo === 'orbita' ? .45 : .8); if (p.tipo === 'orbita') bxm.scale.set(1.6, 2, 1.6); g.add(bxm);
   if (p.tipo === 'orbita') { const an = new THREE.Mesh(G.ant, M.orb); an.scale.y = 1.6; an.position.y = h + .8; g.add(an); }
   if (p.tipo === 'titan') [-0.5, 0.5].forEach(x => { const an = new THREE.Mesh(new THREE.BoxGeometry(.06, .5, .3), M.box); an.position.set(x, 1, 0); g.add(an); });
   if (/Solar|solar/.test(p.alimentacion || '') || p.tipo === 'meteo') { const pn = new THREE.Mesh(G.panel, M.panel); pn.position.y = h * .7 + .3; pn.rotation.x = -.5; g.add(pn); }
   const led = new THREE.Mesh(G.led, new THREE.MeshBasicMaterial({color: 0x3ecf8e})); led.position.y = h * .82 + .25; g.add(led);
   g.position.copy(L(p.lon, p.lat, 0)); g.userData = {punto: p.id, led}; groups.cer.add(g); objs.cer.puntos[p.id] = g; }); }
 function syncCercas(t) { if (!objs.cer) return; if (t - cerT < 2) return; cerT = t; const d = D(), P = d.cercas_puertas || {};
  (d.puntos || []).forEach(p => { const o = objs.cer.puntos[p.id]; if (!o) return; let c = p.estado === 'sin señal' ? 0xff5468 : p.estado === 'batería baja' ? 0xffb020 : 0x3ecf8e;
   if (p.tipo === 'puerta' && P[p.id]?.abierta) c = 0xffb020; o.userData.led.material.color.setHex(c); }); }
 function mk(geo, color, p = [0, 0, 0], r) { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({color})); m.position.set(...p); if (r) m.rotation.set(...r); return m; }


 const coat = {};
 const coatTex = raza => coat[raza] ||= canvasTex(64, 64, (g, w) => { const base = {Limusina: '#b8743a', 'Asturiana de los Valles': '#a9774a', 'Parda de Montaña': '#7b6a5c', Pirenaica: '#c99a5e', Tudanca: '#6f6660', Monchina: '#8a5a2b', Cruzada: '#5a4636'}[raza] || '#8a5a2b';
  g.fillStyle = base; g.fillRect(0, 0, w, w); if (raza === 'Tudanca') { g.fillStyle = 'rgba(20,18,16,.35)'; g.fillRect(0, 0, w, w * .35); } });
 function mkCow(a) { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({map: coatTex(a.raza)}), dark = new THREE.MeshLambertMaterial({color: 0x2a2320});
  const body = new THREE.Mesh(new THREE.BoxGeometry(.75, .8, 1.75), m); body.position.y = 1.05; g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.38, .42, .55), m); head.position.set(0, 1.25, 1.05); g.add(head); const muz = new THREE.Mesh(new THREE.BoxGeometry(.3, .22, .12), dark); muz.position.set(0, 1.12, 1.36); g.add(muz);
  const legs = []; [[-.25, .65], [.25, .65], [-.25, -.65], [.25, -.65]].forEach(([x, z]) => { const lg = new THREE.Group(); lg.position.set(x, .7, z); const l = new THREE.Mesh(new THREE.BoxGeometry(.14, .7, .14), m); l.position.y = -.35; lg.add(l); g.add(lg); legs.push(lg); });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(.05, .6, .05), dark); tail.position.set(0, .95, -.9); g.add(tail);
  if (a.crotal) { const cl = new THREE.Mesh(new THREE.BoxGeometry(.06, .1, .05), new THREE.MeshLambertMaterial({color: 0xf2b632})); cl.position.set(.24, 1.42, .98); g.add(cl); }
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 20), new THREE.MeshBasicMaterial({color: 0xff5468, transparent: true, opacity: .8, side: THREE.DoubleSide})); halo.rotation.x = -Math.PI / 2; halo.position.y = .1; halo.visible = false; g.add(halo);
  g.scale.setScalar(a.categoria?.startsWith('Ternero') ? .58 : a.categoria === 'Toro reproductor' ? 1.15 : 1); g.userData = {type: 'animal', id: a.id, legs, halo, body}; return g; }
 function syncCows(dt) { D().animales.forEach(a => { let o = objs.cows[a.id]; if (!a.pos || a.estado === 'baja') { if (o) { groups.cows.remove(o); delete objs.cows[a.id]; } return; }
   if (!o) { o = objs.cows[a.id] = mkCow(a); groups.cows.add(o); o.position.copy(L(a.pos[0], a.pos[1])); }
   const p = L(a.pos[0], a.pos[1]); const sp = o.position.distanceTo(p) / Math.max(dt, .016); o.position.lerp(p, .2); o.rotation.y = -(a.hdg || 0) + Math.PI / 2;
   const ph = (o.userData.ph = (o.userData.ph || 0) + dt * C.clamp(sp, 0, 3) * 5); o.userData.legs.forEach((l, k) => l.rotation.x = Math.sin(ph + (k % 3 ? Math.PI : 0)) * Math.min(.5, sp * .3));
   o.userData.halo.visible = !!(a.huido || a.inmovil); o.userData.halo.material.color.set(a.huido ? 0xff5468 : 0xffb020); });
 }

 const VMAP = {uas_pa01: 'pa6', ugv_t1: 'ugv_oruga', ugv_r1: 'ugv_ruedas', ugv_c1: 'corzo'};
 function fallbackVeh(kind) { const g = new THREE.Group();
  if (kind === 'uas') { g.add(mk(new THREE.BoxGeometry(.6, .3, .6), 0x1d262b)); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; const arm = mk(new THREE.BoxGeometry(.8, .06, .06), 0x333c40, [Math.cos(a) * .4, .1, Math.sin(a) * .4]); arm.rotation.y = -a; g.add(arm);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .02, 20), new THREE.MeshBasicMaterial({color: 0xf5b83d, transparent: true, opacity: .35})); d.position.set(Math.cos(a) * .8, .16, Math.sin(a) * .8); d.name = 'rotor_' + k; g.add(d); } }
  else if (kind === 'corzo') { g.add(mk(new THREE.BoxGeometry(.9, .22, .5), 0xf5b83d, [0, .78, 0]));
   [[-.42, .38], [.42, .38], [-.42, -.38], [.42, -.38]].forEach(([x, z], i) => { const leg = new THREE.Group(); leg.name = 'pata_' + i; leg.position.set(x * .8, .72, z);
    const th = mk(new THREE.CylinderGeometry(.025, .025, .42, 6), 0x222222, [0, -.18, 0], [0, 0, x > 0 ? -.35 : .35]); leg.add(th); g.add(leg);
    const w = mk(new THREE.TorusGeometry(.33, .06, 8, 24), 0x111111, [x * 1.05, .37, z * 1.25]); w.name = 'rueda_' + i; g.add(w); });
   g.add(mk(new THREE.CylinderGeometry(.015, .015, 1.1, 6), 0xaaaaaa, [-.3, 1.35, 0])); }
  else { g.add(mk(new THREE.BoxGeometry(1.3, .6, 1.0), kind === 'ruedas' ? 0x3a6ea5 : 0x4aa3ff, [0, .7, 0])); if (kind === 'ruedas') [[-.55, .5], [.55, .5], [-.55, -.5], [.55, -.5]].forEach(([x, z], i) => { const w = mk(new THREE.CylinderGeometry(.33, .33, .28, 16), 0x111111, [x, .33, z], [Math.PI / 2, 0, 0]); w.name = 'rueda_' + i; g.add(w); });
   else [-.6, .6].forEach(z => g.add(mk(new THREE.BoxGeometry(1.5, .45, .25), 0x111111, [0, .25, z]))); g.add(mk(new THREE.CylinderGeometry(.03, .03, 1.2, 6), 0xaaaaaa, [-.3, 1.5, 0])); }
  return g; }

 const G4MAP = {uas_pa01: 'hexa_agricola', ugv_c1: 'corzo_r3'};
 function vehObj(v, kind) { let g = null; const id = VMAP[v.id], g4 = G4MAP[v.id];
  try { if (g4 && C.buildG4 && window.CUEVA_G4_MODELS?.[g4]) g = C.buildG4(g4); else if (C.buildVehicle && window.CUEVA_MODELS?.[id]) g = C.buildVehicle(id, {detail: 'media'}); } catch (e) { console.warn('buildVehicle', e); }
  if (!g) g = fallbackVeh(kind === 'uas' ? 'uas' : v.traccion?.startsWith('Patas') ? 'corzo' : v.traccion?.startsWith('Ruedas') ? 'ruedas' : 'oruga');
  const w = new THREE.Group(); w.add(g); w.userData = {type: kind === 'uas' ? 'dron' : 'robot', id: v.id, model: g};
  if (kind === 'uas') { const beam = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 28, 1, true), new THREE.MeshBasicMaterial({color: 0x2dd4bf, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false})); w.add(beam); w.userData.beam = beam;
   const ell = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40), new THREE.MeshBasicMaterial({color: 0xf5b83d, transparent: true, opacity: .9, side: THREE.DoubleSide})); ell.rotation.x = -Math.PI / 2; w.add(ell); w.userData.err = ell; }
  else { const ell = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40), new THREE.MeshBasicMaterial({color: 0xf5b83d, transparent: true, opacity: .9, side: THREE.DoubleSide})); ell.rotation.x = -Math.PI / 2; ell.position.y = .1; w.add(ell); w.userData.err = ell; }
  return w; }
 function syncVehicles(init, dt = .016, t = 0) { [...D().drones.map(v => ['uas', v]), ...D().robots.map(v => ['ugv', v])].forEach(([kind, v]) => { let o = objs.veh[v.id];
   if (!o) { o = objs.veh[v.id] = vehObj(v, kind); groups.veh.add(o); } if (!v.pos) return;
   const p = L(v.pos[0], v.pos[1], kind === 'uas' ? (v.alt || 0) + .4 : 0); if (init) o.position.copy(p); else o.position.lerp(p, .25); o.rotation.y = -(v.hdg || 0);
   const flying = kind === 'uas' && (v.alt || 0) > .5; const mdl = o.userData.model; try { if (mdl.userData.g4) C.animateG4(mdl, t, mdl.userData.g4.tipo === 'hexa' ? {rpm: flying ? 1900 : 0, antena: flying && v.mision ? 1 : 0, azimut: t * 30} : {v: v.mision ? 1.2 : 0, tapa: {alza: v.mision ? 0 : .3, azimut: t * 20}}); else if (C.animateVehicle) C.animateVehicle(mdl, t, {rpm: flying ? 1900 : 0, v: v.mision ? 1.2 : 0}); else mdl.children.forEach(c => { if (c.name?.startsWith('rotor_')) c.rotation.y = flying ? t * 40 : 0; if (c.name?.startsWith('rueda_')) c.rotation.y = v.mision ? t * 3 : 0; }); } catch (e) {}
   if (o.userData.beam) { const h = Math.max(.5, v.alt || 0); o.userData.beam.visible = flying; o.userData.beam.scale.set(h * .62, h, h * .62); o.userData.beam.position.y = -h / 2; }
   const e = Math.max(.05, v.loc?.err_m || .05); o.userData.err.scale.setScalar(e * (kind === 'uas' ? 1 : 1)); if (kind === 'uas') o.userData.err.position.y = -(v.alt || 0) + .15; o.userData.err.material.color.set(e < .2 ? 0x3ecf8e : e < 1 ? 0xf5b83d : 0xff5468);
   if (flying && trailOn) { const tr = (o.userData.trail ||= []); if (!tr.length || tr[tr.length - 1].distanceTo(o.position) > 4) { tr.push(o.position.clone()); if (tr.length > 500) tr.shift(); if (!o.userData.tl) { o.userData.tl = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: 0x2dd4bf})); groups.trail.add(o.userData.tl); } o.userData.tl.geometry.setFromPoints(tr); } } }); }
 let trailOn = true;


 function loop() { raf = requestAnimationFrame(loop); const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; const t = now / 1000;
  if (!views.length && !walls.length) return;
  syncCows(dt); syncVehicles(false, dt, t); syncCercas(t);
  const dk = objs.dock; if (dk && dk.userData.g4) { const open = C.db.get('docks', dk.userData.id)?.estado === 'Techo abierto', u = dk.userData; u.ap = (u.ap || 0) + ((open ? 1 : 0) - (u.ap || 0)) * Math.min(1, dt * 1.2);
   C.animateInfraG4(dk, t, {apertura: u.ap, centrado: u.ap > .02 ? 0 : 1, viento: vientoBox, led: open ? 'carga' : 'ok'}); }
  if (objs.garaje) C.animateInfraG4(objs.garaje, t, {});
  Object.values(objs.prc).forEach(o => { if (o.userData.infra) C.animateInfraG4(o.userData.infra, t, {led: 'ok', pulso: Math.max(0, Math.sin(t * 1.3 + o.position.x) - .9) * 10}); });
  if (dk && !dk.userData.g4) { const open = C.db.get('docks', dk.userData.id)?.estado === 'Techo abierto'; dk.userData.roofL.position.x += ((open ? -2.1 : -.72) - dk.userData.roofL.position.x) * .08; dk.userData.roofR.position.x += ((open ? 2.1 : .72) - dk.userData.roofR.position.x) * .08; }
  Object.values(objs.prc).forEach(o => { if (o.userData.ring) o.userData.ring.material.opacity = .35 + .25 * Math.sin(t * 2); if (o.userData.water) { const n = C.db.get('neuronas', o.userData.id); if (n?.nivel != null) o.userData.water.scale.y = 1, o.userData.water.position.y = .1 + .4 * n.nivel / 100; } });
  weather(dt, views[0]?.st?.tgt); views.forEach(v => v.frame(dt, t)); walls.forEach(w => w.frame(t)); }


 function attach(el, o = {}) { build(); const r = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: !!o.capture}); r.setPixelRatio(Math.min(2, devicePixelRatio)); el.appendChild(r.domElement); r.domElement.style.display = 'block';
  const cam = new THREE.PerspectiveCamera(48, 1, .5, 9000); const st = {tgt: new THREE.Vector3(0, 0, 0), r: o.r || 1900, th: o.th ?? -.55, ph: o.ph ?? .9, follow: null};
  const size = () => { const w = el.clientWidth || 800, h = el.clientHeight || 500; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }; size(); const ro = new ResizeObserver(size); ro.observe(el);
  const cv = r.domElement; cv.style.touchAction = 'none'; let drag = null, moved = 0;
  cv.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, b: e.button, sh: e.shiftKey}; moved = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointerup', e => { if (drag && moved < 4 && drag.b === 0) pick(e); drag = null; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
   if (drag.b === 2 || drag.sh) { const f = st.r / 900; st.tgt.add(new THREE.Vector3(-dx * f, 0, -dy * f).applyAxisAngle(new THREE.Vector3(0, 1, 0), st.th)); st.follow = null; } else { st.th -= dx * .005; st.ph = C.clamp(st.ph - dy * .005, .06, 1.52); } });
  cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { e.preventDefault(); st.r = C.clamp(st.r * (1 + Math.sign(e.deltaY) * .12), 8, 5000); }, {passive: false});
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  function pick(e) { const b = cv.getBoundingClientRect(); mouse.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(mouse, cam);
   const hits = ray.intersectObjects([groups.cows, groups.veh, groups.prc, groups.bld, ...hiresMeshes, terrain], true);
   for (const h of hits) { let o = h.object; while (o && !o.userData?.type) o = o.parent; if (!o) continue; const u = o.userData;
    if (u.type === 'terreno') { const [lon, lat] = toLL(h.point); const z = D().zonas.find(z => z.geom && z.tipo === 'Prado / pasto' && C.geo.inGeom([lon, lat], z.geom)); if (z) C.select('zona', z.id); else if (o2.onGround) o2.onGround([lon, lat]); return; }
    if (u.type === 'construccion') { C.toast(`Construcción catastral · ${u.refcat}`); return; } C.select(u.type, u.id); return; } }
  const o2 = {el, cam, st, renderer: r,
   frame(dt) { if (st.follow) { const f = objs.veh[st.follow] || objs.cows[st.follow]; if (f) st.tgt.lerp(f.position, .12); }
    cam.position.set(st.tgt.x + st.r * Math.sin(st.ph) * Math.sin(st.th), st.tgt.y + st.r * Math.cos(st.ph), st.tgt.z + st.r * Math.sin(st.ph) * Math.cos(st.th)); cam.lookAt(st.tgt); r.render(scene, cam); },
   preset(n) { st.follow = null; if (n === 'top') { st.tgt.set(0, 0, 0); st.ph = .07; st.r = 2600; } else if (n === 'base') { st.tgt.set(0, 0, 0); st.r = 160; st.ph = .95; } else { st.tgt.set(-250, 0, -180); st.r = 1900; st.ph = .9; st.th = -.55; } },
   focus(type, id, r = 90) { const o = type === 'animal' ? objs.cows[id] : (type === 'dron' || type === 'robot') ? objs.veh[id] : objs.prc[id]; if (o) { st.tgt.copy(o.position); st.r = r; st.ph = .85; } else if (type === 'zona') { const z = C.db.get('zonas', id); if (z) { const c = C.geo.centroid(z.geom); st.tgt.copy(L(c[0], c[1])); st.r = 420; } } },
   follow(id) { st.follow = id; st.r = 70; },
   destroy() { views = views.filter(v => v !== o2); ro.disconnect(); r.dispose(); el.innerHTML = ''; }};
  views.push(o2); return o2; }


 function wall(el, cells) { build(); const r = new THREE.WebGLRenderer({antialias: false}); r.setPixelRatio(1); r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; el.style.position = 'relative'; el.appendChild(r.domElement);
  const cams = cells.map(() => new THREE.PerspectiveCamera(60, 16 / 9, .3, 4000)); let lastR = 0;
  const thermal = {terrain: new THREE.MeshBasicMaterial({color: 0x1a1d2b}), hot: new THREE.MeshBasicMaterial({color: 0xffe08a})};
  const w = {cells, thermalIds: new Set(['cam_uas']),
   frame(t) { if (t - lastR < .1) return; lastR = t; const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return; if (r.domElement.width !== W || r.domElement.height !== H) r.setSize(W, H, false);
    r.setScissorTest(true); r.setClearColor(0x050809); r.clear(); const eb = el.getBoundingClientRect();
    cells.forEach((c, i) => { const cam = cams[i], b = c.el.getBoundingClientRect(); const x = b.left - eb.left, y = H - (b.bottom - eb.top), cw = b.width, ch = b.height; if (cw < 4) return;
     const def = C.db.get('camaras', c.id); if (!def) return; cam.aspect = cw / ch; cam.updateProjectionMatrix();
     if (def.tipo === 'a bordo') { const v = C.db.get('drones', def.vehiculo) || C.db.get('robots', def.vehiculo); const o = objs.veh[v?.id]; if (!o) return;
      if (def.vehiculo.startsWith('uas')) { cam.fov = 58; cam.position.copy(o.position).add(new THREE.Vector3(0, -.3, 0)); const f = new THREE.Vector3(Math.cos(v.hdg || 0) * 30, -Math.max(8, (v.alt || 0)) * 1.4, -Math.sin(v.hdg || 0) * 30); cam.lookAt(cam.position.clone().add(f)); }
      else { cam.fov = 70; cam.position.copy(o.position).add(new THREE.Vector3(0, 1.9, 0)); cam.lookAt(cam.position.clone().add(new THREE.Vector3(Math.cos(v.hdg || 0) * 20, -2.5, -Math.sin(v.hdg || 0) * 20))); } }
     else { cam.fov = 62; cam.position.copy(L(def.lon, def.lat, def.h || 3)); cam.lookAt(L(def.mira[0], def.mira[1], 1)); }
     cam.updateProjectionMatrix(); r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch);
     const th = c.thermal ?? w.thermalIds.has(c.id); if (th) { swapThermal(true); r.render(scene, cam); swapThermal(false); } else r.render(scene, cam);
     if (c.onFrame) c.onFrame(def); }); r.setScissorTest(false); },
   destroy() { walls = walls.filter(x => x !== w); r.dispose(); r.domElement.remove(); }};
  const saved = new Map(); let sbg, sfog; function swapThermal(on) { if (on) { scene.userData.thermal = true; sbg = scene.background; sfog = scene.fog.color.clone(); rain.userData.v = rain.visible; rain.visible = false; scene.background = new THREE.Color(0x07080f); scene.fog.color.set(0x07080f); saved.set(terrain, terrain.material); terrain.material = thermal.terrain; groups.bld.visible = groups.fence.visible = false; hiresMeshes.forEach(m => m.visible = false);
    Object.values(objs.cows).forEach(o => { o.traverse(m => { if (m.isMesh && m.material !== thermal.hot) { saved.set(m, m.material); m.material = thermal.hot; } }); }); }
   else { saved.forEach((mat, m) => m.material = mat); saved.clear(); scene.userData.thermal = false; scene.background = sbg; scene.fog.color.copy(sfog); rain.visible = rain.userData.v; groups.bld.visible = groups.fence.visible = true; hiresMeshes.forEach(m => m.visible = !!m.material.map); } }
  walls.push(w); return w; }


 function setOverlay(name) { build(); if (!name || name === 'orto') { overlayMesh.visible = false; return; } const url = T.overlays?.[name]; if (!url) return;
  texLoader.load(url, tx => { tx.magFilter = THREE.NearestFilter; overlayMesh.material.map = tx; overlayMesh.material.needsUpdate = true; overlayMesh.visible = true; }); }
 function showPath(wps, color = 0xf5b83d) { build(); groups.path.clear(); if (!wps?.length) return; const pts = wps.map(w => L(w[0], w[1], (w[2] ?? 40)));
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({color, dashSize: 6, gapSize: 4})); l.computeLineDistances(); groups.path.add(l);

  const cur = []; pts.forEach(p => { const [lon, lat] = toLL(p); cur.push(p.clone(), L(lon, lat, 0)); }); groups.path.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cur), new THREE.LineBasicMaterial({color, transparent: true, opacity: .18}))); }
 function flashFix(fromLL, toVehId, color = 0x2dd4bf) { build(); const o = objs.veh[toVehId]; if (!o) return; const a = L(fromLL[0], fromLL[1], 2.6); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, o.position.clone()]), new THREE.LineBasicMaterial({color, transparent: true, opacity: 1})); groups.fix.add(l);
  let k = 0; const f = () => { k++; l.material.opacity = 1 - k / 40; if (k < 40) requestAnimationFrame(f); else { groups.fix.remove(l); l.geometry.dispose(); } }; f(); }
 return {luz: 'real', build, attach, wall, setOverlay, showPath, flashFix, toL: (...a) => (build(), L(...a)), groups: () => groups,
  layer(name, on) { build(); if (groups[name]) groups[name].visible = on; if (name === 'trail') { trailOn = on; if (!on) Object.values(objs.veh).forEach(o => { o.userData.trail = []; if (o.userData.tl) o.userData.tl.geometry.setFromPoints([]); }); } }};
})();
