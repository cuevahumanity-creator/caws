'use strict';
(() => {
 const V3 = THREE.Vector3, Col = THREE.Color;
 const W = TR.World = {objs: {}, fx: {}, cows: [], grass: [], ready: false};


 const GL_NOISE = `
  float trH(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float trN(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f); float a = trH(i), b = trH(i+vec2(1,0)), c = trH(i+vec2(0,1)), d = trH(i+vec2(1,1));
   return (a + (b-a)*u.x + (c-a)*u.y + (a-b-c+d)*u.x*u.y) * 2.0 - 1.0; }
  float trFbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * trN(p); p = p * 2.03 + 17.1; a *= 0.5; } return s / 0.96875; }`;
 const GL_FOG = `
  uniform vec3 uFogCol; uniform vec3 uSunDir; uniform vec3 uSunFog; uniform float uFogDens; uniform float uFogFall; uniform float uFogBase; uniform float uHaze; uniform float uThermal;
  vec3 trFogApply(vec3 col, vec3 wp){ vec3 v = wp - cameraPosition; float d = length(v); vec3 rd = v / max(d, 1e-3);
   float k = rd.y * uFogFall; float f = abs(k) < 1e-5 ? d : (1.0 - exp(-d * k)) / k;
   float fog = 1.0 - exp(-uFogDens * exp(-(cameraPosition.y - uFogBase) * uFogFall) * f); fog = 1.0 - (1.0 - fog) * exp(-d * uHaze);
   vec3 fc = mix(uFogCol, uSunFog, pow(max(dot(rd, uSunDir), 0.0), 7.0)); fc = mix(fc, fc * vec3(0.72, 0.88, 1.22), smoothstep(900.0, 7000.0, d)); return mix(col, fc, clamp(fog, 0.0, 1.0)); }`;
 TR.GL = {NOISE: GL_NOISE, FOG: GL_FOG};
 TR.FX.uFogCol = {value: new Col(.5, .6, .7)};
 TR.FX.uSunCol = {value: new Col(1, .95, .9)};
 TR.FX.uAmb = {value: new Col(.3, .35, .4)};
 const LOGV = '\n#include <common>\n#include <logdepthbuf_pars_vertex>\n', LOGF = '\n#include <logdepthbuf_pars_fragment>\n';


 const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
 W.canvasTex = canvasTex;
 const loadImg = url => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
 const std = (hex, o = {}) => { const {heat = .08, ...rest} = o; return TR.hook(new THREE.MeshStandardMaterial(Object.assign({color: TR.lin(hex), roughness: .85, metalness: 0}, rest)), heat); };

 function merge(parts) { let n = 0; const gs = parts.map(({g, m, root}) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); n += q.attributes.position.count; return {q, root}; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), O = new Float32Array(n * 3); let k = 0; const tmp = new V3();
  gs.forEach(({q, root}) => { const p = q.attributes.position, nn = q.attributes.normal; for (let i = 0; i < p.count; i++, k++) { P.set([p.getX(i), p.getY(i), p.getZ(i)], k * 3); N.set([nn.getX(i), nn.getY(i), nn.getZ(i)], k * 3); tmp.set(p.getX(i), p.getY(i), p.getZ(i)); if (root) tmp.applyMatrix4(root); O.set([tmp.x, tmp.y, tmp.z], k * 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aOP', new THREE.BufferAttribute(O, 3)); return g; }
 const M4 = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(new V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V3(...s));
 W.merge = merge; W.M4 = M4;


 W.build = async (renderer, Q = 'alta', progress = () => {}) => {
  const scene = W.scene = new THREE.Scene(); W.renderer = renderer; W.Q = Q;
  scene.fog = new THREE.FogExp2(0x8899aa, .0001);
  const E = TR.ext, T = TR.T;
  progress(.05, 'Cargando ortofoto PNOA…');
  const [orto, ...hiImgs] = await Promise.all([loadImg(T.orto_utm), ...(T.hires || []).map(h => loadImg(h.url).catch(() => null))]);

  const oc = document.createElement('canvas'); oc.width = orto.width; oc.height = orto.height; const og = oc.getContext('2d'); og.drawImage(orto, 0, 0);
  const OD = og.getImageData(0, 0, oc.width, oc.height).data, OW = oc.width, OH = oc.height;
  W.ortoPx = (wx, wz) => { const u = (wx - E.x0) / (E.x1 - E.x0), v = (E.n1 + wz) / (E.n1 - E.n0); if (u < 0 || u > 1 || v < 0 || v > 1) return null; const i = ((Math.min(OH - 1, v * OH | 0)) * OW + Math.min(OW - 1, u * OW | 0)) * 4; return [OD[i], OD[i + 1], OD[i + 2]]; };


  const sun = W.sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(Q === 'alta' ? 4096 : 2048, Q === 'alta' ? 4096 : 2048);
  sun.shadow.bias = -.00025; sun.shadow.normalBias = .6; Object.assign(sun.shadow.camera, {near: 1, far: 6000, left: -200, right: 200, top: 200, bottom: -200}); scene.add(sun, sun.target);
  const hemi = W.hemi = new THREE.HemisphereLight(0xbfd4ff, 0x3a4a2a, .25); scene.add(hemi);

  progress(.15, 'Modelando el relieve del valle…');
  await tick();
  buildTerrain(Q, orto, hiImgs);
  progress(.35, 'Cielo, nubes y brumas…'); await tick();
  buildSky(); buildMist();
  progress(.45, 'Clasificando arbolado desde la ortofoto…'); await tick();
  buildTrees(Q);
  progress(.6, 'Sembrando la hierba…'); await tick();
  buildBuildings(); buildFences();
  progress(.68, 'Ganado, cercas y puntos de lectura…'); await tick();
  buildCows(); buildDock(); buildPRC(); buildGarageG4();
  progress(.78, 'El pastor aéreo y el Corzo…'); await tick();
  buildVehicles();
  buildGrass(Q);
  progress(.88, 'Efectos y capas del gemelo…'); await tick();
  buildFX();
  W.studio = new THREE.Scene();
  progress(.94, 'Cercas, bebederos y salud del rebaño…'); await tick();
  try { buildCampo(); } catch (e) { console.warn('campo', e); }
  W.ready = true; progress(1, 'Listo');
 };
 const tick = () => new Promise(r => setTimeout(r, 0));


 function buildTerrain(Q, orto, hiImgs) {
  const E = TR.ext, step = Q === 'alta' ? 5 : 10, xs = [], ns = [];
  for (let x = E.x0; x <= E.x1 + 1e-6; x += step) xs.push(x);
  for (let n = E.n0; n <= E.n1 + 1e-6; n += step) ns.push(n);
  const grow = (a, sg) => { let s = step * 1.4, o = 0; const out = []; while (o < 24000) { o += s; s *= Q === 'alta' ? 1.16 : 1.22; out.push(a + sg * o); } return out; };
  const X = [...grow(E.x0, -1).reverse(), ...xs, ...grow(E.x1, 1)], N = [...grow(E.n0, -1).reverse(), ...ns, ...grow(E.n1, 1)];
  const nx = X.length, nn = N.length, pos = new Float32Array(nx * nn * 3);
  for (let j = 0; j < nn; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3, x = X[i], z = -N[j]; pos[k] = x; pos[k + 1] = TR.h(x, z); pos[k + 2] = z; }
  const idx = new Uint32Array((nx - 1) * (nn - 1) * 6); let q = 0;
  for (let j = 0; j < nn - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = b; idx[q++] = d; idx[q++] = c; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();

  const ot = new THREE.Texture(orto); ot.needsUpdate = true; ot.anisotropy = 16; ot.minFilter = THREE.LinearMipmapLinearFilter;
  const hr = (TR.T.hires || []).map((h, i) => { const im = hiImgs[i]; const t = im ? new THREE.Texture(im) : new THREE.Texture(); if (im) t.needsUpdate = true; t.anisotropy = 16;
   return {t, r: new THREE.Vector4(h.x0 - TR.bx, h.y0 - TR.by, h.x1 - TR.bx, h.y1 - TR.by), on: im ? 1 : 0}; });
  while (hr.length < 5) hr.push({t: new THREE.Texture(), r: new THREE.Vector4(0, 0, 1, 1), on: 0});

  const mw = 1024, mh = Math.round(1024 * (E.n1 - E.n0) / (E.x1 - E.x0));
  const mask = canvasTex(mw, mh, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, mw, mh); g.globalCompositeOperation = 'lighter';
   const P = ([x, z]) => [(x - E.x0) / (E.x1 - E.x0) * mw, (E.n1 + z) / (E.n1 - E.n0) * mh];
   TR.parcelas.forEach(p => p.rings.forEach(r => { g.beginPath(); r.forEach((pt, k) => { const [u, v] = P(pt); k ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); g.fillStyle = 'rgb(255,0,0)'; g.fill(); g.lineWidth = 3.2; g.strokeStyle = 'rgb(0,255,0)'; g.stroke(); })); });

  const LB = 9000, LN = 256; const lc = new Uint8Array(LN * LN * 4);
  for (let j = 0; j < LN; j++) for (let i = 0; i < LN; i++) { const wx = -LB + (i + .5) / LN * 2 * LB, wz = -(-LB + (j + .5) / LN * 2 * LB); const f = W.forestAt(wx, wz); lc.set([f * 255, 0, 0, 255], (j * LN + i) * 4); }
  const lct = new THREE.DataTexture(lc, LN, LN, THREE.RGBAFormat); lct.magFilter = lct.minFilter = THREE.LinearFilter; lct.needsUpdate = true;
  const U = W.terrainU = {uOrto: {value: ot}, uOrtoR: {value: new THREE.Vector4(E.x0, E.n0, E.x1, E.n1)}, uMask: {value: mask}, uLC: {value: lct}, uLB: {value: LB},
   uHr0: {value: hr[0].t}, uHr1: {value: hr[1].t}, uHr2: {value: hr[2].t}, uHr3: {value: hr[3].t}, uHr4: {value: hr[4].t},
   uHrR: {value: hr.map(h => h.r)}, uHrOn: {value: hr.map(h => h.on)}, uZb: {value: TR.zb},
   uParcelGlow: {value: 0}, uGlowCol: {value: new Col(.15, .85, 1.0)}, uReveal: {value: 1e9}, uRevealC: {value: new THREE.Vector2(0, 0)}, uWireCol: {value: new Col(.1, .75, 1.0)}, uWireGain: {value: 1},
   uWet: {value: 0}, uSel: {value: new THREE.Vector4(0, 0, 0, 0)}};
  const mat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .95, metalness: 0, envMapIntensity: .4});
  TR.hook(mat, .17, sh => {
   Object.assign(sh.uniforms, U);
   sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW; varying vec3 vTN;')
    .replace('#include <project_vertex>', '#include <project_vertex>\n vTW = (modelMatrix * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(modelMatrix) * objectNormal);');
   sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `
#include <common>
    varying vec3 vTW; varying vec3 vTN;
    uniform sampler2D uOrto, uMask, uLC, uHr0, uHr1, uHr2, uHr3, uHr4; uniform vec4 uOrtoR; uniform vec4 uHrR[5]; uniform float uHrOn[5]; uniform float uZb, uLB;
    uniform float uParcelGlow, uReveal, uWireGain, uWet; uniform vec3 uGlowCol, uWireCol; uniform vec2 uRevealC; uniform vec4 uSel; uniform float uTime;
    ${GL_NOISE}
    vec3 trDec(vec3 c){ return pow(c, vec3(2.2)); }
    vec3 trHr(sampler2D s, vec4 r, float on, vec3 wp, vec3 col){ if (on < 0.5) return col; vec2 uv = vec2((wp.x - r.x)/(r.z - r.x), (-wp.z - r.y)/(r.w - r.y));
     float m = smoothstep(0.0, 0.03, uv.x)*smoothstep(1.0, 0.97, uv.x)*smoothstep(0.0, 0.03, uv.y)*smoothstep(1.0, 0.97, uv.y); if (m <= 0.0) return col;
     vec3 o = trDec(texture2D(s, clamp(uv, 0.0, 1.0)).rgb); o = max(mix(vec3(dot(o, vec3(0.3, 0.59, 0.11))), o, 1.3), vec3(0.0)) * vec3(0.9, 1.0, 0.82); return mix(col, pow(o, vec3(1.12)) * 1.15, m); }
    vec3 trProc(vec3 wp, vec3 n){ float slope = 1.0 - n.y; float f2 = trFbm(wp.xz * 0.011);
     vec2 lu = (vec2(wp.x, -wp.z) + uLB) / (2.0 * uLB); float fm = (lu.x > 0.0 && lu.x < 1.0 && lu.y > 0.0 && lu.y < 1.0) ? texture2D(uLC, lu).r : smoothstep(-0.05, 0.2, trFbm(wp.xz / 620.0 + 13.1) + slope * 0.6);
     vec3 meadow = mix(vec3(0.07, 0.11, 0.03), vec3(0.12, 0.15, 0.05), f2 * 0.5 + 0.5); vec3 forest = mix(vec3(0.02, 0.04, 0.015), vec3(0.04, 0.06, 0.025), f2 * 0.5 + 0.5);
     vec3 c = mix(meadow, forest, fm); c = mix(c, vec3(0.13, 0.12, 0.10), smoothstep(0.55, 0.85, slope)); c = mix(c, vec3(0.17, 0.16, 0.13), smoothstep(1000.0, 1250.0, wp.y + uZb + f2 * 90.0) * 0.7); return c; }`)
    .replace('#include <map_fragment>', `
     vec3 wp = vTW; float camD = length(wp - cameraPosition);
     vec2 ouv = vec2((wp.x - uOrtoR.x)/(uOrtoR.z - uOrtoR.x), (-wp.z - uOrtoR.y)/(uOrtoR.w - uOrtoR.y));
     float inO = smoothstep(0.0, 0.03, ouv.x)*smoothstep(1.0, 0.97, ouv.x)*smoothstep(0.0, 0.02, ouv.y)*smoothstep(1.0, 0.98, ouv.y);
     vec3 col = inO < 0.999 ? trProc(wp, vTN) : vec3(0.0);
     if (inO > 0.0) { vec3 o = trDec(texture2D(uOrto, clamp(ouv, 0.0, 1.0)).rgb); o = max(mix(vec3(dot(o, vec3(0.3, 0.59, 0.11))), o, 1.3), vec3(0.0)) * vec3(0.9, 1.0, 0.82); col = mix(col, pow(o, vec3(1.12)) * 1.15, inO); }
     col = trHr(uHr0, uHrR[0], uHrOn[0], wp, col); col = trHr(uHr1, uHrR[1], uHrOn[1], wp, col); col = trHr(uHr2, uHrR[2], uHrOn[2], wp, col);
     col = trHr(uHr3, uHrR[3], uHrOn[3], wp, col); col = trHr(uHr4, uHrR[4], uHrOn[4], wp, col);
     float md = smoothstep(320.0, 25.0, camD); if (md > 0.001) { float nd = trFbm(wp.xz * 0.7) * 0.6 + trFbm(wp.xz * 0.11) * 0.4; col *= mix(1.0, 0.8 + 0.42 * (nd * 0.5 + 0.5), md); }
     col = mix(col, col * 0.55, uWet);
     diffuseColor.rgb = col;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.35, uWet);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
     { float mdn = smoothstep(380.0, 30.0, camD) * inO; if (mdn > 0.001) { vec2 e = vec2(1.0 / 2048.0, 0.0); float l0 = dot(texture2D(uOrto, ouv).rgb, vec3(0.33)), lx = dot(texture2D(uOrto, ouv + e.xy).rgb, vec3(0.33)), ly = dot(texture2D(uOrto, ouv + e.yx).rgb, vec3(0.33));
       vec3 dn = vec3(-(lx - l0), 0.0, (ly - l0)) * 3.2 + vec3(trN(wp.xz * 1.3), 0.0, trN(wp.xz * 1.3 + 7.7)) * 0.12 * smoothstep(80.0, 10.0, camD); normal = normalize(normal + mat3(viewMatrix) * dn * mdn); } }`)
    .replace('#include <emissivemap_fragment>', `
#include <emissivemap_fragment>
     vec4 pm = texture2D(uMask, clamp(ouv, 0.0, 1.0)) * inO;
     float scan = 0.55 + 0.45 * sin(uTime * 2.2 - length(wp.xz) * 0.025);
     totalEmissiveRadiance += uGlowCol * (pm.g * 3.0 + pm.r * 0.16 * scan) * uParcelGlow;
     if (uSel.w > 0.0) { float sd = distance(wp.xz, uSel.xy); totalEmissiveRadiance += vec3(1.0, 0.18, 0.12) * uSel.w * (exp(-pow((sd - uSel.z) / 1.2, 2.0)) * 4.0 + 0.25 * step(sd, uSel.z)); }
     if (uThermal > 0.0) trThermVar = 0.12 * trFbm(wp.xz * 0.03) + 0.05 * trFbm(wp.xz * 0.4) + 0.05 * clamp(1.0 - (wp.y + uZb - 150.0) / 600.0, 0.0, 1.0) - 0.04 * smoothstep(0.3, 0.6, 1.0 - vTN.y);
     if (uReveal < 1e8) { float d = distance(wp.xz, uRevealC); float band = exp(-pow((d - uReveal) / 22.0, 2.0)); float beyond = smoothstep(uReveal - 8.0, uReveal + 8.0, d);
      float hc = wp.y + uZb; float iso = 1.0 - smoothstep(0.0, 1.2, abs(fract(hc / 10.0 + 0.5) - 0.5) / max(fwidth(hc / 10.0), 1e-4));
      float iso50 = 1.0 - smoothstep(0.0, 1.5, abs(fract(hc / 50.0 + 0.5) - 0.5) / max(fwidth(hc / 50.0), 1e-4));
      vec2 gp = wp.xz / 100.0; vec2 gg = abs(fract(gp + 0.5) - 0.5) / max(fwidth(gp), vec2(1e-4)); float grid = 1.0 - smoothstep(0.0, 1.0, min(gg.x, gg.y));
      float fall = exp(-camD / 2600.0);
      vec3 wire = uWireCol * (iso * 0.28 + iso50 * 0.9 + grid * 0.22) * fall * uWireGain + uGlowCol * pm.g * 3.0 * uWireGain;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), beyond);
      totalEmissiveRadiance = mix(totalEmissiveRadiance, wire, beyond) + uWireCol * band * 5.0 * fall; }`);
  });
  mat.customProgramCacheKey = () => 'terrain';
  const terrain = W.terrain = new THREE.Mesh(geo, mat); terrain.receiveShadow = true; terrain.castShadow = Q === 'alta'; terrain.frustumCulled = false; W.scene.add(terrain);
 }

 W.forestAt = (wx, wz) => { const n = TR.normal(wx, wz, 15), slope = 1 - n.y; return TR.smooth((TR.fbm(wx / 620 + 13.1, wz / 620, 5) + slope * .6 + .05) / .25); };


 const SKY_FN = `
  uniform vec3 uSunDir; uniform float uTime, uCover, uStorm, uFlash, uThermal, uCloudSpeed, uCloudH, uDark;
  ${GL_NOISE}
  vec3 trSunCol(float se){ return mix(vec3(1.0, 0.42, 0.13), vec3(1.0, 0.93, 0.84), smoothstep(0.0, 0.42, se)); }
  vec3 trSky(vec3 rd, vec3 ro){
   float se = uSunDir.y; float day = smoothstep(-0.08, 0.35, se); float golden = smoothstep(0.38, 0.02, se) * smoothstep(-0.14, 0.0, se); float night = smoothstep(0.02, -0.2, se);
   vec3 zen = mix(vec3(0.035, 0.07, 0.19), vec3(0.07, 0.2, 0.58), day); zen = mix(zen, vec3(0.0015, 0.003, 0.009), night);
   vec3 hor = mix(vec3(0.5, 0.56, 0.7), vec3(0.6, 0.72, 0.9), day); hor = mix(hor, vec3(1.0, 0.46, 0.2), golden * 0.85); hor = mix(hor, vec3(0.01, 0.014, 0.026), night);
   float y = max(rd.y, 0.0); vec3 c = mix(hor, zen, pow(y, 0.45)); float mu = dot(rd, uSunDir); vec3 sc = trSunCol(se);
   vec2 a = normalize(rd.xz + 1e-4), b = normalize(uSunDir.xz + 1e-4); float hs = pow(max(dot(a, b), 0.0), 3.0);
   c += vec3(1.0, 0.48, 0.2) * golden * hs * exp(-y * 5.0) * 1.3;
   c += sc * (pow(max(mu, 0.0), 10.0) * 0.22 + pow(max(mu, 0.0), 200.0) * 1.0) * (1.0 - night);
   c += sc * smoothstep(0.99992, 0.99997, mu) * 40.0 * (1.0 - night);
   if (rd.y < 0.0) c = mix(c, hor * 0.45, smoothstep(0.0, -0.25, rd.y));
   // estrellas
   if (night > 0.0 && rd.y > 0.0) { vec3 sp = rd * 420.0; vec2 cell = floor(sp.xz / (0.6 + rd.y)); float st = step(0.9965, trH(cell + floor(sp.y))); c += vec3(0.8, 0.85, 1.0) * st * night * 1.6 * (0.6 + 0.4 * sin(uTime * 3.0 + trH(cell) * 30.0)); }
   // nubes (capa a uCloudH m)
   if (rd.y > 0.0) { float tH = (uCloudH - ro.y) / max(rd.y, 0.015); vec2 p = ro.xz + rd.xz * tH; vec2 q = p * 0.00017 + vec2(0.004, 0.0016) * uCloudSpeed; /* uCloudSpeed = reloj de nubes (s) */
    vec2 wq = vec2(trFbm(q * 1.7 + 3.1), trFbm(q * 1.7 - 7.4)); float n = trFbm(q + wq * 0.38) * 0.5 + 0.5; n += 0.24 * trFbm(q * 3.3 + 7.0 + wq); float cov = uCover;
    float dens = smoothstep(1.0 - cov, 1.0 - cov + 0.32, n); float n2 = trFbm(q + uSunDir.xz * 0.05) * 0.5 + 0.5 + 0.22 * trFbm(q * 3.3 + 7.0 + uSunDir.xz * 0.15);
    float sh = smoothstep(1.0 - cov, 1.0 - cov + 0.45, n2);
    vec3 lit = sc * (1.7 * day + 0.9 * golden) + vec3(0.015, 0.02, 0.035) * night; vec3 dk = mix(hor * 0.5 + zen * 0.3, vec3(0.1, 0.11, 0.13), uStorm);
    vec3 cc = mix(lit, dk, clamp(sh * 1.15, 0.0, 1.0)); cc += sc * pow(max(mu, 0.0), 5.0) * (1.0 - dens) * dens * 7.0 * (1.0 - night);
    cc = mix(cc, cc * 0.22, uStorm); float al = dens * smoothstep(0.0, 0.1, rd.y) * (1.0 - smoothstep(0.0, 1.0, tH / 60000.0)); c = mix(c, cc, al);
    float tH2 = (uCloudH * 3.4 - ro.y) / max(rd.y, 0.02); vec2 p2 = ro.xz + rd.xz * tH2; float ci = smoothstep(0.58, 0.95, trFbm(vec2(p2.x * 0.000035, p2.y * 0.00014) + uCloudSpeed * 0.0006) * 0.5 + 0.5);
    c = mix(c, sc * (1.25 * day + 1.1 * golden) + vec3(0.01, 0.012, 0.02) * night, ci * 0.32 * smoothstep(0.0, 0.25, rd.y) * (1.0 - al) * (1.0 - uStorm)); }
   c *= mix(1.0, 0.3, uStorm); c += vec3(0.55, 0.6, 0.85) * uFlash; c = mix(c, vec3(0.002, 0.006, 0.012), uDark); return mix(c, vec3(0.004), uThermal); }`;
 TR.GL.SKY = SKY_FN;
 function buildSky() {
  const U = W.skyU = {uSunDir: TR.FX.uSunDir, uTime: TR.FX.uTime, uThermal: TR.FX.uThermal, uCover: {value: .45}, uStorm: {value: 0}, uFlash: {value: 0}, uCloudSpeed: {value: 1}, uCloudH: {value: 2400}, uDark: {value: 0}};
  const m = new THREE.ShaderMaterial({uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
   vertexShader: `varying vec3 vD; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vD = wp.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * wp; }`,
   fragmentShader: `varying vec3 vD; ${SKY_FN} void main(){ gl_FragColor = vec4(trSky(normalize(vD), cameraPosition), 1.0);
#include <encodings_fragment>
}`});
  const sky = W.sky = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 24), m); sky.renderOrder = -1000; sky.frustumCulled = false; W.scene.add(sky);
  sky.onBeforeRender = (r, s, cam) => sky.position.copy(cam.position);

  W.envScene = new THREE.Scene(); const es = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m.clone()); es.material.uniforms = U; es.renderOrder = -1; W.envScene.add(es);

  const gm = new THREE.Mesh(new THREE.CircleGeometry(90, 32), new THREE.MeshBasicMaterial({color: 0x0f140b})); gm.rotation.x = -Math.PI / 2; gm.position.y = -6; W.envScene.add(gm); W.envGround = gm;
  W.pmrem = new THREE.PMREMGenerator(W.renderer);
 }

 const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
 W.horizon = (se, storm = 0) => { const day = TR.smooth((se + .08) / .43), golden = TR.smooth((.38 - se) / .36) * TR.smooth((se + .14) / .14), night = TR.smooth((.02 - se) / .22);
  let hor = mixc([.5, .56, .7], [.6, .72, .9], day); hor = mixc(hor, [1, .46, .2], golden * .85); hor = mixc(hor, [.01, .014, .026], night); const k = 1 - .7 * storm; return new Col(hor[0] * k, hor[1] * k, hor[2] * k); };
 W.sunColor = se => { const t = TR.smooth(se / .42); return new Col(1, .42 + (.93 - .42) * t, .13 + (.84 - .13) * t); };
 W.updateEnv = () => { if (W.envRT) W.envRT.dispose(); const e = W.envGround; e.material.color.copy(W.horizon(TR.FX.uSunDir.value.y)).multiplyScalar(.12); W.envRT = W.pmrem.fromScene(W.envScene, 0, .1, 1000); W.scene.environment = W.envRT.texture; };


 function buildMist() {
  W.mist = new THREE.Group(); W.mistU = {uMist: {value: 0}};
  const E = TR.ext; [[200, .9], [228, .75], [262, .55], [300, .35]].forEach(([abs, a], li) => {
   const w = (E.x1 - E.x0) * 1.6, h = (E.n1 - E.n0) * 1.4, sx = 110, sz = 160, g = new THREE.PlaneGeometry(w, h, sx, sz); g.rotateX(-Math.PI / 2);
   const cx = (E.x0 + E.x1) / 2, cz = -(E.n0 + E.n1) / 2, y = abs - TR.zb, p = g.attributes.position, above = new Float32Array(p.count);
   for (let k = 0; k < p.count; k++) { const x = p.getX(k) + cx, z = p.getZ(k) + cz; p.setX(k, x); p.setZ(k, z); p.setY(k, y); above[k] = y - TR.h(x, z); }
   g.setAttribute('aAbove', new THREE.BufferAttribute(above, 1));
   const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms: Object.assign({uA: {value: a}, uSeed: {value: li * 13.7}}, W.mistU, TR.FX),
    vertexShader: `${LOGV} attribute float aAbove; varying float vA; varying vec3 vW; void main(){ vA = aAbove; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp;
#include <logdepthbuf_vertex>\n }`,
    fragmentShader: `${LOGF} uniform float uA, uSeed, uMist, uTime; uniform vec3 uSunCol, uAmb; ${GL_NOISE} ${GL_FOG} varying float vA; varying vec3 vW;
     void main(){
#include <logdepthbuf_fragment>\n float n = trFbm(vW.xz * 0.0045 + vec2(uTime * 0.012, uSeed)) * 0.5 + 0.5; n = smoothstep(0.32, 0.85, n);
      float a = n * uA * uMist * smoothstep(0.0, 35.0, vA) * smoothstep(30.0, 260.0, length(vW - cameraPosition));
      vec3 c = uAmb * 1.6 + uSunCol * 0.55 * (0.6 + 0.4 * pow(max(dot(normalize(vW - cameraPosition), uSunDir), 0.0), 4.0)); c = trFogApply(c, vW); c = mix(c, vec3(0.03), uThermal);
      gl_FragColor = vec4(c, a); }`});
   const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 5; mesh.frustumCulled = false; W.mist.add(mesh); });
  W.scene.add(W.mist);
 }


 function buildTrees(Q) {
  const E = TR.ext, rnd = TR.rng(77), far = []; let near = []; const stepN = Q === 'alta' ? 6.5 : 9, capN = Q === 'alta' ? 30000 : 14000;
  const inAnyParcela = (x, z) => TR.parcelas.some(p => TR.inParcela(x, z, p));
  for (let n = E.n0 + 4; n < E.n1 - 4; n += stepN) for (let x = E.x0 + 4; x < E.x1 - 4; x += stepN) {
   const jx = x + (rnd() - .5) * stepN * .9, jz = -(n + (rnd() - .5) * stepN * .9), px = W.ortoPx(jx, jz); if (!px) continue; const [r, g, b] = px, lum = .3 * r + .59 * g + .11 * b;
   const p = TR.smooth((100 - lum) / 45) * TR.smooth((g / (Math.max(r, b) + 1) - .96) / .16); if (rnd() > p * .95) continue; if (inAnyParcela(jx, jz)) continue;
   near.push([jx, jz, .75 + .6 * TR.smooth((80 - lum) / 40) + rnd() * .35, px]); }

  const M = 2400, stepF = Q === 'alta' ? 26 : 38;
  for (let n = E.n0 - M; n < E.n1 + M; n += stepF) for (let x = E.x0 - M; x < E.x1 + M; x += stepF) { if (x > E.x0 - 10 && x < E.x1 + 10 && n > E.n0 - 10 && n < E.n1 + 10) continue;
   const jx = x + (rnd() - .5) * stepF, jz = -(n + (rnd() - .5) * stepF); if (rnd() > W.forestAt(jx, jz) * .8) continue; far.push([jx, jz, 1.2 + rnd() * .6, null]); }
  if (near.length > capN) { const k = capN / near.length; near = near.filter(() => rnd() < k); }

  const deform = (g, amp, seed) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = TR.fbm(v.x * 1.9 + seed, v.y * 1.9 + v.z * 1.4 - seed, 3); v.multiplyScalar(1 + amp * n); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
  const clump = (lobes, seg, seed) => merge(lobes.map(([x, y, z, r], i) => ({g: deform(new THREE.SphereGeometry(1, seg, Math.max(4, seg - 2)), .3, seed + i * 3.1), m: M4([x, y, z], [0, i, 0], [r, r * .92, r])})));
  const LS = Q === 'alta' ? 8 : 6;
  const SPEC = det => det ? (Q === 'alta' ? [
   clump([[0, .1, 0, 1], [.62, -.12, .25, .72], [-.55, -.05, -.32, .74], [.08, .62, -.12, .62]], LS, 1),
   clump([[0, 0, 0, .62], [.1, .75, .05, .5], [-.08, 1.35, -.04, .38]], LS, 7),
   (() => { const g = new THREE.ConeGeometry(.75, 2.6, 9, 4); g.translate(0, .3, 0); return merge([{g: deform(g, .12, 4), m: M4()}]); })()] : [
   clump([[0, .1, 0, 1], [.55, -.15, .2, .72], [-.5, -.05, -.3, .74]], 6, 1), clump([[0, 0, 0, .62], [.05, .9, 0, .48]], 6, 7),
   (() => { const g = new THREE.ConeGeometry(.75, 2.6, 7, 2); g.translate(0, .3, 0); return merge([{g: deform(g, .12, 4), m: M4()}]); })()])
   : [new THREE.IcosahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 0), (() => { const g = new THREE.ConeGeometry(.8, 2.4, 6); g.translate(0, .3, 0); return g; })()];
  W.windK = {value: 0};
  const crownMat = std(0xffffff, {roughness: .92, heat: .1}); crownMat.envMapIntensity = .45;

  crownMat.userData.trHooked = false; TR.hook(crownMat, .1, Object.assign(sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `
#include <begin_vertex>
   #ifdef USE_INSTANCING
    float trPh = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.11;
   #else
    float trPh = 0.0;
   #endif
   transformed.x += sin(uTime * 1.3 + trPh) * 0.06 * (position.y + 1.0) * (0.5 + uWindK); transformed.z += cos(uTime * 1.1 + trPh * 1.3) * 0.05 * (position.y + 1.0) * (0.5 + uWindK);`)
   .replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWindK; varying float vCrY; varying vec3 vCrW;')
   .replace('#include <project_vertex>', `#include <project_vertex>
 vCrY = position.y;
 #ifdef USE_INSTANCING
  vCrW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
 #else
  vCrW = (modelMatrix * vec4(transformed, 1.0)).xyz;
 #endif`);
   sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying float vCrY; varying vec3 vCrW; uniform vec3 uSunCol; ${GL_NOISE}`)
    .replace('#include <map_fragment>', `#include <map_fragment>
 diffuseColor.rgb *= (0.3 + 0.55 * smoothstep(-1.0, 1.4, vCrY)) * (0.82 + 0.36 * (trN(vCrW.xz * 0.9) * 0.5 + 0.5));`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec3 lp = vCrW * 2.3; normal = normalize(normal + 0.6 * (mat3(viewMatrix) * vec3(trN(lp.xy + lp.z * 0.7), trN(lp.yz * 1.3 + 5.1), trN(lp.zx * 1.1 + 9.3)))); }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 totalEmissiveRadiance += uSunCol * diffuseColor.rgb * pow(max(dot(normalize(vCrW - cameraPosition), uSunDir), 0.0), 3.0) * 0.9;`);
   sh.uniforms.uWindK = W.windK; }, {key: 'crown2'}));
  const trunkMat = std(0x3b2c22, {roughness: 1, heat: .09}), trunkGeo = new THREE.CylinderGeometry(.12, .2, 1, 6); trunkGeo.translate(0, .5, 0);
  const SP = [{R: 2.6, H: 2.2, cy: .85, sy: .95}, {R: 1.7, H: 6.0, cy: .5, sy: 1.15}, {R: 1.6, H: 1.2, cy: 1.0, sy: 1.3}];
  const mk = (list, det, cast) => { if (!list.length) return; const geos = SPEC(det), groups = [[], [], []];
   list.forEach(it => { const px = it[3]; let s = rnd() < .16 ? 2 : 0; if (px && px[2] / (px[1] + 1) > .86) s = 1; else if (!px && rnd() < .22) s = 1; groups[s].push(it); });
   const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(), p = new V3(), c = new Col(), e = new THREE.Euler(), tr = new THREE.InstancedMesh(trunkGeo, trunkMat, list.length); let ti = 0, first = null;
   groups.forEach((gl, si) => { if (!gl.length) return; const sp = SP[si], cr = new THREE.InstancedMesh(geos[si], crownMat, gl.length); first = first || cr;
    gl.forEach(([x, z, k, px], i) => { const y = TR.h(x, z), R = sp.R * k * (.8 + rnd() * .5), H = sp.H * k * (.8 + rnd() * .5);
     e.set((rnd() - .5) * .08, rnd() * 6.28, (rnd() - .5) * .08); q.setFromEuler(e); p.set(x, y + H + R * sp.cy, z); s.set(R, R * sp.sy, R); m.compose(p, q, s); cr.setMatrixAt(i, m);
     p.set(x, y - .3, z); s.set(k * (si === 1 ? .7 : 1), H + R * .8, k * (si === 1 ? .7 : 1)); m.compose(p, q, s); tr.setMatrixAt(ti++, m);
     if (px) { c.setRGB(px[0] / 255, px[1] / 255, px[2] / 255).convertSRGBToLinear().multiplyScalar(1.15); c.g = Math.max(c.g, c.r * 1.05); } else c.setRGB(.028 + rnd() * .02, .05 + rnd() * .025, .02 + rnd() * .01);
     if (si === 1) c.setRGB(c.r * 1.15, c.g * 1.1, c.b * 1.8); if (si === 2) c.multiplyScalar(.7); cr.setColorAt(i, c); });
    cr.frustumCulled = false; cr.castShadow = cast; cr.receiveShadow = true; W.scene.add(cr); });
   tr.count = ti; tr.frustumCulled = false; tr.castShadow = cast; tr.receiveShadow = true; W.scene.add(tr); return first; };
  W.treesNear = mk(near, 1, true); W.treesFar = mk(far, 0, false);
  W.treeCount = near.length + far.length;
 }


 function buildGrass(Q) {
  const blade = new THREE.BufferGeometry(), seg = 4, P = [], I = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, w = (1 - t * t) * .5; if (i < seg) { P.push(-w, t, 0, w, t, 0); } else P.push(0, 1, 0); }
  for (let i = 0; i < seg - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const last = (seg - 1) * 2; I.push(last, last + 1, last + 2);
  blade.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); blade.setIndex(I);
  W.grassU = {uWash: {value: new V3(0, -999, 0)}, uWashK: {value: 0}, uWind: {value: new THREE.Vector2(.25, .1)}};
  const mat = new THREE.ShaderMaterial({side: THREE.DoubleSide, fog: false, uniforms: Object.assign({}, TR.FX, W.grassU),
   vertexShader: `${LOGV} attribute vec3 iOff; attribute float iRot; attribute vec2 iScl; attribute vec3 iCol; uniform float uTime; uniform vec3 uWash; uniform float uWashK; uniform vec2 uWind;
    varying vec3 vCol; varying float vH; varying vec3 vW;
    void main(){ vec3 p = position; float h = p.y; p.x *= iScl.x; p.y *= iScl.y; float c = cos(iRot), s = sin(iRot); p = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
     float w = sin(uTime * 1.7 + iOff.x * 0.35 + iOff.z * 0.27) * 0.5 + sin(uTime * 3.3 + iOff.x * 0.9 - iOff.z * 0.4) * 0.25;
     vec2 bend = uWind * (0.7 + w) * h * h * iScl.y;
     vec3 dv = iOff - uWash; float dd = length(dv.xz); float wk = uWashK * exp(-dd * dd / 60.0) * (1.0 + 0.35 * sin(uTime * 23.0 + dd * 1.7));
     bend += normalize(dv.xz + vec2(1e-4)) * wk * h * h * iScl.y * 1.8;
     vec3 wp = iOff + p; wp.xz += bend; wp.y -= length(bend) * 0.45 * h; vW = wp; vH = h; vCol = iCol;
     gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);

#include <logdepthbuf_vertex>
    }`,
   fragmentShader: `${LOGF} uniform vec3 uSunCol, uAmb; uniform float uHeatG; varying vec3 vCol; varying float vH; varying vec3 vW; ${GL_FOG}
    void main(){
#include <logdepthbuf_fragment>
     vec3 v = normalize(cameraPosition - vW); float tr = pow(max(dot(-v, uSunDir), 0.0), 3.0);
     vec3 amb = mix(uAmb, vec3(0.32, 0.36, 0.26), 0.55) * 1.2; vec3 c = vCol * mix(0.35, 1.05, vH) * (amb + uSunCol * (0.25 + max(uSunDir.y, 0.0) * 0.8) + uSunCol * tr * 0.9 * vH);
     c = mix(c, c * vec3(1.3, 1.12, 0.55), smoothstep(0.55, 1.0, vH) * 0.45 * (0.5 + 0.5 * sin(vW.x * 1.7 + vW.z * 2.3)));
     c = trFogApply(c, vW); c = mix(c, vec3(0.085 + 0.02 * vH), uThermal); gl_FragColor = vec4(c, 1.0); }`});
  W.grassMat = mat;
  W.grassPatch = (cx, cz, R, count) => { count = Q === 'alta' ? count : count >> 1; const g = new THREE.InstancedBufferGeometry(); g.setIndex(blade.index); g.setAttribute('position', blade.attributes.position);
   const off = new Float32Array(count * 3), rot = new Float32Array(count), scl = new Float32Array(count * 2), col = new Float32Array(count * 3), rnd = TR.rng(cx * 7 + cz * 13 + 5), c = new Col();
   const blds = W.bldRects || [];
   for (let i = 0; i < count; i++) { let x, z, k = 0; do { const a = rnd() * 6.283, r = R * Math.sqrt(rnd()); x = cx + Math.cos(a) * r; z = cz + Math.sin(a) * r; k++; } while (k < 6 && blds.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]));
    off.set([x, TR.h(x, z) - .02, z], i * 3); rot[i] = rnd() * 6.283; const hh = .16 + rnd() * .28 + .2 * Math.max(0, TR.fbm(x * .08, z * .08, 3)); scl.set([.03 + rnd() * .025, hh], i * 2);
    const px = W.ortoPx(x, z) || [90, 110, 50], gt = W.grassTint || 0; c.setRGB(px[0] / 255 * (1 - gt) + .32 * gt, px[1] / 255 * (1 - gt) + .42 * gt, px[2] / 255 * (1 - gt) + .14 * gt).convertSRGBToLinear(); c.multiplyScalar(.95 + rnd() * .5); c.g *= 1.08; col.set([c.r, c.g, c.b], i * 3); }
   g.setAttribute('iOff', new THREE.InstancedBufferAttribute(off, 3)); g.setAttribute('iRot', new THREE.InstancedBufferAttribute(rot, 1)); g.setAttribute('iScl', new THREE.InstancedBufferAttribute(scl, 2)); g.setAttribute('iCol', new THREE.InstancedBufferAttribute(col, 3));
   g.instanceCount = count; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.c = {x: cx, z: cz, r: R, y: TR.h(cx, cz)}; W.scene.add(m); W.grass.push(m); return m; };
  const S = W.spots; W.grassTint = .55; W.grassPatch(S.cap.x, S.cap.z, 48, 60000); W.grassTint = .15; W.grassPatch(S.herdA.x, S.herdA.z, 75, 90000); W.grassPatch(S.herdB.x, S.herdB.z, 60, 70000);
 }


 function buildBuildings() {
  const g = new THREE.Group(); W.bldRects = []; W.bldRings = [];
  const wallM = std(0xd9d0c1, {roughness: .9, heat: .14, side: THREE.DoubleSide}), wallM2 = std(0xb9ad9c, {roughness: .9, heat: .14, side: THREE.DoubleSide}), roofM = std(0x8a3f2c, {roughness: .7, heat: .12}), roofM2 = std(0x5e4a3f, {roughness: .75, heat: .12});
  TR.GIS.construcciones.features.forEach(f => { const ring = f.geometry.coordinates[0].map(([lo, la]) => { const [x, y] = C.geo.ll2utm(lo, la); return [x - TR.bx, -(y - TR.by)]; });
   if (ring.length < 4) return; let best = 0, ang = 0; for (let i = 0; i < ring.length - 1; i++) { const dx = ring[i + 1][0] - ring[i][0], dz = ring[i + 1][1] - ring[i][1], l = Math.hypot(dx, dz); if (l > best) { best = l; ang = Math.atan2(dz, dx); } }
   const ca = Math.cos(-ang), sa = Math.sin(-ang); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; ring.forEach(([x, z]) => { const u = x * ca - z * sa, v = x * sa + z * ca; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); });
   const zs = ring.map(([x, z]) => TR.h(x, z)), y0 = Math.min(...zs) - .5, pl = f.properties.plantas === 'II' ? 2 : 1, h = pl * 2.9 + 1 + Math.min(4, Math.max(...zs) - Math.min(...zs));
   const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))); const eg = new THREE.ExtrudeGeometry(shape, {depth: h, bevelEnabled: false}); eg.rotateX(-Math.PI / 2);
   const en = f.properties.en_finca; const wm = new THREE.Mesh(eg, en ? wallM : wallM2); wm.position.y = y0; wm.castShadow = wm.receiveShadow = true; g.add(wm);

   const ov = .45, U0 = u0 - ov, U1 = u1 + ov, V0 = v0 - ov, V1 = v1 + ov, vm = (V0 + V1) / 2, rise = Math.min(3.2, (V1 - V0) * .42), top = y0 + h;
   const P = (u, v, y) => { const c = Math.cos(ang), s = Math.sin(ang); return [u * c - v * s, y, u * s + v * c]; };
   const A = P(U0, V0, top), B = P(U1, V0, top), Cc = P(U1, vm, top + rise), D = P(U0, vm, top + rise), E2 = P(U0, V1, top), F = P(U1, V1, top);
   const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...Cc, ...B, ...A, ...D, ...Cc, ...D, ...F, ...Cc, ...D, ...E2, ...F, ...A, ...E2, ...D, ...B, ...Cc, ...F], 3)); rg.computeVertexNormals();
   const rm = new THREE.Mesh(rg, en ? roofM : roofM2); rm.material.side = THREE.DoubleSide; rm.castShadow = rm.receiveShadow = true; g.add(rm);
   let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; ring.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); W.bldRects.push([x0 - 1, z0 - 1, x1 + 1, z1 + 1]); W.bldRings.push(ring); });
  W.scene.add(g); W.buildings = g;
 }


 function buildFences() {
  const pts = [], wires = []; W.fenceRings = [];
  TR.parcelas.forEach(p => p.rings.forEach(r => { const ring = []; for (let k = 0; k < r.length - 1; k++) { const [ax, az] = r[k], [bx, bz] = r[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3.5));
    for (let s = 0; s < n; s++) { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n; ring.push([x, z]); pts.push([x, TR.h(x, z), z]); } }
   W.fenceRings.push({ref: p.ref, ring}); for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length], ya = TR.h(a[0], a[1]), yb = TR.h(b[0], b[1]); [.62, 1.08].forEach(hh => wires.push(a[0], ya + hh, a[1], b[0], yb + hh, b[1])); } }));
  const post = new THREE.CylinderGeometry(.05, .065, 1.35, 6); post.translate(0, .62, 0);
  const im = new THREE.InstancedMesh(post, std(0x6b5a45, {roughness: 1, heat: .1}), pts.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(1, 1, 1);
  pts.forEach((p, i) => { q.setFromAxisAngle(new V3(0, 0, 1), (TR.noise(p[0], p[2]) * .05)); m.compose(new V3(...p), q, s); im.setMatrixAt(i, m); }); im.castShadow = true; im.frustumCulled = false; W.scene.add(im);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  const wl = new THREE.LineSegments(wg, TR.hook(new THREE.LineBasicMaterial({color: TR.lin(0x9aa3a8), transparent: true, opacity: .5}), .07)); W.scene.add(wl); W.fenceWires = wl;
 }


 const BREEDS = {Asturiana: [0xb07b4c, 0x7a4f2c, .3], Monchina: [0xa5652e, 0x7a4320, .35], Parda: [0x8b7a6a, 0x5d5047, .3], Limusina: [0xc27c3e, 0x9b5a2a, .25], Tudanca: [0x9a8f86, 0x4a423c, .4]};
 function cowGeometry() {
  const sph = new THREE.SphereGeometry(1, 22, 16), cyl = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 12, 1);

  const se = (a, b, c, n, f) => { const g = new THREE.SphereGeometry(1, 34, 22), p = g.attributes.position, v = new V3();
   for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const r = Math.pow(Math.pow(Math.abs(v.x), n) + Math.pow(Math.abs(v.y), n) + Math.pow(Math.abs(v.z), n), -1 / n); v.multiplyScalar(r); v.set(v.x * a, v.y * b, v.z * c); if (f) f(v); p.setXYZ(i, v.x, v.y, v.z); }
   g.computeVertexNormals(); return g; };
  const torso = se(.34, .4, .98, 2.7, v => { const u = v.z / .98; if (v.y < 0) v.y -= .07 * (1 - u * u); v.y += .05 * Math.exp(-Math.pow((u + .72) / .18, 2)) * Math.max(0, v.y / .4) + .04 * Math.exp(-Math.pow((u - .62) / .2, 2)) * Math.max(0, v.y / .4); v.x *= 1 - .12 * Math.max(0, -v.y / .4); });
  const neck = se(.17, .24, .36, 2.3), headG = se(.15, .17, .3, 2.4, v => { v.x *= 1 - .25 * Math.max(0, v.z / .3); });
  const body = merge([{g: torso, m: M4([0, 1.1, 0])}, {g: neck, m: M4([0, 1.24, .96], [-.55, 0, 0])}, {g: sph, m: M4([0, .68, -.42], [0, 0, 0], [.16, .11, .18])}]);
  const sphE = new THREE.SphereGeometry(1, 14, 9);
  const head = merge([{g: headG, m: M4([0, -.08, .2], [.95, 0, 0])}, {g: sph, m: M4([0, -.3, .42], [0, 0, 0], [.125, .1, .12])},
   {g: sphE, m: M4([.2, .04, .1], [0, 0, -.35], [.115, .022, .056])}, {g: sphE, m: M4([-.2, .04, .1], [0, 0, .35], [.115, .022, .056])}]);

  const fl = new THREE.Shape(); fl.moveTo(-.008, 0); fl.lineTo(.008, 0); fl.quadraticCurveTo(.012, -.008, .024, -.014); fl.lineTo(.026, -.052); fl.quadraticCurveTo(.026, -.062, .016, -.062); fl.lineTo(-.016, -.062);
  fl.quadraticCurveTo(-.026, -.062, -.026, -.052); fl.lineTo(-.024, -.014); fl.quadraticCurveTo(-.012, -.008, -.008, 0);
  const flag = new THREE.ExtrudeGeometry(fl, {depth: .0025, bevelEnabled: false, curveSegments: 4}); flag.translate(0, 0, -.00125); const stud = new THREE.CylinderGeometry(.0065, .0065, .009, 12); stud.rotateX(Math.PI / 2); stud.translate(0, -.005, 0);
  const tagM = s => M4([s * .25, .004, .108], [0, s * .35, 0]);
  const tags = merge([{g: flag, m: tagM(1)}, {g: stud, m: tagM(1)}, {g: flag, m: tagM(-1)}, {g: stud, m: tagM(-1)}]);
  const clipG = new THREE.SphereGeometry(1, 16, 10), cp = clipG.attributes.position, cv = new V3();
  for (let i = 0; i < cp.count; i++) { cv.fromBufferAttribute(cp, i); const r = Math.pow(Math.pow(Math.abs(cv.x), 4) + Math.pow(Math.abs(cv.y), 4) + Math.pow(Math.abs(cv.z), 4), -1 / 4); cv.multiplyScalar(r); cp.setXYZ(i, cv.x * .0175, cv.y * .01, cv.z * .005); }
  clipG.computeVertexNormals(); const clipM = tagM(1).multiply(M4([0, -.016, .0045])); clipG.applyMatrix4(clipM);
  const ledP = new V3(.011, .0035, .005).applyMatrix4(clipM); const clipC = new V3(0, 0, 0).applyMatrix4(clipM);
  const horns = merge([{g: new THREE.ConeGeometry(.028, .2, 8), m: M4([.12, .13, .12], [0, 0, -.9])}, {g: new THREE.ConeGeometry(.028, .2, 8), m: M4([-.12, .13, .12], [0, 0, .9])}]);

  const legUp = merge([{g: cyl(.115, .066, .5), m: M4([0, -.22, 0], [0, 0, 0], [1, 1, 1.25])}, {g: sph, m: M4([0, -.03, 0], [0, 0, 0], [.13, .14, .16])}, {g: sph, m: M4([0, -.49, 0], [0, 0, 0], [.068, .075, .07])}]);
  const legLow = merge([{g: cyl(.05, .043, .38), m: M4([0, -.19, 0])}, {g: sph, m: M4([0, -.39, 0], [0, 0, 0], [.052, .055, .054])}]);
  const hoof = cyl(.058, .07, .08); hoof.translate(0, -.44, 0);
  const tail = merge([{g: cyl(.022, .016, .78), m: M4([0, -.38, 0])}, {g: sph, m: M4([0, -.82, 0], [0, 0, 0], [.055, .13, .055])}]);
  return {body, head, horns, legUp, legLow, hoof, tail, tags, clip: clipG, ledP, clipC};
 }
 function cowMaterial(breed, seed) { const [a, b, patch] = BREEDS[breed] || BREEDS.Limusina; const m = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .82, envMapIntensity: .6});
  const U = {uCoatA: {value: TR.lin(a)}, uCoatB: {value: TR.lin(b)}, uPatch: {value: patch}, uSeed: {value: seed}, uHot: {value: 0}};
  TR.hook(m, .95, Object.assign(sh => { Object.assign(sh.uniforms, U);
   sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOP; varying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = aOP;');
   sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `
#include <common>\n varying vec3 vOP; uniform vec3 uCoatA, uCoatB; uniform float uPatch, uSeed, uHot; ${GL_NOISE}`)
    .replace('#include <map_fragment>', `
#include <map_fragment>
     float cn = trFbm(vec2(vOP.x * 2.6 + vOP.y * 1.9, vOP.z * 2.1 - vOP.y * 0.7) + uSeed);
     float pat = smoothstep(-0.03, 0.05, cn + (uPatch > 0.9 ? 0.0 : 0.25)) * step(0.5, uPatch + 0.4);
     float lowLeg = smoothstep(0.45, 0.3, vOP.y);
     vec3 cc = mix(uCoatA, uCoatB, uPatch > 0.9 ? pat * (1.0 - lowLeg) : clamp(cn * uPatch + 0.15 * smoothstep(0.9, 1.3, vOP.y), 0.0, 1.0));
     diffuseColor.rgb *= cc;
     trThermVar = 0.06 * smoothstep(0.8, 1.3, vOP.y) - 0.35 * smoothstep(0.55, 0.15, vOP.y) - 0.15 * smoothstep(0.6, 1.2, abs(vOP.z));`);
  }, {key: 'cow'})); m.userData.U = U; return m; }
 function buildCows() {
  const G = cowGeometry(), rnd = TR.rng(2026), dark = std(0x1d1814, {roughness: .7, heat: .5}), horn = std(0xd9cdb5, {roughness: .5, heat: .4});
  const tagMat = std(0xf2c230, {roughness: .55, heat: .3}), clipMat = std(0x2c3236, {roughness: .38, heat: .35}); W.cowG = G; W.clipMat = clipMat;
  const S = W.spots = {}; S.cap = TR.G(16, 4);
  const pA = TR.parcela('39100A00700133'), pB = TR.parcela('39100A00800191'), p2 = TR.parcela('39100A00700002'), p262 = TR.parcela('39100A00800262'), p238 = TR.parcela('39100A00700238');

  let ca = null; for (let k = 0; k < 600 && !ca; k++) { const c = TR.randomIn(pA, rnd, 30); const d = Math.hypot(c[0], c[1]); if (d > 90 && d < 190 && c[0] < -40) ca = c; } ca = ca || pA.c;
  S.herdA = TR.G(ca[0], ca[1]);
  let cb = null; for (let k = 0; k < 600 && !cb; k++) { const c = TR.randomIn(pB, rnd, 18); const n = TR.normal(c[0], c[1], 6); if (1 - n.y > .08) cb = c; } cb = cb || pB.c; S.herdB = TR.G(cb[0], cb[1]);

  const ring = pB.rings[0], bdist = (x, z) => Math.min(1e9, ...(W.bldRects || []).map(b => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])))); let bi = 0, bd = 1e9;
  ring.forEach(([x, z], i) => { const d = Math.hypot(x - cb[0], z - cb[1]) + (bdist(x, z) < 45 ? 1e5 : 0); if (d < bd) { bd = d; bi = i; } });
  const [ex, ez] = ring[bi], dx = ex - cb[0], dz = ez - cb[1], dl = Math.hypot(dx, dz) || 1; S.escape = TR.G(ex + dx / dl * 16, ez + dz / dl * 16); S.fenceGap = TR.G(ex, ez);
  S.robotA = TR.G(cb[0] - dx / dl * 28, cb[1] - dz / dl * 28);
  const herd = (p, c, n, R, breeds) => { for (let i = 0; i < n; i++) { let x, z, k = 0; do { const a = rnd() * 6.283, r = R * Math.sqrt(rnd()); x = c[0] + Math.cos(a) * r; z = c[1] + Math.sin(a) * r; k++; } while (k < 50 && !TR.inParcela(x, z, p)); addCow(x, z, breeds[(rnd() * breeds.length) | 0], p.ref); } };
  const addCow = (x, z, breed, ref, o = {}) => { const g = new THREE.Group(), mat = cowMaterial(breed, rnd() * 50); const body = new THREE.Mesh(G.body, mat); g.add(body);
   const head = new THREE.Group(); head.position.set(0, 1.28, 1.2); const hm = new THREE.Mesh(G.head, mat); head.add(hm); if (breed !== 'Limusina' || rnd() < .7) head.add(new THREE.Mesh(G.horns, horn)); g.add(head);
   const tg = new THREE.Mesh(G.tags, tagMat), cl = new THREE.Mesh(G.clip, clipMat); head.add(tg, cl);
   const legs = [[.2, .55], [-.2, .55], [.2, -.6], [-.2, -.6]].map(([lx, lz], k) => { const lg = new THREE.Group(); lg.position.set(lx, 1.0, lz); lg.add(new THREE.Mesh(G.legUp, mat));
    const kn = new THREE.Group(); kn.position.y = -.5; kn.add(new THREE.Mesh(G.legLow, mat), new THREE.Mesh(G.hoof, dark)); lg.add(kn); lg.userData.knee = kn; lg.userData.hind = k > 1; g.add(lg); return lg; });
   const tail = new THREE.Group(); tail.position.set(0, 1.28, -1.0); tail.add(new THREE.Mesh(G.tail, mat)); tail.rotation.x = .25; g.add(tail);
   g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); tg.castShadow = cl.castShadow = false;
   const sc = o.scale || (.92 + rnd() * .16); g.scale.setScalar(sc);
   const cow = {g, mat, head, legs, tail, clip: cl, x0: x, z0: z, ph: rnd() * 100, w1: .02 + rnd() * .03, w2: .015 + rnd() * .03, A: 2 + rnd() * 3, hdg0: rnd() * 6.283, ref, breed,
    id: 'ES' + (390000000000 + ((rnd() * 1e9) | 0)), nombre: ['Tostada', 'Morena', 'Paloma', 'Linda', 'Rubia', 'Gallarda', 'Careta', 'Pinta', 'Golondrina', 'Romera', 'Serrana', 'Lucera', 'Bonita', 'Gitana', 'Perla', 'Castaña', 'Mora', 'Canela', 'Estrella', 'Reina', 'Clavela', 'Duquesa', 'Flor', 'Jara'][W.cows.length % 24], pos: new V3(), script: null};
   W.cows.push(cow); W.scene.add(g); return cow; };
  herd(pA, ca, 12, 34, ['Limusina', 'Limusina', 'Asturiana', 'Parda', 'Tudanca']);
  herd(pB, cb, 6, 22, ['Monchina', 'Tudanca', 'Parda']);
  herd(p2, p2.c, 3, 20, ['Asturiana', 'Limusina']); herd(p262, p262.c, 2, 15, ['Limusina']);
  const esc = W.escaped = addCow(S.escape.x, S.escape.z, 'Monchina', pB.ref); esc.A = 0; esc.nombre = 'Tostada';
  W.updateCows(0, 0);
 }

 W.updateCows = (t, dt) => { W.cows.forEach(c => { let x, z, sp, hdg;
   if (c.script) { const s = c.script(t); x = s.x; z = s.z; sp = s.sp; hdg = s.hdg; }
   else { const a = c.ph + t * c.w1, b = c.ph * 1.7 + t * c.w2; x = c.x0 + c.A * Math.sin(a); z = c.z0 + c.A * Math.sin(b); const vx = c.A * c.w1 * Math.cos(a), vz = c.A * c.w2 * Math.cos(b); sp = Math.hypot(vx, vz) * 6; hdg = Math.atan2(vx, vz); }
   const y = TR.h(x, z); c.g.position.set(x, y, z); c.g.rotation.y = hdg; c.pos.set(x, y + 1.2, z);
   const n = TR.normal(x, z, 1.2); c.g.rotation.order = 'YXZ'; c.g.rotation.x = Math.atan2(n.z * Math.cos(hdg) + n.x * Math.sin(hdg), n.y) * .8;
   const gait = c.gait = (c.gait || 0) + dt * (1.5 + sp * 3.5), amp = Math.min(.45, sp * .5);

   c.legs.forEach((l, k) => { const ph = gait * 2 + (k === 0 || k === 3 ? 0 : Math.PI), sw = Math.sin(ph), fl = Math.max(0, Math.cos(ph)) * amp * 1.7;
    if (l.userData.hind) { l.rotation.x = .1 + sw * amp; l.userData.knee.rotation.x = -.2 - fl; } else { l.rotation.x = sw * amp; l.userData.knee.rotation.x = fl * 1.1; } });
   const graze = sp < .25 ? .5 + .5 * Math.sin(t * .2 + c.ph) : 0; c.head.rotation.x = .2 + graze * .75 + Math.sin(t * 1.3 + c.ph) * .04; c.head.rotation.y = Math.sin(t * .4 + c.ph) * .25;
   c.tail.rotation.z = Math.sin(t * 1.7 + c.ph) * .25; }); };


 const fiberTex = () => canvasTex(512, 512, (g, n) => { g.fillStyle = '#e6e5df'; g.fillRect(0, 0, n, n); const r = TR.rng(11); for (let i = 0; i < 3200; i++) { const x = r() * n, y = r() * n, a = r() * Math.PI, L = 6 + 26 * r(), c = 170 + Math.round(75 * r()); g.strokeStyle = `rgba(${c},${c},${c - 10},.5)`; g.lineWidth = .6 + 1.5 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + L * Math.cos(a), y + L * Math.sin(a)); g.stroke(); } }, 2);


 function buildBoxG4() {
  if (!C.buildInfraG4) return false; let b = null; try { b = C.buildInfraG4('box_pastor'); } catch (e) { console.warn('box G4', e); return false; }
  TR.prep(b, .16); b.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } });
  const S = W.spots, Y = .56; b.position.copy(S.cap); b.position.y = Math.min(TR.h(S.cap.x - 1.85, S.cap.z - 1.85), TR.h(S.cap.x + 1.85, S.cap.z - 1.85), TR.h(S.cap.x - 1.85, S.cap.z + 1.85), TR.h(S.cap.x + 1.85, S.cap.z + 1.85), TR.h(S.cap.x, S.cap.z)) - .04;
  b.rotation.y = Math.PI / 2; b.updateMatrixWorld(true);
  W.scene.add(b); W.dock = b; W.box = b; W.padY = b.position.y + Y; W.fiberTex = fiberTex();
  W.boxState = {apertura: 0, centrado: 1, carga: .92, led: 'ok', viento: 3, vientoDir: 30, cajon: 0};
  W.dockTop = b.localToWorld(new V3(-2.02, 3.4, -1.95));

  W.dockLed = new THREE.MeshBasicMaterial(); W.beacon = {material: {color: new Col()}}; W.sock = new THREE.Group(); W.sock.add(new THREE.Group());
  return true;
 }
 W.updateBox = t => { if (!W.box) return; const s = W.boxState; s.viento = 2.5 + (W.windK ? W.windK.value : 0) * 9; C.animateInfraG4(W.box, t, s); };

 function buildGarageG4() { if (!C.buildInfraG4 || !W.spots.robotA || !W.spots.fenceGap) return; const S = W.spots; let g = null;
  try { g = C.buildInfraG4('garaje_corzo', {estado: {puerta: 1, cargando: [.95, .55, true], luz: true}}); } catch (e) { console.warn('garaje G4', e); return; }
  TR.prep(g, .16); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const d = new V3(S.fenceGap.x - S.robotA.x, 0, S.fenceGap.z - S.robotA.z).normalize(), c = S.fenceGap.clone().addScaledVector(d, -21.5);
  const hs = [-1.6, 1.6].flatMap(a => [-1.6, 1.6].map(b => TR.h(c.x + a, c.z + b))); g.position.set(c.x, Math.min(...hs) - .03, c.z); g.rotation.y = -Math.atan2(d.z, d.x);
  W.scene.add(g); W.garage = g; }
 function buildDock() {
  if (buildBoxG4()) return;
  const cap = new THREE.Group(), ft = fiberTex(); W.fiberTex = ft;
  const panel = std(0xffffff, {map: ft, roughness: .78, heat: .16}), dark = std(0x2b3338, {roughness: .5, metalness: .4, heat: .2}), acc = std(0xf5b83d, {roughness: .45, heat: .15}), alu = std(0xbfc6cc, {roughness: .35, metalness: .85});
  const hexR = 1.75, base = new THREE.Mesh(new THREE.CylinderGeometry(hexR, hexR * 1.04, 1.25, 6), panel); base.position.y = .62; cap.add(base);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(hexR * 1.12, hexR * 1.16, .18, 6), std(0x777d80, {roughness: .9})); plinth.position.y = .09; cap.add(plinth);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6, rib = new THREE.Mesh(new THREE.BoxGeometry(.09, 1.28, .09), dark); rib.position.set(Math.cos(a) * hexR * .99, .64, Math.sin(a) * hexR * .99); cap.add(rib); }
  const ledMat = new THREE.MeshBasicMaterial({color: new Col(0, 2.4, 2.0)}); TR.hook(ledMat, .3); const led = new THREE.Mesh(new THREE.TorusGeometry(hexR * .985, .025, 6, 6), ledMat); led.rotation.x = Math.PI / 2; led.rotation.z = Math.PI / 6; led.position.y = 1.1; cap.add(led); W.dockLed = ledMat;

  const padTex = canvasTex(512, 512, (g, n) => { g.fillStyle = '#1d2226'; g.fillRect(0, 0, n, n); g.strokeStyle = '#f5b83d'; g.lineWidth = 16; g.beginPath(); g.arc(n / 2, n / 2, n * .4, 0, 7); g.stroke();
   g.fillStyle = '#e8e8e8'; g.font = 'bold 230px Bahnschrift, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', n / 2, n / 2 + 10);
   const r = TR.rng(36); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (r() > .5) { g.fillStyle = '#e8e8e8'; g.fillRect(40 + i * 14, 40 + j * 14, 14, 14); } g.strokeStyle = '#e8e8e8'; g.lineWidth = 4; g.strokeRect(36, 36, 64, 64); });
  const pad = new THREE.Mesh(new THREE.CircleGeometry(hexR * .9, 6), std(0xffffff, {map: padTex, roughness: .6})); pad.rotation.x = -Math.PI / 2; pad.rotation.z = Math.PI / 6; pad.position.y = 1.255; cap.add(pad);

  const roof = new THREE.Group(); const half = sgn => { const h = new THREE.Group(); const g = new THREE.CylinderGeometry(hexR * 1.03, hexR * 1.03, .14, 3, 1, false, sgn > 0 ? 0 : Math.PI, Math.PI);
   const m = new THREE.Mesh(g, acc); m.position.y = .07; h.add(m); const w = new THREE.Mesh(new THREE.BoxGeometry(.03, .14, hexR * 2.06), dark); w.position.set(sgn * .015, .07, 0); h.add(w);
   const lip = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, hexR * 1.6), std(0xffffff, {map: ft, roughness: .7})); lip.position.set(sgn * .55, .16, 0); h.add(lip); return h; };
  const rL = half(-1), rR = half(1); roof.add(rL, rR); roof.position.y = 1.27; cap.add(roof); W.roof = {L: rL, R: rR};

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, 4.2, 8), alu); mast.position.set(-1.6, 2.1, -1.2); cap.add(mast);
  const sock = new THREE.Group(), cone = new THREE.Mesh(new THREE.ConeGeometry(.16, .85, 12, 1, true), std(0xff6a2a, {side: THREE.DoubleSide, roughness: .8})); cone.rotation.z = -Math.PI / 2; cone.geometry.translate(0, -.42, 0);
  const piv = new THREE.Group(); piv.add(cone); sock.add(piv); sock.position.set(-1.6, 4.15, -1.2); cap.add(sock); W.sock = sock;
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.2, 6), dark); ant.position.set(-1.6, 4.8, -1.2); cap.add(ant);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({color: new Col(6, .3, .2)})); beacon.position.set(-1.6, 5.42, -1.2); cap.add(beacon); W.beacon = beacon;
  const sol = new THREE.Mesh(new THREE.BoxGeometry(1.6, .04, 1.0), std(0x1a2740, {roughness: .2, metalness: .3})); sol.position.set(-1.6, 3.0, -1.2); sol.rotation.set(.0, .4, -.55); cap.add(sol);
  cap.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const S = W.spots; cap.position.copy(S.cap); cap.position.y = Math.min(TR.h(S.cap.x - 1.8, S.cap.z), TR.h(S.cap.x + 1.8, S.cap.z), TR.h(S.cap.x, S.cap.z - 1.8), TR.h(S.cap.x, S.cap.z + 1.8)) - .05;
  W.scene.add(cap); W.dock = cap; W.padY = cap.position.y + 1.26;
 }
 W.setRoof = k => { if (W.box) { W.boxState.apertura = k; W.boxState.centrado = k > .02 ? 0 : 1; return; } const lift = Math.min(1, k * 3) * .25, slide = TR.ease.inOut((k - .25) / .75) * 2.05; W.roof.L.position.set(-slide, lift, 0); W.roof.R.position.set(slide, lift, 0); };


 function buildPRC() { W.prc = [];
  const mkPost = (p, h, kind) => { let g = null; try { g = C.buildInfraG4 ? C.buildInfraG4('prc2_poste', {semilla: 7 + W.prc.length}) : C.buildVehicle('poste_referenciador', {detail: 'media'}); } catch (e) { g = null; }
   if (!g) { g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, h, 8), std(0x9aa6ad)); m.position.y = h / 2; g.add(m); }
   TR.prep(g, .25); const wrap = new THREE.Group(); wrap.add(g);
   if (kind === 'rele') { const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 6, 8), std(0xa7aeb3, {metalness: .7, roughness: .4})); m.position.y = 3; wrap.add(m); g.position.y = 3.2; }
   const ringM = new THREE.MeshBasicMaterial({color: new Col(.3, 1.2, 3.0), transparent: true, opacity: .0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide});
   const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.55, 48), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = .2; wrap.add(ring);
   const lamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({color: new Col(.2, 1.5, 3.5)})); const g4p = !!C.buildInfraG4, topY = kind === 'rele' ? (g4p ? 6.15 : 6.9) : (g4p ? 2.98 : 3.15); lamp.position.y = topY; if (g4p) lamp.scale.setScalar(.6); wrap.add(lamp);
   wrap.position.copy(p); wrap.traverse(o => { if (o.isMesh) o.castShadow = true; }); W.scene.add(wrap); const o = {g: wrap, ring, lamp, kind, top: p.clone().add(new V3(0, topY, 0))}; W.prc.push(o); return o; };
  (TR.T.pasos_ref || []).forEach(p => mkPost(TR.L(p.lon, p.lat), 3, 'paso'));

 }


 W.physical = obj => { const cache = new Map(); obj.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.isMeshStandardMaterial || o.material.isMeshPhysicalMaterial) return; const m = o.material;
   if (cache.has(m)) { o.material = cache.get(m); return; } const p = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(p, m); p.defines = {STANDARD: '', PHYSICAL: ''};
   const coat = m.metalness < .5 && m.roughness < .6; p.clearcoat = coat ? .85 : (m.metalness > .5 ? .25 : 0); p.clearcoatRoughness = coat ? .12 : .3; p.envMapIntensity = m.metalness > .5 ? 1.35 : 1.1; if (m.roughness > .75) p.roughness = Math.min(1, m.roughness + .05);
   p.userData = Object.assign({}, m.userData, {trHooked: false}); TR.hook(p, m.userData.uHeat ? m.userData.uHeat.value : .3); cache.set(m, p); o.material = p; }); return obj; };
 function buildVehicles() {

  const G4 = !!(C.buildG4 && window.CUEVA_G4_MODELS && window.CUEVA_G4_MODELS.hexa_agricola); W.g4 = G4;
  const drone = W.drone = new THREE.Group(); let m = null; try { m = G4 ? C.buildG4('hexa_agricola') : C.buildVehicle('pa6', {detail: 'alta'}); } catch (e) { console.warn(e); }
  if (m) { TR.prep(m, .45); W.physical(m); drone.add(m); drone.userData.model = m; }
  drone.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(drone), sz = bb.getSize(new V3()); W.droneSize = sz; W.droneBottom = bb.min.y;

  const discM = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: {uTime: TR.FX.uTime, uK: {value: 0}},
   vertexShader: `${LOGV} varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#include <logdepthbuf_vertex>\n }`,
   fragmentShader: `${LOGF} varying vec2 vUv; uniform float uTime, uK; void main(){
#include <logdepthbuf_fragment>\n vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
    float bl = pow(0.5 + 0.5 * cos(2.0 * (a - uTime * 31.0)), 6.0); float al = (0.05 + 0.13 * bl) * smoothstep(1.0, 0.92, r) * smoothstep(0.08, 0.2, r) * uK; al += smoothstep(0.985, 0.95, r) * smoothstep(0.9, 0.97, r) * 0.12 * uK;
    gl_FragColor = vec4(vec3(0.05, 0.055, 0.06), al); }`});
  W.discMat = discM; W.rotors = [];
  if (m && G4) m.userData.g4.helices.forEach(h => { const gi = h.userData.giro; if (!gi) return; const c = new V3(); gi.getWorldPosition(c); drone.worldToLocal(c); const R = .3556;
   const d = new THREE.Mesh(new THREE.CircleGeometry(R, 56), discM); d.rotation.x = -Math.PI / 2; d.position.copy(c); d.position.y += .012; drone.add(d); W.rotors.push(d); });
  else if (m) m.userData.grupos.filter(G => G.name.startsWith('rotor_')).forEach(G => { const rb = new THREE.Box3().setFromObject(G), s = rb.getSize(new V3()), c = rb.getCenter(new V3()); const R = Math.max(s.x, s.z) / 2 || .38;
   const d = new THREE.Mesh(new THREE.CircleGeometry(R, 48), discM); d.rotation.x = -Math.PI / 2; drone.worldToLocal(c); d.position.copy(c); d.position.y += .01; drone.add(d); W.rotors.push(d); });

  const nl = (c, p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshBasicMaterial({color: c})); s.position.copy(p); drone.add(s); return s; };
  W.navR = nl(new Col(8, .2, .1), new V3(0, bb.max.y * .3, bb.min.z * .92)); W.navG = nl(new Col(.1, 8, .4), new V3(0, bb.max.y * .3, bb.max.z * .92)); W.navW = nl(new Col(9, 9, 9), new V3(bb.min.x * .9, bb.max.y * .3, 0));
  drone.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); W.scene.add(drone);
  const corzo = W.corzo = new THREE.Group(); let cm = null; try { cm = G4 && window.CUEVA_G4_MODELS.corzo_r3 ? C.buildG4('corzo_r3') : C.buildVehicle('corzo', {detail: 'alta'}); } catch (e) { console.warn(e); }
  if (cm) { TR.prep(cm, .5); W.physical(cm); corzo.add(cm); corzo.userData.model = cm; } corzo.traverse(o => { if (o.isMesh) o.castShadow = true; }); W.scene.add(corzo);
  const cl = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), new THREE.MeshBasicMaterial({color: new Col(.2, 3, 6)})); const cbb = new THREE.Box3().setFromObject(corzo); cl.position.set(cbb.max.x * .95, cbb.max.y * .8, 0); corzo.add(cl);
 }

 W.setDrone = (p, hdg = 0, rpm = 1900, t = 0, tilt = 0, roll = 0) => { const d = W.drone; d.position.copy(p); d.rotation.set(0, 0, 0); d.rotateY(hdg); d.rotateZ(-tilt); d.rotateX(roll);
  if (d.userData.model) { if (W.g4) C.animateG4(d.userData.model, t, {rpm: Math.max(rpm, 0), antena: W.droneAntena || 0, azimut: W.droneAzimut || 0}); else C.animateVehicle(d.userData.model, t, {rpm: Math.max(rpm, 0), v: 0}); } const k = TR.sat((rpm - 300) / 1000); W.discMat.uniforms.uK.value = k;
  const blink = (Math.floor(t * 1.4) % 2 === 0 && (t * 1.4 % 1) < .08) ? 1 : 0; W.navW.visible = blink && rpm > 0; W.navR.visible = W.navG.visible = rpm > 0; };


 function additive(color, extraU = {}, frag) { return new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  uniforms: Object.assign({uTime: TR.FX.uTime, uCol: {value: color}, uOp: {value: 0}, uProg: {value: 1}, uLen: {value: 100}}, extraU),
  vertexShader: `${LOGV} varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp;
#include <logdepthbuf_vertex>\n }`,
  fragmentShader: `${LOGF} varying vec2 vUv; varying vec3 vW; uniform float uTime, uOp, uProg, uLen; uniform vec3 uCol; ${GL_NOISE} void main(){
#include <logdepthbuf_fragment>\n ${frag} }`}); }
 W.additive = additive;
 const tubeAlong = (pts, r = .35, closed = false, seg) => { const c = new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', .2); return {geo: new THREE.TubeGeometry(c, seg || Math.min(2000, pts.length * 6), r, 6, closed), len: c.getLength(), curve: c}; };
 W.tubeAlong = tubeAlong;
 function buildFX() { const F = W.fx;

  const cg = new THREE.ConeGeometry(1, 1, 64, 1, true); cg.translate(0, -.5, 0);
  F.cone = new THREE.Mesh(cg, additive(new Col(.2, 1.4, 1.6), {}, `float b = smoothstep(0.82, 1.0, fract(vUv.y * 7.0 + uTime * 1.6)); float s = pow(0.5 + 0.5 * sin(vUv.x * 6.283 * 24.0 + uTime * 2.0), 8.0);
   float a = (0.05 + 0.45 * b + 0.12 * s) * pow(1.0 - vUv.y, 0.25) * uOp; gl_FragColor = vec4(uCol * a, 1.0);`)); F.cone.visible = false; F.cone.renderOrder = 8; W.scene.add(F.cone);

  F.rings = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 96), additive(new Col(.2, 1.6, 2.0), {}, `gl_FragColor = vec4(uCol * uOp, 1.0);`)); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 9; W.scene.add(m); F.rings.push(m); }

  F.routeMat = additive(new Col(1.6, .95, .25), {}, `float cf = smoothstep(8.0, 45.0, length(vW - cameraPosition)); float d = vUv.x * uLen; float on = step(vUv.x, uProg); float head = exp(-pow((vUv.x - uProg) * uLen / 6.0, 2.0)) * 6.0;
   float dash = smoothstep(0.35, 0.5, fract(d / 9.0 - uTime * 1.2)); gl_FragColor = vec4(uCol * (on * (0.35 + 0.65 * dash) + head) * uOp * cf, 1.0);`);

  F.outlines = TR.parcelas.map(p => { const r = p.rings[0], pts = []; for (let k = 0; k < r.length - 1; k++) { const [ax, az] = r[k], [bx, bz] = r[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 6)); for (let s = 0; s < n; s++) { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n; pts.push(new V3(x, TR.h(x, z) + 1.6, z)); } }
   const t = tubeAlong(pts, .55, true), m = new THREE.Mesh(t.geo, additive(new Col(.2, 1.3, 2.4), {}, `float d = vUv.x * uLen; float run = exp(-pow(fract(vUv.x - uTime * 0.07) * uLen / 40.0, 2.0)) * 3.0; float on = step(vUv.x, uProg);
    gl_FragColor = vec4(uCol * on * (0.6 + run) * uOp, 1.0);`)); m.material.uniforms.uLen.value = t.len; m.visible = false; m.renderOrder = 7; W.scene.add(m); return m; });

  const capTop = W.dockTop || W.dock.position.clone().add(new V3(-1.6, 5.4, -1.2));
  F.links = W.prc.map((o, i) => { const a = o.top, b = capTop, mid = a.clone().lerp(b, .5); mid.y += a.distanceTo(b) * .18; const pts = new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(80);
   const t = tubeAlong(pts, .7), m = new THREE.Mesh(t.geo, additive(o.kind === 'rele' ? new Col(1.2, .6, 2.6) : new Col(.3, 1.6, 2.4), {}, `float p = exp(-pow(fract(vUv.x * 3.0 - uTime * 0.6) * uLen / 3.0 / 25.0, 2.0)) * 4.0; gl_FragColor = vec4(uCol * (0.25 + p) * uOp, 1.0);`));
   m.material.uniforms.uLen.value = t.len; m.visible = false; W.scene.add(m); return m; });

  F.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2), additive(new Col(.25, 1.0, 2.2), {}, `float lat = vUv.y, lon = vUv.x;
   vec2 g = vec2(lon * 96.0, lat * 30.0); vec2 gg = abs(fract(g) - 0.5); float line = smoothstep(0.47, 0.5, max(gg.x, gg.y));
   float sweep = pow(fract(lon - uTime * 0.12), 18.0) * 2.0; float edge = smoothstep(0.75, 1.0, 1.0 - lat) * 0.5; float a = (line * 0.25 + sweep * 0.5 + edge * 0.6 + 0.03) * uOp; gl_FragColor = vec4(uCol * a, 1.0);`));
  F.dome.visible = false; F.dome.renderOrder = 10; W.scene.add(F.dome);

  const NP = 600, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3)); pg.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(NP * 3), 3)); pg.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(NP), 1));
  F.packets = new THREE.Points(pg, new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: {uScale: {value: 600}},
   vertexShader: `${LOGV} attribute vec3 aC; attribute float aS; varying vec3 vC; uniform float uScale; void main(){ vC = aC; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS * uScale / max(-mv.z, 1.0); gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>\n }`,
   fragmentShader: `${LOGF} varying vec3 vC; void main(){
#include <logdepthbuf_fragment>\n vec2 p = gl_PointCoord - 0.5; float d = length(p); float a = exp(-d * d * 28.0) + exp(-d * 9.0) * 0.25; gl_FragColor = vec4(vC * a, 1.0); }`}));
  F.packets.frustumCulled = false; F.packets.renderOrder = 11; W.scene.add(F.packets); F.NP = NP;

  const ND = 900, dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3), 3)); dg.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(ND), 1));
  F.dust = new THREE.Points(dg, new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms: Object.assign({}, TR.FX),
   vertexShader: `${LOGV} attribute float aA; varying float vA; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = 90.0 / max(-mv.z, 1.0); gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>\n }`,
   fragmentShader: `${LOGF} uniform vec3 uSunCol, uAmb; varying float vA; void main(){
#include <logdepthbuf_fragment>\n float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA; gl_FragColor = vec4((uAmb * 1.4 + uSunCol * 0.6) * vec3(0.55, 0.5, 0.38), a * 0.45); }`}));
  F.dust.frustumCulled = false; F.dust.visible = false; W.scene.add(F.dust); F.ND = ND;

  const NR = 7000, rg = new THREE.BufferGeometry(), rp = new Float32Array(NR * 6), rs = TR.rng(9); F.rainSeed = new Float32Array(NR * 3); for (let i = 0; i < NR; i++) F.rainSeed.set([rs(), rs(), rs()], i * 3);
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); F.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({fog: false, color: new Col(.55, .62, .75), transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false}));
  F.rain.frustumCulled = false; F.rain.visible = false; W.scene.add(F.rain); F.NR = NR;

  const NW = 2600, wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NW * 6), 3)); wg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NW * 6), 3));
  F.wind = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({fog: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); F.wind.frustumCulled = false; F.wind.visible = false; W.scene.add(F.wind); F.NW = NW;
  F.windP = new Float32Array(NW * 4); const wr = TR.rng(4); for (let i = 0; i < NW; i++) F.windP.set([(wr() - .5) * 2400, (wr() - .5) * 2400, 8 + wr() * 70, wr()], i * 4);

  F.bolt = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({fog: false, color: new Col(12, 12, 16), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false})); F.bolt.frustumCulled = false; F.bolt.visible = false; W.scene.add(F.bolt);

  F.alert = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.0, 64), additive(new Col(3.2, .35, .25), {}, `gl_FragColor = vec4(uCol * uOp, 1.0);`)); F.alert.rotation.x = -Math.PI / 2; F.alert.visible = false; W.scene.add(F.alert);
 }
 W.makeRoute = pts => { const F = W.fx; if (F.route) { W.scene.remove(F.route); F.route.geometry.dispose(); } const t = tubeAlong(pts, .32); F.route = new THREE.Mesh(t.geo, F.routeMat); F.routeMat.uniforms.uLen.value = t.len; F.route.renderOrder = 6; F.route.frustumCulled = false; W.scene.add(F.route); return t.curve; };
 W.makeBolt = (top, ground, seed) => { const r = TR.rng(seed), segs = []; const branch = (a, b, depth, w) => { if (depth === 0) { segs.push(a.x, a.y, a.z, b.x, b.y, b.z); return; } const m = a.clone().lerp(b, .5); const L = a.distanceTo(b); m.x += (r() - .5) * L * .32; m.z += (r() - .5) * L * .32; m.y += (r() - .5) * L * .12;
   branch(a, m, depth - 1, w); branch(m, b, depth - 1, w); if (depth > 3 && r() < .35) { const e = m.clone().add(new V3((r() - .5) * L * .7, -L * .45, (r() - .5) * L * .7)); branch(m, e, depth - 3, w * .5); } };
  branch(top, ground, 8, 1); W.fx.bolt.geometry.dispose(); W.fx.bolt.geometry = new THREE.BufferGeometry(); W.fx.bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3)); };


 const shellMat = (col, k = 2.2) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: {uOp: {value: 0}, uCol: {value: col}, uTime: TR.FX.uTime, uK: {value: k}},
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; vY = position.y; gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform float uOp, uTime, uK; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float rim = pow(f, uK); float sc = 0.6 + 0.4 * sin(vY * 34.0 - uTime * 2.5); gl_FragColor = vec4(uCol * (rim * (1.0 + 0.25 * sc) + 0.035) * uOp, 1.0); }'});
 const glowMat = col => new THREE.ShaderMaterial({transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, uniforms: {uOp: {value: 0}, uCol: {value: col}},
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform float uOp; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; void main(){ float c = pow(abs(dot(normalize(vN), normalize(vV))), 3.0); gl_FragColor = vec4(uCol * c * uOp, 1.0); }'});
 W.shellMat = shellMat;

 function buildOrbita(x, z, solar, ry) { const g = new THREE.Group(), galv = std(0xa9b0b4, {metalness: .7, roughness: .4, heat: .1}), white = std(0xe9e7e0, {roughness: .5, heat: .2}), dark = std(0x2b3135, {roughness: .45, heat: .2});
  const y0 = Math.min(TR.h(x - .5, z - .5), TR.h(x + .5, z - .5), TR.h(x - .5, z + .5), TR.h(x + .5, z + .5)) - .05; g.position.set(x, y0, z); g.rotation.y = ry;
  const add = (geo, m, px, py, pz, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.set(rx, 0, rz); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(.9, .2, .9), std(0x8d8a83, {roughness: .95, heat: .1}), 0, .1, 0);
  add(new THREE.CylinderGeometry(.045, .055, 6.2, 10), galv, 0, 3.2, 0);
  add(new THREE.BoxGeometry(.44, .54, .2), white, 0, 1.75, .16); add(new THREE.BoxGeometry(.46, .03, .22), white, 0, 2.04, .16); add(new THREE.BoxGeometry(.06, .5, .06), galv, 0, 1.75, .05);
  const ledM = new THREE.MeshBasicMaterial({color: new Col(.2, 4, 1.4)}); add(new THREE.SphereGeometry(.014, 8, 6), ledM, .15, 1.95, .265);
  add(new THREE.CylinderGeometry(.014, .014, .2, 8), dark, .14, 2.14, .16);
  add(new THREE.CylinderGeometry(.03, .03, .12, 8), dark, 0, 6.33, 0); add(new THREE.CylinderGeometry(.009, .016, 1.4, 8), white, 0, 7.08, 0);
  add(new THREE.CylinderGeometry(.012, .012, .7, 6), galv, 0, 5.6, .18, Math.PI / 2); add(new THREE.CylinderGeometry(.006, .01, .6, 6), white, 0, 5.85, .5);
  if (solar) { const pan = new THREE.Group(); pan.position.set(0, 3.3, -.12); pan.rotation.x = -.62; g.add(pan);
   const pm = new THREE.Mesh(new THREE.BoxGeometry(1.05, .035, .72), std(0x1a2740, {roughness: .22, metalness: .35, heat: .2})); pm.position.z = -.38; pm.castShadow = true; pan.add(pm);
   const fr = new THREE.Mesh(new THREE.BoxGeometry(1.09, .03, .76), galv); fr.position.set(0, -.012, -.38); pan.add(fr);
   add(new THREE.BoxGeometry(.36, .3, .24), white, 0, 1.05, .14); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 64), W.additive(new Col(.5, 1.9, 1.2), {}, 'gl_FragColor = vec4(uCol * uOp, 1.0);')); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 9; ring.visible = false; W.scene.add(ring);
  W.scene.add(g); g.updateMatrixWorld(true); return {g, ring, led: ledM, solar, kind: 'orbita', top: new V3(x, y0 + 7.6, z), box: g.localToWorld(new V3(0, 1.75, .3))}; }
 function buildCampo() {
  const S = W.spots, K = W.campo = {points: [], troughs: []}, rnd = TR.rng(77);
  const pA = TR.parcela('39100A00700133'), pB = TR.parcela('39100A00800191');
  const fr = ref => (W.fenceRings.find(f => f.ref === ref) || {}).ring || [];
  const ringA = fr(pA.ref), ringB = fr(pB.ref);
  const nearest = (ring, p) => { let bi = 0, bd = 1e9; ring.forEach(([x, z], i) => { const d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const at = (ring, i) => ring[((i % ring.length) + ring.length) % ring.length];
  const frame = (ring, i, par) => { const a = at(ring, i - 1), b = at(ring, i + 1), p = at(ring, i); let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
   let nx = -tz, nz = tx; if (!TR.inParcela(p[0] + nx * 3, p[1] + nz * 3, par)) { nx = -nx; nz = -nz; } return {p, t: [tx, tz], n: [nx, nz]}; };
  const ground = (x, z, r) => Math.min(TR.h(x, z), TR.h(x - r, z - r), TR.h(x + r, z - r), TR.h(x - r, z + r), TR.h(x + r, z + r)) - .03;
  const ringMesh = col => { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 64), W.additive(col, {}, 'gl_FragColor = vec4(uCol * uOp, 1.0);')); m.rotation.x = -Math.PI / 2; m.renderOrder = 9; m.visible = false; W.scene.add(m); return m; };
  const place = (id, x, z, rotY, kind, hTop, opts, foot = 1) => { let g = null; try { g = C.buildInfraG4(id, opts || {}); } catch (e) { console.warn(id, e); return null; }
   TR.prep(g, .2); g.traverse(o => { if (o.isMesh) { o.castShadow = kind !== 'piedra'; o.receiveShadow = true; } });
   g.position.set(x, ground(x, z, foot), z); g.rotation.y = rotY; W.scene.add(g);
   const o = {g, id, kind, top: new V3(x, g.position.y + hTop, z), ring: ringMesh(kind === 'bebedero' ? new Col(.4, 1.3, 2.6) : new Col(.7, 2.0, .6))}; K.points.push(o); return o; };
  const rotZ = (tx, tz) => Math.atan2(tx, tz), rotX = (nx, nz) => Math.atan2(-nz, nx);

  const iA = nearest(ringA, S.herdA), fG = frame(ringA, iA, pA);
  K.gate = place('ant_paso', fG.p[0], fG.p[1], rotZ(fG.t[0], fG.t[1]), 'paso', 1.9, {variante: 'conjunto'}, 1.4);
  K.ringB = pB.rings[0].map(([x, z]) => [x, z]); K.ringA = pA.rings[0].map(([x, z]) => [x, z]);

  if (K.gate) { const pg = K.gate.g.getObjectByName('Portera de madera'); if (pg) { K.gate.leaf = pg; pg.rotation.y = 110 * Math.PI / 180; } }

  K.orbitas = [];
  { let best = null; (W.bldRings || []).forEach(r => r.forEach(([x, z]) => { const d = Math.hypot(x - S.cap.x, z - S.cap.z); if (d < 9 || d > 70) return; if (!best || d < best.d) best = {x, z, d, r}; }));
   if (best) { const cx = best.r.reduce((a, q) => a + q[0], 0) / best.r.length, cz = best.r.reduce((a, q) => a + q[1], 0) / best.r.length, ox = best.x - cx, oz = best.z - cz, l = Math.hypot(ox, oz) || 1;
    K.orbitas.push(buildOrbita(best.x + ox / l * 1.6, best.z + oz / l * 1.6, false, Math.atan2(ox, oz))); }
   else K.orbitas.push(buildOrbita(S.cap.x + 12, S.cap.z - 8, false, 0));
   const p2 = TR.parcela('39100A00700002'), r2 = TR.rng(5); let hi = null; for (let k = 0; k < 260; k++) { const [x, z] = TR.randomIn(p2, r2, 10), y = TR.h(x, z); if (!hi || y > hi.y) hi = {x, z, y}; }
   if (hi) K.orbitas.push(buildOrbita(hi.x, hi.z, true, 0)); }
  K.gw = K.orbitas[0];

  const trough = (c, par, minR, maxR, faceTo) => { let best = null; for (let k = 0; k < 90; k++) { const a = rnd() * 6.283, r = minR + rnd() * (maxR - minR), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    if (!TR.inParcela(x, z, par) || !TR.inParcela(x + 4, z, par) || !TR.inParcela(x - 4, z, par) || !TR.inParcela(x, z + 4, par) || !TR.inParcela(x, z - 4, par)) continue;
    const n = TR.normal(x, z, 3), sl = 1 - n.y; if (!best || sl < best.sl) best = {x, z, sl}; }
   if (!best) best = {x: c.x + minR, z: c.z}; const f = faceTo || c, ry = rotX(f.x - best.x, f.z - best.z);
   const o = place('ant_bebedero', best.x, best.z, ry, 'bebedero', .7, {}, 1.8); if (o) { o.front = new V3(Math.cos(ry), 0, -Math.sin(ry)); o.along = new V3(Math.sin(ry), 0, Math.cos(ry)); K.troughs.push(o); } return o; };
  K.troughA = trough(S.herdA, pA, 16, 26); K.troughB = trough(S.herdB, pB, 10, 18);

  const herdA = W.cows.filter(c => c.ref === pA.ref); const hc = K.hcow = herdA[2] || herdA[0]; K.calf = herdA[3] || herdA[1]; K.down = herdA[9] || herdA[4]; K.clipCow = herdA[6] || herdA[0];
  hc.nombre = 'Golondrina'; if (K.calf) K.calf.nombre = 'Garbosa'; if (K.down) K.down.nombre = 'Marquesa';

  { const led = new THREE.Mesh(new THREE.SphereGeometry(.0024, 10, 8), new THREE.MeshBasicMaterial({color: new Col(.2, 5, 1.6)})); led.position.copy(W.cowG.ledP); K.clipCow.head.add(led); K.led = led; }
  K.shells = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), shellMat(new Col(.6, 1.5, 2.4), 5.0)); m.visible = false; m.renderOrder = 11; W.scene.add(m); K.shells.push(m); }

  const stays = [['39100A00700133', 1, 8], ['39100A00700002', 9, 15], ['39100A00800191', 16, 25], ['39100A00800262', 26, 30]];
  const rr = TR.rng(404), pts = [], marks = []; let prev = null;
  stays.forEach(([ref, d0, d1], si) => { const p = TR.parcela(ref); const cand = []; for (let k = 0; k < 9; k++) cand.push(TR.randomIn(p, rr, 14));
   const ord = []; let cur = prev || cand[0]; while (cand.length) { let bi = 0, bd = 1e9; cand.forEach((c, i) => { const d = Math.hypot(c[0] - cur[0], c[1] - cur[1]); if (d < bd) { bd = d; bi = i; } }); cur = cand.splice(bi, 1)[0]; ord.push(cur); }
   if (prev) { const [ax, az] = prev, [bx, bz] = ord[0], L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(L / 25)); for (let s = 1; s < n; s++) { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n; pts.push(new V3(x, TR.h(x, z) + 3, z)); } }
   marks.push({ref, d0, d1, i0: pts.length, c: p.c}); ord.forEach(([x, z], k) => { if (k) { const [ax, az] = ord[k - 1]; for (let s = 1; s < 3; s++) { const u = s / 3, xx = ax + (x - ax) * u, zz = az + (z - az) * u; pts.push(new V3(xx, TR.h(xx, zz) + 3, zz)); } } pts.push(new V3(x, TR.h(x, z) + 3, z)); });
   marks[si].i1 = pts.length - 1; prev = ord[ord.length - 1]; });
  const tm = W.additive(new Col(2.1, 1.25, .35), {}, 'float d = vUv.x * uLen; float on = step(vUv.x, uProg); float head = exp(-pow((vUv.x - uProg) * uLen / 30.0, 2.0)) * 4.0; float dash = 0.5 + 0.5 * smoothstep(0.3, 0.5, fract(d / 40.0 - uTime * 0.8)); gl_FragColor = vec4(uCol * (on * dash * 0.7 + head) * uOp, 1.0);');
  const tb = W.tubeAlong(pts, 3.6, false, Math.min(2400, pts.length * 8)); tm.uniforms.uLen.value = tb.len; const tmesh = new THREE.Mesh(tb.geo, tm); tmesh.visible = false; tmesh.frustumCulled = false; tmesh.renderOrder = 7; W.scene.add(tmesh);

  const curve = tb.curve, N = pts.length, L = curve.getLengths(N - 1), tot = L[L.length - 1] || 1; marks.forEach(m => { m.u0 = L[Math.min(L.length - 1, m.i0)] / tot; m.u1 = L[Math.min(L.length - 1, m.i1)] / tot; });
  K.trail = {mesh: tmesh, mat: tm, curve, marks, uOfDay: d => { for (let i = 0; i < marks.length; i++) { const m = marks[i]; if (d <= m.d1) { if (d < m.d0) return m.u0; return m.u0 + (m.u1 - m.u0) * (d - m.d0) / Math.max(1, m.d1 - m.d0); } const nx = marks[i + 1]; if (nx && d < nx.d0) return m.u1 + (nx.u0 - m.u1) * (d - m.d1) / (nx.d0 - m.d1); } return 1; }};
 }


 function buildStudio() {
  const s = W.studio = new THREE.Scene(); s.background = new Col(.004, .008, .014);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms: {uTime: TR.FX.uTime},
   vertexShader: `${LOGV} varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp;
#include <logdepthbuf_vertex>\n }`,
   fragmentShader: `${LOGF} varying vec3 vW; uniform float uTime; void main(){
#include <logdepthbuf_fragment>\n vec2 g = vW.xz; vec2 a = abs(fract(g) - 0.5) / fwidth(g); vec2 b = abs(fract(g / 5.0) - 0.5) / fwidth(g / 5.0);
    float l = (1.0 - smoothstep(0.0, 1.0, min(a.x, a.y))) * 0.25 + (1.0 - smoothstep(0.0, 1.2, min(b.x, b.y))) * 0.6; float f = exp(-length(vW.xz) / 9.0);
    float ring = exp(-pow((length(vW.xz) - mod(uTime * 2.0, 14.0)) * 2.0, 2.0)) * 0.6; gl_FragColor = vec4(vec3(0.15, 0.6, 1.0) * (l + ring) * f, 1.0); }`}));
  floor.rotation.x = -Math.PI / 2; s.add(floor);
  const k1 = new THREE.DirectionalLight(new Col(1, .85, .7), 1.3); k1.position.set(4, 6, 3); const k2 = new THREE.DirectionalLight(new Col(.3, .6, 1.4), 1.3); k2.position.set(-5, 3, -4); const k3 = new THREE.DirectionalLight(new Col(1, 1, 1), .6); k3.position.set(0, -3, 5); s.add(k1, k2, k3);
  s.add(new THREE.AmbientLight(new Col(.05, .07, .1), 1));

  const es = new THREE.Scene();   es.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), new THREE.MeshBasicMaterial({color: new Col(.012, .015, .02), side: THREE.BackSide}))); [[0, 9, 0, 8, .2, 3, 1.6], [7, 3, 0, .2, 4, 6, .9], [-7, 3, 2, .2, 3, 4, .6]].forEach(([x, y, z, w, h, d, e]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({color: new Col(e, e, e * 1.05)})); m.position.set(x, y, z); es.add(m); });
  s.environment = W.pmrem.fromScene(es, .02).texture;
  const add = (id, x) => { let g = null; try { g = C.buildVehicle(id, {detail: 'alta'}); } catch (e) { return null; } TR.prep(g, .3); W.physical(g); g.position.x = x; s.add(g); return g; };
  const addG4 = id => { let g = null; try { g = C.buildG4(id); } catch (e) { return null; } TR.prep(g, .3); W.physical(g); s.add(g); return g; };
  if (W.g4) { W.studioDrone = addG4('hexa_agricola'); W.studioCorzo = addG4('corzo_r3'); W.studioTruss = null; W.studioAlmacen = addG4('hexa_almacen'); }
  else { W.studioDrone = add('pa6', 0); W.studioTruss = add('r4c_cercha', 0); W.studioCorzo = add('corzo_cercha', 0); }
  if (W.studioTruss) { const ov = C.buildStressOverlay && C.buildStressOverlay('r4c_cercha', null, {radio: .012}); if (ov) { TR.prep(ov, .3); ov.traverse(o => { if (o.material) { o.material.color = o.material.color || new Col(1, 1, 1); } }); W.studioTruss.add(ov); W.studioStress = ov; } }
  W.studioCam = new THREE.PerspectiveCamera(30, 16 / 9, .05, 500);
 }
})();
