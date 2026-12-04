'use strict';
C.seedAlimentacion = (d = C.db.data) => {
 if (!d || d.alim_v >= 2) return d;
 d.zonas ||= []; d.neuronas ||= [];
 const T = C.today(), add = C.addDays; const nave = d.zonas.find(z => z.id === 'zon_nave') || d.zonas.find(z => z.geom);
 const c0 = nave?.geom ? C.geo.centroid(nave.geom) : [d.explotacion?.lon || -3.9069, d.explotacion?.lat || 43.2506];
 const off = (dx, dy) => { const [x, y] = C.geo.ll2utm(c0[0], c0[1]); return C.geo.utm2ll(x + dx, y + dy); };
 const sq = (c, w, h) => { const [x, y] = C.geo.ll2utm(c[0], c[1]); return {type: 'Polygon', coordinates: [[[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h], [x - w, y - h]].map(([a, b]) => C.geo.utm2ll(a, b))]}; };
 const inv = id => (d.inventario || []).find(i => i.id === id);

 delete d.recogidas_leche;
 for (let i = d.neuronas.length - 1; i >= 0; i--) if (d.neuronas[i].id === 'nrn_tanq') d.neuronas.splice(i, 1);
 if (d.aplicaciones_purin) for (let i = d.aplicaciones_purin.length - 1; i >= 0; i--) if (/^apl_d\d/.test(d.aplicaciones_purin[i].id || '') && d.aplicaciones_purin[i].demo) d.aplicaciones_purin.splice(i, 1);

 const zf = d.zonas.find(z => z.id === 'zon_fosa');
 if (!zf) d.zonas.push({id: 'zon_fosa', nombre: 'Estercolero y fosa de purines (DEMO)', tipo: 'Estercolero / fosa', refcat: nave?.refcat || '', sup_m2: 420, geom: sq(off(-20, -10), 12, 8), color: '#8b6b3e', geocerca: false, demo: true});
 else if (zf.demo) Object.assign(zf, {nombre: 'Estercolero y fosa de purines (DEMO)', sup_m2: 420});

 const ago = m => new Date(Date.now() - m * 6e4).toISOString();
 const N = (id, nombre, funcion, p, extra = {}) => { const n = d.neuronas.find(x => x.id === id); const base = {nombre, funcion, zona: extra.zona || 'zon_nave', alim: extra.alim || 'Red 230 V', enlace: extra.enlace || 'Ethernet'};
  if (n) { Object.assign(n, base); return; }
  d.neuronas.push({id, serie: '', lat: p[1], lon: p[0], fw: 'al día', mqtt: `cueva/villafufre/nrn/${id.slice(4)}`, bat: 100, latido: ago(1), demo: true, ...extra, ...base}); };
 N('nrn_sil1', 'Silo 1 · pienso de arranque (radar)', 'Nivel silo (radar 80 GHz)', off(10, 8));
 N('nrn_sil2', 'Silo 2 · suplemento vacas (radar)', 'Nivel silo (radar 80 GHz)', off(14, 8));
 N('nrn_fosa', 'Fosa de purines (nivel)', 'Nivel fosa de purines (ultrasonidos)', off(-24, -10), {zona: 'zon_fosa', alim: 'Solar + batería estacionaria', enlace: 'Radio CUEVA 868 MHz', bat: 91});
 N('nrn_gaso', 'Depósito de gasóleo (nivel)', 'Nivel depósito de gasóleo', off(6, -12));
 N('nrn_agua', 'Contador general de agua', 'Contador general de agua (pulsos)', off(-2, 12));

 const nivel = (s, kg, def) => { if (!(kg > 0) || !C.alim?.geo) return def; const g = C.alim.geo(s); return Math.min(95, g.pct(Math.min(g.cap, kg / 1000))); };
 const S1 = {id: 'sil_1', nombre: 'Silo 1 · pienso de arranque (terneros)', uso: 'Terneros lactantes (tolvas de creep feeding)', neurona: 'nrn_sil1', producto: 'arranque', inventario: 'inv_1', diametro_m: 1.8, cilindro_m: 2.2, cono_deg: 60, densidad_t_m3: 0.62, nivel_pct: 50, proveedor: 'crm_3', proveedor_nombre: 'Cooperativa de piensos (DEMO)', plazo_d: 4, pedido_min_t: 2, margen_d: 3, demo: true};
 S1.nivel_pct = nivel(S1, inv('inv_1')?.stock, 50);
 const S2 = {id: 'sil_2', nombre: 'Silo 2 · suplemento para vacas (invierno)', uso: 'Vacas y novillas, solo en invierno y si la ración no cubre necesidades', neurona: 'nrn_sil2', producto: 'supl', inventario: null, diametro_m: 2.2, cilindro_m: 2.6, cono_deg: 60, densidad_t_m3: 0.65, nivel_pct: 40, proveedor: 'crm_3', proveedor_nombre: 'Cooperativa de piensos (DEMO)', plazo_d: 4, pedido_min_t: 3, margen_d: 3, demo: true};

 const abre = {}; d.neuronas.filter(n => (n.funcion || '').startsWith('Abrevadero')).forEach(n => { abre[n.id] = {capacidad_l: 80, contador_l: Math.round(C.rnd(20000, 60000)), fuga_lph: 0, hoy_l: 0, noche_min_lph: null, hist: []}; });
 const prev = d.alim;
 d.alim = {v: 2, demo: true, reloj: Date.now(), ultimo_dia: T,
  silos: [S1, S2],
  forrajes: [
   {id: 'for_ens', nombre: 'Hierba ensilada (bolas)', alimento: 'ensilado', stock: inv('inv_2')?.stock ?? 260, ud: 'bola', peso_kg: 750, ms_pct: 35, perdidas_pct: 8, inventario: 'inv_2', ubicacion: 'Era junto a la nave', cosecha: '2026 · 1.er corte, ensilado en bolas (DEMO)', uso: 'Vacas con cría y novillas en invierno', demo: true},
   {id: 'for_hen', nombre: 'Heno (bolas)', alimento: 'heno', stock: inv('inv_9')?.stock ?? 120, ud: 'bola', peso_kg: 280, ms_pct: 86, perdidas_pct: 5, inventario: 'inv_9', ubicacion: 'Pajar', cosecha: '2026 · 2.º corte (DEMO)', uso: 'Vacas sin cría, toros y terneros', demo: true},
   {id: 'for_paj', nombre: 'Paja (bolas)', alimento: 'paja', stock: inv('inv_10')?.stock ?? 140, ud: 'bola', peso_kg: 250, ms_pct: 88, perdidas_pct: 3, inventario: 'inv_10', ubicacion: 'Pajar', cosecha: 'Compra 2026 (DEMO)', uso: 'Cama en la nave y fibra para vacas sin cría', demo: true}],
  corrector: {nombre: 'Corrector vitamínico-mineral con magnesio', inventario: 'inv_3', stock_kg: inv('inv_3')?.stock ?? 900, presentacion: 'Sacos de 25 kg y bloques para lamer (DEMO)', proveedor_nombre: 'Cooperativa de piensos (DEMO)', plazo_d: 5, pedido_min_kg: 500, demo: true},
  trinchera: {aplica: false, nota: 'Rebaño de vacas nodrizas de ≈150 cabezas en semiextensivo: la hierba se conserva ensilada en bolas (y heno); un silo trinchera no compensa con esta forma de trabajo. Se puede activar si se ensila maíz o hierba a granel.'},
  lotes: {},
  abrevaderos: abre,
  agua_general: {neurona: 'nrn_agua', contador_m3: prev?.agua_general?.contador_m3 ?? 1840.5, fuga_lph: 0, hist: []},
  fosa: {id: 'fos_1', neurona: 'nrn_fosa', zona: 'zon_fosa', capacidad_m3: 300, volumen_m3: 110, superficie_m2: 120, cubierta: false, profundidad_m: 2.5, n_kg_m3: 2.5, demo: true},
  estercolero: {id: 'est_1', zona: 'zon_fosa', capacidad_t: 600, t: 180, superficie_m2: 300, cubierto: false, n_kg_t: 5.5, demo: true},
  gasoleo: {neurona: 'nrn_gaso', inventario: 'inv_7', capacidad_l: 1000, litros: inv('inv_7')?.stock ?? 420, plazo_d: 2, pedido_min_l: 500, partes: [], demo: true},
  energia: {panel_w: 20, bateria_wh: 480, consumo_nodo_w: 1.6},
  pedidos: [], hist: {t: [], sil_1: [], sil_2: [], fosa: [], est: [], agua: [], gasoleo: []},
  config: {autopedido: !!prev?.config?.autopedido}};

 const prados = d.zonas.filter(z => z.tipo === 'Prado / pasto');
 d.aplicaciones_purin ||= [];
 [[-210, 0, 'Purín', 30, 'Cuba de purín con tubos colgantes'], [-190, 2, 'Estiércol', 25, 'Esparcidor de estiércol'], [-60, 1, 'Purín', 20, 'Cuba de purín con plato (excepción)'], [-45, 3, 'Estiércol', 30, 'Esparcidor de estiércol']].forEach(([dd, zi, tipo, q, tec], i) => { const z = prados[zi % Math.max(1, prados.length)]; if (!z) return; const id = 'apl_d' + i;
  if (d.aplicaciones_purin.some(x => x.id === id)) return; const est = tipo === 'Estiércol';
  d.aplicaciones_purin.push({id, fecha: add(T, dd), zona: z.id, sigpac: z.sigpac, ha: +((z.sup_m2 || 0) / 1e4).toFixed(2), tipo, ...(est ? {t: q} : {m3: q}), kg_n: +(q * (est ? 5.5 : 2.5)).toFixed(1), tecnica: tec + ' (DEMO)', operario: 'Vaquero/a 1', apta: true, demo: true}); });
 d.alim_v = 2; return d;
};

