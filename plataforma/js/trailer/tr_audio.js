'use strict';
(() => {
 const A = TR.Audio = {ctx: null, on: true};
 const BPM = 80, BEAT = 60 / BPM, BAR = BEAT * 4;
 const N = n => 440 * Math.pow(2, (n - 69) / 12);
 const M = {D1: 26, A1: 33, Bb1: 34, C2: 36, D2: 38, E2: 40, F2: 41, Fs2: 42, G2: 43, A2: 45, Bb2: 46, C3: 48, D3: 50, E3: 52, F3: 53, Fs3: 54, G3: 55, A3: 57, Bb3: 58, C4: 60, D4: 62, E4: 64, F4: 65, Fs4: 66, G4: 67, A4: 69, Bb4: 70, C5: 72, D5: 74};
 const CH = {Dm: ['D2', 'A2', 'D3', 'F3', 'A3'], Bb: ['Bb1', 'F2', 'Bb2', 'D3', 'F3'], F: ['F2', 'C3', 'F3', 'A3', 'C4'], C: ['C2', 'G2', 'C3', 'E3', 'G3'], D: ['D2', 'A2', 'D3', 'Fs3', 'A3'], Gm: ['G2', 'D3', 'G3', 'Bb3', 'D4']};
 const PROG = ['Dm', 'Bb', 'F', 'C'];
 let bus = null, rev = null, noiseBuf = null, events = [], ptr = 0, t0 = 0, timer = 0, rotor = null;

 A.init = () => { if (A.ctx) return; const ctx = A.ctx = new (window.AudioContext || window.webkitAudioContext)({latencyHint: 'playback'});
  A.master = ctx.createGain(); A.master.gain.value = .9; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3.5; comp.attack.value = .01; comp.release.value = .25;
  A.master.connect(comp); comp.connect(ctx.destination); A.recDest = ctx.createMediaStreamDestination(); comp.connect(A.recDest);

  noiseBuf = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = noiseBuf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  const len = ctx.sampleRate * 4.2, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) { const x = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 3.2) * (i < 400 ? i / 400 : 1); } }
  rev = ctx.createConvolver(); rev.buffer = ir; A.revIn = ctx.createGain(); A.revIn.gain.value = 1; A.revIn.connect(rev); const rg = ctx.createGain(); rg.gain.value = .55; rev.connect(rg); rg.connect(A.master);
  A.events = events = build(); };

 const env = (g, t, a, peak, d, sus, r, end) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); if (d) g.gain.setTargetAtTime(peak * sus, t + a, d / 3); g.gain.setValueAtTime(peak * (d ? sus : 1), end); g.gain.linearRampToValueAtTime(0, end + r); };
 const out = (node, wet = .3, pan = 0) => { const c = A.ctx; let n = node; if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; } n.connect(bus); if (wet) { const s = c.createGain(); s.gain.value = wet; n.connect(s); s.connect(A.revIn); } };
 const noise = (t, dur) => { const s = A.ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(t, Math.random() * 3); s.stop(t + dur + .05); return s; };
 const I = {
  pad(t, dur, notes, o = {}) { const c = A.ctx, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .7; f.frequency.setValueAtTime(o.c0 || 300, t); f.frequency.linearRampToValueAtTime(o.c1 || 1200, t + dur * .7);
   env(g, t, o.a || 1.5, o.g || .08, 0, 1, o.r || 2, t + dur); f.connect(g); out(g, o.wet ?? .5);
   notes.forEach(n => [-9, 0, 8].forEach((dt, k) => { const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = N(M[n] ?? n); os.detune.value = dt + (k - 1) * 2; const pg = c.createGain(); pg.gain.value = 1 / (notes.length * 2.2);
    if (o.trem) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.trem; lg.gain.value = .5 / (notes.length * 2.2); l.connect(lg); lg.connect(pg.gain); l.start(t); l.stop(t + dur + (o.r || 2) + .1); }
    os.connect(pg); pg.connect(f); os.start(t); os.stop(t + dur + (o.r || 2) + .1); })); },
  choir(t, dur, notes, o = {}) { const c = A.ctx, g = c.createGain(); env(g, t, o.a || 2, o.g || .07, 0, 1, o.r || 3, t + dur); out(g, .7);
   const fs = [[730, 8], [1090, 10], [2440, 14]].map(([fr, q]) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; b.connect(g); return b; });
   notes.forEach(n => [-6, 0, 7].forEach(dt => { const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = N(M[n] ?? n); os.detune.value = dt; const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.2; vg.gain.value = 6; v.connect(vg); vg.connect(os.detune);
    const pg = c.createGain(); pg.gain.value = 2.2 / notes.length; os.connect(pg); fs.forEach(f => pg.connect(f)); [os, v].forEach(x => { x.start(t); x.stop(t + dur + (o.r || 3) + .1); }); })); },
  pluck(t, n, o = {}) { const c = A.ctx, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.c || 3800, t); f.frequency.exponentialRampToValueAtTime(400, t + (o.d || .9));
   g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g || .12, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + (o.d || .9)); f.connect(g); out(g, o.wet ?? .45, o.pan || 0);
   [['triangle', 1, 1], ['sine', 2, .35], ['square', 1, .05]].forEach(([ty, m, a]) => { const os = c.createOscillator(); os.type = ty; os.frequency.value = N(M[n] ?? n) * m; const pg = c.createGain(); pg.gain.value = a; os.connect(pg); pg.connect(f); os.start(t); os.stop(t + (o.d || .9) + .05); }); },
  bass(t, n, dur, o = {}) { const c = A.ctx, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(o.c || 900, t); f.frequency.exponentialRampToValueAtTime(140, t + dur);
   g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g || .2, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + dur); f.connect(g); out(g, .08);
   const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = N(M[n] ?? n); const sub = c.createOscillator(); sub.frequency.value = N(M[n] ?? n) / 2; const sg = c.createGain(); sg.gain.value = .6; os.connect(f); sub.connect(sg); sg.connect(g); [os, sub].forEach(x => { x.start(t); x.stop(t + dur + .05); }); },
  kick(t, o = {}) { const c = A.ctx, os = c.createOscillator(), g = c.createGain(); os.frequency.setValueAtTime(o.f0 || 150, t); os.frequency.exponentialRampToValueAtTime(o.f1 || 42, t + .12); g.gain.setValueAtTime(o.g || .9, t); g.gain.exponentialRampToValueAtTime(.001, t + (o.d || .55)); os.connect(g); out(g, o.wet ?? .1); os.start(t); os.stop(t + (o.d || .55) + .05);
   const n = noise(t, .03), hp = c.createBiquadFilter(), ng = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 2000; ng.gain.setValueAtTime(.25 * (o.g || .9), t); ng.gain.exponentialRampToValueAtTime(.001, t + .025); n.connect(hp); hp.connect(ng); out(ng, 0); },
  snare(t, o = {}) { const c = A.ctx, n = noise(t, .3), bp = c.createBiquadFilter(), g = c.createGain(); bp.type = 'highpass'; bp.frequency.value = 1300; g.gain.setValueAtTime(o.g || .35, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); n.connect(bp); bp.connect(g); out(g, .5);
   const os = c.createOscillator(), og = c.createGain(); os.frequency.setValueAtTime(220, t); os.frequency.exponentialRampToValueAtTime(160, t + .08); og.gain.setValueAtTime((o.g || .35) * .7, t); og.gain.exponentialRampToValueAtTime(.001, t + .1); os.connect(og); out(og, .3); os.start(t); os.stop(t + .15); },
  hat(t, o = {}) { const c = A.ctx, n = noise(t, .1), hp = c.createBiquadFilter(), g = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 7500; g.gain.setValueAtTime(o.g || .06, t); g.gain.exponentialRampToValueAtTime(.001, t + (o.d || .045)); n.connect(hp); hp.connect(g); out(g, .1, o.pan || .25); },
  tom(t, f = 70, o = {}) { const c = A.ctx, os = c.createOscillator(), g = c.createGain(); os.frequency.setValueAtTime(f * 1.7, t); os.frequency.exponentialRampToValueAtTime(f, t + .18); g.gain.setValueAtTime(o.g || .55, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); os.connect(g); out(g, .6); os.start(t); os.stop(t + 1.2);
   const n = noise(t, .4), lp = c.createBiquadFilter(), ng = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 600; ng.gain.setValueAtTime(.2, t); ng.gain.exponentialRampToValueAtTime(.001, t + .3); n.connect(lp); lp.connect(ng); out(ng, .5); },
  braam(t, root = 'D1', o = {}) { const c = A.ctx, g = c.createGain(), f = c.createBiquadFilter(), sh = c.createWaveShaper(); const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 2.6); } sh.curve = cv;
   f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(140, t); f.frequency.exponentialRampToValueAtTime(o.peak || 2400, t + .35); f.frequency.exponentialRampToValueAtTime(260, t + (o.d || 4)); const d = o.d || 4;
   g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g || .32, t + .06); g.gain.setTargetAtTime(0, t + .6, d / 3.5); sh.connect(f); f.connect(g); out(g, .65);
   const r = M[root]; [r, r + 12, r + 19, r + 24, ...(o.maj ? [r + 28] : [r + 27])].forEach((m, k) => [-12, 0, 11].forEach(dt => { const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = N(m); os.detune.value = dt; const pg = c.createGain(); pg.gain.value = k ? .12 : .2; os.connect(pg); pg.connect(sh); os.start(t); os.stop(t + d + 1); }));
   I.kick(t, {f0: 90, f1: 28, g: 1, d: 2.2, wet: .4}); const n = noise(t, 1.8), lp = c.createBiquadFilter(), ng = c.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(120, t + 1.5); ng.gain.setValueAtTime(.4, t); ng.gain.exponentialRampToValueAtTime(.001, t + 1.6); n.connect(lp); lp.connect(ng); out(ng, .8); },
  riser(t, dur, o = {}) { const c = A.ctx, n = noise(t, dur), bp = c.createBiquadFilter(), g = c.createGain(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(o.top || 7000, t + dur);
   g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.g || .22, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .03); n.connect(bp); bp.connect(g); out(g, .5);
   const os = c.createOscillator(), og = c.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(N(M.D2), t); os.frequency.exponentialRampToValueAtTime(N(M.D4), t + dur); og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime((o.g || .22) * .25, t + dur); og.gain.linearRampToValueAtTime(0, t + dur + .03);
   const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2500; os.connect(lp); lp.connect(og); out(og, .4); os.start(t); os.stop(t + dur + .1); },
  whoosh(t, dur = .8, o = {}) { const c = A.ctx, n = noise(t, dur), bp = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); bp.type = 'bandpass'; bp.Q.value = 1.6; bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(3500, t + dur * .55); bp.frequency.exponentialRampToValueAtTime(600, t + dur);
   g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.g || .25, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur); p.pan.setValueAtTime(-.8, t); p.pan.linearRampToValueAtTime(.8, t + dur); n.connect(bp); bp.connect(g); g.connect(p); out(p, .35); },
  impact(t, o = {}) { I.kick(t, {f0: 110, f1: 32, g: o.g || .9, d: 1.6, wet: .5}); I.tom(t, 55, {g: .35}); const c = A.ctx, n = noise(t, 1), lp = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1800; g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .8); n.connect(lp); lp.connect(g); out(g, .7); },
  thunder(t, o = {}) { const c = A.ctx, d = o.d || 5, n = noise(t, d), lp = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.near ? 1600 : 500, t); lp.frequency.exponentialRampToValueAtTime(90, t + d);
   g.gain.setValueAtTime(0, t); let tt = t; for (let k = 0; k < 9; k++) { tt += .08 + Math.random() * .45; g.gain.linearRampToValueAtTime((o.g || .6) * (1 - k / 11) * (.5 + Math.random() * .5), tt); } g.gain.linearRampToValueAtTime(0, t + d); n.connect(lp); lp.connect(g); out(g, .8);
   if (o.near) { const n2 = noise(t, .25), hp = c.createBiquadFilter(), g2 = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 900; g2.gain.setValueAtTime(.5, t); g2.gain.exponentialRampToValueAtTime(.001, t + .25); n2.connect(hp); hp.connect(g2); out(g2, .6); } },
  rain(t, dur, o = {}) { const c = A.ctx, n = noise(t, dur), bp = c.createBiquadFilter(), g = c.createGain(); bp.type = 'highpass'; bp.frequency.value = 1800; env(g, t, 1.5, o.g || .07, 0, 1, 1.5, t + dur); n.connect(bp); bp.connect(g); out(g, .2); },
  wind(t, dur, o = {}) { const c = A.ctx, n = noise(t, dur), bp = c.createBiquadFilter(), g = c.createGain(); bp.type = 'bandpass'; bp.Q.value = 2.5; bp.frequency.setValueAtTime(300, t); for (let k = 1; k < dur; k += 1.3) bp.frequency.linearRampToValueAtTime(250 + Math.random() * 700, t + k);
   env(g, t, 1.2, o.g || .12, 0, 1, 1.2, t + dur); n.connect(bp); bp.connect(g); out(g, .3); },
  tick(t, o = {}) { const c = A.ctx, os = c.createOscillator(), g = c.createGain(); os.type = 'square'; os.frequency.value = o.f || 2400; g.gain.setValueAtTime(o.g || .05, t); g.gain.exponentialRampToValueAtTime(.0005, t + .03); os.connect(g); out(g, .2, o.pan || 0); os.start(t); os.stop(t + .05); },
  beep(t, f = 1320, o = {}) { const c = A.ctx, os = c.createOscillator(), g = c.createGain(); os.type = 'sine'; os.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g || .07, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + (o.d || .25)); os.connect(g); out(g, .35); os.start(t); os.stop(t + (o.d || .25) + .05); },
  heart(t, g = .55) { I.kick(t, {f0: 70, f1: 38, g, d: .35, wet: .2}); I.kick(t + .24, {f0: 64, f1: 36, g: g * .7, d: .35, wet: .2}); },
  swell(t, dur, o = {}) { const c = A.ctx, n = noise(t, dur), hp = c.createBiquadFilter(), g = c.createGain(); hp.type = 'highpass'; hp.frequency.value = o.f || 5000; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.g || .14, t + dur); g.gain.exponentialRampToValueAtTime(.001, t + dur + 1.8); n.connect(hp); hp.connect(g); out(g, .7); },
  servo(t, dur, o = {}) { const c = A.ctx, os = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); os.type = 'sawtooth'; os.frequency.setValueAtTime(o.f0 || 90, t); os.frequency.linearRampToValueAtTime(o.f1 || 140, t + dur); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 3;
   env(g, t, .08, o.g || .06, 0, 1, .15, t + dur); os.connect(f); f.connect(g); out(g, .25); os.start(t); os.stop(t + dur + .3); },

  rotor(t, dur, o = {}) { const c = A.ctx, g = c.createGain(), f0 = o.f || 63; env(g, t, o.a || .8, o.g || .1, 0, 1, o.r || .8, t + dur); out(g, .15);
   [1, 2, 3, 6].forEach((h, k) => { const os = c.createOscillator(); os.type = k ? 'sine' : 'sawtooth'; os.frequency.setValueAtTime(f0 * h * (o.spin ? .3 : 1), t); if (o.spin) os.frequency.exponentialRampToValueAtTime(f0 * h, t + o.spin); const pg = c.createGain(); pg.gain.value = [.35, .25, .12, .05][k];
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; os.connect(pg); pg.connect(lp); lp.connect(g); os.start(t); os.stop(t + dur + (o.r || .8) + .1); });
   const n = noise(t, dur + 1), bp = c.createBiquadFilter(), ng = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = .8; ng.gain.value = .5; const am = c.createOscillator(), ag = c.createGain(); am.frequency.value = f0; ag.gain.value = .25; am.connect(ag); ag.connect(ng.gain); am.start(t); am.stop(t + dur + 1);
   n.connect(bp); bp.connect(ng); ng.connect(g); },
 };
 A.I = I;

 function build() { const E = [], at = (t, fn, dur = 0) => E.push({t, fn, dur});
  const arp = (t0, bars, o = {}) => { for (let b = 0; b < bars; b++) { const t = t0 + b * BAR, ch = CH[(o.prog || PROG)[(b + (o.off || 0)) % 4]];
    for (let s = 0; s < 16; s++) { if (o.half && s % 2) continue; const tt0 = t + s * BEAT / 4; if (o.end && tt0 >= o.end) break; const n = ch[[1, 2, 3, 4, 3, 2, 3, 4][s % 8]]; at(tt0, tt => I.pluck(tt, n, {g: (o.g || .045) + .02 * (s % 4 === 0), d: o.d || .42, c: (o.c || 2400) + b * (o.cs || 200), wet: .35, pan: s % 2 ? .35 : -.35})); } } };
  const groove = (t0, bars, o = {}) => { for (let b = 0; b < bars; b++) { const t = t0 + b * BAR, ch = CH[(o.prog || PROG)[(b + (o.off || 0)) % 4]];
    at(t, tt => I.pad(tt, BAR, ch.slice(1), {c0: o.c0 || 900, c1: o.c1 || 1800, g: o.pg || .045, a: .3, r: .6, wet: .4}), BAR);
    for (let s = 0; s < 8; s++) at(t + s * BEAT / 2, tt => I.bass(tt, ch[0], BEAT / 2 * .95, {g: o.bg || .15, c: 700 + 400 * (s % 2)}));
    if (o.drums !== false) { (o.four ? [0, 1, 2, 3] : [0, 2]).forEach(q => at(t + q * BEAT, tt => I.kick(tt, {g: o.kg || .7}))); [1, 3].forEach(q => at(t + q * BEAT, tt => I.snare(tt, {g: o.sg || .2})));
     for (let s = 0; s < 8; s++) at(t + s * BEAT / 2, tt => I.hat(tt, {g: .03 + .02 * (s % 2), pan: s % 2 ? .3 : -.3})); } } };

  at(0, t => I.pad(t, 13.5, ['D2', 'A2', 'F3'], {c0: 180, c1: 700, g: .07, a: 3}), 13.5);
  at(0, t => I.swell(t, 3.9, {f: 2500, g: .05}));
  [4, 5.5, 7, 8.5, 10, 11.5].forEach((t, k) => at(t, tt => I.pluck(tt, ['D4', 'F4', 'A4', 'E4', 'D4', 'C4'][k], {g: .09, d: 2.2, wet: .7, pan: (k % 2 ? .3 : -.3)})));
  for (let t = 7; t < 13; t += 1.5) at(t, tt => I.heart(tt, .42));
  at(10.8, t => I.riser(t, 2.15, {g: .2}));

  at(13, t => I.braam(t, 'D1', {g: .34, d: 5}));
  at(13, t => I.pad(t, 8, ['D2', 'A2', 'D3', 'F3'], {c0: 400, c1: 2400, g: .06, a: 2}), 8);
  arp(15, 2, {g: .045}); [15, 18].forEach(t => { at(t, tt => I.tom(tt, 62, {g: .32})); at(t + 2 * BEAT, tt => I.tom(tt, 70, {g: .22})); });
  at(20.3, t => I.whoosh(t, .7, {g: .18}));

  at(21, t => I.pad(t, 9, ['D2', 'A2', 'D3', 'F3'], {c0: 260, c1: 1100, g: .055, a: 1.2}), 9);
  [21.4, 22.3, 23.2, 24.1].forEach(t => at(t, tt => I.beep(tt, 2637, {g: .022, d: .12})));
  at(23.0, t => I.swell(t, 1.6, {g: .07, f: 3500}));
  at(24.6, t => I.impact(t, {g: .55})); at(24.6, t => I.beep(t, 1760, {g: .09, d: .5})); at(24.62, t => I.beep(t, 2349, {g: .05, d: .4}));
  [25.1, 25.6, 26.1].forEach((t, k) => at(t, tt => I.beep(tt, [1760, 1976, 2349][k], {g: .04, d: .35})));
  groove(25.6, 1, {kg: .45, sg: .12, drums: false, c0: 700, c1: 1500}); arp(25.6, 1, {g: .03, c: 2600, half: true});
  for (let k = 0; k < 6; k++) at(26.4 + k * .45 + 2.2, tt => I.tick(tt, {f: 3000 + (k % 3) * 400, g: .03, pan: k % 2 ? .4 : -.4}));
  at(29.3, t => I.whoosh(t, .7, {g: .16}));

  groove(30, 3, {kg: .6, sg: .16}); arp(30, 3, {g: .03, c: 3000, half: true});
  { const r = (k => () => (k = (k * 1103515245 + 12345) % 2147483648) / 2147483648)(7); for (let k = 0; k < 30; k++) { const t = 31.6 + r() * 6.6; at(t, tt => I.tick(tt, {f: 2600 + (k % 3) * 500, g: .022, pan: r() - .5})); } }
  at(34.1, t => I.whoosh(t, .55, {g: .16})); at(34.6, t => I.tom(t, 62, {g: .3}));

  at(39, t => I.impact(t, {g: .3})); at(39, t => I.pad(t, 5, ['D2', 'A2', 'D3', 'F3', 'A3'], {c0: 700, c1: 2200, g: .05, a: .8}), 5);
  arp(39, 2, {prog: ['Dm', 'F', 'C', 'Bb'], g: .03, c: 2400, half: true, end: 43.8});
  for (let k = 0; k < 10; k++) at(39.8 + k * .25, tt => I.tick(tt, {f: 3400, g: .018, pan: (k / 5) - 1}));
  at(43.0, t => I.riser(t, 1.0, {g: .14}));
  at(44.0, t => I.braam(t, 'A1', {g: .28, d: 3, peak: 1400})); [44.05, 44.45, 44.85].forEach(t => at(t, tt => I.beep(tt, 880, {g: .085, d: .3})));
  at(44, t => I.pad(t, 4, ['D2', 'Bb2', 'E3'], {c0: 300, c1: 1000, g: .05, a: .4, trem: 6}), 4);
  for (let b = 0; b < 1; b++) { const t = 44 + b * BAR; for (let s = 0; s < 8; s++) at(t + s * BEAT / 2, tt => I.bass(tt, 'D2', BEAT / 2 * .9, {g: .12, c: 600})); [0, 2].forEach(q => at(t + q * BEAT, tt => I.kick(tt, {g: .5}))); }
  at(47.3, t => I.whoosh(t, .7, {g: .15}));

  at(48, t => I.pad(t, 9, ['F2', 'C3', 'F3', 'A3'], {c0: 500, c1: 1500, g: .05, a: 1}), 9);
  [48.3, 49.1, 49.6, 50.7, 51.4, 52.2].forEach((t, k) => at(t, tt => I.pluck(tt, ['A4', 'C5', 'F4', 'A4', 'D5', 'C5'][k], {g: .05, d: .6, c: 5200, wet: .8, pan: k % 2 ? .45 : -.45})));
  arp(50, 2, {prog: ['F', 'C', 'Dm', 'Bb'], g: .028, c: 2600, half: true}); [50, 51.5].forEach(t => at(t, tt => I.kick(tt, {g: .4, f0: 110})));
  at(52.6, t => I.whoosh(t, .5, {g: .12})); at(53.0, t => I.beep(t, 1175, {g: .07, d: .3})); at(53.35, t => I.beep(t, 1568, {g: .06, d: .35}));
  [53.0, 54.5, 56.0].forEach(t => at(t, tt => I.kick(tt, {g: .38, f0: 100})));

  arp(57, 3, {g: .035, c: 2000, cs: 400, end: 64.8}); at(57, t => I.pad(t, 8, ['D2', 'A2', 'D3', 'F3'], {c0: 500, c1: 1600, g: .05, a: 1}), 8);
  for (let k = 0; k < 24; k++) { const pan = (k / 12) - 1; at(57.6 + k * .07, tt => I.tick(tt, {f: 3600, g: .012, pan})); }
  [59.5, 60.25, 61, 61.75, 62.5, 63.25, 64].forEach(t => at(t, tt => I.kick(tt, {g: .35, f0: 100})));
  at(61.8, t => I.beep(t, 1320, {g: .08, d: .35})); at(62.15, t => I.beep(t, 1320, {g: .06, d: .35}));

  at(65, t => I.braam(t, 'A1', {g: .22, d: 3, peak: 1200})); at(65, t => I.pad(t, 7, ['D2', 'Bb2', 'E3'], {c0: 300, c1: 900, g: .055, a: .4, trem: 6}), 7);
  [65.5, 65.95, 66.4].forEach(t => at(t, tt => I.beep(tt, 880, {g: .085, d: .3}))); for (let t = 65.2; t < 71.8; t += .8) at(t, tt => I.heart(tt, .5));
  at(70.6, t => I.riser(t, 1.35, {g: .16}));

  at(72, t => I.pad(t, 6.5, ['Bb1', 'F2', 'D3', 'F3'], {c0: 600, c1: 1800, g: .07, a: .8, r: 2}), 6.5);
  at(72, t => I.choir(t, 6, ['F3', 'A3', 'D4'], {g: .055, a: 1.2, r: 2.5}), 6);
  [72.4, 73.9, 75.4, 76.9].forEach((t, k) => at(t, tt => I.pluck(tt, ['A4', 'F4', 'D4', 'C4'][k], {g: .08, d: 2.6, wet: .75})));
  at(77.2, t => I.whoosh(t, .8, {g: .14}));

  at(78, t => I.impact(t, {g: .4})); arp(78, 3, {g: .035, c: 1800, cs: 900}); at(78, t => I.pad(t, 9, ['D2', 'A2', 'D3', 'F3', 'A3'], {c0: 600, c1: 2400, g: .05, a: .5}), 9);
  { let x = 78.2, k = 0; while (x < 86.6) { const f = 2200 + (k % 2) * 900, pan = k % 2 ? .4 : -.4; at(x, t => I.tick(t, {f, g: .03, pan})); x += Math.max(.1, .42 - k * .009); k++; } }
  for (let b = 0; b < 3; b++) [0, 1, 2, 3].forEach(q => at(78 + b * BAR + q * BEAT, tt => I.kick(tt, {g: .45 + b * .1})));
  at(85.3, t => I.riser(t, 1.65, {g: .22}));

  at(87, t => I.braam(t, 'D1', {g: .26, d: 4})); at(87, t => I.pad(t, 9, ['D2', 'A2', 'D3', 'F3', 'A3'], {c0: 900, c1: 2600, g: .055, a: 1}), 9);
  arp(87, 3, {prog: ['Dm', 'F', 'Bb', 'C'], g: .03, c: 2800, half: true});
  for (let k = 0; k < 20; k++) { const f = 4200 - k * 60; at(88.7 + k * .085, tt => I.tick(tt, {f, g: .02})); }
  at(90.75, t => I.whoosh(t, .25, {g: .12})); at(91.0, t => I.impact(t, {g: .6})); at(91.0, t => I.tom(t, 70, {g: .34})); at(91.0, t => I.snare(t, {g: .25}));
  at(94.8, t => I.swell(t, 1.2, {g: .07}));

  at(96, t => I.pad(t, 7, ['F2', 'C3', 'F3', 'A3', 'C4'], {c0: 700, c1: 2200, g: .055, a: .8}), 7);
  at(96.6, t => I.beep(t, 1568, {g: .07, d: .22})); at(96.78, t => I.beep(t, 2093, {g: .07, d: .4}));
  arp(97, 2, {prog: ['F', 'C', 'Dm', 'Bb'], g: .032, c: 3000, half: true}); [97, 98.5, 100, 101.5].forEach(t => at(t, tt => I.kick(tt, {g: .32, f0: 100})));
  [99.2, 100.7].forEach((t, k) => at(t, tt => I.pluck(tt, ['C5', 'A4'][k], {g: .07, d: 1.8, wet: .7})));
  at(102.2, t => I.whoosh(t, .7, {g: .12}));

  at(103, t => I.choir(t, 3.2, ['D3', 'A3', 'D4'], {g: .045, a: 1, r: 2}), 3.2); at(103.3, t => I.swell(t, 2.6, {g: .05, f: 3000}));
  at(105.9, t => I.servo(t, 2.1, {f0: 80, f1: 160, g: .07})); at(107.6, t => I.beep(t, 1568)); at(107.4, t => I.rotor(t, 5.6, {g: .14, spin: 2.2}), 5.6);
  at(108.3, t => I.braam(t, 'D1', {g: .3, d: 3.5})); groove(108.3, 1, {kg: .75, sg: .22, c0: 1000, c1: 2200}); arp(108.3, 2, {g: .03, c: 3000, half: true, end: 112.9});
  for (let s = 0; s < 4; s++) at(111.3 + s * BEAT / 2, tt => I.hat(tt, {g: .04})); at(112.4, t => I.whoosh(t, .6, {g: .14}));

  at(113.1, t => I.servo(t, 1.5, {f0: 70, f1: 110, g: .06})); at(114.1, t => I.servo(t, 3.7, {f0: 60, f1: 95, g: .05}), 3.7);
  at(113, t => I.pad(t, 5, ['D2', 'A2', 'D3'], {c0: 500, c1: 1200, g: .04, a: .5}), 5);

  [118, 119.25, 120.5, 121.75].forEach(t => { at(t, tt => I.impact(tt, {g: .5})); at(t - .42, tt => I.whoosh(tt, .42, {g: .14})); });
  at(118, t => I.braam(t, 'D1', {g: .26, d: 3}));
  for (let b = 0; b < 2; b++) { const t = 118 + b * 2.5, ch = CH[PROG[b % 4]]; for (let s = 0; s < 8; s++) at(t + s * .3125, tt => I.bass(tt, ch[0], .29, {g: .17, c: 1100})); for (let s = 0; s < 16; s++) at(t + s * .15625, tt => I.hat(tt, {g: .03 + .02 * (s % 2)})); }
  at(122.0, t => I.tom(t, 62, {g: .5})); at(122.33, t => I.tom(t, 70, {g: .55})); at(122.66, t => I.tom(t, 82, {g: .6}));
  at(121.1, t => I.riser(t, 1.85, {g: .28, top: 9000}));

  at(123, t => I.braam(t, 'D1', {g: .42, d: 6, maj: true, peak: 3200}));
  at(123, t => I.choir(t, 9, ['D3', 'Fs3', 'A3', 'D4'], {g: .07, a: 1.5, r: 4}), 9);
  at(123, t => I.pad(t, 9, ['D2', 'A2', 'D3', 'Fs3', 'A3'], {c0: 600, c1: 2600, g: .07, a: 1}), 9);
  at(123, t => I.rotor(t, 7.5, {g: .05, f: 48}), 7.5);
  [123, 123.75, 124.5, 125.25, 126, 127.5, 129, 130.5].forEach((t, k) => at(t, tt => I.tom(tt, [55, 55, 62, 62, 70, 55, 62, 70][k], {g: .38})));
  [125, 125.75, 126.5, 127.25, 128, 129.5, 130.25, 131, 131.6].forEach((t, k) => at(t, tt => I.pluck(tt, ['A4', 'Fs4', 'D4', 'A3', 'D4', 'Fs4', 'A4', 'D5', 'A4'][k], {g: .07, d: 2.4, wet: .7})));
  at(128.5, t => I.braam(t, 'D1', {g: .22, d: 4.5, maj: true, peak: 1800}));

  at(132, t => I.pad(t, 7, ['D3', 'Fs3', 'A3'], {c0: 500, c1: 900, g: .05, a: 1.5, r: 3.5}), 7);
  [132.5, 134, 135.5, 137].forEach((t, k) => at(t, tt => I.pluck(tt, ['D4', 'A4', 'Fs4', 'D4'][k], {g: .07, d: 3, wet: .8})));
  return E.sort((a, b) => a.t - b.t); }

 const LOOK = .35;
 function pump() { if (!bus) return; const now = A.ctx.currentTime, tt = now - t0; while (ptr < events.length && events[ptr].t < tt + LOOK) { const e = events[ptr++]; try { e.fn(Math.max(now + .005, t0 + e.t)); } catch (err) { console.warn('audio', err); } } }
 A.play = (from = 0) => { if (!A.ctx) A.init(); const c = A.ctx; A.stopBus(); bus = c.createGain(); bus.gain.value = A.on ? 1 : 0; bus.connect(A.master); t0 = c.currentTime + .05 - from;
  ptr = 0; while (ptr < events.length && events[ptr].t < from) { const e = events[ptr]; if (e.dur && e.t + e.dur > from + .3) { const rem = e.t + e.dur - from;   try { if (e.fn.length) e.fn(c.currentTime + .05); } catch (err) {} void rem; } ptr++; }
  clearInterval(timer); timer = setInterval(pump, 60); pump(); if (c.state === 'suspended') c.resume(); };
 A.stopBus = () => { if (!bus) return; const b = bus; try { b.gain.setTargetAtTime(0, A.ctx.currentTime, .05); } catch (e) {} setTimeout(() => { try { b.disconnect(); } catch (e) {} }, 400); bus = null; };
 A.time = () => A.ctx ? A.ctx.currentTime - t0 : 0;
 A.pause = () => A.ctx && A.ctx.suspend(); A.resume = () => A.ctx && A.ctx.resume();
 A.stop = () => { clearInterval(timer); A.stopBus(); };
 A.mute = on => { A.on = !on; if (bus) bus.gain.setTargetAtTime(A.on ? 1 : 0, A.ctx.currentTime, .05); };
})();
