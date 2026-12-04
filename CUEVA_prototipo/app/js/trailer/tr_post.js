'use strict';
(() => {
 const P = TR.Post = {};
 const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
 let R, quad, ocam, rtScene, down = [], up = [], rtGod, rtStr = [], rtB = [], mats = {}, W = 0, H = 0;
 const mk = (fs, u) => new THREE.ShaderMaterial({uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false});
 P.params = {exposure: 1, bloom: .9, bloomThr: 1.2, god: 0, streak: .25, flare: .25, vignette: .55, grain: .045, ca: .6, fade: 0, flash: 0, letter: 1, sat: 1.08, contrast: 1.06,
  lift: [0, 0, 0], gain: [1, 1, 1], shTint: [-.02, .01, .03], hiTint: [.03, .01, -.03], thermal: 0, scan: 0, sunUV: [-9, -9], sunOn: 0, dof: 0, dofC: [.5, .5], dofR: .14};
 P.init = renderer => { R = renderer; ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const isGL2 = R.capabilities.isWebGL2; P.hdrType = isGL2 || R.extensions.has('OES_texture_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  mats.pre = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 uTex; uniform float uThr;
   void main(){ vec2 o = uTex * 0.5; vec3 c = texture2D(t, vUv).rgb * 4.0 + texture2D(t, vUv + vec2(-o.x, -o.y)).rgb + texture2D(t, vUv + vec2(o.x, -o.y)).rgb + texture2D(t, vUv + vec2(-o.x, o.y)).rgb + texture2D(t, vUv + o).rgb; c /= 8.0;
    c = min(c, vec3(60.0)); float l = max(c.r, max(c.g, c.b)); float k = 0.6; float s = clamp(l - uThr + k, 0.0, 2.0 * k); s = s * s / (4.0 * k + 1e-4); float w = max(s, l - uThr) / max(l, 1e-4); gl_FragColor = vec4(c * w, 1.0); }`, {t: {value: null}, uTex: {value: new THREE.Vector2()}, uThr: {value: 1}});
  mats.down = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 uTex; void main(){ vec2 o = uTex * 0.5; vec3 c = texture2D(t, vUv).rgb * 4.0 + texture2D(t, vUv - o).rgb + texture2D(t, vUv + o).rgb + texture2D(t, vUv + vec2(o.x, -o.y)).rgb + texture2D(t, vUv - vec2(o.x, -o.y)).rgb; gl_FragColor = vec4(c / 8.0, 1.0); }`,
   {t: {value: null}, uTex: {value: new THREE.Vector2()}});
  mats.up = mk(`varying vec2 vUv; uniform sampler2D t; uniform sampler2D tAdd; uniform vec2 uTex; void main(){ vec2 o = uTex * 0.5; vec3 c = texture2D(t, vUv + vec2(-o.x * 2.0, 0.0)).rgb + texture2D(t, vUv + vec2(-o.x, o.y)).rgb * 2.0 + texture2D(t, vUv + vec2(0.0, o.y * 2.0)).rgb + texture2D(t, vUv + vec2(o.x, o.y)).rgb * 2.0
   + texture2D(t, vUv + vec2(o.x * 2.0, 0.0)).rgb + texture2D(t, vUv + vec2(o.x, -o.y)).rgb * 2.0 + texture2D(t, vUv + vec2(0.0, -o.y * 2.0)).rgb + texture2D(t, vUv + vec2(-o.x, -o.y)).rgb * 2.0; gl_FragColor = vec4(c / 12.0 + texture2D(tAdd, vUv).rgb, 1.0); }`,
   {t: {value: null}, tAdd: {value: null}, uTex: {value: new THREE.Vector2()}});
  mats.god = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 uSun; uniform float uOn; void main(){ if (uOn <= 0.0) { gl_FragColor = vec4(0.0); return; }
   vec2 d = (vUv - uSun) / 56.0 * 0.92; vec2 c = vUv; float w = 1.0; vec3 acc = vec3(0.0); for (int i = 0; i < 56; i++){ c -= d; vec2 cc = clamp(c, 0.0, 1.0); acc += texture2D(t, cc).rgb * w; w *= 0.965; }
   float fall = 1.0 - smoothstep(0.0, 0.9, length((vUv - uSun) * vec2(1.6, 1.0))); gl_FragColor = vec4(acc / 56.0 * fall * uOn, 1.0); }`, {t: {value: null}, uSun: {value: new THREE.Vector2()}, uOn: {value: 0}});
  mats.str = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 uTex; uniform float uStep; void main(){ vec3 a = vec3(0.0); float ws = 0.0; for (int i = -6; i <= 6; i++){ float w = exp(-abs(float(i)) * 0.38); a += texture2D(t, vUv + vec2(float(i) * uTex.x * uStep, 0.0)).rgb * w; ws += w; } gl_FragColor = vec4(a / ws, 1.0); }`,
   {t: {value: null}, uTex: {value: new THREE.Vector2()}, uStep: {value: 1}});
  mats.comp = mk(`varying vec2 vUv; uniform sampler2D tScene, tBloom, tGod, tStr, tB1, tB2; uniform vec3 uDofC; uniform float uDof; uniform vec2 uRes; uniform float uTime, uExp, uBloom, uGod, uStr, uFlare, uVig, uGrain, uCA, uFade, uFlash, uLetter, uSat, uCon, uThermal, uScan;
   uniform vec3 uLift, uGain, uShT, uHiT;
   vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
   float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
   vec3 ironbow(float t){ t = clamp(t, 0.0, 1.0); vec3 c0 = vec3(0.0, 0.0, 0.03), c1 = vec3(0.18, 0.0, 0.42), c2 = vec3(0.72, 0.06, 0.42), c3 = vec3(0.98, 0.42, 0.02), c4 = vec3(1.0, 0.86, 0.25), c5 = vec3(1.0, 1.0, 0.94);
    if (t < 0.2) return mix(c0, c1, t / 0.2); if (t < 0.42) return mix(c1, c2, (t - 0.2) / 0.22); if (t < 0.64) return mix(c2, c3, (t - 0.42) / 0.22); if (t < 0.84) return mix(c3, c4, (t - 0.64) / 0.2); return mix(c4, c5, (t - 0.84) / 0.16); }
   void main(){ vec2 uv = vUv; vec2 dc = uv - 0.5; float r2 = dot(dc, dc); vec2 off = dc * uCA * r2 * 0.025;
    vec3 hdr = vec3(texture2D(tScene, uv - off).r, texture2D(tScene, uv).g, texture2D(tScene, uv + off).b);
    if (uDof > 0.0) { float dd = length((uv - uDofC.xy) * vec2(uRes.x / uRes.y, 1.0)); float kb = uDof * smoothstep(uDofC.z, uDofC.z * 2.4, dd); hdr = mix(hdr, mix(texture2D(tB1, uv).rgb, texture2D(tB2, uv).rgb, 0.6), kb); }
    vec3 bl = texture2D(tBloom, uv).rgb; hdr += bl * uBloom * 0.22; hdr += bl * vec3(0.06, 0.012, 0.0) * uBloom; /* halación de película */ hdr += texture2D(tGod, uv).rgb * uGod * 0.3; hdr += texture2D(tStr, uv).rgb * uStr * vec3(0.45, 0.7, 1.5);
    // fantasmas de lente (desde el bloom, reflejados respecto al centro)
    vec2 gv = (vec2(1.0) - uv) - 0.5; vec3 fl = vec3(0.0);
    for (int i = 0; i < 4; i++){ float k = -0.35 + float(i) * 0.42; vec2 suv = 0.5 + gv * k; float wgt = pow(1.0 - length(suv - 0.5) / 0.7071, 6.0); vec3 tint = i == 0 ? vec3(0.4, 0.7, 1.0) : i == 1 ? vec3(1.0, 0.6, 0.3) : i == 2 ? vec3(0.5, 1.0, 0.6) : vec3(0.8, 0.5, 1.0); fl += max(texture2D(tBloom, suv).rgb - 3.0, 0.0) * wgt * tint * 0.35; }
    vec2 hv = normalize(gv + 1e-5) * 0.42; float hw = pow(1.0 - length(0.5 + gv - hv - 0.5) / 0.7071, 5.0); fl += max(texture2D(tBloom, uv + hv).rgb - 3.0, 0.0) * hw * vec3(0.6, 0.8, 1.0) * 0.15;
    hdr += fl * uFlare;
    hdr *= uExp; vec3 col;
    vec3 tm = pow(aces(hdr), vec3(1.0 / 2.2));
    float lum = dot(hdr, vec3(0.2126, 0.7152, 0.0722)); vec3 th = ironbow(clamp((lum - 0.05) / 0.9, 0.0, 1.0)); th += (hash(uv * uRes + uTime) - 0.5) * 0.06; th *= 0.9 + 0.1 * sin(uv.y * uRes.y * 1.5);
    col = mix(tm, th, uThermal);
    col = col * uGain + uLift * (1.0 - col); float l = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(l), col, uSat); col = (col - 0.5) * uCon + 0.5;
    col += mix(uShT, uHiT, smoothstep(0.15, 0.85, l)) * (1.0 - uThermal);
    col *= mix(1.0, smoothstep(0.95, 0.22, length(dc * vec2(1.0, 0.82))), uVig);
    col += (hash(uv * uRes + fract(uTime * 7.13) * 91.7) - 0.5) * uGrain * (1.15 - l * 0.6);
    col += uScan * 0.04 * sin(uv.y * uRes.y * 3.14159 + uTime * 40.0);
    col = mix(col, vec3(0.0), uFade); col = mix(col, vec3(1.0), uFlash);
    float bar = uLetter * 0.5; if (uv.y < bar || uv.y > 1.0 - bar) col = vec3(0.0);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0); }`,
   {tScene: {value: null}, tBloom: {value: null}, tGod: {value: null}, tStr: {value: null}, tB1: {value: null}, tB2: {value: null}, uDof: {value: 0}, uDofC: {value: new THREE.Vector3(.5, .5, .14)}, uRes: {value: new THREE.Vector2()}, uTime: {value: 0}, uExp: {value: 1}, uBloom: {value: 1}, uGod: {value: 0}, uStr: {value: 0}, uFlare: {value: 0},
    uVig: {value: .5}, uGrain: {value: .04}, uCA: {value: .5}, uFade: {value: 0}, uFlash: {value: 0}, uLetter: {value: 0}, uSat: {value: 1}, uCon: {value: 1}, uThermal: {value: 0}, uScan: {value: 0},
    uLift: {value: new THREE.Vector3()}, uGain: {value: new THREE.Vector3(1, 1, 1)}, uShT: {value: new THREE.Vector3()}, uHiT: {value: new THREE.Vector3()}});
 };
 const rt = (w, h, ms) => { const o = {type: P.hdrType, format: THREE.RGBAFormat, depthBuffer: !!ms, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter};
  if (ms && R.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget) { const t = new THREE.WebGLMultisampleRenderTarget(w, h, o); t.samples = 4; return t; } return new THREE.WebGLRenderTarget(w, h, o); };
 P.setSize = (w, h) => { if (w === W && h === H) return; W = w; H = h; [rtScene, rtGod, ...down, ...up, ...rtStr, ...rtB].forEach(t => t && t.dispose());
  rtScene = rt(w, h, true); down = []; up = []; let cw = w, ch = h; for (let i = 0; i < 6; i++) { cw = Math.max(2, cw >> 1); ch = Math.max(2, ch >> 1); down.push(rt(cw, ch)); up.push(rt(cw, ch)); }
  rtB = [rt(Math.max(2, w >> 1), Math.max(2, h >> 1)), rt(Math.max(2, w >> 2), Math.max(2, h >> 2)), rt(Math.max(2, w >> 3), Math.max(2, h >> 3))];
  rtGod = rt(Math.max(2, w >> 2), Math.max(2, h >> 2)); rtStr = [rt(Math.max(2, w >> 2), Math.max(2, h >> 3)), rt(Math.max(2, w >> 2), Math.max(2, h >> 3))]; };
 const pass = (m, target) => { quad.material = m; R.setRenderTarget(target); R.render(quad, ocam); };

 P.render = (scene, cam, t) => { const p = P.params; R.setRenderTarget(rtScene); R.clear(); R.render(scene, cam);

  mats.pre.uniforms.t.value = rtScene.texture; mats.pre.uniforms.uTex.value.set(1 / W, 1 / H); mats.pre.uniforms.uThr.value = p.bloomThr; pass(mats.pre, down[0]);
  for (let i = 1; i < down.length; i++) { mats.down.uniforms.t.value = down[i - 1].texture; mats.down.uniforms.uTex.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); pass(mats.down, down[i]); }
  let src = down[down.length - 1]; for (let i = down.length - 2; i >= 0; i--) { mats.up.uniforms.t.value = src.texture; mats.up.uniforms.tAdd.value = down[i].texture; mats.up.uniforms.uTex.value.set(1 / src.width, 1 / src.height); pass(mats.up, up[i]); src = up[i]; }

  mats.god.uniforms.t.value = down[0].texture; mats.god.uniforms.uSun.value.set(p.sunUV[0], p.sunUV[1]); mats.god.uniforms.uOn.value = p.god > 0 ? p.sunOn : 0; pass(mats.god, rtGod);

  mats.str.uniforms.t.value = down[1].texture; mats.str.uniforms.uTex.value.set(1 / rtStr[0].width, 0); mats.str.uniforms.uStep.value = 2; pass(mats.str, rtStr[0]);
  mats.str.uniforms.t.value = rtStr[0].texture; mats.str.uniforms.uStep.value = 7; pass(mats.str, rtStr[1]);

  if (p.dof > 0) { let s0 = rtScene; rtB.forEach(t => { mats.down.uniforms.t.value = s0.texture; mats.down.uniforms.uTex.value.set(1 / s0.width, 1 / s0.height); pass(mats.down, t); s0 = t; }); }
  const u = mats.comp.uniforms; u.tB1.value = rtB[1].texture; u.tB2.value = rtB[2].texture; u.uDof.value = p.dof; u.uDofC.value.set(p.dofC[0], p.dofC[1], p.dofR); u.tScene.value = rtScene.texture; u.tBloom.value = up[0].texture; u.tGod.value = rtGod.texture; u.tStr.value = rtStr[1].texture; u.uRes.value.set(W, H); u.uTime.value = t;
  u.uExp.value = p.exposure; u.uBloom.value = p.bloom; u.uGod.value = p.god; u.uStr.value = p.streak; u.uFlare.value = p.flare; u.uVig.value = p.vignette; u.uGrain.value = p.grain; u.uCA.value = p.ca; u.uFade.value = p.fade; u.uFlash.value = p.flash;
  u.uLetter.value = p.letterFrac; u.uSat.value = p.sat; u.uCon.value = p.contrast; u.uThermal.value = p.thermal; u.uScan.value = p.scan; u.uLift.value.set(...p.lift); u.uGain.value.set(...p.gain); u.uShT.value.set(...p.shTint); u.uHiT.value.set(...p.hiTint);
  pass(mats.comp, null); };
})();
