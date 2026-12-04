'use strict';
(() => {
 const T = window.THREE, MOD = () => window.CUEVA_G4_MODELS || {};
 const G4 = window.C.G4 = {};
 const cache = {};
 const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
 function datos(id) {
  if (cache[id]) return cache[id];
  const M = MOD()[id]; if (!M) throw new Error('Modelo no encontrado: ' + id);
  const buf = b64(M.bin);
  const mats = M.materiales.map(m => { const mat = new T.MeshStandardMaterial({color: new T.Color(m.c), metalness: Math.min(1, m.met), roughness: Math.max(.08, m.rug), transparent: m.a < 1, opacity: m.a});
   mat.name = m.n; mat.userData.g4 = true;
   if (m.n === 'Turquesa') { mat.emissive = new T.Color(m.c).multiplyScalar(.9); mat.emissiveIntensity = 1; }
   if (m.n === 'Vidrio' || m.n === 'Lente') { mat.roughness = .05; mat.metalness = .2; }
   if (m.n === 'Goma aro') { mat.color = new T.Color(0x3a4044); mat.roughness = .6; }
   if (m.n === 'Cobre') { mat.metalness = .9; mat.roughness = .28; }
   return mat; });
  const geos = M.nodos.map(nd => nd.g.map(g => {
   const q = new Int16Array(buf, g.pos, g.nv * 3), p = new Float32Array(g.nv * 3);
   for (let i = 0; i < g.nv; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = g.bmin[k] + (q[i * 3 + k] + 32768) / 65535 * g.ext[k];
   const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3));
   geo.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, g.nor, g.nv * 3).slice(), 3, true));
   geo.setIndex(new T.BufferAttribute(g.u32 ? new Uint32Array(buf, g.idx, g.nt * 3).slice() : new Uint16Array(buf, g.idx, g.nt * 3).slice(), 1));
   geo.computeBoundingSphere(); return {geo, mat: g.mat};
  }));
  const extremos = {};
  (M.anim || []).forEach(a => a.ch.forEach(c => {
   const e = extremos[c.nodo] = extremos[c.nodo] || {};
   if (c.path === 'translation') { let best = c.v[0], m = 0; c.v.forEach(v => { const d = Math.hypot(v[0] - c.v[0][0], v[1] - c.v[0][1], v[2] - c.v[0][2]); if (d > m) { m = d; best = v; } }); if (!e.t0) { e.t0 = c.v[0]; e.t1 = best; } }
   if (c.path === 'rotation') { let ax = null; c.v.forEach(q => { const s = Math.hypot(q[0], q[1], q[2]); if (s > 1e-3 && !ax) ax = [q[0] / s, q[1] / s, q[2] / s]; }); if (ax && !e.eje) e.eje = ax; }
  }));
  return cache[id] = {M, mats, geos, extremos};
 }
 let EMB = null;
 function emblemaTex() {
  if (EMB) return EMB; const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), k = S / 840, P = ([x, y]) => [S / 2 + (x - 626) * k, S / 2 + (y - 593) * k], w = 8.6 * k;
  const pts = [[[400, 387], [505, 325], [609, 387], [609, 507], [505, 568], [400, 508]], [[696, 320], [861, 320], [861, 611], [696, 611]], [[391, 632], [560, 632], [560, 811], [391, 811]], [[626, 715], [858, 715], [858, 812], [626, 812]],
   [[365, 433], [401, 433], [401, 464], [365, 464]], [[859, 438], [898, 438], [898, 469], [859, 469]], [[355, 702], [393, 702], [393, 734], [355, 734]], [[856, 748], [894, 748], [894, 780], [856, 780]]];
  const inset = (pp, d) => { const n = pp.length, a = pp.reduce((s, p, i) => s + p[0] * pp[(i + 1) % n][1] - pp[(i + 1) % n][0] * p[1], 0), sg = a > 0 ? 1 : -1;
   const L = pp.map((p, i) => { const q = pp[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), nx = -dy / l * sg, ny = dx / l * sg; return [[p[0] + nx * d, p[1] + ny * d], [dx, dy]]; });
   return L.map((l, i) => { const m = L[(i + n - 1) % n], [p1, d1] = m, [p2, d2] = l, den = d1[0] * d2[1] - d1[1] * d2[0], t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den; return [p1[0] + d1[0] * t, p1[1] + d1[1] * t]; }); };
  g.fillStyle = '#152b45';
  g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.arc(S / 2, S / 2, S / 2 - 2 - w, 0, 7, true); g.fill('evenodd');
  pts.forEach(p => { const a = p.map(P), b = inset(a, w); g.beginPath(); a.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); b.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill('evenodd'); });
  EMB = new T.CanvasTexture(cv); EMB.anisotropy = 8; return EMB;
 }
 G4.emblemaTex = emblemaTex;
 C.buildG4 = function (id, o = {}) {
  const {M, mats, geos, extremos} = datos(id), nodos = [], porNombre = {};
  M.nodos.forEach((nd, i) => {
   const n = new T.Group(); n.name = nd.n; const m = new T.Matrix4().fromArray(nd.m); m.decompose(n.position, n.quaternion, n.scale);
   n.userData.base = {p: n.position.clone(), q: n.quaternion.clone(), s: n.scale.clone()};
   let tgt = n;
   if (nd.c) { const gi = new T.Group(); gi.name = 'giro'; gi.position.fromArray(nd.c); n.add(gi); n.userData.giro = gi; tgt = new T.Group(); tgt.position.set(-nd.c[0], -nd.c[1], -nd.c[2]); gi.add(tgt); }
   geos[i].forEach(({geo, mat}) => { const mesh = new T.Mesh(geo, o.material ? o.material(mats[mat]) : mats[mat]); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.mat = mats[mat].name; tgt.add(mesh); });
   if (extremos[i]) n.userData.ext = extremos[i];
   nodos.push(n); porNombre[nd.n] = n;
  });
  M.nodos.forEach((nd, i) => { if (nd.p >= 0) nodos[nd.p].add(nodos[i]); });
  if (M.emblema && o.emblema !== false) { const E = M.emblema, s = E.R * 2.02, m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshStandardMaterial({map: emblemaTex(), alphaTest: .45, roughness: .35, metalness: .25, polygonOffset: true, polygonOffsetFactor: -2}));
   m.rotation.x = -Math.PI / 2; m.position.set(0, E.y + .0006, 0); m.name = 'Emblema CUEVA'; m.receiveShadow = true; nodos[E.nodo].add(m); }
  const root = nodos[0]; const g = new T.Group(); g.name = 'G4 ' + id; g.add(root);
  const tipo = id.startsWith('corzo') ? 'corzo' : 'hexa';
  g.userData.g4 = {id, tipo, nodos, porNombre, nombre: M.nombre, medidas: M.medidas_cad, tri: M.tri, tri_cad: M.tri_cad};
  if (tipo === 'hexa') g.userData.g4.helices = nodos.filter(n => n.name.startsWith('Hélice ')), g.userData.g4.antena = ['Guía de media carrera', 'Carro de carrera completa', 'Antena integral móvil'].map(k => porNombre[k]).filter(Boolean);
  else g.userData.g4.esquinas = ESQ.map(([x, y, k]) => ({x, y, k, n: Object.fromEntries(TIPOS.map(tp => [tp, porNombre[tp + ' ' + k]])), rueda: porNombre['Rueda ' + k]}));
  C.animateG4(g, 0, {});
  return g;
 };
 const ESQ = [[550, 459, 'DI'], [550, -459, 'DD'], [-550, 459, 'TI'], [-550, -459, 'TD']], TIPOS = ['sup', 'inf', 'nivel', 'dir', 'camisa', 'varilla', 'muelle'];
 const K = [480, 706], K2 = [480, 654], D = [Math.hypot(550, 459), 680], A = [337, 746], H = [545, 783], EXT = -8, COMP = 14, R_RUEDA = .2775;
 const rad = Math.PI / 180, rot2 = (t, v) => { const c = Math.cos(t * rad), s = Math.sin(t * rad); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; };
 const estado = G4.estado = t => { const dk = rot2(t, [D[0] - K[0], D[1] - K[1]]), bk = rot2(t, [H[0] - K[0], H[1] - K[1]]); const d = [K[0] + dk[0], K[1] + dk[1]], b = [K[0] + bk[0], K[1] + bk[1]];
  const u = [b[0] - A[0], b[1] - A[1]], l = Math.hypot(u[0], u[1]); return {d, b, u: [u[0] / l, u[1] / l], l}; };
 const L0 = estado(0).l;
 const ejes = (az, t) => { const a = az * rad, b = t * rad, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); return [[ca * cb, -sa, -ca * sb], [sa * cb, ca, -sa * sb], [sb, 0, cb]]; };
 const mv = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
 const xyz2 = v => [v[0], 0, v[1]];
 function marco(x, y, tp, t, yaw) {
  const az = Math.atan2(y, x) / rad, Z = ejes(az, 0), e = estado(t); let o, R, sx = 1;
  if (tp === 'sup' || tp === 'inf') { o = mv(Z, xyz2(tp === 'sup' ? K : K2)); R = ejes(az, t); }
  else if (tp === 'nivel' || tp === 'dir') { o = mv(Z, xyz2(e.d)); R = ejes(tp === 'dir' ? yaw : 0, 0); }
  else { const ra = Math.atan2(e.u[1], e.u[0]) / rad; R = ejes(az, ra); const an = tp === 'camisa' ? A : tp === 'varilla' ? e.b : [A[0] + 32 * e.u[0], A[1] + 32 * e.u[1]]; o = mv(Z, xyz2(an)); if (tp === 'muelle') sx = (e.l - 70) / (L0 - 70); }
  const Rs = R.map(r => [r[0] * sx, r[1], r[2]]), Cm = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
  const CR = Cm.map(r => [0, 1, 2].map(j => r[0] * Rs[0][j] + r[1] * Rs[1][j] + r[2] * Rs[2][j]));
  const R2 = CR.map(r => [0, 1, 2].map(j => r[0] * Cm[j][0] + r[1] * Cm[j][1] + r[2] * Cm[j][2])), tt = mv(Cm, o).map(v => v / 1000);
  return new T.Matrix4().set(R2[0][0], R2[0][1], R2[0][2], tt[0], R2[1][0], R2[1][1], R2[1][2], tt[1], R2[2][0], R2[2][1], R2[2][2], tt[2], 0, 0, 0, 1);
 }
 G4.marco = marco;
 const TAB = []; for (let t = EXT; t <= COMP + 1e-9; t += .25) TAB.push([t, estado(t).d[1] - D[1]]);
 G4.rodillaParaDz = dz => { if (dz <= TAB[0][1]) return EXT; for (let i = 1; i < TAB.length; i++) if (dz <= TAB[i][1]) { const [t0, z0] = TAB[i - 1], [t1, z1] = TAB[i]; return t0 + (t1 - t0) * (dz - z0) / (z1 - z0); } return COMP; };
 G4.recorrido = {ext: EXT, comp: COMP, dzMin: TAB[0][1], dzMax: TAB[TAB.length - 1][1], rueda: R_RUEDA, esquinas: ESQ};
 const EXA = -55, COA = 55, TABA = []; for (let t = EXA; t <= COA + 1e-9; t += .25) TABA.push([t, estado(t).d[1] - D[1]]);
 const inv = (tab, dz) => { if (dz <= tab[0][1]) return tab[0][0]; for (let i = 1; i < tab.length; i++) if (dz <= tab[i][1]) { const [t0, z0] = tab[i - 1], [t1, z1] = tab[i]; return t0 + (t1 - t0) * (dz - z0) / (z1 - z0); } return tab[tab.length - 1][0]; };
 G4.recorridoActivo = {ext: EXA, comp: COA, dzMin: TABA[0][1], dzMax: TABA[TABA.length - 1][1], carreraActuador: estado(EXA).l - estado(COA).l};
 G4.rodillaActivaParaDz = dz => inv(TABA, dz);
 G4.relacion = t => { const e = estado(t), h = rot2(t, [H[0] - K[0], H[1] - K[1]]), dd = rot2(t, [D[0] - K[0], D[1] - K[1]]); return dd[0] / -(e.u[0] * -h[1] + e.u[1] * h[0]); };
 const env = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
 G4.consignas = (vx, vy, w, angulos = [0, 0, 0, 0], limite = 1.5) => {
  const campos = ESQ.map(([x, y]) => [vx - w * y / 1000, vy + w * x / 1000]);
  const esc = Math.min(1, limite / Math.max(1e-10, ...campos.map(c => Math.hypot(c[0], c[1]))));
  return campos.map((c, i) => { const act = (angulos[i] || 0) * rad, mag = Math.hypot(c[0], c[1]) * esc; if (mag < 1e-9) return {ang: angulos[i] || 0, v: 0};
   let d = env(Math.atan2(c[1], c[0]) - act), m = mag; if (Math.abs(d) > Math.PI / 2) { d = env(d + Math.PI); m = -m; } return {ang: (act + d) / rad, v: m}; });
 };
 const _q = new T.Quaternion(), _v = new T.Vector3(), _m = new T.Matrix4();
 C.animateG4 = function (g, t, s = {}) {
  const u = g && g.userData.g4; if (!u) return;
  if (u.tipo === 'hexa') {
   const rpm = s.rpm ?? 0; u.helices.forEach((h, i) => { if (h.userData.giro) h.userData.giro.rotation.y = (i % 2 ? -1 : 1) * rpm / 60 * 2 * Math.PI * t; });
   const k = Math.max(0, Math.min(1, s.antena ?? 0));
   u.antena.forEach(n => { const e = n.userData.ext, b = n.userData.base; if (!e || !e.t1) return; n.position.set(b.p.x + (e.t1[0] - e.t0[0]) * k, b.p.y + (e.t1[1] - e.t0[1]) * k, b.p.z + (e.t1[2] - e.t0[2]) * k);
    if (e.eje) n.quaternion.copy(b.q).multiply(_q.setFromAxisAngle(_v.fromArray(e.eje), (s.azimut || 0) * rad)); });
   return;
  }
  const rod = s.rodillas || [0, 0, 0, 0], dir = s.dir || [0, 0, 0, 0], lo = s.activa ? EXA : EXT, hi = s.activa ? COA : COMP;
  u.esquinas.forEach((E, i) => { const tk = Math.max(lo, Math.min(hi, rod[i] || 0));
   TIPOS.forEach(tp => { const n = E.n[tp]; if (!n) return; marco(E.x, E.y, tp, tk, dir[i] || 0).decompose(n.position, n.quaternion, n.scale); });
   if (E.rueda && E.rueda.userData.giro) E.rueda.userData.giro.rotation.z = -(s.giroRueda ? s.giroRueda[i] : (s.v || 0) * t / R_RUEDA); });
  const P = u.porNombre, tp = s.tapa || {};
  if (P['Elevación de la antena']) { const e = P['Elevación de la antena'].userData.ext, b = P['Elevación de la antena'].userData.base, k = Math.max(0, Math.min(1, tp.alza || 0));
   if (e && e.t1) P['Elevación de la antena'].position.set(b.p.x + (e.t1[0] - e.t0[0]) * k, b.p.y + (e.t1[1] - e.t0[1]) * k, b.p.z + (e.t1[2] - e.t0[2]) * k); }
  const giro = (nm, ang) => { const n = P[nm]; if (!n) return; const e = n.userData.ext, ax = e && e.eje ? e.eje : [0, 1, 0]; n.quaternion.copy(n.userData.base.q).multiply(_q.setFromAxisAngle(_v.fromArray(ax), ang * rad)); };
  giro('Azimut', tp.azimut || 0); giro('Inclinación', tp.inclina || 0);
 };
 G4.poseCorzo = (hAt, x, z, rumbo, opt = {}) => {
  const c = Math.cos(rumbo), sn = Math.sin(rumbo), pts = ESQ.map(([ex, ey]) => { const lx = ex / 1000, lz = -ey / 1000; const wx = x + lx * c + lz * sn, wz = z - lx * sn + lz * c; return {lx, lz, h: hAt(wx, wz)}; });
  const n = 4, mh = pts.reduce((s, p) => s + p.h, 0) / n, Sxx = pts.reduce((s, p) => s + p.lx * p.lx, 0), Szz = pts.reduce((s, p) => s + p.lz * p.lz, 0);
  const b = pts.reduce((s, p) => s + p.lx * (p.h - mh), 0) / Math.max(1e-9, Sxx), cc = pts.reduce((s, p) => s + p.lz * (p.h - mh), 0) / Math.max(1e-9, Szz);
  if (opt.nivelar) {
   const R = G4.recorridoActivo, dmid = (R.dzMin + R.dzMax) / 2000, span = (R.dzMax - R.dzMin) / 1000 - .004, rr = R_RUEDA;
   let rod = [0, 0, 0, 0], res = null;
   for (let it = 0; it < 3; it++) {
    const P2 = ESQ.map(([ex, ey], i) => { const e = estado(rod[i]), dr = (e.d[0] - D[0]) / 1000, rad = Math.hypot(ex, ey) / 1000, k = (rad + dr) / rad;
     const lx = ex / 1000 * k, lz = -ey / 1000 * k, wx = x + lx * c + lz * sn, wz = z - lx * sn + lz * c, e2 = .25;
     const gx = (hAt(wx + e2, wz) - hAt(wx - e2, wz)) / (2 * e2), gz = (hAt(wx, wz + e2) - hAt(wx, wz - e2)) / (2 * e2), cosT = 1 / Math.sqrt(1 + gx * gx + gz * gz);
     return {lx: ex / 1000, lz: -ey / 1000, h: hAt(wx, wz) + rr * (1 / cosT - 1)}; });
    const prueba = al => { const q = P2.map(p => p.h - al * (b * p.lx + cc * p.lz) - .0075), mx = Math.max(...q), mn = Math.min(...q); return {ok: mx - mn <= span, Y: (mx + mn) / 2 - dmid, q}; };
    let lo = 0, hi = 1, best = prueba(0);
    if (!best.ok) { for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2, r = prueba(m); if (r.ok) { hi = m; best = r; } else lo = m; } best = prueba(hi); }
    const al = best.ok && lo === 0 && hi === 1 ? 0 : hi; rod = best.q.map(qv => inv(TABA, (qv - best.Y) * 1000)); res = {best, al};
   }
   const {best, al} = res;
   return {y: best.Y, pitch: Math.atan(al * b), roll: Math.atan(al * cc), rodillas: rod, saturada: al > 0, nivelado: al === 0, fraccion: al, activa: true};
  }
  let sat = false; const rod = pts.map(p => { const res = (p.h - (mh + b * p.lx + cc * p.lz)) * 1000, t = G4.rodillaParaDz(res); if (t <= EXT + .01 || t >= COMP - .01) sat = true; return t; });
  return {y: mh - .0075, pitch: Math.atan(b), roll: Math.atan(cc), rodillas: rod, saturada: sat, nivelado: false};
 };
})();
