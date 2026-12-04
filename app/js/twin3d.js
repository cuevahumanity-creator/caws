'use strict';
C.Twin3D = function (el, opts = {}) {
 const G = window.CUEVA_GIS, Dm = G.dem, R = G.resumen; const D = C.db.data;
 const [bx, by] = R.base_propuesta.utm; const zb = R.base_propuesta.cota_m; const EX = opts.exag || 1;
 const W = el.clientWidth || 800, H = el.clientHeight || 500;
 const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(W, H); el.appendChild(renderer.domElement);
 const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1418); scene.fog = new THREE.Fog(0x0b1418, 1800, 4200);
 const cam = new THREE.PerspectiveCamera(50, W / H, 1, 8000);
 scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x2a3a20, .85)); const sun = new THREE.DirectionalLight(0xffffff, .75); sun.position.set(-800, 1200, 600); scene.add(sun);
 const toL = (lon, lat, agl) => { const [x, y] = C.geo.ll2utm(lon, lat); const z = C.geo.z(lon, lat) ?? zb; return new THREE.Vector3(x - bx, (z - zb) * EX + (agl || 0), -(y - by)); };
 const toLL = v => C.geo.utm2ll(v.x + bx, -v.z + by);
 const geo = new THREE.PlaneGeometry((Dm.nx - 1) * Dm.cell, (Dm.ny - 1) * Dm.cell, Dm.nx - 1, Dm.ny - 1); geo.rotateX(-Math.PI / 2);
 const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3); const cx0 = Dm.x0 + (Dm.nx - 1) * Dm.cell / 2 - bx, cy0 = Dm.y0 + (Dm.ny - 1) * Dm.cell / 2 - by;
 const zones = D.zonas.filter(z => z.tipo === 'Prado / pasto' && z.geom);
 for (let k = 0; k < pos.count; k++) { const i = k % Dm.nx, j = Dm.ny - 1 - Math.floor(k / Dm.nx); const zz = Dm.z[j * Dm.nx + i] ?? zb;
  pos.setX(k, pos.getX(k) + cx0); pos.setZ(k, pos.getZ(k) - cy0); pos.setY(k, (zz - zb) * EX);
  const t = C.clamp((zz - Dm.zmin) / (Dm.zmax - Dm.zmin), 0, 1); let c = new THREE.Color().setHSL(.27 - t * .12, .38, .2 + t * .22);
  const ll = C.geo.utm2ll(Dm.x0 + i * Dm.cell, Dm.y0 + j * Dm.cell); const zn = zones.find(z => C.geo.inGeom(ll, z.geom)); if (zn) c.lerp(new THREE.Color(zn.color), .55);
  cols.set([c.r, c.g, c.b], k * 3); }
 geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
 const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors: true})); scene.add(terrain);
 const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: 0x000000, wireframe: true, transparent: true, opacity: .06})); scene.add(wire);
 zones.forEach(z => { const polys = z.geom.type === 'Polygon' ? [z.geom.coordinates] : z.geom.coordinates;
  polys.forEach(p => { const pts = p[0].map(([lo, la]) => toL(lo, la, 1.2)); scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color: z.color}))); }); });
 G.construcciones.features.forEach(f => { const r = f.geometry.coordinates[0]; const c = r.reduce((a, b) => [a[0] + b[0] / r.length, a[1] + b[1] / r.length], [0, 0]); const s = Math.sqrt(f.properties.area_m2);
  const m = new THREE.Mesh(new THREE.BoxGeometry(s, f.properties.plantas === 'II' ? 6 : 3.5, s), new THREE.MeshLambertMaterial({color: f.properties.en_finca ? 0xb85450 : 0x6b5b55})); const p = toL(c[0], c[1], f.properties.plantas === 'II' ? 3 : 1.75); m.position.copy(p); scene.add(m); });
 const dk = D.docks[0]; const dock = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(4, 1.6, 3), new THREE.MeshLambertMaterial({color: 0x2b3438})); body.position.y = .8; dock.add(body);
 const roofL = new THREE.Mesh(new THREE.BoxGeometry(2, .15, 3), new THREE.MeshLambertMaterial({color: 0xf2b632})), roofR = roofL.clone(); roofL.position.set(-1, 1.68, 0); roofR.position.set(1, 1.68, 0); dock.add(roofL, roofR);
 dock.position.copy(toL(dk.lon, dk.lat, 0)); scene.add(dock);
 D.pasos.forEach(p => { const g = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 3, 8), new THREE.MeshLambertMaterial({color: 0x4aa3ff})); g.position.copy(toL(p.lon, p.lat, 1.5)); scene.add(g); });
 const cowGeo = new THREE.BoxGeometry(1.0, 1.3, 2.3), cowMat = new THREE.MeshLambertMaterial({color: 0xeeeeee}), cowMat2 = new THREE.MeshLambertMaterial({color: 0x222222});
 const cows = {}; const syncCows = () => D.animales.forEach(a => { if (!a.pos || a.estado === 'baja') return; let m = cows[a.id];
  if (!m) { m = new THREE.Mesh(cowGeo, (a.raza === 'Limusina' || a.raza === 'Asturiana de los Valles' || a.raza === 'Pirenaica' ? new THREE.MeshLambertMaterial({color: 0xb8743a}) : a.raza === 'Monchina' ? new THREE.MeshLambertMaterial({color: 0x8a5a2b}) : cowMat2).clone()); scene.add(m); cows[a.id] = m; }
  const p = toL(a.pos[0], a.pos[1], .9); m.position.copy(p); m.rotation.y = -(a.hdg || 0) + Math.PI / 2; m.scale.setScalar(a.categoria?.startsWith('Ternero') ? .6 : 1);
  m.material.emissive = new THREE.Color(a.huido ? 0x660000 : a.inmovil ? 0x553300 : 0x000000); });
 const mkDrone = () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(.6, .3, .6), new THREE.MeshLambertMaterial({color: 0x1d262b})); g.add(b);
  const rot = []; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; const arm = new THREE.Mesh(new THREE.BoxGeometry(.8, .06, .06), new THREE.MeshLambertMaterial({color: 0x333c40})); arm.position.set(Math.cos(a) * .4, .1, Math.sin(a) * .4); arm.rotation.y = -a; g.add(arm);
   const d = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .02, 20), new THREE.MeshBasicMaterial({color: 0xf2b632, transparent: true, opacity: .3})); d.position.set(Math.cos(a) * .8, .16, Math.sin(a) * .8); g.add(d); rot.push(d); }
  const ant = new THREE.Mesh(new THREE.ConeGeometry(.22, .3, 12), new THREE.MeshLambertMaterial({color: 0x3ecf8e})); ant.position.y = -.35; ant.rotation.x = Math.PI; g.add(ant); g.userData = {rot, ant};
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), new THREE.MeshBasicMaterial({color: 0x3ecf8e, transparent: true, opacity: .08, side: THREE.DoubleSide})); g.add(beam); g.userData.beam = beam; g.scale.setScalar(opts.droneScale || 3); return g; };
 const drone = mkDrone(); scene.add(drone);
 const ugv = new THREE.Mesh(new THREE.BoxGeometry(1.2, .7, 1.6), new THREE.MeshLambertMaterial({color: 0x4aa3ff})); ugv.scale.setScalar(2); scene.add(ugv);
 const paths = new THREE.Group(); scene.add(paths); const trail = []; const trailLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: 0x3ecf8e})); scene.add(trailLine);
 const st = {tgt: new THREE.Vector3(0, 0, 0), r: 1700, th: -0.6, ph: 0.85, follow: false};
 const place = () => { if (st.follow) st.tgt.lerp(drone.position, .15); cam.position.set(st.tgt.x + st.r * Math.sin(st.ph) * Math.sin(st.th), st.tgt.y + st.r * Math.cos(st.ph), st.tgt.z + st.r * Math.sin(st.ph) * Math.cos(st.th)); cam.lookAt(st.tgt); };
 let drag = null; const cv = renderer.domElement; cv.style.touchAction = 'none';
 cv.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, b: e.button, sh: e.shiftKey}; cv.setPointerCapture(e.pointerId); });
 cv.addEventListener('pointerup', () => drag = null);
 cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (drag.b === 2 || drag.sh) { const f = st.r / 900; const v = new THREE.Vector3(-dx * f, 0, -dy * f).applyAxisAngle(new THREE.Vector3(0, 1, 0), st.th); st.tgt.add(v); st.follow = false; }
  else { st.th -= dx * .005; st.ph = C.clamp(st.ph - dy * .005, .08, 1.5); } });
 cv.addEventListener('contextmenu', e => e.preventDefault());
 cv.addEventListener('wheel', e => { e.preventDefault(); st.r = C.clamp(st.r * (1 + Math.sign(e.deltaY) * .1), 15, 4000); }, {passive: false});
 let raf, alive = true, t0 = performance.now();
 const loop = () => { if (!alive) return; raf = requestAnimationFrame(loop); const t = (performance.now() - t0) / 1000;
  syncCows(); const u = opts.vehicle ? opts.vehicle() : D.drones[0];
  if (u?.pos) { const p = toL(u.pos[0], u.pos[1], (u.alt || 0) + 1); drone.position.lerp(p, .35); drone.rotation.y = -(u.hdg || 0);
   const flying = (u.alt || 0) > .5; drone.userData.rot.forEach((r, k) => r.rotation.y = flying ? t * 40 * (k % 2 ? 1 : -1) : 0);
   drone.userData.ant.rotation.y = t * 3; const b = drone.userData.beam; const h = Math.max(1, (u.alt || 0)) / drone.scale.x; b.scale.set(h * .9, h, h * .9); b.position.y = -h / 2; b.visible = flying;
   if (flying) { if (!trail.length || trail[trail.length - 1].distanceTo(drone.position) > 4) { trail.push(drone.position.clone()); if (trail.length > 600) trail.shift(); trailLine.geometry.setFromPoints(trail); } } }
  const r = D.robots[0]; if (r?.pos) { ugv.position.copy(toL(r.pos[0], r.pos[1], .8)); ugv.rotation.y = -(r.hdg || 0) + Math.PI / 2; }
  const open = dk && C.db.get('docks', dk.id)?.estado === 'Techo abierto'; roofL.position.x += ((open ? -2.2 : -1) - roofL.position.x) * .1; roofR.position.x += ((open ? 2.2 : 1) - roofR.position.x) * .1;
  if (opts.onFrame) opts.onFrame(t); place(); renderer.render(scene, cam); };
 loop();
 const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }); ro.observe(el);
 return {scene, cam, toL, toLL, drone, terrain, st,
  showPath(wps, color = 0xf2b632, clear = true) { if (clear) paths.clear(); if (!wps?.length) return; const pts = wps.map(w => toL(w[0], w[1], (w[2] ?? 40) + 1));
   paths.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({color, dashSize: 8, gapSize: 5})).computeLineDistances());
   pts.forEach((p, i) => { if (i % Math.max(1, (pts.length / 40) | 0)) return; const s = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), new THREE.MeshBasicMaterial({color})); s.position.copy(p); paths.add(s); }); },
  clearTrail() { trail.length = 0; trailLine.geometry.setFromPoints([]); },
  follow(on) { st.follow = on; if (on) st.r = 120; },
  view(name) { if (name === 'top') { st.ph = .09; st.r = 2300; } else if (name === 'base') { st.tgt.set(0, 0, 0); st.r = 320; st.ph = .9; } else { st.tgt.set(0, 0, 0); st.r = 1700; st.ph = .85; } },
  destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); el.innerHTML = ''; }};
};
