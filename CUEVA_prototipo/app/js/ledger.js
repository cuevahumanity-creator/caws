'use strict';
(() => {

const K = [], H0 = []; { let n = 2, c = 0; const isP = x => { for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; };
 while (c < 64) { if (isP(n)) { if (c < 8) H0[c] = ((Math.sqrt(n) % 1) * 4294967296) | 0; K[c] = ((Math.cbrt(n) % 1) * 4294967296) | 0; c++; } n++; } }
const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
const utf8 = s => enc ? enc.encode(s) : new Uint8Array(unescape(encodeURIComponent(s)).split('').map(c => c.charCodeAt(0)));
const sha256 = msg => { const b = typeof msg === 'string' ? utf8(msg) : msg; const l = b.length, nb = ((l + 9 + 63) >> 6) << 6; const m = new Uint8Array(nb); m.set(b); m[l] = 0x80;
 const dv = new DataView(m.buffer); dv.setUint32(nb - 4, (l * 8) >>> 0); dv.setUint32(nb - 8, Math.floor(l / 536870912)); const H = H0.slice(), W = new Int32Array(64);
 for (let o = 0; o < nb; o += 64) { for (let i = 0; i < 16; i++) W[i] = dv.getInt32(o + i * 4);
  for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = (W[i - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + W[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10))) | 0; }
  let [a, bb, c, d, e, f, g, h] = H;
  for (let i = 0; i < 64; i++) { const t1 = (h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
   const t2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0; }
  H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0; }
 return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join(''); };
const canon = v => v === undefined || typeof v === 'function' ? 'null' : v === null || typeof v !== 'object' ? JSON.stringify(v) :
 Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : '{' + Object.keys(v).filter(k => v[k] !== undefined && typeof v[k] !== 'function').sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
C.sha256 = sha256; C.canon = canon;
const subtleHash = async s => { const buf = await crypto.subtle.digest('SHA-256', utf8(s)); return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join(''); };
const hasSubtle = () => { try { return !!(window.crypto && crypto.subtle && crypto.subtle.digest); } catch (e) { return false; } };

const pick = (o, ks) => { const r = {}; ks.forEach(k => { if (o[k] !== undefined && o[k] !== '') r[k] = o[k]; }); return r; };
const strip = o => { const r = {}; Object.keys(o).forEach(k => { if (!k.startsWith('_') && k !== 'pos' && k !== 'hdg') r[k] = o[k]; }); return r; };
const LEGAL = {
 animales: {proj: a => pick(a, ['crotal', 'eid_lf', 'tipo_eid', 'epc_uhf', 'fnac', 'sexo', 'raza', 'madre', 'padre', 'origen', 'rega_origen', 'f_alta', 'f_ident', 'estado', 'baja', 'calif', 'pasaporte']),
  tipo: (o, n) => !o ? (n.estado === 'baja' ? 'baja' : /^Nacido/.test(n.origen || '') ? 'nacimiento' : 'alta') : (!o[1] && n.crotal) ? 'identificacion' : (o[2] !== 'baja' && n.estado === 'baja') ? 'baja' : 'modificacion',
  flags: n => [n.crotal ? 1 : 0, n.estado || '']},
 tratamientos: {proj: strip, tipo: o => o ? 'tratamiento_mod' : 'tratamiento'},
 recetas: {proj: strip, tipo: o => o ? 'receta_mod' : 'receta'},
 pruebas: {proj: strip, tipo: o => o ? 'prueba_mod' : 'prueba'},
 vacunas: {proj: strip, tipo: o => o ? 'vacunacion_mod' : 'vacunacion'},
 visitas: {proj: strip, tipo: o => o ? 'visita_mod' : 'visita'},
 reproduccion: {proj: strip, tipo: () => 'reproduccion'},
 aplicaciones_purin: {proj: strip, tipo: o => o ? 'aplicacion_purin_mod' : 'aplicacion_purin'},
 guias: {proj: g => pick(g, ['numero', 'sentido', 'estado', 'fecha_emision', 'fecha_salida', 'rega_origen', 'rega_destino', 'titular_destino', 'motivo', 'crotales', 'transportista', 'embarque', 'recepcion', 'anulacion']),
  tipo: (o, n) => n.estado === 'Recibida' || n.estado === 'Recepcionada' ? 'movimiento' : 'guia', flags: n => [0, n.estado || ''], only: g => g.estado !== 'Borrador'},
 tramites: {proj: t => pick(t, ['tipo', 'titulo', 'estado', 'firma', 'justificante', 'presentado', 'datos']), tipo: () => 'tramite',
  only: t => ['Validado', 'Presentado', 'Archivado'].includes(t.estado), flags: n => [0, n.estado || '']},
};
const D = () => C.db.data;
const L = () => D().ledger;
let saveT = null; const quietSave = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { C.db.save(); } catch (e) {} }, 600); };
const digest = o => sha256(canon(o)).slice(0, 32);

