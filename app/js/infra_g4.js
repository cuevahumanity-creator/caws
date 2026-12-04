'use strict';
(() => {
 const W = window, C = W.C || (W.C = {});
 const PI = Math.PI, TAU = 2 * PI, rad = PI / 180;
 const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
 const suave = k => (k = clamp(k), k * k * (3 - 2 * k)), tramo = (u, a, b) => clamp((u - a) / (b - a));
 let T = null;
 function rng(seed) { let s = seed | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
 function h3(x, y, z, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
 function vruido(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), c = (a, b, d) => h3(xi + a, yi + b, zi + d, s);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
 }
 function fbm(x, y, z, s, o = 4) { let a = .5, f = 1, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * vruido(x * f, y * f, z * f, s + i * 17); n += a; a *= .5; f *= 2.03; } return t / n * 2 - 1; }
 const TX = {};
 const FUENTE = 'system-ui, "Segoe UI", Roboto, Arial, sans-serif';
 function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
 function texDe(c, rep) { const t = new T.CanvasTexture(c); t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
 function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
 function texFibra() {
  if (TX.fibra) return TX.fibra; const [c, g] = lienzo(256, 256), r = rng(7); g.fillStyle = '#e6e8e9'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { const x = r() * 256, y = r() * 256, a = r() * PI, l = 3 + r() * 10; g.strokeStyle = r() < .5 ? `rgba(255,255,255,${.2 + r() * .35})` : `rgba(70,78,82,${.1 + r() * .2})`; g.lineWidth = .6 + r() * .9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return TX.fibra = texDe(c, [3, 3]);
 }
 function texHormigon() {
  if (TX.horm) return TX.horm; const [c, g] = lienzo(256, 256), r = rng(11); g.fillStyle = '#d9d8d2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { const v = 150 + r() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v - 6},${.25 + r() * .4})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
  return TX.horm = texDe(c, [2, 2]);
 }
 function texMadera() {
  if (TX.mad) return TX.mad; const [c, g] = lienzo(128, 512), r = rng(5); g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, 128, 512);
  for (let x = 0; x < 128; x += 2) { const v = r(); g.strokeStyle = `rgba(${v < .5 ? '60,42,26' : '170,140,105'},${.15 + r() * .3})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * .02 + x) * 2, y); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(55,38,22,.35)'; g.beginPath(); g.ellipse(r() * 128, r() * 512, 3 + r() * 4, 7 + r() * 8, 0, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(150,150,140,.18)'; g.fillRect(0, 0, 128, 512);
  return TX.mad = texDe(c, [1, 1]);
 }
 function texRejilla() {
  if (TX.rej) return TX.rej; const [c, g] = lienzo(64, 64); g.fillStyle = '#3a3f42'; g.fillRect(0, 0, 64, 64);
  [[16, 16], [48, 48], [48, 16], [16, 48]].forEach(([x, y], i) => { g.save(); g.translate(x, y); g.rotate(i < 2 ? PI / 4 : -PI / 4); g.fillStyle = '#555c60'; g.fillRect(-9, -3, 18, 6); g.fillStyle = '#6a7276'; g.fillRect(-9, -3, 18, 2); g.restore(); });
  return TX.rej = texDe(c, [1, 1]);
 }
 function texSolar(nx, ny) {
  const k = 'sol' + nx + 'x' + ny; if (TX[k]) return TX[k]; const S = 40, pad = 3, [c, g] = lienzo(nx * S + 2 * pad, ny * S + 2 * pad);
  g.fillStyle = '#c4cbd0'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
   const x = pad + i * S + 1, y = pad + j * S + 1, s = S - 2, q = 6, gr = g.createLinearGradient(x, y, x + s, y + s);
   gr.addColorStop(0, '#203a5e'); gr.addColorStop(.55, '#132640'); gr.addColorStop(1, '#0d1b30'); g.fillStyle = gr;
   g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + s - q, y); g.lineTo(x + s, y + q); g.lineTo(x + s, y + s - q); g.lineTo(x + s - q, y + s); g.lineTo(x + q, y + s); g.lineTo(x, y + s - q); g.lineTo(x, y + q); g.closePath(); g.fill();
   g.strokeStyle = 'rgba(120,140,165,.22)'; g.lineWidth = .5; for (let f = 3; f < s; f += 3) { g.beginPath(); g.moveTo(x, y + f); g.lineTo(x + s, y + f); g.stroke(); }
   g.strokeStyle = 'rgba(205,212,220,.8)'; g.lineWidth = 1.1; [.25, .5, .75].forEach(b => { g.beginPath(); g.moveTo(x + s * b, y); g.lineTo(x + s * b, y + s); g.stroke(); });
  }
  return TX[k] = texDe(c);
 }
 function texLamina() {
  if (TX.lam) return TX.lam; const [c, g] = lienzo(256, 256); const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#20262f'); gr.addColorStop(1, '#151a21'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(130,150,170,.28)'; g.lineWidth = 1; for (let x = 4; x < 256; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  return TX.lam = texDe(c, [2, 2]);
 }
 function texManga() {
  if (TX.manga) return TX.manga; const [c, g] = lienzo(64, 256); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#f4f2ee' : '#ee6f24'; g.fillRect(0, i * 256 / 5, 64, 256 / 5 + 1); }
  return TX.manga = texDe(c);
 }
 function dibujaFiducial(g, x, y, s, seed) {
  const k = s / 10, r = rng(seed * 7919 + 13); g.fillStyle = '#0b0d0e'; g.fillRect(x, y, s, s); g.fillStyle = '#f4f5f2';
  for (let i = 1; i <= 8; i++) for (let j = 1; j <= 8; j++) { let b = r() < .5; if (i === 1 && j === 1) b = true; if (i === 8 && j === 8) b = false; if (i === 1 && j === 8) b = true; if (i === 8 && j === 1) b = false; if (b) g.fillRect(x + i * k, y + j * k, k + .6, k + .6); }
 }
 function texFiducial(seed) {
  const key = 'fid' + seed; if (TX[key]) return TX[key]; const [c, g] = lienzo(384, 384); g.fillStyle = '#f4f5f2'; g.fillRect(0, 0, 384, 384); dibujaFiducial(g, 32, 32, 320, seed);
  const t = texDe(c); t.magFilter = T.NearestFilter; return TX[key] = t;
 }
 function texEtiqueta(lineas, o = {}) {
  const w = o.w || 512, h = o.h || 128, [c, g] = lienzo(w, h); if (o.fondo !== null) { g.fillStyle = o.fondo || '#152b45'; rr(g, 2, 2, w - 4, h - 4, o.radio ?? 14); g.fill(); }
  if (o.borde) { g.strokeStyle = o.borde; g.lineWidth = 3; rr(g, 4, 4, w - 8, h - 8, 12); g.stroke(); }
  let y = o.y0 || 0; const x = o.align === 'center' ? w / 2 : (o.x0 || 24); g.textAlign = o.align || 'left'; g.textBaseline = 'top';
  lineas.forEach(([txt, sz, col, peso]) => { y += sz * .2; g.font = `${peso || 600} ${sz}px ${FUENTE}`; g.fillStyle = col || '#fff'; g.fillText(txt, x, y); y += sz * 1.12; });
  if (o.acento) { g.fillStyle = o.acento; g.fillRect(o.align === 'center' ? w / 2 - 40 : x, h - 14, 80, 5); }
  return texDe(c);
 }
 function texEmblema() {
  if (C.G4 && C.G4.emblemaTex) { try { return C.G4.emblemaTex(); } catch (e) {  } }
  if (TX.emb) return TX.emb; const S = 512, [c, g] = lienzo(S, S); g.strokeStyle = '#152b45'; g.lineWidth = 9;
  g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 8, 0, TAU); g.stroke();
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = PI / 6 + i * PI / 3, px = 170 + 62 * Math.cos(a), py = 190 + 62 * Math.sin(a); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.stroke();
  [[290, 130, 100, 150], [130, 290, 100, 100], [260, 330, 140, 60]].forEach(([x, y, w, h]) => g.strokeRect(x, y, w, h));
  return TX.emb = texDe(c);
 }
 function texPad() {
  if (TX.pad) return TX.pad; const S = 1024, k = S / 2.9, [c, g] = lienzo(S, S), m = v => S / 2 + v * k;
  g.fillStyle = '#2a2f32'; g.fillRect(0, 0, S, S);
  const r = rng(3); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,255,255,${r() * .05})`; g.fillRect(r() * S, r() * S, 2, 2); }
  g.strokeStyle = 'rgba(238,240,239,.55)'; g.lineWidth = 3; g.strokeRect(m(-1.4), m(-1.4), 2.8 * k, 2.8 * k);
  g.setLineDash([22, 16]); g.strokeStyle = '#2dd4bf'; g.lineWidth = 5; g.beginPath(); g.arc(S / 2, S / 2, 1.30 * k, 0, TAU); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#152b45'; g.beginPath(); g.arc(S / 2, S / 2, .98 * k, 0, TAU); g.arc(S / 2, S / 2, .74 * k, 0, TAU, true); g.fill('evenodd');
  g.strokeStyle = '#eef0ef'; g.lineWidth = 3; [.98, .74].forEach(rr_ => { g.beginPath(); g.arc(S / 2, S / 2, rr_ * k, 0, TAU); g.stroke(); });
  g.fillStyle = '#f4f5f2'; g.fillRect(m(-.36), m(-.36), .72 * k, .72 * k); dibujaFiducial(g, m(-.30), m(-.30), .60 * k, 101);
  [[.86, 0], [-.86, 0], [0, .86], [0, -.86]].forEach(([x, y], i) => { g.fillStyle = '#f4f5f2'; g.fillRect(m(x - .1), m(y - .1), .2 * k, .2 * k); dibujaFiducial(g, m(x - .085), m(y - .085), .17 * k, 102 + i); });
  g.fillStyle = '#2dd4bf'; g.beginPath(); g.moveTo(m(1.36), m(0)); g.lineTo(m(1.18), m(-.09)); g.lineTo(m(1.18), m(.09)); g.closePath(); g.fill();
  g.font = `700 26px ${FUENTE}`; g.fillStyle = 'rgba(238,240,239,.8)'; g.textAlign = 'center'; g.fillText('CUEVA · BOX H-01', S / 2, m(1.25));
  return TX.pad = texDe(c);
 }
 const MD = {
  blanco: ['#eef0ef', .1, .28], blancoMate: ['#e1e5e4', .04, .5], grafito: ['#2f3336', .3, .3], rgfrp: ['#41474a', .14, .56, texFibra],
  rgfrpClaro: ['#6a7175', .1, .6, texFibra], marino: ['#152b45', .38, .29], metal: ['#a4abaf', .75, .26], inox: ['#cfd4d6', .9, .22],
  caucho: ['#222526', .01, .86], cobre: ['#c27a48', .9, .26], radomo: ['#f4f4ef', 0, .64], lente: ['#0e1a22', .6, .08],
  vidrio: ['#2a5566', .4, .06, null, .45], bateria: ['#454e50', .1, .6], hormigon: ['#9e9d96', 0, .93, texHormigon],
  madera: ['#ffffff', 0, .82, texMadera], agua: ['#2f6577', .2, .04, null, .72], naranja: ['#ee7b30', 0, .62], rojo: ['#c8332e', .1, .45],
  marcoSolar: ['#b9c0c4', .8, .3], negro: ['#121416', .2, .55], antideslizante: ['#ffffff', .05, .9, texRejilla], lamina: ['#ffffff', .3, .35, texLamina],
  manga: ['#ffffff', 0, .8, texManga], amarillo: ['#e9c23a', .1, .5]
 };
 const MATS = {};
 function mat(n) {
  if (typeof n !== 'string') return n; if (MATS[n]) return MATS[n]; const d = MD[n] || MD.blanco;
  const m = new T.MeshStandardMaterial({color: new T.Color(d[0]), metalness: d[1], roughness: d[2]}); if (d[3]) m.map = d[3]();
  if (d[4] != null) { m.transparent = true; m.opacity = d[4]; m.depthWrite = false; } if (n === 'manga') m.side = T.DoubleSide; m.name = n; return MATS[n] = m;
 }
 function matSolar(nx, ny) { const k = 'solar' + nx + 'x' + ny; return MATS[k] || (MATS[k] = new T.MeshStandardMaterial({map: texSolar(nx, ny), metalness: .45, roughness: .22, color: 0xffffff, side: T.DoubleSide, name: k})); }
 const COL = {ok: '#2dd4bf', carga: '#f5b83d', alerta: '#ff5d5d', lectura: '#d9fff8', ambar: '#f5b83d', blanco: '#fff3df', apagado: '#1a2224'};
 function matLed(col = COL.ok, i = 1.3) { const m = new T.MeshStandardMaterial({color: new T.Color(col).multiplyScalar(.35), emissive: new T.Color(col), emissiveIntensity: i, roughness: .35, metalness: 0}); m.userData.led = col; return m; }
 function aplicaLed(m, est, t, pulso = 0, k = 1) {
  if (!m) return; if (est === 'apagado') { m.emissiveIntensity = 0; m.color.set(COL.apagado); return; }
  const col = est === 'alerta' ? COL.alerta : est === 'carga' ? COL.carga : COL.ok; let i;
  if (est === 'alerta') i = Math.sin(t * TAU * 2) > 0 ? 2.2 : .12; else if (est === 'carga') i = .7 + .6 * (.5 + .5 * Math.sin(t * TAU * .5)); else i = 1.0 + .3 * Math.sin(t * 1.4);
  m.emissive.set(col); if (pulso > 0) m.emissive.lerp(new T.Color(COL.lectura), clamp(pulso)); m.color.copy(m.emissive).multiplyScalar(.3); m.emissiveIntensity = (i + 2.2 * clamp(pulso)) * k;
 }
 function suavizar(geo, deg = 40) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); const p = g.attributes.position.array, n = g.attributes.normal.array, cnt = p.length / 3, cs = Math.cos(deg * rad), mapa = new Map();
  for (let i = 0; i < cnt; i++) { const k = Math.round(p[i * 3] * 1e4) + ',' + Math.round(p[i * 3 + 1] * 1e4) + ',' + Math.round(p[i * 3 + 2] * 1e4); let l = mapa.get(k); if (!l) mapa.set(k, l = []); l.push(i); }
  const o = new Float32Array(n.length);
  mapa.forEach(l => l.forEach(i => { let x = 0, y = 0, z = 0; l.forEach(j => { const d = n[i * 3] * n[j * 3] + n[i * 3 + 1] * n[j * 3 + 1] + n[i * 3 + 2] * n[j * 3 + 2]; if (d >= cs) { x += n[j * 3]; y += n[j * 3 + 1]; z += n[j * 3 + 2]; } }); const L = Math.hypot(x, y, z) || 1; o[i * 3] = x / L; o[i * 3 + 1] = y / L; o[i * 3 + 2] = z / L; }));
  g.setAttribute('normal', new T.BufferAttribute(o, 3)); return g;
 }
 function sh(pts, r = 0) {
  const s = new T.Shape(), n = pts.length;
  if (!r) { pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; }
  for (let i = 0; i < n; i++) {
   const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], ri = Array.isArray(r) ? r[i] : r;
   const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(ri, la / 2.01, lb / 2.01);
   const p1 = [p[0] + (a[0] - p[0]) / la * q, p[1] + (a[1] - p[1]) / la * q], p2 = [p[0] + (b[0] - p[0]) / lb * q, p[1] + (b[1] - p[1]) / lb * q];
   i ? s.lineTo(p1[0], p1[1]) : s.moveTo(p1[0], p1[1]); if (q > 1e-5) s.quadraticCurveTo(p[0], p[1], p2[0], p2[1]);
  }
  s.closePath(); return s;
 }
 function rrectS(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  if (r <= 1e-4) { s.moveTo(x, y); s.lineTo(x + w, y); s.lineTo(x + w, y + h); s.lineTo(x, y + h); s.closePath(); return s; }
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, 1.5 * PI); return s;
 }
 function extr(s, d, b = 0, bs = 2, cs = 6, deg = 40) {
  const dd = Math.max(1e-4, d - 2 * b), g = new T.ExtrudeGeometry(s, {depth: dd, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: bs, curveSegments: cs, steps: 1});
  g.translate(0, 0, -dd / 2); return suavizar(g, deg);
 }
 function rbox(w, h, d, b = .006, r = 0) { b = Math.min(b, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4); const big = Math.max(w, h, d) > .45; return extr(rrectS(w, h, Math.max(r, b)), d, b, big ? 2 : 1, big ? 4 : 2); }
 function panelX(d, h, w, b = .004, r = 0) { const g = rbox(w, h, d, b, r); g.rotateY(PI / 2); return g; }
 function prisma(s, y0, y1, kx = 1, kz = 1, b = .006, cs = 4) {
  const g = extr(s, y1 - y0, b, 2, cs); g.rotateX(-PI / 2); g.translate(0, (y0 + y1) / 2, 0);
  if (kx !== 1 || kz !== 1) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) - y0) / (y1 - y0); p.setX(i, p.getX(i) * lerp(1, kx, k)); p.setZ(i, p.getZ(i) * lerp(1, kz, k)); } p.needsUpdate = true; }
  return g;
 }
 function anillo(wo, do_, ro, wi, di, ri) { const s = rrectS(wo, do_, ro); s.holes.push(rrectS(wi, di, ri)); return s; }
 const lathe = (pts, seg = 48) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg);
 const cyl = (rt, rb, h, seg = 24) => new T.CylinderGeometry(rt, rb, h, seg);
 const V3 = (x, y, z) => new T.Vector3(x, y, z);
 function en(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { return geo.clone().applyMatrix4(new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V3(sx, sy, sz))); }
 function barra(p, q, r, seg = 8) { const d = V3().subVectors(q, p), L = d.length(); return cyl(r, r, L, seg).applyMatrix4(new T.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1))); }
 function cajon(p, q, a, b) { const d = V3().subVectors(q, p), L = d.length(); return new T.BoxGeometry(a, L, b).applyMatrix4(new T.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1))); }
 function fusion(list) {
  const arr = list.filter(Boolean).map(g => g.index ? g.toNonIndexed() : g); let n = 0; arr.forEach(g => { if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; });
  const conCol = arr.length && arr.every(g => g.attributes.color), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), K = conCol ? new Float32Array(n * 3) : null; let o = 0;
  arr.forEach(g => { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); if (K) K.set(g.attributes.color.array, o * 3); o += c; });
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3)); r.setAttribute('uv', new T.BufferAttribute(U, 2)); if (K) r.setAttribute('color', new T.BufferAttribute(K, 3));
  r.computeBoundingSphere(); return r;
 }
 function cercha(a, b, h0, h1, n, r, u = V3(0, 1, 0)) {
  const A2 = a.clone().addScaledVector(u, -h0), B2 = b.clone().addScaledVector(u, -h1), L = [barra(a, b, r * 1.3), barra(A2, B2, r * 1.3), barra(a, A2, r), barra(b, B2, r)];
  for (let i = 0; i < n; i++) { const t0 = a.clone().lerp(b, i / n), t1 = a.clone().lerp(b, (i + 1) / n), m = A2.clone().lerp(B2, (i + .5) / n); L.push(barra(t0, m, r), barra(m, t1, r)); }
  return fusion(L);
 }
 function mk(par, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, nombre) {
  const o = new T.Mesh(geo, mat(m)); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); const led = o.material.userData && o.material.userData.led;
  o.castShadow = !led && !(o.material.transparent); o.receiveShadow = true; if (nombre) o.name = nombre; par.add(o); return o;
 }
 function grupo(par, x = 0, y = 0, z = 0, nombre) { const g = new T.Group(); g.position.set(x, y, z); if (nombre) g.name = nombre; if (par) par.add(g); return g; }
 function plano(par, w, h, material, x, y, z, rx = 0, ry = 0, rz = 0) { const m = mk(par, new T.PlaneGeometry(w, h), material, x, y, z, rx, ry, rz); m.castShadow = false; return m; }
 function calco(tex, extra = {}) { return new T.MeshStandardMaterial(Object.assign({map: tex, roughness: .5, metalness: .05, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}, extra)); }
 function fiducial(par, s, seed, x, y, z, rx = 0, ry = 0, marco = true) {
  const g = grupo(par, x, y, z); g.rotation.set(rx, ry, 0);
  if (marco) mk(g, rbox(s + .03, s + .03, .006, .002, .01), 'marino', 0, 0, -.002);
  plano(g, s, s, new T.MeshStandardMaterial({map: texFiducial(seed), roughness: .78, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2}), 0, 0, .0025); return g;
 }
 function emblema(par, s, x, y, z, rx = 0, ry = 0) { return plano(par, s, s, calco(texEmblema(), {alphaTest: .4, transparent: false, roughness: .35, metalness: .25}), x, y, z, rx, ry); }
 function rotulo(par, lineas, w, h, x, y, z, ry = 0, o = {}) { const px = Math.round(512 * Math.min(2, Math.max(.5, w / h / 4))); return plano(par, w, h, calco(texEtiqueta(lineas, Object.assign({w: px, h: Math.round(px * h / w)}, o))), x, y, z, 0, ry); }
 function tornillos(par, lista, r = .006, eje = 'y', m = 'inox') {
  const cab = fusion([cyl(r, r, r * .9, 6).translate(0, r * .55, 0), cyl(r * 1.45, r * 1.45, r * .25, 8).translate(0, r * .12, 0)]);
  const rot = eje === 'x' ? [0, 0, -PI / 2] : eje === '-x' ? [0, 0, PI / 2] : eje === 'z' ? [PI / 2, 0, 0] : eje === '-z' ? [-PI / 2, 0, 0] : eje === '-y' ? [PI, 0, 0] : [0, 0, 0];
  const o = mk(par, fusion(lista.map(p => en(cab, p[0], p[1], p[2], rot[0], rot[1], rot[2]))), m); o.castShadow = false; return o;
 }
 function prensa(par, x, y, z, rx = 0, ry = 0, rz = 0, r = .012, cable = .25) {
  const g = grupo(par, x, y, z); g.rotation.set(rx, ry, rz);
  mk(g, fusion([cyl(r * 1.25, r * 1.25, r * .7, 6).translate(0, r * .35, 0), lathe([[0, r * 1.9], [r * .55, r * 1.85], [r * .9, r * 1.5], [r, r * .7], [0, r * .7]], 16)]), 'grafito');
  if (cable) mk(g, new T.TubeGeometry(new T.CatmullRomCurve3([V3(0, r * 1.8, 0), V3(0, r * 1.8 + cable * .35, 0), V3(cable * .15, r * 1.8 + cable * .7, 0), V3(cable * .2, r * 1.8 + cable, 0)]), 12, r * .45, 8), 'caucho');
  return g;
 }
 function rejilla(par, w, h, n, x, y, z, ry = 0) {
  const g = grupo(par, x, y, z); g.rotation.y = ry; mk(g, panelX(.012, h, w, .003, .01), 'grafito');
  const L = []; for (let i = 0; i < n; i++) L.push(en(new T.BoxGeometry(.004, (h - .02) / n * .9, w - .03), .009, -h / 2 + .01 + (i + .5) * (h - .02) / n, 0, 0, 0, -.5));
  mk(g, fusion(L), 'negro'); return g;
 }
 function tubo(par, pts, r, m = 'caucho', seg = 24, rs = 8) { return mk(par, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2]))), seg, r, rs), m); }
 function solarPanel(par, w, d, nx, ny, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = grupo(par, x, y, z); g.rotation.set(rx, ry, rz); mk(g, rbox(w, .03, d, .004, .006), 'marcoSolar');
  plano(g, w - .03, d - .03, matSolar(nx, ny), 0, .0152, 0, -PI / 2); return g;
 }
 function triangulos(o) { let n = 0; o.traverse(m => { if (m.isMesh && m.geometry && m.visible !== false) { const g = m.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return Math.round(n); }
 function vehiculo(id) { try { if (C.buildG4 && W.CUEVA_G4_MODELS && W.CUEVA_G4_MODELS[id]) return C.buildG4(id); } catch (e) { console.warn('infra_g4: no se pudo montar ' + id, e); } return null; }
 function balance(cargas, panelWp, bateriaWh, o = {}) {
  const psh = o.psh ?? 1.5, pr = o.pr ?? .75, dod = o.dod ?? .8, pshV = o.pshVerano ?? 4.8;
  const W_medio = cargas.reduce((s, c) => s + c[1] * c[2], 0), Wh_dia = W_medio * 24, prod = panelWp * psh * pr;
  return {cargas: cargas.map(c => ({nombre: c[0], W: c[1], ciclo: c[2], Wh_dia: c[1] * c[2] * 24})), W_medio, Wh_dia, panel_Wp: panelWp, psh_dic: psh, psh_jun: pshV, rendimiento: pr,
   produccion_dic_Wh: prod, produccion_jun_Wh: panelWp * pshV * pr, margen_dic: prod / Wh_dia, bateria_Wh: bateriaWh, dod, autonomia_dias: bateriaWh * dod / Wh_dia};
 }
 const G4 = () => (W.CUEVA_G4 && W.CUEVA_G4.hexa_agricola) || {};
 const BOX = {E: 3.40, zocalo: .16, Yp: .56, Yh: 1.02, Zp: 1.72, Ao: 1.72, Bo: .42, Ai: 1.60, Bi: .36, L: 3.36, alfaMax: 155, paredInt: 1.60,
  R_dron: 1.281, H_dron: .469, deriva: .30, mastil: [-2.02, -1.95], labio: {s0: 1.72, s1: 1.755, y0: .305, y1: .355}};
 function puntosHoja(paso = .04) {
  const B = BOX, out = [], nx = Math.ceil(B.L / paso);
  for (let j = 0; j <= 60; j++) { const f = j / 60 * PI / 2, s = B.Ao - B.Ai * Math.cos(f), y = B.Bi * Math.sin(f); for (let i = 0; i <= nx; i++) out.push([-B.L / 2 + .03 + i * (B.L - .06) / nx, y, s]); }
  for (let i = 0; i <= nx; i++) { const x = -B.L / 2 + .05 + i * (B.L - .1) / nx; [[B.labio.s0, B.labio.y0], [B.labio.s1, B.labio.y0], [B.labio.s1, B.labio.y1]].forEach(([s, y]) => out.push([x, y, s])); }
  for (let s = 0; s <= B.Ao; s += paso) for (let y = 0; y <= B.Bo; y += paso) { const yo = B.Bo * Math.sqrt(Math.max(0, 1 - ((B.Ao - s) / B.Ao) ** 2)); if (y <= yo) [-1, 1].forEach(k => out.push([k * (B.L / 2 - .03), y, s])); }
  return out;
 }
 function ptoHoja(q, a, sg) { const B = BOX, x = q[0], y = q[1], zl = -sg * q[2], ang = sg * a, c2 = Math.cos(ang), s2 = Math.sin(ang); return [x, B.Yh + y * c2 - zl * s2, sg * B.Zp + y * s2 + zl * c2]; }
 function distCil(p, R, y0, y1) { const rho = Math.hypot(p[0], p[2]), dr = rho - R, dy = Math.max(y0 - p[1], p[1] - y1, 0); if (dr <= 0 && dy <= 0) return -Math.min(-dr, p[1] - y0, y1 - p[1]); return Math.hypot(Math.max(dr, 0), dy); }
 let HOLG = null;
 function holguraBox() {
  if (HOLG) return HOLG; const B = BOX, g = G4(), R = (g.envolvente_mm ? g.envolvente_mm[0] / 2000 : B.R_dron), H = B.H_dron, pts = puntosHoja();
  let min = 1e9, aMin = 0, pMin = null, cierre = 1e9; const curva = [];
  for (let d = 0; d <= B.alfaMax; d += 1) { const a = d * rad; let m = 1e9, pm = null; [1, -1].forEach(sg => pts.forEach(q => { const w = ptoHoja(q, a, sg), dd = distCil(w, R, B.Yp, B.Yp + H); if (dd < m) { m = dd; pm = w; } }));
   curva.push([d, m]); if (d === 0) cierre = m; if (m < min) { min = m; aMin = d; pMin = pm; } }
  const aM = B.alfaMax * rad; let col = 1e9; [1, -1].forEach(sg => pts.forEach(q => { const w = ptoHoja(q, aM, sg); if (w[1] >= B.Yp) col = Math.min(col, Math.hypot(w[0], w[2]) - R); }));
  HOLG = {envolvente: {R, H, nota: 'envolvente del dron'},
   min_m: min, alfa_min_deg: aMin, punto_min: pMin, cerrada_m: cierre, curva, paredes_m: B.paredInt - R, columna_abierta_m: col, deriva_admisible_m: B.paredInt - R,
   mastil_m: Math.hypot(B.mastil[0], B.mastil[1]) - R, monotona: curva.every((c, i) => i === 0 || c[1] >= curva[i - 1][1] - 1e-9)};
  return HOLG;
 }
 function secuenciaBox(u) {
  const ab = suave(tramo(u, 0, .16)) * (1 - suave(tramo(u, .62, .80))), baja = suave(tramo(u, .16, .42)), cen = suave(tramo(u, .46, .56));
  return {apertura: ab, centrado: cen, carga: .18 + .74 * tramo(u, .80, 1), led: u > .80 ? 'carga' : 'ok', dron: {alt: 3.2 * (1 - baja), rpm: u < .44 ? 2270 : 0, antena: 0}, viento: 5, vientoDir: 30};
 }
 const GAR = {L: 2.90, A: 2.90, hIzq: 2.45, hDer: 1.94, e: .08, puertaH: 1.62, bahiaZ: .40, robotX: -.18, rack: {x: [-.70, -.08], y: [.42, .92], z: -1.12}, rielZ: -.48,
  pack: {kWh: 1.4, kg: 9.5, dims: [.46, .16, .32]}, corzo: [1.671, 1.106, .833]};
 const secc = (hx, hz, c) => [[hx, -hz + c], [hx, hz - c], [hx - c, hz], [-hx + c, hz], [-hx, hz - c], [-hx, -hz + c], [-hx + c, -hz], [hx - c, -hz]];
 function lamaPoste(P, o) {
  const g = new T.Group(), y0 = .05, y1 = o.y1, hx0 = o.hx || .20, hz0 = o.hz || .11, kx = o.kx || .85, kz = o.kz || .92, c = .045, semilla = o.semilla || 7;
  const k = y => (y - y0) / (y1 - y0), hxA = y => hx0 * lerp(1, kx, k(y)), hzA = y => hz0 * lerp(1, kz, k(y));
  mk(g, rbox(.80, .05, .54, .012, .1), 'hormigon', 0, .02, 0, 0, 0, 0, 'Dado de cimentación');
  mk(g, prisma(sh(secc(hx0, hz0, c), .014), y0, y1, kx, kz, .008), 'blanco', 0, 0, 0, 0, 0, 0, 'Fuste');
  const ys = .90; mk(g, prisma(sh(secc(hx0 + .03, hz0 + .03, c + .012), .02), y0, ys, .975, .97, .016), 'rgfrp', 0, 0, 0, 0, 0, 0, 'Faldón antirroce');
  [.32, .64].forEach(y => { const f = 1 - .025 * (y - y0) / (ys - y0), pts = sh(secc((hx0 + .043) * f, (hz0 + .043) * f, c + .02), .03).getPoints(5);
   if (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-4) pts.pop();
   mk(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V3(p.x, y, -p.y)), true), 40, .017, 5, true), 'caucho', 0, 0, 0, 0, 0, 0, 'Defensa'); });
  tornillos(g, [[hx0 + .03, .12, .06], [hx0 + .03, .12, -.06], [-hx0 - .03, .12, .06], [-hx0 - .03, .12, -.06]].map(p => [p[0] * .99, p[1], p[2]]), .007, 'x');
  const yl = o.yLector || 1.30, xl = hxA(yl), pod = grupo(g, xl, yl, 0, 'Frente lector LF+UHF');
  mk(pod, panelX(.034, .72, .27, .008, .06), 'marino', .006);
  mk(pod, panelX(.03, .64, .225, .012, .05), 'radomo', .022);
  const tex = (() => { const [cv, x] = lienzo(256, 720); x.fillStyle = '#f4f4ef'; x.fillRect(0, 0, 256, 720); x.strokeStyle = 'rgba(21,43,69,.16)'; x.lineWidth = 3;
   [[40, 150, 176, 176], [56, 166, 144, 144], [36, 420, 184, 120]].forEach(([a, b, w, h]) => { rr(x, a, b, w, h, 18); x.stroke(); });
   x.fillStyle = '#152b45'; x.font = `700 30px ${FUENTE}`; x.textAlign = 'center'; x.fillText('LECTOR R2', 128, 70); x.font = `500 19px ${FUENTE}`; x.fillStyle = '#4b5d66';
   x.fillText('UHF 865–868 MHz', 128, 375); x.fillText('LF 134,2 kHz', 128, 580); x.fillStyle = '#2dd4bf'; x.fillRect(98, 640, 60, 6); return texDe(cv); })();
  plano(pod, .2, .58, calco(tex, {transparent: false}), .0375, 0, 0, 0, PI / 2);
  const led = matLed(); mk(pod, panelX(.008, .012, .16, .002), led, .024, .345); P.leds.push(led);
  const rd = mk(pod, new T.SphereGeometry(.03, 14, 6, 0, TAU, 0, PI / 2), 'radomo', .004, .43, 0, 0, 0, -PI / 2); rd.name = 'Radar de presencia 24 GHz';
  mk(pod, new T.TorusGeometry(.031, .005, 6, 16), 'marino', .004, .43, 0, 0, PI / 2);
  const yf = o.yFid || 1.80, sf = Math.min(.26, 2 * (hxA(yf) - c) - .02);
  [1, -1].forEach((s, i) => { const ry = s > 0 ? 0 : PI; fiducial(g, sf, semilla * 10 + i, 0, yf, s * (hzA(yf) + .004), 0, ry);
   emblema(g, .16, 0, yf + sf / 2 + .19, s * (hzA(yf + .33) + .0015), 0, ry);
   rotulo(g, [['PASO · ' + String(semilla).padStart(2, '0'), 34, '#eef0ef', 700]], .16, .04, 0, yf - sf / 2 - .06, s * (hzA(yf - .2) + .0015), ry, {align: 'center', y0: 6}); });
  const xb = -hxA(1.25); mk(g, panelX(.012, .40, .16, .003, .02), 'blancoMate', xb - .004, 1.25, 0, 0, 0, 0, 'Registro de mantenimiento');
  tornillos(g, [[xb - .011, 1.07, .06], [xb - .011, 1.07, -.06], [xb - .011, 1.43, .06], [xb - .011, 1.43, -.06]], .006, '-x');
  rotulo(g, [['CUEVA · REFERENCIADOR DE PASO', 22, '#eef0ef', 700], ['tecnología CUEVA para la ganadería', 17, '#9fd9cf', 500]], .15, .05, xb - .0015, .99, 0, -PI / 2, {y0: 6});
  prensa(g, xb - .004, .93, .03, 0, 0, PI / 2, .011, .05); prensa(g, xb - .004, .93, -.03, 0, 0, PI / 2, .009, .05);
  mk(g, rbox(.05, .03, .04, .004), 'cobre', -hx0 - .06, .08, .13, 0, 0, 0, 'Toma de tierra');
  if (o.anillo !== false) { const la = matLed(); mk(g, prisma(sh(secc(hxA(y1) - .002, hzA(y1) - .002, c * .9), .012), y1, y1 + .055, 1, 1, .004), la, 0, 0, 0, 0, 0, 0, 'Anillo LED de estado'); P.leds.push(la); }
  return {g, hxA, hzA, y1};
 }
 function radomoCenital(P, g, x, y, z, seed) {
  mk(g, lathe([[0, .135], [.16, .135], [.185, .129], [.199, .112], [.205, .07], [.205, 0]], 40), 'radomo', x, y, z, 0, 0, 0, 'Radomo GNSS-RTK + ancla UWB');
  fiducial(g, .25, seed, x, y + .1355, z, -PI / 2, 0, false);
  const la = matLed(); mk(g, new T.TorusGeometry(.207, .006, 6, 40), la, x, y + .006, z, PI / 2); P.leds.push(la);
 }
 function corona(P, par, y) {
  const g = grupo(par, 0, 0, 0, 'Corona solar');
  mk(g, prisma(sh(secc(.15, .09, .04), .02), y - .105, y, .92, .92, .006), 'rgfrp', 0, 0, 0, 0, 0, 0, 'Cuello');
  mk(g, prisma(sh([[.31, 0], [.21, .17], [-.21, .17], [-.31, 0], [-.21, -.17], [.21, -.17]], .03), y, y + .045, 1, 1, .01), 'rgfrp', 0, 0, 0, 0, 0, 0, 'Bandeja');
  radomoCenital(P, g, 0, y + .045, 0, 99);
  [1, -1].forEach(s => { const w = grupo(g, s * .30, y + .04, 0, 'Ala solar'); w.rotation.z = -s * 15 * rad;
   solarPanel(w, .50, .70, 4, 6, s * .25, 0, 0);
   const L = []; [-.24, .24].forEach(z => L.push(cercha(V3(s * .02, -.018, z), V3(s * .47, -.018, z), .09, .012, 4, .007)));
   L.push(barra(V3(s * .02, -.06, -.24), V3(s * .02, -.06, .24), .008)); mk(w, fusion(L), 'grafito');
   mk(w, fusion(Array.from({length: 7}, (_, i) => barra(V3(s * .495, .016, -.32 + i * .107), V3(s * .5, .11, -.32 + i * .107), .0016, 4))), 'inox').name = 'Púas antiposada';
  });
  mk(g, cyl(.006, .009, .40, 10), 'radomo', -.21, y + .245, .15, 0, 0, 0, 'Antena LoRa 868 MHz'); mk(g, cyl(.016, .018, .04, 16), 'marino', -.21, y + .065, .15);
  return g;
 }
 function prc2Poste(o) {
  const g = new T.Group(), P = {leds: []}, L = lamaPoste(P, {y1: 2.50, semilla: o.semilla || 7}); g.add(L.g); corona(P, g, 2.66);
  return {g, P, dims: [1.16, 2.84, .54]};
 }
 function prc2Portico(o) {
  const g = new T.Group(), P = {leds: []}, Wd = o.ancho || 3.5, Hc = o.alto || 4.0, zc = Wd / 2 + .24;
  [1, -1].forEach((s, i) => { const L = lamaPoste(P, {y1: Hc - .06, yFid: 2.0, semilla: (o.semilla || 7) + i * 3}); L.g.position.z = s * zc; L.g.rotation.y = s * PI / 2; g.add(L.g);
   const cap = grupo(g, 0, Hc + .19, s * zc, 'Capitel'); mk(cap, rbox(.30, .44, .52, .02, .06), 'blanco'); mk(cap, rbox(.306, .03, .526, .004, .06), 'marino', 0, -.12);
   const lc = matLed(); mk(cap, rbox(.302, .008, .522, .002, .06), lc, 0, -.16); P.leds.push(lc); emblema(cap, .16, .151, .06, 0, 0, PI / 2); emblema(cap, .16, -.151, .06, 0, 0, -PI / 2); });
  const z0 = -zc + .26, z1 = zc - .26, yb = Hc + .03, yt = Hc + .37, xs = .14, n = Math.max(4, Math.round((z1 - z0) / .42)), M = [];
  [-xs, xs].forEach(x => [yb, yt].forEach(y => M.push(cajon(V3(x, y, z0), V3(x, y, z1), .042, .042))));
  [-xs, xs].forEach(x => { for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; M.push(barra(V3(x, i % 2 ? yb : yt, a), V3(x, i % 2 ? yt : yb, b), .011)); } });
  for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; M.push(barra(V3(-xs, yt, z), V3(xs, yt, z), .009), barra(V3(-xs, yb, z), V3(xs, yb, z), .009)); }
  mk(g, fusion(M), 'grafito', 0, 0, 0, 0, 0, 0, 'Viga en cercha');
  mk(g, rbox(.44, .03, .46, .008, .06), 'blanco', 0, yt + .036, 0); radomoCenital(P, g, 0, yt + .051, 0, 98);
  const lp = z1 - .30; [1, -1].forEach(s => { const zc2 = s * (.27 + lp / 2); solarPanel(g, .62, lp - .02, 4, 9, 0, yt + .12, zc2, 0, 0, 15 * rad).name = 'Panel solar';
   mk(g, fusion([-.12, .12].flatMap(x => [.4, lp + .1].map(z => barra(V3(x, yt + .02, s * z), V3(x, yt + .12 + x * Math.tan(15 * rad) - .02, s * z), .01)))), 'grafito'); });
  const lb = matLed(); mk(g, rbox(.035, .012, z1 - z0 - .2, .003), lb, 0, yb - .035, 0, 0, 0, 0, 'Línea LED de paso'); P.leds.push(lb);
  [-1, 1].forEach(s => { mk(g, cyl(.045, .05, .05, 24), 'blanco', 0, yb - .05, s * .8); mk(g, cyl(.036, .036, .004, 24), matLed(COL.blanco, .8), 0, yb - .077, s * .8); });
  mk(g, new T.SphereGeometry(.055, 20, 10, 0, TAU, PI / 2, PI / 2), 'lente', 0, yb - .03, 0, 0, 0, 0, 'Cámara de conteo (opcional)'); mk(g, cyl(.06, .06, .03, 24), 'blanco', 0, yb - .015, 0);
  mk(g, rbox(.10, .05, z1 - z0 - .1, .01, .02), 'grafito', 0, yb - .002, 0, 0, 0, 0, 'Bandeja de cables');
  if (o.umbral !== false) g.add(umbral(P, Wd - .1));
  return {g, P, dims: [1.0, Hc + .65, Wd + .96], ancho: Wd, alto: Hc};
 }
 function umbral(P, Wd) {
  const g = new T.Group(); g.name = 'Umbral lector UHF';
  mk(g, rbox(1.0, .10, Wd + .5, .01, .02), 'hormigon', 0, -.045, 0, 0, 0, 0, 'Lecho de hormigón');
  mk(g, extr(sh([[-.36, 0], [-.19, .048], [.19, .048], [.36, 0]], [.004, .03, .03, .004]), Wd, .008, 2, 6), 'rgfrp', 0, .005, 0, 0, 0, 0, 'Cuerpo del umbral');
  const tx = texRejilla().clone(); tx.needsUpdate = true; tx.repeat.set(.36 / .07, Wd / .07);
  plano(g, .36, Wd - .04, new T.MeshStandardMaterial({map: tx, roughness: .9, metalness: .05, polygonOffset: true, polygonOffsetFactor: -2}), 0, .0532, 0, -PI / 2);
  [-1, 0, 1].forEach(k => { mk(g, rbox(.24, .006, Wd / 3 - .16, .002, .02), 'rgfrpClaro', 0, .056, k * Wd / 3, 0, 0, 0, 'Tapa de antena UHF');
   [-1, 1].forEach(e => mk(g, rbox(.24, .004, .012, .001), matLed(COL.ok, .5), 0, .057, k * Wd / 3 + e * (Wd / 6 - .07))); });
  [1, -1].forEach(s => { mk(g, extr(sh([[-.37, 0], [-.19, .056], [.19, .056], [.37, 0]], .01), .04, .006), 'grafito', 0, .004, s * (Wd / 2 + .018));
   tornillos(g, [[-.27, .03, s * (Wd / 2 + .02)], [.27, .03, s * (Wd / 2 + .02)]], .008, 'y'); });
  [1, -1].forEach(s => mk(g, rbox(.018, .012, Wd, .002), 'inox', s * .355, .011, 0));
  tornillos(g, Array.from({length: Math.floor(Wd / .75)}, (_, i) => -Wd / 2 + .375 + i * .75).flatMap(z => [[.33, .014, z], [-.33, .014, z]]), .006, 'y');
  return g;
 }
 function bordillo(P, z) {
  const g = new T.Group(); g.position.z = z; g.name = 'Bordillo técnico';
  mk(g, extr(sh([[-.17, 0], [.17, 0], [.17, .20], [-.17, .29]], [.01, .01, .03, .03]), .80, .012, 2, 6), 'blanco', 0, .06, 0);
  mk(g, rbox(.37, .065, .84, .012, .02), 'rgfrp', 0, .032, 0);
  const a = Math.atan2(.09, .34); solarPanel(g, .30, .72, 2, 6, 0, .06 + .245 + .012, 0, 0, 0, -a).name = 'Panel solar';
  const l = matLed(); mk(g, panelX(.006, .012, .60, .002), l, .171, .21, 0); P.leds.push(l);
  rotulo(g, [['UMBRAL LECTOR · PASO 07', 26, '#eef0ef', 700], ['CUEVA', 18, '#9fd9cf', 500]], .30, .07, .1715, .14, .1, PI / 2, {y0: 8});
  prensa(g, 0, .14, .40, PI / 2, 0, 0, .012, 0);
  return g;
 }
 function posteMadera(P, z, puerta = true) {
  const g = new T.Group(); g.position.z = z; g.name = 'Poste de portera con casete lector';
  mk(g, rbox(.20, 1.75, .20, .014, .02), 'madera', 0, .875, 0); mk(g, new T.ConeGeometry(.146, .07, 4), 'madera', 0, 1.785, 0, 0, PI / 4);
  const cs = grupo(g, 0, 1.18, -.101, 'Casete lector LF+UHF');
  mk(cs, rbox(.125, .68, .022, .004, .02), 'rgfrp', 0, 0, -.004); mk(cs, rbox(.095, .60, .008, .003, .015), 'radomo', 0, 0, -.017);
  const l = matLed(); mk(cs, rbox(.06, .008, .004, .001), l, 0, .27, -.022); P.leds.push(l);
  tornillos(cs, [[-.05, .32, -.015], [.05, .32, -.015], [-.05, -.32, -.015], [.05, -.32, -.015]], .005, '-z');
  rotulo(cs, [['LF + UHF', 22, '#152b45', 700]], .08, .025, 0, -.2, -.0215, PI, {fondo: null, align: 'center', y0: 2});
  const cap = grupo(g, 0, 1.86, 0, 'Sombrerete solar'); cap.rotation.z = 25 * rad;
  mk(cap, rbox(.40, .05, .36, .012, .03), 'blanco', 0, -.012, 0); solarPanel(cap, .36, .32, 3, 3, 0, .022, 0).name = 'Panel solar';
  const l2 = matLed(); mk(cap, rbox(.30, .006, .006, .001), l2, .0, -.03, .181); P.leds.push(l2);
  mk(g, cyl(.016, .02, .06, 12), 'marino', -.06, 1.75, .06); mk(g, cyl(.005, .007, .16, 10), 'radomo', -.06, 1.86, .06);
  mk(g, cyl(.012, .012, 1.55, 10), 'inox', -.112, 1.0, 0, 0, 0, 0, 'Conducto'); mk(g, rbox(.03, .05, .2, .004), 'inox', -.1, 1.8, 0);
  if (puerta) {
   const pg = grupo(g, .125, 0, -.10, 'Portera de madera'); pg.rotation.y = 70 * rad; const L = [], Lm = 2.9;
   [.30, .52, .74, .96, 1.18].forEach(y => L.push(en(rbox(.04, .09, Lm, .006), 0, y, -Lm / 2 - .02)));
   [-.06, -Lm + .02].forEach(zz => L.push(en(rbox(.06, 1.0, .09, .008), 0, .74, zz)));
   L.push(cajon(V3(0, .30, -Lm + .06), V3(0, 1.18, -.12), .035, .08));
   mk(pg, fusion(L), 'madera');
   tornillos(pg, [[.03, .52, -.18], [.03, .96, -.18]], .006, 'x');
   [.52, .96].forEach(y => { mk(pg, rbox(.006, .05, .32, .002), 'grafito', .024, y, -.18); mk(g, cyl(.016, .016, .07, 12), 'grafito', .125, y, -.10); });
  }
  return g;
 }
 function antPaso(o) {
  const g = new T.Group(), P = {leds: []}, v = o.variante || 'conjunto', Wd = o.ancho || 3.0;
  if (v === 'umbral' || v === 'conjunto') { g.add(umbral(P, Wd)); g.add(bordillo(P, -(Wd / 2 + .48))); tubo(g, [[0, .02, -Wd / 2 - .04], [0, .015, -Wd / 2 - .12], [0, .06, -Wd / 2 - .08]], .012, 'caucho', 8, 6); }
  if (v === 'poste' || v === 'conjunto') g.add(posteMadera(P, v === 'poste' ? 0 : Wd / 2 + .13, o.puerta !== false));
  return {g, P, dims: v === 'poste' ? [.4, 2.0, .3] : [1.0, 2.0, Wd + 1.5]};
 }
 const PAL_PIEDRA = [[.40, .39, .36], [.46, .43, .37], [.36, .355, .33], [.49, .46, .40]];
 function roca(o) {
  const g0 = new T.IcosahedronGeometry(1, o.det || 8), p = g0.attributes.position, n = p.count, sx = o.r[0], sy = o.r[1], sz = o.r[2], seed = o.seed || 1, rug = o.rug ?? .16;
  const pos = new Float32Array(n * 3), v = V3(), yb = -sy * (o.base ?? .5);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).normalize(); if (o.cubo) { const k = o.cubo, cx = Math.sign(v.x) * Math.abs(v.x) ** k, cy = Math.sign(v.y) * Math.abs(v.y) ** k, cz = Math.sign(v.z) * Math.abs(v.z) ** k, mm = Math.max(Math.abs(cx), Math.abs(cy), Math.abs(cz)); v.set(cx / mm, cy / mm, cz / mm); } const d = 1 + rug * fbm(v.x * 1.6 + 11, v.y * 1.6 + 3, v.z * 1.6 + 7, seed, 4) + rug * .3 * fbm(v.x * 5, v.y * 5, v.z * 5, seed + 5, 3);
   let x = v.x * d * sx, y = v.y * d * sy, z = v.z * d * sz; if (y < yb) y = yb + (y - yb) * .1; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }
  const fac = (o.facetas || []).map(f => { const nn = V3(...f.n).normalize(); let mx = -1e9; for (let i = 0; i < n; i++) mx = Math.max(mx, pos[i * 3] * nn.x + pos[i * 3 + 1] * nn.y + pos[i * 3 + 2] * nn.z); return {n: nn, d: mx - f.prof, solar: f.solar}; });
  for (let i = 0; i < n; i++) fac.forEach(f => { const dd = pos[i * 3] * f.n.x + pos[i * 3 + 1] * f.n.y + pos[i * 3 + 2] * f.n.z; if (dd > f.d) { pos[i * 3] -= (dd - f.d) * f.n.x; pos[i * 3 + 1] -= (dd - f.d) * f.n.y; pos[i * 3 + 2] -= (dd - f.d) * f.n.z; } });
  const col = new Float32Array(n * 3), pal = o.paleta || PAL_PIEDRA, base = pal[seed % pal.length];
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = fbm(x * 4, y * 4, z * 4, seed + 9, 3), b = fbm(x * 9 + 3, y * 9, z * 9, seed + 21, 2), li = fbm(x * 6, y * 6 + 2, z * 6, seed + 33, 2);
   let c = base.map(q => q * (.78 + .34 * a + .12 * b)); if (li > .28 && y > yb + .05) c = lerp3(c, [.55, .56, .47], clamp((li - .28) * 3) * .5); if (b < -.35) c = c.map(q => q * .7); if (y < yb + .06) c = lerp3(c, [.22, .25, .16], .5);
   col.set(c, i * 3); }
  const est = [], sol = []; for (let t = 0; t < n / 3; t++) { let ki = -1; fac.forEach((f, k) => { if (!f.solar || ki >= 0) return; let ok = true; for (let j = 0; j < 3; j++) { const i = t * 3 + j; if (Math.abs(pos[i * 3] * f.n.x + pos[i * 3 + 1] * f.n.y + pos[i * 3 + 2] * f.n.z - f.d) > 1e-5) ok = false; } if (ok) ki = k; }); (ki >= 0 ? sol : est).push([t, ki]); }
  const orden = est.concat(sol), P2 = new Float32Array(n * 3), K2 = new Float32Array(n * 3), U2 = new Float32Array(n * 2);
  orden.forEach(([t, ki], o2) => { for (let j = 0; j < 3; j++) { const i = t * 3 + j, q = o2 * 3 + j; P2.set(pos.subarray(i * 3, i * 3 + 3), q * 3); K2.set(col.subarray(i * 3, i * 3 + 3), q * 3);
   if (ki >= 0) { const f = fac[ki], tg = V3(0, 1, 0).cross(f.n).normalize(), bt = f.n.clone().cross(tg); const w = V3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); U2[q * 2] = w.dot(tg) * 3; U2[q * 2 + 1] = w.dot(bt) * 3; } else { U2[q * 2] = pos[i * 3]; U2[q * 2 + 1] = pos[i * 3 + 2]; } } });
  let geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P2, 3)); geo.setAttribute('uv', new T.BufferAttribute(U2, 2)); geo = suavizar(geo, o.arista || 38); geo.setAttribute('color', new T.BufferAttribute(K2, 3));
  geo.addGroup(0, est.length * 3, 0); if (sol.length) geo.addGroup(est.length * 3, sol.length * 3, 1); geo.computeBoundingSphere(); return geo;
 }
 const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
 function matPiedra() { return MATS.piedra || (MATS.piedra = new T.MeshStandardMaterial({vertexColors: true, roughness: .92, metalness: 0, name: 'piedra'})); }
 function supPunto(geo, dir, y, z, tol = .05) {
  const p = geo.attributes.position; let best = null; for (let i = 0; i < p.count; i++) { if (Math.abs(p.getY(i) - y) < tol && Math.abs(p.getZ(i) - z) < tol) { const x = p.getX(i) * dir; if (!best || x > best) best = x; } } return (best || .3) * dir;
 }
 function antPiedra(o) {
  const g = new T.Group(), P = {leds: []}, sol = V3(-.15, .85, -.5).normalize(), s2 = sol.clone().applyAxisAngle(V3(0, 1, 0), 38 * rad);
  const geo = roca({r: [.55, .36, .42], det: 12, seed: o.semilla || 4, rug: .2, base: .55, facetas: [{n: sol.toArray(), prof: .085, solar: true}, {n: s2.toArray(), prof: .06, solar: true}, {n: [.95, .1, .2], prof: .03}]});
  const lam = new T.MeshStandardMaterial({map: texLamina(), metalness: .3, roughness: .3, color: 0xb9c3cf});
  const r = new T.Mesh(geo, [matPiedra(), lam]); r.position.y = .36 * .55 - .015; r.castShadow = r.receiveShadow = true; r.name = 'Carcasa «piedra»'; g.add(r);
  const yo = r.position.y, xe = supPunto(geo, 1, .02, 0, .06), xv = supPunto(geo, -1, -.08, 0, .06);
  const ojo = grupo(g, xe - .006, yo + .02, 0, 'Ojo LED'); const l = matLed(COL.ok, 1.0); mk(ojo, rbox(.014, .012, .14, .005), l); P.leds.push(l);
  rejilla(g, .16, .06, 4, xv + .004, yo - .08, 0, PI).name = 'Respiradero con membrana';
  [[.28, .30], [-.28, -.30]].forEach(([x, z]) => { mk(g, rbox(.12, .01, .06, .002), 'inox', x, .005, z); tornillos(g, [[x + .03, .01, z]], .008, 'y'); });
  if (o.muro !== false) {
   const L = [], rn = rng(77); let y = 0;
   while (y < 1.0) { const h = .13 + rn() * .08; let z = -1.6 + rn() * .2; while (z < 1.6) { const l2 = .24 + rn() * .3, gz = roca({r: [.26 + rn() * .05, h / 2 * 1.04, Math.min(l2, 1.6 - z) / 2 * 1.04], det: 2, seed: (rn() * 1e6) | 0, rug: .12, base: .95, cubo: .45, arista: 30});
     gz.clearGroups(); L.push(en(gz, -.75 + (rn() - .5) * .04, y + h / 2, z + l2 / 2, 0, (rn() - .5) * .1, 0)); z += l2 + .01; } y += h + .005; }
   for (let z = -1.55; z < 1.55; z += .15) { const gz = roca({r: [.27, .14, .055], det: 2, seed: (z * 1000 + 3000) | 0, rug: .12, base: .95, cubo: .5, arista: 30}); gz.clearGroups(); L.push(en(gz, -.75, y + .12, z, (rn() - .5) * .25, (rn() - .5) * .15, 0)); }
   const muro = new T.Mesh(fusion(L), matPiedra()); muro.castShadow = muro.receiveShadow = true; muro.name = 'Muro de piedra seca (contexto)'; g.add(muro);
  }
  return {g, P, dims: [1.1, .62, .84]};
 }
 function antTotem(o) {
  const g = new T.Group(), P = {leds: []}, y0 = .02, y1 = 1.56, kx = .92, kz = 1.36, hx0 = .05, hz0 = .11, hxA = y => hx0 * lerp(1, kx, (y - y0) / (y1 - y0)), hzA = y => hz0 * lerp(1, kz, (y - y0) / (y1 - y0));
  mk(g, cyl(.19, .2, .02, 40), 'inox', 0, .01, 0, 0, 0, 0, 'Brida del tornillo de cimentación'); tornillos(g, [0, 1, 2, 3].map(i => [Math.cos(i * PI / 2 + PI / 4) * .155, .02, Math.sin(i * PI / 2 + PI / 4) * .155]), .008);
  mk(g, prisma(rrectS(.105 * 2, .135 * 2, .06), .02, .44, .97, .97, .014), 'rgfrp', 0, 0, 0, 0, 0, 0, 'Faldón antirroce');
  const pts = rrectS(.125 * 2, .155 * 2, .07).getPoints(6); if (pts[0].distanceTo(pts[pts.length - 1]) < 1e-4) pts.pop();
  mk(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V3(p.x, .32, -p.y)), true), 64, .015, 8, true), 'caucho');
  mk(g, prisma(rrectS(hx0 * 2, hz0 * 2, .045), y0, y1, kx, kz, .01, 10), 'blanco', 0, 0, 0, 0, 0, 0, 'Lama del tótem');
  const l = matLed(); mk(g, panelX(.006, .46, .012, .002), l, hxA(.97) + .002, .97, 0, 0, 0, 0, 'Línea LED de estado'); P.leds.push(l);
  emblema(g, .13, hxA(.62) + .0015, .62, 0, 0, PI / 2);
  fiducial(g, .25, o.semilla || 31, hxA(1.40) + .006, 1.40, 0, 0, PI / 2);
  rotulo(g, [['CUEVA · TÓTEM', 22, '#eef0ef', 700]], .12, .03, hxA(1.21) + .002, 1.21, 0, PI / 2, {align: 'center', y0: 4});
  const d = mk(g, lathe([[0, .24], [.06, .236], [.11, .212], [.14, .165], [.152, .085], [.152, 0]], 48), 'radomo', 0, y1, 0, 0, 0, 0, 'Radomo UWB + LoRa'); d.scale.set(.5, 1, 1);
  const lr = matLed(); const tr = mk(g, new T.TorusGeometry(.152, .007, 8, 48), lr, 0, y1 + .006, 0, PI / 2); tr.scale.set(.5, 1, 1); P.leds.push(lr);
  const fin = grupo(g, -.205, 1.05, 0, 'Aleta solar'); fin.rotation.z = 70 * rad; solarPanel(fin, .78, .30, 6, 2, 0, 0, 0);
  const top = V3(-.205 + .39 * Math.cos(70 * rad) + .02, 1.05 + .39 * Math.sin(70 * rad) - .06, 0), bot = V3(-.205 - .39 * Math.cos(70 * rad) + .03, 1.05 - .39 * Math.sin(70 * rad) + .05, 0), M = [];
  [-.09, .09].forEach(z => { const a = V3(-hxA(1.3), 1.30, z), b = V3(-hxA(.80), .80, z); M.push(barra(a, V3(top.x, top.y, z), .009), barra(b, V3(bot.x, bot.y, z), .009), barra(b, V3(top.x, top.y, z).lerp(V3(bot.x, bot.y, z), .5), .007), barra(a, V3(top.x, top.y, z).lerp(V3(bot.x, bot.y, z), .5), .007)); });
  mk(g, fusion(M), 'grafito');
  return {g, P, dims: [.42, 1.80, .42]};
 }
 function antBebedero(o) {
  const g = new T.Group(), P = {leds: []}, Lt = 2.4;
  mk(g, rbox(1.9, .08, 3.6, .01, .04), 'hormigon', .45, 0, -.2, 0, 0, 0, 'Solera'); const y0 = .04;
  mk(g, prisma(anillo(.70, Lt, .08, .56, Lt - .14, .05), y0, .59, 1, 1, .012), 'hormigon', 0, 0, 0, 0, 0, 0, 'Pila de hormigón prefabricado');
  mk(g, prisma(rrectS(.58, Lt - .12, .05), y0, .12, 1, 1, .004), 'hormigon');
  const ag = plano(g, .56, Lt - .14, 'agua', 0, .50, 0, -PI / 2); ag.name = 'Agua'; ag.receiveShadow = false;
  const perf = sh([[.265, .535], [.265, .60], [.29, .618], [.37, .618], [.395, .598], [.395, .46], [.355, .46], [.355, .59], [.28, .59], [.28, .535]], .006);
  mk(g, extr(perf, 1.8, .006, 2, 4), 'blanco', 0, 0, 0, 0, 0, 0, 'Cantonera lectora LF+UHF');
  mk(g, panelX(.008, .10, 1.6, .003, .02), 'radomo', .397, .53, 0, 0, 0, 0, 'Ventana de antena UHF');
  rotulo(g, [['CUEVA · BEBEDERO LECTOR', 22, '#eef0ef', 600]], .5, .03, .4015, .496, .5, PI / 2, {y0: 3});
  const l = matLed(); mk(g, panelX(.004, .008, 1.5, .001), l, .396, .607, 0); P.leds.push(l);
  [1, -1].forEach(s => mk(g, extr(sh([[.258, .53], [.258, .607], [.29, .625], [.372, .625], [.402, .603], [.402, .455], [.35, .455], [.35, .53]], .008), .03, .006), 'grafito', 0, 0, s * .915));
  tornillos(g, [-.7, 0, .7].map(z => [.396, .48, z]), .005, 'x');
  const cf = grupo(g, .12, 0, -Lt / 2 - .38, 'Cofre lector + neurona + batería');
  mk(cf, cyl(.04, .045, 1.0, 20), 'grafito', 0, .5); mk(cf, rbox(.30, .38, .18, .012, .04), 'blanco', 0, .92); mk(cf, rbox(.306, .03, .186, .004, .04), 'marino', 0, .76);
  const l2 = matLed(); mk(cf, panelX(.006, .012, .12, .002), l2, .151, 1.05); P.leds.push(l2);
  rotulo(cf, [['BEBEDERO 03', 24, '#eef0ef', 700], ['LECTOR · LoRa', 16, '#9fd9cf', 500]], .2, .06, .1515, .93, 0, PI / 2, {y0: 6});
  solarPanel(cf, .56, .42, 4, 3, -.02, 1.24, 0, 0, 0, 35 * rad).name = 'Panel solar';
  mk(cf, cyl(.005, .007, .3, 10), 'radomo', -.1, 1.24, .17); prensa(cf, 0, .72, .06, PI, 0, 0, .01, 0);
  tubo(g, [[.12, .72, -Lt / 2 - .32], [.2, .5, -Lt / 2 - .1], [.36, .5, -.9]], .012, 'caucho', 16, 6);
  mk(g, rbox(.34, .12, .22, .012, .03), 'blanco', 0, .62, Lt / 2 - .2, 0, 0, 0, 'Tapa de boya y sonda de nivel'); mk(g, cyl(.025, .025, .6, 16), 'grafito', 0, .3, Lt / 2 + .06);
  return {g, P, dims: [1.9, 1.45, 3.6]};
 }
 function franjaBoveda(A, Bv, f0, f1, x0, x1, nu, nv, off, sg) {
  const P = [], U = [], I = [];
  for (let j = 0; j <= nv; j++) { const f = lerp(f0, f1, j / nv), s = A - A * Math.cos(f), y = Bv * Math.sin(f); let ns = (s - A) / (A * A), ny = y / (Bv * Bv); const L = Math.hypot(ns, ny); ns /= L; ny /= L;
   for (let i = 0; i <= nu; i++) { P.push(lerp(x0, x1, i / nu), y + ny * off, -sg * (s + ns * off)); U.push(i / nu, j / nv); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
 }
 function hojaBox(P, sg) {
  const B = BOX, piv = grupo(null, 0, B.Yh, sg * B.Zp, sg > 0 ? 'Hoja +Z' : 'Hoja −Z'), N = 44, s = new T.Shape();
  for (let j = 0; j <= N; j++) { const f = j / N * PI / 2, x = B.Ao - B.Ao * Math.cos(f), y = B.Bo * Math.sin(f); j ? s.lineTo(x, y) : s.moveTo(x, y); }
  for (let j = N; j >= 0; j--) { const f = j / N * PI / 2; s.lineTo(B.Ao - B.Ai * Math.cos(f), B.Bi * Math.sin(f)); }
  s.closePath();
  const geo = extr(s, B.L, .012, 2, 4, 30); geo.rotateY(sg > 0 ? PI / 2 : -PI / 2); mk(piv, geo, 'blanco', 0, 0, 0, 0, 0, 0, 'Bóveda');
  const sg2 = new T.Shape(); for (let j = 0; j <= N; j++) { const f = j / N * PI / 2, x = B.Ao - B.Ao * Math.cos(f), y = B.Bo * Math.sin(f); j ? sg2.lineTo(x, y) : sg2.moveTo(x, y); } sg2.lineTo(B.Ao, 0); sg2.closePath();
  [1, -1].forEach(e => { const gg = extr(sg2, .03, .006, 2, 4, 30); gg.rotateY(sg > 0 ? PI / 2 : -PI / 2); gg.translate(e * (B.L / 2 - .02), 0, 0); mk(piv, gg, 'blanco', 0, 0, 0, 0, 0, 0, 'Testero'); });
  const fr = franjaBoveda(B.Ao, B.Bo, .42, 1.50, -1.48, 1.48, 24, 14, .005, sg); mk(piv, fr, matSolar(18, 8), 0, 0, 0, 0, 0, 0, 'Piel solar flexible').castShadow = false;
  mk(piv, rbox(B.L - .1, .006, .05, .002), 'marino', 0, B.Bo + .002, -sg * (B.Ao - .045));
  const l = matLed(); mk(piv, rbox(B.L - .2, .004, .012, .001), l, 0, B.Bo + .003, -sg * (B.Ao - .09)); P.leds.push(l);
  if (sg > 0) mk(piv, rbox(B.L - .1, B.labio.y1 - B.labio.y0, B.labio.s1 - B.labio.s0 + .02, .004), 'caucho', 0, (B.labio.y0 + B.labio.y1) / 2, -(B.labio.s0 + B.labio.s1) / 2 + .01, 0, 0, 0, 'Labio de cierre');
  return piv;
 }
 function boxPastor(o) {
  const B = BOX, g = new T.Group(), P = {leds: [], barra: [], seg: []}, E = B.E, h = E / 2;
  mk(g, prisma(rrectS(E + .16, E + .16, .14), 0, B.zocalo, 1, 1, .02), 'rgfrp', 0, 0, 0, 0, 0, 0, 'Zócalo');
  tornillos(g, [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([a, b]) => [a * (h + .04), B.zocalo, b * (h + .04)]), .014);
  mk(g, prisma(anillo(E, E, .08, E - .2, E - .2, .05), B.zocalo, B.Yh, 1, 1, .01), 'blanco', 0, 0, 0, 0, 0, 0, 'Cuerpo');
  mk(g, prisma(anillo(E + .012, E + .012, .086, E - .02, E - .02, .07), B.Yh - .10, B.Yh - .07, 1, 1, .003), 'marino');
  const lc = matLed(); mk(g, prisma(anillo(E + .008, E + .008, .084, E - .02, E - .02, .07), B.Yh - .135, B.Yh - .125, 1, 1, .002), lc, 0, 0, 0, 0, 0, 0, 'Línea LED de estado'); P.leds.push(lc);
  mk(g, prisma(anillo(E - .01, E - .01, .075, E - .19, E - .19, .05), B.Yh, B.Yh + .006, 1, 1, .002), 'caucho', 0, 0, 0, 0, 0, 0, 'Junta de cierre');
  mk(g, rbox(E - .21, .04, E - .21, .006, .04), 'grafito', 0, B.Yp - .02, 0, 0, 0, 0, 'Plataforma calefactada');
  plano(g, 2.9, 2.9, new T.MeshStandardMaterial({map: texPad(), roughness: .75, metalness: .05, polygonOffset: true, polygonOffsetFactor: -2}), 0, B.Yp + .0005, 0, -PI / 2);
  [[.26, .433], [-.26, .433], [.26, -.433], [-.26, -.433]].forEach(([x, z], i) => { mk(g, rbox(.17, .006, .17, .002, .02), 'marino', x, B.Yp + .003, z); mk(g, rbox(.13, .006, .13, .002, .015), 'cobre', x, B.Yp + .005, z, 0, 0, 0, i % 3 ? 'Contacto −' : 'Contacto +'); });
  [1, -1].forEach(s => { mk(g, rbox(2.9, .01, .03, .002), 'inox', 0, B.Yp + .005, s * 1.42); mk(g, rbox(.03, .01, 2.9, .002), 'inox', s * 1.42, B.Yp + .005, 0); });
  [['x', 1], ['x', -1], ['z', 1], ['z', -1]].forEach(([ax, s]) => { const b = grupo(g, 0, 0, 0, 'Barra de centrado ' + ax.toUpperCase()), lx = ax === 'x', len = lx ? 1.25 : .82, yb = lx ? .035 : .085;
   mk(b, lx ? rbox(.05, .04, len, .008) : rbox(len, .04, .05, .008), 'grafito', 0, B.Yp + yb, 0); mk(b, lx ? rbox(.012, .03, len - .04, .004) : rbox(len - .04, .03, .012, .004), 'caucho', lx ? -s * .028 : 0, B.Yp + yb, lx ? 0 : -s * .028);
   [-1, 1].forEach(e => mk(b, rbox(.08, yb + .02, .08, .01), 'rgfrp', lx ? 0 : e * len / 2, B.Yp + (yb + .02) / 2, lx ? e * len / 2 : 0));
   b.userData.eje = ax; b.userData.s = s; P.barra.push(b); });
  mk(g, rbox(.30, .18, .30, .02, .05), 'blanco', 1.38, B.Yp + .09, 1.38, 0, 0, 0, 'Módulo de clima (deshumidificador y calefacción)'); rejilla(g, .22, .1, 5, 1.38 - .151, B.Yp + .09, 1.38, PI);
  mk(g, cyl(.02, .025, .28, 12), 'grafito', -1.42, B.Yp + .14, 1.42); mk(g, new T.SphereGeometry(.045, 16, 10), 'lente', -1.42, B.Yp + .3, 1.42, 0, 0, 0, 'Cámara interior');
  [[1.42, -1.42], [-1.42, -1.42]].forEach(([x, z]) => { mk(g, rbox(.12, .06, .12, .015, .03), 'grafito', x, B.Yp + .03, z); mk(g, cyl(.035, .035, .004, 20), matLed(COL.blanco, .6), x, B.Yp + .062, z, 0, 0, 0, 'Foco de pista'); });
  P.hojaD = hojaBox(P, 1); P.hojaI = hojaBox(P, -1); g.add(P.hojaD, P.hojaI);
  [1, -1].forEach(s => { const z = s * B.Zp; mk(g, cyl(.028, .028, 3.40, 20), 'metal', 0, B.Yh, z, 0, 0, PI / 2, 'Eje de bisagra');
   [-1.3, 0, 1.3].forEach(x => mk(g, rbox(.12, .09, .06, .01, .02), 'rgfrp', x, B.Yh - .045, s * (B.Zp - .012)));
   [1, -1].forEach(e => { mk(g, rbox(.13, .16, .15, .02, .04), 'blanco', e * 1.775, B.Yh - .03, z, 0, 0, 0, 'Motorreductor sinfín irreversible'); mk(g, cyl(.05, .05, .02, 24), 'marino', e * 1.85, B.Yh - .03, z, 0, 0, PI / 2); }); });
  emblema(g, .44, h + .0015, .74, -.95, 0, PI / 2);
  rotulo(g, [['CUEVA · BOX PASTOR AÉREO', 40, '#eef0ef', 700], ['tecnología CUEVA para la ganadería', 22, '#9fd9cf', 500]], 1.0, .16, h + .0015, .82, .35, PI / 2, {y0: 12, acento: '#2dd4bf'});
  for (let i = 0; i < 10; i++) { const m = matLed(COL.ok, 1); P.seg.push(m); mk(g, panelX(.008, .018, .055, .002), m, h + .004, .66, -.1 + i * .065); }
  mk(g, panelX(.004, .30, .86, .001), 'negro', h + .001, .37, .35, 0, 0, 0, 'Hueco del cajón');
  const cj = grupo(g, 0, 0, 0, 'Cajón de baterías de relevo'); P.cajon = cj;
  mk(cj, panelX(.03, .32, .88, .006, .02), 'blancoMate', h + .012, .37, .35); mk(cj, rbox(.03, .025, .4, .006), 'inox', h + .045, .45, .35); mk(cj, cyl(.012, .012, .03, 12), 'inox', h + .03, .45, .17, 0, 0, PI / 2); mk(cj, cyl(.012, .012, .03, 12), 'inox', h + .03, .45, .53, 0, 0, PI / 2);
  mk(cj, rbox(.58, .03, .84, .004), 'rgfrp', h - .3, .24, .35);
  [.15, .55].forEach(z => { mk(cj, rbox(.36, .14, .22, .012, .02), 'bateria', h - .3, .33, z, 0, 0, 0, 'Batería de relevo'); mk(cj, rbox(.2, .004, .1, .002), 'marino', h - .3, .402, z); const lb = matLed(COL.carga, 1); P.leds2 = (P.leds2 || []).concat(lb); mk(cj, rbox(.004, .02, .08, .001), lb, h - .118, .33, z); });
  mk(g, extr(sh([[0, 0], [.6, 0], [.6, .005], [0, B.zocalo]], [0, 0, .01, .01]), 1.0, .008), 'rgfrp', h + .08, 0, .35, 0, 0, 0, 'Rampa de servicio');
  [1, -1].forEach(s => [-.8, .8].forEach(x => rejilla(g, .40, .16, 6, x, .38, s * (h + .006), s > 0 ? -PI / 2 : PI / 2)));
  rejilla(g, .5, .18, 6, -h - .006, .38, .9, PI); rejilla(g, .5, .18, 6, -h - .006, .38, -.9, PI);
  mk(g, panelX(.02, .46, .62, .004, .02), 'blancoMate', -h - .01, .52, 0, 0, 0, 0, 'Armario eléctrico 230 V');
  rotulo(g, [['CUEVA', 22, '#eef0ef', 700]], .26, .04, -h - .0205, .70, 0, -PI / 2, {align: 'center', y0: 6});
  prensa(g, -h - .01, .24, 0, 0, 0, PI / 2, .016, 0); tubo(g, [[-h - .03, .24, 0], [-h - .2, .2, 0], [-h - .3, .02, .05]], .012, 'caucho', 12, 6);
  const mm = grupo(g, B.mastil[0], 0, B.mastil[1], 'Mástil meteorológico'); P.mastil = mm;
  mk(g, cajon(V3(-h, .08, -h), V3(B.mastil[0], .08, B.mastil[1]), .12, .05), 'rgfrp');
  mk(mm, cyl(.09, .1, .05, 24), 'rgfrp', 0, .025); mk(mm, cyl(.032, .036, 3.30, 16), 'metal', 0, 1.65);
  const bal = matLed(COL.ambar, .4); P.baliza = bal; mk(mm, cyl(.05, .05, .03, 20), 'marino', 0, 3.315); mk(mm, lathe([[0, .11], [.03, .105], [.045, .08], [.048, 0]], 24), bal, 0, 3.33, 0, 0, 0, 0, 'Baliza');
  mk(mm, rbox(.7, .03, .03, .006), 'grafito', 0, 3.12, 0);
  const an = grupo(mm, .33, 3.15, 0, 'Anemómetro de cazoletas'); P.anemo = an; mk(an, cyl(.012, .012, .12, 10), 'metal', 0, .06);
  const cup = new T.SphereGeometry(.03, 12, 8, 0, TAU, 0, PI / 2); const AL = []; for (let i = 0; i < 3; i++) { const a = i * TAU / 3; AL.push(barra(V3(0, .12, 0), V3(Math.cos(a) * .1, .12, Math.sin(a) * .1), .004, 6), en(cup, Math.cos(a) * .1, .12, Math.sin(a) * .1, 0, -a, PI / 2)); } mk(an, fusion(AL), 'blanco');
  const ve = grupo(mm, -.33, 3.15, 0, 'Veleta'); P.veleta = ve; mk(ve, cyl(.01, .01, .1, 10), 'metal', 0, .05); mk(ve, rbox(.24, .008, .008, .002), 'metal', 0, .1); mk(ve, rbox(.08, .07, .004, .002), 'blanco', -.11, .1); mk(ve, new T.ConeGeometry(.018, .05, 12), 'marino', .13, .1, 0, 0, 0, -PI / 2);
  mk(mm, cajon(V3(0, 2.6, 0), V3(0, 2.6, .45), .025, .025), 'grafito');
  const mg = grupo(mm, 0, 2.6, .46, 'Manga de viento'); P.manga = mg; mk(mg, new T.TorusGeometry(.13, .008, 6, 24), 'metal', 0, 0, 0, 0, PI / 2);
  const cono = new T.CylinderGeometry(.13, .055, .85, 24, 4, true); cono.rotateZ(-PI / 2); cono.translate(.425, 0, 0); mk(mg, cono, 'manga');
  mk(mm, cajon(V3(0, 1.55, 0), V3(.38, 1.55, 0), .025, .025), 'grafito');
  mk(mm, cyl(.08, .07, .26, 24), 'blanco', .38, 1.70, 0, 0, 0, 0, 'Pluviómetro de cazoletas'); mk(mm, cyl(.085, .075, .03, 24), 'marino', .38, 1.84, 0);
  mk(mm, cyl(.04, .045, .06, 16), 'blanco', 0, 2.3, -.05); mk(mm, new T.SphereGeometry(.04, 16, 8, 0, TAU, PI / 2, PI / 2), 'lente', 0, 2.27, -.05, 0, 0, 0, 'Cámara de vigilancia');
  mk(mm, lathe([[0, .07], [.05, .068], [.07, .05], [.075, 0]], 24), 'radomo', 0, 2.95, 0, 0, 0, 0, 'GNSS + LoRa'); mk(mm, cyl(.08, .08, .02, 24), 'marino', 0, 2.945, 0);
  return {g, P, dims: [E + .9, B.Yh + B.Bo, E + .16]};
 }
 function garajeCorzo(o) {
  const G = GAR, g = new T.Group(), P = {leds: [], packs: [], slats: []}, hx = G.L / 2, hz = G.A / 2, e = G.e;
  const yR = z => lerp(G.hIzq, G.hDer, (z + hz) / G.A);
  mk(g, rbox(3.3, .12, 3.3, .01, .04), 'hormigon', .15, -.058, 0, 0, 0, 0, 'Solera');
  mk(g, extr(sh([[0, 0], [.6, 0], [.6, .004]], 0), 2.9, .006), 'hormigon', hx + .15, -.004, 0, 0, 0, 0, 'Rampa');
  const sx = z => -z, out = [[-hz, 0], [-hz + e, 0], [-hz + e, G.hIzq - e - .02], [hz - e, G.hDer - e - .02], [hz - e, 0], [hz, 0], [hz, G.hDer], [-hz, G.hIzq]];
  const env = extr(sh(out.map(p => [sx(p[0]), p[1]]), [0, 0, .16, .16, 0, 0, .22, .22]), G.L, .012, 2, 8, 30); env.rotateY(PI / 2); mk(g, env, 'blanco', 0, 0, 0, 0, 0, 0, 'Envolvente');
  const tras = sh([[-hz + e, 0], [hz - e, 0], [hz - e, G.hDer - e - .02], [-hz + e, G.hIzq - e - .02]].map(p => [sx(p[0]), p[1]]), .05); const tg = extr(tras, e, .01); tg.rotateY(PI / 2); mk(g, tg, 'blancoMate', -hx + e / 2 + .005, 0, 0, 0, 0, 0, 'Testero trasero');
  const din = sh([[-hz, G.puertaH], [hz, G.puertaH], [hz, G.hDer], [-hz, G.hIzq]].map(p => [sx(p[0]), p[1]]), .02), dg = extr(din, .06, .01); dg.rotateY(PI / 2); mk(g, dg, 'blanco', hx - .03, 0, 0, 0, 0, 0, 'Dintel');
  mk(g, cercha(V3(hx + .03, G.hIzq - .05, -hz + .05), V3(hx + .03, G.hDer - .05, hz - .05), .26, .26, 7, .012), 'grafito', 0, 0, 0, 0, 0, 0, 'Cercha de fachada');
  [[-hz + .04, G.hIzq], [hz - .04, G.hDer]].forEach(([z, hh]) => mk(g, cajon(V3(hx + .03, 0, z), V3(hx + .03, hh - .05, z), .06, .06), 'grafito'));
  const lf = matLed(); mk(g, rbox(.012, .012, G.A - .2, .003), lf, hx + .035, G.puertaH + .03, 0, 0, 0, 0, 'Línea LED de fachada'); P.leds.push(lf);
  rotulo(g, [['CUEVA · GARAJE CORZO', 40, '#eef0ef', 700], ['tecnología CUEVA para la ganadería', 20, '#9fd9cf', 500]], .9, .14, hx + .001, G.puertaH + .16, -.62, PI / 2, {y0: 10, acento: '#2dd4bf'});
  emblema(g, .26, hx + .001, G.puertaH + .22, .55, 0, PI / 2);
  const foco = grupo(g, hx + .08, G.puertaH + .06, .55, 'Foco exterior'); mk(foco, rbox(.1, .06, .18, .01, .02), 'grafito'); const lfo = matLed(COL.blanco, .5); P.foco = lfo; mk(foco, rbox(.004, .03, .14, .001), lfo, .051, -.005);
  mk(g, cyl(.11, .11, G.A - .2, 28), 'blancoMate', hx - .14, G.puertaH - .02, 0, PI / 2, 0, 0, 'Tambor de la puerta enrollable');
  const nS = 22, hS = (G.puertaH - .05) / nS, slat = rbox(.03, hS * .94, G.A - .22, .006, .008);
  for (let i = 0; i < nS; i++) P.slats.push(mk(g, slat, 'blancoMate', hx - .04, 0, 0, 0, 0, 0, 'Lama'));
  mk(g, rbox(.05, .05, G.A - .22, .01), 'grafito', hx - .04, 0, 0, 0, 0, 0, 'Perfil inferior de puerta'); P.zocaloPuerta = g.children[g.children.length - 1];
  [-1, 1].forEach(s => mk(g, rbox(.08, G.puertaH, .05, .008), 'grafito', hx - .04, G.puertaH / 2, s * (hz - .07)));
  const pend = Math.atan2(G.hIzq - G.hDer, G.A); [0, 1, 2].forEach(i => [0, 1].forEach(j => { const z = -hz + .78 + j * 1.42, x = -hx + .5 + i * .95;
   solarPanel(g, .92, 1.38, 6, 9, x, yR(z) + .07, z, pend, 0, 0).name = 'Panel solar'; }));
  mk(g, fusion([-1, 1].flatMap(x => [x * 1.0].map(xx => barra(V3(xx, yR(-hz + .1) + .02, -hz + .1), V3(xx, yR(hz - .1) + .02, hz - .1), .015)))), 'metal');
  const can = new T.CylinderGeometry(.06, .06, G.L + .1, 16, 1, true, 0, PI); can.rotateZ(PI / 2); mk(g, can, 'metal', 0, G.hDer - .03, hz + .07, 0, 0, 0, 'Canalón').material.side = T.DoubleSide;
  mk(g, cyl(.035, .035, G.hDer - .1, 12), 'metal', -hx + .1, (G.hDer - .1) / 2, hz + .07, 0, 0, 0, 'Bajante');
  const zb = G.bahiaZ, xr = G.robotX, M = [];
  [zb - .62, zb + .62].forEach((z, k) => { const fl = k ? .14 : -.14; M.push(cajon(V3(-1.2, .035, z), V3(.75, .035, z), .06, .07), cajon(V3(.75, .035, z), V3(1.25, .035, z + fl), .06, .07)); });
  mk(g, fusion(M), 'rgfrp', 0, 0, 0, 0, 0, 0, 'Guías de rueda');
  [zb - .459, zb + .459].forEach(z => mk(g, extr(sh([[0, 0], [.14, 0], [.14, .02], [.02, .09], [0, .09]], .01), .2, .006), 'caucho', xr - .55 - .3 - .14, 0, z, 0, 0, 0, 'Tope de rueda'));
  const ct = grupo(g, xr, 0, zb, 'Contacto de suelo (pantógrafo)'); P.contacto = ct; mk(g, rbox(.56, .03, .42, .008, .03), 'grafito', xr, .015, zb);
  const cp = grupo(ct, 0, 0, 0); P.contactoSup = cp; mk(cp, rbox(.46, .03, .32, .006, .02), 'marino', 0, .05); [-.08, .08].forEach(z => mk(cp, rbox(.40, .012, .05, .003), 'cobre', 0, .07, z));
  const tij = mk(ct, fusion([barra(V3(-.15, .03, 0), V3(.15, .05, 0), .012), barra(V3(.15, .03, 0), V3(-.15, .05, 0), .012)]), 'metal'); P.tijera = tij;
  fiducial(g, .30, 61, -hx + e + .012, .72, zb, 0, PI / 2);
  const R = G.rack, rz = R.z, F = [];
  [-.98, -.40, .20].forEach(x => [-1, 1].forEach(s => F.push(cajon(V3(x, 0, rz + s * .2), V3(x, 1.25, rz + s * .2), .04, .04))));
  [R.y[0] - .02, R.y[1] - .02, 1.25].forEach(y => F.push(en(rbox(1.22, .025, .44, .004), -.39, y, rz)));
  mk(g, fusion(F), 'grafito', 0, 0, 0, 0, 0, 0, 'Estantería de relevo');
  R.x.forEach(x => R.y.forEach(y => { mk(g, rbox(.48, .14, .03, .004), 'rgfrp', x, y + .07, rz - .2, 0, 0, 0, 'Dock de carga'); }));
  const slots = [[0, 0], [1, 0], [0, 1], [1, 1]];
  slots.slice(0, 3).forEach(([i, j], k) => { const pk = grupo(g, R.x[i], R.y[j], rz, 'Paquete de baterías ' + (k + 1)); pk.userData.base = pk.position.clone();
   mk(pk, rbox(G.pack.dims[0], G.pack.dims[1], G.pack.dims[2], .014, .02), 'bateria', 0, .08, 0); mk(pk, rbox(.30, .03, .03, .008), 'blanco', 0, .11, .17); mk(pk, rbox(.2, .004, .16, .002), 'marino', 0, .161, 0);
   const seg = []; for (let q = 0; q < 5; q++) { const m = matLed(COL.ok, 1); seg.push(m); mk(pk, rbox(.03, .014, .004, .001), m, -.08 + q * .04, .06, .161); }
   rotulo(pk, [['CUEVA', 22, '#eef0ef', 600]], .16, .025, .0, .03, .1615, 0, {fondo: null, align: 'center', y0: 0}); P.packs.push({g: pk, seg}); });
  const lfree = matLed(COL.ok, .5); mk(g, rbox(.06, .01, .004, .001), lfree, R.x[1], R.y[1] + .12, rz + .21); P.leds.push(lfree);
  mk(g, rbox(2.0, .03, .10, .006), 'inox', -.1, .015, G.rielZ, 0, 0, 0, 'Riel del apilador');
  const ap = grupo(g, 0, 0, G.rielZ, 'Apilador de relevo'); P.apilador = ap; mk(ap, rbox(.22, .08, .20, .012, .03), 'rgfrp', 0, .07); mk(ap, rbox(.07, 1.45, .07, .01), 'grafito', 0, .82); mk(ap, rbox(.12, .05, .12, .01), 'marino', 0, 1.56);
  const cr = grupo(ap, 0, .5, 0); P.carro = cr; mk(cr, rbox(.16, .12, .12, .012, .02), 'blanco', 0, 0, 0); const la = matLed(); mk(cr, rbox(.004, .01, .08, .001), la, .081, .03, 0); P.leds.push(la);
  const fk = grupo(cr, 0, -.04, 0); P.horquilla = fk; [-.1, .1].forEach(x => mk(fk, rbox(.03, .02, .42, .004), 'metal', x, 0, 0));
  mk(g, rbox(.03, .02, 1.6, .004), 'grafito', -.1, 1.6, G.rielZ, 0, PI / 2, 0);
  const ar = grupo(g, -hx + e + .16, 0, -hz + e + .42, 'Armario inversor · BMS · cargadores'); mk(ar, rbox(.30, 1.5, .80, .012, .03), 'blanco', 0, .78);
  mk(ar, panelX(.006, .20, .30, .002, .02), 'lente', .151, 1.25); rotulo(ar, [['CUEVA', 22, '#eef0ef', 700], ['carga', 18, '#9fd9cf', 500]], .5, .08, .1515, 1.02, 0, PI / 2, {y0: 8});
  rejilla(ar, .5, .2, 7, .151, .35, 0, 0); mk(ar, cyl(.03, .03, .03, 20), 'rojo', .16, 1.42, .28, 0, 0, PI / 2, 'Paro de emergencia'); mk(ar, cyl(.04, .04, .01, 20), 'amarillo', .152, 1.42, .28, 0, 0, PI / 2);
  for (let q = 0; q < 4; q++) { const m = matLed(q === 3 ? COL.carga : COL.ok, .9); P.leds.push(m); mk(ar, panelX(.004, .012, .012, .001), m, .152, 1.12, -.3 + q * .05); }
  mk(g, rbox(.08, .04, 2.5, .01), 'grafito', -1.0, G.hIzq - .3, -.2, 0, 0, 0, 'Bandeja de cables');
  const li = matLed(COL.blanco, .9); P.luz = li; mk(g, rbox(2.2, .012, .05, .003), li, 0, yR(.4) - e - .06, .4, 0, 0, pend, 'Luz interior');
  return {g, P, dims: [G.L + .65, G.hIzq + .1, G.A + .15]};
 }
 function animLeds(P, t, s) { const est = s.led || 'ok', pul = s.pulso || 0; P.leds.forEach((m, i) => aplicaLed(m, est, t + i * .05, pul)); }
 function animBox(P, t, s) {
  const B = BOX, a = clamp(s.apertura ?? 0) * B.alfaMax * rad; P.hojaD.rotation.x = a; P.hojaI.rotation.x = -a;
  const c = suave(s.centrado ?? 0); P.barra.forEach(b => { const x = b.userData.eje === 'x', v = lerp(1.30, x ? .312 : .485, c); b.position.set(x ? b.userData.s * v : 0, 0, x ? 0 : b.userData.s * v); });
  const est = s.led || 'ok', n = Math.round(clamp(s.carga ?? 0) * 10);
  P.seg.forEach((m, i) => aplicaLed(m, i < n ? (est === 'alerta' ? 'alerta' : est === 'carga' && i === n - 1 ? 'carga' : 'ok') : 'apagado', t));
  P.leds.forEach(m => aplicaLed(m, est, t, s.pulso || 0)); (P.leds2 || []).forEach(m => aplicaLed(m, 'carga', t));
  const mov = (s.apertura > .001 && s.apertura < .999) || est === 'alerta';
  P.baliza.emissive.set(est === 'alerta' ? COL.alerta : COL.ambar); P.baliza.emissiveIntensity = mov ? (Math.sin(t * TAU * 1.5) > 0 ? 2.6 : .1) : .35;
  const v = s.viento ?? 4, dir = (s.vientoDir ?? 30) * rad; P.anemo.rotation.y = -t * v * 2.4; P.veleta.rotation.y = -dir + PI;
  P.manga.rotation.set(0, -dir, -lerp(78, 4, clamp(v / 8)) * rad); P.cajon.position.x = clamp(s.cajon ?? 0) * .55;
  if (P.dron) { const d = s.dron || {}; P.dron.position.y = B.Yp + (d.alt || 0); try { C.animateG4(P.dron, t, {rpm: d.rpm || 0, antena: d.antena || 0, azimut: d.azimut || 0}); } catch (e) {  } }
 }
 function animGar(P, t, s) {
  const G = GAR, p = clamp(s.puerta ?? 0), nS = P.slats.length, hS = (G.puertaH - .05) / nS, y0 = lerp(0, G.puertaH - .05, suave(p));
  P.slats.forEach((m, i) => { const y = y0 + (i + .5) * hS + .025; m.visible = y < G.puertaH - .04; m.position.y = y; }); P.zocaloPuerta.position.y = y0 + .025;
  const car = s.cargando || [1, .6, true]; P.packs.forEach((pk, k) => { const v = car[k], lvl = typeof v === 'number' ? clamp(v) : v ? (t * .08 % 1) : 1, nn = Math.max(1, Math.ceil(lvl * 5));
   pk.seg.forEach((m, q) => aplicaLed(m, q < nn ? (v === true || (typeof v === 'number' && v < 1) ? (q === nn - 1 ? 'carga' : 'ok') : 'ok') : 'apagado', t + k * .3)); });
  const b = clamp(s.brazo ?? 0), R = G.rack, xS = R.x[0], yS = R.y[0], xR = G.robotX, yRb = .44, park = .62;
  const m1 = suave(tramo(b, 0, .14)), ext1 = suave(tramo(b, .14, .26)) * (1 - suave(tramo(b, .30, .40))), up = suave(tramo(b, .26, .30)), m2 = suave(tramo(b, .40, .60)), ext2 = suave(tramo(b, .60, .78)) * (1 - suave(tramo(b, .84, .96)));
  const ax = b < .40 ? lerp(park, xS, m1) : lerp(xS, xR, m2), ay = b < .40 ? lerp(.5, yS + .03, m1) + up * .04 : lerp(yS + .07, yRb, m2);
  P.apilador.position.x = ax; P.carro.position.y = ay; P.horquilla.position.z = b < .40 ? -.62 * ext1 : .46 * ext2;
  const pk = P.packs[0].g; if (b >= .26 && b < .84) { pk.position.set(ax, ay - .03, G.rielZ + P.horquilla.position.z); pk.visible = true; } else if (b >= .84) pk.visible = false; else { pk.position.copy(pk.userData.base); pk.visible = true; }
  const cn = suave(s.conector ?? 0); P.contactoSup.position.y = cn * .12; P.tijera.scale.y = 1 + cn * 3.2;
  const luz = s.luz !== false; P.luz.emissiveIntensity = luz ? .9 : 0; P.foco.emissiveIntensity = luz ? 1.4 : 0;
  P.leds.forEach(m => aplicaLed(m, s.led || 'ok', t, s.pulso || 0));
  if (P.corzo) { try { C.animateG4(P.corzo, t, {tapa: {alza: s.tapa || 0}}); } catch (e) {  } }
 }
 const RF = {
  uhf: 'Lectura del collar UHF a pocos metros.', lf: 'Lectura del crotal oficial muy cerca de la antena.', lora: 'Radio de largo alcance con la base.',
  uwb: 'Baliza de posición de corto alcance.', gnss: 'Posición por satélite de precisión.', fid: 'Marca visual de referencia para el dron y el robot.'
 };
 const arcoElipse = (A, B, f0, f1, n = 200) => { let s = 0; for (let i = 0; i < n; i++) { const f = lerp(f0, f1, (i + .5) / n); s += Math.hypot(A * Math.sin(f), B * Math.cos(f)) * (f1 - f0) / n; } return s; };
 const areaPielBox = () => 2 * 2.96 * arcoElipse(BOX.Ao, BOX.Bo, .42, 1.50);
 const CAT = [
  {id: 'prc2_poste', nombre: 'Referenciador de paso · poste', familia: 'Referenciadores', descripcion: 'Poste junto al paso que lee los collares y crotales al pasar y sirve de referencia de posición al dron y al robot.', ficha: {}},
  {id: 'prc2_portico', nombre: 'Referenciador de paso · pórtico', familia: 'Referenciadores', descripcion: 'Pórtico para porteras y pasos de maquinaria con lectura a ambos lados.', ficha: {}},
  {id: 'ant_paso', nombre: 'Antena de paso · umbral y poste de portera', familia: 'Antenas integradas', descripcion: 'Lectura discreta integrada en el suelo del paso y en el poste de la portera.', ficha: {}},
  {id: 'ant_piedra', nombre: 'Antena «piedra» de muro', familia: 'Antenas integradas', descripcion: 'Lector con aspecto de piedra para muros y cierres tradicionales.', ficha: {}},
  {id: 'ant_totem', nombre: 'Tótem señalizador', familia: 'Antenas integradas', descripcion: 'Señal visible del paso con lector y luz de estado.', ficha: {}},
  {id: 'ant_bebedero', nombre: 'Bebedero lector', familia: 'Antenas integradas', descripcion: 'Bebedero que reconoce a cada animal al beber y vigila el nivel del agua.', ficha: {}},
  {id: 'box_pastor', nombre: 'Base del dron (box)', familia: 'Estaciones', descripcion: 'Casa del Pastor aéreo: se abre para despegar y aterrizar, le centra y le carga.', ficha: {}},
  {id: 'garaje_corzo', nombre: 'Garaje del robot', familia: 'Estaciones', descripcion: 'Casa del Corzo: puerta automática y carga al entrar.', ficha: {}}
 ];
 C.INFRA_G4 = CAT;
 C.INFRA_G4_CALC = {balance, holguraBox, secuenciaBox, triangulos: o => triangulos(o), BOX, GAR, RF, arcoElipse, areaPielBox};
 const CONS = {prc2_poste: prc2Poste, prc2_portico: prc2Portico, ant_paso: antPaso, ant_piedra: antPiedra, ant_totem: antTotem, ant_bebedero: antBebedero, box_pastor: boxPastor, garaje_corzo: garajeCorzo};
 C.buildInfraG4 = function (id, opts = {}) {
  T = W.THREE; if (!T) throw new Error('infra_g4: THREE no disponible'); const f = CONS[id]; if (!f) throw new Error('Infraestructura desconocida: ' + id);
  const r = f(opts), g = r.g; g.name = 'Infra ' + id; const tri = triangulos(g);
  if (id === 'box_pastor' && opts.dron) { const d = vehiculo('hexa_agricola'); if (d) { d.position.set(0, BOX.Yp, 0); g.add(d); r.P.dron = d; } }
  if (id === 'garaje_corzo' && opts.corzo) { const d = vehiculo('corzo_r3'); if (d) { d.position.set(GAR.robotX, -.0075, GAR.bahiaZ); g.add(d); r.P.corzo = d; } }
  const cat = CAT.find(c => c.id === id);
  g.userData.infra = {id, nombre: cat && cat.nombre, partes: r.P, estado: {}, tri, dims: r.dims};
  C.animateInfraG4(g, 0, opts.estado || {}); return g;
 };
 C.animateInfraG4 = function (g, t = 0, s = {}) {
  const u = g && g.userData && g.userData.infra; if (!u || !T) return; const e = u.estado = Object.assign({}, u.estado, s);
  if (u.id === 'box_pastor') animBox(u.partes, t, e); else if (u.id === 'garaje_corzo') animGar(u.partes, t, e); else animLeds(u.partes, t, e);
 };
})();
