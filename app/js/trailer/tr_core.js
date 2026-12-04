'use strict';
window.C = window.C || {};
C.clamp = C.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
C.geo = C.geo || {
 ll2utm(lon, lat) { const a=6378137,f=1/298.257222101,k0=.9996,n=f/(2-f),A=a/(1+n)*(1+n*n/4+n**4/64);
  const al=[n/2-2*n*n/3+5*n**3/16,13*n*n/48-3*n**3/5,61*n**3/240],e=Math.sqrt(f*(2-f));
  const phi=lat*Math.PI/180,lam=(lon+3)*Math.PI/180,t=Math.sinh(Math.atanh(Math.sin(phi))-e*Math.atanh(e*Math.sin(phi)));
  const xi=Math.atan2(t,Math.cos(lam)),eta=Math.atanh(Math.sin(lam)/Math.sqrt(1+t*t));let X=xi,E=eta;
  for(let j=1;j<=3;j++){X+=al[j-1]*Math.sin(2*j*xi)*Math.cosh(2*j*eta);E+=al[j-1]*Math.cos(2*j*xi)*Math.sinh(2*j*eta)}
  return [500000+k0*A*E,k0*A*X]; },
 utm2ll(x, y) { const a=6378137,f=1/298.257222101,k0=.9996,n=f/(2-f),A=a/(1+n)*(1+n*n/4+n**4/64);
  const be=[n/2-2*n*n/3+37*n**3/96,n*n/48+n**3/15,17*n**3/480],de=[2*n-2*n*n/3-2*n**3,7*n*n/3-8*n**3/5,56*n**3/15];
  const xi=y/(k0*A),eta=(x-500000)/(k0*A);let X=xi,E=eta;
  for(let j=1;j<=3;j++){X-=be[j-1]*Math.sin(2*j*xi)*Math.cosh(2*j*eta);E-=be[j-1]*Math.cos(2*j*xi)*Math.sinh(2*j*eta)}
  const chi=Math.asin(Math.sin(X)/Math.cosh(E));let lat=chi;for(let j=1;j<=3;j++)lat+=de[j-1]*Math.sin(2*j*chi);
  return [-3+Math.atan2(Math.sinh(E),Math.cos(X))*180/Math.PI, lat*180/Math.PI]; },
};

