(function () {
 'use strict';
 if (!window.C) return;
 const C = window.C;
 const G = C.guia = C.guia || {items: []};
 if (!Array.isArray(G.items)) G.items = []; G.items.forEach(x => { if (x && x.ruta) x.ruta = String(x.ruta).replace(/^#/, ''); });
 const clave = x => (x.t || '') + '|' + (x.ruta || '');
 G.add = function (a) { (Array.isArray(a) ? a : [a]).forEach(x => { if (!x || !x.t) return; if (x.ruta) x.ruta = String(x.ruta).replace(/^#/, ''); if (this.items.some(y => clave(y) === clave(x))) return; this.items.push(x); }); return this; };


 const $ = (s, r = document) => r.querySelector(s);
 const esc = s => C.esc ? C.esc(s) : String(s ?? '').replace(/[&<>"']/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[m]));
 const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
 const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
 const modOf = r => String(r || '').replace(/^#/, '').split('/')[0];
 const modOk = r => !r || !!(C.mods && C.mods[modOf(r)]);
 const sleep = ms => new Promise(r => setTimeout(r, ms));
 const ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10.5H9.5L4 20z"/><path d="M10 9.4a2.1 2.1 0 1 1 3 1.9c-.6.3-1 .8-1 1.4"/><path d="M12 14.4h.01"/></svg>';
 const ICO_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';


 const SIN = [
  ['vaca', 'vacas', 'animal', 'animales', 'res', 'reses', 'ternero', 'terneros', 'ternera', 'novilla', 'toro', 'rebano', 'ganado', 'bovino', 'crotal', 'crotales'],
  ['valla', 'vallas', 'cerca', 'cercas', 'cercado', 'linde', 'lindes', 'geocerca', 'geocercas', 'fuera del prado', 'escapado', 'escapada', 'salido'],
  ['localizar', 'localizacion', 'donde esta', 'donde estan', 'posicion', 'gps', 'ubicacion', 'situar'],
  ['clip', 'clips', 'oreja', 'retirar clip', 'quitar clip', 'reacondicionar', 'bateria del clip'],
  ['equipos', 'kit', 'kit de arranque', 'orbita', 'neurona', 'neuronas', 'titan', 'ampliacion', 'ampliaciones', 'modulos', 'pasarela'],
  ['agua', 'bebedero', 'bebederos', 'abrevadero', 'abrevaderos', 'deposito', 'beber', 'charca'],
  ['fiebre', 'temperatura', 'actividad', 'caido', 'caida', 'inmovil', 'cojera', 'salud', 'enfermo', 'enferma', 'enfermedad', 'celo', 'celos', 'parto', 'partos', 'veterinario'],
  ['dron', 'drone', 'pastor aereo', 'volar', 'vuelo', 'aereo'],
  ['robot', 'corzo', 'terrestre', 'conducir'],
  ['mapa', 'plano', 'parcela', 'parcelas', 'finca', 'prado', 'prados', 'catastro', 'ortofoto'],
  ['certificado', 'certificados', 'trazabilidad', 'pastoreo', 'ecologico', 'sello', 'carne'],
  ['aviso', 'avisos', 'alerta', 'alertas', 'alarma', 'alarmas', 'problema', 'incidencia', 'urgente'],
  ['papeles', 'tramite', 'tramites', 'inspeccion', 'sanidad oficial', 'saneamiento', 'guia de movimiento', 'administracion'],
  ['tiempo', 'clima', 'lluvia', 'calor', 'frio', 'helada', 'viento', 'meteo', 'prevision'],
  ['pienso', 'comida', 'alimentacion', 'forraje', 'forrajes', 'silo', 'silos', 'racion', 'raciones', 'hierba', 'pasto', 'heno', 'ensilado'],
  ['dinero', 'cuentas', 'gastos', 'ingresos', 'factura', 'facturas', 'coste', 'costes', 'economia'],
  ['tema', 'oscuro', 'claro', 'colores', 'modo noche'],
  ['buscar', 'busqueda', 'buscador', 'ctrl k', 'encontrar'],
  ['3d', 'tres dimensiones', 'relieve', 'pendiente', 'pendientes', 'cuesta', 'ladera'],
  ['radio', 'cobertura', 'senal', 'antena'],
  ['ronda', 'rondas', 'mision', 'misiones', 'vigilancia', 'patrulla'],
  ['puerta', 'puertas', 'cancilla', 'portilla', 'paso', 'pasos'],
  ['ayuda', 'tutorial', 'empezar', 'primeros pasos', 'como funciona', 'guia'],
  ['camara', 'camaras', 'video', 'directo'],
  ['exportar', 'copia', 'copia de seguridad', 'descargar', 'datos', 'importar', 'restaurar'],
  ['ley', 'leyes', 'normativa', 'norma', 'normas', 'obligacion', 'reglamento'],
  ['trailer', 'presentacion', 'pelicula'],
  ['base', 'box', 'garaje', 'cargar', 'carga'],
 ].map(g => g.map(norm));
 const STOP = new Set('de del la el los las lo y o a al en mi mis tu tus un una unos unas para por con sin que como donde quiero quisiera necesito ver mirar saber hay es esta estan me se le su sus hacer puedo cual cuales cuando'.split(' '));

 const conPalabra = (txt, w) => { if (!w) return false; const i = (' ' + txt + ' ').indexOf(' ' + w); return i >= 0; };
 const raiz = w => w.length > 4 && /es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) ? w.slice(0, -1) : w;
 function expandir(qn) { const extra = new Set(); const pad = ' ' + qn + ' ';
  SIN.forEach(g => { if (g.some(t => pad.includes(' ' + t + ' ') || (t.length > 3 && qn.split(' ').some(w => w.length > 3 && raiz(w) === raiz(t))))) g.forEach(t => extra.add(t)); });
  return extra; }


 const DESC = {
  sala: 'Lo importante de hoy: el tiempo, las cercas, el agua, la salud del rebaño y lo que requiere tu atención.',
  cercas: 'Dónde está cada animal por su clip, quién ha salido de su prado (geocerca virtual), el agua de los bebederos, las porteras y la rotación de prados.',
  salud: 'El clip de cada animal vigila actividad, postura y temperatura de la oreja: animales caídos, actividad baja, celos y partos te llegan como aviso.',
  equipos: 'El kit de arranque (neurona Órbita), las ampliaciones por módulos, el inventario de clips (retirar, reacondicionar, batería) y la cobertura.',
  gis: 'Plano, vista 3D, pendientes y cobertura radio de toda la finca en un solo mapa.',
  clima: 'Tiempo actual, previsión y riesgos de calor o frío para el ganado, con acciones recomendadas.',
  monitor: 'Todos los avisos, las lecturas de los crotales y el registro de lo que pasa en la finca.',
  activos: 'Fichas de animales, prados, personas, maquinaria y equipos de campo.',
  alimentacion: 'Silos, forrajes, raciones, balance de pasto y agua de la explotación.',
  trazabilidad: 'Pastoreo registrado y certificados que dan valor a tu carne.',
  tramites: 'Saneamiento, guías, inspecciones y papeles de la Administración con plazos a la vista.',
  vehiculos: 'Entornos para ver volar al Pastor aéreo y conducir al Corzo sobre el terreno real.',
  rutas: 'Planifica, programa y lanza rondas de vigilancia por la finca.',
  erp: 'Ingresos, gastos e inventario de la explotación.',
  explotaciones: 'Tus explotaciones y el alta de parcelas a partir de los ficheros del Catastro.',
  integraciones: 'Exporta, importa y conecta tus datos; copias de seguridad.',
  normativa: 'Qué norma aplica a cada tarea y en qué te ayuda la plataforma.',
 };
 const KW = {
  sala: ['hoy', 'inicio', 'portada', 'resumen', 'que pasa'], cercas: ['localizar', 'donde esta', 'fuera del prado', 'geocerca', 'bebedero', 'portera', 'agua', 'prado'],
  salud: ['clip', 'caido', 'actividad', 'temperatura', 'celo', 'parto', 'enfermo'], equipos: ['kit de arranque', 'orbita', 'titan', 'clips', 'retirar clip', 'cobertura', 'ampliaciones'], gis: ['mapa', 'plano', '3d', 'relieve', 'parcela', 'cobertura'],
  clima: ['tiempo', 'lluvia', 'calor', 'frio', 'prevision'], monitor: ['aviso', 'alerta', 'alarma', 'incidencia'],
  activos: ['vaca', 'animal', 'crotal', 'ternero', 'maquinaria'], alimentacion: ['pienso', 'forraje', 'silo', 'racion', 'comida'],
  trazabilidad: ['certificado', 'ecologico', 'pastoreo', 'sello', 'carne', 'etiqueta'], tramites: ['papeles', 'tramites pendientes', 'plazos', 'inspeccion', 'saneamiento', 'guias'],
  vehiculos: ['dron', 'robot', 'volar', 'conducir', 'pastor aereo', 'corzo'], rutas: ['ronda', 'vigilancia', 'patrulla', 'mision'],
  erp: ['dinero', 'gastos', 'ingresos', 'factura'], explotaciones: ['catastro', 'gml', 'finca nueva'], integraciones: ['exportar', 'copia', 'datos', 'importar'],
  normativa: ['ley', 'norma', 'boe', 'pac'],
 };
 const navInfo = id => { for (const [g, its] of (C.NAV || [])) for (const it of its) if (it[0] === id) return {grupo: g, label: it[1]}; return null; };
 function menu() { const out = []; (C.NAV || []).forEach(([g, its]) => its.forEach(([id, label]) => { if (!C.mods || !C.mods[id]) return;
  out.push({t: label, d: DESC[id] || `Abre la sección «${label}».`, ruta: id, sel: 'h1.pg', k: [g, ...(KW[id] || [])], grupo: g, tipo: 'menu'}); })); return out; }
 function catalogo() { const m = new Map();
  menu().forEach(x => m.set(clave(x), x));
  G.items.forEach(x => { if (!x || !x.t) return; if (x.ruta && !modOk(x.ruta)) return; const k = clave(x); if (!m.has(k) || m.get(k).tipo === 'menu') m.set(k, x); });
  return [...m.values()]; }


 function puntuar(x, fuertes, debiles) {
  const tt = norm(x.t), kk = norm((x.k || []).join(' ')), dd = norm(x.d), ni = navInfo(modOf(x.ruta)), gg = norm((x.grupo || ni?.grupo || '') + ' ' + (ni?.label || ''));
  let s = 0, hit = 0;
  fuertes.forEach(w => { const r = raiz(w); let m = 0;
   if (conPalabra(tt, w)) m = (' ' + tt + ' ').includes(' ' + w + ' ') ? 12 : 10; else if (conPalabra(tt, r)) m = 9;
   else if (conPalabra(kk, w) || conPalabra(kk, r)) m = 7; else if (conPalabra(dd, w) || conPalabra(dd, r)) m = 3.5; else if (conPalabra(gg, r)) m = 2;
   else if (w.length >= 4 && (tt + ' ' + kk).includes(r)) m = 1.5;
   if (m) hit++; s += m; });
  let dbl = 0; debiles.forEach(w => { if (conPalabra(tt, w)) dbl += 4; else if (conPalabra(kk, w)) dbl += 3; else if (conPalabra(dd, w)) dbl += 1.2; }); s += Math.min(dbl, 6);
  if (fuertes.length > 1 && hit === fuertes.length) s += 8;
  if (s > 0 && x.tipo === 'menu') s += .5;
  return s;
 }
 G.search = function (q, max = 14) {
  const qn = norm(q); const lista = catalogo();
  if (!qn) return lista.filter(x => x.tipo === 'menu').map(x => ({...x, score: 0}));
  const fuertes = qn.split(' ').filter(w => w && !STOP.has(w)); const debiles = [...expandir(qn)].filter(w => !fuertes.includes(w));
  if (!fuertes.length && !debiles.length) return [];
  return lista.map(x => ({...x, score: puntuar(x, fuertes, debiles)})).filter(x => x.score >= 1).sort((a, b) => b.score - a.score).slice(0, max);
 };


 const CSS = `
#guiaFab{position:fixed;left:calc(var(--rail,62px) + 14px);bottom:16px;z-index:4400;display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 16px 0 12px;border-radius:22px;border:1px solid var(--line2);background:var(--panel);color:var(--ink);font-family:inherit;font-size:13px;font-weight:600;line-height:1;cursor:pointer;box-shadow:var(--shadow,0 8px 24px rgba(0,0,0,.18));transition:transform .18s ease,box-shadow .18s ease,padding .18s ease}
#guiaFab svg,#guiaPanel .gh svg,#guiaPanel .gx svg,#guiaTip .gtx svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
#guiaFab .gi{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--acc);color:var(--panel)}
#guiaFab:hover{transform:translateY(-2px);border-color:var(--acc)}
#guiaFab:focus-visible,#guiaPanel :focus-visible,#guiaTip :focus-visible{outline:3px solid var(--info);outline-offset:2px}
#guiaFab .nv{position:absolute;top:6px;left:32px;width:9px;height:9px;border-radius:50%;background:var(--bad);box-shadow:0 0 0 2px var(--panel)}
#guiaFab.mini{padding:0 8px}#guiaFab.mini .gl{display:none}#guiaFab.mini:hover .gl,#guiaFab.mini:focus-visible .gl{display:inline}#guiaFab.mini:hover,#guiaFab.mini:focus-visible{padding:0 16px 0 12px}
#guiaBack{position:fixed;inset:0;z-index:4490;background:transparent;display:none}
#guiaBack.on{display:block}
#guiaPanel{position:fixed;left:calc(var(--rail,62px) + 14px);bottom:70px;z-index:4500;width:min(470px,calc(100vw - var(--rail,62px) - 28px));max-height:min(660px,calc(100vh - 130px));display:none;flex-direction:column;background:var(--panel);color:var(--ink);border:1px solid var(--line2);border-radius:calc(var(--r,12px) + 6px);box-shadow:var(--shadow,0 18px 50px rgba(0,0,0,.25));overflow:hidden;transform-origin:20px 100%}
#guiaPanel.on{display:flex;animation:guiaIn .22s cubic-bezier(.2,.8,.2,1)}
@keyframes guiaIn{from{opacity:0;transform:translateY(10px) scale(.97)}}
#guiaPanel .gh{display:flex;align-items:center;gap:10px;padding:14px 16px 10px}
#guiaPanel .gh .gi{display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:var(--acc);color:var(--panel);flex:none}
#guiaPanel .gh h2{margin:0;font-size:16px;flex:1;letter-spacing:-.01em}
#guiaPanel .gx{border:0;background:transparent;color:var(--mute);cursor:pointer;border-radius:8px;width:32px;height:32px;display:grid;place-items:center}
#guiaPanel .gx:hover{background:var(--bg2);color:var(--ink)}
#guiaPanel .gs{padding:0 16px 8px}
#guiaPanel .gs input{width:100%;box-sizing:border-box;font-size:14.5px;padding:10px 13px;border-radius:12px;border:1.5px solid var(--line2);background:var(--bg);color:var(--ink)}
#guiaPanel .gs input:focus{outline:none;border-color:var(--acc)}
#guiaPanel .gc{display:flex;gap:6px;flex-wrap:wrap;padding:0 16px 10px}
#guiaPanel .gc button{border:1px solid var(--line2);background:var(--bg2);color:var(--ink);border-radius:20px;padding:4px 11px;font-size:12px;cursor:pointer}
#guiaPanel .gc button:hover{border-color:var(--acc)}
#guiaPanel .gc button.st{background:var(--acc);border-color:var(--acc);color:var(--panel);font-weight:650}
#guiaPanel .gb{overflow:auto;flex:1;min-height:0;padding:2px 10px 10px;border-top:1px solid var(--line)}
#guiaPanel .gb h4{margin:12px 6px 6px;font-size:11px;text-transform:uppercase;letter-spacing:.09em;color:var(--mute)}
#guiaPanel ul{list-style:none;margin:0;padding:0}
#guiaPanel .gr{padding:10px 12px;border-radius:12px;border:1px solid transparent;margin:4px 0;transition:background .15s,border-color .15s}
#guiaPanel .gr.on,#guiaPanel .gr:hover{background:var(--bg2);border-color:var(--line)}
#guiaPanel .gr .gt{font-weight:650;font-size:13.5px}
#guiaPanel .gr .gd{color:var(--mute);font-size:12.5px;margin-top:2px;line-height:1.4}
#guiaPanel .gr .gw{color:var(--dim);font-size:11px;margin-top:3px}
#guiaPanel .gr .ga{display:flex;gap:6px;margin-top:8px}
#guiaPanel .gv{display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;color:var(--info);cursor:pointer;font-size:12.5px;padding:8px 6px}
#guiaPanel .cap{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:6px 0;background:var(--bg2)}
#guiaPanel .cap .ct{display:flex;align-items:center;gap:8px}
#guiaPanel .cap .ct b{flex:1;font-size:13.5px}
#guiaPanel .cap .cd{color:var(--mute);font-size:12.5px;margin:3px 0 6px}
#guiaPanel .cap .cl{display:flex;gap:5px;flex-wrap:wrap}
#guiaPanel .cap .cl button{border:1px solid var(--line2);background:var(--panel);color:var(--ink);border-radius:16px;padding:3px 10px;font-size:11.5px;cursor:pointer}
#guiaPanel .cap .cl button:hover{border-color:var(--acc)}
#guiaPanel .gf{padding:8px 16px;border-top:1px solid var(--line);color:var(--dim);font-size:11.5px;display:flex;gap:12px;flex-wrap:wrap}
#guiaPanel .gf kbd,#guiaTip kbd{font:11px ui-monospace,Consolas,monospace;border:1px solid var(--line2);border-bottom-width:2px;border-radius:4px;padding:0 5px;color:var(--mute)}
#guiaPanel .ge{padding:22px 10px;text-align:center;color:var(--mute);font-size:13px}
#guiaSpot{position:fixed;z-index:4600;pointer-events:none;border-radius:14px;box-shadow:0 0 0 3px var(--acc),0 0 0 200vmax rgba(18,24,16,.42);transition:left .3s cubic-bezier(.2,.8,.2,1),top .3s cubic-bezier(.2,.8,.2,1),width .3s cubic-bezier(.2,.8,.2,1),height .3s cubic-bezier(.2,.8,.2,1);display:none}
#guiaSpot.on{display:block}
#guiaSpot::after{content:"";position:absolute;inset:-3px;border-radius:inherit;border:3px solid var(--acc);animation:guiaPulse 1.8s ease-out infinite}
#guiaSpot.pg{box-shadow:0 0 0 3px var(--acc),0 0 0 200vmax rgba(18,24,16,.18)}
@keyframes guiaPulse{0%{inset:-3px;opacity:.95}100%{inset:-16px;opacity:0}}
#guiaTip{position:fixed;z-index:4602;width:min(350px,calc(100vw - 24px));background:var(--panel);color:var(--ink);border:1px solid var(--line2);border-radius:16px;box-shadow:var(--shadow,0 14px 40px rgba(0,0,0,.28));padding:14px 16px 12px;display:none;transition:opacity .2s}
#guiaTip.on{display:block;animation:guiaIn .22s cubic-bezier(.2,.8,.2,1)}
#guiaTip.wait{opacity:.55}
#guiaTip .gth{display:flex;align-items:center;gap:8px;margin-bottom:4px}
#guiaTip .gtn{font-size:11px;color:var(--mute);text-transform:uppercase;letter-spacing:.08em;font-weight:650;flex:1}
#guiaTip .gtx{border:0;background:transparent;color:var(--mute);cursor:pointer;border-radius:8px;width:28px;height:28px;display:grid;place-items:center}
#guiaTip .gtx:hover{background:var(--bg2);color:var(--ink)}
#guiaTip h3{margin:0 0 4px;font-size:15px;letter-spacing:-.01em}
#guiaTip p{margin:0;color:var(--mute);font-size:13px;line-height:1.45}
#guiaTip p.gtf{margin-top:6px;font-size:11.5px;color:var(--dim)}
#guiaTip .gtb{height:4px;border-radius:4px;background:var(--line);margin:10px 0 0;overflow:hidden}#guiaTip .gtb i{display:block;height:100%;background:var(--acc);transition:width .3s}
#guiaTip .gta{display:flex;gap:6px;justify-content:flex-end;margin-top:12px}
@media (max-width:760px){#guiaFab{left:12px;bottom:12px}#guiaPanel{left:8px;right:8px;width:auto;bottom:64px;max-height:calc(100vh - 90px)}}
@media (prefers-reduced-motion:reduce){#guiaFab,#guiaSpot,#guiaTip,#guiaPanel,#guiaPanel .gr{transition:none!important;animation:none!important}#guiaSpot::after{animation:none!important;inset:-6px;opacity:.6}}
`;


 let fab, back, panel, inp, body, spotEl, tip, opener = null;
 const V = {open: false, vista: 'buscar', res: [], act: 0};
 function montar() {
  if (fab) return;
  const st = document.createElement('style'); st.id = 'guiaCss'; st.textContent = CSS; document.head.appendChild(st);
  fab = document.createElement('button'); fab.id = 'guiaFab'; fab.type = 'button'; fab.setAttribute('aria-haspopup', 'dialog'); fab.setAttribute('aria-controls', 'guiaPanel');
  fab.title = '¿Qué necesitas? (tecla ?)'; fab.innerHTML = `<span class="gi">${ICO}</span><span class="gl">¿Qué necesitas?</span>`;
  let visto = false; try { visto = !!localStorage.getItem('cueva5.guia.vista'); } catch (e) { visto = true; }
  if (!visto) fab.insertAdjacentHTML('beforeend', '<span class="nv" aria-hidden="true"></span>');
  fab.onclick = () => V.open ? G.close() : G.open();
  back = document.createElement('div'); back.id = 'guiaBack'; back.onclick = () => G.close();
  panel = document.createElement('div'); panel.id = 'guiaPanel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'guiaTtl');
  panel.innerHTML = `<div class="gh"><span class="gi">${ICO}</span><h2 id="guiaTtl">¿Qué necesitas?</h2><button class="gx" type="button" data-g="x" aria-label="Cerrar la guía" title="Cerrar (Esc)">${ICO_X}</button></div>
   <div class="gs"><input id="guiaQ" type="search" autocomplete="off" spellcheck="false" placeholder="Escríbelo con tus palabras: agua, fiebre, valla, certificado…" aria-label="¿Qué necesitas? Escribe lo que buscas" aria-controls="guiaRs"></div>
   <div class="gc" data-g="chips"></div>
   <div class="gb" id="guiaRs" aria-live="polite"></div>
   <div class="gf"><span><kbd>↑</kbd> <kbd>↓</kbd> moverte</span><span><kbd>Intro</kbd> llévame</span><span><kbd>Esc</kbd> cerrar</span><span><kbd>?</kbd> abrir la guía</span></div>`;
  spotEl = document.createElement('div'); spotEl.id = 'guiaSpot'; spotEl.setAttribute('aria-hidden', 'true');
  tip = document.createElement('div'); tip.id = 'guiaTip'; tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-modal', 'false'); tip.setAttribute('aria-labelledby', 'guiaTipT'); tip.setAttribute('aria-describedby', 'guiaTipD');
  document.body.append(fab, back, panel, spotEl, tip);
  inp = $('#guiaQ', panel); body = $('#guiaRs', panel);
  inp.addEventListener('input', () => { V.vista = 'buscar'; pintar(); });
  inp.addEventListener('keydown', e => {
   if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!V.res.length) return; V.act = (V.act + (e.key === 'ArrowDown' ? 1 : -1) + V.res.length) % V.res.length; marcarAct(true); }
   else if (e.key === 'Enter') { e.preventDefault(); const x = V.res[V.act]; if (x) primario(x); } });
  panel.addEventListener('click', onPanelClick);
  panel.addEventListener('keydown', e => { if (e.key === 'Tab') atrapar(e, panel); });
  tip.addEventListener('click', onTipClick);
  tip.addEventListener('keydown', e => { if (e.key === 'Tab') atrapar(e, tip); });

  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#bGuia'); if (b) { e.preventDefault(); opener = b; V.open ? G.close() : G.open(); } });
  addEventListener('keydown', onKey, true);
  addEventListener('resize', () => recolocar(true)); addEventListener('scroll', () => recolocar(true), true);
  const main = $('#main'); const mini = () => fab.classList.toggle('mini', !!(main && main.classList.contains('full')));
  if (main) new MutationObserver(mini).observe(main, {attributes: true, attributeFilter: ['class']}); mini();
  document.addEventListener('pointerdown', e => { if (!SP.activo || SP.tour) return; if (tip.contains(e.target)) return; terminar(false); }, true);
 }
 const focusables = r => [...r.querySelectorAll('button:not([disabled]),input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
 function atrapar(e, r) { const f = focusables(r); if (!f.length) return; const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } else if (!r.contains(document.activeElement)) { e.preventDefault(); a.focus(); } }
 const escribiendo = t => !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
 function onKey(e) {
  if (e.key === 'Escape') {
   if (SP.activo) { e.preventDefault(); e.stopPropagation(); terminar(true); return; }
   if (V.open) { e.preventDefault(); e.stopPropagation(); G.close(); return; }
   return; }
  if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
   if (V.open && document.activeElement === inp) return;
   if (escribiendo(e.target)) return;
   if ($('#modal.on') || $('#pal.on')) return;
   e.preventDefault(); opener = document.activeElement; V.open ? G.close() : G.open(); }
 }


 const EJEMPLOS = ['valla sin corriente', 'bebederos', 'vaca con fiebre', 'certificado de pastoreo', 'ver el 3D', 'volar el dron', 'papeles pendientes'];
 G.open = function (q) {
  montar(); if (SP.activo) terminar(false);
  if (!V.open) opener = opener || document.activeElement;
  V.open = true; V.vista = 'buscar'; panel.classList.add('on'); back.classList.add('on'); fab.setAttribute('aria-expanded', 'true');
  try { localStorage.setItem('cueva5.guia.vista', '1'); } catch (e) {   } const nv = $('.nv', fab); if (nv) nv.remove();
  inp.value = q || ''; pintar(); setTimeout(() => { inp.focus(); inp.select(); }, 30); return G; };
 G.close = function (sinFoco) {
  if (!panel || !V.open) return G; V.open = false; panel.classList.remove('on'); back.classList.remove('on'); fab.setAttribute('aria-expanded', 'false');
  const o = opener; opener = null; V.last = o; if (!sinFoco && o && o.isConnected && o.focus) try { o.focus({preventScroll: true}); } catch (e) {   }
  return G; };
 G.capacidades = function () { if (!V.open) G.open(); V.vista = 'capacidades'; pintar(); body.scrollTop = 0; const b = $('[data-g="volver"]', panel); if (b) b.focus(); return G; };

 function chips() { const c = $('[data-g="chips"]', panel);
  c.innerHTML = `<button type="button" class="st" data-g="tour">Primeros pasos</button><button type="button" data-g="cap">¿Qué puede hacer la plataforma?</button>`
   + (V.vista === 'buscar' && !inp.value.trim() ? EJEMPLOS.map(t => `<button type="button" data-q="${esc(t)}">${esc(t)}</button>`).join('') : ''); }
 function donde(x) { const ni = navInfo(modOf(x.ruta)); if (x.tipo === 'menu') return ni ? `Menú › ${ni.grupo}` : ''; if (ni) return `${ni.grupo} › ${ni.label}`; return x.grupo || (x.act ? 'Acción' : ''); }
 function fila(x, i) {
  const acc = x.act ? `<button type="button" class="btn s p" data-a="hazlo" data-i="${i}">${esc(x.boton || 'Hazlo')}</button>${x.sel ? `<button type="button" class="btn s" data-a="ens" data-i="${i}">Enséñame</button>` : ''}`
   : `<button type="button" class="btn s p" data-a="ir" data-i="${i}">Llévame</button><button type="button" class="btn s" data-a="ens" data-i="${i}">Enséñame</button>`;
  return `<li class="gr" id="guiaR${i}" data-i="${i}"><div class="gt">${esc(x.t)}</div>${x.d ? `<div class="gd">${esc(x.d)}</div>` : ''}${donde(x) ? `<div class="gw">${esc(donde(x))}</div>` : ''}<div class="ga">${acc}</div></li>`; }
 function pintar() {
  if (!panel) return; chips(); const q = inp.value.trim();
  $('#guiaTtl', panel).textContent = V.vista === 'capacidades' ? '¿Qué puede hacer la plataforma?' : '¿Qué necesitas?';
  if (V.vista === 'capacidades') { V.res = []; pintarCap(); inp.removeAttribute('aria-activedescendant'); return; }
  V.act = 0;
  if (!q) { V.res = G.search('').concat(catalogo().filter(x => x.act));
   body.innerHTML = `<h4>Secciones</h4><ul>${V.res.filter(x => x.tipo === 'menu').map(x => fila(x, V.res.indexOf(x))).join('')}</ul><h4>Acciones rápidas</h4><ul>${V.res.filter(x => x.act).map(x => fila(x, V.res.indexOf(x))).join('')}</ul>`; }
  else { V.res = G.search(q);
   body.innerHTML = V.res.length ? `<h4>${V.res.length === 1 ? '1 resultado' : V.res.length + ' resultados'}</h4><ul>${V.res.map(fila).join('')}</ul>`
    : `<div class="ge">No encuentro nada con «${esc(q)}».<br>Prueba con otras palabras o mira <button type="button" class="gv" data-g="cap">todo lo que puede hacer la plataforma</button>.</div>`; }
  marcarAct(false); }
 function marcarAct(scroll) { panel.querySelectorAll('.gr').forEach(li => li.classList.toggle('on', +li.dataset.i === V.act && !!inp.value.trim()));
  const li = $(`#guiaR${V.act}`, panel); if (li && inp.value.trim()) { inp.setAttribute('aria-activedescendant', li.id); if (scroll) li.scrollIntoView({block: 'nearest'}); } else inp.removeAttribute('aria-activedescendant'); }
 function pintarCap() {
  const cat = catalogo(), usados = new Set();
  let h = `<button type="button" class="gv" data-g="volver">← Volver a buscar</button>`;
  (C.NAV || []).forEach(([g, its]) => { const mods = its.filter(([id]) => C.mods && C.mods[id]); if (!mods.length) return;
   h += `<h4>${esc(g)}</h4>`;
   mods.forEach(([id, label]) => { const subs = cat.filter(x => x.tipo !== 'menu' && !x.act && modOf(x.ruta) === id); subs.forEach(x => usados.add(x));
    const mi = cat.find(x => x.tipo === 'menu' && x.ruta === id);
    h += `<div class="cap"><div class="ct"><b>${esc(label)}</b><button type="button" class="btn s" data-c="${esc(clave(mi))}">Llévame</button></div><div class="cd">${esc(DESC[id] || '')}</div>${subs.length ? `<div class="cl">${subs.map(x => `<button type="button" data-c="${esc(clave(x))}" title="${esc(x.d || '')}">${esc(x.t)}</button>`).join('')}</div>` : ''}</div>`; }); });
  const otros = cat.filter(x => x.tipo !== 'menu' && !usados.has(x));
  if (otros.length) h += `<h4>Además</h4><div class="cap"><div class="cl">${otros.map(x => `<button type="button" data-c="${esc(clave(x))}" title="${esc(x.d || '')}">${esc(x.t)}</button>`).join('')}</div></div>`;
  body.innerHTML = h; V.cap = cat; }
 function onPanelClick(e) {
  const g = e.target.closest('[data-g]'); if (g) { const k = g.dataset.g;
   if (k === 'x') return G.close(); if (k === 'tour') { G.close(true); return G.tour('primeros'); } if (k === 'cap') return G.capacidades();
   if (k === 'volver') { V.vista = 'buscar'; pintar(); inp.focus(); return; } }
  const qb = e.target.closest('[data-q]'); if (qb) { inp.value = qb.dataset.q; pintar(); inp.focus(); return; }
  const c = e.target.closest('[data-c]'); if (c) { const x = (V.cap || catalogo()).find(y => clave(y) === c.dataset.c); if (x) primario(x); return; }
  const a = e.target.closest('[data-a]'); if (a) { const x = V.res[+a.dataset.i]; if (!x) return; if (a.dataset.a === 'ens') ensename(x); else primario(x); return; }
  const li = e.target.closest('.gr'); if (li) { V.act = +li.dataset.i; marcarAct(false); }
 }
 function primario(x) { if (x.act) { G.close(); try { x.act(); } catch (er) { console.error('guía', er); } return; } G.close(true); llevame(x); }
 function llevame(x) { return G.spot(x.sel, {t: x.t, d: x.d, ruta: x.ruta, item: x}); }
 function ensename(x) { G.close(true); return G.tour(pasosDe(x)); }
 function pasosDe(x) {
  if (Array.isArray(x.pasos) && x.pasos.length) return x.pasos.map(p => ({ruta: x.ruta, ...p}));
  if (x.act) return [{sel: x.sel, t: x.t, d: x.d}];
  const id = modOf(x.ruta), ni = navInfo(id), out = [];
  if (ni) out.push({sel: `#nav a[data-m="${id}"]`, t: `Está en el menú: «${ni.label}»`, d: `En el menú lateral, dentro de «${ni.grupo}». Pulsa la entrada para abrir la sección.`, opcional: true});
  if (x.tipo === 'menu' || !x.sel || x.sel === 'h1.pg') out.push({ruta: x.ruta, sel: x.sel || 'h1.pg', t: x.t, d: x.d || DESC[id] || ''});
  else { out.push({ruta: id, sel: 'h1.pg', t: ni ? ni.label : x.t, d: DESC[id] || 'Esta es la sección.', opcional: true}); out.push({ruta: x.ruta, sel: x.sel, t: x.t, d: x.d || ''}); }
  return out; }


 function ir(ruta) {
  if (!ruta) return Promise.resolve(false);
  const [id, ...rest] = String(ruta).split('/'), arg = rest.join('/'), h = '#' + id + (arg ? '/' + encodeURIComponent(arg) : '');
  let igual; try { igual = decodeURIComponent(location.hash) === decodeURIComponent(h); } catch (e) { igual = location.hash === h; }
  if (igual || (!location.hash && id === 'sala' && !arg)) return Promise.resolve(false);
  C.go(id, arg || undefined); return sleep(380).then(() => true); }
 function visible(el) {
  let r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) { let d = el.closest('details:not([open])'), k = 0; while (d && k++ < 5) { d.open = true; d = d.parentElement && d.parentElement.closest('details:not([open])'); } r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; }
  const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; }
 const lista = s => !s ? [] : Array.isArray(s) ? s.filter(Boolean) : [s];
 function buscarEl(sels) { for (const s of sels) { let els; try { els = document.querySelectorAll(s); } catch (e) { continue; } for (const el of els) if (visible(el)) return {el, s}; } return null; }
 async function esperar(sels, ms, tok) { const t0 = Date.now(); for (;;) { const f = buscarEl(sels); if (f) return f; if (Date.now() - t0 >= ms || tok !== SP.tok) return null; await sleep(120); } }
 const enNav = el => !!(el && el.closest && el.closest('#nav'));


 const quien = () => { const a = document.activeElement; return panel && a && panel.contains(a) ? V.last : a; };
 const SP = {activo: false, tour: null, i: 0, tok: 0, el: null, sels: [], pg: false, pin: false, raf: 0, last: ''};
 function fijarNav(on) { const n = $('#nav'); if (!n) return; if (on && !n.classList.contains('pin')) { n.classList.add('pin'); SP.pin = true; } else if (!on && SP.pin) { n.classList.remove('pin'); SP.pin = false; } }
 async function mostrarPaso(paso, meta) {
  montar(); const tok = ++SP.tok; SP.activo = true; tip.classList.add('wait');
  if (paso.ruta && modOk(paso.ruta)) await ir(paso.ruta); if (tok !== SP.tok) return null;
  const sels = lista(paso.sel); if (sels.some(s => /#nav\b/.test(s))) fijarNav(true);
  let f = sels.length ? await esperar(sels, paso.ruta ? 2500 : 900, tok) : null; if (tok !== SP.tok) return null;
  if (!f && paso.opcional && meta.saltar) return 'saltar';
  let pg = false; if (!f) { f = buscarEl(['#main h1.pg', 'h1.pg']) || buscarEl(['#main']); pg = !sels.length || !f || f.s !== sels[0]; }
  if (!f) { terminar(true); return null; }
  if (!enNav(f.el)) fijarNav(false); else fijarNav(true);
  SP.el = f.el; SP.sels = f.s === '#main' || pg ? [f.s] : sels; SP.pg = f.s === '#main';
  const r = f.el.getBoundingClientRect(); if (!SP.pg && (r.top < 60 || r.bottom > innerHeight - 20 || r.left < 0 || r.right > innerWidth)) try { f.el.scrollIntoView({block: 'center', inline: 'nearest', behavior: reduce() ? 'auto' : 'smooth'}); } catch (e) {   }
  pintarTip(paso, meta, pg && sels.length > 0); spotEl.classList.toggle('pg', SP.pg); spotEl.classList.add('on'); tip.classList.add('on'); tip.classList.remove('wait');
  SP.last = ''; recolocar(true); if (!SP.raf) bucle();
  const b = $('[data-t="sig"]', tip) || $('[data-t="ok"]', tip); if (b) try { b.focus({preventScroll: true}); } catch (e) {   }
  return {found: !pg, el: f.el, selector: f.s}; }
 function pintarTip(paso, meta, falta) {
  const n = meta.n || 1, i = meta.i || 0, tour = n > 1 || meta.tour;
  tip.innerHTML = `<div class="gth"><span class="gtn">${tour ? `Paso ${i + 1} de ${n}` : 'Aquí lo tienes'}</span><button type="button" class="gtx" data-t="salir" aria-label="${tour ? 'Salir del recorrido' : 'Cerrar'}" title="Esc">${ICO_X}</button></div>
   <h3 id="guiaTipT">${esc(paso.t || '')}</h3><p id="guiaTipD">${esc(paso.d || '')}</p>${falta ? '<p class="gtf">Ese elemento no está visible ahora mismo; lo encontrarás en esta pantalla.</p>' : ''}
   ${tour ? `<div class="gtb" aria-hidden="true"><i style="width:${Math.round((i + 1) / n * 100)}%"></i></div>` : ''}
   <div class="gta">${tour ? `<button type="button" class="btn s" data-t="ant" ${i ? '' : 'disabled'}>Anterior</button><button type="button" class="btn s p" data-t="sig">${i + 1 >= n ? 'Terminar' : 'Siguiente'}</button>`
    : `${meta.item && (meta.item.pasos || meta.item.sel) ? '<button type="button" class="btn s" data-t="ens">Enséñame paso a paso</button>' : ''}<button type="button" class="btn s p" data-t="ok">Entendido</button>`}</div>`; }
 function onTipClick(e) { const b = e.target.closest('[data-t]'); if (!b || b.disabled) return; const k = b.dataset.t;
  if (k === 'salir' || k === 'ok') return terminar(true);
  if (k === 'ens') { const it = SP.item; terminar(false); if (it) G.tour(pasosDe(it)); return; }
  if (k === 'sig') return paso(+1); if (k === 'ant') return paso(-1); }
 async function paso(d) { const T = SP.tour; if (!T) return; let i = SP.i + d;
  if (i >= T.length) { const fin = T.fin; terminar(true); if (fin) fin(); return; } if (i < 0) i = 0;
  for (;;) { SP.i = i; const r = await mostrarPaso(T[i], {i, n: T.length, tour: true, saltar: true}); if (r !== 'saltar') return;
   i += d || 1; if (i >= T.length) { terminar(true); return; } if (i < 0) { i = 0; d = 1; } } }
 function terminar(foco) {
  SP.tok++; SP.activo = false; SP.tour = null; SP.item = null; SP.el = null; cancelAnimationFrame(SP.raf); SP.raf = 0; fijarNav(false);
  if (spotEl) spotEl.classList.remove('on'); if (tip) { tip.classList.remove('on', 'wait'); tip.innerHTML = ''; }
  const o = SP.opener; SP.opener = null; if (foco && o && o.isConnected && o.focus) try { o.focus({preventScroll: true}); } catch (e) {   } }
 function bucle() { SP.raf = requestAnimationFrame(() => { SP.raf = 0; if (!SP.activo) return; recolocar(false); bucle(); }); }
 function recolocar(forzar) {
  if (!SP.activo || !spotEl || !tip.classList.contains('on')) return;
  if (!SP.el || !SP.el.isConnected) { const f = buscarEl(SP.sels) || buscarEl(['#main']); if (!f) return; SP.el = f.el; }
  const r = SP.el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, pad = SP.pg ? -4 : 6;
  const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(vw - 8, r.right + pad) - x, h = Math.min(vh - 8, r.bottom + pad) - y;
  const key = [x, y, w, h, vw, vh].map(Math.round).join(','); if (!forzar && key === SP.last) return; SP.last = key;
  Object.assign(spotEl.style, {left: x + 'px', top: y + 'px', width: Math.max(8, w) + 'px', height: Math.max(8, h) + 'px'});
  const tw = tip.offsetWidth || 340, th = tip.offsetHeight || 160, m = 14, cx = v => Math.max(12, Math.min(vw - tw - 12, v)), cy = v => Math.max(12, Math.min(vh - th - 12, v));
  let L, Tp;
  if (SP.pg || h > vh * .62) { L = cx(x + w / 2 - tw / 2); Tp = cy(Math.max(y + 20, 70)); }
  else if (y + h + m + th <= vh - 12) { L = cx(x + w / 2 - tw / 2); Tp = y + h + m; }
  else if (y - m - th >= 12) { L = cx(x + w / 2 - tw / 2); Tp = y - m - th; }
  else if (x + w + m + tw <= vw - 12) { L = x + w + m; Tp = cy(y + h / 2 - th / 2); }
  else if (x - m - tw >= 12) { L = x - m - tw; Tp = cy(y + h / 2 - th / 2); }
  else { L = cx(x + w / 2 - tw / 2); Tp = cy(y + 20); }
  tip.style.left = Math.round(L) + 'px'; tip.style.top = Math.round(Tp) + 'px'; }

 G.spot = function (sel, o = {}) { montar(); if (V.open) G.close(true); const prev = SP.activo; if (prev) terminar(false);
  SP.opener = quien(); SP.tour = null; SP.item = o.item || null; SP.i = 0;
  return mostrarPaso({ruta: o.ruta, sel, t: o.t, d: o.d}, {i: 0, n: 1, item: o.item}); };
 const PRIMEROS = () => [
  {ruta: 'sala', sel: ['#hoyKpis', '#hoyHero'], t: 'Hoy en la finca', d: 'Cada mañana empieza aquí: animales localizados y fuera de su prado, salud del rebaño, clips (batería y salidas), bebederos, porteras y neuronas de un vistazo.'},
  {ruta: 'sala', sel: '#hoyAtencion', t: 'Lo que requiere tu atención', d: 'Avisos de salud, animales fuera de su prado, agua, clips que retirar y trámites, ordenados por urgencia. Pulsa uno y te lleva directo a resolverlo.'},
  {ruta: 'cercas', sel: '#main h1.pg', t: 'Prados, localización y agua', d: 'Dónde está cada animal por su clip (el círculo es la precisión), aviso si sale de su prado, bebederos, porteras y rotación de prados.'},
  {ruta: 'salud', sel: '#main h1.pg', t: 'Salud del rebaño', d: 'El clip vigila actividad, postura y temperatura de la oreja de todo el rebaño: caídas, actividad baja, celos y partos próximos te llegan como aviso. Menos preciso que un bolo, pero en todos los animales.'},
  {ruta: 'equipos', sel: '#main h1.pg', t: 'Equipos y cobertura', d: 'El kit de arranque (neurona Órbita), lo que añade cada ampliación y los clips: cuáles retirar antes de una salida, cuáles reacondicionar y su batería.'},
  {ruta: 'gis', sel: ['#gisTabs', '#main h1.pg'], t: 'Mapa de la finca', d: 'Plano, vista 3D, pendientes y cobertura radio en un solo sitio. Cambia de vista con estas pestañas.'},
  {ruta: 'trazabilidad', sel: '#main h1.pg', t: 'Pastoreo y certificados', d: 'Registra el pastoreo y reúne las evidencias para certificar tu carne: pastoreo, ecológico y bienestar animal.'},
  {ruta: 'monitor', sel: ['#main .tabs', '#main h1.pg'], t: 'Avisos', d: 'Todos los avisos de la finca en una lista: reconócelos, asígnalos o resuélvelos. También el registro de lo que ha pasado.'},
  {ruta: 'vehiculos', sel: ['#vehEnv', '#main h1.pg'], t: 'Pastor aéreo y Corzo', d: 'La evolución de la plataforma: entornos para ver volar al Pastor aéreo y conducir al Corzo sobre el terreno real.'},
  {sel: '#search', t: 'Encuentra lo que sea', d: 'Con Ctrl+K buscas un animal, un crotal, un prado o una acción en segundos.'},
  {sel: ['#bTheme'], t: 'Claro u oscuro', d: 'Este botón cambia entre el tema claro y el oscuro. Y cuando tengas una duda, pulsa «¿Qué necesitas?» o la tecla ?.'},
 ];
 G.tour = function (x = 'primeros') { montar(); if (V.open) G.close(true); if (SP.activo) terminar(false);
  let steps = x === 'primeros' ? PRIMEROS() : Array.isArray(x) ? x : (G.tours && G.tours[x]) || null; if (!steps) return Promise.resolve(null);
  steps = steps.filter(s => s && (!s.ruta || modOk(s.ruta))); if (!steps.length) return Promise.resolve(null);
  if (x === 'primeros') steps.fin = () => { try { localStorage.setItem('cueva5.guia.tour', '1'); } catch (e) {   } if (C.toast) C.toast('Recorrido terminado. Pulsa <b>?</b> cuando necesites ayuda.', 'ok'); };
  SP.opener = quien(); SP.tour = steps; SP.i = -1; SP.activo = true; return paso(+1).then(() => steps.length); };
 G.tours = G.tours || {};


 G.add([

  {t: 'Resumen de hoy', d: 'Localización, salud, clips, bebederos, porteras y neuronas en tarjetas que se actualizan solas.', ruta: 'sala', sel: '#hoyKpis', k: ['inicio', 'portada', 'resumen', 'hoy', 'tarjetas', 'estado']},
  {t: 'El tiempo de hoy en la finca', d: 'Temperatura, viento y lluvia del momento, con lo que significan para el ganado.', ruta: 'sala', sel: '#hoyHero', k: ['tiempo', 'meteo', 'viento', 'lluvia', 'temperatura', 'hoy']},
  {t: 'Lo que requiere tu atención', d: 'Una sola lista con los avisos de salud, los animales fuera de su prado, el agua, los clips que retirar y los trámites que vencen, ordenados por urgencia.', ruta: 'sala', sel: '#hoyAtencion', k: ['pendiente', 'urgente', 'tareas', 'hacer', 'atencion', 'avisos']},
  {t: 'Accesos rápidos', d: 'Atajos a lo que más usas cada día.', ruta: 'sala', sel: '#hoyLinks', k: ['atajos', 'rapido', 'enlaces']},
  {t: 'Nivel de los bebederos', d: 'Cuántos bebederos están bien y cuáles necesitan agua, desde la portada.', ruta: 'sala', sel: '[data-kpi="bebederos"]', k: ['agua', 'bebedero', 'abrevadero', 'nivel']},
  {t: 'Animales fuera de su prado', d: 'La tarjeta dice cuántos animales tienen el clip fuera del linde de su prado; pulsa para verlos en el mapa.', ruta: 'sala', sel: '[data-kpi="fuera"]', k: ['fuera del prado', 'fuera', 'escapado', 'geocerca']},
  {t: 'Clips que retirar en las próximas salidas', d: 'Cuántos animales salen pronto (destete, desvieje, matadero) y aún llevan el clip: hay que quitarlo en la manga y reacondicionarlo.', ruta: 'sala', sel: '[data-kpi="retirar"]', k: ['retirar clip', 'salida', 'destete', 'matadero', 'clip']},
  {t: 'Estado de las neuronas Órbita', d: 'Si las neuronas que reciben a los clips y sensores tienen señal.', ruta: 'sala', sel: '[data-kpi="neuronas"]', k: ['orbita', 'neurona', 'señal', 'pasarela']},
  {t: 'Sala de control: mapa, 3D y cámaras', d: 'La vista completa en directo: mapa, finca en 3D, repetición de las últimas horas y muro de cámaras.', ruta: 'sala/control', sel: ['#hoySala', '#hoyTabs [data-ht="sala"]'], k: ['camaras', 'sala de control', 'directo', 'vigilancia', 'video', 'repeticion']},

  {t: 'Plano de la finca', d: 'Plano sobre ortofoto con prados, construcciones, animales y capas que puedes encender y apagar.', ruta: 'gis/plano', sel: ['#gisTabs [data-gt="plano"]', '#gisTabs'], k: ['plano', '2d', 'ortofoto', 'capas', 'prados', 'parcelas']},
  {t: 'Finca en 3D', d: 'Recorre la finca en 3D sobre el relieve real y sigue al Pastor aéreo o al Corzo.', ruta: 'gis/3d', sel: ['#gisTabs [data-gt="3d"]', '#gisTabs'], k: ['3d', 'gemelo', 'tres dimensiones', 'relieve', 'seguir']},
  {t: 'Pendientes y relieve', d: 'Dónde está la finca más empinada y por dónde se puede pasar con seguridad.', ruta: 'gis/relieve', sel: ['#gisTabs [data-gt="relieve"]', '#gisTabs'], k: ['pendiente', 'cuesta', 'ladera', 'relieve', 'desnivel']},
  {t: 'Cobertura radio', d: 'Qué zonas de la finca reciben bien la señal de los sensores y del Pastor aéreo.', ruta: 'gis/radio', sel: ['#gisTabs [data-gt="radio"]', '#gisTabs'], k: ['radio', 'cobertura', 'senal', 'antena', 'enlace']},
  {t: 'Medir distancias en el mapa', d: 'Pulsa «Medir» y marca puntos sobre el plano para saber cuántos metros hay.', ruta: 'gis/plano', sel: '#bMed', k: ['medir', 'distancia', 'metros', 'regla']},
  {t: 'Perfil del terreno', d: 'Marca dos puntos y verás el perfil de alturas y la pendiente máxima entre ellos.', ruta: 'gis/plano', sel: '#bPer', k: ['perfil', 'altura', 'cota', 'desnivel']},
  {t: 'Exportar los prados (GeoJSON)', d: 'Descarga los recintos de la finca para abrirlos en otro programa de mapas.', ruta: 'gis/plano', sel: '#bExp', k: ['exportar', 'geojson', 'descargar', 'recintos', 'qgis']},
  {t: 'Capas y análisis del mapa', d: 'Enciende o apaga capas y consulta los datos de cada parcela en el panel lateral.', ruta: 'gis', sel: ['#gisSide', '#gisTabs'], k: ['capas', 'leyenda', 'analisis', 'parcela']},

  {t: 'El tiempo ahora', d: 'Temperatura, humedad, viento e índice de confort del ganado en este momento.', ruta: 'clima/ahora', sel: '#main .tabs a[data-t="ahora"]', k: ['tiempo', 'ahora', 'confort', 'humedad']},
  {t: 'Riesgos de calor y frío', d: 'Avisos de estrés por calor, frío, heladas o niebla para las próximas horas, con qué hacer en cada caso.', ruta: 'clima/riesgos', sel: '#main .tabs a[data-t="riesgos"]', k: ['riesgo', 'calor', 'frio', 'helada', 'estres', 'golpe de calor']},
  {t: 'Previsión de 7 días', d: 'Lo que viene esta semana: lluvia, temperatura y viento día a día.', ruta: 'clima/prev', sel: '#main .tabs a[data-t="prev"]', k: ['prevision', 'semana', 'lluvia', 'manana']},
  {t: 'Pasto y suelo', d: 'Cómo crece la hierba y cuánta agua tiene el suelo, para decidir cuándo mover el ganado.', ruta: 'clima/pasto', sel: '#main .tabs a[data-t="pasto"]', k: ['pasto', 'hierba', 'suelo', 'crecimiento', 'encharcado']},
  {t: 'Histórico del clima', d: 'Los últimos 12 meses de tiempo en la finca, mes a mes.', ruta: 'clima/hist', sel: '#main .tabs a[data-t="hist"]', k: ['historico', 'meses', 'ano', 'pasado']},
  {t: 'Sanidad ambiental', d: 'Riesgos para la salud del rebaño que dependen del tiempo, como la humedad o el barro.', ruta: 'clima/sanidad', sel: '#main .tabs a[data-t="sanidad"]', k: ['sanidad', 'humedad', 'barro', 'cojeras']},
  {t: '¿Se puede volar hoy?', d: 'Si el viento y la lluvia permiten que el Pastor aéreo haga su ronda.', ruta: 'clima/vuelo', sel: '#main .tabs a[data-t="vuelo"]', k: ['volar', 'vuelo', 'viento', 'dron']},

  {t: 'Lista de avisos', d: 'Todos los avisos abiertos: reconócelos, asígnalos a alguien o márcalos como resueltos.', ruta: 'monitor/alertas', sel: '#main .tabs a[href="#monitor/alertas"]', k: ['aviso', 'alerta', 'alarma', 'resolver', 'incidencia']},
  {t: 'Lecturas de crotales y clips', d: 'Cada vez que un punto de lectura identifica a un animal queda registrado aquí.', ruta: 'monitor/lecturas', sel: '#main .tabs a[href="#monitor/lecturas"]', k: ['lectura', 'crotal', 'rfid', 'identificacion', 'paso']},
  {t: 'Sensores de campo', d: 'Estado y energía de las neuronas y sensores repartidos por la finca.', ruta: 'monitor/neuronas', sel: '#main .tabs a[href="#monitor/neuronas"]', k: ['sensor', 'sensores', 'bateria', 'nodo', 'equipo']},
  {t: 'Registro de eventos', d: 'El diario automático de la finca: qué pasó, cuándo y dónde.', ruta: 'monitor/eventos', sel: '#main .tabs a[href="#monitor/eventos"]', k: ['registro', 'historial', 'diario', 'eventos']},
  {t: 'Quién hizo qué', d: 'El registro de cambios: altas, bajas y modificaciones con su usuario y hora.', ruta: 'monitor/auditoria', sel: '#main .tabs a[href="#monitor/auditoria"]', k: ['auditoria', 'cambios', 'usuario', 'historial']},

  {t: 'Fichas de los animales', d: 'Cada animal con su crotal, raza, madre, lote, prado y su historial.', ruta: 'activos/animales', sel: '#main .tabs a[href="#activos/animales"]', k: ['animal', 'vaca', 'ficha', 'crotal', 'rebano', 'ternero']},
  {t: 'Dar de alta un animal', d: 'Registra un nacimiento o una compra con sus datos de identificación.', ruta: 'activos/animales', sel: ['#main .tbx .btn.p', '#main .tabs'], k: ['alta', 'nuevo', 'nacimiento', 'compra', 'registrar']},
  {t: 'Prados y zonas', d: 'Los prados, cuadras y demás zonas de la explotación con su superficie.', ruta: 'activos/zonas', sel: '#main .tabs a[href="#activos/zonas"]', k: ['prado', 'zona', 'parcela', 'superficie']},
  {t: 'Personas de la explotación', d: 'Quién trabaja en la finca y qué puede hacer cada uno.', ruta: 'activos/operarios', sel: '#main .tabs a[href="#activos/operarios"]', k: ['persona', 'trabajador', 'operario', 'equipo humano']},
  {t: 'Maquinaria', d: 'Tractores y aperos con sus revisiones.', ruta: 'activos/maquinaria', sel: '#main .tabs a[href="#activos/maquinaria"]', k: ['tractor', 'maquina', 'maquinaria', 'aperos', 'itv']},
  {t: 'Pasos entre prados', d: 'Los pasos de cada prado, con su portera y, donde lo hay, su punto de lectura Titán.', ruta: 'activos/pasos', sel: '#main .tabs a[href="#activos/pasos"]', k: ['paso', 'referenciador', 'lector', 'puerta']},

  {t: 'Resumen de alimentación', d: 'Existencias de comida, consumo diario y días que te quedan.', ruta: 'alimentacion', sel: '#main .tabs a[href="#alimentacion/resumen"]', k: ['comida', 'pienso', 'existencias', 'consumo']},
  {t: 'Silos', d: 'Cuánto pienso de arranque para terneros y suplemento queda y cuándo conviene pedir.', ruta: 'alimentacion/silos', sel: '#main .tabs a[href="#alimentacion/silos"]', k: ['silo', 'pienso', 'pedido', 'stock']},
  {t: 'Forrajes', d: 'Hierba seca, ensilado y paja almacenados.', ruta: 'alimentacion/forrajes', sel: '#main .tabs a[href="#alimentacion/forrajes"]', k: ['forraje', 'heno', 'ensilado', 'paja', 'bolas']},
  {t: 'Raciones', d: 'Qué come cada grupo (vacas con cría, gestantes, novillas, toros, terneros) y si cubre lo que necesita.', ruta: 'alimentacion/raciones', sel: '#main .tabs a[href="#alimentacion/raciones"]', k: ['racion', 'lote', 'dieta', 'grupo', 'pienso de arranque']},
  {t: 'Balance forrajero', d: 'Si el pasto y el forraje alcanzan para los próximos meses.', ruta: 'alimentacion/balance', sel: '#main .tabs a[href="#alimentacion/balance"]', k: ['balance', 'pasto', 'invierno', 'alcanza']},
  {t: 'Agua de la explotación', d: 'Consumo de agua del rebaño y estado de los depósitos.', ruta: 'alimentacion/agua', sel: '#main .tabs a[href="#alimentacion/agua"]', k: ['agua', 'consumo', 'deposito']},
  {t: 'Estiércol y purines', d: 'Estiércol de la cuadra y purín que se generan, dónde se aplican y los límites de nitratos.', ruta: 'alimentacion/purines', sel: '#main .tabs a[href="#alimentacion/purines"]', k: ['purin', 'estiercol', 'nitratos', 'abonado']},

  {t: 'Pastor aéreo', d: 'Vuela el dron sobre una parcela: despega, muévete con W A S D y mira cómo cuenta el ganado desde el aire.', ruta: 'vehiculos/dron', sel: ['#vehEnv [data-env="dron"]', '#vehEnv'], k: ['dron', 'volar', 'pastor aereo', 'aereo', 'simulador']},
  {t: 'Corzo, el robot de tierra', d: 'Conduce al Corzo por llano, ladera o el relieve real de la finca y mira cómo se nivela en las cuestas.', ruta: 'vehiculos/corzo', sel: ['#vehEnv [data-env="corzo"]', '#vehEnv'], k: ['robot', 'corzo', 'conducir', 'ladera', 'terrestre']},
  {t: 'Base del dron y garaje del robot', d: 'Mira cómo el Box guarda y carga al Pastor aéreo y el Garaje al Corzo.', ruta: 'vehiculos/base', sel: ['#vehEnv [data-env="base"]', '#vehEnv'], k: ['base', 'box', 'garaje', 'carga', 'hangar']},
  {t: 'Cambiar la cámara del simulador', d: 'Órbita, persecución, cabina o vista cenital; también con la tecla C.', ruta: 'vehiculos/dron', sel: ['.g4-cams', '.g4-view'], k: ['camara', 'vista', 'cabina', 'cenital']},
  {t: 'Rondas de vigilancia', d: 'Planifica rondas del Pastor aéreo y del Corzo sobre el mapa y lánzalas o prográmalas.', ruta: 'rutas', sel: ['#ml', '#rm'], k: ['ronda', 'mision', 'vigilancia', 'patrulla', 'programar']},
  {t: 'Crear una ronda nueva', d: 'Elige los prados y el vehículo y la plataforma calcula el recorrido.', ruta: 'rutas', sel: '#bNew', k: ['nueva', 'crear', 'ronda', 'mision']},
  {t: 'Programar una ronda', d: 'Deja una ronda programada para que se repita a su hora.', ruta: 'rutas', sel: ['#bProg', '#ml'], k: ['programar', 'horario', 'repetir', 'automatica']},

  {t: 'Resumen económico', d: 'Cómo van los ingresos y los gastos de la explotación este año.', ruta: 'erp/resumen', sel: '#main .tabs a[href="#erp/resumen"]', k: ['dinero', 'economia', 'resultado', 'cuentas']},
  {t: 'Ingresos y gastos', d: 'Apunta y consulta cada ingreso y cada gasto.', ruta: 'erp/movimientos', sel: '#main .tabs a[href="#erp/movimientos"]', k: ['gasto', 'ingreso', 'factura', 'apunte', 'venta']},
  {t: 'Inventario y compras', d: 'Medicamentos, piensos y material con sus existencias y compras.', ruta: 'erp/inventario', sel: '#main .tabs a[href="#erp/inventario"]', k: ['inventario', 'compras', 'almacen', 'stock', 'medicamentos']},
  {t: 'Añadir una explotación desde el Catastro', d: 'Sube los ficheros GML de las parcelas del Catastro y la explotación se dibuja sola con su superficie.', ruta: 'explotaciones', sel: '#gml', k: ['catastro', 'gml', 'alta', 'parcela', 'nueva explotacion']},
  {t: 'Tus explotaciones', d: 'La cartera de explotaciones; pulsa una para verla en el mapa.', ruta: 'explotaciones', sel: '#el', k: ['explotacion', 'cartera', 'fincas']},
  {t: 'Exportar todos tus datos', d: 'Descarga una copia completa y portable de los datos de tu explotación.', ruta: 'integraciones', sel: '#bExp', k: ['exportar', 'datos', 'descargar', 'portabilidad', 'rgpd']},
  {t: 'Copia de seguridad y restauración', d: 'Recupera tus datos desde una copia guardada.', ruta: 'integraciones', sel: '#fImp', k: ['copia', 'restaurar', 'importar', 'backup']},
  {t: 'Reiniciar los datos de ejemplo', d: 'Vuelve a empezar con los datos de demostración.', ruta: 'integraciones', sel: '#bRes', k: ['reiniciar', 'demo', 'borrar', 'empezar de cero']},
  {t: 'Buscar en la normativa', d: 'Qué norma aplica a la identificación, los movimientos, los medicamentos o la PAC, y qué hace la plataforma por ti.', ruta: 'normativa', sel: ['#nq', '#main h1.pg'], k: ['ley', 'norma', 'pac', 'obligacion', 'boe']},

  {t: 'Cambiar entre tema claro y oscuro', d: 'Alterna los colores de la plataforma; se recuerda para la próxima vez.', sel: '#bTheme', k: ['tema', 'oscuro', 'claro', 'noche', 'colores'], grupo: 'Acción', boton: 'Cambiar tema', act: () => { const b = $('#bTheme'); if (b) b.click(); }},
  {t: 'Buscar cualquier cosa (Ctrl+K)', d: 'Encuentra un animal, un crotal, un prado o una acción escribiendo unas letras.', sel: '#search', k: ['buscar', 'ctrl k', 'busqueda', 'encontrar', 'crotal'], grupo: 'Acción', boton: 'Abrir buscador', act: () => { if (C.palette && C.palette.open) C.palette.open(); }},
  {t: 'Abrir la app del móvil', d: 'La app del ganadero para el móvil: avisos, dónde está cada animal, prados, agua y acciones rápidas (visto, retirar clip, mover el lote), con los mismos datos que esta plataforma.', sel: '#bMovil', k: ['app', 'app del movil', 'movil', 'telefono', 'celular', 'campo'], grupo: 'Acción', boton: 'Abrir la app', act: () => { try { window.open('movil/index.html', '_blank', 'noopener'); } catch (e) { location.href = 'movil/index.html'; } }},
  {t: 'Ver el tráiler', d: 'Una película corta que enseña la finca, el rebaño y la tecnología CUEVA.', sel: '#bTrailer', k: ['trailer', 'video', 'presentacion', 'pelicula'], grupo: 'Acción', boton: 'Ver tráiler', act: () => { try { window.open('trailer.html', '_blank', 'noopener'); } catch (e) { location.href = 'trailer.html'; } }},
  {t: 'Primeros pasos', d: 'Un recorrido corto por lo esencial: hoy, prados y localización, salud, equipos, mapa, certificados, avisos y robótica.', sel: '#guiaFab', k: ['ayuda', 'tutorial', 'empezar', 'recorrido', 'como funciona'], grupo: 'Acción', boton: 'Empezar recorrido', act: () => G.tour('primeros')},
  {t: '¿Qué puede hacer la plataforma?', d: 'Todas las capacidades ordenadas por sección.', sel: '#guiaFab', k: ['capacidades', 'funciones', 'que hace', 'todo'], grupo: 'Acción', boton: 'Ver capacidades', act: () => G.capacidades()},
 ]);

 if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
})();