if (C.links) {
 C.links.register('neurona', id => { const A = C.db.data?.alim; if (!A || !(C.db.data.alim_v >= 2)) return []; const out = [];
  (A.silos || []).filter(s => s.neurona === id).forEach(s => { const st = C.alim?.siloEstado?.(s); out.push({tipo: 'info', id: null, k: 'silo', label: s.nombre, t: st ? `${C.fmt(st.t, 1)} t · ${st.dias >= 999 ? 'sin consumo ahora' : C.fmt(st.dias, 1) + ' d'}` : ''}); });
  if (A.fosa?.neurona === id) out.push({tipo: 'zona', id: A.fosa.zona, k: 'fosa', label: 'Fosa de purines', t: `${Math.round(A.fosa.volumen_m3)}/${A.fosa.capacidad_m3} m³`});
  if (A.gasoleo?.neurona === id) out.push({tipo: 'info', id: null, k: 'depósito', label: 'Gasóleo agrícola B', t: `${Math.round(A.gasoleo.litros)} L`});
  const ab = A.abrevaderos?.[id]; if (ab) out.push({tipo: 'info', id: null, k: 'agua', label: 'Consumo hoy (contador)', t: `${Math.round(ab.hoy_l)} L${ab.fuga_detectada ? ' · FUGA' : ''}`});
  return out; });
 C.links.register('zona', id => { const D = C.db.data, A = D?.alim; if (!A) return []; const out = []; const z = C.db.get('zonas', id); if (!z) return out;
  if (z.tipo === 'Prado / pasto' && C.alim?.parcela) { const p = C.alim.parcela(id); if (p) out.push({tipo: 'info', id: null, k: 'pasto', label: `Crecimiento ${C.fmt(p.g, 0)} kg MS/ha·d · disponible ${C.fmt(p.stock / 1000, 1)} t MS`, t: p.fuente}); }
  if (A.estercolero?.zona === id) out.push({tipo: 'info', id: null, k: 'estiércol', label: 'Estercolero', t: `${Math.round(A.estercolero.t)}/${A.estercolero.capacidad_t} t`});
  (D.aplicaciones_purin || []).filter(a => a.zona === id).slice(-2).forEach(a => out.push({tipo: 'info', id: null, k: a.tipo === 'Estiércol' ? 'estiércol' : 'purín', label: `${C.d(a.fecha)} · ${a.tipo === 'Estiércol' ? a.t + ' t' : a.m3 + ' m³'} · ${a.kg_n} kg N`, t: a.tecnica}));
  (D.neuronas || []).filter(n => n.zona === id && /silo|fosa|gasóleo|Contador/i.test(n.funcion || '')).forEach(n => out.push({tipo: 'neurona', id: n.id, k: 'recurso', label: n.nombre}));
  return out; });
}
