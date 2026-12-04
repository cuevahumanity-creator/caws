'use strict';
C.seedGestion = (d = C.db.data) => {
 if (!d || d.gestion_v >= 2) return d;
 let s = 20261109; const R = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; const RI = (a, b) => a + Math.floor(R() * (b - a + 1)); const PK = a => a[Math.floor(R() * a.length)];
 const T = C.today(), add = C.addDays, E = d.explotacion ||= {};
 const set = (o, k, v) => { if (o[k] === undefined || o[k] === null || o[k] === '') o[k] = v; };

 set(E, 'rega_demo', 'ES391000000731'); set(E, 'nif_demo', '00000000T (DEMO)'); set(E, 'direccion_demo', 'Barrio (DEMO), 39638 Villafufre, Cantabria'); set(E, 'tel_demo', '600 000 000 (DEMO)');
 set(E, 'veterinario_demo', 'Vet. explotación · col. 39/0000 (DEMO)');
 const REGA = E.rega || E.rega_demo;
 const A = d.animales || []; const vacas = A.filter(a => a.categoria === 'Vaca').sort((a, b) => a.fnac.localeCompare(b.fnac));

 A.forEach((a, i) => {
  if (a.crotal) { set(a, 'f_ident', add(a.fnac, RI(3, 18))); set(a, 'pasaporte', {numero: 'DI-39-' + a.crotal.slice(-8), emision: add(a.fnac, RI(22, 40)), autoridad: 'Gobierno de Cantabria (DEMO)', estado: 'En explotación', demo: true}); }
  if (!a.madre && a.categoria !== 'Toro reproductor') { const cand = vacas.filter(v => v !== a && C.daysBetween(v.fnac, a.fnac) > 760); if (cand.length) a.madre = PK(cand).crotal; else if (a.categoria === 'Vaca') a.madre = 'ES03390' + String(RI(1e6, 9e6)).padStart(7, '0'); }
  set(a, 'padre', a.categoria === 'Toro reproductor' ? '—' : PK(['Monta · toro de la explotación', 'IA · Limusina (catálogo DEMO)', 'Monta · toro de la explotación']));
 });
 const prados = (d.zonas || []).filter(z => z.tipo === 'Prado / pasto');
 const mkHist = (id, crotal, o) => ({id, crotal, eid_lf: '724' + crotal.slice(2), tipo_eid: 'Crotal electrónico', epc_uhf: ('E28030' + id.replace(/\W/g, '').toUpperCase()).padEnd(24, '0').slice(0, 24), soporte_uhf: '', origen: 'Nacido en la explotación', calif: 'Saneada', aptitud: 'Carne', zona: 'zon_otros', pos: null, demo: true, ...o});

 const v = i => vacas[i % Math.max(1, vacas.length)] || {};
 const hist = [
  mkHist('ani_h1', 'ES033910045901', {nombre: 'Becerro (vendido)', fnac: add(T, -125), sexo: 'M', raza: 'Limusina', madre: v(3).crotal, categoria: 'Ternero/a (<6 m)', f_alta: add(T, -125), f_ident: add(T, -118), estado: 'baja', baja: {tipo: 'Venta a otra explotación', fecha: add(T, -62), destino: 'ES390870001234 · Cebadero La Vega (DEMO)', guia: 'gui_d1'}}),
  mkHist('ani_h2', 'ES033910012345', {nombre: 'Brava', fnac: add(T, -3300), sexo: 'H', raza: 'Asturiana de los Valles', madre: 'ES033900765432', categoria: 'Vaca', f_alta: add(T, -3300), f_ident: add(T, -3290), estado: 'baja', baja: {tipo: 'Muerte en explotación', fecha: add(T, -45), destino: 'Gestor SANDACH (DEMO)', causa: 'Neumonía aguda · retirada SANDACH · muestra EET tomada (>48 m)'}}),
  mkHist('ani_h3', 'ES033910023456', {nombre: 'Rosaura', fnac: add(T, -4700), sexo: 'H', raza: 'Tudanca', madre: 'ES033900876543', categoria: 'Vaca', f_alta: add(T, -4700), f_ident: add(T, -4690), estado: 'baja', baja: {tipo: 'Salida a matadero', motivo: 'Desvieje (vacía, 13 años)', fecha: add(T, -20), destino: 'ES39MAT000001 · Matadero comarcal (DEMO)', guia: 'gui_d2'}}),
  mkHist('ani_h4', 'ES033910045902', {nombre: 'Ternera (vendida)', fnac: add(T, -95), sexo: 'H', raza: 'Cruzada', madre: v(5).crotal, categoria: 'Ternero/a (<6 m)', f_alta: add(T, -95), f_ident: add(T, -88), estado: 'baja', baja: {tipo: 'Venta a otra explotación', fecha: add(T, -10), destino: 'ES390590004321 · Explotación recría Penagos (DEMO)', guia: 'gui_d3'}}),
 ];
 const z0 = prados[0] || (d.zonas || [])[0];
 const compra = mkHist('ani_e1', 'ES023300456789', {nombre: 'Lumbrera', fnac: add(T, -540), sexo: 'H', raza: 'Asturiana de los Valles', madre: 'ES023300111222', categoria: 'Novilla (12-24 m)', origen: 'Entrada por compra', rega_origen: 'ES330250009876', f_alta: add(T, -35), f_ident: add(T, -530),
  estado: 'activa', estado_rep: 'Vacía', lote: 'otros', zona: 'zon_otros', pos: null, hdg: 0, act: .6, peso: 390, cc: 3, cuarentena: {desde: add(T, -35), hasta: add(T, -7), motivo: 'Procedente de otra CA (medida DNC 28 d)'}, ultima_lectura: {t: new Date(Date.now() - 6 * 864e5).toISOString(), por: 'Lector de la manga'},
  pasaporte: {numero: 'DI-33-00456789', emision: add(T, -500), autoridad: 'Principado de Asturias (DEMO)', estado: 'En explotación', demo: true}});
 [...hist, compra].forEach(h => { if (!A.some(a => a.id === h.id)) A.push(h); });

 const tr = {nombre: 'Transportes Pas (DEMO)', autorizacion: 'ES39T000123 (DEMO)', matricula: '0000-DMO'};
 const G = d.guias ||= [];
 const g = (o) => { if (!G.some(x => x.id === o.id)) G.push({demo: true, sentido: 'salida', rega_origen: REGA, titular_origen: E.titular, transportista: tr, ...o}); };
 g({id: 'gui_d1', numero: 'DEMO-39-2026-000101', estado: 'Recibida', fecha_emision: add(T, -63), fecha_salida: add(T, -62), rega_destino: 'ES390870001234', titular_destino: 'Cebadero La Vega (DEMO)', destino_tipo: 'Explotación', motivo: 'Cebo', animales: ['ani_h1'], crotales: ['ES033910045901'],
  embarque: {t: add(T, -62) + 'T08:10:00.000Z', lector: 'r1_manga', leidos: ['724033910045901'], ok: true}, recepcion: {fecha: add(T, -62), por: 'Titular destino (DEMO)', conformes: 1, incidencias: '', justificante: 'REC-DEMO-0101'}});
 g({id: 'gui_d2', numero: 'DEMO-39-2026-000117', estado: 'Recibida', fecha_emision: add(T, -21), fecha_salida: add(T, -20), rega_destino: 'ES39MAT000001', titular_destino: 'Matadero comarcal (DEMO)', destino_tipo: 'Matadero', motivo: 'Sacrificio', animales: ['ani_h3'], crotales: ['ES033910023456'],
  embarque: {t: add(T, -20) + 'T07:40:00.000Z', lector: 'r1_manga', leidos: ['724033910023456'], ok: true}, recepcion: {fecha: add(T, -20), por: 'Matadero (DEMO)', conformes: 1, incidencias: '', justificante: 'MAT-DEMO-7781'}});
 g({id: 'gui_d3', numero: 'DEMO-39-2026-000124', estado: 'Emitida', fecha_emision: add(T, -11), fecha_salida: add(T, -10), rega_destino: 'ES390590004321', titular_destino: 'Explotación recría Penagos (DEMO)', destino_tipo: 'Explotación', motivo: 'Vida', animales: ['ani_h4'], crotales: ['ES033910045902'],
  embarque: {t: add(T, -10) + 'T09:05:00.000Z', lector: 'r1_manga', leidos: ['724033910045902'], ok: true}});
 g({id: 'gui_d4', numero: 'DEMO-33-2026-004410', sentido: 'entrada', estado: 'Recibida', fecha_emision: add(T, -36), fecha_salida: add(T, -35), rega_origen: 'ES330250009876', titular_origen: 'Ganadería Valle (Asturias, DEMO)', rega_destino: REGA, titular_destino: E.titular, destino_tipo: 'Explotación', motivo: 'Vida', animales: ['ani_e1'], crotales: ['ES023300456789'],
  cert_sanitario: {numero: 'CSO-33-DEMO-5521', emision: add(T, -37)}, recepcion: {fecha: add(T, -35), por: E.titular || 'Titular', conformes: 1, incidencias: 'Cuarentena 28 d (DNC) aplicada', justificante: 'Entrada comunicada (DEMO)', leidos: ['724023300456789']}});

 const RX = d.recetas ||= [];
 (d.tratamientos || []).forEach(t => { if (t.receta && !RX.some(r => r.numero === t.receta)) RX.push({id: 'rx_' + t.id, numero: t.receta, fecha: t.fecha, tipo: t.antimicrobiano ? 'Antimicrobiano' : 'General', veterinario: t.prescriptor || 'Veterinario/a de explotación', colegiado: '39/0000 (DEMO)',
  medicamento: t.medicamento, cantidad: t.dosis, animales: [t.animal], diagnostico: t.motivo, dispensada: true, tratamientos: [t.id], demo: true}); });
 if (!RX.some(r => r.id === 'rx_cron')) RX.push({id: 'rx_cron', numero: 'RX-2026-10-0350', fecha: add(T, -40), tipo: 'Tratamiento de rebaño', veterinario: 'Veterinario/a de explotación', colegiado: '39/0000 (DEMO)', medicamento: 'Ivermectina 1% pour-on (desparasitación de otoño)', cantidad: '5 L', animales: [], diagnostico: 'Parásitos externos e internos tras la bajada del puerto (rebaño)', dispensada: true, demo: true},
  {id: 'rx_cad', numero: 'RX-2026-10-0391', fecha: add(T, -12), tipo: 'Antimicrobiano', veterinario: 'Veterinario/a de explotación', colegiado: '39/0000 (DEMO)', medicamento: 'Florfenicol 300 mg/ml', cantidad: '1 vial 100 ml', animales: [A.filter(a => a.categoria?.startsWith('Ternero') && a.crotal && a.estado !== 'baja')[5]?.id].filter(Boolean), diagnostico: 'Neumonía de ternero (no administrado: mejoró sin tratamiento)', dispensada: false, demo: true});

 const B = d.botiquin ||= [];
 [['med_1', 'Florfenicol 300 mg/ml inyectable', 'Florfenicol', 'vial 100 ml', 2, 'FF2609', 210, 30, true],
  ['med_2', 'Meloxicam 20 mg/ml inyectable', 'Meloxicam', 'vial 100 ml', 1, 'MX2504', 95, 15, false],
  ['med_3', 'Ivermectina 1% pour-on', 'Ivermectina', 'L', 2, 'IV2410', -5, 28, false],
  ['med_4', 'Oxitetraciclina LA 200 mg/ml', 'Oxitetraciclina', 'vial 100 ml', 3, 'OX2611A', 240, 28, true],
  ['med_5', 'Vacuna lengua azul BTV-4/8', 'Virus inactivado', 'dosis', 30, 'BT26-77', 60, 0, false],
  ['med_6', 'Bolo de magnesio (tetania de los pastos)', 'Magnesio', 'bolo', 20, 'MG2601', 400, 0, false],
  ['med_7', 'Vacuna clostridiosis (polivalente)', 'Toxoides de Clostridium', 'dosis', 40, 'CL26-08', 300, 0, false]]
  .forEach(([id, nombre, principio, ud, stock, lote, cad, ec, am]) => { if (!B.some(x => x.id === id)) B.push({id, nombre, principio, ud, stock, lote, caducidad: add(T, cad), espera_carne_d: ec, antimicrobiano: am, proveedor: 'Distribuidor autorizado (DEMO)', demo: true}); });

 const madresP = A.filter(a => a.estado !== 'baja' && a.categoria === 'Vaca' && a.estado_rep === 'Gestante' && a.ultimo_parto && a.lote === 'otros');
 let hn = 0; const destete = (gid, n, dias, sexo, motivo) => { const ids = [], crs = [], pesos = []; for (let k = 0; k < n && hn < madresP.length; k++) { const m = madresP[hn++]; const fn = m.ultimo_parto, f = add(T, -dias), edad = C.daysBetween(fn, f), sx = sexo || (R() < .55 ? 'M' : 'H');
   const cr = 'ES0339100' + String(47000 + hn).padStart(5, '0'), id = 'ani_d' + hn, peso = Math.round(40 + edad * (sx === 'M' ? 1.12 : 1.0) + RI(-15, 15));
   if (!A.some(a => a.id === id)) A.push(mkHist(id, cr, {nombre: (sx === 'M' ? 'Ternero' : 'Ternera') + ' de ' + m.nombre, fnac: fn, sexo: sx, raza: m.raza === 'Limusina' ? 'Limusina' : 'Cruzada', madre: m.crotal, padre: 'Monta · toro de la explotación', categoria: 'Ternero/a (<6 m)', f_alta: fn, f_ident: add(fn, RI(3, 15)), peso,
    estado: 'baja', baja: {tipo: 'Venta a otra explotación', motivo: motivo === 'Vida' ? 'Venta para vida (recría)' : 'Destete · venta a cebadero', fecha: f, destino: motivo === 'Vida' ? 'ES390590004321 · Explotación recría Penagos (DEMO)' : 'ES390870001234 · Cebadero La Vega (DEMO)', guia: gid, peso, edad_dias: edad}}));
   ids.push(id); crs.push(cr); pesos.push(peso); } return {ids, crs, pesos}; };
 const L5 = destete('gui_d5', 24, 34, null, 'Cebo'), L6 = destete('gui_d6', 22, 18, null, 'Cebo'), L7 = destete('gui_d7', 6, 15, 'H', 'Vida');
 [['gui_d5', 'DEMO-39-2026-000131', 34, L5, 'ES390870001234', 'Cebadero La Vega (DEMO)', 'Cebo'], ['gui_d6', 'DEMO-39-2026-000139', 18, L6, 'ES390870001234', 'Cebadero La Vega (DEMO)', 'Cebo'], ['gui_d7', 'DEMO-39-2026-000141', 15, L7, 'ES390590004321', 'Explotación recría Penagos (DEMO)', 'Vida']]
  .forEach(([id, numero, dd, Lx, rega, tit, motivo]) => { if (Lx.ids.length) g({id, numero, estado: 'Recibida', fecha_emision: add(T, -dd - 1), fecha_salida: add(T, -dd), rega_destino: rega, titular_destino: tit, destino_tipo: 'Explotación', motivo, animales: Lx.ids, crotales: Lx.crs, pesos: Lx.pesos,
   embarque: {t: add(T, -dd) + 'T08:00:00.000Z', lector: 'r1_manga', leidos: Lx.crs.map(c => '724' + c.slice(2)), ok: true}, recepcion: {fecha: add(T, -dd), por: 'Titular destino (DEMO)', conformes: Lx.ids.length, incidencias: '', justificante: 'REC-DEMO-' + numero.slice(-4)}}); });

 const fmt = f => f ? f.slice(8, 10) + '/' + f.slice(5, 7) + '/' + f.slice(0, 4) : '';
 const act = A.filter(a => a.estado !== 'baja' && a.crotal); const terneros = act.filter(a => a.categoria.startsWith('Ternero')); const nov = act.filter(a => a.categoria.startsWith('Novilla') && a.id !== 'ani_e1');
 const omit = terneros[terneros.length - 1]?.id;
 const rows = [['CODIGO_IDENTIFICACION', 'FECHA_NACIMIENTO', 'SEXO', 'RAZA', 'CODIGO_MADRE', 'FECHA_ALTA', 'SITUACION']];
 act.forEach(a => { if (a.id === omit) return; let sexo = a.sexo, fn = a.fnac, madre = a.madre || '';
  if (a.id === terneros[0]?.id) sexo = a.sexo === 'H' ? 'M' : 'H'; if (a.id === nov[0]?.id) fn = add(a.fnac, -31); if (a.id === nov[1]?.id) madre = 'ES033900999999';
  rows.push([a.crotal, fmt(fn), sexo, (a.raza || '').toUpperCase(), madre, fmt(a.f_alta), 'ALTA']); });
 rows.push(['ES033910045902', fmt(add(T, -95)), 'H', 'CRUZADA', v(5).crotal || '', fmt(add(T, -95)), 'ALTA']);
 rows.push(['ES033908887776', fmt(add(T, -1900)), 'H', 'LIMUSINA', '', fmt(add(T, -1900)), 'ALTA']);
 d.conciliacion ||= {cfg: {sep: ';', fecha: 'DD/MM/AAAA', cols: {crotal: 'CODIGO_IDENTIFICACION', fnac: 'FECHA_NACIMIENTO', sexo: 'SEXO', raza: 'RAZA', madre: 'CODIGO_MADRE', f_alta: 'FECHA_ALTA', situacion: 'SITUACION'}}, historial: []};
 d.conciliacion.csv_demo = rows.map(r => r.join(';')).join('\r\n');

 d.plan_sanitario ||= {demo: true, fecha: add(T, -120), revision: add(T, 245), veterinario: E.veterinario || E.veterinario_demo,
  programas: [{enfermedad: 'Tuberculosis / brucelosis / leucosis', accion: 'Saneamiento oficial anual', frecuencia: 'Anual', responsable: 'Veterinario habilitado'},
   {enfermedad: 'IBR', accion: 'Vacuna marcada gE- (vacas y novillas)', frecuencia: 'Semestral', responsable: 'Veterinario de explotación'},
   {enfermedad: 'Lengua azul BTV-4/8', accion: 'Vacunación (campaña financiada)', frecuencia: 'Anual', responsable: 'Veterinario de explotación'},
   {enfermedad: 'Neumonías de terneros', accion: 'Vacunación respiratoria de terneros, cuadra ventilada y sin corrientes; aislar y tratar con receta', frecuencia: 'Otoño-invierno', responsable: 'Ganadero + veterinario'},
   {enfermedad: 'Tetania de los pastos (hipomagnesemia)', accion: 'Corrector con magnesio a las vacas con cría en primavera y otoño (hierba joven)', frecuencia: 'Estacional', responsable: 'Ganadero'},
   {enfermedad: 'Clostridiosis', accion: 'Vacuna polivalente a terneros y novillas', frecuencia: 'Anual', responsable: 'Veterinario de explotación'},
   {enfermedad: 'Parásitos', accion: 'Coprológico en primavera/otoño; tratar según resultado', frecuencia: 'Semestral', responsable: 'Veterinario de explotación'},
   {enfermedad: 'Diarreas neonatales', accion: 'Encalostrado ≤6 h (4 L) y vacuna a madres', frecuencia: 'Por parto', responsable: 'Ganadero'}],
  bioseguridad: [{m: 'Vado o arco de desinfección en el acceso de vehículos', ok: true}, {m: 'Zona limpia/sucia señalizada; carga de animales y cadáveres fuera del perímetro', ok: true}, {m: 'Cuarentena de 28 días para entradas (medida DNC)', ok: true},
   {m: 'Registro de visitas y vehículos (anexo V punto 11)', ok: true}, {m: 'Control de roedores e insectos (desinsectación DNC)', ok: true}, {m: 'Contenedor de cadáveres estanco y accesible al camión', ok: false}, {m: 'Calzas/botas y ropa para visitas', ok: true}, {m: 'Agua de bebida analizada (anual)', ok: false}]};

 d.bienestar_eval ||= [{id: 'bie_1', fecha: add(T, -180), evaluador: 'Veterinario/a de explotación', cojeras_pct: 8, cc_baja_pct: 6, lesiones_pct: 5, suciedad_pct: 12, distocias_pct: 4, mortalidad_terneros_pct: 4, agua_ok: true, cama_ok: true, demo: true},
  {id: 'bie_2', fecha: add(T, -30), evaluador: 'Veterinario/a de explotación', cojeras_pct: 6, cc_baja_pct: 5, lesiones_pct: 4, suciedad_pct: 10, distocias_pct: 3, mortalidad_terneros_pct: 0, agua_ok: true, cama_ok: true, demo: true}];

 const V = d.visitas ||= [];
 [['vis_d1', -18, 'Camión de ganado (DEMO)', 'Carga de terneros al destete para el cebadero', '0000-GAN', 'Camión de ganado', true, false, 'Cargadero (zona sucia)'],
  ['vis_d2', -6, 'Veterinario/a de explotación', 'Revisión puerperio + receta', '0000-VET', 'Turismo', true, true, 'Zona limpia'],
  ['vis_d3', -9, 'Camión de pienso (DEMO)', 'Descarga 2 t de pienso de arranque', '0000-PNS', 'Camión pienso', true, false, 'Zona sucia'],
  ['vis_d4', -45, 'Recogida de cadáveres (DEMO)', 'Retirada SANDACH', '0000-SDC', 'Camión SANDACH', false, false, 'Perímetro'],
  ['vis_d5', -12, 'Tratante de ganado (DEMO)', 'Valoración de recría', '0000-TRT', 'Todoterreno', true, true, 'Zona limpia']]
  .forEach(([id, dd, nombre, motivo, vehiculo, tipo_vehiculo, des, contacto, zona]) => { if (!V.some(x => x.id === id)) V.push({id, fecha: add(T, dd), nombre, motivo, vehiculo, tipo_vehiculo, desinfeccion: des, contacto_animales: contacto, zona, otra_explotacion_72h: id === 'vis_d5', demo: true}); });
 d.gestion_v = 2; d.demo_gestion = true;
 return d;
};