C.ledger = {
 LEGAL, sha256, canon,
 _init() { const d = D(); if (d.ledger && d.ledger.v) return d.ledger; const E = d.explotacion || {}; const t = C.now();
  const genesis = sha256(`CUEVA-LEDGER|${E.rega || E.rega_demo || 'SIN-REGA'}|${E.nombre || ''}|${t}`);
  d.ledger = {v: 1, alg: 'SHA-256', formato: 'CUEVA-LEDGER/1', creado: t, genesis, base: {seq: 0, hash: genesis}, entries: [], estado: {}, archivos: []}; return d.ledger; },
 head() { const l = L(); if (!l) return {seq: 0, hash: ''}; const e = l.entries[l.entries.length - 1]; return e ? {seq: e.seq, hash: e.hash, t: e.t} : {...l.base}; },
 _h: e => sha256(`${e.prev}|${e.seq}|${e.t}|${e.u}|${e.tipo}|${e.ref || ''}|${canon(e.p)}`),

 append(tipo, payload = {}, ref = '') { const l = this._init(); const h = this.head();
  const e = {seq: h.seq + 1, t: C.now(), u: D().sesion?.usuario || 'sistema', tipo, ref: ref || '', p: JSON.parse(JSON.stringify(payload ?? {})), prev: h.hash};
  e.hash = this._h(e); l.entries.push(e); quietSave(); C.bus?.emit('ledger', e); return {seq: e.seq, hash: e.hash, prev: e.prev}; },

 verify(src) { const l = src || L(); if (!l) return {ok: true, n: 0, errores: [], head: {seq: 0, hash: ''}};
  const err = []; let prev = l.base.hash, seq = l.base.seq;
  for (const e of l.entries) { if (e.seq !== seq + 1) err.push({seq: e.seq, motivo: `Salto de secuencia (esperado ${seq + 1})`});
   if (e.prev !== prev) err.push({seq: e.seq, motivo: 'El enlace «prev» no coincide con el hash del asiento anterior'});
   if (this._h(e) !== e.hash) err.push({seq: e.seq, motivo: 'Contenido alterado: el hash recalculado no coincide'}); prev = e.hash; seq = e.seq; }
  const last = l.entries[l.entries.length - 1];
  return {ok: !err.length, n: l.entries.length, errores: err, head: last ? {seq: last.seq, hash: last.hash} : {...l.base}, base: l.base, desde: l.entries[0]?.t, hasta: last?.t, t: C.now(), alg: 'SHA-256 (JS)'}; },

 async verifyAsync(src) { const r = this.verify(src); if (!hasSubtle()) return {...r, subtle: false};
  const l = src || L(); let bad = 0; for (const e of l.entries) { const hx = await subtleHash(`${e.prev}|${e.seq}|${e.t}|${e.u}|${e.tipo}|${e.ref || ''}|${canon(e.p)}`); if (hx !== e.hash) bad++; }
  return {...r, subtle: true, subtle_ok: bad === 0, subtle_bad: bad, ok: r.ok && bad === 0, alg: 'SHA-256 (JS + WebCrypto)'}; },
 selfTest() { return sha256('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' && sha256('') === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'; },
 forRef(id) { const l = L(); if (!l) return []; return l.entries.filter(e => e.ref === id || (e.tipo === 'inventario_inicial' && Object.values(e.p?.colecciones || {}).some(c => c.some(x => x[0] === id))) || (e.p && (e.p.id === id || (Array.isArray(e.p.animales) && e.p.animales.includes(id)) || (Array.isArray(e.p.datos?.animales) && e.p.datos.animales.includes(id))))); },
 stats() { const l = L(); const s = {}; (l?.entries || []).forEach(e => { s[e.tipo] = (s[e.tipo] || 0) + 1; }); return s; },

 exportObj() { const d = D(), E = d.explotacion || {}, l = this._init(), v = this.verify();
  const body = {formato: 'CUEVA-LEDGER/1', explotacion: {rega: E.rega || E.rega_demo || '', rega_es_demo: !E.rega, nombre: E.nombre, titular: E.titular, municipio: E.municipio},
   generado: C.now(), alg: 'SHA-256', canon: 'JSON canónico (claves ordenadas)', formula: 'hash = SHA256(prev|seq|t|u|tipo|ref|canon(p))', genesis: l.genesis, base: l.base, archivos: l.archivos,
   head: v.head, n: v.n, verificacion: {ok: v.ok, errores: v.errores}, entries: l.entries};
  return {...body, sello: sha256(canon(body))}; },
 exportar() { const o = this.exportObj(); const rega = o.explotacion.rega || 'REGA';
  C.download(`ledger_${rega}_${C.today()}.json`, JSON.stringify(o, null, 1));
  C.download(`ledger_${rega}_${C.today()}_resumen.txt`, this.resumenTxt(o), 'text/plain'); C.audit('exportación', 'ledger', '-', o.sello); return o; },
 resumenTxt(o = this.exportObj()) { return `CUEVA · LIBRO DIGITAL SELLADO · RESUMEN PARA FIRMA\r\nExplotación: ${o.explotacion.nombre} · REGA ${o.explotacion.rega}${o.explotacion.rega_es_demo ? ' (DEMO)' : ''}\r\nGenerado: ${o.generado}\r\nAsientos: ${o.n} · último seq ${o.head.seq}\r\nHash de cabeza (head): ${o.head.hash}\r\nGénesis: ${o.genesis}\r\nVerificación de la cadena: ${o.verificacion.ok ? 'ÍNTEGRA' : 'CON ERRORES (' + o.verificacion.errores.length + ')'}\r\nSELLO SHA-256 del fichero exportado (campo «sello»): ${o.sello}\r\nFórmula: ${o.formula}\r\n\r\nPara dar valor probatorio, el titular firma este resumen (o el JSON) con su certificado electrónico (p.ej. AutoFirma).\r\nFirma del titular: ______________________   Fecha: __________\r\n`; },

 verifyFile(obj) { if (!obj || !Array.isArray(obj.entries) || !obj.base) return {ok: false, errores: [{seq: 0, motivo: 'Formato no reconocido'}]};
  const r = this.verify(obj); const {sello, ...body} = obj; const sOk = sello ? sha256(canon(body)) === sello : null;
  return {...r, sello_ok: sOk, ok: r.ok && sOk !== false}; },

 archivar(hasta) { const l = this._init(); const seg = l.entries.filter(e => e.seq <= hasta); if (!seg.length) return null;
  const last = seg[seg.length - 1]; const file = {formato: 'CUEVA-LEDGER-SEGMENTO/1', base: l.base, entries: seg, head: {seq: last.seq, hash: last.hash}}; file.sello = sha256(canon(file));
  C.download(`ledger_segmento_${l.base.seq + 1}-${last.seq}.json`, JSON.stringify(file)); l.archivos.push({desde: l.base.seq + 1, hasta: last.seq, head: last.hash, sello: file.sello, t: C.now()});
  l.base = {seq: last.seq, hash: last.hash}; l.entries = l.entries.filter(e => e.seq > hasta); this.append('checkpoint', {archivado_hasta: last.seq, sello_segmento: file.sello}); return file; },

 _state(col) { const l = this._init(); return (l.estado[col] ||= {}); },
 _seal(col, obj, forceTipo) { const def = LEGAL[col]; if (!def || !obj || !obj.id) return null; if (def.only && !def.only(obj)) return null;
  const proj = def.proj(obj), dg = digest(proj), st = this._state(col), prev = st[obj.id];
  if (prev && prev[0] === dg) return null; const n = {...obj, ...proj}; const tipo = forceTipo || def.tipo(prev ? [prev[0], prev[1], prev[2]] : null, n);
  st[obj.id] = [dg, ...(def.flags ? def.flags(n) : [0, ''])];
  return this.append(tipo, {col, id: obj.id, accion: prev ? 'modificación' : 'alta', datos: proj, digest: dg}, obj.id); },
 reconcile() { const d = D(); if (!d) return 0; let n = 0; Object.keys(LEGAL).forEach(col => (d[col] || []).forEach(o => { if (this._seal(col, o)) n++; })); return n; },
 _sealInicial() { const d = D(), l = this._init(); if (l.entries.length || l.base.seq) return; const E = d.explotacion || {};
  const inv = {}; Object.keys(LEGAL).forEach(col => { const st = this._state(col); inv[col] = (d[col] || []).filter(o => o.id && (!LEGAL[col].only || LEGAL[col].only(o))).map(o => { const p = LEGAL[col].proj(o), dg = digest(p); st[o.id] = [dg, ...(LEGAL[col].flags ? LEGAL[col].flags({...o, ...p}) : [0, ''])]; return [o.id, dg]; }); });
  this.append('apertura', {explotacion: {rega: E.rega || E.rega_demo || '', nombre: E.nombre, titular: E.titular}, nota: 'Apertura del libro digital: sello del estado inicial (incluye histórico de demostración si lo hay)', demo: !!d.demo});
  this.append('inventario_inicial', {colecciones: inv}); },
 _lfBuf: [], _lfSeen: {},
 _onRead(r) { if (!r || r.tipo !== 'LF' || !r.animal) return; const d = D(); const lec = (d.lectores || []).find(x => x.id === r.lector); const manga = /manga/i.test(lec?.montaje || r.lector || '');
  if (!manga && !r.paso) return; const a = (d.animales || []).find(x => x.id === r.animal);
  const key = r.animal + '|' + (r.paso || r.lector); const now = Date.now(); const win = manga ? 60e3 : 6 * 3.6e6; if (this._lfSeen[key] && now - this._lfSeen[key] < win) return; this._lfSeen[key] = now;
  const it = {t: r.t, crotal: a?.crotal || '', eid: r.tag, lector: r.lector, paso: r.paso || null, sentido: r.sentido || null};
  if (manga) this.append('lectura_lf', {...it, lugar: 'manga', contexto: r.contexto || null}, r.animal); else { this._lfBuf.push(it); if (this._lfBuf.length >= 25) this._flushLF(); } },
 _flushLF() { if (!this._lfBuf.length) return; const it = this._lfBuf.splice(0); this.append('lecturas_lf_paso', {n: it.length, lecturas: it}); },
 hooked: false,

 hook() { if (this.hooked || !C.db || !C.db.data) return; this.hooked = true; this._init(); this._sealInicial(); this.reconcile();
  const up = C.db.upsert, rm = C.db.remove;
  C.db.upsert = function (name, obj) { const r = up.call(this, name, obj); if (LEGAL[name]) { try { const stored = C.db.get(name, r.id) || r; C.ledger._seal(name, stored); } catch (e) { console.warn('ledger', e); } } return r; };
  C.db.remove = function (name, id) { const old = LEGAL[name] ? C.db.get(name, id) : null; const r = rm.call(this, name, id);
   if (old) { try { const st = C.ledger._state(name); C.ledger.append('eliminacion', {col: name, id, datos: LEGAL[name].proj(old), aviso: 'Eliminación de un registro con valor legal'}, id); delete st[id]; } catch (e) { console.warn('ledger', e); } } return r; };
  let rt = null; C.bus.on('data', () => { clearTimeout(rt); rt = setTimeout(() => this.reconcile(), 350); });
  C.bus.on('read', r => { try { this._onRead(r); } catch (e) { console.warn('ledger', e); } });
  setInterval(() => this._flushLF(), 10 * 60e3); window.addEventListener('beforeunload', () => this._flushLF());
  if (!this.selfTest()) console.error('CUEVA ledger: autotest SHA-256 fallido'); },
};
})();
