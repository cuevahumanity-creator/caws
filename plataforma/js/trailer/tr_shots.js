'use strict';
(() => {
 const D = TR.Dir = {}, V3 = THREE.Vector3, E = TR.ease, rng = TR.range, sat = TR.sat, lerp = TR.lerp;
 let W, P, HUD, F, S, K;
 const cam = D.cam = new THREE.PerspectiveCamera(40, 16 / 9, .25, 80000);
 D.LENGTH = 139;
 D.chapters = [];

 const lens = (mm, c = cam) => { const hf = 2 * Math.atan(18 / mm); c.fov = 2 * Math.atan(Math.tan(hf / 2) / c.aspect) * 180 / Math.PI; c.updateProjectionMatrix(); };
 const above = (p, clr = 1.5) => { const h = TR.h(p.x, p.z) + clr; if (p.y < h) p.y = h; return p; };
 const look = (p, tgt, roll = 0, c = cam) => { c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(tgt); if (roll) c.rotateZ(roll); if (c === cam) { const n = C.clamp(p.distanceTo(tgt) * .006, .12, 4); if (Math.abs(c.near - n) > 1e-3) { c.near = n; c.far = 60000; c.updateProjectionMatrix(); } } };
 const shake = (t, k, c = cam) => { if (!k) return; c.rotateX(TR.fbm(t * .9, 3.1, 3) * k * .02); c.rotateY(TR.fbm(t * .8, 7.7, 3) * k * .02); c.rotateZ(TR.fbm(t * .5, 1.3, 2) * k * .01); };
 const hdgX = (dx, dz) => Math.atan2(-dz, dx);
 const azOf = (vx, vz) => Math.atan2(vx, -vz) * 180 / Math.PI;
 const pickCam = (c, dist, hgt, pref = 0, spread = Math.PI, clr = 1.2) => { let best = null; for (let k = 0; k < 24; k++) { const a = pref + (k / 23 - .5) * 2 * spread, p = new V3(c.x + Math.cos(a) * dist, 0, c.z + Math.sin(a) * dist); p.y = TR.h(p.x, p.z) + hgt;
   let pen = Math.abs(a - pref) * .3; for (let i = 1; i < 12; i++) { const u = i / 12, x = p.x + (c.x - p.x) * u, z = p.z + (c.z - p.z) * u, y = p.y + (c.y + 1 - p.y) * u; if (TR.h(x, z) + clr > y) pen += 3; if ((W.bldRects || []).some(b => x > b[0] - 3 && x < b[2] + 3 && z > b[1] - 3 && z < b[3] + 3)) pen += 5; }
   if ((W.bldRects || []).some(b => p.x > b[0] - 8 && p.x < b[2] + 8 && p.z > b[1] - 8 && p.z < b[3] + 8)) pen += 8; if (!best || pen < best.pen) best = {p, a, pen}; } return best; };
 D.lens = lens; D.look = look;
 let lastEnv = null;
 const env = (o, forceEnv) => { const el = o.el * Math.PI / 180, az = o.az * Math.PI / 180, st = o.storm || 0;
  const dir = TR.FX.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize(), se = Math.sin(el);
  const sc = W.sunColor(se), k = TR.smooth((o.el + 2) / 8) * (1 - .78 * st); W.sun.color.copy(sc); W.sun.intensity = 2.7 * k;
  const hor = W.horizon(se, st); TR.FX.uFogCol.value.copy(hor).multiplyScalar((.3 + .14 * TR.smooth(o.el / 30)) * (1 - .55 * st)); TR.FX.uSunFog.value.copy(sc).multiplyScalar((.55 + .45 * TR.smooth((10 - o.el) / 10)) * (1 - .8 * st) * TR.smooth((o.el + 4) / 5));
  TR.FX.uSunCol.value.copy(sc).multiplyScalar(W.sun.intensity / 3); TR.FX.uAmb.value.copy(hor).multiplyScalar(.45);
  W.hemi.color.copy(hor).lerp(new THREE.Color(.55, .6, .55), .5); W.hemi.groundColor.setRGB(.09, .1, .05); W.hemi.intensity = .5 * (1 - .5 * st);
  TR.FX.uFogDens.value = o.fog ?? .0002; TR.FX.uFogFall.value = o.fall ?? .0035; TR.FX.uFogBase.value = (o.fogBase ?? 220) - TR.zb; TR.FX.uHaze.value = o.haze ?? .00002;
  W.skyU.uCover.value = o.cover ?? .35; W.skyU.uStorm.value = st; W.mistU.uMist.value = o.mist || 0; W.terrainU.uWet.value = o.wet || 0; W.windK.value = o.wind || 0;
  const key = [dir.x.toFixed(2), dir.y.toFixed(2), dir.z.toFixed(2), st.toFixed(1), (o.cover ?? .35).toFixed(1)].join();
  if (forceEnv || key !== lastEnv) { lastEnv = key; W.updateEnv(); } };
 const shadowAt = (c, size) => { const d = TR.FX.uSunDir.value; W.sun.target.position.copy(c); W.sun.position.copy(c).addScaledVector(d, 1800); const s = W.sun.shadow.camera; s.left = s.bottom = -size; s.right = s.top = size; s.near = 10; s.far = 4000; s.updateProjectionMatrix(); };
 const post = o => Object.assign(P, {exposure: 1, bloom: .6, bloomThr: 2.6, god: 0, streak: .15, flare: .12, vignette: .55, grain: .04, ca: .6, fade: 0, flash: 0, sat: 1.1, contrast: 1.07, lift: [0, 0, 0], gain: [1, 1, 1], shTint: [-.006, .002, .01], hiTint: [.02, .006, -.016], thermal: 0, scan: 0, sunOn: 0, sunUV: [-9, -9], dof: 0, dofC: [.5, .5], dofR: .14}, o);
 const proj = p => HUD.project(p, D.renderCam || cam);

 const KC = '#f2e4c4', KG = '#cfe6a8', KT = '#f3a98c', KS = '#b4daf3', KY = '#f2cf7e';

 const PCARD = (name, side, wf, ta, tb, t, data = {}, o = {}) => { const Cd = TR.Cards; if (!Cd || !Cd[name]) return; const k = TR.pulse(t, ta, tb, .45); if (k <= 0) return;
  const pic = HUD.pic, asp = (Cd.paperMeta && Cd.paperMeta[name]) || 1.4; let w = pic.w * wf, h = w / asp; const hm = pic.h * (o.hMax || .84); if (h > hm) { h = hm; w = h * asp; }
  const x = o.x != null ? pic.x + pic.w * o.x : side === 'left' ? pic.x + pic.w * .04 : pic.x + pic.w * .96 - w, y = pic.y + (o.y != null ? o.y * pic.h : (pic.h - h) / 2);
  Cd[name](x, y, w, h, k, t, Object.assign({t0: ta + .1}, data)); };

 let packets = []; D.packets = list => packets = list;
 const updPackets = t => { const g = F.packets.geometry, pa = g.attributes.position.array, ca = g.attributes.aC.array, sa = g.attributes.aS.array; let n = 0;
  for (const p of packets) { if (n >= F.NP) break; const u = (t - p.t0) / p.dur; if (u < 0 || u > 1) continue; const a = typeof p.a === 'function' ? p.a(t) : p.a, b = typeof p.b === 'function' ? p.b(t) : p.b;
   const e = E.inOut(u), x = a.x + (b.x - a.x) * e, z = a.z + (b.z - a.z) * e, y = a.y + (b.y - a.y) * e + Math.sin(Math.PI * e) * (p.arc ?? a.distanceTo(b) * .15);
   pa[n * 3] = x; pa[n * 3 + 1] = y; pa[n * 3 + 2] = z; ca.set(p.col || [.3, 2.2, 2.6], n * 3); sa[n] = (p.size || 1.2) * (p.flat ? 1 : u < .1 ? u / .1 : u > .9 ? (1 - u) / .1 : 1); n++; }
  for (let i = n; i < F.NP; i++) sa[i] = 0; g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = g.attributes.aS.needsUpdate = true; F.packets.visible = n > 0; };

 const dotsFor = (cows, t0, dur, o = {}) => cows.flatMap(c => { const pf = () => c.pos; const h = {a: pf, b: pf, t0, dur, col: o.halo || [.12, .42, .22], size: o.hs || 120, arc: 0, flat: 1, cow: c}, k = {a: pf, b: pf, t0, dur, col: o.core || [2.3, 2.2, 1.7], size: o.cs || 16, arc: 0, flat: 1, cow: c}; return [h, k]; });
 const parkDrone = () => { W.drone.visible = true; W.setDrone(new V3(S.cap.x, W.padY - W.droneBottom, S.cap.z), 0, 0, 0); };
 const corzoAt = (p, hdg, t, v) => { const c = W.corzo, m = c.userData.model;
  if (W.g4 && m && m.userData.g4) { const Pz = C.G4.poseCorzo((x, z) => TR.h(x, z), p.x, p.z, hdg, {nivelar: true}); c.position.set(p.x, Pz.y, p.z); c.rotation.set(-Pz.roll, hdg, Pz.pitch, 'YZX');
   C.animateG4(m, t, {activa: true, rodillas: Pz.rodillas, dir: [0, 0, 0, 0], v, tapa: {alza: v > .1 ? 0 : .6, azimut: t * 30}}); return; }
  c.position.copy(p); c.rotation.set(0, hdg, 0); const n = TR.normal(p.x, p.z, 1.5), pend = Math.hypot(n.x, n.z) / n.y, ori = Math.atan2(-n.z, -n.x);
  if (c.userData.model) C.animateVehicle(c.userData.model, t, {v, rumbo: -hdg, inclinacion: {pendiente: pend, orientacion: ori}}); };

 const pulseRing = (o, t, i, k) => { const r = o.ring; if (!r) return; const ph = ((t * .7 + i * .29) % 1), dist = (D.renderCam || cam).position.distanceTo(o.top), sk = Math.min(6, Math.max(1, dist / 110));
  if (r.parent === o.g) { r.material.opacity = k * (1 - ph) * .9; r.scale.setScalar((1 + ph * 5) * sk); }
  else { r.visible = k > 0; r.position.set(o.top.x, TR.h(o.top.x, o.top.z) + .25, o.top.z); r.scale.setScalar((1.4 + ph * 6) * sk); r.material.uniforms.uOp.value = k * (1 - ph) * .85; } };

 const clipW = (c, out = new V3()) => { c.g.updateMatrixWorld(true); return c.head.localToWorld(out.copy(W.cowG.clipC)); };

 const lieDown = c => { const hd = c.g.rotation.y, sc = c.g.scale.x, th = 1.38, x = c.g.position.x, z = c.g.position.z; c.g.rotation.order = 'YXZ'; c.g.rotation.x = 0; c.g.rotation.z = th;
  c.g.position.set(x + 1.1 * sc * Math.sin(th) * Math.cos(hd), TR.h(x, z) + .17 * sc, z - 1.1 * sc * Math.sin(th) * Math.sin(hd)); c.legs.forEach(l => { l.rotation.x = l.userData.hind ? .25 : -.2; l.userData.knee.rotation.x = l.userData.hind ? -.3 : .3; }); c.head.rotation.x = -.35; c.head.rotation.y = .3; c.tail.rotation.z = 0; };

 const OUTC = new THREE.Color(.55, 1.7, .5);
 function reset() { D.scene = W.scene; D.renderCam = cam; Object.values(F).forEach(o => { if (o && o.isObject3D) o.visible = false; }); F.rings.forEach(r => r.visible = false); F.outlines.forEach(o => { o.visible = false; o.material.uniforms.uCol.value.copy(OUTC); }); F.links.forEach(o => o.visible = false); if (F.route) F.route.visible = false;
  packets = []; F.packets.visible = false; W.terrainU.uParcelGlow.value = 0; W.terrainU.uReveal.value = 1e9; W.terrainU.uSel.value.w = 0; W.skyU.uDark.value = 0; W.skyU.uFlash.value = 0;
  W.droneAntena = 0; W.droneAzimut = 0; TR.FX.uThermal.value = 0; W.grassU.uWashK.value = 0; W.cows.forEach(c => { c.script = null; c.g.visible = true; c.g.rotation.z = 0; }); if (W.escaped) W.escaped.g.visible = false;
  W.setRoof(0); if (W.boxState) Object.assign(W.boxState, {led: 'ok', carga: .92, cajon: 0}); parkDrone(); corzoAt(S.robotA, 0, 0, 0); W.corzo.visible = false;
  if (W.garage) C.animateInfraG4(W.garage, 0, {puerta: 1, luz: true});
  W.prc.forEach(o => { o.ring.material.opacity = 0; }); W.studioDrone && (W.studioDrone.visible = false); W.studioTruss && (W.studioTruss.visible = false); W.studioCorzo && (W.studioCorzo.visible = false);
  if (K) { K.points.forEach(o => { if (o.ring) o.ring.visible = false; }); K.shells.forEach(m => m.visible = false); if (K.trail) K.trail.mesh.visible = false; (K.orbitas || []).forEach(o => { o.ring.visible = false; }); }
  post({}); lens(35); }

 D.init = () => { W = TR.World; P = TR.Post.params; HUD = TR.HUD; F = W.fx; S = W.spots; K = W.campo || null;

  W.terrainU.uGlowCol.value.setRGB(.45, 1.0, .38); W.terrainU.uWireCol.value.setRGB(.32, .68, 1.0); F.outlines.forEach(o => o.material.uniforms.uCol.value.copy(OUTC));

  const camF = TR.G(S.herdA.x - 30, S.herdA.z + 6, 1.6); let best = {az: 95, el: 90}; for (let az = 55; az <= 135; az += 5) { const r = az * Math.PI / 180; let m = -90; for (let d = 30; d < 9000; d *= 1.08) { const x = camF.x + Math.sin(r) * d, z = camF.z - Math.cos(r) * d; m = Math.max(m, Math.atan2(TR.h(x, z) - camF.y, d) * 180 / Math.PI); } if (m < best.el) best = {az, el: m}; }
  D.finale = {cam: camF, az: best.az, el: Math.max(2.5, best.el + 3.2)};

  const herdA = W.cows.filter(c => c.ref.startsWith('39100A00700133'));
  const hc = K && K.hcow, hp = hc ? TR.G(hc.x0, hc.z0) : S.herdA.clone(), O1 = K && K.orbitas[0], O2 = K && K.orbitas[1], gwTop = O1 ? O1.top : S.cap.clone().add(new V3(0, 6, 0));
  const gDir = new V3(gwTop.x - hp.x, 0, gwTop.z - hp.z).normalize(), hHdg = Math.atan2(gDir.z, -gDir.x), gPerp = new V3(-gDir.z, 0, gDir.x);
  const calf = K && K.calf, calfP = hp.clone().addScaledVector(gPerp, 4.2).addScaledVector(gDir, 1.5), down = K && K.down, downP = hp.clone().addScaledVector(gPerp, -4.6).addScaledVector(gDir, -2.2);
  const holdHealth = (restless) => { if (hc) hc.script = () => ({x: hp.x, z: hp.z, sp: 0, hdg: hHdg}); if (down) down.script = () => ({x: downP.x, z: downP.z, sp: 0, hdg: hHdg + 1.2});
   if (calf) calf.script = restless ? t => { const u = Math.sin(t * .8); return {x: calfP.x + gPerp.x * u * 1.6, z: calfP.z + gPerp.z * u * 1.6, sp: .55 * Math.abs(Math.cos(t * .8)) + .2, hdg: Math.atan2(gPerp.x * Math.cos(t * .8), gPerp.z * Math.cos(t * .8))}; } : () => ({x: calfP.x, z: calfP.z, sp: 0, hdg: hHdg + .5}); };
  const PRN = {'39100A00700133': 'Cavillas', '39100A00700002': 'Castañera Pilón', '39100A00800191': 'El Cierro', '39100A00800262': 'Campo Galán', '39100A00700238': 'Cavillas de arriba'};
  const STAYS = [{n: 'Cavillas', d0: 1, d1: 8}, {n: 'Castañera Pilón', d0: 9, d1: 15}, {n: 'El Cierro', d0: 16, d1: 25}, {n: 'Campo Galán', d0: 26, d1: 30}];

  const PR = ['39100A00700133', '39100A00700238', '39100A00700002', '39100A00800191', '39100A00800262'].map(ref => ({ref, p: TR.parcela(ref), n: PRN[ref]})).filter(o => o.p);
  PR.forEach(o => { const r = o.p.rings[0]; o.cx = r.reduce((a, q) => a + q[0], 0) / r.length; o.cz = r.reduce((a, q) => a + q[1], 0) / r.length; o.cows = W.cows.filter(c => c !== W.escaped && c.ref === o.p.ref); o.oi = TR.parcelas.indexOf(o.p); });
  const prB = PR.find(o => o.ref === '39100A00800191'); let outP = S.escape.clone();
  if (prB) { const r = prB.p.rings[0]; let bi = 0, bd = 1e9; r.forEach(([x, z], i) => { const d = Math.hypot(x - S.herdB.x, z - S.herdB.z); if (d < bd) { bd = d; bi = i; } });
   const [ex, ez] = r[bi]; let dx = ex - prB.cx, dz = ez - prB.cz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; let found = null;
   for (const rot of [0, .25, -.25, .5, -.5, .8, -.8]) for (const d of [90, 110, 70, 130]) { const ca = Math.cos(rot), sa = Math.sin(rot), ux = dx * ca - dz * sa, uz = dx * sa + dz * ca, x = ex + ux * d, z = ez + uz * d;
     if (!found && !TR.parcelas.some(p => TR.inParcela(x, z, p)) && !(W.bldRects || []).some(b => x > b[0] - 6 && x < b[2] + 6 && z > b[1] - 6 && z < b[3] + 6) && TR.normal(x, z, 4).y > .9) found = TR.G(x, z); }
   if (found) outP = found; }

  const PRN4 = PR.filter(o => o.ref !== '39100A00700238'), mapC = PRN4.length ? new V3((Math.min(...PRN4.map(o => o.cx)) + Math.max(...PRN4.map(o => o.cx))) / 2, 0, (Math.min(...PRN4.map(o => o.cz)) + Math.max(...PRN4.map(o => o.cz))) / 2) : S.herdA.clone();
  const appParcels = PR.map(o => ({ring: o.p.rings[0], n: o.cows.length + (o === prB ? 1 : 0), short: {Cavillas: 'Cavillas', 'Cavillas de arriba': 'C. de arriba', 'Castañera Pilón': 'Castañera', 'El Cierro': 'El Cierro', 'Campo Galán': 'C. Galán'}[o.n] || o.n}));
  const nAll = appParcels.reduce((a, o) => a + o.n, 0), appGrazed = appParcels.filter(o => o.n);
  const tc = new V3(), cw = new V3();

  D.shots = [
   {id: 'negro', name: 'Apertura', t0: 0, t1: 4, setup() { post({fade: 1}); env({el: 3, az: 100, cover: .35, fog: .0007, fogBase: 200, fall: .006, mist: 1}); look(new V3(-1100, 400, 700), new V3(0, 0, 0)); },
    update(lt, t) { P.fade = 1; HUD.kicker('43°15′ N · 3°54′ O', t, .5, 3.85, {y: .46, size: 20, color: 'rgba(242,228,196,.8)', line: false});
     HUD.title('VILLAFUFRE · CANTABRIA', t, 1.1, 3.9, {size: 30, y: .53, w: 500, track: .55, color: '#efe6d3', style: 'blur', stagger: .04}); }},

   {id: 'amanecer', name: 'Amanecer', t0: 4, t1: 13, setup() { env({el: 2.6, az: 100, cover: .35, fog: .0007, fogBase: 200, fall: .006, haze: .00004, mist: 1, wind: .2}, true); post({god: .7, flare: .45, streak: .45, exposure: 1.05, gain: [1.06, 1, .9], bloom: 1.1});
     this.c = TR.path([[-1250, 0, 820], [-860, 0, 430], [-470, 0, 90], [-150, 0, -160], [60, 0, -330]].map(([x, , z], i) => new V3(x, TR.h(x, z) + [70, 85, 100, 125, 150][i], z))); },
    update(lt, t) { const u = E.inOutSine(lt / 9) * .5, p = TR.at(this.c, u), a = TR.at(this.c, Math.min(1, u + .12)); const tgt = a.clone(); tgt.y -= 70; above(p, 25);
     env({el: 2.6 + lt * .25, az: 100, cover: .35, fog: .0007, fogBase: 200, fall: .006, haze: .00004, mist: 1, wind: .2}); look(p, tgt, -.05 + Math.sin(lt * .3) * .03); shake(t, .5); lens(28); shadowAt(a, 500);
     P.fade = 1 - E.inOut((lt - .1) / 1.4);
     HUD.title('Cada mañana, alguien sube a mirar el ganado.', t, 6.4, 12.75, {size: 44, y: .8, w: 500, track: .03, stagger: .022}); }},

   {id: 'finca', name: 'Tu ganado', t0: 13, t1: 21, setup() { env({el: 30, az: 140, cover: .25, fog: .00018, haze: .00004}, true); post({bloom: .8, streak: .3, flare: .12, exposure: .85, sat: 1.15});
     W.terrainU.uRevealC.value.set(80, -150); F.outlines.forEach(o => { o.visible = true; o.material.uniforms.uOp.value = 1; }); },
    update(lt, t) { const R = lerp(0, 3400, E.inOut((lt - 2.3) / 4.8)); W.terrainU.uReveal.value = lt > 7.4 ? 1e9 : R; W.terrainU.uWireGain.value = 1; W.skyU.uDark.value = 1 - TR.smooth((R - 300) / 2200);
     W.terrainU.uParcelGlow.value = .3 + .7 * TR.smooth((lt - .8) / 1.4) * (lt < 6.4 ? 1 : 1 - (lt - 6.4) / 1.6);
     F.outlines.forEach((o, i) => { o.material.uniforms.uProg.value = E.inOut((lt - .6 - i * .22) / 2.2); o.material.uniforms.uOp.value = 1 - .6 * TR.smooth((lt - 6.6) / 1.4); });
     const c = new V3(80, 0, -150), a = lerp(-2.25, -1.6, E.inOutSine(lt / 8)), r = lerp(1250, 1000, E.inOutSine(lt / 8)), p = new V3(c.x + Math.cos(a) * r, lerp(780, 620, lt / 8), c.z + Math.sin(a) * r);
     look(above(p, 200), new V3(c.x, -40, c.z)); lens(32); shadowAt(new V3(c.x, 0, c.z), 1300); P.flash = Math.exp(-lt * 5) * .6;
     HUD.title('Tu ganado, a la vista.', t, 15.6, 20.85, {size: 64, y: .79, w: 400, track: .05, stagger: .03, style: 'blur'});
     HUD.kicker('Dónde está, cómo está y por dónde ha pastado', t, 16.3, 20.85, {y: .885, size: 19, color: KC}); }},

   {id: 'clip', name: 'El clip', t0: 21, t1: 30, setup() { const cc = K.clipCow; this.cc = cc; const p0 = TR.G(cc.x0, cc.z0); this.p0 = p0;
     this.hdg = hHdg + 2.2; cc.script = () => ({x: p0.x, z: p0.z, sp: 0, hdg: this.hdg}); this.fw = new V3(Math.sin(this.hdg), 0, Math.cos(this.hdg)); this.side = new V3(Math.cos(this.hdg), 0, -Math.sin(this.hdg));
     const sd = this.fw.clone().multiplyScalar(.55).add(this.side).normalize(); env({el: 22, az: azOf(sd.x, sd.z) + 20, cover: .3, fog: .0004, mist: .12, wind: .15}, true);
     post({bloom: .75, bloomThr: 2.2, streak: .1, flare: .03, exposure: .92, gain: [1.04, 1, .95], vignette: .62});
     W.cows.forEach(c => { if (c !== cc && Math.hypot(c.x0 - p0.x, c.z0 - p0.z) < 3.5) c.g.visible = false; });
     const cp = () => clipW(cc, new V3()); this.cp = cp; const list = []; for (let k = 0; k < 6; k++) list.push({a: cp, b: gwTop, t0: 21 + 5.4 + k * .45, dur: 2.2, col: [.6, 2.4, 1.0], size: 1.4, arc: 18}); D.packets(list); },
    update(lt, t) { const cc = this.cc; cc.head.rotation.x = .12 + Math.sin(t * .9) * .015; cc.head.rotation.y = .1 + Math.sin(t * .37) * .03; cc.tail.rotation.z = Math.sin(t * 1.7) * .25;
     const c = clipW(cc, cw), pull = E.inOut((lt - 4.1) / 4.6), local = W.cowG.clipC.clone().add(new V3(Math.sin(.42) * (.5 - lt * .02), -.035, Math.cos(.42) * (.5 - lt * .02))); cc.g.updateMatrixWorld(true);
     const near = cc.head.localToWorld(local), far = this.p0.clone().addScaledVector(this.side, 7.2).addScaledVector(this.fw, 2.2); far.y = TR.h(far.x, far.z) + 1.9;
     const p = near.clone().lerp(far, pull), tg = c.clone().lerp(this.p0.clone().add(new V3(0, 1.2, 0)).addScaledVector(this.fw, .4), E.inOut(sat((pull - .35) / .65)));
     { const fwd = tg.clone().sub(p).normalize(), rt = new V3().crossVectors(fwd, new V3(0, 1, 0)).normalize(); tg.addScaledVector(rt, -p.distanceTo(tg) * .13 * (1 - pull)); }
     look(p, tg); if (pull < .6) { cam.near = .03; cam.updateProjectionMatrix(); } lens(lerp(52 + lt * 1.2, 40, pull)); shake(t, .08 + .2 * pull); shadowAt(c, lerp(1.2, 14, pull));
     const pc = proj(c); P.dof = .95 * (1 - E.inOut((lt - 3.6) / 1.6)); P.dofC = [pc.x / Math.max(1, innerWidth), 1 - pc.y / Math.max(1, innerHeight)]; P.dofR = .1;

     const em = lt - 3.6, fl = em > 0 && em < .25 ? 1 : 0, bl = (t * 1.1 % 1) < .12 ? .7 : .08; K.led.material.color.setRGB(.2, 5, 1.6).multiplyScalar(Math.max(fl * 2.2, bl));

     F.rings.slice(0, 4).forEach((m, i) => { const age = em - i * .45; if (age < 0) { m.visible = false; return; } const ph = (age % 1.8) / 1.8; m.visible = true; m.position.copy(c); m.quaternion.copy(cam.quaternion);
      m.scale.setScalar(.012 + Math.pow(ph, 1.3) * lerp(.22, 22, pull)); m.material.uniforms.uCol.value.setRGB(.5, 2.2, 1.0); m.material.uniforms.uOp.value = (1 - ph) * (1 - ph) * .9; });
     if (O1) pulseRing(O1, t, 0, TR.smooth((lt - 6.2) / .6));
     P.flash = em > 0 ? Math.exp(-em * 9) * .12 : 0;
     PCARD('clip', 'left', .42, 22.2, 29.85, t, {});
     HUD.title('Cada animal, con su clip.', t, 22.6, 26.2, {size: 48, y: .8, align: 'right', w: 500, track: .03, stagger: .022});
     HUD.kicker('Enganchado al crotal de la oreja', t, 23.2, 26.2, {y: .885, size: 19, align: 'right', color: KC, line: false});
     HUD.title('Y te cuenta cómo está, desde el prado.', t, 26.4, 29.85, {size: 42, y: .8, align: 'right', w: 500, track: .02, stagger: .02}); }},

   {id: 'orbita', name: 'La neurona Órbita', t0: 30, t1: 39, setup() { env({el: 24, az: 150, cover: .3, fog: .0003, haze: .00003, wind: .2}, true); post({bloom: .8, streak: .2, flare: .06, exposure: .9, sat: 1.1});
     if (!O1) return; const bb = (W.bldRects || []).map(b => ({b, d: Math.hypot((b[0] + b[2]) / 2 - O1.top.x, (b[1] + b[3]) / 2 - O1.top.z)})).sort((a, b) => a.d - b.d)[0];
     const away = bb ? new V3(O1.top.x - (bb.b[0] + bb.b[2]) / 2, 0, O1.top.z - (bb.b[1] + bb.b[3]) / 2).normalize() : new V3(0, 0, 1); this.away = away;
     const dH = new V3(S.herdA.x - O1.top.x, 0, S.herdA.z - O1.top.z).normalize(), pc = pickCam(O1.top.clone().setY(TR.h(O1.top.x, O1.top.z) + 3), 13, 2,  Math.atan2(dH.z, dH.x) + .35, .9, 1.2); this.a0 = pc.a;
     const r = TR.rng(31), list = []; W.cows.forEach(c => { if (c === W.escaped) return; const to = O2 && c.pos.distanceTo(O2.top) < c.pos.distanceTo(O1.top) ? O2 : O1;
      if (herdA.includes(c)) for (let k = 0; k < 3; k++) { const t0 = 30.2 + r() * 4.0; list.push({a: () => c.pos, b: O1.top, t0, dur: 1.5 + r() * .7, col: [.6, 2.4, 1.0], size: 1.1, arc: 6 + c.pos.distanceTo(O1.top) * .12}); }
      if (to === O2) for (let k = 0; k < 3; k++) { const t1 = 34.6 + r() * 3.9; list.push({a: () => c.pos, b: O2.top, t0: t1, dur: 1.5 + r() * .7, col: [.8, 3.2, 1.3], size: 3, arc: 8 + c.pos.distanceTo(O2.top) * .12}); } }); D.packets(list);
     if (O2) { this.dO = O1.top.clone().sub(O2.top).setY(0).normalize(); this.pO = new V3(-this.dO.z, 0, this.dO.x); const sd = TR.FX.uSunDir.value; if (this.pO.x * sd.x + this.pO.z * sd.z < 0) this.pO.negate(); } },
    update(lt, t) { if (!O1) return; const cut = lt >= 4.6;
     if (!cut) { const a = this.a0 - lt * .05, r = lerp(14, 11.5, E.inOutSine(lt / 4.6)), base = O1.top.clone().setY(TR.h(O1.top.x, O1.top.z)); const p = new V3(base.x + Math.cos(a) * r, base.y + lerp(1.7, 2.3, lt / 4.6), base.z + Math.sin(a) * r);
      const tg = base.clone().add(new V3(0, 3.3, 0)), fw = tg.clone().sub(p).setY(0).normalize(); tg.addScaledVector(new V3(-fw.z, 0, fw.x), r * .3); look(above(p, 1.2), tg); lens(26); shake(t, .2); shadowAt(base, 30); pulseRing(O1, t, 0, TR.smooth((lt - .5) / .6));
      HUD.tag(proj(O1.box), ['Neurona Órbita', 'en la nave'], TR.pulse(t, 31.0, 34.4, .3), {color: KG, dx: 90, dy: -40}); }
     else if (O2) { const u = E.inOutSine((lt - 4.6) / 4.4), b2 = O2.g.position, p = b2.clone().addScaledVector(this.dO, -lerp(21, 16, u)).addScaledVector(this.pO, lerp(9, 5, u)); p.y = TR.h(p.x, p.z) + lerp(4.2, 3.4, u);
      const tg = b2.clone().add(new V3(0, 3.0, 0)), fw = tg.clone().sub(p).setY(0).normalize(), rt = new V3(-fw.z, 0, fw.x); tg.addScaledVector(rt, p.distanceTo(tg) * .22);
      look(above(p, 2), tg); lens(30); shake(t, .18); shadowAt(b2, 40); pulseRing(O2, t, 1, 1);
      HUD.tag(proj(O2.box), ['Neurona Órbita solar', 'Castañera Pilón'], TR.pulse(t, 35.0, 38.7, .3), {color: KG, dx: -170, dy: -120}); }
     PCARD('orbita', 'right', .36, 30.6, 38.85, t, {});
     HUD.title('Una neurona lo escucha todo.', t, 30.8, 34.4, {size: 50, y: .8, align: 'left', w: 500, track: .03, stagger: .025});
     HUD.kicker('Recibe los clips de todo el rebaño', t, 31.4, 34.4, {y: .885, size: 19, align: 'left', color: KC, line: false});
     HUD.title('Y con placa solar, hasta el monte.', t, 35.0, 38.85, {size: 44, y: .8, align: 'left', w: 500, track: .03, stagger: .022}); }},

   {id: 'mapa', name: 'Localización y geocerca', t0: 39, t1: 48, setup() { env({el: 42, az: 170, cover: .25, fog: .00012, haze: .00003}, true); post({bloom: .7, streak: .12, flare: .04, exposure: .86, sat: 1.12});
     const esc = W.escaped; esc.g.visible = true; esc.script = () => ({x: outP.x, z: outP.z, sp: 0, hdg: .7}); esc.nombre = 'Tostada';
     F.outlines.forEach(o => { o.visible = false; }); PR.forEach(o => { const m = F.outlines[o.oi]; if (!m) return; m.visible = true; m.material.uniforms.uProg.value = 1; m.material.uniforms.uOp.value = .35; });
     this.dots = dotsFor(W.cows, 39, 9, {hs: 150, cs: 26, halo: [.16, .55, .3]}); this.esc = this.dots.filter(d => d.cow === esc); D.packets(this.dots);
     this.fz = prB ? new V3(lerp(prB.cx, outP.x, .45), 0, lerp(prB.cz, outP.z, .45)) : outP.clone(); this.fz.y = TR.h(this.fz.x, this.fz.z); this.mc = mapC.clone(); this.mc.y = TR.h(mapC.x, mapC.z); },
    update(lt, t) { const zi = E.inOut((lt - 4.2) / 2.6), c = this.mc.clone().add(new V3(90, 0, 0)).lerp(this.fz.clone().add(new V3(0, 0, 150)), zi), Dd = lerp(1600 - lt * 14, 560, zi), el = lerp(57, 52, zi) * Math.PI / 180;
     const p = new V3(c.x + Dd * Math.cos(el), c.y + Dd * Math.sin(el), c.z + lerp(60, 0, zi)); look(p, c); lens(28); shadowAt(c, Dd * .7);
     W.terrainU.uParcelGlow.value = lerp(.42, .25, zi); const alert = TR.smooth((lt - 5.0) / .4);
     PR.forEach(o => { const m = F.outlines[o.oi]; if (!m) return; const isB = o === prB; m.material.uniforms.uOp.value = isB ? lerp(.35, 1.0, zi) : lerp(.35, .12, zi);
      if (isB) m.material.uniforms.uCol.value.copy(OUTC).lerp(new THREE.Color(2.4, .75, .4), alert * (.55 + .45 * Math.sin(t * 6))); });
     const ek = alert; this.esc.forEach((d, i) => { d.col = i ? [lerp(2.3, 3.2, ek), lerp(2.2, .9, ek), lerp(1.7, .5, ek)] : [lerp(.16, .8, ek), lerp(.55, .18, ek), lerp(.3, .1, ek)]; });
     W.terrainU.uSel.value.set(outP.x, outP.z, 32 + Math.sin(t * 5) * 2, .5 * alert);
     PR.forEach((o, i) => { const k = TR.pulse(t, 39.8 + i * .25, 43.4, .3); if (k <= 0) return; const n = o.cows.length + (o === prB ? 1 : 0); HUD.tag(proj(TR.G(o.cx, o.cz, 3)), [o.n, n ? n + (n === 1 ? ' animal' : ' animales') : 'descansa'], k, {color: n ? KG : KY, dx: i % 2 ? 70 : -70, dy: -80}); });
     if (W.escaped) { const pe = proj(W.escaped.pos); HUD.reticle(pe, 24, rng(t, 44.0, 44.5), KT); HUD.tag(pe, [W.escaped.nombre, 'fuera de El Cierro'], TR.pulse(t, 44.2, 47.85, .3), {color: KT, dx: 70, dy: -70}); }
     PCARD('fuera', 'left', .38, 44.0, 47.85, t, {nombre: 'Tostada', ring: prB ? prB.p.rings[0] : [], out: [outP.x, outP.z], inside: prB ? prB.cows.map(c => [c.x0, c.z0]) : [], halo: 32, pradoN: 'El Cierro',
      donde: 'A unos 90 m, junto al camino', prado: `El Cierro · ${prB ? prB.cows.length : 6} de ${prB ? prB.cows.length + 1 : 7} dentro`});
     HUD.title('Sabes en qué prado está cada una.', t, 39.6, 43.6, {size: 46, y: .8, align: 'left', w: 500, track: .03, stagger: .022});
     HUD.kicker('Cada punto, un animal · el halo, su margen', t, 40.2, 43.6, {y: .885, size: 19, align: 'left', color: KC, line: false});
     HUD.title('Y si sale de su prado, te avisa.', t, 44.2, 47.85, {size: 44, y: .8, align: 'right', w: 500, track: .03, stagger: .022});
     HUD.kicker('Geocercas: los lindes de cada prado', t, 44.8, 47.85, {y: .885, size: 19, align: 'right', color: KC, line: false}); }},

   {id: 'agua', name: 'Agua y porteras', t0: 48, t1: 57, setup() { if (!K || !K.troughA) return; const tr = K.troughA, c = tr.g.position, v = tr.front.clone().multiplyScalar(-6.8).addScaledVector(tr.along, 3.8);
     this.v = v; this.c = c.clone(); env({el: 19, az: azOf(v.x, v.z) + 25, cover: .32, fog: .0004, mist: .1, wind: .2}, true); post({bloom: .6, streak: .12, flare: .04, exposure: .84, gain: [1.03, 1, .95]});
     const cs = herdA.filter(c2 => c2 !== hc && c2 !== calf && c2 !== down); this.dr = [cs[3], cs[6]].filter(Boolean); const hd = Math.atan2(-tr.front.x, -tr.front.z);
     this.dr.forEach((cw2, i) => { const q = c.clone().addScaledVector(tr.front, 2.25).addScaledVector(tr.along, i ? .85 : -.75); cw2.script = () => ({x: q.x, z: q.z, sp: 0, hdg: hd + (i ? .12 : -.1)}); });
     W.cows.forEach(cw2 => { if (!this.dr.includes(cw2) && Math.hypot(cw2.x0 - c.x, cw2.z0 - c.z) < 9) cw2.g.visible = false; });
     if (K.gate) { const gt = K.gate.top, pref = Math.atan2(S.herdA.z - gt.z, S.herdA.x - gt.x); this.gc = pickCam(gt, 8.5, 1.7, pref, 1.4, 1.2); this.gp = gt.clone(); } this.cut = -1; },
    update(lt, t) { if (!K || !K.troughA) return; const ci = lt < 4.6 ? 0 : 1;
     if (ci !== this.cut) { this.cut = ci; if (ci === 1 && this.gc) { const d = new V3(this.gc.p.x - this.gp.x, 0, this.gc.p.z - this.gp.z).normalize(); env({el: 21, az: azOf(d.x, d.z) + 30, cover: .3, fog: .0004, mist: .08, wind: .2}, true); } }
     if (ci === 0) { const tr = K.troughA, c = this.c, u = E.inOutSine(lt / 4.6), v = this.v.clone().multiplyScalar(lerp(1.06, .9, u)).addScaledVector(tr.along, lerp(-1, .6, u));
      const p = c.clone().add(v); p.y = TR.h(p.x, p.z) + 1.35; const fw = c.clone().sub(p).setY(0).normalize(), rt = new V3(-fw.z, 0, fw.x); look(above(p, 1), c.clone().add(new V3(0, .8, 0)).addScaledVector(tr.front, 1.4).addScaledVector(rt, .9)); lens(34); shake(t, .2); shadowAt(c, 14);
      this.dr.forEach((cw2, i) => { cw2.head.rotation.x = 1.05 + Math.sin(t * 1.4 + i) * .05; });
      { const ph = (t * .45) % 1, r = tr.ring; r.visible = true; r.position.set(c.x, TR.h(c.x, c.z) + .2, c.z).addScaledVector(tr.front, .4); r.scale.setScalar(1.2 + ph * 2.6); r.material.uniforms.uOp.value = (1 - ph) * .7; }
      const d0 = this.dr[0]; if (d0) { const pp = proj(d0.pos); HUD.reticle(pp, 22, rng(t, 49.4, 49.9), KS); HUD.tag(pp, [d0.nombre, 'ha bebido 5 veces hoy'], TR.pulse(t, 49.6, 52.45, .3), {color: KS, dx: -120, dy: -90}); } }
     else if (this.gc) { K.troughA.ring.visible = false; const g0 = this.gp, d = new V3(this.gc.p.x - g0.x, 0, this.gc.p.z - g0.z).normalize(), sd = new V3(-d.z, 0, d.x), u = E.inOutSine((lt - 4.6) / 4.4);
      const p = g0.clone().addScaledVector(d, lerp(8.5, 7.2, u)).addScaledVector(sd, lerp(-1.4, 1.4, u)); p.y = TR.h(p.x, p.z) + 1.7; look(above(p, 1.2), g0.clone().add(new V3(0, -.5, 0))); lens(32); shake(t, .2); shadowAt(g0, 14);
      if (K.gate.leaf) K.gate.leaf.rotation.y = (110 + Math.sin(t * 1.3) * 1.5) * Math.PI / 180;
      const pg = proj(g0); HUD.reticle(pg, 26, rng(t, 53.0, 53.5), KY); }
     PCARD('bebedero', 'right', .34, 48.5, 53.0, t, {rows: [{n: 'Cavillas', sub: 'Han bebido 38 veces', v: .86}, {n: 'Castañera Pilón', sub: 'Han bebido 21 veces', v: .71}, {n: 'El Cierro', sub: 'Sin caudal · revisa la boya', v: .18, low: true}], foot: 'Nivel de cada bebedero y cada visita, animal por animal.'});
     PCARD('portera', 'left', .36, 53.0, 56.85, t, {});
     HUD.title('Agua, siempre.', t, 48.4, 52.6, {size: 60, y: .8, align: 'left', w: 400, track: .05, style: 'blur', stagger: .04});
     HUD.kicker('Nivel y visitas en cada bebedero', t, 49.0, 52.6, {y: .885, size: 19, align: 'left', color: KC, line: false});
     HUD.title('Y las porteras, a la vista.', t, 53.3, 56.85, {size: 46, y: .8, align: 'right', w: 500, track: .03, stagger: .022}); }},

   {id: 'curva', name: 'Salud · la curva', t0: 57, t1: 65, setup() { holdHealth(false); const n = TR.normal(S.herdA.x, S.herdA.z, 12), b = pickCam(S.herdA, 34, 6, Math.atan2(n.z, n.x), Math.PI, 1.5);
     this.d = new V3(Math.cos(b.a), 0, Math.sin(b.a)); this.side = new V3(-this.d.z, 0, this.d.x); env({el: 24, az: azOf(this.d.x, this.d.z) + 30, cover: .3, fog: .0004, wind: .2}, true); post({bloom: .6, streak: .12, flare: .05, exposure: .92}); },
    update(lt, t) { if (down) lieDown(down); const c = S.herdA, sl = lerp(-5, 5, E.inOutSine(lt / 8)), p = c.clone().addScaledVector(this.d, 34).addScaledVector(this.side, sl); p.y = TR.h(p.x, p.z) + lerp(6.5, 5, E.inOutSine(lt / 8));
     const tg = c.clone().addScaledVector(this.side, sl * .5 - 9); tg.y = TR.h(tg.x, tg.z) + .6; look(above(p, 3), tg); lens(40); shake(t, .25); shadowAt(c, 60); W.grassU.uWind.value.set(.35, .15);
     PCARD('actividad', 'right', .5, 57.4, 64.85, t, {nombre: hc ? hc.nombre : 'Golondrina', dur: 6}, {hMax: .86});
     HUD.title('Movimiento y temperatura de cada animal.', t, 57.8, 61.3, {size: 34, y: .82, align: 'left', w: 500, track: .02, stagger: .018});
     HUD.title('Día y noche. Aprende lo normal en cada una.', t, 61.5, 64.85, {size: 34, y: .82, align: 'left', w: 500, track: .02, stagger: .018}); }},

   {id: 'aviso', name: 'Salud · avisos', t0: 65, t1: 72, setup() { holdHealth(true); env({el: 8, az: 250, cover: .35, fog: .0005, fogBase: 220, fall: .005, mist: .15, wind: .15}, true);
     post({bloom: .7, streak: .1, flare: 0, god: 0, exposure: .95, gain: [1.08, .99, .88]}); const az = 250 * Math.PI / 180; this.sun = new V3(Math.sin(az), 0, -Math.cos(az));
     W.cows.forEach(cw2 => { if (cw2 !== hc && cw2 !== calf && cw2 !== down && Math.hypot(cw2.x0 - hp.x, cw2.z0 - hp.z) < 8) cw2.g.visible = false; }); },
    update(lt, t) { if (down) lieDown(down); const mid = hp.clone().lerp(calfP, .3).lerp(downP, .25), u = E.inOutSine(lt / 7), sp = new V3(-this.sun.z, 0, this.sun.x), p = mid.clone().addScaledVector(this.sun, lerp(23, 19, u)).addScaledVector(sp, lerp(-3, 3, u)); p.y = TR.h(p.x, p.z) + 2.4;
     const tg = mid.clone().addScaledVector(sp, 2.8); tg.y = TR.h(tg.x, tg.z) - .6; look(above(p, 1), tg); lens(38); shake(t, .2); shadowAt(mid, 30);
     if (down) { const pd = proj(down.g.position.clone().add(new V3(0, .5, 0))); HUD.reticle(pd, 26, rng(t, 65.4, 65.9), KT); HUD.tag(pd, [down.nombre, 'animal caído · inmóvil'], TR.pulse(t, 65.6, 71.6, .3), {color: KT, dx: 30, dy: 80}); }
     if (hc) { const ph = proj(hc.pos); HUD.reticle(ph, 22, rng(t, 66.3, 66.8), KY); HUD.tag(ph, [hc.nombre, 'actividad baja'], TR.pulse(t, 66.5, 71.6, .3), {color: KY, dx: -70, dy: 66}); }
     if (calf) { const pc = proj(calf.pos); HUD.reticle(pc, 22, rng(t, 67.2, 67.7), KS); HUD.tag(pc, [calf.nombre, 'parto próximo'], TR.pulse(t, 67.4, 71.6, .3), {color: KS, dx: 60, dy: -70}); }
     PCARD('aviso', 'left', .36, 65.5, 71.85, t, {title: 'Tres avisos', rows: [[down ? down.nombre : 'Marquesa', 'Animal caído', 'Inmóvil desde las 6:20', TR.Cards.PAL.teja, true], [hc ? hc.nombre : 'Golondrina', 'Actividad baja', 'Desde ayer por la tarde', TR.Cards.PAL.sol], [calf ? calf.nombre : 'Garbosa', 'Parto próximo', 'Inquieta, se aparta del grupo', TR.Cards.PAL.cielo]]});
     HUD.title('Antes de que lo veas.', t, 66.0, 71.85, {size: 62, y: .78, align: 'right', w: 400, track: .04, style: 'blur', stagger: .04});
     HUD.kicker('Caída · actividad baja · parto', t, 66.7, 71.85, {y: .87, size: 20, align: 'right', color: KT, line: false}); }},

   {id: 'bajas', name: 'Menos bajas', t0: 72, t1: 78, setup() { holdHealth(false); env({el: 6, az: 250, cover: .35, fog: .0005, fogBase: 220, fall: .005, mist: .2, wind: .15}, true);
     post({bloom: .6, streak: .08, flare: 0, god: 0, exposure: .95, gain: [1.08, .99, .88], vignette: .62}); const az = 250 * Math.PI / 180; this.sun = new V3(Math.sin(az), 0, -Math.cos(az)); },
    update(lt, t) { if (down) lieDown(down); const c = S.herdA, u = E.inOutSine(lt / 6), p = c.clone().addScaledVector(this.sun, 58).addScaledVector(new V3(-this.sun.z, 0, this.sun.x), lerp(-8, 6, u)); p.y = TR.h(p.x, p.z) + lerp(5, 18, u);
     const tg = c.clone().addScaledVector(this.sun, -60); tg.y = TR.h(tg.x, tg.z) - 4; look(above(p, 3), tg); lens(30); shake(t, .2); shadowAt(c, 90);
     PCARD('bajas', 'right', .36, 72.4, 77.85, t, {});
     HUD.title('Menos bajas.', t, 73.2, 77.85, {size: 68, y: .76, align: 'left', w: 400, track: .05, style: 'blur', stagger: .05});
     HUD.kicker('Porque llegas a tiempo', t, 73.8, 77.85, {y: .86, size: 20, align: 'left', color: KC, line: false}); }},

   {id: 'rastro', name: 'El rastro', t0: 78, t1: 87, setup() { env({el: 38, az: 165, cover: .28, fog: .00016, haze: .00003}, true); post({bloom: .75, streak: .2, flare: .06, exposure: .88, sat: 1.12});
     if (K && K.trail) { K.trail.mesh.visible = true; K.trail.mat.uniforms.uOp.value = 1; }
     const cs = STAYS.map((s0, i) => K && K.trail ? K.trail.marks[i].c : [0, 0]); this.c = new V3(cs.reduce((a, q) => a + q[0], 0) / cs.length, 0, cs.reduce((a, q) => a + q[1], 0) / cs.length); this.c.y = TR.h(this.c.x, this.c.z);
     const az = 165 * Math.PI / 180; this.sun = new V3(Math.sin(az), 0, -Math.cos(az));
     this.head = new V3(); D.packets([{a: () => this.head, b: () => this.head, t0: 78, dur: 9, col: [3, 2, .7], size: 40, arc: 0, flat: 1}]); },
    update(lt, t) { const day = 1 + 29 * sat((lt - .6) / 7.6); W.terrainU.uParcelGlow.value = .22; W.skyU.uCloudSpeed.value = t + lt * 60;
     if (K && K.trail) { const u = K.trail.uOfDay(day); K.trail.mat.uniforms.uProg.value = u; this.head.copy(K.trail.curve.getPointAt(Math.min(.999, u))).add(new V3(0, 2, 0)); }
     const a = lerp(-.12, .12, E.inOutSine(lt / 9)), dir = this.sun.clone().applyAxisAngle(new V3(0, 1, 0), a), p = this.c.clone().addScaledVector(dir, lerp(1600, 1420, E.inOutSine(lt / 9))); p.y = this.c.y + lerp(1350, 1180, E.inOutSine(lt / 9));
     const rt = new V3(dir.z, 0, -dir.x); look(p, this.c.clone().addScaledVector(rt, -380).add(new V3(0, -60, 0))); lens(30); shadowAt(this.c, 1400);
     if (K && K.trail) K.trail.marks.forEach((m, i) => { const k = sat((day - m.d0) / 1.2) * (1 - TR.smooth((lt - 8.4) / .5)); if (k <= 0) return; const n = Math.floor(Math.min(day, m.d1)) - m.d0 + 1;
      HUD.tag(proj(TR.G(m.c[0], m.c[1], 5)), [PRN[m.ref] || '', n + (n === 1 ? ' día' : ' días')], k, {color: KG, dx: 74, dy: i % 2 ? 56 : -60}); });
     HUD.kicker(`Día ${Math.floor(day)} · octubre`, t, 78.3, 86.85, {y: .1, size: 24, line: false, color: '#fff'});
     PCARD('estancias', 'left', .36, 79.0, 86.85, t, {day, rows: STAYS, mes: 'octubre'});
     HUD.title('Dónde ha estado, cada día.', t, 79.3, 83.0, {size: 44, y: .82, align: 'right', w: 500, track: .03, stagger: .022});
     HUD.title('Y cuánto ha pastado en cada prado.', t, 83.2, 86.85, {size: 42, y: .82, align: 'right', w: 500, track: .02, stagger: .02}); }},

   {id: 'certificado', name: 'El certificado', t0: 87, t1: 96, setup() { const c = S.herdA, n = TR.normal(c.x, c.z, 12), pref = Math.atan2(n.z, n.x) + 2.4; const b = pickCam(c, 38, 7, pref, 1.2, 1.5);
     this.d = new V3(Math.cos(b.a), 0, Math.sin(b.a)); this.side = new V3(-this.d.z, 0, this.d.x); env({el: 26, az: azOf(this.d.x, this.d.z) + 25, cover: .3, fog: .0005, fogBase: 220, fall: .005, mist: .1, wind: .3}, true);
     post({god: 0, flare: .05, streak: .12, gain: [1.04, 1, .94], exposure: .95}); },
    update(lt, t) { const c = S.herdA, sl = lerp(-6, 6, E.inOutSine(lt / 9)); const p = c.clone().addScaledVector(this.d, 38).addScaledVector(this.side, sl); p.y = TR.h(p.x, p.z) + lerp(7, 5.5, E.inOutSine(lt / 9));
     const tg = c.clone().addScaledVector(this.side, sl * .55 + 9); tg.y = TR.h(tg.x, tg.z) + .6; look(above(p, 3), tg); shake(t, .3); lens(42); shadowAt(c, 70); W.grassU.uWind.value.set(.35, .15);
     PCARD('certificado', 'right', .34, 87.4, 95.85, t, {dur: 4.2, lote: 'Lote de casa · 40 animales', rows: [['Explotación', 'Villafufre (Cantabria)'], ['Periodo', '1 al 30 de octubre de 2026'], ['Días de pastoreo', '30 días · 4 prados'], ['Prados', 'Cavillas · Castañera Pilón · El Cierro · Campo Galán'], ['Registro', 'Cada día, prado por prado, con el clip de cada animal']]}, {hMax: .9});
     HUD.title('La prueba, para Sanidad e inspección.', t, 88.3, 92.0, {size: 40, y: .82, align: 'left', w: 500, track: .02, stagger: .02});
     HUD.title('Con un código para comprobarlo.', t, 92.2, 95.85, {size: 40, y: .82, align: 'left', w: 500, track: .02, stagger: .02}); }},

   {id: 'app', name: 'La app', t0: 96, t1: 103, setup() { const c = S.herdA, n = TR.normal(c.x, c.z, 12), b = pickCam(c, 30, 3.2, Math.atan2(n.z, n.x) - 1.2, 1.4, 1.2);
     this.d = new V3(Math.cos(b.a), 0, Math.sin(b.a)); this.side = new V3(-this.d.z, 0, this.d.x); env({el: 9, az: azOf(this.d.x, this.d.z) - 55, cover: .3, fog: .0005, fogBase: 220, fall: .005, mist: .2, wind: .2}, true);
     post({god: .15, flare: .04, streak: .1, bloom: .7, exposure: .92, gain: [1.08, 1, .88], vignette: .62}); },
    update(lt, t) { const c = S.herdA, u = E.inOutSine(lt / 7), p = c.clone().addScaledVector(this.d, lerp(30, 26, u)).addScaledVector(this.side, lerp(-3, 3, u)); p.y = TR.h(p.x, p.z) + lerp(3.2, 2.6, u);
     const tg = c.clone().addScaledVector(this.side, -6); tg.y = TR.h(tg.x, tg.z) + 1; look(above(p, 1.5), tg); lens(36); shake(t, .2); shadowAt(c, 50); W.grassU.uWind.value.set(.3, .12);
     PCARD('app', 'left', .3, 96.4, 102.85, t, {dur: 3.2, parcels: appGrazed, sub: `${nAll} animales localizados · sin avisos`}, {hMax: 1.06, x: .1, y: -.03});
     HUD.title('Y todo, en tu bolsillo.', t, 96.9, 102.85, {size: 56, y: .78, align: 'right', w: 400, track: .04, style: 'blur', stagger: .035});
     HUD.kicker('La app del ganadero: hoy, mapa y avisos', t, 97.6, 102.85, {y: .87, size: 20, align: 'right', color: KC, line: false}); }},

   {id: 'manana', name: 'Y mañana: el pastor aéreo', t0: 103, t1: 113, setup() { env({el: 13, az: 115, cover: .3, fog: .0006, fogBase: 220, fall: .005, mist: .3, wind: .15}, true); post({bloom: .6, god: .15, streak: .15, flare: .03, exposure: .85, gain: [1.04, 1, .94]}); F.dust.visible = true; },
    update(lt, t) { const u = lt - 2.6; W.setRoof(E.inOut(rng(u, .3, 2.4))); const rpm = u < 1.8 ? 0 : 1900 * E.out((u - 1.8) / 1.0), h = u < 2.7 ? 0 : 23 * E.inOut((u - 2.7) / 6.1) + Math.max(0, u - 2.7) * .2;
     const dp = new V3(S.cap.x, W.padY - W.droneBottom + h, S.cap.z); W.setDrone(dp.clone().add(new V3(Math.sin(t * 1.3) * .04 * Math.min(1, h), 0, Math.cos(t * 1.1) * .04 * Math.min(1, h))), .4, rpm, t, 0, 0);
     const wk = rpm / 1900 * (1 - TR.sat(h / 22)); W.grassU.uWash.value.copy(S.cap); W.grassU.uWashK.value = wk * 1.6; dustUpdate(t, wk, S.cap);

     const fol = E.inOut((u - 2.5) / 3.2), a = .95 + u * .1, r = lerp(7.2, 11.5, fol) + 3.2 * (1 - E.inOut(lt / 2.6)), base = W.dock.position.y;
     const cy = lerp(base + (W.box ? 2.9 : 1.6), dp.y - 1.4, fol), p = new V3(S.cap.x + Math.cos(a) * r, cy, S.cap.z + Math.sin(a) * r);
     const tg = new V3(S.cap.x, lerp(W.padY + .3, dp.y + .1, fol), S.cap.z); look(above(p, 1.2), tg); shake(t, .25 + .2 * fol); lens(lerp(26, 38, fol)); shadowAt(fol > .5 ? dp : S.cap, 22 + fol * 10);
     P.fade = 1 - E.inOut(lt / 1.2);
     HUD.title('Y mañana…', t, 103.4, 106.5, {size: 74, y: .8, backK: .5, w: 300, track: .1, style: 'blur', stagger: .07, out: .5, color: KC});
     HUD.title('El pastor aéreo.', t, 108.6, 112.85, {size: 72, y: .42, align: 'left', w: 300, track: .06, style: 'blur', stagger: .05});
     HUD.kicker('Sale solo de su caja y vigila desde el aire', t, 109.2, 112.85, {y: .53, size: 21, align: 'left', line: false, color: KC}); }},

   {id: 'corzo', name: 'El Corzo', t0: 113, t1: 118, setup() { env({el: 20, az: 130, cover: .3, fog: .00035}, true); post({bloom: .8, streak: .2, flare: .06});
     const G = W.garage, GAR = C.INFRA_G4_CALC && C.INFRA_G4_CALC.GAR; if (G && GAR) { G.updateMatrixWorld(true); this.P0 = G.localToWorld(new V3(GAR.robotX, 0, GAR.bahiaZ)); const ry = G.rotation.y; this.d = new V3(Math.cos(ry), 0, -Math.sin(ry)); }
     else { this.P0 = S.robotA.clone(); this.d = new V3(S.fenceGap.x - S.robotA.x, 0, S.fenceGap.z - S.robotA.z).normalize(); }
     this.P1 = this.P0.clone().addScaledVector(this.d, 8.5); const sd = TR.FX.uSunDir.value; this.perp = new V3(-this.d.z, 0, this.d.x); if (this.perp.x * sd.x + this.perp.z * sd.z < 0) this.perp.negate();
     this.hd = hdgX(this.d.x, this.d.z); W.drone.visible = false; W.corzo.visible = true; },
    update(lt, t) { const door = E.inOut((lt - .1) / 1.5); if (W.garage) C.animateInfraG4(W.garage, t, {puerta: door, luz: true});
     const u = E.inOut((lt - 1.1) / 3.7), p = this.P0.clone().lerp(this.P1, u); p.y = TR.h(p.x, p.z); corzoAt(p, this.hd, t, lt > 1.1 && lt < 4.8 ? 2.2 * (1 - Math.abs(u - .5) * 1.5) : 0); W.drone.visible = false;
     const cp = this.P0.clone().addScaledVector(this.d, lerp(5.6, 6.6, lt / 5)).addScaledVector(this.perp, 6.4); cp.y = TR.h(cp.x, cp.z) + 1.05;
     const tg = this.P0.clone().lerp(this.P1, .15 + .7 * u); tg.y = TR.h(tg.x, tg.z) + .7; look(above(cp, .7), tg); lens(30); shake(t, .3); shadowAt(this.P0.clone().lerp(this.P1, .5), 18);
     HUD.title('Y el Corzo, a ras de suelo.', t, 113.8, 117.85, {size: 46, y: .8, align: 'left', w: 500, track: .03, stagger: .022});
     HUD.kicker('Recorre los prados y mira a los animales de cerca', t, 114.4, 117.85, {y: .885, size: 19, align: 'left', color: KC, line: false}); }},

   {id: 'montaje', name: 'Montaje', t0: 118, t1: 123, setup() { this.cut = -1; },
    update(lt, t) { const ci = Math.min(3, Math.floor(lt / 1.25)), cl = lt - ci * 1.25;
     if (ci !== this.cut) { this.cut = ci; packets = []; F.outlines.forEach(o => o.visible = false); K.shells.forEach(m => m.visible = false); if (K.troughA) K.troughA.ring.visible = false; if (K.trail) K.trail.mesh.visible = false; W.drone.visible = false; W.terrainU.uParcelGlow.value = 0;
      if (ci === 0) { env({el: 40, az: 170, cover: .25, fog: .00014, haze: .00003}, true); post({bloom: .7, streak: .15, exposure: .86, sat: 1.12}); D.packets(dotsFor(herdA, 118, 1.3, {hs: 110, cs: 18, halo: [.16, .55, .3]})); W.terrainU.uParcelGlow.value = .35; const m = F.outlines[TR.parcelas.indexOf(TR.parcela('39100A00700133'))]; if (m) { m.visible = true; m.material.uniforms.uProg.value = 1; m.material.uniforms.uOp.value = .8; } }
      if (ci === 1) { env({el: 18, az: 120, cover: .3, fog: .0004, mist: .1}, true); post({bloom: .75, bloomThr: 2.2, exposure: .92, gain: [1.04, 1, .95]}); K.clipCow.script = () => ({x: K.clipCow.x0, z: K.clipCow.z0, sp: 0, hdg: hHdg + 2.2}); }
      if (ci === 2) { env({el: 19, az: 200, cover: .32, fog: .0004, mist: .1}, true); post({bloom: .6, exposure: .86}); }
      if (ci === 3) { env({el: 38, az: 165, cover: .28, fog: .00016, haze: .00003}, true); post({bloom: .75, streak: .2, exposure: .88, sat: 1.12}); if (K.trail) { K.trail.mesh.visible = true; K.trail.mat.uniforms.uOp.value = 1; K.trail.mat.uniforms.uProg.value = 1; } } }
     if (ci === 0) { const c = S.herdA, p = new V3(c.x + lerp(-20, 20, cl / 1.25), TR.h(c.x, c.z) + 190, c.z + 120); look(p, new V3(c.x, TR.h(c.x, c.z), c.z)); lens(30); shake(t, .2); shadowAt(c, 160); }
     if (ci === 1) { const cc = K.clipCow, hd = hHdg + 2.2, fw = new V3(Math.sin(hd), 0, Math.cos(hd)), sd = new V3(Math.cos(hd), 0, -Math.sin(hd)), c = clipW(cc, cw); cc.head.rotation.x = .12;
      const p = c.clone().addScaledVector(sd, 4.2).addScaledVector(fw, 2.4 - cl * .5); p.y = TR.h(p.x, p.z) + 1.3; look(above(p, 1), c.clone().addScaledVector(fw, -.9).add(new V3(0, -.2, 0))); lens(45); shake(t, .25); shadowAt(c, 8);
      HUD.reticle(proj(c), 16, rng(t, 119.35, 119.75), KG);
      K.led.material.color.setRGB(.2, 5, 1.6).multiplyScalar((t * 1.1 % 1) < .12 ? .7 : .08); P.dof = .45; const pc = proj(c); P.dofC = [pc.x / Math.max(1, innerWidth), 1 - pc.y / Math.max(1, innerHeight)]; P.dofR = .25; }
     if (ci === 2 && K.troughA) { const tr = K.troughA, c = tr.g.position, p = c.clone().addScaledVector(tr.front, -7).addScaledVector(tr.along, lerp(-2, 2, cl / 1.25)); p.y = TR.h(p.x, p.z) + 2.2; look(above(p, 1), c.clone().add(new V3(0, .6, 0))); lens(32); shake(t, .2); shadowAt(c, 14);
      const ph = (t * .6) % 1, r = tr.ring; r.visible = true; r.position.set(c.x, TR.h(c.x, c.z) + .2, c.z).addScaledVector(tr.front, .4); r.scale.setScalar(1.2 + ph * 2.6); r.material.uniforms.uOp.value = (1 - ph) * .7; }
     if (ci === 3 && K.trail) { const m = K.trail.marks, cx = m.reduce((a, q) => a + q.c[0], 0) / m.length, cz = m.reduce((a, q) => a + q.c[1], 0) / m.length, c = TR.G(cx, cz), p = c.clone().add(new V3(lerp(-60, 60, cl / 1.25), 950, 880)); look(p, c); lens(30); shadowAt(c, 1400); }
     ['UBICACIÓN', 'SALUD', 'AGUA', 'PASTOS'].forEach((w, i) => HUD.title(w, t, 118 + i * 1.25 + .02, 118 + i * 1.25 + 1.22, {size: 92, y: .5, w: 300, track: .22, style: 'slam', stagger: .02, inDur: .3, out: .2, glow: 'rgba(160,215,120,.45)'})); }},

   {id: 'final', name: 'Final', t0: 123, t1: 132, setup() { const f = D.finale; env({el: f.el, az: f.az, cover: .3, fog: .0006, fogBase: 220, fall: .005, haze: .00003, mist: .3, wind: .15}, true);

     post({god: .1, flare: 0, streak: .04, bloom: .32, bloomThr: 7, exposure: .58, gain: [1.05, .99, .9], vignette: .62});
     W.cows.forEach(c => { if (c.g.position.distanceTo(D.finale.cam) < 140) c.g.visible = false; }); const az = f.az * Math.PI / 180 + .37; this.dir = new V3(Math.sin(az), 0, -Math.cos(az)); D.finale.dir = this.dir; },
    update(lt, t) { const f = D.finale, c = f.cam.clone().addScaledVector(this.dir, lerp(0, 3.5, lt / 9)); c.y = TR.h(c.x, c.z) + 1.6; const dpos = f.cam.clone().addScaledVector(this.dir, 27); const base = TR.h(dpos.x, dpos.z);
     const sunY = c.y + Math.tan(f.el * Math.PI / 180) * 27; dpos.y = lerp(base + .8, sunY + 1.2, E.inOutSine(lt / 9)); W.drone.visible = true; W.setDrone(dpos, hdgX(-this.dir.x, -this.dir.z) + .3, 300, t * .25, 0, 0);
     look(c, c.clone().addScaledVector(this.dir, 100).add(new V3(0, Math.tan(f.el * Math.PI / 180) * 100 + 2, 0))); lens(55); shake(t, .25); shadowAt(dpos, 80);
     W.grassU.uWind.value.set(.3, .1); P.fade = 1 - E.inOut(lt / .8);
     HUD.title('Tu ganado, siempre a la vista.', t, 126.0, 131.7, {size: 44, y: .78, w: 400, track: .06, stagger: .03}); }},

   {id: 'cierre', name: 'Cierre', t0: 132, t1: 139, setup() { const f = D.finale; env({el: f.el, az: f.az, cover: .3, fog: .0006, fogBase: 220, fall: .005, haze: .00003, mist: .3, wind: .15});
     post({god: .05, flare: 0, streak: 0, bloom: .3, bloomThr: 7, exposure: .58, gain: [1.05, .99, .9], vignette: .8}); W.cows.forEach(c => { if (c.g.position.distanceTo(D.finale.cam) < 140) c.g.visible = false; });
     const az = f.az * Math.PI / 180 + .37; this.dir = new V3(Math.sin(az), 0, -Math.cos(az)); },
    update(lt, t) { const f = D.finale, c = f.cam.clone().addScaledVector(this.dir, 3.5 + lt * .15); c.y = TR.h(c.x, c.z) + 1.6;
     look(c, c.clone().addScaledVector(this.dir, 100).add(new V3(0, Math.tan(f.el * Math.PI / 180) * 100 + 2, 0))); lens(55); W.drone.visible = false;
     P.fade = lerp(.25, .74, TR.smooth(lt / 1.6));
     HUD.logo(t, 132.3, 138.75, {y: .45});
     HUD.kicker('Villafufre · Cantabria', t, 133.9, 138.75, {y: .68, size: 19, color: KC});
     if (t > 138.7 && D.onCTA && !D.ctaShown) { D.ctaShown = true; D.onCTA(); } }},
  ];
  D.chapters = D.shots.map(s => ({t: s.t0, name: s.name}));
 };

 const dustUpdate = (t, k, c) => { const g = F.dust.geometry, a = g.attributes.position.array, al = g.attributes.aA.array; F.dust.visible = k > .02;
  for (let i = 0; i < F.ND; i++) { const h1 = TR.noise(i * 1.7, 3.1) * .5 + .5, h2 = TR.noise(i * 2.3, 7.7) * .5 + .5, life = 1.2 + h2 * 1.2, age = ((t + h1 * 5) % life), u = age / life, ang = h1 * 40 + i, r = 2.2 + u * (4 + h2 * 9) * (.5 + k);
   const x = c.x + Math.cos(ang) * r, z = c.z + Math.sin(ang) * r; a[i * 3] = x; a[i * 3 + 1] = TR.h(x, z) + .1 + u * (.4 + h2 * 1.4); a[i * 3 + 2] = z; al[i] = Math.sin(Math.PI * u) * k; }
  g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = true; };

 let cur = null, prevT = 0;
 D.frame = t => { const dt = Math.max(0, Math.min(.1, t - prevT)); prevT = t; TR.FX.uTime.value = t; W.skyU.uCloudSpeed.value = t;
  const s = D.shots.find(x => t >= x.t0 && t < x.t1) || D.shots[D.shots.length - 1];
  if (s !== cur) { cur = s; reset(); s.th = false; s.cut = -1; s.lastEnv = -1; s.setup(); }
  HUD.clear(); W.mist.visible = W.mistU.uMist.value > .001; W.updateCows(t, dt); s.update(t - s.t0, t, dt); if (packets.length) updPackets(t);
  { const cp = D.renderCam.position; W.grass.forEach(g => { const c = g.userData.c; g.visible = D.scene === W.scene && c && Math.hypot(cp.x - c.x, cp.z - c.z) < c.r + 260 && cp.y - c.y < 320; }); }
  if (D.scene === W.scene) { const rc = D.renderCam; const sp = rc.position.clone().addScaledVector(TR.FX.uSunDir.value, 5000), ps = HUD.project(sp, rc); P.sunUV = [ps.x / Math.max(1, innerWidth), 1 - ps.y / Math.max(1, innerHeight)]; P.sunOn = ps.ok && TR.FX.uSunDir.value.y > -.02 ? 1 : 0; } else P.sunOn = 0;
  if (W.updateBox) W.updateBox(t); W.sock.rotation.y = -1.2 + Math.sin(t * .7) * .2; W.sock.children[0].rotation.z = -Math.min(1.3, .25 + W.windK.value * .8 + Math.sin(t * 3) * .08);
  return {scene: D.scene, cam: D.renderCam}; };
 D.current = () => cur;
 D.forceReset = () => { cur = null; };
})();
