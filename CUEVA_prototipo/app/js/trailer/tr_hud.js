'use strict';
(() => {
 const H = TR.HUD = {};
 const F = '"Bahnschrift", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif', MONO = '"Cascadia Mono", "Cascadia Code", Consolas, monospace';
 const C1 = '#2dd4bf', AMB = '#f5b83d', RED = '#ff5468';
 let cv, g, W = 0, Hh = 0, dpr = 1; H.pic = {x: 0, y: 0, w: 1, h: 1};
 H.init = canvas => { cv = canvas; g = cv.getContext('2d'); };
 H.resize = (w, h, letterFrac) => { dpr = Math.min(2, devicePixelRatio || 1); W = w; Hh = h; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const b = h * letterFrac / 2; H.pic = {x: 0, y: b, w, h: h - 2 * b}; };
 H.clear = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(dpr, 0, 0, dpr, 0, 0); };
 H.ctx = () => g;
 const ease = TR.ease, sat = TR.sat;
 const font = (px, w = 600, fam = F, st = 'normal') => { g.font = `${w} ${px}px ${fam}`; try { g.fontStretch = st; } catch (e) {} };
 const S = () => H.pic.h / 1000;
 H.S = S;



 H.title = (text, t, t0, t1, o = {}) => { if (t < t0 || t > t1 + .01) return 0; const s = S(), size = (o.size || 64) * s, lt = t - t0, out = o.out ?? .55, kOut = 1 - ease.inOut((t - (t1 - out)) / out);
  font(size, o.w || 600, o.fam || F, o.stretch || 'normal'); const track = (o.track ?? .12) * size * (1 + (o.trackGrow || 0) * lt / (t1 - t0));
  const chars = [...text], widths = chars.map(c => g.measureText(c).width); const total = widths.reduce((a, b) => a + b, 0) + track * (chars.length - 1);
  const pic = H.pic; let x = o.x != null ? pic.x + o.x * pic.w : o.align === 'left' ? pic.x + pic.w * .07 : o.align === 'right' ? pic.x + pic.w * .93 - total : pic.x + (pic.w - total) / 2; const y = pic.y + (o.y ?? .5) * pic.h;
  g.textBaseline = 'middle'; const st = o.stagger ?? Math.min(.05, .9 / chars.length);
  if (o.back !== false) { const ka = sat(lt / .5) * kOut * (o.backK ?? .35), cx = x + total / 2, rw = total * .75 + size * 2, rh = size * 1.6; g.save(); g.translate(cx, y); g.scale(1, rh / rw); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rw); gr.addColorStop(0, `rgba(0,0,0,${ka})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(-rw, -rw, rw * 2, rw * 2); g.restore(); }
  chars.forEach((c, i) => { const a = o.style === 'type' ? (lt > i * st ? 1 : 0) : ease.out((lt - i * st) / (o.inDur || .55)); const k = sat(a) * kOut; if (k <= 0) { x += widths[i] + track; return; }
   g.save(); let dy = 0, sc = 1; if (o.style === 'slam') { sc = 1 + (1 - ease.outExpo(sat(a))) * 1.8; } else if (o.style !== 'type') dy = (1 - ease.out(sat(a))) * size * .45;
   if (o.style === 'blur' || o.style === 'slam') g.filter = `blur(${((1 - sat(a)) * 14).toFixed(1)}px)`;
   g.globalAlpha = k; g.translate(x + widths[i] / 2, y + dy); g.scale(sc, sc);
   if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = size * .45; } g.fillStyle = o.color || '#f4f7f8'; g.fillText(c, -widths[i] / 2, 0); g.restore(); x += widths[i] + track; });
  return kOut; };

 H.kicker = (text, t, t0, t1, o = {}) => { if (t < t0 || t > t1) return; const s = S(), k = ease.out((t - t0) / .6) * (1 - ease.inOut((t - (t1 - .5)) / .5)); const pic = H.pic;
  font((o.size || 22) * s, o.w || 600, F); g.save(); g.globalAlpha = k; g.textBaseline = 'middle'; const tw = g.measureText(text).width + (text.length * (o.track ?? .25) * (o.size || 22) * s);
  const cx = o.x != null ? pic.x + o.x * pic.w : pic.x + pic.w / 2, y = pic.y + (o.y ?? .6) * pic.h; const x0 = o.align === 'left' ? pic.x + pic.w * .07 : o.align === 'right' ? pic.x + pic.w * .93 - tw : cx - tw / 2;
  g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 8 * s; let x = x0; [...text].forEach(c => { g.fillStyle = o.color || C1; g.fillText(c, x, y); x += g.measureText(c).width + (o.track ?? .25) * (o.size || 22) * s; });
  if (o.line !== false) { const L = 60 * s * ease.out((t - t0 - .1) / .7); g.strokeStyle = o.color || C1; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0 - 18 * s - L, y); g.lineTo(x0 - 18 * s, y); g.moveTo(x + 18 * s, y); g.lineTo(x + 18 * s + L, y); g.stroke(); }
  g.restore(); };

 H.counters = (items, t, t0, t1, o = {}) => { if (t < t0 || t > t1) return; const s = S(), pic = H.pic, n = items.length, kOut = 1 - ease.inOut((t - (t1 - .6)) / .6), y = pic.y + (o.y ?? .5) * pic.h, colW = Math.min(360 * s * 1.3, pic.w / (n + .5));
  items.forEach((it, i) => { const lt = t - t0 - i * .35, k = ease.out(lt / .8) * kOut; if (k <= 0) return; const cx = pic.x + pic.w / 2 + (i - (n - 1) / 2) * colW;
   const v = it.v * ease.outExpo(sat(lt / 1.6)); const txt = it.fmt ? it.fmt(v) : Math.round(v).toLocaleString('es-ES');
   g.save(); g.globalAlpha = k; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; font(118 * s, 300, F); g.fillStyle = '#fff'; g.shadowColor = 'rgba(45,212,191,.6)'; g.shadowBlur = 30 * s; g.fillText(txt, cx, y + (1 - k) * 30 * s);
   g.shadowBlur = 0; font(28 * s, 600, F); g.fillStyle = '#7ff0dd'; const lab = it.l.toUpperCase().split('').join(String.fromCharCode(8202)); g.fillText(lab, cx, y + 46 * s);
   if (i < n - 1) { g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(cx + colW / 2, y - 80 * s); g.lineTo(cx + colW / 2, y + 50 * s); g.stroke(); } g.restore(); }); };


 const v = new THREE.Vector3();
 H.project = (p, cam) => { v.copy(p).project(cam); const y = (-v.y * .5 + .5) * Hh; return {x: (v.x * .5 + .5) * W, y, ok: v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.05 && y > H.pic.y + 20 && y < H.pic.y + H.pic.h - 20}; };
 H.reticle = (p, size, k, color = C1, o = {}) => { if (k <= 0 || !p.ok) return; const s = size * (1 + (1 - ease.outExpo(k)) * 1.6), L = s * .35; g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.strokeStyle = color; g.lineWidth = o.lw || 1.6; g.shadowColor = color; g.shadowBlur = 8;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { g.beginPath(); g.moveTo(p.x + a * s, p.y + b * s - b * L); g.lineTo(p.x + a * s, p.y + b * s); g.lineTo(p.x + a * s - a * L, p.y + b * s); g.stroke(); });
  if (o.dot !== false) { g.fillStyle = color; g.beginPath(); g.arc(p.x, p.y, 2.2, 0, 7); g.fill(); } g.restore(); };
 H.tag = (p, lines, k, o = {}) => { if (k <= 0 || !p.ok) return; const s = S(), color = o.color || C1, dx = (o.dx ?? 70) * s, dy = (o.dy ?? -60) * s, ex = p.x + dx, ey = p.y + dy, LK = ease.out(sat(k * 2));
  g.save(); g.globalAlpha = Math.min(1, k * 1.6); g.strokeStyle = color; g.lineWidth = 1.3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + (ex - p.x) * LK, p.y + (ey - p.y) * LK); g.lineTo(p.x + (ex - p.x) * LK + (dx > 0 ? 1 : -1) * 16 * s * LK, ey); g.stroke();
  g.fillStyle = color; g.beginPath(); g.arc(p.x, p.y, 3, 0, 7); g.fill();
  const tk = sat((k - .25) / .75); if (tk > 0) { const x = ex + (dx > 0 ? 22 : -22) * s; g.textAlign = dx > 0 ? 'left' : 'right'; g.textBaseline = 'top';
   lines.forEach((ln, i) => { const big = i === 0; font((big ? 27 : 20) * s, big ? 600 : 500, F); const txt = ln.slice(0, Math.ceil(ln.length * sat(tk * 1.6 - i * .15))); g.fillStyle = i === 0 ? '#fff' : (o.sub || 'rgba(220,240,245,.85)');
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 6; g.fillText(txt, x, ey - 15 * s + (i ? 10 * s : 0) + i * 27 * s); }); }
  g.restore(); };
 H.line = (a, b, k, color = C1, w = 1.2, dash) => { if (k <= 0 || !a.ok || !b.ok) return; g.save(); g.globalAlpha = k; g.strokeStyle = color; g.lineWidth = w; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.x + (b.x - a.x) * Math.min(1, k * 1.5), a.y + (b.y - a.y) * Math.min(1, k * 1.5)); g.stroke(); g.restore(); };


 H.panel = (x, y, w, h, title, k, draw, o = {}) => { if (k <= 0) return; const s = S(), color = o.color || C1; g.save(); g.globalAlpha = Math.min(1, k * 1.4); const hk = ease.out(k);
  g.translate(x + w / 2, y + h / 2); g.scale(1, .6 + .4 * hk); g.translate(-(x + w / 2), -(y + h / 2));
  g.fillStyle = o.bg || 'rgba(6,16,20,.62)'; g.fillRect(x, y, w, h); g.strokeStyle = color; g.globalAlpha *= .9; g.lineWidth = 1.2; const c = 14 * s;
  g.beginPath(); g.moveTo(x, y + c); g.lineTo(x, y); g.lineTo(x + c, y); g.moveTo(x + w - c, y); g.lineTo(x + w, y); g.lineTo(x + w, y + c); g.moveTo(x + w, y + h - c); g.lineTo(x + w, y + h); g.lineTo(x + w - c, y + h); g.moveTo(x + c, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h - c); g.stroke();
  g.globalAlpha = Math.min(1, k * 1.4) * .25; g.strokeRect(x, y, w, h); g.globalAlpha = Math.min(1, k * 1.4);
  if (title) { font(14 * s, 700, F); g.fillStyle = color; g.textBaseline = 'top'; g.fillText(title.toUpperCase().split('').join(String.fromCharCode(8202)), x + 14 * s, y + 12 * s); }
  if (draw) draw(g, x, y, w, h, s, k); g.restore(); };
 H.rows = (rows, x, y, s, o = {}) => { rows.forEach(([a, b, col], i) => { font(14.5 * s, 500, MONO); g.fillStyle = 'rgba(200,225,230,.75)'; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillText(a, x, y + i * 22 * s);
  font(15 * s, 600, MONO); g.fillStyle = col || '#fff'; g.textAlign = 'right'; g.fillText(b, x + (o.w || 260) * s, y + i * 22 * s); }); g.textAlign = 'left'; };
 H.bar = (x, y, w, h, v, color) => { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y, w, h); g.fillStyle = color; g.fillRect(x, y, w * TR.sat(v), h); };


 H.pov = (k, info = {}, color = 'rgba(230,250,255,.85)') => { if (k <= 0) return; const s = S(), pic = H.pic, cx = pic.x + pic.w / 2, cy = pic.y + pic.h / 2; g.save(); g.globalAlpha = k; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(cx - 40 * s, cy); g.lineTo(cx - 12 * s, cy); g.moveTo(cx + 12 * s, cy); g.lineTo(cx + 40 * s, cy); g.moveTo(cx, cy - 40 * s); g.lineTo(cx, cy - 12 * s); g.moveTo(cx, cy + 12 * s); g.lineTo(cx, cy + 40 * s); g.stroke();
  const m = 40 * s, L = 60 * s; [[pic.x + m, pic.y + m, 1, 1], [pic.x + pic.w - m, pic.y + m, -1, 1], [pic.x + pic.w - m, pic.y + pic.h - m, -1, -1], [pic.x + m, pic.y + pic.h - m, 1, -1]].forEach(([x, y, a, b]) => { g.beginPath(); g.moveTo(x, y + b * L); g.lineTo(x, y); g.lineTo(x + a * L, y); g.stroke(); });
  font(15 * s, 600, MONO); g.textBaseline = 'top'; (info.tl || []).forEach((l, i) => g.fillText(l, pic.x + m + 14 * s, pic.y + m + 12 * s + i * 21 * s)); g.textAlign = 'right'; (info.tr || []).forEach((l, i) => g.fillText(l, pic.x + pic.w - m - 14 * s, pic.y + m + 12 * s + i * 21 * s));
  g.textBaseline = 'bottom'; (info.br || []).forEach((l, i, a) => g.fillText(l, pic.x + pic.w - m - 14 * s, pic.y + pic.h - m - 12 * s - (a.length - 1 - i) * 21 * s)); g.textAlign = 'left'; (info.bl || []).forEach((l, i, a) => g.fillText(l, pic.x + m + 14 * s, pic.y + pic.h - m - 12 * s - (a.length - 1 - i) * 21 * s));
  if (info.rec) { g.fillStyle = Math.floor(performance.now() / 500) % 2 ? RED : 'rgba(255,84,104,.3)'; g.beginPath(); g.arc(pic.x + pic.w / 2 - 34 * s, pic.y + m + 21 * s, 6 * s, 0, 7); g.fill(); g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(info.rec, pic.x + pic.w / 2 - 22 * s, pic.y + m + 21 * s); }
  g.restore(); };


 H.emblem = (cx, cy, r, k, color = AMB) => { if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k * 1.3); g.strokeStyle = color; g.lineWidth = Math.max(1.5, r * .07); g.shadowColor = color; g.shadowBlur = r * .5; g.lineJoin = 'round';
  const per = 6 * r, dr = per * ease.inOut(k); g.setLineDash([dr, per]); g.beginPath(); for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]);
  const k2 = ease.out((k - .4) / .6); if (k2 > 0) { g.globalAlpha = k2; g.lineWidth = Math.max(1.2, r * .055); g.beginPath(); g.arc(cx, cy, r * .48, Math.PI * .28, Math.PI * 1.72); g.stroke(); g.beginPath(); g.arc(cx + r * .14, cy, r * .14, 0, 7); g.fillStyle = color; g.fill(); }
  g.restore(); };
 H.logo = (t, t0, t1, o = {}) => { if (t < t0 || t > t1) return; const s = S(), pic = H.pic, lt = t - t0, y = pic.y + (o.y ?? .44) * pic.h, kOut = 1 - ease.inOut((t - (t1 - .7)) / .7);
  g.save(); g.globalAlpha = kOut; H.emblem(pic.x + pic.w / 2, y - 150 * s * (o.scale || 1), 46 * s * (o.scale || 1), sat(lt / 1.4)); g.restore();
  H.title('CUEVA', t, t0 + .3, t1, {size: 150 * (o.scale || 1), y: (y - pic.y) / pic.h, w: 300, track: .42, trackGrow: .25, glow: 'rgba(245,184,61,.55)', style: 'blur', stagger: .09, inDur: .9, out: .7});
  const sub = o.sub ?? 'Tecnología CUEVA para la ganadería'; if (sub) H.title(sub, t, t0 + 1.2, t1, {size: 34 * (o.scale || 1), y: (y - pic.y) / pic.h + .125 * (o.scale || 1), w: 500, track: o.subTrack ?? .08, color: o.subColor || '#f2e4c4', stagger: .025, out: .7}); };
 H.C1 = C1; H.AMB = AMB; H.RED = RED; H.MONO = MONO; H.F = F; H.font = font;
})();
