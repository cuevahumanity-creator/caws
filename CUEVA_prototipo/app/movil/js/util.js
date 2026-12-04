'use strict';
const M = window.M = window.M || {};
M.vistas = {};

M.$ = (s, r = document) => r.querySelector(s);
M.$$ = (s, r = document) => [...r.querySelectorAll(s)];
M.esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[m]));
M.num = (n, d = 0) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('es-ES', {minimumFractionDigits: d, maximumFractionDigits: d});
M.ts = v => v == null ? null : typeof v === 'number' ? v : new Date(v).getTime();
M.hace = v => { const t = M.ts(v); if (!t) return '—'; const m = (Date.now() - t) / 6e4;
 if (m < 1) return 'ahora mismo'; if (m < 60) return `hace ${m | 0} min`; if (m < 1440) return `hace ${(m / 60) | 0} h`; const d = (m / 1440) | 0; return d === 1 ? 'ayer' : `hace ${d} días`; };
M.fecha = (v, o = {day: 'numeric', month: 'short'}) => { const t = M.ts(v); if (!t) return '—'; const d = new Date(t); if (!o.year && d.getFullYear() !== new Date().getFullYear()) o = {...o, year: 'numeric'}; return d.toLocaleDateString('es-ES', o); };
M.hora = v => { const t = M.ts(v); return t ? new Date(t).toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'}) : '—'; };
M.dias = (a, b = Date.now()) => Math.max(0, Math.round((M.ts(b) - M.ts(a)) / 864e5));
M.iso = d => new Date(d).toISOString().slice(0, 10);
M.reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
M.vibrar = (ms = 8) => { try { if (M.pref('vibrar', true) && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); } catch (e) {   } };
M.pref = (k, def) => { try { const v = localStorage.getItem('cueva.movil.' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } };
M.setPref = (k, v) => { try { localStorage.setItem('cueva.movil.' + k, JSON.stringify(v)); } catch (e) {   } };
M.debounce = (f, ms = 120) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
M.plural = (n, s, p) => `${M.num(n)} ${n === 1 ? s : (p || s + 's')}`;
M.cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';

M.crotal = (c, html = true) => { if (!c) return html ? '<span class="tenue">sin crotal</span>' : 'sin crotal'; const s = String(c).replace(/\s+/g, '');
 const a = s.slice(0, 4), b = s.slice(4, -4), z = s.slice(-4); return html ? `${M.esc(a)} ${M.esc(b)} <b>${M.esc(z)}</b>` : `${a} ${b} ${z}`; };
M.corto = c => c ? String(c).replace(/\s+/g, '').slice(-4) : '—';

const P = {
 hoy: '<circle cx="12" cy="11" r="3.6"/><path d="M12 3.2v1.6M5.9 5.6l1.1 1.1M18.1 5.6 17 6.7M3.4 11H5M19 11h1.6"/><path d="M2.6 19.6c2.6-2.9 5.8-4.2 9.4-4.2s6.8 1.3 9.4 4.2"/>',
 mapa: '<path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/>',
 rebano: '<path d="M6.8 7.2C5.1 6.7 4 5.4 4 3.8M17.2 7.2c1.7-.5 2.8-1.8 2.8-3.4"/><path d="M6.6 9.2 3 9.8c.8 1.4 2.3 2 3.9 1.6M17.4 9.2l3.6.6c-.8 1.4-2.3 2-3.9 1.6"/><path d="M7 8.2C7 7 8 6.3 9.2 6.3h5.6C16 6.3 17 7 17 8.2l-.5 5.8h-9z"/><rect x="7.2" y="13.6" width="9.6" height="6.6" rx="3.3"/><path d="M10.4 17h.01M13.6 17h.01"/>',
 avisos: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2.1H4.4z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
 mas: '<rect x="4" y="4" width="6.6" height="6.6" rx="2"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="2"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="2"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="2"/>',
 buscar: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
 cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
 chev: '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
 abajo: '<path d="m5.5 9 6.5 6.5L18.5 9"/>',
 atras: '<path d="M15 5.5 8.5 12l6.5 6.5"/>',
 check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 visto: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 vet: '<path d="M5.5 3.5v5a4.5 4.5 0 0 0 9 0v-5"/><path d="M10 13v2.5a4.5 4.5 0 0 0 9 0V13"/><circle cx="19" cy="10.8" r="2.2"/>',
 nota: '<path d="M5 4.5h10l4 4v11H5z"/><path d="M15 4.5v4h4M8.5 12.5h7M8.5 16h5"/>',
 clip: '<path d="M12 3.2a2 2 0 0 1 2 2v1.4l3 2.4v9.3a2.2 2.2 0 0 1-2.2 2.2H9.2A2.2 2.2 0 0 1 7 18.3V9l3-2.4V5.2a2 2 0 0 1 2-2z"/><circle cx="12" cy="6.3" r=".6"/><rect x="9.3" y="12" width="5.4" height="4" rx="1"/>',
 bateria: '<rect x="3" y="7.5" width="16" height="9" rx="2.5"/><path d="M21 10.5v3"/>',
 gota: '<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/>',
 puerta: '<path d="M3.5 20V5.5M20.5 20V5.5"/><path d="M3.5 8.5h17M3.5 13h17M3.5 17.5h17"/><path d="M3.5 17.5l17-9"/>',
 neurona: '<circle cx="12" cy="12" r="1.8"/><path d="M12 14v6.5"/><path d="M8.6 15.4a4.8 4.8 0 0 1 0-6.8M15.4 8.6a4.8 4.8 0 0 1 0 6.8M5.7 18.3a8.9 8.9 0 0 1 0-12.6M18.3 5.7a8.9 8.9 0 0 1 0 12.6"/>',
 sinsenal: '<path d="M8.6 15.4a4.8 4.8 0 0 1 0-6.8M15.4 8.6a4.8 4.8 0 0 1 0 6.8M5.7 18.3a8.9 8.9 0 0 1 0-12.6M18.3 5.7a8.9 8.9 0 0 1 0 12.6"/><path d="M3.5 3.5l17 17"/>',
 termo: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7.5"/>',
 actividad: '<path d="M3 12h4l2.5-6 5 12 2.5-6h4"/>',
 ubicar: '<circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
 capas: '<path d="M12 3.5 3 8.5l9 5 9-5z"/><path d="m3 13 9 5 9-5"/>',
 compartir: '<path d="M12 15V3.8M7.5 8.2 12 3.8l4.5 4.4"/><path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/>',
 imprimir: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
 qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 20h1M20 14v1"/>',
 certificado: '<circle cx="12" cy="9.5" r="6"/><path d="m9.4 9.6 1.8 1.8 3.4-3.6"/><path d="M8.3 14.4 7 21l5-2.6 5 2.6-1.3-6.6"/>',
 luna: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
 sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
 auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
 letra: '<path d="M3.5 19 8.5 5l5 14M5.3 14.5h6.4"/><path d="M15 19l3-8 3 8M15.9 16.6h4.2"/>',
 play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
 externo: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13"/><path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
 ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
 info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6h.01"/>',
 alerta: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2h.01"/>',
 prado: '<path d="M2.5 19.5h19"/><path d="M5 19.5c0-2.5.9-4.6 2.2-6.2M8.3 19.5c0-3.2.6-5.8 2-8.3M14.6 19.5c0-3.2-.5-5.8-2-8.3M17.7 19.5c0-2.5-.8-4.5-2-6M20.5 19.5c0-1.8-.5-3.3-1.5-4.5"/>',
 reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 nube: '<path d="M7 18a4 4 0 0 1-.6-8A5.6 5.6 0 0 1 17 9a4.5 4.5 0 0 1 .5 9z"/>',
 lluvia: '<path d="M7 15a4 4 0 0 1-.6-8A5.6 5.6 0 0 1 17 6a4.5 4.5 0 0 1 .5 9z"/><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>',
 viento: '<path d="M3 9h11a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 17h7"/>',
 corazon: '<path d="M12 20s-7.5-4.6-9-9.6C2 6.9 4.3 4.5 7.3 4.5c2 0 3.6 1.2 4.7 2.8 1.1-1.6 2.7-2.8 4.7-2.8 3 0 5.3 2.4 4.3 5.9-1.5 5-9 9.6-9 9.6z"/>',
 estrella: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
 pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
 fuera: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><path d="M9.6 7.6l4.8 4.8M14.4 7.6l-4.8 4.8"/>',
 copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
 deshacer: '<path d="M9 7.5 4.5 12 9 16.5"/><path d="M4.5 12H15a4.5 4.5 0 0 1 0 9h-2"/>',
 mas1: '<path d="M12 5v14M5 12h14"/>',
 encuadre: '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>',
 equipos: '<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9.5 2.5V6M14.5 2.5V6M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5"/>',
 mensaje: '<path d="M4 5.5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
 lote: '<circle cx="8" cy="9" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.8 19c.6-3 2.6-4.8 5.2-4.8s4.6 1.8 5.2 4.8M14 14.6c.8-.4 1.6-.6 2.5-.6 2.2 0 3.9 1.6 4.4 4.5"/>',
 calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 casa: '<path d="M3 11.5 12 4.5l9 7"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
 movil: '<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.6"/><path d="M10.5 18h3"/>',
 flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
 papelera: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
};
M.icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[n] || P.info}</svg>`;
M.marca = () => '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="1" y="1" width="34" height="34" rx="11" fill="var(--brand)"/><path d="M24.9 12.2A9 9 0 1 0 24.9 23.8" fill="none" stroke="var(--on-brand)" stroke-width="2.6" stroke-linecap="round"/><path d="M21.7 14.9A4.8 4.8 0 1 0 21.7 21.1" fill="none" stroke="var(--on-brand)" stroke-width="2" stroke-linecap="round" opacity=".7"/><circle cx="27.2" cy="18" r="2.3" fill="var(--hay)"/></svg>';

M.ESTADO = {
 urgente: {txt: 'Urgente', cls: 'mal', ic: 'alerta', orden: 0},
 aviso: {txt: 'A mirar', cls: 'aviso', ic: 'visto', orden: 1},
 sin_senal: {txt: 'Sin señal', cls: 'gris', ic: 'sinsenal', orden: 2},
 ok: {txt: 'Bien', cls: 'bien', ic: 'check', orden: 3},
};
M.est = e => M.ESTADO[e] || M.ESTADO.ok;
M.chip = (e, extra = '') => { const s = M.est(e); return `<span class="chip ${s.cls} ${extra}">${s.txt}</span>`; };

const CAPA = [
 [/limus/i, '#b8662f', '#d98b4e'], [/asturiana/i, '#7a4a2c', '#a0683f'], [/parda/i, '#7d6a58', '#a08a72'],
 [/tudanca/i, '#55504b', '#837a70'], [/pirenaica/i, '#c48a43', '#e0b26e'], [/monchina/i, '#4a2f22', '#74503c'],
 [/cruz/i, '#8c5a3c', '#5e5048'], [/charol|blanc/i, '#d8cdb8', '#f1e8d6'],
];
M.capa = raza => { const c = CAPA.find(([r]) => r.test(raza || '')); return c ? [c[1], c[2]] : ['#8a7258', '#a78d70']; };
M.avatar = (a, tam = 'm') => { if (!a) return ''; const [c1, c2] = M.capa(a.raza); const ini = (a.nombre || '?').trim()[0]?.toUpperCase() || '?';
 const claro = /charol|blanc|pirenaica/i.test(a.raza || ''); const cruz = /cruz/i.test(a.raza || '');
 const bg = cruz ? `linear-gradient(135deg,${c1} 0 50%,${c2} 50% 100%)` : `radial-gradient(120% 120% at 30% 20%,${c2},${c1})`;
 return `<span class="ava ${tam} e-${M.esc(a.estado || 'ok')}" style="background:${bg};color:${claro ? '#3b2a1a' : '#fffaf0'}" aria-hidden="true">${M.esc(ini)}${a.sexo === 'M' ? '<i class="sx">♂</i>' : ''}</span>`; };
M.la = a => a?.sexo === 'M' ? 'lo' : 'la';
M.cat = a => { const c = a?.categoria || ''; if (/toro/i.test(c)) return 'Toro'; if (/novill/i.test(c)) return 'Novilla'; if (/tern/i.test(c)) return a.sexo === 'M' ? 'Ternero' : 'Ternera'; if (/vaca/i.test(c)) return 'Vaca'; return c || 'Animal'; };
M.loteNombre = l => ({casa: 'Lote de casa', otros: 'Resto del rebaño'}[l] || (l ? M.cap(String(l)) : 'Sin lote'));

M.toast = (msg, o = {}) => { const box = M.$('#toasts'); const t = document.createElement('div'); t.className = 'toast ' + (o.tipo || ''); t.setAttribute('role', 'status');
 t.innerHTML = `${o.icono !== false ? M.icon(o.icono || (o.tipo === 'mal' ? 'alerta' : 'check')) : ''}<span>${msg}</span>${o.deshacer ? '<button class="t-btn">Deshacer</button>' : ''}`;
 box.appendChild(t); requestAnimationFrame(() => t.classList.add('on'));
 const quitar = () => { t.classList.remove('on'); setTimeout(() => t.remove(), 300); };
 if (o.deshacer) M.$('.t-btn', t).onclick = () => { quitar(); o.deshacer(); };
 setTimeout(quitar, o.ms || (o.deshacer ? 5200 : 2600)); return t; };

M.hojas = [];
M.hoja = (o = {}) => {
 const capa = document.createElement('div'); capa.className = 'hoja-capa'; const prev = document.activeElement;
 capa.innerHTML = `<div class="hoja-fondo"></div><section class="hoja ${o.clase || ''} ${o.alto ? 'alta' : ''}" role="dialog" aria-modal="true" aria-label="${M.esc(o.titulo || 'Detalle')}" tabindex="-1">
  <div class="hoja-asa" aria-hidden="true"><span></span></div>
  ${o.titulo != null ? `<header class="hoja-cab"><h2>${o.tituloHtml || M.esc(o.titulo)}</h2><button class="b-icono hoja-x" aria-label="Cerrar">${M.icon('cerrar')}</button></header>` : `<button class="b-icono hoja-x flota" aria-label="Cerrar">${M.icon('cerrar')}</button>`}
  <div class="hoja-cuerpo"></div>${o.pie ? '<footer class="hoja-pie"></footer>' : ''}</section>`;
 const hoja = M.$('.hoja', capa), cuerpo = M.$('.hoja-cuerpo', capa);
 if (typeof o.contenido === 'string') cuerpo.innerHTML = o.contenido; else if (o.contenido) cuerpo.appendChild(o.contenido);
 if (o.pie) { const pie = M.$('.hoja-pie', capa); if (typeof o.pie === 'string') pie.innerHTML = o.pie; else pie.appendChild(o.pie); }
 document.body.appendChild(capa); document.body.classList.add('con-hoja');
 let cerrada = false;
 const api = {el: hoja, cuerpo, capa, pie: M.$('.hoja-pie', capa),
  cerrar(desdeHistorial) { if (cerrada) return; cerrada = true; M.hojas = M.hojas.filter(h => h !== api);
   capa.classList.remove('on'); hoja.style.transform = ''; setTimeout(() => { capa.remove(); if (!M.hojas.length) document.body.classList.remove('con-hoja'); }, M.reducido() ? 0 : 320);
   if (!desdeHistorial && history.state?.hoja) history.back(); o.alCerrar?.(); try { prev?.focus?.({preventScroll: true}); } catch (e) {   } },
  titulo(t) { const h = M.$('.hoja-cab h2', capa); if (h) h.innerHTML = t; } };
 M.hojas.push(api);
 history.pushState({...(history.state || {}), hoja: M.hojas.length}, '');
 requestAnimationFrame(() => requestAnimationFrame(() => { capa.classList.add('on'); hoja.focus({preventScroll: true}); }));
 M.$('.hoja-fondo', capa).onclick = () => api.cerrar(); M.$('.hoja-x', capa).onclick = () => api.cerrar();
 capa.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); api.cerrar(); }
  if (e.key === 'Tab') { const f = M.$$('button,a[href],input,select,textarea,[tabindex="0"]', hoja).filter(x => !x.disabled && x.offsetParent); if (!f.length) return;
   if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } });

 let y0 = null, dy = 0, t0 = 0;
 const ini = e => { if (e.target.closest('button,a,input,select,textarea,.no-arrastre')) return; const enCab = e.target.closest('.hoja-asa,.hoja-cab');
  if (!enCab && cuerpo.scrollTop > 0) return; y0 = e.touches ? e.touches[0].clientY : e.clientY; dy = 0; t0 = Date.now(); hoja.classList.add('arrastrando'); };
 const mov = e => { if (y0 == null) return; const y = e.touches ? e.touches[0].clientY : e.clientY; dy = Math.max(0, y - y0);
  if (dy > 4 && e.cancelable) e.preventDefault(); hoja.style.transform = `translateY(${dy}px)`; };
 const fin = () => { if (y0 == null) return; hoja.classList.remove('arrastrando'); const v = dy / Math.max(1, Date.now() - t0);
  if (dy > 120 || v > .6) api.cerrar(); else hoja.style.transform = ''; y0 = null; };
 hoja.addEventListener('touchstart', ini, {passive: true}); hoja.addEventListener('touchmove', mov, {passive: false}); hoja.addEventListener('touchend', fin);
 M.$('.hoja-asa', capa).addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; ini(e); const mm = ev => mov(ev), uu = () => { fin(); removeEventListener('pointermove', mm); removeEventListener('pointerup', uu); }; addEventListener('pointermove', mm); addEventListener('pointerup', uu); });
 return api;
};
M.cerrarHojas = () => [...M.hojas].reverse().forEach(h => h.cerrar(true));
addEventListener('popstate', () => { const n = history.state?.hoja || 0; while (M.hojas.length > n) M.hojas[M.hojas.length - 1].cerrar(true); });

M.pedirTexto = (o) => new Promise(res => { const f = document.createElement('form'); f.className = 'form-nota';
 f.innerHTML = `<label class="lbl" for="tx_n">${M.esc(o.etiqueta || 'Texto')}</label><textarea id="tx_n" rows="4" maxlength="600" placeholder="${M.esc(o.ph || '')}" required></textarea>
  ${o.sugerencias ? `<div class="sugerencias">${o.sugerencias.map(s => `<button type="button" class="chip sel">${M.esc(s)}</button>`).join('')}</div>` : ''}
  <button class="boton prim ancho" type="submit">${M.icon('check')}${M.esc(o.boton || 'Guardar')}</button>`;
 let ok = false; const h = M.hoja({titulo: o.titulo || 'Añadir nota', contenido: f, alCerrar: () => res(ok ? M.$('textarea', f).value.trim() : null)});
 const ta = M.$('textarea', f); setTimeout(() => ta.focus(), 350);
 M.$$('.sugerencias button', f).forEach(b => b.onclick = () => { ta.value = (ta.value ? ta.value.trim() + ' ' : '') + b.textContent + ' '; ta.focus(); });
 f.onsubmit = e => { e.preventDefault(); if (!ta.value.trim()) return; ok = true; h.cerrar(); }; });

M.spark = (serie, o = {}) => { const W = o.w || 320, H = o.h || 84, pad = 4; if (!serie || serie.length < 2) return `<div class="spark-vacia">Sin datos todavía</div>`;
 const xs = serie.map(p => M.ts(p[0])), ys = serie.map(p => +p[1]); let mn = Math.min(...ys), mx = Math.max(...ys);
 if (o.banda) { mn = Math.min(mn, o.banda[0]); mx = Math.max(mx, o.banda[1]); } const r = (mx - mn) || 1; mn -= r * .08; mx += r * .08;
 const x0 = xs[0], x1 = xs[xs.length - 1] || x0 + 1, X = t => pad + (W - 2 * pad) * (t - x0) / ((x1 - x0) || 1), Y = v => H - pad - (H - 2 * pad) * (v - mn) / (mx - mn);
 const d = serie.map((p, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)} ${Y(ys[i]).toFixed(1)}`).join('');
 const area = `${d}L${X(x1).toFixed(1)} ${H - pad}L${X(x0).toFixed(1)} ${H - pad}Z`; const id = 'g' + Math.random().toString(36).slice(2, 7);
 const last = serie[serie.length - 1]; const dias = o.dias ? Array.from({length: 7}, (_, k) => { const t = x1 - (6 - k) * 864e5; return X(t); }) : [];
 return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${M.esc(o.label || 'Gráfica')}">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.color || 'var(--brand)'}" stop-opacity=".28"/><stop offset="1" stop-color="${o.color || 'var(--brand)'}" stop-opacity="0"/></linearGradient></defs>
  ${o.banda ? `<rect class="banda" x="0" y="${Y(o.banda[1]).toFixed(1)}" width="${W}" height="${(Y(o.banda[0]) - Y(o.banda[1])).toFixed(1)}"/>` : ''}
  ${dias.map(x => `<line class="dia" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="0" y2="${H}"/>`).join('')}
  <path d="${area}" fill="url(#${id})"/><path class="linea" d="${d}" stroke="${o.color || 'var(--brand)'}" vector-effect="non-scaling-stroke"/>
  <circle class="punto" cx="${X(M.ts(last[0])).toFixed(1)}" cy="${Y(+last[1]).toFixed(1)}" r="3.2" fill="${o.color || 'var(--brand)'}"/></svg>`; };

M.banda = serie => { if (!serie || serie.length < 6) return null; const corte = M.ts(serie[serie.length - 1][0]) - 864e5;
 const v = serie.filter(p => M.ts(p[0]) < corte).map(p => +p[1]).sort((a, b) => a - b); if (v.length < 4) return null;
 const q = f => v[Math.min(v.length - 1, Math.max(0, Math.round(f * (v.length - 1))))]; return [q(.15), q(.85)]; };

M.copiar = async txt => { try { await navigator.clipboard.writeText(txt); return true; } catch (e) {
 const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
 let ok = false; try { ok = document.execCommand('copy'); } catch (x) { ok = false; } ta.remove(); return ok; } };
M.compartir = async ({titulo, texto}) => { if (navigator.share) { try { await navigator.share({title: titulo, text: texto}); return 'compartido'; } catch (e) { if (e.name === 'AbortError') return 'cancelado'; } }
 return (await M.copiar(texto)) ? 'copiado' : 'error'; };

M._cargados = {};
M.script = src => M._cargados[src] ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = () => { delete M._cargados[src]; ko(new Error('No se pudo cargar ' + src)); }; document.head.appendChild(s); });
M.scripts = list => Promise.all(list.map(M.script));
M.css = href => M._cargados[href] ||= new Promise((ok, ko) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = ok; l.onerror = ko; document.head.appendChild(l); });

document.addEventListener('pointerdown', e => { const t = e.target.closest('.toca'); if (t) t.classList.add('pulsado'); }, {passive: true});
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, () => M.$$('.pulsado').forEach(x => x.classList.remove('pulsado')), {passive: true}));