const TR = window.TR = {};
(() => {
 const V3 = THREE.Vector3;

 TR.lerp = (a, b, t) => a + (b - a) * t;
 TR.sat = t => t < 0 ? 0 : t > 1 ? 1 : t;
 TR.smooth = t => (t = TR.sat(t), t * t * (3 - 2 * t));
 TR.smoother = t => (t = TR.sat(t), t * t * t * (t * (t * 6 - 15) + 10));
 TR.ease = {
  inOut: t => (t = TR.sat(t), t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: t => (t = TR.sat(t), 1 - Math.pow(1 - t, 3)),
  in: t => (t = TR.sat(t), t * t * t),
  outExpo: t => (t = TR.sat(t), t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutSine: t => (t = TR.sat(t), -(Math.cos(Math.PI * t) - 1) / 2),
  outBack: t => (t = TR.sat(t), 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2)),
 };
 TR.range = (t, a, b) => TR.sat((t - a) / (b - a));
 TR.pulse = (t, a, b, f = .4) => TR.smooth(TR.range(t, a, a + f)) * (1 - TR.smooth(TR.range(t, b - f, b)));
 TR.rng = seed => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

 const fract = x => x - Math.floor(x);
 const hash = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);
 TR.noise = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1; };
 TR.fbm = (x, y, o = 5) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * TR.noise(x * f, y * f); n += a; a *= .5; f *= 2.03; } return s / n; };
 TR.ridge = (x, y, o = 5) => { let s = 0, a = .5, f = 1, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(TR.noise(x * f, y * f)); r *= r; s += a * r * w; w = C.clamp(r * 1.4, 0, 1); n += a; a *= .5; f *= 2.07; } return s / n; };

 const T = TR.T = window.CUEVA_T2, G = TR.GIS = window.CUEVA_GIS, R = G.resumen;
 const bx = TR.bx = R.base_propuesta.utm[0], by = TR.by = R.base_propuesta.utm[1], zb = TR.zb = R.base_propuesta.cota_m;
 const d10 = T.dem10;
 TR.ext = {x0: T.x0 - bx, x1: T.x0 + (d10.nx - 1) * d10.cell - bx, n0: T.y0 - by, n1: T.y0 + (d10.ny - 1) * d10.cell - by};

 const g = (i, j) => d10.z[C.clamp(j, 0, d10.ny - 1) * d10.nx + C.clamp(i, 0, d10.nx - 1)];
 const cr = (p0, p1, p2, p3, t) => p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
 TR.demUTM = (x, y) => { const fx = C.clamp((x - T.x0) / d10.cell, 0, d10.nx - 1.0001), fy = C.clamp((y - T.y0) / d10.cell, 0, d10.ny - 1.0001); const i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j;
  const r = k => cr(g(i - 1, j + k), g(i, j + k), g(i + 1, j + k), g(i + 2, j + k), tx); return cr(r(-1), r(0), r(1), r(2), ty); };

 TR.farUTM = (x, y) => { const cx = C.clamp(x, T.x0, T.x0 + (d10.nx - 1) * d10.cell), cy = C.clamp(y, T.y0, T.y0 + (d10.ny - 1) * d10.cell), d = Math.hypot(x - cx, y - cy);
  const e = TR.demUTM(cx, cy); if (d <= 0) return e; const w = TR.smooth(d / 2600), w2 = TR.sat(d / 400);
  const mnt = 160 + 820 * TR.ridge(x / 5200 + 3.1, y / 5200 - 1.7, 6) + 300 * TR.smooth((d - 4000) / 9000);
  return e + (mnt - e) * w + w2 * 28 * TR.fbm(x / 420, y / 420, 4); };

 TR.h = (wx, wz) => { const x = wx + bx, y = -wz + by; const inX = x >= T.x0 && x <= T.x0 + (d10.nx - 1) * d10.cell && y >= T.y0 && y <= T.y0 + (d10.ny - 1) * d10.cell; return (inX ? TR.demUTM(x, y) : TR.farUTM(x, y)) - zb; };
 TR.normal = (wx, wz, e = 2) => new V3(TR.h(wx - e, wz) - TR.h(wx + e, wz), 2 * e, TR.h(wx, wz - e) - TR.h(wx, wz + e)).normalize();
 TR.L = (lon, lat, agl = 0) => { const [x, y] = C.geo.ll2utm(lon, lat); const wx = x - bx, wz = -(y - by); return new V3(wx, TR.h(wx, wz) + agl, wz); };
 TR.U = (x, y, agl = 0) => { const wx = x - bx, wz = -(y - by); return new V3(wx, TR.h(wx, wz) + agl, wz); };
 TR.G = (wx, wz, agl = 0) => new V3(wx, TR.h(wx, wz) + agl, wz);

 TR.parcelas = G.parcelas.features.map(f => { const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const rings = polys.map(p => p[0].map(([lo, la]) => { const [x, y] = C.geo.ll2utm(lo, la); return [x - bx, -(y - by)]; }));
  let cx = 0, cz = 0, n = 0; rings[0].forEach(([x, z]) => { cx += x; cz += z; n++; });
  return {ref: f.properties.refcat, nombre: f.properties.nombre, rings, c: [cx / n, cz / n]}; });
 TR.parcela = ref => TR.parcelas.find(p => p.ref.startsWith(ref));
 TR.inRing = (x, z, r) => { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) ins = !ins; } return ins; };
 TR.inParcela = (x, z, p) => p.rings.some(r => TR.inRing(x, z, r));
 TR.randomIn = (p, rnd, margin = 6) => { const r = p.rings[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; r.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
  for (let k = 0; k < 400; k++) { const x = x0 + (x1 - x0) * rnd(), z = z0 + (z1 - z0) * rnd(); if (TR.inParcela(x, z, p) && TR.inParcela(x + margin, z, p) && TR.inParcela(x - margin, z, p) && TR.inParcela(x, z + margin, p) && TR.inParcela(x, z - margin, p)) return [x, z]; } return p.c.slice(); };

 TR.path = pts => { const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new V3(...p)), false, 'centripetal', .5); c.arcLengthDivisions = 400; return c; };
 TR.at = (curve, t) => curve.getPointAt(TR.sat(t));

 TR.FX = {
  uSunDir: {value: new V3(0, 1, 0)}, uSunFog: {value: new THREE.Color(1, .8, .6)}, uFogDens: {value: .00035}, uFogFall: {value: .0022}, uFogBase: {value: 0},
  uHaze: {value: .00006}, uThermal: {value: 0}, uTime: {value: 0},
 };
 const S = THREE.ShaderChunk;
 S.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogWorldPos;\n#endif';
 S.fog_vertex = `#ifdef USE_FOG
  vec4 trWp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
   trWp = instanceMatrix * trWp;
  #endif
  vFogWorldPos = (modelMatrix * trWp).xyz;
 #endif`;
 S.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying vec3 vFogWorldPos;
  uniform vec3 uSunDir; uniform vec3 uSunFog; uniform float uFogDens; uniform float uFogFall; uniform float uFogBase; uniform float uHaze; uniform float uThermal; uniform float uHeat;
  float trThermVar = 0.0;
 #endif`;
 S.fog_fragment = `#ifdef USE_FOG
  vec3 trV = vFogWorldPos - cameraPosition; float trD = length(trV); vec3 trRd = trV / max(trD, 1e-3);
  float trK = trRd.y * uFogFall; float trF = abs(trK) < 1e-5 ? trD : (1.0 - exp(-trD * trK)) / trK;
  float trFog = 1.0 - exp(-uFogDens * exp(-(cameraPosition.y - uFogBase) * uFogFall) * trF);
  trFog = 1.0 - (1.0 - trFog) * exp(-trD * uHaze);
  float trSun = pow(max(dot(trRd, uSunDir), 0.0), 7.0);
  vec3 trFc = mix(fogColor, uSunFog, trSun); trFc = mix(trFc, trFc * vec3(0.72, 0.88, 1.22), smoothstep(900.0, 7000.0, trD));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, trFc, clamp(trFog, 0.0, 1.0));
  float trHeat = uHeat + trThermVar;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(trHeat * (1.0 - 0.55 * clamp(trD / 2500.0, 0.0, 1.0))), uThermal);
 #endif`;

 TR.hook = (mat, heat = .06, extra) => { if (!mat || mat.userData.trHooked) return mat; mat.userData.trHooked = true; const prev = mat.onBeforeCompile; const uh = {value: heat}; mat.userData.uHeat = uh;
  mat.onBeforeCompile = (sh, r) => { Object.assign(sh.uniforms, TR.FX, {uHeat: uh}); if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(mat, sh, r); if (extra) extra(sh); };
  mat.customProgramCacheKey = () => (extra ? 'trx' + extra.key : 'tr') + (prev ? prev.toString().length : 0); return mat; };

 const done = new WeakSet();
 TR.linearize = mat => { if (!mat || done.has(mat)) return; done.add(mat); ['color', 'emissive', 'specular', 'sheen'].forEach(k => { if (mat[k] && mat[k].isColor) mat[k].convertSRGBToLinear(); });
  ['map', 'emissiveMap'].forEach(k => { if (mat[k]) { mat[k].encoding = THREE.sRGBEncoding; mat[k].needsUpdate = true; } }); mat.needsUpdate = true; };
 TR.prep = (obj, heat = .1) => { obj.traverse(o => { if (!o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { TR.linearize(m); TR.hook(m, heat); }); }); return obj; };
 TR.lin = hex => new THREE.Color(hex).convertSRGBToLinear();
})();
