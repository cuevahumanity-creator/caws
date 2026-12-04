'use strict';
(() => {
const D = () => C.db.data;
const opt = (col, lbl = 'nombre') => () => (D()[col] || []).map(x => [x.id, x[lbl] || x.id]);
const zonasOpt = () => (D().zonas || []).map(z => [z.id, z.nombre]);


C.validCrotal = v => /^ES\d{12}$/.test(String(v).replace(/\s/g, '')) ? null : 'Formato ES + 12 dígitos (p.ej. ES031234567890)';

C.validEID = v => /^724\d{12}$/.test(String(v).replace(/\s/g, '')) ? null : 'ISO 11784: 724 + 12 dígitos (15 cifras)';
C.validREGA = v => /^ES\d{12}$/.test(String(v).replace(/\s/g, '')) ? null : 'Código REGA: ES + 12 dígitos';
C.validEPC = v => /^[0-9A-F]{24}$/i.test(v) ? null : 'EPC de 96 bits en hexadecimal (24 caracteres)';

C.RAZAS = ['Limusina','Asturiana de los Valles','Parda de Montaña','Pirenaica','Tudanca','Monchina','Asturiana de la Montaña','Charolesa','Rubia Gallega',"Blonde d'Aquitaine",'Cruzada'];
C.CATEG = ['Ternero/a (<6 m)','Añojo/a (6-12 m)','Novilla (12-24 m)','Vaca','Toro reproductor','Buey/Cebo'];
C.ESTADO_REP = ['Vacía','Cubierta','Inseminada','Gestante','Parida (puerperio)','Desvieje'];

C.SCHEMAS = {
 animales: { t: 'Bovino', tp: 'Bovinos', ic: '🐄', fields: [
  {sec: 'Identificación oficial (RD 787/2023 · Reg. (UE) 2019/2035)'},
  {k:'crotal', t:'Código de identificación', req:1, validate:C.validCrotal, ph:'ES031234567890', help:'Doble crotal: uno convencional + uno electrónico (LF ISO 11784/11785). El clip CUEVA se engancha sobre el crotal (no es identificación oficial)'},
  {k:'eid_lf', t:'Identificador electrónico LF (oficial)', validate:C.validEID, ph:'724031234567890', help:'134,2 kHz HDX/FDX-B · lectura <1 m (mangas, control de paso)'},
  {k:'tipo_eid', t:'Soporte electrónico', type:'select', opts:['Crotal electrónico','Bolo ruminal','Inyectable (no bovino)'], def:'Crotal electrónico'},
  {k:'epc_uhf', t:'EPC identificador UHF de manejo (CUEVA)', validate:C.validEPC, help:'Opcional: identificador UHF pasivo para la lectura a distancia del dron o el robot (evolución) · NO es medio oficial · no añadir 3er crotal (art. 15.3 RD 787/2023)'},
  {k:'soporte_uhf', t:'Soporte UHF', type:'select', opts:['Ninguno','Collar pasivo','Crotal LF+UHF homologado (si Cantabria lo autoriza)'], def:'Ninguno'},
  {k:'nombre', t:'Nombre / apodo'},
  {k:'fnac', t:'Fecha de nacimiento', type:'date', req:1},
  {k:'sexo', t:'Sexo', type:'select', opts:[['H','Hembra'],['M','Macho']], req:1},
  {k:'raza', t:'Raza', type:'select', opts:C.RAZAS, req:1},
  {k:'madre', t:'Crotal madre', ph:'ES…'}, {k:'padre', t:'Padre / semental / dosis IA'},
  {k:'origen', t:'Origen', type:'select', opts:['Nacido en la explotación','Entrada por compra','Entrada por traslado'], def:'Nacido en la explotación'},
  {k:'rega_origen', t:'REGA origen (si entrada)', ph:'ES…'},
  {k:'f_alta', t:'Fecha de alta en explotación', type:'date', def:C.today},
  {sec: 'Manejo'},
  {k:'categoria', t:'Categoría', type:'select', opts:C.CATEG},
  {k:'estado_rep', t:'Estado reproductivo', type:'select', opts:C.ESTADO_REP},
  {k:'aptitud', t:'Aptitud', type:'select', opts:['Carne','Recría','Mixta'], def:'Carne'},
  {k:'zona', t:'Zona actual', type:'select', opts:zonasOpt}, {k:'lote', t:'Lote', type:'select', opts:()=>Object.values(C.LOTES||{}).map(l=>[l.id,l.nombre])},
  {k:'peso', t:'Peso (kg)', type:'number'}, {k:'cc', t:'Condición corporal (1-5)', type:'number', step:'0.25'},
  {k:'calif', t:'Calificación sanitaria individual', type:'select', opts:['Saneada','Pendiente prueba','Positiva / reaccionante','Inmovilizada'], def:'Saneada'},
  {k:'obs', t:'Observaciones', type:'textarea', w:1},
 ], cols: [
  {k:'crotal', t:'Crotal', f:x=>`<span class="mono">${C.esc(x.crotal)}</span>`},
  {k:'nombre', t:'Nombre'}, {k:'raza', t:'Raza'}, {k:'sexo', t:'S'},
  {k:'fnac', t:'Edad', s:x=>x.fnac, f:x=>C.edad(x.fnac)},
  {k:'categoria', t:'Categoría'}, {k:'estado_rep', t:'Estado', f:x=>`<span class="tag ${x.estado_rep==='Gestante'?'v':x.estado_rep==='Parida (puerperio)'?'ok':''}">${C.esc(x.estado_rep||'—')}</span>`},
  {k:'zona', t:'Zona', f:x=>C.esc(C.db.get('zonas', x.zona)?.nombre || '—')},
  {k:'ultima_lectura', t:'Última lectura', f:x=>x.ultima_lectura ? `${C.ago(x.ultima_lectura.t)} · <span class="muted">${C.esc(x.ultima_lectura.por)}</span>` : '—'},
  {k:'calif', t:'Sanidad', f:x=>`<span class="tag ${x.calif==='Saneada'?'ok':'w'}">${C.esc(x.calif)}</span>`},
 ]},
 zonas: { t: 'Zona', tp: 'Zonas', ic: '🗺', fields: [
  {k:'nombre', t:'Nombre', req:1},
  {k:'tipo', t:'Tipo', type:'select', req:1, opts:['Prado / pasto','Establo / nave','Manga / embarcadero','Abrevadero','Comedero / henil','Zona de exclusión','Base dron / dock','Estercolero / fosa','Camino interior','Zona de cuarentena','Enfermería / partos']},
  {k:'refcat', t:'Referencia catastral', ph:'39100A007…'},
  {k:'sigpac', t:'Recinto SIGPAC', ph:'39:100:0:0:7:133:1'},
  {k:'uso_sigpac', t:'Uso SIGPAC', type:'select', opts:['PS Pastizal','PR Pasto arbustivo','PA Pasto con arbolado','TA Tierra arable','IM Improductivo','ED Edificaciones','CA Viales']},
  {k:'sup_m2', t:'Superficie (m²)', type:'number'},
  {k:'cap_ugm', t:'Capacidad (UGM)', type:'number', step:'0.1', help:'Ecorrégimen pastoreo extensivo: carga mínima/máxima en UGM/ha según región PAC'},
  {k:'dias_descanso', t:'Días de descanso objetivo (rotación)', type:'number', def:28},
  {k:'cota', t:'Cota media (m)', type:'number'},
  {k:'geocerca', t:'Geocerca activa', type:'check', def:true, lbl:'Alertar si un animal sale de la zona'},
  {k:'obs', t:'Observaciones', type:'textarea', w:1},
 ], cols: [
  {k:'nombre', t:'Zona'}, {k:'tipo', t:'Tipo'}, {k:'refcat', t:'Ref. catastral', f:x=>`<span class="mono">${C.esc(x.refcat||'')}</span>`},
  {k:'sup_m2', t:'Superficie', n:1, f:x=>x.sup_m2?C.fmt(x.sup_m2/1e4,2)+' ha':'—'}, {k:'cap_ugm', t:'Cap. UGM', n:1},
  {k:'ocup', t:'Animales', n:1, f:x=>C.db.col('animales').filter(a=>a.zona===x.id&&a.estado!=='baja').length},
  {k:'biomasa', t:'Pasto', f:x=>x.biomasa!=null?`<div class="bar" style="width:80px"><i style="width:${x.biomasa}%;background:${x.biomasa<35?'var(--bad)':x.biomasa<60?'var(--warn)':'var(--ok)'}"></i></div>`:'—'},
  {k:'cota', t:'Cota', n:1, f:x=>x.cota?C.fmt(x.cota)+' m':'—'},
 ]},
 operarios: { t: 'Operario', tp: 'Operarios', ic: '👷', fields: [
  {k:'nombre', t:'Nombre y apellidos', req:1}, {k:'dni', t:'NIF/NIE', help:'Dato personal (RGPD): acceso restringido'},
  {k:'rol', t:'Rol', type:'select', req:1, opts:['Titular','Encargado','Ganadero / vaquero','Veterinario de explotación','Piloto UAS','Técnico CUEVA','Administrativo','Inseminador','Transportista']},
  {k:'tel', t:'Teléfono'}, {k:'email', t:'Email'},
  {k:'cert_bienestar', t:'Formación bienestar animal', type:'check', lbl:'Curso acreditado (RD 1053/2022 / transporte)'},
  {k:'cert_uas', t:'Certificado piloto UAS', type:'select', opts:['—','A1/A3','A2','STS (teórico)','Específica (SORA)']},
  {k:'cert_fito', t:'Carné manipulador biocidas/fitos', type:'check'},
  {k:'turno', t:'Turno', type:'select', opts:['Mañana','Tarde','Noche / guardia','Partido']},
  {k:'permisos', t:'Permisos en CUEVA', type:'multi', opts:['Lectura','Animales','Sanidad','Trámites (firma)','Dron (teleoperación)','ERP','CRM','Administración']},
 ], cols: [
  {k:'nombre', t:'Nombre'}, {k:'rol', t:'Rol'}, {k:'tel', t:'Teléfono'}, {k:'turno', t:'Turno'},
  {k:'cert_uas', t:'UAS'}, {k:'permisos', t:'Permisos', f:x=>(x.permisos||[]).map(p=>`<span class="tag">${C.esc(p)}</span>`).join(' ')},
 ]},
 maquinaria: { t: 'Máquina', tp: 'Máquinas', ic: '🚜', fields: [
  {k:'nombre', t:'Denominación', req:1},
  {k:'tipo', t:'Tipo', type:'select', opts:['Tractor','Remolque / carro unifeed','Segadora / rotoempacadora','Encintadora','Remolque ganadero','Quad / UTV','Desbrozadora','Generador','Bomba / cuba purín','Báscula','Manga de manejo']},
  {k:'marca', t:'Marca / modelo'}, {k:'matricula', t:'Matrícula / nº ROMA'}, {k:'serie', t:'Nº serie / bastidor'},
  {k:'anio', t:'Año', type:'number'}, {k:'horas', t:'Horas de uso', type:'number'},
  {k:'itv', t:'Próxima ITV/inspección', type:'date'}, {k:'mant', t:'Próximo mantenimiento', type:'date'},
  {k:'seguro', t:'Póliza seguro'}, {k:'valor', t:'Valor contable', type:'number', help:'Contabilidad propia: se suma en «Cuentas»'},
  {k:'neurona', t:'Neurona instalada', type:'select', opts:opt('neuronas')},
 ], cols: [
  {k:'nombre', t:'Máquina'}, {k:'tipo', t:'Tipo'}, {k:'marca', t:'Marca'}, {k:'horas', t:'Horas', n:1},
  {k:'itv', t:'ITV', f:x=>C.dueTag(x.itv)}, {k:'mant', t:'Mantenimiento', f:x=>C.dueTag(x.mant)},
 ]},
 neuronas: { t: 'Nodo de campo', tp: 'Nodos de campo', ic: '🧠', fields: [
  {k:'nombre', t:'Nombre', req:1}, {k:'serie', t:'Nº serie'},
  {k:'funcion', t:'Función', type:'select', req:1, opts:['Neurona Órbita (pasarela LoRaWAN)','Neurona Titán (punto de lectura)','Sensor de portera','Abrevadero (sonda de nivel)','Estación meteo','Báscula de paso','Nodo dron (a bordo)','Nodo robot (a bordo)','Cámara / visión','Sensor ambiental nave (NH₃, T, HR)']},
  {k:'zona', t:'Ubicación (zona)', type:'select', opts:zonasOpt},
  {k:'lat', t:'Latitud', type:'number', step:'any'}, {k:'lon', t:'Longitud', type:'number', step:'any'},
  {k:'alim', t:'Alimentación', type:'select', opts:['Red 230 V','Solar + batería estacionaria','PoE','A bordo (dron/robot)'], def:'Solar + batería estacionaria'},
  {k:'enlace', t:'Enlace', type:'select', opts:['LoRaWAN 868','Wi-Fi','LTE-M / NB-IoT','Ethernet','Malla Wi-Fi HaLow','4G/5G'], def:'LoRaWAN 868'},
  {k:'fw', t:'Software', def:'al día'}, {k:'mqtt', t:'Tópico MQTT', ph:'cueva/villafufre/nrn/…'},
 ], cols: [
  {k:'nombre', t:'Nodo'}, {k:'funcion', t:'Función'}, {k:'zona', t:'Zona', f:x=>C.esc(C.db.get('zonas', x.zona)?.nombre||'—')},
  {k:'enlace', t:'Enlace'}, {k:'alim', t:'Alim.'},
  {k:'estado', t:'Estado', f:x=>C.onlineTag(x)}, {k:'bat', t:'Energía', n:1, f:x=>x.bat!=null?x.bat+' %':'—'}, {k:'fw', t:'Software', f:x=>C.esc(x.fw)},
 ]},
 lectores: { t: 'Lector', tp: 'Lectores', ic: '📡', fields: [
  {k:'nombre', t:'Nombre', req:1}, {k:'serie', t:'Nº serie'},
  {k:'banda', t:'Tecnología', type:'select', req:1, opts:['LF 134,2 kHz (ISO 11784/5 · oficial)','UHF 865-868 MHz (ISO 18000-63)','Dual LF + UHF'], def:'Dual LF + UHF'},
  {k:'potencia', t:'Potencia UHF (W ERP)', type:'number', step:'0.1', def:2, help:'Máx. legal UE 2 W ERP (EN 302 208)'},
  {k:'antenas', t:'Nº antenas', type:'number', def:2},
  {k:'neurona', t:'Nodo asociado', type:'select', opts:opt('neuronas')},
  {k:'montaje', t:'Montaje', type:'select', opts:['Control de paso (portilla)','Manga','Abrevadero','Dron (antena orientable)','Robot terrestre','Portátil'], def:'Control de paso (portilla)'},
 ], cols: [
  {k:'nombre', t:'Lector'}, {k:'banda', t:'Tecnología'}, {k:'montaje', t:'Montaje'},
  {k:'neurona', t:'Nodo', f:x=>C.esc(C.db.get('neuronas', x.neurona)?.nombre||'—')}, {k:'lecturas', t:'Lecturas 24 h', n:1},
 ]},
 pasos: { t: 'Control de paso', tp: 'Controles de paso', ic: '🚧', fields: [
  {k:'nombre', t:'Nombre', req:1},
  {k:'desde', t:'Zona A', type:'select', opts:zonasOpt, req:1}, {k:'hacia', t:'Zona B', type:'select', opts:zonasOpt, req:1},
  {k:'lector', t:'Lector', type:'select', opts:opt('lectores')}, {k:'neurona', t:'Nodo de campo', type:'select', opts:opt('neuronas')},
  {k:'lat', t:'Latitud', type:'number', step:'any'}, {k:'lon', t:'Longitud', type:'number', step:'any'},
  {k:'tipo', t:'Tipo', type:'select', opts:['Pasillo de lectura (1 animal)','Portilla abierta','Portilla motorizada (selección)','Manga con báscula'], def:'Pasillo de lectura (1 animal)'},
  {k:'direccion', t:'Detección de sentido', type:'check', def:true, lbl:'Doble antena: sentido A→B / B→A'},
  {k:'camara', t:'Cámara de verificación', type:'check', lbl:'Foto en cada lectura (conteo IA y anti-fraude)'},
 ], cols: [
  {k:'nombre', t:'Paso'}, {k:'desde', t:'A', f:x=>C.esc(C.db.get('zonas', x.desde)?.nombre||'—')}, {k:'hacia', t:'B', f:x=>C.esc(C.db.get('zonas', x.hacia)?.nombre||'—')},
  {k:'tipo', t:'Tipo'}, {k:'cruces', t:'Cruces hoy', n:1}, {k:'estado', t:'Estado', f:x=>C.onlineTag(C.db.get('neuronas', x.neurona)||{})},
 ]},
 drones: { t: 'Dron', tp: 'Drones', ic: '🛩', fields: [
  {k:'nombre', t:'Nombre', req:1}, {k:'modelo', t:'Modelo', def:'Pastor aéreo CUEVA'},
  {k:'n_serie', t:'Nº serie'}, {k:'n_operador', t:'Nº operador UAS (AESA)', ph:'ESP…', help:'Visible en el dron y cargado en el Remote ID'},
  {k:'remote_id', t:'Remote ID (DRI)', ph:'Serie del módulo'},
  {k:'categoria', t:'Categoría operacional', type:'select', opts:['Abierta A3 (pruebas VLOS)','Específica · PDRA-G01','Específica · PDRA-G03','Específica (autorización de vuelo)'], def:'Específica (autorización de vuelo)'},
  {k:'autorizacion', t:'Nº autorización AESA'}, {k:'seguro', t:'Póliza RC'}, {k:'seguro_vto', t:'Vencimiento seguro', type:'date'},
  {k:'dock', t:'Base (box)', type:'select', opts:opt('docks')},
  {k:'paracaidas', t:'Paracaídas (M2)', type:'check', def:true, lbl:'ASTM F3322'},
 ], cols: [
  {k:'nombre', t:'Dron'}, {k:'modelo', t:'Modelo'}, {k:'categoria', t:'Categoría'},
  {k:'estado', t:'Estado', f:x=>`<span class="tag ${x.estado==='En vuelo'?'i':x.estado==='En base · cargando'?'w':'ok'}">${C.esc(x.estado||'—')}</span>`},
  {k:'bat', t:'Batería', n:1, f:x=>x.bat!=null?Math.round(x.bat)+' %':'—'}, {k:'horas', t:'Horas vuelo', n:1, f:x=>C.fmt(x.horas,1)},
  {k:'seguro_vto', t:'Seguro', f:x=>C.dueTag(x.seguro_vto)},
 ]},
 robots: { t: 'Robot terrestre', tp: 'Robots terrestres', ic: '🤖', fields: [
  {k:'nombre', t:'Nombre', req:1}, {k:'modelo', t:'Modelo', def:'Corzo CUEVA'},
  {k:'traccion', t:'Tracción', type:'select', opts:['Cuatro ruedas orientables','Oruga de goma','Ruedas 4x4'], def:'Cuatro ruedas orientables'},
  {k:'serie', t:'Nº serie'}, {k:'ce', t:'Declaración CE (Reg. 2023/1230)', type:'check'},
  {k:'dock', t:'Base de carga', type:'select', opts:opt('docks')},
 ], cols: [
  {k:'nombre', t:'Robot'}, {k:'traccion', t:'Tracción'}, {k:'estado', t:'Estado', f:x=>`<span class="tag">${C.esc(x.estado||'En base')}</span>`},
  {k:'bat', t:'Batería', n:1, f:x=>x.bat!=null?Math.round(x.bat)+' %':'—'}, {k:'ce', t:'CE', f:x=>x.ce?'<span class="tag ok">Sí</span>':'<span class="tag w">Pendiente</span>'},
 ]},
 docks: { t: 'Base', tp: 'Bases', ic: '🏠', fields: [
  {k:'nombre', t:'Nombre', req:1}, {k:'tipo', t:'Tipo', type:'select', opts:['Box de atraque con techo que se abre','Garaje con puerta enrollable y carga automática','Base de carga robot','Mixta'], def:'Box de atraque con techo que se abre'},
  {k:'lat', t:'Latitud', type:'number', step:'any'}, {k:'lon', t:'Longitud', type:'number', step:'any'}, {k:'cota', t:'Cota (m)', type:'number'},
  {k:'carga', t:'Sistema de carga', type:'select', opts:['Carga automática al posarse · baterías de relevo','Carga automática al entrar · baterías de relevo','Conector manual'], def:'Carga automática al posarse · baterías de relevo'},
  {k:'meteo', t:'Estación meteo integrada', type:'check', def:true},
  {k:'viento_max', t:'Viento máx. despegue (m/s)', type:'number', def:12},
  {k:'comms', t:'Comunicaciones', type:'select', opts:['LTE + satélite (respaldo)','Fibra + LTE','LTE'], def:'LTE + satélite (respaldo)'},
 ], cols: [
  {k:'nombre', t:'Base'}, {k:'tipo', t:'Tipo'}, {k:'carga', t:'Carga'}, {k:'viento_max', t:'Viento máx.', n:1},
  {k:'estado', t:'Estado', f:x=>`<span class="tag ${x.estado==='Techo abierto'?'w':'ok'}">${C.esc(x.estado||'Cerrada')}</span>`},
 ]},
};

C.edad = f => { if (!f) return '—'; const m = Math.floor(C.daysBetween(f) / 30.44); return m < 24 ? `${m} m` : `${(m / 12).toFixed(1)} a`; };
C.dueTag = d => { if (!d) return '—'; const n = C.daysBetween(C.today(), d); return `<span class="tag ${n < 0 ? 'b' : n < 30 ? 'w' : 'ok'}">${C.d(d)}${n < 0 ? ' · vencido' : n < 30 ? ` · ${n} d` : ''}</span>`; };
C.onlineTag = x => { if (!x || !x.latido) return '<span class="tag m">sin datos</span>'; const m = (Date.now() - new Date(x.latido)) / 6e4; return m < 15 ? '<span class="tag ok">en línea</span>' : m < 120 ? '<span class="tag w">intermitente</span>' : '<span class="tag b">sin conexión</span>'; };
})();
