'use strict';
C.comms = {
 F: 868.1, SENS: {7: -124, 8: -127, 9: -130, 10: -133, 11: -135.5, 12: -137}, SNRMIN: {7: -7.5, 8: -10, 9: -12.5, 10: -15, 11: -17.5, 12: -20},
 fspl(dkm, fmhz = this.F) { return 20 * Math.log10(Math.max(dkm, .001)) + 20 * Math.log10(fmhz) + 32.44; },
 knife(q) { const v = -Math.SQRT2 * .6 * q; return v <= -.78 ? 0 : 6.9 + 20 * Math.log10(Math.sqrt((v - .1) ** 2 + 1) + v - .1); },
 airtime(sf, pl = 24, bw = 125e3, cr = 1, pre = 8) { const ts = 2 ** sf / bw, de = sf >= 11 ? 1 : 0; const n = 8 + Math.max(Math.ceil((8 * pl - 4 * sf + 28 + 16) / (4 * (sf - 2 * de))) * (cr + 4), 0); return (pre + 4.25) * ts + n * ts; },
 cfg: {ptx_dbm: 14, g_nodo: 2, g_gw: 5, perd_cable: 1.5, veg_db: 6, margen_obj: 10, payload: 24},
 link(dist_m, q, k = this.cfg) { const L = this.fspl(dist_m / 1000) + this.knife(q) + k.veg_db; const eirp = k.ptx_dbm + 2.15;
  const rssi = eirp + k.g_gw - 2.15 - k.perd_cable - L; const sfs = [7, 8, 9, 10, 11, 12].map(sf => ({sf, margen: rssi - this.SENS[sf], toa: this.airtime(sf, k.payload)}));
  const best = sfs.find(s => s.margen >= k.margen_obj) || null; return {L: +L.toFixed(1), dif: +this.knife(q).toFixed(1), rssi: +rssi.toFixed(1), sfs, best, msgsHora: best ? Math.floor(36 / best.toa) : 0}; },
 enlaces() { const T = window.CUEVA_T2, D = C.db.data, base = D.docks[0]; const out = [];
  (T?.radio?.enlaces || []).forEach(e => out.push({a: e.a, b: e.b, dist: e.dist_m, q: e.fresnel_ratio, estado: e.estado, ...this.link(e.dist_m, e.fresnel_ratio)}));
  D.neuronas.filter(n => n.funcion?.startsWith('Relé')).forEach(n => { const d = C.geo.dist([base.lon, base.lat], [n.lon, n.lat]); out.push({a: 'capsula', b: n.prc?.id || n.id, dist: Math.round(d), q: 1.5, estado: 'despejado', rele: true, ...this.link(d, 1.5)});
   (T?.pasos_ref || []).forEach(p => { const dd = C.geo.dist([n.lon, n.lat], [p.lon, p.lat]); const q = dd < 700 ? .8 : .2; out.push({a: n.prc?.id || n.id, b: p.refcat, dist: Math.round(dd), q, estado: 'estimado vía relé', rele: true, ...this.link(dd, q)}); }); });
  return out; },
};


C.register('comms', C.redirigeMapa ? C.redirigeMapa('radio') : {render(el) { location.hash = '#gis/radio'; }});
