/* CUEVA · codificador QR propio (ISO/IEC 18004), sin dependencias ni red.
   Modo byte (UTF-8), versiones 1-40, niveles L/M/Q/H, selección automática de máscara.
   Algoritmo basado en la descripción pública del estándar (estructura análoga a la de
   Project Nayuki, licencia MIT). Uso: CUEVA_QR.encode(texto, 'M') → {size, version, ecl, mask, get(x,y)}
   CUEVA_QR.svg(texto, {ecl, scale, margin, dark, light}) → cadena SVG. */
(function (G) {
 'use strict';
 const ECL = {L: [0, 1], M: [1, 0], Q: [2, 3], H: [3, 2]}; // [ordinal, bits de formato]
 const ECC_PER_BLOCK = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]];
 const NUM_BLOCKS = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]];

 const rawModules = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
 const dataCodewords = (v, o) => Math.floor(rawModules(v) / 8) - ECC_PER_BLOCK[o][v] * NUM_BLOCKS[o][v];
 const gfMul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; };
 const rsDivisor = deg => { const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
  for (let i = 0; i < deg; i++) { for (let j = 0; j < r.length; j++) { r[j] = gfMul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = gfMul(root, 0x02); } return r; };
 const rsRemainder = (data, div) => { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gfMul(c, f); }); } return r; };
 const utf8 = s => typeof TextEncoder !== 'undefined' ? Array.from(new TextEncoder().encode(s)) : unescape(encodeURIComponent(s)).split('').map(c => c.charCodeAt(0));
 const bit = (x, i) => ((x >>> i) & 1) !== 0;

 function encode(text, eclName = 'M', opts = {}) {
  const bytes = typeof text === 'string' ? utf8(text) : Array.from(text);
  let ecl = ECL[eclName] ? eclName : 'M'; let ver = 0;
  for (let v = opts.minVersion || 1; v <= 40; v++) { const cc = v < 10 ? 8 : 16; if (4 + cc + bytes.length * 8 <= dataCodewords(v, ECL[ecl][0]) * 8) { ver = v; break; } }
  if (!ver) throw new Error('Texto demasiado largo para un código QR');
  if (opts.boost !== false) for (const e of ['M', 'Q', 'H']) if (ECL[e][0] > ECL[ecl][0] && 4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= dataCodewords(ver, ECL[e][0]) * 8) ecl = e;
  const o = ECL[ecl][0];
  // --- flujo de bits
  const bb = []; const app = (val, len) => { for (let i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1); };
  app(4, 4); app(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => app(b, 8));
  const cap = dataCodewords(ver, o) * 8; app(0, Math.min(4, cap - bb.length)); app(0, (8 - bb.length % 8) % 8);
  for (let p = 0xEC; bb.length < cap; p ^= 0xEC ^ 0x11) app(p, 8);
  const data = []; for (let i = 0; i < bb.length; i += 8) { let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bb[i + j]; data.push(v); }
  // --- corrección de errores y entrelazado
  const nb = NUM_BLOCKS[o][ver], el = ECC_PER_BLOCK[o][ver], raw = Math.floor(rawModules(ver) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
  const div = rsDivisor(el); const blocks = []; for (let i = 0, k = 0; i < nb; i++) { const dat = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1)); k += dat.length; const ecc = rsRemainder(dat, div); if (i < nShort) dat.push(0); blocks.push(dat.concat(ecc)); }
  const cw = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - el || j >= nShort) cw.push(b[i]); });
  // --- matriz
  const size = ver * 4 + 17; const M = [], F = []; for (let y = 0; y < size; y++) { M.push(new Array(size).fill(false)); F.push(new Array(size).fill(false)); }
  const setF = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
  for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
  const finder = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < size && yy >= 0 && yy < size) setF(xx, yy, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const al = []; if (ver > 1) { const n = Math.floor(ver / 7) + 2, step = Math.floor((ver * 8 + n * 3 + 5) / (n * 4 - 4)) * 2; al.push(6); for (let p = size - 7; al.length < n; p -= step) al.splice(1, 0, p); }
  al.forEach((ax, i) => al.forEach((ay, j) => { if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
   for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const drawFormat = mask => { const d = ECL[ecl][1] << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = (d << 10 | r) ^ 0x5412;
   for (let i = 0; i <= 5; i++) setF(8, i, bit(b, i)); setF(8, 7, bit(b, 6)); setF(8, 8, bit(b, 7)); setF(7, 8, bit(b, 8)); for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(b, i));
   for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(b, i)); for (let i = 8; i < 15; i++) setF(8, size - 15 + i, bit(b, i)); setF(8, size - 8, true); };
  drawFormat(0);
  if (ver >= 7) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = ver << 12 | r;
   for (let i = 0; i < 18; i++) { const v = bit(b, i), a = size - 11 + i % 3, c = Math.floor(i / 3); setF(a, c, v); setF(c, a, v); } }
  let i = 0; for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5;
   for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
    if (!F[y][x] && i < cw.length * 8) { M[y][x] = bit(cw[i >>> 3], 7 - (i & 7)); i++; } } }
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
   (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const applyMask = m => { const f = MASKS[m]; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!F[y][x] && f(x, y)) M[y][x] = !M[y][x]; };
  const penalty = () => { let p = 0, dark = 0; const P1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], P2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
   const line = get => { let run = 1; for (let k = 1; k <= size; k++) { if (k < size && get(k) === get(k - 1)) run++; else { if (run >= 5) p += 3 + run - 5; run = 1; } }
    for (let k = 0; k + 11 <= size; k++) { let a = true, b = true; for (let t = 0; t < 11; t++) { const v = get(k + t) ? 1 : 0; if (v !== P1[t]) a = false; if (v !== P2[t]) b = false; } if (a) p += 40; if (b) p += 40; } };
   for (let y = 0; y < size; y++) line(x => M[y][x]); for (let x = 0; x < size; x++) line(y => M[y][x]);
   for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
   for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (M[y][x]) dark++;
   const total = size * size; p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10; return p; };
  let mask = opts.mask; if (mask == null) { let best = 1e9; for (let m = 0; m < 8; m++) { applyMask(m); drawFormat(m); const s = penalty(); if (s < best) { best = s; mask = m; } applyMask(m); } }
  applyMask(mask); drawFormat(mask);
  return {size, version: ver, ecl, mask, modules: M, get: (x, y) => x >= 0 && y >= 0 && x < size && y < size && M[y][x], _codewords: cw, _data: data};
 }
 function svg(text, o = {}) { const q = typeof text === 'object' && text.modules ? text : encode(text, o.ecl || 'M'); const m = o.margin ?? 4, s = o.scale || 4, n = q.size + 2 * m;
  let d = ''; for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.modules[y][x]) d += `M${x + m},${y + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${n * s}" height="${n * s}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${o.light || '#fff'}"/><path d="${d}" fill="${o.dark || '#000'}"/></svg>`; }
 G.CUEVA_QR = {encode, svg, _rs: {rsDivisor, rsRemainder}};
})(typeof window !== 'undefined' ? window : globalThis);
