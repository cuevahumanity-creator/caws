'use strict';
(() => {
 const H = TR.HUD, E = TR.ease, sat = TR.sat;
 const C1 = H.C1, AMB = H.AMB, RED = H.RED, F = H.F, MONO = H.MONO;
 const INK = '#eef7f6', DIM = 'rgba(196,222,226,.68)', LOW = 'rgba(196,222,226,.36)', GLASS = 'rgba(6,16,20,.7)', DARK = '#04161a';
 const TAU = Math.PI * 2;
 const Cards = TR.Cards = {};
 let g = null;


 const fract = v => v - Math.floor(v);
 const hsh = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
 const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
 const nf = (v, d = 0) => { v = Number(v) || 0; if (Math.abs(v) < .5 * Math.pow(10, -d)) v = 0; return v.toFixed(d).replace('.', ',').replace('-', '−'); };
 const RGB = {};
 const rgba = (c, a) => { let v = RGB[c]; if (!v) { if (typeof c !== 'string' || c[0] !== '#') return c; const hx = c.length === 4 ? c.slice(1).split('').map(z => z + z).join('') : c.slice(1, 7), n = parseInt(hx, 16); v = RGB[c] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  return `rgba(${v[0]},${v[1]},${v[2]},${clamp(a, 0, 1).toFixed(3)})`; };
 const al = (c, e = 1) => { g.globalAlpha = c.A * c.fl * clamp(e, 0, 1); };
 const pop = e => E.outBack(e);


 const LS = typeof CanvasRenderingContext2D !== 'undefined' && 'letterSpacing' in CanvasRenderingContext2D.prototype;
 const EL = new Map();
 const ell = (str, max) => { if (max <= 0) return ''; const key = g.font + '|' + (LS ? g.letterSpacing : '') + '|' + (max | 0) + '|' + str; let r = EL.get(key); if (r !== undefined) return r;
  if (g.measureText(str).width <= max) r = str; else { let lo = 0, hi = str.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (g.measureText(str.slice(0, m) + '…').width <= max) lo = m; else hi = m - 1; } r = lo > 0 ? str.slice(0, lo).trimEnd() + '…' : ''; }
  if (EL.size > 900) EL.clear(); EL.set(key, r); return r; };
 const setF = (size, w, mono, track) => { H.font(size, w || 500, mono ? MONO : F); if (LS) g.letterSpacing = track ? (track * size).toFixed(2) + 'px' : '0px'; };

 const tx = (str, x, y, size, o = {}) => { str = String(str); const tr = o.track || 0; setF(size, o.w, o.mono, tr); if (!LS && tr) str = [...str].join(' ');
  g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'middle'; if (o.max != null) str = ell(str, o.max); if (o.color) g.fillStyle = o.color; if (str) g.fillText(str, x, y);
  return o.measure ? g.measureText(str).width : 0; };
 const mw = (str, size, o = {}) => { setF(size, o.w, o.mono, o.track); return g.measureText(String(str)).width; };
 const lab = (str, x, y, s, o = {}) => tx(String(str).toUpperCase(), x, y, (o.size || 9.5) * s, {w: 700, track: .2, color: o.color || rgba(C1, .9), align: o.align, max: o.max, base: o.base, measure: o.measure});

 const GLY = '0123456789ABCDEF#%&*+<>/=';
 const scr = (str, p, t, seed = 0) => { str = String(str); if (p >= 1) return str; const n = str.length, rv = p * (n + 4); let o = '';
  for (let i = 0; i < n; i++) { const ch = str[i]; if (i < rv - 4 || ch === ' ') o += ch; else if (i < rv) o += GLY[(hsh(i + seed, Math.floor(t * 28)) * GLY.length) | 0]; else break; } return o; };


 const poly = (pts, p) => { let L = 0; const seg = []; for (let i = 2; i < pts.length; i += 2) { const l = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); seg.push(l); L += l; }
  let rem = L * sat(p); g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2, j = 0; i < pts.length && rem > 0; i += 2, j++) { const f = Math.min(1, rem / seg[j]); g.lineTo(pts[i - 2] + (pts[i] - pts[i - 2]) * f, pts[i - 1] + (pts[i + 1] - pts[i - 1]) * f); rem -= seg[j]; }
  g.stroke(); };
 const check = (x, y, r, p, col, lw) => { if (p <= 0) return; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; poly([x - r * .55, y + r * .02, x - r * .15, y + r * .42, x + r * .6, y - r * .45], p); g.lineCap = 'butt'; g.lineJoin = 'miter'; };

 const badge = (c, x, y, r, e, col) => { if (e <= 0) return; const sc = pop(e); al(c, sat(e * 3)); g.fillStyle = rgba(col, .16); g.strokeStyle = col; g.lineWidth = c.lw;
  g.beginPath(); g.arc(x, y, r * sc, 0, TAU); g.fill(); g.stroke(); check(x, y, r * .78 * sc, sat((e - .25) / .6), col, Math.max(1.4, 1.8 * c.s));
  if (e < 1) { g.save(); g.globalCompositeOperation = 'lighter'; al(c, (1 - e) * .8); g.strokeStyle = col; g.beginPath(); g.arc(x, y, r * (1 + e * 1.4), 0, TAU); g.stroke(); g.restore(); } };
 const rrect = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };


 let pat = null, patCtx = null;
 const scanPat = () => { if (pat && patCtx === g) return pat; const cv = document.createElement('canvas'); cv.width = 1; cv.height = 3; const x = cv.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.045)'; x.fillRect(0, 0, 1, 1); pat = g.createPattern(cv, 'repeat'); patCtx = g; return pat; };



 Cards.frame = (x, y, w, h, k, t, title = '', color = C1, o = {}) => {
  g = H.ctx(); if (!g || !(k > 0) || !(w > 12) || !(h > 12)) return null;
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const s = o.s || H.S(), P = o.p ?? k, alert = !!o.alert;
  const st = (a, b) => Math.min(sat((P - a) / (b - a)), sat((k - a) / (b - a)));
  const lw = clamp(1.2 * s, 1, 1.5), hh = Math.round(30 * s), pad = Math.round(14 * s), seed = hsh(x * .0137, y * .0291);

  const eOn = st(.08, .36); let fl = 1;
  if (eOn > 0 && eOn < 1) fl = hsh(Math.floor(t * 40), seed * 9) < .55 - .5 * eOn ? .35 : 1;
  else if (hsh(Math.floor(t * 9), seed * 5) > .975) fl = .84;
  const A = sat(k * 5) * (o.alpha ?? 1);
  const X0 = x + .5, Y0 = y + .5, X1 = x + w - .5, Y1 = y + h - .5;
  const c = {g, x, y, w, h, s, k, t, P, st, color, lw, hh, pad, A, fl, lt: o.lt ?? t, seed,
   cx: x + pad, cy: y + hh + Math.round(12 * s), cw: w - 2 * pad, ch: h - hh - Math.round(12 * s) - pad};
  g.save(); g.lineCap = 'butt'; g.lineJoin = 'miter'; g.setLineDash([]);

  const eb = E.inOut(st(.06, .34));
  if (eb > 0) { const bh = Math.max(1, h * eb), by = y + (h - bh) / 2;
   g.globalAlpha = A * fl; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 26 * s; g.shadowOffsetY = 8 * s;
   g.fillStyle = o.bg || (alert ? 'rgba(24,6,10,.76)' : GLASS); g.fillRect(x, by, w, bh); g.shadowColor = 'rgba(0,0,0,0)'; g.shadowBlur = 0; g.shadowOffsetY = 0;
   const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, rgba(color, alert ? .17 : .11)); gr.addColorStop(.3, rgba(color, .02)); gr.addColorStop(1, rgba(color, .05));
   g.fillStyle = gr; g.fillRect(x, by, w, bh); g.fillStyle = scanPat(); g.fillRect(x, by, w, bh);
   if (eb < 1) { g.globalAlpha = A * (1 - eb) * .9; g.strokeStyle = color; g.lineWidth = lw; g.beginPath(); g.moveTo(x, by + .5); g.lineTo(x + w, by + .5); g.moveTo(x, by + bh - .5); g.lineTo(x + w, by + bh - .5); g.stroke(); } }

  const eB = E.inOut(st(.14, .46));
  if (eB > 0) { const half = w + h, pulse = alert ? .5 + .5 * Math.sin(t * 6.5) : 0;
   g.globalAlpha = A * fl * (alert ? .45 + .5 * pulse : .3); g.strokeStyle = color; g.lineWidth = lw;
   g.setLineDash([half * eB, half * (1 - eB) + .01]); g.strokeRect(X0, Y0, w - 1, h - 1); g.setLineDash([]);
   if (alert && eB >= 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = A * (.12 + .35 * pulse); g.shadowColor = color; g.shadowBlur = 16 * s; g.lineWidth = lw * 1.6; g.strokeRect(X0, Y0, w - 1, h - 1); g.restore(); } }

  const eC = st(0, .24);
  if (eC > 0) { const L = Math.min(16 * s, w * .2, h * .25), off = (1 - E.outExpo(eC)) * 12 * s, dl = L * E.out(eC);
   g.globalAlpha = A; g.strokeStyle = color; g.lineWidth = lw * 1.4; g.beginPath(); const tips = [];
   [[X0, Y0, 1, 1], [X1, Y0, -1, 1], [X1, Y1, -1, -1], [X0, Y1, 1, -1]].forEach(([px, py, sx, sy]) => { px -= sx * off; py -= sy * off; g.moveTo(px, py + sy * dl); g.lineTo(px, py); g.lineTo(px + sx * dl, py); tips.push(px, py + sy * dl, px + sx * dl, py); });
   g.stroke();
   if (eC < 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = A * (1 - eC); g.fillStyle = color; const r = 1.6 * s; for (let i = 0; i < tips.length; i += 2) g.fillRect(tips[i] - r, tips[i + 1] - r, 2 * r, 2 * r); g.globalCompositeOperation = 'source-over'; } }

  const eH = E.out(st(.24, .52));
  if (eH > 0) { const ty = y + hh / 2 + s;
   g.globalAlpha = A * fl; g.fillStyle = color; const bh2 = 12 * s * eH; g.fillRect(x + pad, ty - bh2 / 2, Math.max(2, 2.5 * s), bh2);
   let rw = 0; const eR = st(.4, .62);
   if (eR > 0 && o.right !== false) { g.globalAlpha = A * fl * eR * .75; rw = tx(o.right || 'EN VIVO', x + w - pad - 10 * s, ty, 9.5 * s, {mono: 1, align: 'right', color: DIM, measure: 1, max: w * .4}) + 18 * s;
    g.globalAlpha = A * eR * (.35 + .65 * (.5 + .5 * Math.sin(t * 4 + seed * 6))); g.fillStyle = color; g.beginPath(); g.arc(x + w - pad - 3 * s, ty, 2.6 * s, 0, TAU); g.fill(); }
   g.save(); g.beginPath(); g.rect(x + pad + 5 * s, y, w - 2 * pad - 5 * s, hh); g.clip();
   g.globalAlpha = A * fl * eH; tx(String(title).toUpperCase(), x + pad + 10 * s - (1 - eH) * 28 * s, ty, 12 * s, {w: 700, track: .18, color, max: w - 2 * pad - 14 * s - rw});
   g.restore();
   const eS = E.inOut(st(.28, .6)), sl = (w - 2 * pad) * eS;
   g.globalAlpha = A * fl * .4; g.strokeStyle = color; g.lineWidth = 1; g.beginPath(); g.moveTo(x + pad, y + hh + .5); g.lineTo(x + pad + sl, y + hh + .5); g.stroke();
   if (eS > 0 && eS < 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = A; const gx = x + pad + sl, gl = Math.min(50 * s, sl), gr = g.createLinearGradient(gx - 50 * s, 0, gx, 0); gr.addColorStop(0, rgba(color, 0)); gr.addColorStop(1, rgba(color, .9));
    g.fillStyle = gr; g.fillRect(gx - gl, y + hh - .5, gl, 2); g.globalCompositeOperation = 'source-over'; } }

  if (o.draw && st(.3, .5) > 0) { g.save(); g.beginPath(); g.rect(x + 1, y + 1, w - 2, h - 2); g.clip(); g.globalAlpha = A * fl; o.draw(c); g.restore(); }

  const eL = st(.55, .85);
  if (eL > 0) { const per = 4.6, ph = fract(t / per + seed), sy = y + (ph * 1.5 - .25) * h, bh3 = 60 * s;
   if (sy > y && sy < y + h + bh3) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = A * eL;
    const gr = g.createLinearGradient(0, sy - bh3, 0, sy); gr.addColorStop(0, rgba(color, 0)); gr.addColorStop(1, rgba(color, .07)); g.fillStyle = gr; g.fillRect(x, sy - bh3, w, bh3);
    g.fillStyle = rgba(color, .2); g.fillRect(x, sy, w, 1); g.restore(); }
   g.globalAlpha = A * eL * .85; for (let i = 0; i < 5; i++) { const on = hsh(Math.floor(t * 7 + i * .37), i + seed * 13) > .45; g.fillStyle = on ? color : rgba(color, .2); g.fillRect(x + w - pad - i * 5 * s - 3 * s, y + h - 7 * s, 3 * s, 2 * s); } }
  g.restore(); return c; };


 const META = Cards.meta = {}, latch = new Map();
 const buildP = (key, k, t, d) => { if (d.build === 'k') return [k, t]; let t0 = d.t0; const dur = d.dur || 1.6;
  if (t0 == null) { let e = latch.get(key);
   if (!e || t < e.t0 - 1e-3 || Math.abs(t - e.last) > .5) { e = {t0: k > .9 ? t - dur : t, last: t}; latch.set(key, e); }
   e.last = t; t0 = e.t0; }
  return [sat((t - t0) / dur), t - t0]; };
 const def = (name, m) => { META[name] = {minW: m.w, minH: m.h, aspect: +(m.w / m.h).toFixed(2), defaults: m.data};
  Cards[name] = (x, y, w, h, k, t, data) => { const d = data ? Object.assign({}, m.data, data) : m.data, key = name + '|' + (d.id ?? '');
   if (!(k > 0)) { latch.delete(key); return null; } g = H.ctx(); if (!g) return null;
   const s = Math.max(.25, Math.min(H.S(), w / m.w, h / m.h)), bp = buildP(key, k, t, d);
   return Cards.frame(x, y, w, h, k, t, d.title ?? m.title, d.color ?? m.color ?? C1, {s, p: bp[0], lt: bp[1], alert: m.alert, right: d.right ?? m.right, draw: c => m.draw(c, d)}); }; };


 const QRC = new Map();
 const qrGet = str => { let q = QRC.get(str); if (q) return q; let M = null;
  try { if (window.CUEVA_QR) M = window.CUEVA_QR.encode(str, 'M').modules; } catch (e) { M = null; }
  const real = !!M;
  if (!M) {
   const n = 25, r = TR.rng([...str].reduce((a, ch) => a * 31 + ch.charCodeAt(0) >>> 0, 7)); M = [];
   for (let y = 0; y < n; y++) { const row = []; for (let x = 0; x < n; x++) row.push(r() > .5); M.push(row); }
   [[3, 3], [n - 4, 3], [3, n - 4]].forEach(([fx, fy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const xx = fx + dx, yy = fy + dy; if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue; const dd = Math.max(Math.abs(dx), Math.abs(dy)); M[yy][xx] = dd !== 2 && dd !== 4; } }); }
  const n = M.length, path = new Path2D();
  for (let y = 0; y < n; y++) { let x = 0; while (x < n) { if (M[y][x]) { let e = x; while (e < n && M[y][e]) e++; path.rect(x, y, e - x, 1); x = e; } else x++; } }
  q = {n, path, real}; QRC.set(str, q); return q; };
 Cards.qr = qrGet;
 const drawQR = (c, str, X, Y, Q, e, t) => { if (e <= 0) return; const s = c.s, q = qrGet(str), n = q.n, qz = 1.5, m = Math.max(1, Math.floor(Q / (n + 2 * qz))), side = m * (n + 2 * qz);
  const ox = Math.round(X + (Q - side) / 2), oy = Math.round(Y + (Q - side) / 2), mx = ox + qz * m, my = oy + qz * m;

  const eb = E.out(sat(e / .3)); al(c, eb); g.strokeStyle = c.color; g.lineWidth = c.lw; const L = 9 * s, o2 = 4 * s + (1 - eb) * 10 * s; g.beginPath();
  [[ox - o2, oy - o2, 1, 1], [ox + side + o2, oy - o2, -1, 1], [ox + side + o2, oy + side + o2, -1, -1], [ox - o2, oy + side + o2, 1, -1]].forEach(([px, py, sx, sy]) => { g.moveTo(px, py + sy * L); g.lineTo(px, py); g.lineTo(px + sx * L, py); }); g.stroke();

  const ep = E.inOut(sat((e - .1) / .3)); if (ep <= 0) return; const ph = side * ep;
  al(c, 1); g.fillStyle = 'rgba(228,248,244,.95)'; g.fillRect(ox, oy + (side - ph) / 2, side, ph);

  const em = sat((e - .3) / .7); if (em <= 0) return; const D = E.inOut(em) * (2 * n + 2);
  g.save(); g.translate(mx, my); g.scale(m, m); g.beginPath(); g.moveTo(-1, -1); g.lineTo(D, -1); g.lineTo(-1, D); g.closePath(); g.clip(); g.fillStyle = DARK; g.fill(q.path); g.restore();
  if (em < 1) { g.save(); g.beginPath(); g.rect(ox, oy, side, side); g.clip(); g.strokeStyle = c.color; g.lineWidth = 2 * s; al(c, .9); g.beginPath(); g.moveTo(mx + (D + 1) * m, my - m); g.lineTo(mx - m, my + (D + 1) * m); g.stroke(); g.restore(); }

  if (em >= 1) { const ly = oy + side * (.5 + .46 * Math.sin(t * 1.7 + c.seed * 4)); g.save(); g.beginPath(); g.rect(ox, oy, side, side); g.clip();
   const gr = g.createLinearGradient(0, ly - 14 * s, 0, ly); gr.addColorStop(0, rgba(C1, 0)); gr.addColorStop(1, rgba(C1, .28)); al(c, 1); g.fillStyle = gr; g.fillRect(ox, ly - 14 * s, side, 14 * s);
   g.fillStyle = rgba(C1, .85); g.fillRect(ox, ly - .5, side, 1.5); g.restore(); } };



 def('pasaporte', {w: 460, h: 330, title: 'Pasaporte digital · Bovino', right: 'REGA · ES39',
  data: {nombre: 'Lucera', crotal: 'ES 39 0123 4567 89', raza: 'Tudanca', sexo: 'Hembra · 4 años', nacimiento: 'Nacida en la explotación · 14/03/2022',
   qr: 'CUEVA·ES39012345678·v3', movimientos: [['14/03/2022', 'Nacimiento', 'Villafufre'], ['02/05/2024', 'Pasto de verano', 'Parcela 8/191'], ['18/10/2025', 'Cuadra', 'Parcela 7/133']],
   bloques: ['#9f3ac1', '#4b07d9', '#e61c27', '#0d8eb4', '#7a523c']},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c;
   const q = Math.floor(Math.min(ch * .44, cw * .3, 132 * s)), qx = cx + cw - q, lw0 = cw - q - 18 * s;
   drawQR(c, d.qr, qx, cy, q, c.st(.4, .78), t);

   let e = E.out(c.st(.36, .56)); if (e > 0) { al(c, e); tx(d.nombre, cx - (1 - e) * 14 * s, cy + 12 * s, 26 * s, {w: 600, color: INK, max: lw0}); }
   e = E.out(c.st(.42, .6)); if (e > 0) { al(c, e); tx(d.raza + ' · ' + d.sexo, cx, cy + 36 * s, 12.5 * s, {color: DIM, max: lw0}); }
   e = c.st(.44, .72); if (e > 0) { al(c, sat(e * 3)); lab('Crotal oficial', cx, cy + 56 * s, s, {max: lw0}); tx(scr(d.crotal, e, t, 3), cx, cy + 73 * s, 16 * s, {mono: 1, w: 600, color: AMB, max: lw0}); }
   e = E.out(c.st(.5, .68)); if (e > 0) { al(c, e * .9); tx(d.nacimiento, cx, cy + 94 * s, 11.5 * s, {color: DIM, max: lw0}); }

   const my = cy + q + 14 * s, rh = 18 * s, mv = d.movimientos || [];
   e = c.st(.5, .62); if (e > 0) { al(c, e); lab('Movimientos', cx, my, s); tx(mv.length + ' · firmados', cx + cw, my, 10 * s, {mono: 1, align: 'right', color: DIM}); }
   mv.forEach((m, i) => { const e = E.out(c.st(.54 + i * .06, .7 + i * .06)); if (e <= 0) return; const ry = my + 17 * s + i * rh + rh / 2, x0 = cx + 14 * s - (1 - e) * 18 * s;
    al(c, e); if (i) { g.strokeStyle = rgba(C1, .35); g.lineWidth = 1; g.beginPath(); g.moveTo(cx + 3.5 * s, ry - rh + 3 * s); g.lineTo(cx + 3.5 * s, ry - 3 * s); g.stroke(); }
    g.fillStyle = C1; g.beginPath(); g.arc(cx + 3.5 * s, ry, 2.4 * s, 0, TAU); g.fill();
    const pw = Math.min(mw(m[2], 11 * s), cw * .3);
    tx(m[0], x0, ry, 11 * s, {mono: 1, color: DIM, max: 82 * s}); tx(m[1], x0 + 84 * s, ry, 12 * s, {color: INK, max: cw - 84 * s - 14 * s - pw - 30 * s});
    tx(m[2], cx + cw - 18 * s, ry, 11 * s, {align: 'right', color: DIM, max: cw * .3}); check(cx + cw - 5 * s, ry, 5 * s, sat(e * 1.4 - .3), C1, Math.max(1.2, 1.6 * s)); });

   const B = d.bloques || [], nb = B.length, chY = cy + ch - 13 * s, sealW = 96 * s, gap = 12 * s, bw = (cw - sealW - 14 * s - gap * (nb - 1)) / Math.max(1, nb), bh = 22 * s;
   e = c.st(.6, .7); if (e > 0) { al(c, e); lab('Cadena de custodia', cx, chY - bh / 2 - 9 * s, s, {max: cw - sealW}); }
   const pulseX = fract(c.lt / 2.8) * (nb + .8) - .4;
   B.forEach((hx, i) => { const e = E.out(c.st(.62 + i * .045, .72 + i * .045)); if (e <= 0) return; const bx = cx + i * (bw + gap), glow = Math.max(0, 1 - Math.abs(pulseX - i) * 1.6) * c.st(.9, 1);
    al(c, e); g.fillStyle = rgba(C1, .07 + .14 * glow); g.fillRect(bx, chY - bh / 2, bw * e, bh); g.strokeStyle = rgba(C1, .55 + .45 * glow); g.lineWidth = c.lw; g.strokeRect(Math.round(bx) + .5, Math.round(chY - bh / 2) + .5, Math.round(bw * e) - 1, Math.round(bh) - 1);
    if (e > .6) { al(c, (e - .6) / .4); tx(scr(hx, (e - .6) / .4, t, i * 7), bx + bw / 2, chY + .5 * s, 9.5 * s, {mono: 1, align: 'center', color: glow > .3 ? INK : DIM, max: bw - 6 * s}); }
    if (i < nb - 1) { const le = E.inOut(c.st(.66 + i * .045, .74 + i * .045)); if (le > 0) { al(c, 1); g.strokeStyle = rgba(C1, .7); g.lineWidth = c.lw; const lx = bx + bw; g.beginPath(); g.moveTo(lx, chY); g.lineTo(lx + gap * le, chY); g.stroke(); g.fillStyle = C1; g.fillRect(lx + gap / 2 - 1.5 * s, chY - 1.5 * s, 3 * s * le, 3 * s); } } });
   if (c.st(.9, 1) > 0 && nb) { const px = cx + clamp(pulseX, 0, nb - 1) * (bw + gap) + bw / 2; g.save(); g.globalCompositeOperation = 'lighter'; al(c, c.st(.9, 1) * .9); g.fillStyle = C1; g.beginPath(); g.arc(px, chY + bh / 2 + 3 * s, 1.8 * s, 0, TAU); g.fill(); g.restore(); }

   e = c.st(.84, .97); if (e > 0) { const sx = cx + cw - sealW / 2, sc = 2.1 - 1.1 * E.outBack(e), sw = sealW - 4 * s, sh = 28 * s;
    g.save(); g.translate(sx, chY); g.rotate(-.07); g.scale(sc, sc); al(c, sat(e * 2.5)); g.fillStyle = rgba(C1, .12); g.strokeStyle = C1; g.lineWidth = 1.4 * s;
    rrect(-sw / 2, -sh / 2, sw, sh, 3 * s); g.fill(); g.stroke(); g.lineWidth = 1; g.globalAlpha *= .5; rrect(-sw / 2 + 3 * s, -sh / 2 + 3 * s, sw - 6 * s, sh - 6 * s, 2 * s); g.stroke(); al(c, sat(e * 2.5));
    const tw = tx('SHA-256', -sw / 2 + 9 * s, .5 * s, 12 * s, {w: 700, track: .06, color: C1, measure: 1, max: sw - 30 * s}); check(-sw / 2 + 9 * s + tw + 10 * s, 0, 6 * s, sat((e - .45) / .4), C1, 1.8 * s); g.restore();
    const im = sat((e - .3) / .7); if (im > 0 && im < 1) { g.save(); g.globalCompositeOperation = 'lighter'; al(c, (1 - im) * .7); g.strokeStyle = C1; g.lineWidth = 1.5; rrect(sx - sw / 2 - im * 16 * s, chY - sh / 2 - im * 10 * s, sw + im * 32 * s, sh + im * 20 * s, 4 * s); g.stroke(); g.restore(); } } } });



 def('silos', {w: 440, h: 250, title: 'Silos y reservas', right: 'SENSOR · 5 min',
  data: {silos: [{n: 'Hierba', v: .62, c: C1}, {n: 'Maíz', v: .38, c: AMB}, {n: 'Pienso', v: .81, c: C1}], autonomia: 23,
   consumo: [446, 438, 441, 430, 433, 425, 428, 419, 422, 414, 417, 409, 411, 404]},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c, L = d.silos || [], n = L.length || 1;
   const lwid = cw * .6, colW = lwid / n, rx = Math.min(colW * .31, 33 * s), ry = rx * .3, roof = 13 * s, yT = cy + 22 * s + roof, yB = cy + ch - 22 * s - ry;
   L.forEach((S, i) => { const X = cx + colW * (i + .5), col = S.c || (S.v < .4 ? AMB : C1), e0 = E.out(c.st(.36 + i * .05, .56 + i * .05)); if (e0 <= 0) return;
    const ef = E.inOut(c.st(.5 + i * .07, .88 + i * .04)), lv = clamp(S.v * ef + Math.sin(t * .9 + i * 2) * .004 * ef, 0, 1), wob = Math.sin(t * 2.3 + i * 1.7) * ry * .12 * ef;
    const ly = yB - (yB - yT) * lv, dy = (1 - e0) * 10 * s;
    g.save(); g.translate(0, dy); al(c, e0);

    if (lv > .002) { const gr = g.createLinearGradient(X - rx, 0, X + rx, 0); gr.addColorStop(0, rgba(col, .16)); gr.addColorStop(.38, rgba(col, .5)); gr.addColorStop(.62, rgba(col, .4)); gr.addColorStop(1, rgba(col, .12));
     g.fillStyle = gr; g.beginPath(); g.moveTo(X - rx, ly); g.lineTo(X - rx, yB); g.ellipse(X, yB, rx, ry, 0, Math.PI, 0, true); g.lineTo(X + rx, ly); g.ellipse(X, ly, rx, ry, 0, 0, Math.PI, true); g.fill();
     g.strokeStyle = rgba(col, .18); g.lineWidth = 1; g.beginPath(); for (let k = 1; k < 4; k++) { const sy = ly + (yB - ly) * k / 4; if (sy < ly + 4 * s) continue; g.moveTo(X + rx * .98 * Math.cos(.15), sy + ry * Math.sin(.15)); g.ellipse(X, sy, rx * .98, ry, 0, .15, Math.PI - .15); } g.stroke();
     g.fillStyle = rgba(col, .55); g.beginPath(); g.ellipse(X, ly + wob * .3, rx, ry, 0, 0, TAU); g.fill(); g.strokeStyle = col; g.lineWidth = c.lw; g.stroke(); }

    g.strokeStyle = rgba(col, .5); g.lineWidth = c.lw; g.beginPath(); g.moveTo(X - rx, yT); g.lineTo(X - rx, yB); g.moveTo(X + rx, yT); g.lineTo(X + rx, yB); g.stroke();
    g.beginPath(); g.ellipse(X, yB, rx, ry, 0, 0, Math.PI); g.stroke(); g.setLineDash([2 * s, 3 * s]); g.strokeStyle = rgba(col, .22); g.beginPath(); g.ellipse(X, yB, rx, ry, 0, Math.PI, TAU); g.stroke(); g.setLineDash([]);
    g.strokeStyle = rgba(col, .75); g.beginPath(); g.ellipse(X, yT, rx, ry, 0, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(X - rx, yT); g.lineTo(X, yT - roof); g.lineTo(X + rx, yT); g.stroke(); g.fillStyle = rgba(col, .08); g.fill();
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(X - rx * .66, yT + ry, rx * .16, yB - yT - ry);
    g.strokeStyle = rgba(col, .4); g.lineWidth = 1; g.beginPath(); [.25, .5, .75].forEach(f => { const ty = yB - (yB - yT) * f; g.moveTo(X + rx + 2 * s, ty); g.lineTo(X + rx + (f === .5 ? 7 : 4.5) * s, ty); }); g.stroke();

    al(c, e0); const low = S.v < .4; tx(nf(lv * 100) + ' %', X, cy + 7 * s, 14 * s, {mono: 1, w: 600, align: 'center', color: low ? AMB : INK, max: colW});
    if (low && ef >= 1) { al(c, e0 * (.4 + .6 * (Math.sin(t * 5) > 0))); g.fillStyle = AMB; const ax = X + mw(nf(lv * 100) + ' %', 14 * s, {mono: 1, w: 600}) / 2 + 7 * s; g.beginPath(); g.moveTo(ax - 3.5 * s, cy + 4 * s); g.lineTo(ax + 3.5 * s, cy + 4 * s); g.lineTo(ax, cy + 10 * s); g.fill(); }
    al(c, e0); lab(S.n, X, cy + ch - 5 * s, s, {align: 'center', color: DIM, max: colW - 4 * s}); g.restore(); });

   const x0 = cx + lwid + 16 * s, w0 = cx + cw - x0; let e = E.out(c.st(.5, .68));
   if (e > 0) { al(c, e * .35); g.strokeStyle = C1; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 - 8 * s + .5, cy); g.lineTo(x0 - 8 * s + .5, cy + ch * e); g.stroke();
    al(c, e); lab('Autonomía', x0, cy + 7 * s, s, {max: w0}); const v = d.autonomia * E.outExpo(c.st(.55, .92));
    const nw = tx(Math.round(v), x0, cy + 40 * s, 44 * s, {w: 300, color: INK, measure: 1}); tx(' días', x0 + nw, cy + 46 * s, 16 * s, {color: DIM, max: w0 - nw});
    al(c, e * .8); tx('al consumo actual', x0, cy + 70 * s, 10.5 * s, {color: DIM, max: w0}); }
   const sp = d.consumo || [], sh = Math.min(42 * s, ch * .26), sy1 = cy + ch - 4 * s, sy0 = sy1 - sh; e = c.st(.6, .72);
   if (e > 0 && sp.length > 1) { al(c, e); lab('Consumo · 14 d', x0, sy0 - 12 * s, s, {max: w0 * .55});
    const kg = sp[sp.length - 1] + (c.st(.95, 1) >= 1 ? Math.round(TR.noise(Math.floor(t * 2) * .7, 3) * 4) : 0); tx(kg + ' kg/d', x0 + w0, sy0 - 12 * s, 10 * s, {mono: 1, align: 'right', color: INK, max: w0 * .45});
    let mn = Infinity, mx = -Infinity; sp.forEach(v => { mn = Math.min(mn, v); mx = Math.max(mx, v); }); const px = i => x0 + i / (sp.length - 1) * w0, py = v => sy1 - (v - mn) / Math.max(1e-6, mx - mn) * sh * .85;
    const pe = E.inOut(c.st(.62, .96)); g.save(); g.beginPath(); g.rect(x0 - 2, sy0 - 4 * s, w0 * pe + 4, sh + 8 * s); g.clip();
    const gr = g.createLinearGradient(0, sy0, 0, sy1); gr.addColorStop(0, rgba(C1, .25)); gr.addColorStop(1, rgba(C1, 0)); g.fillStyle = gr;
    g.beginPath(); g.moveTo(px(0), sy1); sp.forEach((v, i) => g.lineTo(px(i), py(v))); g.lineTo(px(sp.length - 1), sy1); g.closePath(); g.fill();
    g.strokeStyle = C1; g.lineWidth = Math.max(1, 1.3 * s); g.beginPath(); sp.forEach((v, i) => i ? g.lineTo(px(i), py(v)) : g.moveTo(px(i), py(v))); g.stroke(); g.restore();
    const fi = pe * (sp.length - 1), i0 = Math.floor(fi), fr = fi - i0, hx = px(fi), hy = i0 >= sp.length - 1 ? py(sp[sp.length - 1]) : py(sp[i0] + (sp[i0 + 1] - sp[i0]) * fr);
    g.save(); g.globalCompositeOperation = 'lighter'; al(c, e); g.fillStyle = C1; g.beginPath(); g.arc(hx, hy, 2.4 * s, 0, TAU); g.fill(); al(c, e * (1 - fract(t * .9)) * .7); g.strokeStyle = C1; g.lineWidth = 1; g.beginPath(); g.arc(hx, hy, 2.4 * s + fract(t * .9) * 8 * s, 0, TAU); g.stroke(); g.restore(); } } });



 const ITH = []; for (let h = 0; h <= 48; h++) { const hod = ((16 - 30 + h) % 24 + 24) % 24; let v = 64 + 5.2 * Math.sin((hod - 9) / 24 * TAU) + 3.2 * TR.smooth((h - 18) / 12) - 6 * TR.smooth((h - 30.5) / 3) + (hsh(h, 5) - .5) * .9; ITH.push(+clamp(v, 56.5, 81).toFixed(2)); }
 def('clima', {w: 500, h: 270, title: 'Clima para el ganado', right: 'CÁPSULA · METEO', color: AMB,
  data: {ith: ITH, now: 30, racha: 22, rachaMax: 30, tormenta: 'Tormenta en 40 min', aviso: 'Vuelo no apto'},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c, V = d.ith, N = V.length - 1, nowH = d.now;
   const chartW = cw * .62, gx0 = cx + 24 * s, gx1 = cx + chartW, gy0 = cy + 22 * s, gy1 = cy + ch - 16 * s, lo = 56, hi = 82;
   const yv = v => gy1 - (clamp(v, lo, hi) - lo) / (hi - lo) * (gy1 - gy0), xh = h => gx0 + h / N * (gx1 - gx0);
   const val = h => { const i = clamp(Math.floor(h), 0, N - 1), f = clamp(h - i, 0, 1); return V[i] + (V[i + 1] - V[i]) * f; };

   const eb = E.inOut(c.st(.36, .6));
   if (eb > 0) { [[lo, 68, C1, 'Confort'], [68, 72, AMB, 'Alerta'], [72, hi, RED, 'Peligro']].forEach(([a, b, col, nm], i) => { al(c, 1); g.fillStyle = rgba(col, .085); g.fillRect(gx0, yv(b), (gx1 - gx0) * eb, yv(a) - yv(b));
     if (i) { g.strokeStyle = rgba(col, .45); g.lineWidth = 1; g.setLineDash([3 * s, 3 * s]); g.beginPath(); g.moveTo(gx0, Math.round(yv(a)) + .5); g.lineTo(gx0 + (gx1 - gx0) * eb, Math.round(yv(a)) + .5); g.stroke(); g.setLineDash([]); }
     al(c, eb * .85); lab(nm, gx0 + 5 * s, yv(b) + 7 * s, s, {size: 8.5, color: rgba(col, .9), max: gx1 - gx0}); });
    al(c, eb * .8); [60, 68, 72, 80].forEach(v => tx(v, gx0 - 5 * s, yv(v), 9 * s, {mono: 1, align: 'right', color: LOW}));
    al(c, eb); [-24, -12, 12].forEach(r => { const h = nowH + r; if (h < 0 || h > N) return; const x = xh(h); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(x) + .5, gy1); g.lineTo(Math.round(x) + .5, gy1 + 3 * s); g.stroke();
     tx((r > 0 ? '+' : '−') + Math.abs(r) + ' h', x, gy1 + 10 * s, 9 * s, {mono: 1, align: 'center', color: LOW}); });
    al(c, eb * .7); lab('ITH', cx, gy0 - 14 * s, s, {size: 8.5, color: DIM}); }

   const pl = E.inOut(c.st(.42, .82));
   if (pl > 0) { const hEnd = pl * N, gr = g.createLinearGradient(0, yv(lo), 0, yv(hi)), pos = v => (v - lo) / (hi - lo);
    gr.addColorStop(0, C1); gr.addColorStop(pos(67), C1); gr.addColorStop(pos(69.5), AMB); gr.addColorStop(pos(71.2), AMB); gr.addColorStop(pos(73), RED); gr.addColorStop(1, RED);
    const path = (h0, h1) => { g.beginPath(); g.moveTo(xh(h0), yv(val(h0))); for (let h = Math.ceil(h0); h < h1; h++) g.lineTo(xh(h), yv(V[h])); g.lineTo(xh(h1), yv(val(h1))); };
    const hP = Math.min(hEnd, nowH);
    if (hP > 0) { path(0, hP); g.lineTo(xh(hP), gy1); g.lineTo(xh(0), gy1); g.closePath(); al(c, 1); const ag = g.createLinearGradient(0, gy0, 0, gy1); ag.addColorStop(0, 'rgba(255,255,255,.10)'); ag.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = ag; g.fill();
     path(0, hP); g.strokeStyle = gr; g.lineWidth = Math.max(1.2, 1.7 * s); g.stroke(); }
    if (hEnd > nowH) { path(nowH, hEnd); g.strokeStyle = gr; g.lineWidth = Math.max(1, 1.3 * s); g.setLineDash([4 * s, 3 * s]); al(c, .85); g.stroke(); g.setLineDash([]); }
    if (pl < 1) { g.save(); g.globalCompositeOperation = 'lighter'; al(c, 1); g.fillStyle = '#fff'; g.beginPath(); g.arc(xh(hEnd), yv(val(hEnd)), 2.6 * s, 0, TAU); g.fill(); g.restore(); } }

   const em = c.st(.6, .9);
   if (em > 0) { const h = clamp(nowH * E.outExpo(em) + (c.lt % 60) * .012, 0, N), x = xh(h), v = val(h), y = yv(v), col = v >= 72 ? RED : v >= 68 ? AMB : C1;
    al(c, 1); g.strokeStyle = rgba(AMB, .75); g.lineWidth = 1; g.setLineDash([2 * s, 2 * s]); g.beginPath(); g.moveTo(Math.round(x) + .5, gy0); g.lineTo(Math.round(x) + .5, gy1); g.stroke(); g.setLineDash([]);
    const pr = fract(t * 1.1); g.save(); g.globalCompositeOperation = 'lighter'; al(c, 1 - pr); g.strokeStyle = col; g.beginPath(); g.arc(x, y, 3 * s + pr * 9 * s, 0, TAU); g.stroke(); g.restore();
    al(c, 1); g.fillStyle = col; g.beginPath(); g.arc(x, y, 3 * s, 0, TAU); g.fill(); g.strokeStyle = DARK; g.lineWidth = 1; g.stroke();
    const tag = 'AHORA · ITH ' + Math.round(v), tw = mw(tag, 9.5 * s, {mono: 1, w: 700}) + 10 * s, tgx = clamp(x - tw / 2, gx0, gx1 - tw);
    g.fillStyle = AMB; g.fillRect(tgx, gy0 - 19 * s, tw, 14 * s); tx(tag, tgx + tw / 2, gy0 - 11.5 * s, 9.5 * s, {mono: 1, w: 700, align: 'center', color: DARK, max: tw}); }

   const x0 = gx1 + 18 * s, w0 = cx + cw - x0, gTop = cy + 16 * s, gBot = cy + ch - 42 * s, r = Math.min(w0 * .4, (gBot - gTop) * .47), gcx = x0 + w0 / 2, gcy = (gTop + gBot) / 2 + r * .04, a0 = Math.PI * .75, a1 = Math.PI * 2.25, va = v => a0 + clamp(v / d.rachaMax, 0, 1) * (a1 - a0);
   let e = E.out(c.st(.45, .7));
   if (e > 0) { al(c, e); lab('Viento · racha', x0, cy + 4 * s, s, {color: rgba(AMB, .95), max: w0});
    g.lineWidth = 3.5 * s; [[0, 10, C1], [10, 15, AMB], [15, d.rachaMax, RED]].forEach(([a, b, col]) => { const s0 = va(a), s1 = Math.min(va(b), a0 + (a1 - a0) * e); if (s1 <= s0) return; g.strokeStyle = rgba(col, .6); g.beginPath(); g.arc(gcx, gcy, r, s0 + .015, s1 - .015); g.stroke(); });
    g.strokeStyle = 'rgba(220,240,245,.45)'; g.lineWidth = 1; g.beginPath(); for (let v = 0; v <= d.rachaMax; v += 2) { const a = va(v), big = v % 10 === 0, r0 = r - (big ? 10 : 6) * s - 3 * s; if (a > a0 + (a1 - a0) * e + 1e-3) break; g.moveTo(gcx + Math.cos(a) * r0, gcy + Math.sin(a) * r0); g.lineTo(gcx + Math.cos(a) * (r - 3 * s), gcy + Math.sin(a) * (r - 3 * s)); } g.stroke();
    [0, 10, 20, 30].forEach(v => { if (v > d.rachaMax) return; const a = va(v); al(c, e * .8); tx(v, gcx + Math.cos(a) * (r - 20 * s), gcy + Math.sin(a) * (r - 20 * s), 8.5 * s, {mono: 1, align: 'center', color: LOW}); }); }
   const en = c.st(.58, .9);
   if (en > 0) { const v = d.racha * E.outBack(en) + (en >= 1 ? TR.noise(t * 1.6, 7) * .9 : 0), a = va(v);
    g.save(); al(c, 1); g.shadowColor = RED; g.shadowBlur = 8 * s; g.strokeStyle = RED; g.lineWidth = Math.max(1.5, 2 * s); g.lineCap = 'round';
    g.beginPath(); g.moveTo(gcx - Math.cos(a) * 8 * s, gcy - Math.sin(a) * 8 * s); g.lineTo(gcx + Math.cos(a) * (r - 6 * s), gcy + Math.sin(a) * (r - 6 * s)); g.stroke(); g.restore();
    al(c, 1); g.fillStyle = DARK; g.strokeStyle = RED; g.lineWidth = c.lw; g.beginPath(); g.arc(gcx, gcy, 4.5 * s, 0, TAU); g.fill(); g.stroke();
    tx(nf(v, 1), gcx, gcy + r * .5, 19 * s, {mono: 1, w: 600, align: 'center', color: RED, max: r * 1.6}); al(c, .85); tx('m/s', gcx, gcy + r * .5 + 15 * s, 9.5 * s, {mono: 1, align: 'center', color: DIM}); }

   e = E.out(c.st(.72, .92));
   if (e > 0) { const bh = 34 * s, by = cy + ch - bh, bx = x0, bw = w0 * e; al(c, 1); g.fillStyle = rgba(AMB, .1); g.fillRect(bx, by, bw, bh); g.strokeStyle = rgba(AMB, .75); g.lineWidth = c.lw; g.strokeRect(Math.round(bx) + .5, Math.round(by) + .5, Math.round(bw) - 1, Math.round(bh) - 1);
    if (e > .5) { const ie = (e - .5) / .5, blink = .45 + .55 * (Math.sin(t * 6) > -.2 ? 1 : 0), ix = bx + 13 * s, iy = by + bh / 2; al(c, ie * blink); g.fillStyle = AMB; g.beginPath();
     g.moveTo(ix + 2 * s, iy - 9 * s); g.lineTo(ix - 5 * s, iy + 1.5 * s); g.lineTo(ix - .5 * s, iy + 1.5 * s); g.lineTo(ix - 2 * s, iy + 9 * s); g.lineTo(ix + 5 * s, iy - 1.5 * s); g.lineTo(ix + .5 * s, iy - 1.5 * s); g.closePath(); g.fill();
     al(c, ie); tx(d.tormenta, bx + 25 * s, iy - 6 * s, 12 * s, {w: 600, color: AMB, max: bw - 30 * s}); lab(d.aviso, bx + 25 * s, iy + 8 * s, s, {size: 8.5, color: RED, max: bw - 30 * s}); } } } });



 const MES = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
 def('sanidad', {w: 440, h: 280, title: 'Sanidad · Libro de explotación', right: 'OCA · AL DÍA',
  data: {mes0: 10, filas: [{n: 'Saneamiento', v: 'T3 B4 L4', sub: 'Calificación sanitaria vigente', p: 1, c: C1}, {n: 'Lengua azul', v: 'próxima en 215 d', sub: 'Vacunación · 24 animales', p: 150 / 365, c: C1},
   {n: 'IBR marcada', v: 'próxima en 120 d', sub: 'Vacunación · 24 animales', p: 60 / 180, c: AMB}], eventos: [{d: 120, l: 'IBR', c: AMB}, {d: 215, l: 'Lengua azul', c: C1}, {d: 330, l: 'Saneamiento', c: C1}]},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c;

   const ty = cy + 24 * s, x0 = cx + 4 * s, x1 = cx + cw - 4 * s, xd = dd => x0 + dd / 365 * (x1 - x0), el = E.inOut(c.st(.34, .6));
   if (el > 0) { al(c, .5); g.strokeStyle = C1; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, ty + .5); g.lineTo(x0 + (x1 - x0) * el, ty + .5); g.stroke();
    for (let i = 0; i < 12; i++) { const x = xd(i * 30.42), f = (x - x0) / (x1 - x0); if (f > el) break; al(c, .6); g.beginPath(); g.moveTo(Math.round(x) + .5, ty - 2.5 * s); g.lineTo(Math.round(x) + .5, ty + 2.5 * s); g.stroke();
     tx(MES[(d.mes0 + i) % 12], x + 15 * s, ty + 11 * s, 9 * s, {mono: 1, align: 'center', color: LOW}); }
    const pr = fract(t * .8); al(c, 1); g.fillStyle = INK; g.beginPath(); g.arc(x0, ty, 3 * s, 0, TAU); g.fill(); g.save(); g.globalCompositeOperation = 'lighter'; al(c, (1 - pr) * .8); g.strokeStyle = C1; g.beginPath(); g.arc(x0, ty, 3 * s + pr * 8 * s, 0, TAU); g.stroke(); g.restore();
    al(c, el); lab('Hoy', x0 - 2 * s, ty - 13 * s, s, {size: 8.5, color: INK}); }
   (d.eventos || []).forEach((ev, i) => { const e = c.st(.48 + i * .06, .62 + i * .06); if (e <= 0) return; const x = xd(ev.d), sc = pop(e), r = 4.5 * s * sc;
    al(c, sat(e * 3)); g.fillStyle = ev.c; g.beginPath(); g.moveTo(x, ty - r); g.lineTo(x + r, ty); g.lineTo(x, ty + r); g.lineTo(x - r, ty); g.closePath(); g.fill();
    const lw2 = mw(ev.l.toUpperCase(), 8.5 * s, {w: 700, track: .2}), lx = clamp(x, x0 + lw2 / 2 + 22 * s, x1 - lw2 / 2); lab(ev.l, lx, ty - 13 * s, s, {size: 8.5, align: 'center', color: ev.c, max: (x1 - x0) * .3}); });

   const F0 = d.filas || [], ry0 = cy + 46 * s, rh = (ch - 46 * s) / Math.max(1, F0.length);
   F0.forEach((r, i) => { const e = E.out(c.st(.5 + i * .08, .68 + i * .08)); if (e <= 0) return; const y = ry0 + i * rh, bx = cx + 32 * s, col = r.c || C1;
    if (i) { al(c, e * .25); g.strokeStyle = C1; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, Math.round(y) + .5); g.lineTo(cx + cw * e, Math.round(y) + .5); g.stroke(); }
    badge(c, cx + 11 * s, y + rh * .42, 10 * s, c.st(.6 + i * .08, .76 + i * .08), col);
    const vw = Math.min(mw(r.v, 12 * s, {mono: 1, w: 600}), cw * .48); al(c, e);
    tx(r.n, bx - (1 - e) * 14 * s, y + rh * .28, 13.5 * s, {w: 600, color: INK, max: cw - 32 * s - vw - 12 * s});
    tx(scr(r.v, c.st(.56 + i * .08, .78 + i * .08), t, i * 5), cx + cw, y + rh * .28, 12 * s, {mono: 1, w: 600, align: 'right', color: col, max: cw * .48});
    al(c, e * .9); tx(r.sub, bx, y + rh * .54, 10.5 * s, {color: DIM, max: cw - 32 * s});
    const pb = E.inOut(c.st(.6 + i * .08, .92)) * r.p, by = y + rh * .78, bw = cw - 32 * s; al(c, e); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(bx, by, bw, 3 * s); g.fillStyle = col; g.fillRect(bx, by, bw * pb, 3 * s);
    if (pb > 0) { const sh = fract(t * .5 + i * .3); g.save(); g.beginPath(); g.rect(bx, by - 1, bw * pb, 3 * s + 2); g.clip(); g.globalCompositeOperation = 'lighter'; const sx = bx + bw * pb * sh, gr = g.createLinearGradient(sx - 30 * s, 0, sx, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.55)'); g.fillStyle = gr; g.fillRect(sx - 30 * s, by - 1, 30 * s, 3 * s + 2); g.restore(); } }); } });



 const ESTADOS = ['Borrador', 'Revisión humana', 'Firmado'];
 def('tramites', {w: 480, h: 260, title: 'Trámites · Oficina comarcal', right: 'SIN ENVÍO AUTOMÁTICO',
  data: {filas: [{n: 'Guía de movimiento', sub: 'Lucera + 3 → parcela 7/133', s: 2}, {n: 'Censo anual', sub: '24 animales · 2026', s: 1}, {n: 'Comunicación de nacimiento', sub: 'Ternero · ES 39 0123 4568 02', s: 2}],
   lema: 'Tú firmas · nada se envía solo'},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c, F0 = d.filas || [], fh = 38 * s;
   const nameW = cw * .36, sx0 = cx + nameW + 34 * s, sx1 = cx + cw - 34 * s, nx = j => sx0 + j * (sx1 - sx0) / 2, gap = (sx1 - sx0) / 2;
   let e = c.st(.36, .55); if (e > 0) { al(c, e); ESTADOS.forEach((n, j) => lab(n, nx(j), cy + 5 * s, s, {size: 8.5, align: 'center', color: j === 1 ? rgba(AMB, .9) : DIM, max: gap * .95})); }
   const ry0 = cy + 22 * s, rh = (ch - 22 * s - fh - 8 * s) / Math.max(1, F0.length);
   F0.forEach((r, i) => { const e = E.out(c.st(.42 + i * .07, .6 + i * .07)); if (e <= 0) return; const y = ry0 + rh * (i + .5);
    al(c, e); tx(r.n, cx - (1 - e) * 14 * s, y - 7 * s, 13 * s, {w: 600, color: INK, max: nameW + 14 * s}); al(c, e * .9); tx(r.sub, cx, y + 9 * s, 9.5 * s, {mono: 1, color: DIM, max: nameW + 14 * s});
    const sp = r.s * E.inOut(c.st(.5 + i * .09, .8 + i * .07));
    al(c, e * .3); g.strokeStyle = C1; g.lineWidth = c.lw; g.beginPath(); g.moveTo(nx(0), y); g.lineTo(nx(0) + (nx(2) - nx(0)) * e, y); g.stroke();
    if (sp > 0) { al(c, 1); g.strokeStyle = r.s === 2 ? C1 : AMB; g.lineWidth = Math.max(1.5, 2 * s); g.beginPath(); g.moveTo(nx(0), y); g.lineTo(nx(0) + (nx(2) - nx(0)) * sp / 2, y); g.stroke();
     if (sp < r.s) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#fff'; g.beginPath(); g.arc(nx(0) + (nx(2) - nx(0)) * sp / 2, y, 2.5 * s, 0, TAU); g.fill(); g.restore(); } }
    for (let j = 0; j < 3; j++) { const x = nx(j), reached = sp >= j - .02, active = reached && j === r.s && r.s < 2, ne = reached ? sat((sp - j + .35) / .35) : 0;
     if (active) { const pr = fract(t * .9 + i * .3); al(c, 1); g.fillStyle = DARK; g.strokeStyle = AMB; g.lineWidth = c.lw * 1.2; g.beginPath(); g.arc(x, y, 7 * s * pop(ne), 0, TAU); g.fill(); g.stroke();
      g.fillStyle = AMB; g.beginPath(); g.arc(x, y, 3 * s * (.8 + .2 * Math.sin(t * 5)), 0, TAU); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter'; al(c, (1 - pr) * .7); g.beginPath(); g.arc(x, y, 7 * s + pr * 10 * s, 0, TAU); g.stroke(); g.restore();
      al(c, ne); tx('esperando tu revisión', x, y + 16 * s, 9 * s, {align: 'center', color: AMB, max: gap * 1.1}); }
     else if (reached && ne > 0) { const sc = pop(ne); al(c, 1); g.fillStyle = C1; g.beginPath(); g.arc(x, y, 7 * s * sc, 0, TAU); g.fill(); check(x, y + .3 * s, 4.8 * s * sc, sat(ne * 1.5 - .3), DARK, Math.max(1.4, 1.8 * s)); }
     else { al(c, e); g.fillStyle = DARK; g.strokeStyle = LOW; g.lineWidth = c.lw; g.beginPath(); g.arc(x, y, 5.5 * s, 0, TAU); g.fill(); g.stroke(); } } });

   e = E.out(c.st(.78, .94));
   if (e > 0) { const by = cy + ch - fh, bw = cw * e; al(c, 1); g.fillStyle = rgba(AMB, .1); g.fillRect(cx, by, bw, fh); g.strokeStyle = rgba(AMB, .7); g.lineWidth = c.lw; g.strokeRect(Math.round(cx) + .5, Math.round(by) + .5, Math.round(bw) - 1, Math.round(fh) - 1);
    if (e > .5) { const ie = (e - .5) / .5, iy = by + fh / 2, ix = cx + 15 * s; al(c, ie); g.strokeStyle = AMB; g.lineWidth = Math.max(1.2, 1.5 * s); g.lineJoin = 'round';
     g.beginPath(); g.moveTo(ix - 5 * s, iy + 7 * s); g.lineTo(ix - 4 * s, iy + 3 * s); g.lineTo(ix + 5 * s, iy - 6 * s); g.lineTo(ix + 7 * s, iy - 4 * s); g.lineTo(ix - 2 * s, iy + 5 * s); g.closePath(); g.stroke(); g.lineJoin = 'miter';
     const sigW = Math.min(90 * s, cw * .22); tx(d.lema, cx + 30 * s, iy + .5 * s, 13.5 * s, {w: 600, color: AMB, max: cw - 30 * s - sigW - 18 * s});
     const sx = cx + cw - sigW - 10 * s, pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push(sx + u * sigW, iy + 2 * s + Math.sin(u * 19) * 5 * s * (1 - u * .5) - Math.sin(u * 5.5) * 3 * s); }
     al(c, ie * .9); g.strokeStyle = INK; g.lineWidth = Math.max(1, 1.3 * s); g.lineCap = 'round'; poly(pts, E.inOut(c.st(.86, 1))); g.lineCap = 'butt';
     al(c, ie * .35); g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(sx, iy + 10 * s); g.lineTo(sx + sigW, iy + 10 * s); g.stroke(); } } } });



 def('local', {w: 440, h: 230, title: 'Todo en local', right: 'SIN NUBE',
  data: {ip: '127.0.0.1', filas: ['Sin nube obligatoria', 'Tus datos en tu explotación', 'Funciona sin conexión'], candado: 'Bajo tu llave'},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c, lw0 = Math.min(cw * .4, ch * 1.1), scx = cx + lw0 / 2, scy = cy + ch * .4;

   const er = c.st(.42, .7);
   if (er > 0) { const Rm = lw0 * .78; g.save(); g.beginPath(); g.rect(cx - c.pad, cy - 6 * s, lw0 + c.pad, ch + 6 * s + c.pad); g.clip();
    al(c, er * .25); g.strokeStyle = C1; g.lineWidth = 1; g.setLineDash([2 * s, 4 * s]); [.45, .75].forEach(f => { g.beginPath(); g.arc(scx, scy, Rm * f * E.out(er), 0, TAU); g.stroke(); }); g.setLineDash([]);
    for (let i = 0; i < 3; i++) { const ph = fract(t * .42 + i / 3), rr = 30 * s + ph * Rm; al(c, er * (1 - ph) * .55); g.strokeStyle = C1; g.lineWidth = Math.max(1, 1.3 * s); g.beginPath(); g.arc(scx, scy, rr, 0, TAU); g.stroke(); } g.restore(); }

   const uw = Math.min(78 * s, lw0 * .62), uh = 15 * s, ug = 4 * s, top = scy - (3 * uh + 2 * ug) / 2;
   for (let i = 0; i < 3; i++) { const e = c.st(.38 + i * .05, .54 + i * .05); if (e <= 0) continue; const sc = pop(e), y = top + i * (uh + ug) + (1 - E.out(e)) * 14 * s;
    al(c, sat(e * 3)); g.save(); g.translate(scx, y + uh / 2); g.scale(sc, 1); g.fillStyle = 'rgba(6,20,24,.95)'; g.strokeStyle = C1; g.lineWidth = c.lw; g.fillRect(-uw / 2, -uh / 2, uw, uh); g.strokeRect(-uw / 2 + .5, -uh / 2 + .5, uw - 1, uh - 1);
    for (let j = 0; j < 2; j++) { const on = hsh(Math.floor(t * (5 + j * 3) + i * 7), j + i * 3) > .35; g.fillStyle = on ? (j ? AMB : C1) : rgba(C1, .2); g.beginPath(); g.arc(-uw / 2 + (7 + j * 6) * s, 0, 1.8 * s, 0, TAU); g.fill(); }
    g.strokeStyle = rgba(C1, .45); g.lineWidth = 1; g.beginPath(); for (let j = 0; j < 5; j++) { const lx = uw / 2 - (8 + j * 5) * s; g.moveTo(lx, -uh / 4); g.lineTo(lx, uh / 4); } g.stroke(); g.restore(); }
   let e = c.st(.5, .72); if (e > 0) { al(c, sat(e * 3)); const by = top + 3 * uh + 2 * ug; tx(scr(d.ip, e, t, 2), scx, by + 18 * s, 15 * s, {mono: 1, w: 600, align: 'center', color: INK, max: lw0});
    al(c, e * .9); lab('Servidor en tu explotación', scx, by + 35 * s, s, {size: 8, align: 'center', color: DIM, max: lw0}); }

   const x0 = cx + lw0 + 16 * s, w0 = cx + cw - x0, rows = d.filas || [];
   rows.forEach((r, i) => { const y = cy + 12 * s + i * 30 * s, e = E.out(c.st(.5 + i * .07, .68 + i * .07)); if (e <= 0) return;
    badge(c, x0 + 9 * s, y, 8.5 * s, c.st(.54 + i * .07, .7 + i * .07), C1); al(c, e); tx(r, x0 + 26 * s - (1 - e) * 16 * s, y + .5 * s, 13 * s, {w: 500, color: INK, max: w0 - 26 * s}); });

   e = c.st(.74, .96);
   if (e > 0) { const ly = cy + ch - 16 * s, lx = x0 + 9 * s, bw = 17 * s, bh = 13 * s, cl = E.outBack(sat((e - .3) / .5)), lift = (1 - cl) * 7 * s, click = sat((e - .62) / .38);
    al(c, sat(e * 3)); g.strokeStyle = cl >= .98 ? C1 : AMB; g.lineWidth = Math.max(1.5, 2 * s); g.beginPath(); g.arc(lx, ly - bh / 2 - lift, 5.2 * s, Math.PI, 0); g.lineTo(lx + 5.2 * s, ly - bh / 2 - lift + 3 * s * (1 - cl)); g.moveTo(lx - 5.2 * s, ly - bh / 2 - lift); g.lineTo(lx - 5.2 * s, ly - bh / 2 + 2 * s); g.stroke();
    g.fillStyle = cl >= .98 ? C1 : AMB; rrect(lx - bw / 2, ly - bh / 2, bw, bh, 2 * s); g.fill(); g.fillStyle = DARK; g.fillRect(lx - 1 * s, ly - 2.5 * s, 2 * s, 5 * s);
    if (click > 0 && click < 1) { g.save(); g.globalCompositeOperation = 'lighter'; al(c, (1 - click) * .8); g.strokeStyle = C1; g.lineWidth = 1.5; g.beginPath(); g.arc(lx, ly - 2 * s, 10 * s + click * 18 * s, 0, TAU); g.stroke(); g.restore(); }
    al(c, sat(e * 2)); tx(d.candado, x0 + 26 * s, ly - 1 * s, 13 * s, {w: 600, color: C1, max: w0 - 26 * s}); } } });



 def('telemetria', {w: 480, h: 250, title: 'Pastor aéreo · Telemetría', right: 'ENLACE 868 MHz',
  data: {alt: 42, vel: 8.4, bat: .78, modo: 'RONDA AUTO', rtk: 'RTK FIJO', precision: '± 2 cm', enlace: .86},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c, live = c.st(.8, 1);
   const alt = Number(d.alt) + TR.noise(t * .6, 1) * .35 * live, vel = Math.max(0, Number(d.vel) + TR.noise(t * .9, 2) * .25 * live), bat = clamp(Number(d.bat) > 1 ? Number(d.bat) / 100 : Number(d.bat), 0, 1);

   const tw0 = 58 * s, mid = cy + ch / 2, ppm = ch / 16; let e = E.out(c.st(.36, .58));
   if (e > 0) { g.save(); g.beginPath(); g.rect(cx, cy, tw0, ch); g.clip(); al(c, e); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(cx, cy, tw0, ch);
    const sh = (1 - e) * ch * .5; g.strokeStyle = 'rgba(220,240,245,.6)'; g.lineWidth = 1;
    for (let m = Math.floor(alt - 9); m <= Math.ceil(alt + 9); m++) { const y = mid - (m - alt) * ppm + sh, fade = 1 - Math.min(1, Math.abs(y - mid) / (ch * .55)); if (fade <= 0) continue; const big = m % 5 === 0;
     al(c, e * fade); g.beginPath(); g.moveTo(cx + tw0 - (big ? 10 : 5) * s, Math.round(y) + .5); g.lineTo(cx + tw0, Math.round(y) + .5); g.stroke(); if (big) tx(m, cx + tw0 - 14 * s, y, 9.5 * s, {mono: 1, align: 'right', color: DIM}); }
    g.restore(); al(c, e); g.strokeStyle = rgba(C1, .5); g.beginPath(); g.moveTo(cx + tw0 + .5, cy); g.lineTo(cx + tw0 + .5, cy + ch); g.stroke();
    const bx = cx + 2 * s, bw = tw0 - 4 * s, bh = 22 * s; g.fillStyle = DARK; g.strokeStyle = C1; g.lineWidth = c.lw; g.beginPath(); g.moveTo(bx, mid - bh / 2); g.lineTo(bx + bw - 6 * s, mid - bh / 2); g.lineTo(bx + bw, mid); g.lineTo(bx + bw - 6 * s, mid + bh / 2); g.lineTo(bx, mid + bh / 2); g.closePath(); g.fill(); g.stroke();
    tx(nf(alt, 1), bx + bw - 9 * s, mid + .5 * s, 13 * s, {mono: 1, w: 600, align: 'right', color: INK, max: bw - 10 * s}); al(c, e * .8); lab('Alt · m', cx + 3 * s, cy + 6 * s, s, {size: 8, color: DIM}); }

   const R = Math.min(ch * .36, (cw - tw0) * .2), ax = cx + tw0 + 18 * s + R, ay = cy + R + 6 * s; e = E.out(c.st(.42, .66));
   if (e > 0) { const roll = (d.roll ?? 7 * TR.noise(t * .35, 4)) * Math.PI / 180, pitch = d.pitch ?? 4 * TR.noise(t * .3, 9), pp = R / 22, Re = R * (.6 + .4 * e);
    g.save(); g.beginPath(); g.arc(ax, ay, Re, 0, TAU); g.clip(); al(c, e); const sk = g.createLinearGradient(0, ay - Re, 0, ay + Re); sk.addColorStop(0, rgba(C1, .26)); sk.addColorStop(.5, rgba(C1, .08)); g.fillStyle = sk; g.fillRect(ax - Re, ay - Re, 2 * Re, 2 * Re);
    g.translate(ax, ay); g.rotate(-roll); g.translate(0, pitch * pp); const gd = g.createLinearGradient(0, 0, 0, R * 1.2); gd.addColorStop(0, 'rgba(120,86,40,.42)'); gd.addColorStop(1, 'rgba(40,28,12,.5)'); g.fillStyle = gd; g.fillRect(-2 * R, 0, 4 * R, 2 * R);
    g.strokeStyle = 'rgba(240,250,250,.85)'; g.lineWidth = Math.max(1, 1.3 * s); g.beginPath(); g.moveTo(-2 * R, 0); g.lineTo(2 * R, 0); g.stroke();
    g.strokeStyle = 'rgba(240,250,250,.45)'; g.lineWidth = 1; g.beginPath(); [-10, -5, 5, 10].forEach(p => { const yy = -p * pp, hw = (p % 10 ? 7 : 13) * s; g.moveTo(-hw, yy); g.lineTo(hw, yy); }); g.stroke(); g.restore();
    al(c, e); g.strokeStyle = rgba(C1, .7); g.lineWidth = c.lw; g.beginPath(); g.arc(ax, ay, Re, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(220,240,245,.55)'; g.beginPath(); [-30, -20, -10, 0, 10, 20, 30].forEach(dg => { const a = -Math.PI / 2 + dg * Math.PI / 180, l = dg % 30 === 0 ? 7 : 4; g.moveTo(ax + Math.cos(a) * Re, ay + Math.sin(a) * Re); g.lineTo(ax + Math.cos(a) * (Re + l * s), ay + Math.sin(a) * (Re + l * s)); }); g.stroke();
    g.save(); g.translate(ax, ay); g.rotate(-roll); g.fillStyle = INK; g.beginPath(); g.moveTo(0, -Re + 1 * s); g.lineTo(-3.5 * s, -Re + 7 * s); g.lineTo(3.5 * s, -Re + 7 * s); g.closePath(); g.fill(); g.restore();
    g.strokeStyle = AMB; g.lineWidth = Math.max(1.5, 2.2 * s); g.lineJoin = 'round'; g.beginPath(); g.moveTo(ax - R * .55, ay); g.lineTo(ax - R * .18, ay); g.lineTo(ax - R * .09, ay + 5 * s); g.moveTo(ax + R * .55, ay); g.lineTo(ax + R * .18, ay); g.lineTo(ax + R * .09, ay + 5 * s); g.stroke(); g.lineJoin = 'miter';
    g.fillStyle = AMB; g.beginPath(); g.arc(ax, ay, 2.2 * s, 0, TAU); g.fill();
    al(c, sat((e - .3) / .7)); tx(String(d.modo).toUpperCase(), ax, ay + R + 18 * s, 11 * s, {w: 700, track: .18, align: 'center', color: AMB, max: 2 * R + 30 * s}); }

   const x0 = ax + R + 22 * s, w0 = cx + cw - x0;
   e = E.out(c.st(.48, .7));
   if (e > 0) { al(c, e); lab('Velocidad', x0, cy + 5 * s, s, {max: w0 * .55}); const vw = tx(nf(vel, 1), x0, cy + 30 * s, 30 * s, {mono: 1, w: 500, color: INK, measure: 1}); tx('m/s', x0 + vw + 4 * s, cy + 36 * s, 10.5 * s, {mono: 1, color: DIM});
    const bR = Math.min(24 * s, w0 * .18), bcx = x0 + w0 - bR - 3 * s, bcy = cy + bR + 6 * s, a0 = Math.PI * .75, a1 = Math.PI * 2.25, bv = bat * E.inOut(c.st(.52, .85)), col = bat > .3 ? C1 : bat > .15 ? AMB : RED;
    g.lineWidth = 3.5 * s; g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.arc(bcx, bcy, bR, a0, a1); g.stroke(); if (bv > 0) { g.strokeStyle = col; g.beginPath(); g.arc(bcx, bcy, bR, a0, a0 + (a1 - a0) * bv); g.stroke(); }
    tx(nf(bv * 100) + '%', bcx, bcy, 11 * s, {mono: 1, w: 600, align: 'center', color: INK, max: bR * 1.7}); lab('Bat', bcx, bcy + bR * .9, s, {size: 7.5, align: 'center', color: DIM}); }
   e = c.st(.6, .78);
   if (e > 0) { const py = cy + ch * .56, pt = String(d.rtk).toUpperCase(), pw = mw(pt, 11 * s, {w: 700, track: .14}) + 24 * s, ph = 21 * s, sc = pop(e);
    g.save(); g.translate(x0 + pw / 2, py); g.scale(sc, sc); al(c, sat(e * 3)); g.fillStyle = C1; rrect(-pw / 2, -ph / 2, pw, ph, ph / 2); g.fill();
    g.fillStyle = DARK; al(c, sat(e * 3) * (.4 + .6 * (Math.sin(t * 6) > 0))); g.beginPath(); g.arc(-pw / 2 + 9 * s, 0, 2.6 * s, 0, TAU); g.fill(); al(c, sat(e * 3));
    tx(pt, -pw / 2 + 16 * s, .5 * s, 11 * s, {w: 700, track: .14, color: DARK, max: pw - 18 * s}); g.restore();
    al(c, e); tx(d.precision, x0 + pw + 8 * s, py + .5 * s, 10.5 * s, {mono: 1, color: DIM, max: w0 - pw - 8 * s}); }
   e = c.st(.66, .86);
   if (e > 0) { const by = cy + ch - 2 * s, lvl = clamp(d.enlace + TR.noise(t * 1.3, 11) * .12 * live, 0, 1), nb = 5;
    al(c, e); lab('Enlace', x0, by - 24 * s, s, {size: 8.5, color: DIM});
    for (let i = 0; i < nb; i++) { const bh = (5 + i * 3.2) * s, on = (i + 1) / nb <= lvl * e + .05; al(c, e); g.fillStyle = on ? C1 : 'rgba(255,255,255,.12)'; g.fillRect(x0 + i * 7 * s, by - bh, 4.5 * s, bh); }
    al(c, e * .85); tx('RSSI −' + Math.round(84 + (1 - lvl) * 20) + ' dBm', x0 + nb * 7 * s + 8 * s, by - 6 * s, 10 * s, {mono: 1, color: DIM, max: w0 - nb * 7 * s - 8 * s}); } } });



 const hasConic = typeof CanvasRenderingContext2D !== 'undefined' && 'createConicGradient' in CanvasRenderingContext2D.prototype;
 def('radar', {w: 480, h: 260, title: 'Comunicaciones · Cobertura', right: 'MALLA 868',
  data: {banda: '868 MHz', cobertura: 100, nodos: [{id: 'Paso 1', a: -2.5, r: .62}, {id: 'Paso 2', a: -1.25, r: .74}, {id: 'Paso 3', a: .35, r: .52}, {id: 'Paso 4', a: 1.45, r: .68}, {id: 'Paso 5', a: 2.75, r: .42},
   {id: 'R1', a: -.45, r: .86, rel: true}, {id: 'R2', a: 2.05, r: .88, rel: true}]},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c, D = Math.min(ch, cw * .52), R = D / 2 - 4 * s, rcx = cx + R + 4 * s, rcy = cy + ch / 2, nodes = d.nodos || [];
   const er = E.inOut(c.st(.34, .62));
   if (er > 0) { al(c, 1); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.arc(rcx, rcy, R * er, 0, TAU); g.fill();
    g.strokeStyle = rgba(C1, .22); g.lineWidth = 1; [.25, .5, .75].forEach(f => { g.beginPath(); g.arc(rcx, rcy, R * f, -Math.PI / 2, -Math.PI / 2 + TAU * er); g.stroke(); });
    g.strokeStyle = rgba(C1, .55); g.lineWidth = c.lw; g.beginPath(); g.arc(rcx, rcy, R, -Math.PI / 2, -Math.PI / 2 + TAU * er); g.stroke();
    g.strokeStyle = rgba(C1, .16); g.lineWidth = 1; g.beginPath(); g.moveTo(rcx - R * er, rcy); g.lineTo(rcx + R * er, rcy); g.moveTo(rcx, rcy - R * er); g.lineTo(rcx, rcy + R * er); g.stroke();
    g.strokeStyle = rgba(C1, .4); g.beginPath(); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; if (a > TAU * er) break; const l = i % 6 ? 3 : 6; g.moveTo(rcx + Math.cos(a - Math.PI / 2) * R, rcy + Math.sin(a - Math.PI / 2) * R); g.lineTo(rcx + Math.cos(a - Math.PI / 2) * (R - l * s), rcy + Math.sin(a - Math.PI / 2) * (R - l * s)); } g.stroke();
    al(c, er * .8); tx('500 m', rcx + 3 * s, rcy - R * .5 - 6 * s, 8.5 * s, {mono: 1, color: LOW}); tx('1 km', rcx + 3 * s, rcy - R + 8 * s, 8.5 * s, {mono: 1, color: LOW}); }

   const ez = E.out(c.st(.5, .72));
   if (ez > 0) { al(c, ez); g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, rr = R * ez * (.86 + .07 * Math.sin(3 * a + 1) + .05 * Math.sin(5 * a + 2)); i ? g.lineTo(rcx + Math.cos(a) * rr, rcy + Math.sin(a) * rr) : g.moveTo(rcx + Math.cos(a) * rr, rcy + Math.sin(a) * rr); } g.closePath();
    g.fillStyle = rgba(C1, .07); g.fill(); g.strokeStyle = rgba(C1, .35); g.setLineDash([3 * s, 3 * s]); g.lineWidth = 1; g.stroke(); g.setLineDash([]); }

   const sw = c.st(.48, .7), A0 = (t * 1.3) % TAU, W = 1.1;
   if (sw > 0) { g.save(); g.globalCompositeOperation = 'lighter'; al(c, sw);
    if (hasConic) { const cg = g.createConicGradient(A0 - W, rcx, rcy); cg.addColorStop(0, rgba(C1, 0)); cg.addColorStop(W / TAU, rgba(C1, .3)); cg.addColorStop(W / TAU + .002, rgba(C1, 0)); cg.addColorStop(1, rgba(C1, 0)); g.fillStyle = cg; g.beginPath(); g.moveTo(rcx, rcy); g.arc(rcx, rcy, R, A0 - W, A0); g.closePath(); g.fill(); }
    else for (let i = 0; i < 10; i++) { g.fillStyle = rgba(C1, .03 * (i + 1) / 10 * 3); g.beginPath(); g.moveTo(rcx, rcy); g.arc(rcx, rcy, R, A0 - W + i * W / 10, A0 - W + (i + 1) * W / 10); g.closePath(); g.fill(); }
    g.strokeStyle = rgba(C1, .9); g.lineWidth = Math.max(1, 1.3 * s); g.beginPath(); g.moveTo(rcx, rcy); g.lineTo(rcx + Math.cos(A0) * R, rcy + Math.sin(A0) * R); g.stroke(); g.restore(); }

   let nP = 0, nR = 0, tP = 0, tR = 0;
   nodes.forEach((n, i) => { n.rel ? tR++ : tP++; const e = c.st(.56 + i * .035, .68 + i * .035); if (e <= 0) return; n.rel ? nR++ : nP++;
    const x = rcx + Math.cos(n.a) * n.r * R, y = rcy + Math.sin(n.a) * n.r * R, df = ((A0 - n.a) % TAU + TAU) % TAU, b = Math.exp(-df * 1.5) * sw, col = n.rel ? AMB : C1, sc = pop(e), base = .35 + .65 * b;
    al(c, sat(e * 3) * base); g.fillStyle = col;
    if (n.rel) { const r = 5 * s * sc; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .9, y + r * .6); g.lineTo(x - r * .9, y + r * .6); g.closePath(); g.fill(); }
    else { g.beginPath(); g.arc(x, y, 3 * s * sc, 0, TAU); g.fill(); }
    if (b > .05) { g.save(); g.globalCompositeOperation = 'lighter'; al(c, b * .8); g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 4 * s + (1 - b) * 12 * s, 0, TAU); g.stroke(); g.restore(); }
    al(c, sat(e * 2) * (.4 + .6 * b)); tx(n.id, x + 7 * s, y - 7 * s, 8.5 * s, {mono: 1, w: 600, color: n.rel ? AMB : INK}); });

   const x0 = rcx + R + 20 * s, w0 = cx + cw - x0; let e = E.out(c.st(.5, .7));
   if (e > 0) { al(c, e); lab('Banda', x0, cy + 6 * s, s, {max: w0}); tx(scr(d.banda, c.st(.52, .78), t, 4), x0, cy + 30 * s, 25 * s, {mono: 1, w: 500, color: INK, max: w0}); }
   e = E.out(c.st(.58, .78));
   if (e > 0) { al(c, e); lab('Cobertura de vuelo', x0, cy + 62 * s, s, {max: w0}); const cv = d.cobertura * E.outExpo(c.st(.62, .95)); tx(nf(cv) + ' %', x0, cy + 87 * s, 25 * s, {mono: 1, w: 500, color: C1, max: w0});
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x0, cy + 106 * s, w0, 3 * s); g.fillStyle = C1; g.fillRect(x0, cy + 106 * s, w0 * cv / 100, 3 * s); }
   e = E.out(c.st(.64, .84));
   if (e > 0) { const ly = cy + ch - 34 * s; [[C1, 'Referenciadores PRC', nP + '/' + tP, false], [AMB, 'Repetidores', nR + '/' + tR, true]].forEach(([col, l, v, tri], j) => { const y = ly + j * 20 * s; al(c, e); g.fillStyle = col; g.beginPath();
     if (tri) { g.moveTo(x0 + 4 * s, y - 4.5 * s); g.lineTo(x0 + 8.5 * s, y + 3 * s); g.lineTo(x0 - .5 * s, y + 3 * s); g.closePath(); } else g.arc(x0 + 4 * s, y, 3 * s, 0, TAU); g.fill();
     const vw = mw(v, 11 * s, {mono: 1, w: 600}); tx(l, x0 + 14 * s, y + .5 * s, 11 * s, {color: DIM, max: w0 - 14 * s - vw - 8 * s}); tx(v, x0 + w0, y + .5 * s, 11 * s, {mono: 1, w: 600, align: 'right', color: INK}); }); } } });



 def('alerta', {w: 440, h: 250, title: 'Alerta · Geocerca', right: 'PRIORIDAD 1', color: RED, alert: true,
  data: {titulo: 'Fuera del cercado', detalle: 'Tostada · parcela 8/191', eta: 26, etaLabel: 'Llegada del dron',
   acciones: [{n: 'Aviso al ganadero', v: 'ENVIADO', c: C1, ok: true}, {n: 'Pastor aéreo en camino', v: 'EN VUELO', c: AMB}, {n: 'Corzo enviado', v: 'EN RUTA', c: C1}]},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c;

   const ix = cx + 24 * s, iy = cy + 25 * s; let e = c.st(.36, .55);
   if (e > 0) { const sc = pop(e), blink = .55 + .45 * (Math.sin(t * 8) > 0 ? 1 : 0);
    if (e >= 1) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { const ph = fract(t * .7 + i * .5); al(c, (1 - ph) * .5); g.strokeStyle = RED; g.lineWidth = 1.2; g.beginPath(); g.arc(ix, iy + 2 * s, 18 * s + ph * 26 * s, 0, TAU); g.stroke(); } g.restore(); }
    g.save(); g.translate(ix, iy); g.scale(sc, sc); al(c, sat(e * 3)); g.fillStyle = rgba(RED, .18 + .12 * blink); g.strokeStyle = RED; g.lineWidth = Math.max(1.5, 2 * s); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, -17 * s); g.lineTo(18 * s, 14 * s); g.lineTo(-18 * s, 14 * s); g.closePath(); g.fill(); g.stroke(); g.lineJoin = 'miter';
    al(c, sat(e * 3) * blink); g.fillStyle = '#fff'; g.fillRect(-1.4 * s, -7 * s, 2.8 * s, 12 * s); g.fillRect(-1.4 * s, 8 * s, 2.8 * s, 2.8 * s); g.restore(); }

   const tw = 108 * s; e = E.out(c.st(.44, .62));
   if (e > 0) { const rem = Math.max(0, d.eta - Math.max(0, c.lt - .6)), mm = Math.floor(rem / 60), ss = rem - mm * 60, txt = String(mm).padStart(2, '0') + ':' + nf(ss, 1).padStart(4, '0');
    al(c, e); lab(d.etaLabel, cx + cw, cy + 5 * s, s, {align: 'right', color: rgba(AMB, .9), max: tw}); tx(scr(txt, c.st(.46, .66), t, 9), cx + cw, cy + 28 * s, 22 * s, {mono: 1, w: 600, align: 'right', color: rem > 0 ? AMB : C1, max: tw}); }

   const tx0 = cx + 52 * s, tmax = cw - 52 * s - tw - 8 * s; e = E.out(c.st(.4, .6));
   if (e > 0) { al(c, e); tx(d.titulo, tx0 - (1 - e) * 16 * s, cy + 15 * s, 21 * s, {w: 600, color: '#fff', max: tmax}); }
   e = E.out(c.st(.46, .66)); if (e > 0) { al(c, e); tx(d.detalle, tx0, cy + 39 * s, 13 * s, {w: 500, color: '#ffb7c0', max: tmax}); }
   e = E.inOut(c.st(.5, .7)); if (e > 0) { al(c, .35); g.strokeStyle = RED; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy + 60 * s + .5); g.lineTo(cx + cw * e, cy + 60 * s + .5); g.stroke(); }

   (d.acciones || []).forEach((a, i) => { const e = c.st(.56 + i * .1, .7 + i * .1); if (e <= 0) return; const y = cy + 77 * s + i * 23 * s, ie = E.out(e), col = a.c || C1;
    al(c, ie); if (a.ok) check(cx + 7 * s, y, 6 * s, sat(e * 1.6 - .4), col, Math.max(1.4, 1.8 * s));
    else { const ang = t * 5 + i; g.strokeStyle = col; g.lineWidth = Math.max(1.3, 1.6 * s); g.beginPath(); g.arc(cx + 7 * s, y, 5.5 * s, ang, ang + 4.2); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(cx + 7 * s, y, 1.6 * s, 0, TAU); g.fill(); }
    const full = a.n, n = Math.ceil(full.length * sat(e * 1.5)); const vw = Math.min(mw(a.v, 10.5 * s, {mono: 1, w: 700}), cw * .35);
    tx(full.slice(0, n), cx + 22 * s, y + .5 * s, 13 * s, {w: 500, color: INK, max: cw - 22 * s - vw - 14 * s});
    if (e > .6) { const ve = (e - .6) / .4; al(c, ve); g.fillStyle = rgba(col, .14); const pw = vw + 12 * s; g.fillRect(cx + cw - pw, y - 8 * s, pw, 16 * s); tx(a.v, cx + cw - 6 * s, y + .5 * s, 10.5 * s, {mono: 1, w: 700, align: 'right', color: col, max: cw * .35}); } });

   e = c.st(.7, .9); if (e > 0) { const by = cy + ch - 4 * s, bh = 4 * s; g.save(); g.beginPath(); g.rect(cx, by, cw * E.out(e), bh); g.clip(); al(c, .5); g.fillStyle = RED; const st2 = 10 * s, off = (t * 24 * s) % (2 * st2);
    g.beginPath(); for (let x = cx - 2 * st2 + off; x < cx + cw + st2; x += 2 * st2) { g.moveTo(x, by + bh); g.lineTo(x + st2, by + bh); g.lineTo(x + st2 + bh, by); g.lineTo(x + bh, by); g.closePath(); } g.fill(); g.restore(); } } });



 def('rebano', {w: 400, h: 220, title: 'Recuento del rebaño', right: 'UHF PASIVO',
  data: {n: 24, total: 24, etiqueta: 'En recinto', falta: '', hora: 6 * 3600 + 42 * 60 + 10},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c, tot = Math.max(1, d.total | 0), n = clamp(d.n | 0, 0, tot), cur = n * E.inOut(c.st(.46, .9)), done = c.st(.9, 1) >= 1;
   const R = Math.min(ch * .4, cw * .2), rcx = cx + R + 8 * s, rcy = cy + ch * .47; let e = E.out(c.st(.36, .58));
   if (e > 0) { const gapA = Math.min(.05, TAU / tot * .25), seg = TAU / tot, a0 = -Math.PI / 2;
    g.lineWidth = Math.max(2, 4.5 * s); al(c, e); g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); for (let i = Math.ceil(cur); i < tot; i++) { if (i / tot > e) break; g.moveTo(rcx + Math.cos(a0 + i * seg + gapA) * R, rcy + Math.sin(a0 + i * seg + gapA) * R); g.arc(rcx, rcy, R, a0 + i * seg + gapA, a0 + (i + 1) * seg - gapA); } g.stroke();
    g.strokeStyle = C1; g.beginPath(); for (let i = 0; i < Math.floor(cur); i++) { g.moveTo(rcx + Math.cos(a0 + i * seg + gapA) * R, rcy + Math.sin(a0 + i * seg + gapA) * R); g.arc(rcx, rcy, R, a0 + i * seg + gapA, a0 + (i + 1) * seg - gapA); } g.stroke();
    if (done && n < tot) { al(c, .6 + .4 * Math.sin(t * 6)); g.strokeStyle = RED; g.beginPath(); for (let i = n; i < tot; i++) { g.moveTo(rcx + Math.cos(a0 + i * seg + gapA) * R, rcy + Math.sin(a0 + i * seg + gapA) * R); g.arc(rcx, rcy, R, a0 + i * seg + gapA, a0 + (i + 1) * seg - gapA); } g.stroke(); }
    const fi = Math.floor(cur); if (!done && fi > 0 && cur < n) { g.save(); g.globalCompositeOperation = 'lighter'; al(c, 1); g.strokeStyle = '#fff'; g.beginPath(); g.arc(rcx, rcy, R, a0 + (fi - 1) * seg + gapA, a0 + fi * seg - gapA); g.stroke(); g.restore(); }
    al(c, e * .35); g.strokeStyle = C1; g.lineWidth = 1; g.beginPath(); g.arc(rcx, rcy, R + 8 * s, 0, TAU); g.stroke();
    const ra = t * .8; al(c, e * .9); g.lineWidth = Math.max(1.2, 1.6 * s); g.beginPath(); g.arc(rcx, rcy, R + 8 * s, ra, ra + .5); g.stroke(); g.beginPath(); g.arc(rcx, rcy, R + 8 * s, ra + Math.PI, ra + Math.PI + .2); g.stroke();
    al(c, e); const big = String(Math.floor(cur)), bw = mw(big, 40 * s, {w: 300}), sw = mw('/' + tot, 15 * s, {mono: 1}), x0 = rcx - (bw + sw + 2 * s) / 2;
    tx(big, x0, rcy - 2 * s, 40 * s, {w: 300, color: INK}); tx('/' + tot, x0 + bw + 2 * s, rcy + 6 * s, 15 * s, {mono: 1, color: DIM});
    lab(d.etiqueta, rcx, rcy + 24 * s, s, {size: 8.5, align: 'center', color: DIM, max: R * 1.7}); }

   const gx0 = rcx + R + 28 * s, gw = cx + cw - gx0, gy0 = cy + 20 * s, gh = ch - 20 * s - 28 * s;
   e = c.st(.4, .6);
   if (e > 0 && gw > 10 && gh > 10) { al(c, e); lab('Recuento UHF', gx0, cy + 5 * s, s, {max: gw * .55}); const sec = (d.hora + Math.floor(c.lt)) % 86400, hh = String(Math.floor(sec / 3600)).padStart(2, '0'), mi = String(Math.floor(sec / 60) % 60).padStart(2, '0'), se = String(sec % 60).padStart(2, '0');
    tx(hh + ':' + mi + ':' + se, gx0 + gw, cy + 5 * s, 9.5 * s, {mono: 1, align: 'right', color: DIM, max: gw * .45});
    const cols = Math.max(1, Math.ceil(Math.sqrt(tot * gw / gh))), rows = Math.ceil(tot / cols), cell = Math.min(gw / cols, gh / rows), rr = Math.max(1.5, cell * .27), ox = gx0 + (gw - cell * cols) / 2 + cell / 2, oy = gy0 + cell / 2;
    for (let i = 0; i < tot; i++) { const x = ox + (i % cols) * cell, y = oy + Math.floor(i / cols) * cell, lit = i < Math.floor(cur);
     if (lit) { al(c, 1); g.fillStyle = C1; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); }
     else if (done && i >= n) { al(c, .6 + .4 * Math.sin(t * 6)); g.strokeStyle = RED; g.lineWidth = Math.max(1, 1.3 * s); g.beginPath(); g.arc(x, y, rr, 0, TAU); g.stroke(); }
     else { al(c, e * .55); g.strokeStyle = LOW; g.lineWidth = 1; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.stroke(); } }
    const fi = Math.floor(cur); if (!done && fi > 0 && fi <= tot) { const i = fi - 1, x = ox + (i % cols) * cell, y = oy + Math.floor(i / cols) * cell, ph = fract(cur); g.save(); g.globalCompositeOperation = 'lighter'; al(c, 1 - ph); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, rr * (1 + ph * 1.5), 0, TAU); g.fill(); g.restore(); }
    const se2 = c.st(.9, 1); if (se2 > 0) { const y = cy + ch - 8 * s; al(c, se2);
     if (n >= tot) { check(gx0 + 6 * s, y, 5.5 * s, se2, C1, Math.max(1.4, 1.8 * s)); tx('Rebaño completo', gx0 + 18 * s, y + .5 * s, 12.5 * s, {w: 600, color: C1, max: gw - 18 * s}); }
     else { g.fillStyle = AMB; g.beginPath(); g.moveTo(gx0 + 6 * s, y - 6 * s); g.lineTo(gx0 + 12 * s, y + 5 * s); g.lineTo(gx0, y + 5 * s); g.closePath(); g.fill(); tx('Falta ' + (tot - n) + (d.falta ? ' · ' + d.falta : ''), gx0 + 18 * s, y + .5 * s, 12.5 * s, {w: 600, color: AMB, max: gw - 18 * s}); } } } } });



 const PERFIL = []; for (let i = 0; i <= 28; i++) PERFIL.push(.15 + .8 * TR.smooth(i / 28) * (.75 + .25 * Math.sin(i * .9)) + (hsh(i, 2) - .5) * .08);
 def('kpis', {w: 640, h: 160, title: 'Explotación · Villafufre', right: 'CATASTRO · IGN',
  data: {items: [{l: 'Fincas', v: 5, d: 0, viz: 'cuadros'}, {l: 'Hectáreas', v: 14.6, d: 1, u: 'ha', viz: 'barra', max: 20}, {l: 'Desnivel', v: 388, d: 0, u: 'm', viz: 'perfil'}, {l: 'Animales', v: 24, d: 0, viz: 'puntos'}]},
  draw(c, d) { const {s, cx, cy, cw, ch, t} = c, items = d.items || [], n = Math.max(1, items.length), tw = cw / n;
   items.forEach((it, i) => { const x0 = cx + i * tw + (i ? 14 * s : 0), w0 = tw - (i ? 14 * s : 0) - 10 * s, e = E.out(c.st(.38 + i * .06, .58 + i * .06)); if (e <= 0) return;
    if (i) { const sh = ch * E.inOut(e); al(c, .22); g.strokeStyle = C1; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(cx + i * tw) + .5, cy + ch / 2 - sh / 2); g.lineTo(Math.round(cx + i * tw) + .5, cy + ch / 2 + sh / 2); g.stroke(); }
    al(c, e); lab(it.l, x0, cy + 6 * s, s, {max: w0});
    const ce = E.outExpo(c.st(.44 + i * .06, .92 + i * .02)), v = it.v * ce, nw = tx(nf(v, it.d || 0), x0 - (1 - e) * 10 * s, cy + 38 * s, 38 * s, {w: 300, color: INK, measure: 1, max: w0});
    if (it.u) tx(it.u, x0 + nw + 5 * s, cy + 45 * s, 13 * s, {color: DIM, max: Math.max(0, w0 - nw - 5 * s)});

    const vy = cy + ch - 6 * s, ve = c.st(.55 + i * .06, .9 + i * .02);
    if (ve <= 0) return; al(c, 1);
    if (it.viz === 'cuadros') { const nq = Math.round(it.v), q = Math.min(9 * s, (w0 - (nq - 1) * 4 * s) / Math.max(1, nq)); for (let j = 0; j < nq; j++) { const on = j < ve * nq; g.fillStyle = on ? (j === Math.floor(ve * nq - .001) && ve < 1 ? '#fff' : C1) : 'rgba(255,255,255,.1)'; g.fillRect(x0 + j * (q + 4 * s), vy - q, q, q); } }
    else if (it.viz === 'barra') { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x0, vy - 4 * s, w0, 4 * s); g.fillStyle = C1; g.fillRect(x0, vy - 4 * s, w0 * it.v / (it.max || it.v) * E.inOut(ve), 4 * s); g.fillStyle = AMB; g.fillRect(x0 + w0 * it.v / (it.max || it.v) - 1, vy - 7 * s, 2, 10 * s * E.inOut(ve)); }
    else if (it.viz === 'perfil') { const ph = 18 * s, pts = []; PERFIL.forEach((p, j) => pts.push(x0 + j / (PERFIL.length - 1) * w0, vy - p * ph));
     g.strokeStyle = C1; g.lineWidth = Math.max(1, 1.3 * s); poly(pts, E.inOut(ve)); g.fillStyle = rgba(C1, .08); g.beginPath(); g.moveTo(x0, vy); for (let j = 0; j < pts.length; j += 2) { if (pts[j] > x0 + w0 * E.inOut(ve)) break; g.lineTo(pts[j], pts[j + 1]); } g.lineTo(Math.min(x0 + w0, x0 + w0 * E.inOut(ve)), vy); g.closePath(); g.fill();
     const pe = fract(t * .25), pj = Math.floor(pe * (PERFIL.length - 1)); if (ve >= 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = AMB; g.beginPath(); g.arc(pts[pj * 2], pts[pj * 2 + 1], 2.2 * s, 0, TAU); g.fill(); g.restore(); } }
    else if (it.viz === 'puntos') { const nd = Math.round(it.v), perRow = Math.ceil(nd / 2), dx = Math.min(8 * s, w0 / Math.max(1, perRow)), r = Math.min(2.4 * s, dx * .32);
     for (let j = 0; j < nd; j++) { const on = j < ve * nd; g.fillStyle = on ? C1 : 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x0 + (j % perRow) * dx + r, vy - 3 * s - Math.floor(j / perRow) * 7 * s, r, 0, TAU); g.fill(); } } }); } });



 const PAL = Cards.PAL = {paper: '#f5efe3', ink: '#272a22', ink2: 'rgba(39,42,34,.68)', ink3: 'rgba(39,42,34,.40)', line: 'rgba(39,42,34,.16)',
  prado: '#4d8a3a', prado2: '#8fbf5c', cielo: '#3a88c2', cielo2: '#8ec3e8', teja: '#c4553a', teja2: '#e89b7c', sol: '#c9952c'};
 const SANS = '"Segoe UI", system-ui, sans-serif', SERIF = 'Constantia, Georgia, "Times New Roman", serif';
 const pf = (size, w, fam) => { g.font = `${w || 500} ${size}px ${fam === 'serif' ? SERIF : fam === 'cond' ? F : SANS}`; };
 const ptx = (str, x, y, size, o = {}) => { str = String(str); pf(size, o.w, o.fam); if (LS) g.letterSpacing = o.track ? (o.track * size).toFixed(2) + 'px' : '0px';
  g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'middle'; if (o.max != null) str = ell(str, o.max); g.fillStyle = o.color || PAL.ink; if (str) g.fillText(str, x, y);
  const w = o.measure ? g.measureText(str).width : 0; if (LS) g.letterSpacing = '0px'; return w; };
 const pmw = (str, size, w, fam) => { pf(size, w, fam); if (LS) g.letterSpacing = '0px'; return g.measureText(String(str)).width; };
 const pill = (xr, y, txt, s, col, t) => { pf(13 * s, 700); if (LS) g.letterSpacing = (.12 * 13 * s).toFixed(2) + 'px'; const tw = g.measureText(txt).width; if (LS) g.letterSpacing = '0px';
  const pw = tw + 42 * s, ph = 30 * s, X = xr - pw; rrect(X, y - ph / 2, pw, ph, ph / 2); g.fillStyle = rgba(col, .12); g.fill(); g.strokeStyle = rgba(col, .5); g.lineWidth = Math.max(1, 1.2 * s); g.stroke();
  const pa = g.globalAlpha; g.globalAlpha = pa * (.45 + .55 * (.5 + .5 * Math.sin(t * 4))); g.fillStyle = col; g.beginPath(); g.arc(X + 16 * s, y, 4.5 * s, 0, TAU); g.fill(); g.globalAlpha = pa;
  ptx(txt, X + 28 * s, y + .5 * s, 13 * s, {w: 700, track: .12, color: col}); };
 const paper = (x, y, w, h, k, t, o) => { g = H.ctx(); if (!g || !(k > 0) || w < 20) return null;
  const s = w / (o.dw || 600), A = sat(k * 1.8), e = E.out(sat(k * 1.25)), dy = (1 - e) * 28 * s, col = o.color || PAL.prado;
  const p = o.t0 != null ? sat((t - o.t0) / (o.dur || 3)) : 1;
  g.save(); g.translate(0, dy); g.globalAlpha = A; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]);
  g.shadowColor = 'rgba(14,18,8,.45)'; g.shadowBlur = 46 * s; g.shadowOffsetY = 16 * s; rrect(x, y, w, h, 16 * s); g.fillStyle = PAL.paper; g.fill();
  g.shadowColor = 'rgba(0,0,0,0)'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.4)'); gr.addColorStop(.22, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(150,120,70,.11)'); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(120,98,58,.28)'; g.lineWidth = Math.max(1, s); g.stroke();
  g.save(); rrect(x, y, w, h, 16 * s); g.clip(); g.fillStyle = col; g.fillRect(x, y, w * E.inOut(sat(p * 3.5)), 7 * s); g.restore();
  if (o.frame2) { g.strokeStyle = rgba(col, .32); g.lineWidth = Math.max(1, 1.2 * s); rrect(x + 12 * s, y + 18 * s, w - 24 * s, h - 30 * s, 10 * s); g.stroke(); rrect(x + 17 * s, y + 23 * s, w - 34 * s, h - 40 * s, 7 * s); g.stroke(); }
  const px = x + 32 * s, eh = E.out(sat(p * 4 - .15)), top = o.frame2 ? 10 * s : 0;
  g.globalAlpha = A * eh; ptx(String(o.kicker).toUpperCase(), px, y + top + 40 * s, 15 * s, {w: 700, track: .16, color: col, max: w - 64 * s - (o.right ? 170 * s : 0)});
  ptx(o.title, px - (1 - eh) * 16 * s, y + top + 76 * s, 33 * s, {w: 600, fam: 'serif', color: PAL.ink, max: w - 64 * s - (o.right ? 170 * s : 0)});
  if (o.right) pill(x + w - 30 * s, y + top + 42 * s, o.right, s, col, t);
  g.globalAlpha = A; g.fillStyle = PAL.line; g.fillRect(px, y + top + 102 * s, (w - 64 * s) * E.inOut(sat(p * 3 - .3)), Math.max(1, 1.2 * s));
  const c = {x: px, y: y + top + 122 * s, w: w - 64 * s, h: h - top * 2 - 122 * s - 26 * s, s, k, t, p, A, col, e: (a, b) => E.out(sat((p - a) / (b - a))), al: v => { g.globalAlpha = A * clamp(v, 0, 1); }};
  o.draw(c); g.restore(); return c; };
 const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
 const hline = (x, y, w, s) => { g.fillStyle = PAL.line; g.fillRect(x, y, w, Math.max(1, s)); };
 Cards.paperMeta = {clip: 640 / 450, orbita: 640 / 450, fuera: 640 / 470, bebedero: 600 / 440, portera: 600 / 330, actividad: 760 / 500, aviso: 600 / 440, bajas: 600 / 420, estancias: 640 / 440, certificado: 600 / 600, app: .5};
 const arcs = (x, y, r0, n, t, col, s, dir = 1, spread = .7) => { for (let i = 0; i < n; i++) { const ph = fract(t * .9 - i / n), r = r0 + ph * 34 * s, pa = g.globalAlpha; g.globalAlpha = pa * (1 - ph);
   g.strokeStyle = col; g.lineWidth = 2.4 * s; g.beginPath(); g.arc(x, y, r, dir > 0 ? -spread : Math.PI - spread, dir > 0 ? spread : Math.PI + spread); g.stroke(); g.globalAlpha = pa; } };
 const icon = (kind, x, y, r, col, s) => { g.fillStyle = rgba(col, .14); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2.2 * s; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'bat') { rrect(x - r * .5, y - r * .28, r * .9, r * .56, 3 * s); g.stroke(); g.fillRect(x + r * .42, y - r * .12, r * .12, r * .24); g.fillRect(x - r * .38, y - r * .16, r * .62, r * .32); }
  else if (kind === 'wave') { g.beginPath(); g.moveTo(x - r * .6, y); [[-.4, -.05], [-.25, -.45], [-.08, .4], [.1, -.25], [.25, .1], [.6, 0]].forEach(([a, b]) => g.lineTo(x + a * r, y + b * r)); g.stroke(); }
  else if (kind === 'cycle') { g.beginPath(); g.arc(x, y, r * .48, -2.6, .9); g.stroke(); g.beginPath(); g.arc(x, y, r * .48, .55, 2.95); g.stroke();
   const tip = (a, sg) => { const px = x + Math.cos(a) * r * .48, py = y + Math.sin(a) * r * .48; g.beginPath(); g.moveTo(px + sg * r * .22, py - r * .05); g.lineTo(px, py); g.lineTo(px + r * .05, py + sg * r * .22); g.stroke(); }; tip(.9, -1); tip(2.95, 1); }
  else if (kind === 'drop') { g.beginPath(); g.moveTo(x, y - r * .55); g.quadraticCurveTo(x + r * .5, y + r * .05, x, y + r * .5); g.quadraticCurveTo(x - r * .5, y + r * .05, x, y - r * .55); g.fill(); }
  else if (kind === 'paso') { g.fillRect(x - r * .5, y + r * .2, r, r * .14); g.beginPath(); g.moveTo(x - r * .3, y + r * .1); g.lineTo(x - r * .3, y - r * .45); g.moveTo(x + r * .3, y + r * .1); g.lineTo(x + r * .3, y - r * .45); g.stroke(); }
  else if (kind === 'gate') { g.beginPath(); g.moveTo(x - r * .55, y + r * .45); g.lineTo(x - r * .55, y - r * .45); [-.3, 0, .3].forEach(v => { g.moveTo(x - r * .55, y + v * r); g.lineTo(x + r * .5, y + v * r * .6 - r * .15); }); g.stroke(); }
  else if (kind === 'sun') { g.beginPath(); g.arc(x, y, r * .26, 0, TAU); g.fill(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .4, y + Math.sin(a) * r * .4); g.lineTo(x + Math.cos(a) * r * .58, y + Math.sin(a) * r * .58); g.stroke(); } }
  g.lineCap = 'butt'; g.lineJoin = 'miter'; };

 const tagArt = (cx, cy, sc, t, s, e) => { const u = sc * s; g.save(); g.translate(cx, cy);
  g.fillStyle = '#e9b824'; g.strokeStyle = 'rgba(120,90,10,.55)'; g.lineWidth = 1.4 * s; g.beginPath(); g.moveTo(-8 * u, 0); g.lineTo(8 * u, 0); g.quadraticCurveTo(12 * u, 8 * u, 24 * u, 14 * u); g.lineTo(26 * u, 52 * u); g.quadraticCurveTo(26 * u, 62 * u, 16 * u, 62 * u); g.lineTo(-16 * u, 62 * u); g.quadraticCurveTo(-26 * u, 62 * u, -26 * u, 52 * u); g.lineTo(-24 * u, 14 * u); g.quadraticCurveTo(-12 * u, 8 * u, -8 * u, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#c99a14'; g.beginPath(); g.arc(0, 5 * u, 5.5 * u, 0, TAU); g.fill();
  g.fillStyle = 'rgba(39,42,34,.55)'; ['ES 0 39 1', '0472 8812'].forEach((l, i) => { pf(5.2 * u, 700); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, 0, (42 + i * 9) * u); });
  const k = E.outBack(sat(e)); g.translate(0, 20 * u); g.scale(k, k); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 6 * s; g.shadowOffsetY = 2 * s; rrect(-17.5 * u, -10 * u, 35 * u, 20 * u, 6 * u); g.fillStyle = '#2c3236'; g.fill(); g.shadowColor = 'rgba(0,0,0,0)';
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1 * s; rrect(-15.5 * u, -8 * u, 31 * u, 16 * u, 5 * u); g.stroke(); g.fillStyle = 'rgba(255,255,255,.75)'; pf(4.2 * u, 700); g.textAlign = 'center'; g.fillText('CUEVA', -1 * u, 1 * u);
  const blink = (t * 1.1 % 1) < .14; g.fillStyle = blink ? '#7dff9a' : '#2f6a3c'; g.beginPath(); g.arc(11 * u, -4.5 * u, 1.8 * u, 0, TAU); g.fill(); g.restore(); };


 Cards.clip = (x, y, w, h, k, t, d = {}) => paper(x, y, w, h, k, t, {dw: 640, t0: d.t0, dur: 3.4, color: PAL.prado, kicker: 'Uno por animal', title: 'Un clip en el crotal', draw: c => {
  const {s} = c, aw = 200 * s; let e = c.e(.04, .3); if (e > 0) { c.al(e); rrect(c.x, c.y, aw, c.h, 12 * s); g.fillStyle = 'rgba(201,149,44,.08)'; g.fill();
   tagArt(c.x + aw / 2, c.y + 26 * s, 2.55, t, s, c.e(.16, .36)); const ea = c.e(.3, .45); if (ea > 0) { c.al(ea); arcs(c.x + aw / 2 + 50 * s, c.y + 85 * s, 10 * s, 3, t, PAL.prado, s); }
   const ed = c.e(.4, .55); if (ed > 0) { c.al(ed); ptx(d.size || '≈ 3,5 × 2 × 1 cm', c.x + aw / 2, c.y + c.h - 16 * s, 13 * s, {align: 'center', color: PAL.ink2, max: aw - 12 * s}); } }
  const rows = d.rows || [['bat', '6 años de batería', 'Sin tocarlo en años'], ['wave', 'Movimiento y temperatura', 'Y su postura, día y noche'], ['cycle', 'Se quita antes del matadero', 'y se reacondiciona para otro animal']];
  const rx = c.x + aw + 26 * s, rw = c.x + c.w - rx, rh = c.h / rows.length;
  rows.forEach(([ic, a, b], i) => { const e = c.e(.22 + i * .13, .44 + i * .13); if (e <= 0) return; const yy = c.y + rh * (i + .5), xo = (1 - e) * 18 * s; c.al(e);
   icon(ic, rx + 22 * s, yy, 22 * s, i === 2 ? PAL.cielo : PAL.prado, s); ptx(a, rx + 56 * s + xo, yy - 13 * s, 22 * s, {w: 700, max: rw - 58 * s}); ptx(b, rx + 56 * s + xo, yy + 15 * s, 17 * s, {color: PAL.ink2, max: rw - 58 * s});
   if (i < rows.length - 1) { c.al(e * .8); hline(rx + 56 * s, c.y + rh * (i + 1), rw - 56 * s, 1.1 * s); } }); }});


 const mastArt = (x, y, hh, s, t, solar) => { g.strokeStyle = '#8f979b'; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(x, y + hh); g.lineTo(x, y + 18 * s); g.stroke();
  g.strokeStyle = '#e8e6df'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x, y + 18 * s); g.lineTo(x, y - 26 * s); g.stroke();
  rrect(x - 14 * s, y + hh * .62, 28 * s, 34 * s, 4 * s); g.fillStyle = '#fbfaf6'; g.fill(); g.strokeStyle = 'rgba(39,42,34,.45)'; g.lineWidth = 1.4 * s; g.stroke();
  g.fillStyle = (t * 1.2 % 1) < .2 ? '#4ec46a' : '#2f6a3c'; g.beginPath(); g.arc(x + 8 * s, y + hh * .62 + 7 * s, 2.6 * s, 0, TAU); g.fill();
  if (solar) { g.save(); g.translate(x - 4 * s, y + hh * .36); g.rotate(-.5); g.fillStyle = '#23324d'; g.fillRect(-34 * s, -3 * s, 34 * s, 7 * s); g.restore(); }
  g.fillStyle = '#8a8378'; g.fillRect(x - 16 * s, y + hh, 32 * s, 6 * s); };
 Cards.orbita = (x, y, w, h, k, t, d = {}) => paper(x, y, w, h, k, t, {dw: 640, t0: d.t0, dur: 3.6, color: PAL.prado, kicker: 'Kit de arranque', title: 'Una neurona Órbita', draw: c => {
  const {s} = c, aw = 168 * s; let e = c.e(.04, .28); if (e > 0) { c.al(e); rrect(c.x, c.y, aw, c.h, 12 * s); g.fillStyle = 'rgba(77,138,58,.07)'; g.fill(); const mx = c.x + aw * .42, my = c.y + 46 * s;
   mastArt(mx, my, c.h - 66 * s, s, t, d.solar !== false); arcs(mx, my - 20 * s, 12 * s, 3, t, PAL.prado, s, 1); arcs(mx, my - 20 * s, 12 * s, 3, t + .3, PAL.prado, s, -1);
   for (let i = 0; i < 5; i++) { const ph = fract(t * .55 + i * .2), dx = (i % 2 ? 1 : -1) * (30 + i * 9) * s, px = mx + dx * (1 - ph), py = c.y + c.h - 26 * s - (c.h - 90 * s) * ph * .9; c.al(e * Math.sin(Math.PI * ph)); dot(px, py, 3.4 * s, PAL.sol); } }
  const rx = c.x + aw + 26 * s, rw = c.x + c.w - rx; e = c.e(.18, .38); if (e > 0) { c.al(e); ptx(d.a || 'Escucha el clip de cada animal', rx - (1 - e) * 14 * s, c.y + 14 * s, 22 * s, {w: 700, max: rw}); ptx(d.b || 'En la nave, o con placa solar en el monte', rx, c.y + 44 * s, 16.5 * s, {color: PAL.ink2, max: rw}); ptx(d.c || 'Y te lo manda al móvil y a la plataforma', rx, c.y + 68 * s, 16.5 * s, {color: PAL.ink2, max: rw}); }
  e = c.e(.4, .52); if (e > 0) { c.al(e); hline(rx, c.y + 96 * s, rw * E.inOut(e), 1.1 * s); ptx('Y CRECE POR MÓDULOS', rx, c.y + 122 * s, 13 * s, {w: 700, track: .14, color: PAL.prado}); }
  const mods = d.mods || [['drop', 'Bebederos', PAL.cielo], ['paso', 'Pasos', PAL.prado], ['gate', 'Porteras', PAL.sol], ['sun', 'Meteo', PAL.teja]], cw = (rw - 12 * s) / 2, ch = 52 * s;
  mods.forEach(([ic, n, col], i) => { const e = c.e(.5 + i * .08, .66 + i * .08); if (e <= 0) return; const cx = rx + (i % 2) * (cw + 12 * s), cy = c.y + 142 * s + Math.floor(i / 2) * (ch + 10 * s), sc = .9 + .1 * E.outBack(e); c.al(e);
   g.save(); g.translate(cx + cw / 2, cy + ch / 2); g.scale(sc, sc); g.translate(-cx - cw / 2, -cy - ch / 2); rrect(cx, cy, cw, ch, 12 * s); g.fillStyle = rgba(col, .1); g.fill(); g.strokeStyle = rgba(col, .4); g.lineWidth = 1.2 * s; g.stroke();
   icon(ic, cx + 26 * s, cy + ch / 2, 16 * s, col, s); ptx(n, cx + 50 * s, cy + ch / 2 + 1 * s, 19 * s, {w: 600, max: cw - 56 * s}); g.restore(); }); }});


 Cards.fuera = (x, y, w, h, k, t, d = {}) => paper(x, y, w, h, k, t, {dw: 640, t0: d.t0, dur: 3.2, color: PAL.teja, kicker: 'Aviso · geocerca', title: 'Fuera de su prado', right: d.hace || 'HACE 6 MIN', draw: c => {
  const {s} = c, cw = c.w * .5; let e = c.e(.08, .3); if (e > 0) { c.al(e); ptx(d.nombre || 'Tostada', c.x - (1 - e) * 14 * s, c.y + 26 * s, 44 * s, {w: 600, fam: 'serif', color: PAL.teja, max: cw}); ptx(d.lote || 'Lote de El Cierro', c.x, c.y + 62 * s, 16 * s, {color: PAL.ink2, max: cw}); }
  [['Dónde está', d.donde || 'A unos 90 m del linde, junto al camino'], ['Su prado', d.prado || 'El Cierro · el resto, dentro']].forEach(([a, b], i) => { const e = c.e(.42 + i * .12, .62 + i * .12); if (e <= 0) return; const yy = c.y + 112 * s + i * 66 * s; c.al(e);
   dot(c.x + 6 * s, yy, 5 * s, i ? PAL.prado : PAL.teja); ptx(a.toUpperCase(), c.x + 20 * s, yy, 13 * s, {w: 700, track: .12, color: PAL.ink2}); ptx(b, c.x + 20 * s - (1 - e) * 14 * s, yy + 26 * s, 19 * s, {w: 600, max: cw - 24 * s}); });
  const ring = d.ring || [], out = d.out, ins = d.inside || []; e = c.e(.14, .46); if (ring.length > 2 && e > 0) { const mx = c.x + cw + 14 * s, mw0 = c.x + c.w - mx, mh0 = c.h - 8 * s; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
   [...ring, ...(out ? [out] : [])].forEach(([xx, zz]) => { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); z0 = Math.min(z0, zz); z1 = Math.max(z1, zz); }); const sc = Math.min(mw0 / (x1 - x0), mh0 / (z1 - z0)) * .82, ox = mx + (mw0 - (x1 - x0) * sc) / 2, oy = c.y + (mh0 - (z1 - z0) * sc) / 2;
   const P = ([xx, zz]) => [ox + (xx - x0) * sc, oy + (zz - z0) * sc]; c.al(e); rrect(mx, c.y, mw0, mh0, 10 * s); g.fillStyle = 'rgba(77,138,58,.06)'; g.fill();
   g.fillStyle = 'rgba(143,191,92,.2)'; g.beginPath(); ring.forEach((q, i) => { const [a, b] = P(q); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fill();
   const pts = []; ring.forEach(q => pts.push(...P(q))); g.setLineDash([7 * s, 5 * s]); g.strokeStyle = PAL.prado; g.lineWidth = 2.4 * s; poly(pts, E.inOut(e)); g.setLineDash([]);
   ins.forEach((q, i) => { const ei = c.e(.3 + i * .02, .4 + i * .02); if (ei <= 0) return; c.al(ei); const [a, b] = P(q); dot(a, b, 4.5 * s, PAL.prado); });
   const eo = c.e(.4, .55); if (eo > 0 && out) { const [a, b] = P(out), ph = fract(t * .8), hr = (d.halo || 35) * sc; c.al(eo * .9); g.fillStyle = 'rgba(196,85,58,.16)'; g.beginPath(); g.arc(a, b, Math.max(hr, 12 * s), 0, TAU); g.fill();
    c.al(eo * (1 - ph)); g.strokeStyle = PAL.teja; g.lineWidth = 2.2 * s; g.beginPath(); g.arc(a, b, 7 * s + ph * 24 * s, 0, TAU); g.stroke(); c.al(eo); dot(a, b, 6.5 * s, PAL.teja); ptx(d.nombre || 'Tostada', a + 12 * s, b - 14 * s, 15 * s, {w: 700, color: PAL.teja}); }
   c.al(e); ptx('Geocerca · ' + (d.pradoN || 'El Cierro'), mx + 12 * s, c.y + mh0 - 14 * s, 13.5 * s, {w: 600, color: PAL.ink2, max: mw0 - 20 * s});
   ptx('N', mx + mw0 - 14 * s, c.y + 18 * s, 14 * s, {w: 700, color: PAL.ink2, align: 'center'}); g.strokeStyle = PAL.ink2; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(mx + mw0 - 14 * s, c.y + 44 * s); g.lineTo(mx + mw0 - 14 * s, c.y + 28 * s); g.stroke(); } }});


 Cards.portera = (x, y, w, h, k, t, d = {}) => paper(x, y, w, h, k, t, {dw: 600, t0: d.t0, dur: 2.6, color: PAL.sol, kicker: 'Porteras', title: 'Portera abierta', right: d.desde || 'DESDE 7:40', draw: c => {
  const {s} = c; let e = c.e(.1, .35); if (e > 0) { c.al(e); icon('gate', c.x + 34 * s, c.y + 40 * s, 32 * s, PAL.sol, s);
   ptx(d.n || 'Portera del camino', c.x + 84 * s - (1 - e) * 14 * s, c.y + 24 * s, 23 * s, {w: 700, max: c.w - 90 * s}); ptx(d.sub || 'Cavillas · abierta desde las 7:40', c.x + 84 * s, c.y + 54 * s, 17 * s, {color: PAL.ink2, max: c.w - 90 * s}); }
  e = c.e(.4, .6); if (e > 0) { c.al(e); hline(c.x, c.y + 92 * s, c.w * E.inOut(e), 1.1 * s); ptx(d.foot || 'Lo sabes antes de que se salga nadie.', c.x, c.y + 124 * s, 18 * s, {w: 600, color: PAL.ink, max: c.w}); } }});


 const ACT = (() => { const H = 72, r = TR.rng(131), base = h => { const hod = h % 24; const day = TR.smooth((hod - 6) / 1.5) * (1 - TR.smooth((hod - 21) / 1.5)); return 22 + 46 * day + 8 * Math.sin(hod / 24 * TAU * 3); };
  const sick = h => h > 47 ? .55 * TR.smooth((h - 47) / 9) : 0, act = [], tmp = []; for (let i = 0; i <= H * 2; i++) { const h = i / 2; act.push([h, Math.max(4, base(h) * (1 - sick(h)) + (r() - .5) * 9)]); tmp.push([h, 38.6 + .15 * Math.sin(((h % 24) - 10) / 24 * TAU) + (h > 50 ? .8 * TR.smooth((h - 50) / 14) : 0) + (r() - .5) * .12]); }
  return {H, base, act, tmp, alert: 55, seen: 67}; })();
 Cards.actividad = (x, y, w, h, k, t, d = {}) => paper(x, y, w, h, k, t, {dw: 760, t0: d.t0, dur: d.dur || 5.5, color: PAL.prado, kicker: 'Salud · ' + (d.nombre || 'Golondrina'), title: 'Su actividad, día y noche', right: '3 DÍAS', draw: c => {
  const {s} = c, T = ACT, X0 = c.x + 52 * s, X1 = c.x + c.w, Y0 = c.y + 44 * s, Y1 = c.y + c.h - 96 * s, L0 = c.y + c.h - 78 * s, L1 = c.y + c.h - 36 * s;
  const X = hh => X0 + hh / T.H * (X1 - X0), Y = v => Y1 - Math.max(0, Math.min(100, v)) / 100 * (Y1 - Y0), YT = v => L1 - (v - 38) / 2 * (L1 - L0);
  let e = c.e(.02, .14); if (e <= 0) return; c.al(e);
  g.fillStyle = 'rgba(39,42,34,.045)'; [[0, 6.5], [21.5, 30.5], [45.5, 54.5], [69.5, 72]].forEach(([a, b]) => g.fillRect(X(a), Y0, X(b) - X(a), L1 - Y0));
  [0, 50, 100].forEach(v => { hline(X0, Y(v), X1 - X0, 1); }); ptx('Alta', X0 - 10 * s, Y(90), 13 * s, {align: 'right', color: PAL.ink3}); ptx('Baja', X0 - 10 * s, Y(10), 13 * s, {align: 'right', color: PAL.ink3});
  hline(X0, L1, X1 - X0, 1); ptx('Temp.', X0 - 10 * s, (L0 + L1) / 2, 13 * s, {align: 'right', color: PAL.ink3});
  ['Lunes', 'Martes', 'Miércoles'].forEach((dn, i) => ptx(dn, X(i * 24 + 12), L1 + 18 * s, 14 * s, {align: 'center', color: PAL.ink2}));
  const ly = c.y + 10 * s; let lx = c.x; const leg = (txt, kind, col, ee) => { if (ee <= 0) return; c.al(ee); if (kind === 'line') { g.strokeStyle = col; g.lineWidth = 3.4 * s; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 18 * s, ly); g.stroke(); }
   else if (kind === 'dash') { g.strokeStyle = col; g.lineWidth = 2.4 * s; g.setLineDash([4 * s, 3 * s]); g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 18 * s, ly); g.stroke(); g.setLineDash([]); } else { g.fillStyle = rgba(col, .22); g.fillRect(lx, ly - 6 * s, 18 * s, 12 * s); }
   lx += 28 * s; lx += ptx(txt, lx, ly, 15 * s, {color: PAL.ink, w: 600, measure: 1}) + 24 * s; };
  leg('Actividad (el clip)', 'line', PAL.prado, c.e(.06, .18)); leg('Lo normal en ella', 'band', PAL.prado, c.e(.3, .42)); leg('Temperatura orientativa', 'dash', PAL.sol, c.e(.48, .6));
  const eb = c.e(.3, .45); if (eb > 0) { c.al(eb); g.fillStyle = 'rgba(77,138,58,.16)'; g.beginPath(); for (let hh = 0; hh <= T.H; hh += .5) g.lineTo(X(hh), Y(T.base(hh) + 13)); for (let hh = T.H; hh >= 0; hh -= .5) g.lineTo(X(hh), Y(T.base(hh) - 13)); g.closePath(); g.fill(); }
  const ea0 = sat((c.p - .06) / .4); if (ea0 > 0) { c.al(1); const lim = T.H * ea0; g.lineWidth = 3.2 * s; g.strokeStyle = PAL.prado; g.beginPath(); let hot = false;
   T.act.forEach(([hh, v], i) => { if (hh > lim) return; if (hh >= T.alert && !hot) { g.lineTo(X(hh), Y(v)); g.stroke(); g.strokeStyle = PAL.teja; g.beginPath(); g.moveTo(X(hh), Y(v)); hot = true; } else i ? g.lineTo(X(hh), Y(v)) : g.moveTo(X(hh), Y(v)); }); g.stroke(); }
  const et = sat((c.p - .48) / .3); if (et > 0) { c.al(.9); const lim = T.H * et; g.strokeStyle = PAL.sol; g.lineWidth = 2.2 * s; g.setLineDash([5 * s, 4 * s]); g.beginPath(); T.tmp.forEach(([hh, v], i) => { if (hh > lim) return; i ? g.lineTo(X(hh), YT(v)) : g.moveTo(X(hh), YT(v)); }); g.stroke(); g.setLineDash([]); }
  const ea = c.e(.72, .82); if (ea > 0) { const ax = X(T.alert); c.al(ea); g.strokeStyle = PAL.teja; g.lineWidth = 2.2 * s; g.beginPath(); g.moveTo(ax, Y0 + 30 * s); g.lineTo(ax, L1); g.stroke();
   pf(14 * s, 700); const tw = g.measureText('AVISO').width + 22 * s; rrect(ax - tw / 2, Y0 + 2 * s, tw, 26 * s, 13 * s); g.fillStyle = PAL.teja; g.fill(); ptx('AVISO', ax, Y0 + 15.5 * s, 14 * s, {w: 700, align: 'center', color: '#fff'}); }
  const es = c.e(.8, .9); if (es > 0) { const sx = X(T.seen); c.al(es); g.setLineDash([5 * s, 5 * s]); g.strokeStyle = PAL.ink2; g.lineWidth = 1.8 * s; g.beginPath(); g.moveTo(sx, Y0 + 30 * s); g.lineTo(sx, L1); g.stroke(); g.setLineDash([]);
   ptx('Se le nota', sx, Y0 + 15.5 * s, 14 * s, {w: 600, align: 'center', color: PAL.ink2}); }
  const eh = c.e(.86, .98); if (eh > 0) { const ax = X(T.alert), sx = X(T.seen), by = Y(88); c.al(eh); g.strokeStyle = PAL.teja; g.lineWidth = 2.4 * s; g.beginPath(); g.moveTo(ax, by - 8 * s); g.lineTo(ax, by); g.lineTo(ax + (sx - ax) * E.inOut(eh), by); if (eh > .95) g.lineTo(sx, by - 8 * s); g.stroke();
   g.fillStyle = 'rgba(245,239,227,.92)'; const lab0 = 'horas antes'; const lw0 = pmw(lab0, 19 * s, 700) + 16 * s; g.fillRect((ax + sx) / 2 - lw0 / 2, by + 6 * s, lw0, 26 * s); ptx(lab0, (ax + sx) / 2, by + 19 * s, 19 * s, {w: 700, align: 'center', color: PAL.teja}); } }});


 Cards.aviso = (x, y, w, h, k, t, d = {}) => paper(x, y, w, h, k, t, {dw: 600, t0: d.t0, dur: 3, color: PAL.teja, kicker: 'Avisos de salud · hoy', title: d.title || 'Tres animales que mirar', right: d.hora || '06:40', draw: c => {
  const {s} = c, rows = d.rows || [], rh = 78 * s;
  rows.forEach(([n, a, b, col, urg], i) => { const e = c.e(.12 + i * .16, .36 + i * .16); if (e <= 0) return; const yy = c.y + i * rh + 22 * s, xo = (1 - e) * 16 * s; c.al(e);
   dot(c.x + 8 * s, yy, 8 * s, col); if (urg) { const ph = fract(t * 1.2); c.al(e * (1 - ph)); g.strokeStyle = col; g.lineWidth = 2 * s; g.beginPath(); g.arc(c.x + 8 * s, yy, 8 * s + ph * 12 * s, 0, TAU); g.stroke(); c.al(e); }
   const nw = ptx(n, c.x + 28 * s + xo, yy, 24 * s, {w: 700, measure: 1}); if (urg) { pf(12 * s, 800); const tw = g.measureText('URGENTE').width + 18 * s; rrect(c.x + 40 * s + nw + xo, yy - 12 * s, tw, 24 * s, 12 * s); g.fillStyle = col; g.fill(); ptx('URGENTE', c.x + 40 * s + nw + xo + tw / 2, yy + .5 * s, 12 * s, {w: 800, align: 'center', color: '#fff'}); }
   ptx(a, c.x + 28 * s + xo, yy + 30 * s, 17.5 * s, {w: 600, color: col, max: c.w * .5}); ptx(b, c.x + c.w, yy + 30 * s, 15.5 * s, {color: PAL.ink2, align: 'right', max: c.w * .48});
   if (i < rows.length - 1) { c.al(e * .8); hline(c.x, yy + 52 * s, c.w, 1.1 * s); } });
  const ef = c.e(.7, .88); if (ef > 0) { c.al(ef); ptx(d.foot || 'Qué le pasa, a quién y en qué prado.', c.x, c.y + c.h - 4 * s, 17 * s, {w: 600, color: PAL.ink, max: c.w}); } }});


 Cards.bebedero = (x, y, w, h, k, t, d = {}) => paper(x, y, w, h, k, t, {dw: 600, t0: d.t0, dur: 3, color: PAL.cielo, kicker: 'Agua', title: 'Bebederos', right: 'HOY', draw: c => {
  const {s} = c, rows = d.rows || [], rh = 80 * s;
  rows.forEach((r, i) => { const e = c.e(.16 + i * .12, .44 + i * .12); if (e <= 0) return; const y0 = c.y + i * rh, col = r.low ? PAL.teja : PAL.cielo, lv = r.v * E.inOut(e); c.al(e);
   const ix = c.x, iy = y0 + 8 * s, iw = 66 * s, ih = 44 * s; g.save(); rrect(ix, iy, iw, ih, 8 * s); g.clip(); g.fillStyle = 'rgba(58,136,194,.08)'; g.fillRect(ix, iy, iw, ih);
   const wy = iy + ih * (1 - lv); g.fillStyle = rgba(col, .55); g.beginPath(); g.moveTo(ix, iy + ih); for (let j = 0; j <= 12; j++) g.lineTo(ix + iw * j / 12, wy + Math.sin(t * 2.4 + j * .9 + i) * 1.6 * s); g.lineTo(ix + iw, iy + ih); g.closePath(); g.fill(); g.restore();
   rrect(ix, iy, iw, ih, 8 * s); g.strokeStyle = rgba(PAL.ink, .45); g.lineWidth = 1.6 * s; g.stroke();
   const tx0 = ix + iw + 20 * s - (1 - e) * 18 * s; ptx(r.n, tx0, y0 + 18 * s, 23 * s, {w: 600, max: c.w * .55}); ptx(r.sub, tx0, y0 + 44 * s, 16 * s, {color: r.low ? PAL.teja : PAL.ink2, w: r.low ? 600 : 400, max: c.w * .58});
   ptx(Math.round(lv * 100) + ' %', c.x + c.w, y0 + 28 * s, 32 * s, {w: 600, fam: 'serif', align: 'right', color: r.low ? PAL.teja : PAL.ink});
   if (r.low && e >= 1) { c.al(.4 + .6 * (Math.sin(t * 5) > 0)); dot(c.x + c.w - pmw(Math.round(lv * 100) + ' %', 32 * s, 600, 'serif') - 16 * s, y0 + 28 * s, 6 * s, PAL.teja); c.al(1); }
   if (i < rows.length - 1) { c.al(e * .9); hline(c.x, y0 + rh - 6 * s, c.w, 1.1 * s); } });
  const ef = c.e(.7, .9); if (ef > 0) { c.al(ef); ptx(d.foot || '', c.x, c.y + c.h - 4 * s, 16 * s, {color: PAL.ink2, max: c.w}); } }});


 const BAJ = (() => { const r = TR.rng(17), on = new Set(); while (on.size < 7) on.add(Math.floor(r() * 100)); return on; })();
 Cards.bajas = (x, y, w, h, k, t, d = {}) => paper(x, y, w, h, k, t, {dw: 600, t0: d.t0, dur: 3.4, color: PAL.prado, kicker: 'Lo que importa', title: 'Llegar a tiempo', draw: c => {
  const {s} = c; let e = c.e(.1, .32); if (e > 0) { c.al(e); const bw = ptx('7', c.x, c.y + 48 * s, 112 * s, {w: 600, fam: 'serif', color: PAL.teja, measure: 1});
   ptx('de cada 100 animales', c.x + bw + 20 * s, c.y + 26 * s, 25 * s, {w: 600, max: c.w - bw - 24 * s}); ptx('se pierden cada año.', c.x + bw + 20 * s, c.y + 60 * s, 25 * s, {w: 600, max: c.w - bw - 24 * s}); }
  e = c.e(.28, .45); if (e > 0) { c.al(e); ptx('Muchas veces, porque nadie lo vio a tiempo.', c.x, c.y + 116 * s, 18 * s, {color: PAL.ink2, max: c.w}); }
  const ed = sat((c.p - .3) / .35); if (ed > 0) { const cols = 25, dx = c.w / cols, r = Math.min(5.4 * s, dx * .3); for (let i = 0; i < 100; i++) { const u = sat(ed * 1.6 - i / 100 * .6); if (u <= 0) continue; c.al(u); dot(c.x + (i % cols + .5) * dx, c.y + 150 * s + Math.floor(i / cols) * 15 * s, r * (BAJ.has(i) ? 1.15 : 1), BAJ.has(i) ? PAL.teja : 'rgba(77,138,58,.42)'); } }
  let cx = c.x; ['Aviso antes', 'Llegas a tiempo', 'Menos bajas'].forEach((txt, i) => { const e = c.e(.62 + i * .1, .78 + i * .1); if (e <= 0) return; const yy = c.y + c.h - 18 * s, tw = pmw(txt, 17 * s, 700) + 30 * s; c.al(e);
   rrect(cx, yy - 17 * s, tw, 34 * s, 17 * s); g.fillStyle = i === 2 ? PAL.prado : 'rgba(77,138,58,.13)'; g.fill(); ptx(txt, cx + tw / 2, yy, 17 * s, {w: 700, align: 'center', color: i === 2 ? '#fff' : PAL.prado});
   cx += tw; if (i < 2) { ptx('→', cx + 14 * s, yy, 20 * s, {w: 700, align: 'center', color: PAL.ink3}); cx += 28 * s; } }); }});


 Cards.estancias = (x, y, w, h, k, t, d = {}) => { const day = clamp(d.day ?? 30, 1, 30); return paper(x, y, w, h, k, t, {dw: 640, t0: d.t0, dur: 2.6, color: PAL.prado, kicker: 'Pastoreo · ' + (d.mes || 'octubre'), title: 'Dónde ha estado el lote', right: 'DÍA ' + Math.floor(day), draw: c => {
  const {s} = c, rows = d.rows || [], nx = 186 * s, bx0 = c.x + nx, bx1 = c.x + c.w - 86 * s, D = dd => bx0 + (dd - 1) / 29 * (bx1 - bx0); let e = c.e(.1, .3); if (e <= 0) return; c.al(e);
  [1, 10, 20, 30].forEach(dd => { ptx(String(dd), D(dd), c.y + 6 * s, 13.5 * s, {align: 'center', color: PAL.ink3}); g.fillStyle = PAL.line; g.fillRect(D(dd), c.y + 18 * s, 1, rows.length * 52 * s); });
  rows.forEach((r, i) => { const e = c.e(.16 + i * .08, .4 + i * .08); if (e <= 0) return; const yy = c.y + 44 * s + i * 52 * s; c.al(e);
   ptx(r.n, c.x, yy, 21 * s, {w: 600, max: nx - 12 * s}); rrect(D(1), yy - 9 * s, bx1 - D(1), 18 * s, 9 * s); g.fillStyle = 'rgba(39,42,34,.06)'; g.fill();
   const on = day >= r.d0, de = Math.min(day, r.d1); if (on) { const xa = D(r.d0) - 8 * s, xb = Math.max(xa + 16 * s, D(de) + 8 * s); rrect(xa, yy - 9 * s, xb - xa, 18 * s, 9 * s); g.fillStyle = day <= r.d1 ? PAL.prado2 : PAL.prado; g.fill();
    const n = Math.floor(de) - r.d0 + 1; ptx(n + (n === 1 ? ' día' : ' días'), c.x + c.w, yy, 18 * s, {w: 700, align: 'right', color: PAL.ink}); } else ptx('—', c.x + c.w, yy, 18 * s, {align: 'right', color: PAL.ink3}); });
  const ef = c.e(.5, .7); if (ef > 0) { c.al(ef); const yy = c.y + c.h - 12 * s; ptx('Días de pastoreo', c.x, yy, 16 * s, {color: PAL.ink2}); ptx(Math.floor(day) + ' días · ' + rows.filter(r => day >= r.d0).length + ' prados', c.x + c.w, yy - 2 * s, 30 * s, {w: 600, fam: 'serif', align: 'right'}); } }}); };


 const pqr = (str, X, Y, Q, e, s) => { if (e <= 0) return; const q = qrGet(str), n = q.n, qz = 2, m = Math.max(1, Math.floor(Q / (n + 2 * qz))), side = m * (n + 2 * qz), ox = Math.round(X + (Q - side) / 2), oy = Math.round(Y + (Q - side) / 2);
  const pa = g.globalAlpha; g.globalAlpha = pa * sat(e * 3); rrect(ox - 4 * s, oy - 4 * s, side + 8 * s, side + 8 * s, 8 * s); g.fillStyle = '#fffdf8'; g.fill(); g.strokeStyle = 'rgba(39,42,34,.22)'; g.lineWidth = Math.max(1, s); g.stroke(); g.globalAlpha = pa;
  const D = E.inOut(sat((e - .15) / .85)) * (2 * n + 2); g.save(); g.translate(ox + qz * m, oy + qz * m); g.scale(m, m); g.beginPath(); g.moveTo(-1, -1); g.lineTo(D, -1); g.lineTo(-1, D); g.closePath(); g.clip(); g.fillStyle = PAL.ink; g.fill(q.path); g.restore(); };
 Cards.certificado = (x, y, w, h, k, t, d = {}) => paper(x, y, w, h, k, t, {dw: 600, t0: d.t0, dur: d.dur || 4.2, color: PAL.prado, frame2: true, kicker: 'Certificado de pastoreo', title: d.lote || 'Lote de casa · 40 animales', draw: c => {
  const {s} = c, qs = 172 * s, qx = c.x + c.w - qs, lw0 = c.w - qs - 22 * s, rows = d.rows || [];
  rows.forEach(([a, b], i) => { const e = c.e(.1 + i * .08, .32 + i * .08); if (e <= 0) return; const full = i >= 3, yy = c.y + (full ? 218 * s + (i - 3) * 58 * s : 6 * s + i * 58 * s); c.al(e);
   ptx(a.toUpperCase(), c.x, yy, 12.5 * s, {w: 700, track: .14, color: PAL.ink2, max: full ? c.w : lw0}); ptx(b, c.x - (1 - e) * 12 * s, yy + 25 * s, 21 * s, {w: 600, max: full ? c.w : lw0}); });
  const eq = c.e(.3, .7); if (eq > 0) { c.al(1); pqr(d.qr || 'CUEVA · Certificado de pastoreo · Villafufre (Cantabria) · octubre 2026 · 30 días · 4 prados', qx, c.y, qs, eq, s);
   c.al(eq); ptx('Escanéalo para comprobarlo', qx + qs / 2, c.y + qs + 16 * s, 13.5 * s, {align: 'center', color: PAL.ink2, max: qs + 30 * s}); }
  const ef = c.e(.62, .8), fy = c.y + c.h - 30 * s; if (ef > 0) { c.al(ef); hline(c.x, fy - 34 * s, c.w, 1.1 * s); ptx('Para Sanidad e inspección', c.x, fy, 21 * s, {w: 700, color: PAL.prado, max: c.w * .6}); }

  const es = c.e(.82, 1); if (es > 0) { const sx = c.x + c.w - 92 * s, sy = c.y + c.h - 44 * s, sc = 2 - E.outBack(es); g.save(); g.translate(sx, sy); g.rotate(-.12); g.scale(sc, sc); c.al(sat(es * 2.2));
   g.strokeStyle = PAL.prado; g.lineWidth = 3 * s; rrect(-84 * s, -24 * s, 168 * s, 48 * s, 10 * s); g.stroke(); g.lineWidth = 1.2 * s; rrect(-78 * s, -18 * s, 156 * s, 36 * s, 7 * s); g.stroke();
   ptx('REGISTRADO', 0, 1 * s, 20 * s, {w: 800, track: .14, align: 'center', color: PAL.prado}); g.restore(); } }});


 const APPC = {bg: '#f4efe3', panel: '#fffdf7', line: '#e3d9c4', ink: '#1f2a1c', mute: '#5d6857', brand: '#2f6a3c', brand2: '#4f8f4a', soft: '#e3eedb', ok: '#2c7a3f', okSoft: '#e1f0df', sky: '#2f7fc1', hay: '#d9b25c', clay: '#c4683a'};
 let APPMAP = null;
 const appMap = parcels => { if (APPMAP && APPMAP.src === parcels) return APPMAP; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; parcels.forEach(p => p.ring.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }));
  const r = TR.rng(808), dots = []; parcels.forEach((p, pi) => { let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; p.ring.forEach(([x, z]) => { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); });
   let n = 0, k = 0; while (n < p.n && k < 4000) { k++; const x = bx0 + r() * (bx1 - bx0), z = bz0 + r() * (bz1 - bz0); if (!TR.inRing(x, z, p.ring)) continue; let ok = true; for (const q of p.ring) if (Math.hypot(q[0] - x, q[1] - z) < 10) { ok = false; break; } if (!ok && k < 3000) continue; dots.push([x, z, pi, r()]); n++; } });
  return APPMAP = {src: parcels, x0, x1, z0, z1, dots}; };
 Cards.app = (x, y, w, h, k, t, d = {}) => { g = H.ctx(); if (!g || !(k > 0) || w < 40) return; const s = w / 380, A = sat(k * 1.8), e0 = E.out(sat(k * 1.25)), p = d.t0 != null ? sat((t - d.t0) / (d.dur || 3.2)) : 1, ee = (a, b) => E.out(sat((p - a) / (b - a)));
  g.save(); g.globalAlpha = A; g.translate(x + w / 2, y + h / 2 + (1 - e0) * 40 * s); g.rotate((1 - e0) * .05 - .015); g.translate(-w / 2, -h / 2);

  g.shadowColor = 'rgba(8,10,4,.55)'; g.shadowBlur = 60 * s; g.shadowOffsetY = 24 * s; rrect(0, 0, 380 * s, 760 * s, 52 * s); g.fillStyle = '#16191b'; g.fill(); g.shadowColor = 'rgba(0,0,0,0)';
  g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2 * s; rrect(2 * s, 2 * s, 376 * s, 756 * s, 50 * s); g.stroke();
  const SX = 14 * s, SY = 14 * s, SW = 352 * s, SH = 732 * s; g.save(); rrect(SX, SY, SW, SH, 40 * s); g.clip(); g.fillStyle = APPC.bg; g.fillRect(SX, SY, SW, SH); g.translate(SX, SY);
  const T = (str, X, Y, size, o = {}) => { g.font = `${o.w || 500} ${size * s}px ${o.disp ? F : SANS}`; g.textAlign = o.align || 'left'; g.textBaseline = 'middle'; g.fillStyle = o.color || APPC.ink; g.fillText(str, X * s, Y * s); return g.measureText(str).width / s; };
  const box = (X, Y, Wd, Hd, r, fill, stroke) => { rrect(X * s, Y * s, Wd * s, Hd * s, r * s); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.2 * s; g.stroke(); } };
  const fade = (a, b, dy = 10) => { const v = ee(a, b); g.globalAlpha = A * v; return (1 - v) * dy; };

  fade(0, .1); T('9:41', 30, 24, 14, {w: 700}); g.fillStyle = '#000'; g.beginPath(); g.arc(176 * s, 24 * s, 6 * s, 0, TAU); g.fill();
  for (let i = 0; i < 4; i++) { g.fillStyle = APPC.ink; g.fillRect((282 + i * 6) * s, (28 - i * 3) * s, 4 * s, (4 + i * 3) * s); } rrect(312 * s, 17 * s, 24 * s, 13 * s, 3 * s); g.strokeStyle = APPC.ink; g.lineWidth = 1.4 * s; g.stroke(); g.fillStyle = APPC.ink; g.fillRect(314.5 * s, 19.5 * s, 16 * s, 8 * s);

  let dy = fade(.04, .2); T('HOY · ' + (d.fecha || 'JUEVES 4'), 22, 62 + dy, 11.5, {w: 700, color: APPC.mute}); T(d.saludo || 'Buenos días', 22, 90 + dy, 27, {w: 700, disp: 1});
  g.fillStyle = APPC.soft; g.beginPath(); g.arc(314 * s, (78 + dy) * s, 17 * s, 0, TAU); g.fill(); T('CU', 314, 78 + dy, 12, {w: 800, color: APPC.brand, align: 'center'});

  dy = fade(.12, .32, 16); box(16, 118 + dy, 320, 82, 18, APPC.okSoft, 'rgba(44,122,63,.28)'); g.fillStyle = APPC.ok; g.beginPath(); g.arc(52 * s, (159 + dy) * s, 19 * s, 0, TAU); g.fill();
  check(52 * s, (159 + dy) * s, 13 * s, sat(ee(.2, .4) * 1.4), '#fff', 3.2 * s); T(d.estado || 'Todo en orden', 82, 148 + dy, 21, {w: 700}); T(d.sub || '40 animales localizados · sin avisos', 82, 174 + dy, 13, {color: APPC.mute});

  dy = fade(.22, .44, 16); box(16, 214 + dy, 320, 318, 18, APPC.panel, APPC.line); T('Mapa', 32, 236 + dy, 14, {w: 700}); g.fillStyle = APPC.ok; g.globalAlpha = A * ee(.22, .44) * (.5 + .5 * Math.sin(t * 4)); g.beginPath(); g.arc(262 * s, (236 + dy) * s, 4 * s, 0, TAU); g.fill(); g.globalAlpha = A * ee(.22, .44); T('En vivo', 272, 236 + dy, 12, {w: 600, color: APPC.ok});
  if (d.parcels && d.parcels.length) { const M = appMap(d.parcels), mx = 28, my = 252 + dy, mw = 296, mh = 268, sc = Math.min(mw / (M.x1 - M.x0), mh / (M.z1 - M.z0)) * .94, ox = mx + (mw - (M.x1 - M.x0) * sc) / 2, oy = my + (mh - (M.z1 - M.z0) * sc) / 2;
   const P = (xx, zz) => [(ox + (xx - M.x0) * sc) * s, (oy + (zz - M.z0) * sc) * s]; const em = ee(.3, .55);
   d.parcels.forEach(pp => { g.beginPath(); pp.ring.forEach(([xx, zz], i) => { const [a, b] = P(xx, zz); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fillStyle = pp.n ? APPC.soft : 'rgba(217,178,92,.16)'; g.fill(); g.strokeStyle = pp.n ? APPC.brand2 : APPC.hay; g.lineWidth = 1.6 * s; g.stroke(); });
   M.dots.forEach(([xx, zz, pi, rr]) => { const ed = sat(em * 1.6 - rr * .6); if (ed <= 0) return; const j = Math.sin(t * .7 + rr * 40) * 1.2, [a, b] = P(xx + j, zz + Math.cos(t * .6 + rr * 30) * 1.2); g.globalAlpha = A * ed * .25; g.fillStyle = APPC.brand2; g.beginPath(); g.arc(a, b, 7 * s, 0, TAU); g.fill();
    g.globalAlpha = A * ed; g.fillStyle = '#fff'; g.beginPath(); g.arc(a, b, 3.6 * s, 0, TAU); g.fill(); g.fillStyle = APPC.brand; g.beginPath(); g.arc(a, b, 2.6 * s, 0, TAU); g.fill(); });
   const el = ee(.45, .62); g.globalAlpha = A * el; d.parcels.forEach(pp => { let cx = 0, cz = 0; pp.ring.forEach(([xx, zz]) => { cx += xx; cz += zz; }); cx /= pp.ring.length; cz /= pp.ring.length; let [a, b] = P(cx, cz); a /= s; b /= s; b += pp.dy || 0; a += pp.dx || 0;
    const lbl = pp.short + ' · ' + pp.n; g.font = `700 ${10.5 * s}px ${SANS}`; const tw = g.measureText(lbl).width / s + 12; a = Math.max(mx + tw / 2, Math.min(mx + mw - tw / 2, a)); box(a - tw / 2, b - 9, tw, 18, 9, 'rgba(255,253,247,.94)', APPC.line); T(lbl, a, b + .5, 10.5, {w: 700, align: 'center', color: pp.n ? APPC.brand : APPC.mute}); }); }

  (d.rows || [['drop', 'Agua', 'Bebederos al 86 %', APPC.sky], ['paso', 'Pastoreo', 'Día 12 en Cavillas', APPC.brand2]]).forEach(([ic, a, b, col], i) => { dy = fade(.5 + i * .08, .68 + i * .08, 10); const yy = 568 + i * 50 + dy;
   icon(ic, 40 * s, yy * s, 16 * s, col, s); T(a, 66, yy, 15, {w: 700}); T(b, 320, yy, 14, {color: APPC.mute, align: 'right'}); if (i < 1) { g.fillStyle = APPC.line; g.fillRect(66 * s, (yy + 25) * s, 254 * s, 1.2 * s); } });

  fade(.08, .25, 0); g.fillStyle = APPC.panel; g.fillRect(0, 660 * s, SW, 72 * s); g.fillStyle = APPC.line; g.fillRect(0, 660 * s, SW, 1.2 * s);
  ['Hoy', 'Mapa', 'Animales', 'Avisos'].forEach((n, i) => { const cx = 44 + i * 88, on = i === 0; g.fillStyle = on ? APPC.brand : 'rgba(93,104,87,.55)'; rrect((cx - 11) * s, 676 * s, 22 * s, 18 * s, 5 * s); on ? g.fill() : (g.strokeStyle = g.fillStyle, g.lineWidth = 1.6 * s, g.stroke()); T(n, cx, 708, 11, {w: on ? 700 : 500, align: 'center', color: on ? APPC.brand : APPC.mute}); });
  g.fillStyle = 'rgba(31,42,28,.35)'; rrect(126 * s, 720 * s, 100 * s, 4.5 * s, 2.25 * s); g.fill();
  g.restore();

  g.globalAlpha = A * .5; const gl = g.createLinearGradient(0, 0, 380 * s, 760 * s); gl.addColorStop(0, 'rgba(255,255,255,.12)'); gl.addColorStop(.35, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); rrect(SX, SY, SW, SH, 40 * s); g.fillStyle = gl; g.fill();
  g.restore(); };

 Cards.list = Object.keys(META);
 Cards.draw = (name, ...a) => Cards[name] ? Cards[name](...a) : null;
})();
