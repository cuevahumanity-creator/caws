'use strict';
(() => {
if (!window.C) return;
C.DATA_VERSION = 6;
C.arrancarDatos = (opts = {}) => {
 if (C._datosOk) { if (opts.simular && C.sim && !C.sim.timer) C.sim.start(); return {ok: true, nuevo: false}; }
 if (!window.CUEVA_GIS) return {ok: false, error: 'Faltan los datos del mapa de la finca (data/gis_data.js)'};
 let nuevo = false;
 if (!C.db.load() || (C.db.data.version || 0) < C.DATA_VERSION) {
  nuevo = true; C.db.data = C.seed();
  if (C.seedGestion) try { C.seedGestion(C.db.data); } catch (e) { console.error('seedGestion', e); }
  C.db.save(); }
 const D = C.db.data;
 ['eventos', 'alertas', 'lecturas', 'misiones', 'tramites', 'vuelos', 'entrenos', 'modelos', 'camaras', 'explotaciones'].forEach(k => D[k] ||= []);
 if (C.migrarNombres) try { C.migrarNombres(D); } catch (e) { console.error('migrarNombres', e); }
 if (!D.misiones.length && C.planner) try { C.planner.defaults(); } catch (e) { console.error('planner', e); }
 if (C.seedGestion && !((D.gestion_v || 0) >= 2)) try { C.seedGestion(D); } catch (e) { console.error('seedGestion', e); }

 if (C.seedClips) try { C.seedClips(D); } catch (e) { console.error('seedClips', e); }
 if (C.seedSalud) try { C.seedSalud(D); } catch (e) { console.error('seedSalud', e); }
 if (C.seedCercas) try { C.seedCercas(D); } catch (e) { console.error('seedCercas', e); }
 if (C.seedAlimentacion && !((D.alim_v || 0) >= 2)) try { C.seedAlimentacion(D); } catch (e) { console.error('seedAlimentacion', e); }
 if (opts.ledger !== false && C.ledger?.hook) try { C.ledger.hook(); } catch (e) { console.error('ledger.hook', e); }
 if (C.tramites?.scan) try { C.tramites.scan(); } catch (e) { console.error('tramites.scan', e); }
 C._datosOk = true;
 if (opts.simular && C.sim) C.sim.start();
 if (typeof addEventListener === 'function' && !C._unloadHook) { C._unloadHook = true; addEventListener('beforeunload', () => C.db.save()); }
 return {ok: true, nuevo};
};
})();
