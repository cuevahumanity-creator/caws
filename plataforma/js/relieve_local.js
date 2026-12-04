(function () {
  'use strict';
  function ll2utm(lon, lat) {
    const a = 6378137, f = 1 / 298.257222101, k0 = .9996, n = f / (2 - f), A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64);
    const al = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240], e = Math.sqrt(f * (2 - f));
    const phi = lat * Math.PI / 180, lam = (lon + 3) * Math.PI / 180, t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi)));
    const xi = Math.atan2(t, Math.cos(lam)), eta = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t)); let X = xi, E = eta;
    for (let j = 1; j <= 3; j++) { X += al[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); E += al[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); }
    return [500000 + k0 * A * E, k0 * A * X];
  }
  let cache = null;
  window.CUEVA_relieve = function () {
    if (cache) return cache;
    const G = window.CUEVA_GIS, D = G && G.dem; if (!D) return null;
    const zAt = (x, y) => { const fx = (x - D.x0) / D.cell, fy = (y - D.y0) / D.cell; if (fx < 0 || fy < 0 || fx > D.nx - 1 || fy > D.ny - 1) return null;
      const i = Math.min(D.nx - 2, fx | 0), j = Math.min(D.ny - 2, fy | 0), tx = fx - i, ty = fy - j, g = (a, b) => D.z[b * D.nx + a];
      return g(i, j) * (1 - tx) * (1 - ty) + g(i + 1, j) * tx * (1 - ty) + g(i, j + 1) * (1 - tx) * ty + g(i + 1, j + 1) * tx * ty; };

    const R = G.resumen.bbox_ll; const m = 0.0022; const lon0 = R[0] - m, lat0 = R[1] - m * .75, lon1 = R[2] + m, lat1 = R[3] + m * .75;
    const W = 420, H = Math.round(W * (lat1 - lat0) / ((lon1 - lon0) * Math.cos(43.25 * Math.PI / 180)));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); const img = g.createImageData(W, H);
    const zs = new Float32Array(W * H), xs = new Float32Array(W * H), ys = new Float32Array(W * H);
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const lon = lon0 + (c + .5) / W * (lon1 - lon0), lat = lat1 - (r + .5) / H * (lat1 - lat0); const [x, y] = ll2utm(lon, lat); const k = r * W + c; xs[k] = x; ys[k] = y; const z = zAt(x, y); zs[k] = z == null ? NaN : z; }
    const az = 315 * Math.PI / 180, alt = 45 * Math.PI / 180;
    for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) { const k = r * W + c, z = zs[k]; if (isNaN(z)) continue;
      const dx = (zs[k + 1] - zs[k - 1]) / Math.max(1e-3, xs[k + 1] - xs[k - 1]), dy = (zs[k - W] - zs[k + W]) / Math.max(1e-3, ys[k - W] - ys[k + W]);
      const slope = Math.atan(Math.hypot(dx, dy)), aspect = Math.atan2(dy, -dx);
      let hs = Math.cos(alt) * Math.cos(slope) + Math.sin(alt) * Math.sin(slope) * Math.cos(az - aspect); hs = Math.max(0, hs);
      const t = Math.max(0, Math.min(1, (z - D.zmin) / (D.zmax - D.zmin)));
      const base = [70 + 120 * t, 110 + 70 * t, 60 + 60 * t];
      const p = k * 4; img.data[p] = base[0] * (.35 + .75 * hs); img.data[p + 1] = base[1] * (.35 + .75 * hs); img.data[p + 2] = base[2] * (.35 + .75 * hs); img.data[p + 3] = 255;
      if (Math.abs(z % 25) < 0.6 * Math.hypot(dx, dy) * 7 + .35) { img.data[p] *= .75; img.data[p + 1] *= .75; img.data[p + 2] *= .75; }
    }
    g.putImageData(img, 0, 0);
    cache = {url: cv.toDataURL('image/png'), bounds: [[lat0, lon0], [lat1, lon1]]};
    return cache;
  };
})();
