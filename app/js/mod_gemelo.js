'use strict';
C.scenario = s => { const D = C.db.data;
 if (s === 'huida') { const a = C.pick(D.animales.filter(a => a.pos && !a.huido && C.db.get('zonas', a.zona)?.tipo === 'Prado / pasto')); const z = C.db.get('zonas', a.zona); const [x, y] = C.geo.ll2utm(a.pos[0], a.pos[1]);
  for (let k = 0; k < 80; k++) { const p = C.geo.utm2ll(x + C.rnd(-90, 90), y + C.rnd(-90, 90)); if (!C.geo.inGeom(p, z.geom)) { a.pos = p; break; } } a.huido = Date.now(); C.toast(`Escenario: ${a.nombre} fuera de geocerca`, 'w'); }
 if (s === 'inm') { const a = C.pick(D.animales.filter(a => a.categoria === 'Vaca')); a.inmovil = Date.now() - 36e5; C.toast(`Escenario: ${a.nombre} inmóvil`, 'w'); }
 if (s === 'viento') { C.sim.meteo.viento = 15; C.sim.meteo.racha = 19; C.sim.meteo._ovr = Date.now() + 60000; }
 if (s === 'nodo') { const n = C.pick(D.neuronas.filter(n => n.funcion === 'Control de paso')); n.offline = true; n.latido = new Date(Date.now() - 4 * 36e5).toISOString(); }
 if (s === 'calma') { C.sim.meteo._ovr = 0; C.sim.meteo.viento = 4; C.sim.meteo.racha = 6; D.neuronas.forEach(n => { n.offline = false; n.latido = C.now(); }); D.animales.forEach(a => { a.inmovil = 0; }); }
 C.sim.rules(D); C.bus.emit('tick'); };
