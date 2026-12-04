'use strict';
const C = window.C = {};


C.$ = (s, r = document) => r.querySelector(s);
C.$$ = (s, r = document) => [...r.querySelectorAll(s)];
C.esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
C.fmt = (n, d = 0) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('es-ES', {minimumFractionDigits: d, maximumFractionDigits: d});
C.eur = n => C.fmt(n, 2) + ' €';
C.uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
C.today = () => new Date().toISOString().slice(0, 10);
C.now = () => new Date().toISOString();
C.dt = s => s ? new Date(s).toLocaleString('es-ES', {day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit'}) : '—';
C.d = s => s ? new Date(s).toLocaleDateString('es-ES') : '—';
C.ago = s => { if (!s) return '—'; const m = (Date.now() - new Date(s)) / 6e4; if (m < 1) return 'ahora'; if (m < 60) return `hace ${m|0} min`; if (m < 1440) return `hace ${(m/60)|0} h`; return `hace ${(m/1440)|0} d`; };
C.daysBetween = (a, b = new Date()) => Math.floor((new Date(b) - new Date(a)) / 864e5);
C.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
C.rnd = (a, b) => a + Math.random() * (b - a);
C.pick = a => a[(Math.random() * a.length) | 0];
C.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
C.download = (name, content, type = 'application/json') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], {type})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
C.csv = rows => rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');


C.geo = {
  ll2utm(lon, lat) { const a=6378137,f=1/298.257222101,k0=.9996,n=f/(2-f),A=a/(1+n)*(1+n*n/4+n**4/64);
    const al=[n/2-2*n*n/3+5*n**3/16,13*n*n/48-3*n**3/5,61*n**3/240],e=Math.sqrt(f*(2-f));
    const phi=lat*Math.PI/180,lam=(lon+3)*Math.PI/180,t=Math.sinh(Math.atanh(Math.sin(phi))-e*Math.atanh(e*Math.sin(phi)));
    const xi=Math.atan2(t,Math.cos(lam)),eta=Math.atanh(Math.sin(lam)/Math.sqrt(1+t*t));let X=xi,E=eta;
    for(let j=1;j<=3;j++){X+=al[j-1]*Math.sin(2*j*xi)*Math.cosh(2*j*eta);E+=al[j-1]*Math.cos(2*j*xi)*Math.sinh(2*j*eta)}
    return [500000+k0*A*E,k0*A*X]; },
  utm2ll(x, y) { const a=6378137,f=1/298.257222101,k0=.9996,n=f/(2-f),A=a/(1+n)*(1+n*n/4+n**4/64);
    const be=[n/2-2*n*n/3+37*n**3/96,n*n/48+n**3/15,17*n**3/480],de=[2*n-2*n*n/3-2*n**3,7*n*n/3-8*n**3/5,56*n**3/15];
    const xi=y/(k0*A),eta=(x-500000)/(k0*A);let X=xi,E=eta;
    for(let j=1;j<=3;j++){X-=be[j-1]*Math.sin(2*j*xi)*Math.cosh(2*j*eta);E-=be[j-1]*Math.cos(2*j*xi)*Math.sinh(2*j*eta)}
    const chi=Math.asin(Math.sin(X)/Math.cosh(E));let lat=chi;for(let j=1;j<=3;j++)lat+=de[j-1]*Math.sin(2*j*chi);
    return [-3+Math.atan2(Math.sinh(E),Math.cos(X))*180/Math.PI, lat*180/Math.PI]; },
  z(lon, lat) { const D = window.CUEVA_GIS?.dem; if (!D) return null; const [x, y] = C.geo.ll2utm(lon, lat);
    const fx=(x-D.x0)/D.cell, fy=(y-D.y0)/D.cell; if (fx<0||fy<0||fx>D.nx-1||fy>D.ny-1) return null;
    const i=Math.min(D.nx-2,fx|0), j=Math.min(D.ny-2,fy|0), tx=fx-i, ty=fy-j, g=(a,b)=>D.z[b*D.nx+a];
    return g(i,j)*(1-tx)*(1-ty)+g(i+1,j)*tx*(1-ty)+g(i,j+1)*(1-tx)*ty+g(i+1,j+1)*tx*ty; },
  dist(a, b) { const [x1,y1]=C.geo.ll2utm(a[0],a[1]),[x2,y2]=C.geo.ll2utm(b[0],b[1]); return Math.hypot(x2-x1,y2-y1); },
  inRing(p, r) { let ins=false; for (let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j]; if(((yi>p[1])!==(yj>p[1]))&&(p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi)) ins=!ins;} return ins; },
  inGeom(p, g) { if (!g) return false; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    return polys.some(poly => C.geo.inRing(p, poly[0]) && !poly.slice(1).some(h => C.geo.inRing(p, h))); },
  bbox(g) { const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; let b=[180,90,-180,-90];
    polys.forEach(p=>p[0].forEach(([x,y])=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)})); return b; },
  randomIn(g) { const b = C.geo.bbox(g); for (let k=0;k<500;k++){const p=[C.rnd(b[0],b[2]),C.rnd(b[1],b[3])]; if (C.geo.inGeom(p,g)) return p;} return [(b[0]+b[2])/2,(b[1]+b[3])/2]; },
  areaM2(g) { const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; let s=0;
    polys.forEach(p=>p.forEach((r,k)=>{const u=r.map(([x,y])=>C.geo.ll2utm(x,y));let a=0;for(let i=0;i<u.length-1;i++)a+=u[i][0]*u[i+1][1]-u[i+1][0]*u[i][1];s+=(k?-1:1)*Math.abs(a/2)})); return s; },
  centroid(g) { const b = C.geo.bbox(g); const c=[(b[0]+b[2])/2,(b[1]+b[3])/2]; return C.geo.inGeom(c,g)?c:C.geo.randomIn(g); },
};


const KEY = 'cueva.ganado.v3';
C.db = {
  data: null,
  load() { try { const s = localStorage.getItem(KEY); if (s) { this.data = JSON.parse(s); this._lastW = this.data?._w || null; } } catch (e) { console.warn('localStorage no disponible', e); } return this.data; },


  save() { if (this._noSave || !this.data) return; try { const prev = localStorage.getItem(KEY);
    if (prev && this._lastW && !prev.includes('"_w":"' + this._lastW + '"')) { const ok = this.adoptar(prev); if (ok) return; }
    const w = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); this.data._w = w; this._lastW = w; localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) {   } },

  adoptar(txt) { let nd; try { nd = JSON.parse(txt); } catch (e) { return false; } if (!nd || typeof nd !== 'object' || !this.data) return false;
   clearTimeout(this._t); clearTimeout(this._tq); const cur = this.data; Object.keys(cur).forEach(k => { delete cur[k]; }); Object.assign(cur, nd); this._lastW = nd._w || null;
   try { C.bus.emit('datos-externos'); C.bus.emit('data'); } catch (e) { console.error(e); } return true; },
  _t: null,
  touch() { clearTimeout(this._t); this._t = setTimeout(() => this.save(), 400); C.bus.emit('data'); },
  col(name) { return (this.data[name] ||= []); },
  get(name, id) { return this.col(name).find(x => x.id === id); },
  upsert(name, obj) { const c = this.col(name); const i = c.findIndex(x => x.id === obj.id); if (!obj.id) obj.id = C.uid(name.slice(0, 3));
    obj._mod = C.now(); if (i >= 0) c[i] = {...c[i], ...obj}; else { obj._alta = obj._alta || C.now(); c.push(obj); }
    C.audit(i >= 0 ? 'modificación' : 'alta', name, obj.id); this.touch(); return obj; },
  remove(name, id) { this.data[name] = this.col(name).filter(x => x.id !== id); C.audit('baja', name, id); this.touch(); },
  reset() { this._noSave = true; try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); },
};

if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('storage', e => { if (e.key !== KEY || !e.newValue || !C.db.data) return;
 try { if (JSON.parse(e.newValue)?._w === C.db._lastW) return; } catch (x) { return; } if (!C.db.adoptar(e.newValue)) return;
 clearTimeout(C.db._rr); C.db._rr = setTimeout(() => { const ae = document.activeElement; const ocupado = document.querySelector('#modal.on') || (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && document.getElementById('main')?.contains(ae));
  if (!ocupado) C.render(); else C.db._pendRender = true; }, 400); });
C.audit = (accion, coleccion, id, detalle = '') => {
  const a = (C.db.data.auditoria ||= []); a.unshift({t: C.now(), usuario: C.db.data.sesion?.usuario || 'sistema', accion, coleccion, id, detalle});
  if (a.length > 800) a.length = 800;
};


C.bus = { h: {}, on(e, f) { (this.h[e] ||= []).push(f); }, emit(e, d) { (this.h[e] || []).forEach(f => { try { f(d); } catch (x) { console.error(x); } }); } };


C.toast = (msg, cls = '') => { const h = typeof document !== 'undefined' && C.$('#toasts'); if (!h) { console.info('[CUEVA]', String(msg).replace(/<[^>]+>/g, '')); return; } const t = document.createElement('div'); t.className = 'toast ' + cls; t.innerHTML = msg; h.appendChild(t); setTimeout(() => t.remove(), 4800); };

C.modal = (title, body, buttons = []) => {
  const m = C.$('#modal'); if (!m) return null; m.innerHTML = `<div class="box"><div class="hd"><h2>${title}</h2><button class="btn s" data-x>✕</button></div><div class="bd">${typeof body === 'string' ? body : ''}</div><div class="ft"></div></div>`;
  if (typeof body !== 'string') C.$('.bd', m).appendChild(body);
  const ft = C.$('.ft', m); buttons.forEach(b => { const e = document.createElement('button'); e.className = 'btn ' + (b.cls || ''); e.textContent = b.label; e.onclick = () => { if (b.fn && b.fn() === false) return; C.closeModal(); }; ft.appendChild(e); });
  C.$('[data-x]', m).onclick = C.closeModal; m.classList.add('on'); m.onclick = e => { if (e.target === m) C.closeModal(); };
  return m;
};
C.closeModal = () => C.$('#modal')?.classList.remove('on');


C.table = (rows, cols, opts = {}) => {
  const wrap = document.createElement('div'); let sortK = opts.sort || null, dir = 1, q = '';
  const draw = () => {
    let r = rows.filter(x => !q || JSON.stringify(x).toLowerCase().includes(q));
    if (sortK) { const c = cols.find(c => c.k === sortK); const val = x => c.s ? c.s(x) : x[sortK]; r = [...r].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * dir); }
    wrap.querySelector('.tw').innerHTML = `<table class="t"><thead><tr>${cols.map(c => `<th data-k="${c.k}" style="${c.w ? 'width:' + c.w : ''}">${c.t}${sortK === c.k ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
    <tbody>${r.length ? r.map(x => `<tr data-id="${C.esc(x.id)}">${cols.map(c => `<td class="${c.n ? 'n' : ''}">${c.f ? c.f(x) : C.esc(x[c.k])}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" class="empty">Sin registros</td></tr>`}</tbody></table>`;
    wrap.querySelector('.cnt').textContent = `${r.length} de ${rows.length}`;
  };
  wrap.innerHTML = `<div class="tb">${opts.search !== false ? '<input class="in" placeholder="Buscar…" style="width:240px">' : ''}<span class="muted small cnt"></span><span class="sp"></span><span class="tbx"></span></div><div class="tw" style="${opts.h ? 'max-height:' + opts.h : ''}"></div>`;
  if (opts.tools) opts.tools.forEach(b => wrap.querySelector('.tbx').appendChild(b));
  const s = wrap.querySelector('input'); if (s) s.oninput = () => { q = s.value.toLowerCase(); draw(); };
  wrap.addEventListener('click', e => { const th = e.target.closest('th'); if (th) { if (sortK === th.dataset.k) dir = -dir; else { sortK = th.dataset.k; dir = 1; } draw(); return; }
    const b = e.target.closest('[data-act]'); const tr = e.target.closest('tr[data-id]');
    if (b && opts.onAct) { opts.onAct(b.dataset.act, tr?.dataset.id, b); return; }
    if (tr && opts.onRow) opts.onRow(tr.dataset.id); });
  draw(); wrap.redraw = (nr) => { if (nr) rows = nr; draw(); }; return wrap;
};
C.btn = (label, fn, cls = '') => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.innerHTML = label; b.onclick = fn; return b; };


C.form = (fields, obj = {}) => {
  const f = document.createElement('div'); f.className = 'form';
  f.innerHTML = fields.map(x => {
    if (x.sec) return `<div class="sec">${x.sec}</div>`;
    const v = obj[x.k] ?? (typeof x.def === 'function' ? x.def() : x.def) ?? '';
    const id = 'f_' + x.k; let inp;
    const opts = typeof x.opts === 'function' ? x.opts() : x.opts;
    if (x.type === 'select') inp = `<select class="in" id="${id}" ${x.ro ? 'disabled' : ''}>${x.req ? '' : '<option value=""></option>'}${(opts || []).map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${C.esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${C.esc(ol)}</option>`; }).join('')}</select>`;
    else if (x.type === 'multi') inp = `<select class="in" id="${id}" multiple size="4">${(opts || []).map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${C.esc(ov)}" ${(v || []).includes(ov) ? 'selected' : ''}>${C.esc(ol)}</option>`; }).join('')}</select>`;
    else if (x.type === 'textarea') inp = `<textarea class="in" id="${id}" rows="3">${C.esc(v)}</textarea>`;
    else if (x.type === 'check') inp = `<label style="display:flex;gap:8px;align-items:center;font-weight:400;color:var(--ink)"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}> ${x.lbl || 'Sí'}</label>`;
    else inp = `<input class="in" id="${id}" type="${x.type || 'text'}" value="${C.esc(v)}" ${x.step ? `step="${x.step}"` : ''} ${x.ro ? 'readonly' : ''} ${x.ph ? `placeholder="${C.esc(x.ph)}"` : ''} ${x.pattern ? `pattern="${x.pattern}"` : ''}>`;
    return `<div class="f ${x.w ? 'w' : ''}"><label for="${id}">${x.t}${x.req ? ' <span class="req">*</span>' : ''}</label>${inp}${x.help ? `<div class="help">${x.help}</div>` : ''}</div>`;
  }).join('');
  f.read = () => { const o = {}; let ok = true; fields.filter(x => x.k).forEach(x => { const e = f.querySelector('#f_' + x.k);
    let v = x.type === 'check' ? e.checked : x.type === 'multi' ? [...e.selectedOptions].map(o => o.value) : e.value;
    if (x.type === 'number' && v !== '') v = Number(v);
    if (x.req && (v === '' || v == null)) { ok = false; e.style.borderColor = 'var(--bad)'; } else e.style.borderColor = '';
    if (x.validate && v !== '') { const err = x.validate(v, o); if (err) { ok = false; e.style.borderColor = 'var(--bad)'; C.toast(`${x.t}: ${err}`, 'b'); } }
    o[x.k] = v; }); return ok ? o : null; };
  return f;
};


C.chart = (canvas, series, opts = {}) => {
  const r = canvas.getBoundingClientRect(); const W = r.width || 300, H = r.height || 160; canvas.width = W * devicePixelRatio; canvas.height = H * devicePixelRatio;
  const g = canvas.getContext('2d'); g.scale(devicePixelRatio, devicePixelRatio); const css = getComputedStyle(document.documentElement);
  const line = css.getPropertyValue('--line').trim(), mute = css.getPropertyValue('--mute').trim();
  const all = series.flatMap(s => s.data); if (!all.length) return; const mn = opts.min ?? Math.min(...all), mx = (opts.max ?? Math.max(...all) * 1.08) || 1; const n = Math.max(...series.map(s => s.data.length));
  const L = 34, B = 18, X = i => L + (W - L - 6) * i / Math.max(1, n - 1), Y = v => H - B - (H - B - 8) * (v - mn) / ((mx - mn) || 1);
  g.font = '10.5px system-ui'; g.fillStyle = mute; g.strokeStyle = line; g.lineWidth = 1;
  for (let k = 0; k <= 3; k++) { const v = mn + (mx - mn) * k / 3; g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(W - 6, Y(v)); g.stroke(); g.fillText(C.fmt(v, opts.dec || 0), 2, Y(v) + 4); }
  (opts.labels || []).forEach((l, i) => { if (i % Math.ceil(n / 8) === 0) g.fillText(l, X(i) - 10, H - 4); });
  series.forEach(s => { g.strokeStyle = s.color; g.lineWidth = 2; g.beginPath(); s.data.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)));
    if (s.bar) { g.fillStyle = s.color; s.data.forEach((v, i) => g.fillRect(X(i) - 4, Y(v), 8, H - B - Y(v))); } else g.stroke();
    if (s.fill) { g.lineTo(X(s.data.length - 1), H - B); g.lineTo(X(0), H - B); g.closePath(); g.fillStyle = s.color + '22'; g.fill(); } });
};


C.mods = {}; C.cur = null;
C.register = (id, def) => { C.mods[id] = def; };
C.go = (id, arg) => { location.hash = '#' + id + (arg ? '/' + encodeURIComponent(arg) : ''); };
C.render = () => {
  if (typeof document === 'undefined' || !document.getElementById('main')) return;
  const parts = (location.hash.slice(1) || 'dashboard').split('/'); const id = parts[0], arg = parts.slice(1).join('/'); const m = C.mods[id] || C.mods.dashboard;
  if (C.cur?.destroy) try { C.cur.destroy(); } catch (e) {}
  C.cur = m; C.$$('#nav a').forEach(a => { const on = a.dataset.m === (m.navId || id); a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'page'); const d = a.closest('details'); if (d && !d.open) d.open = true; } else a.removeAttribute('aria-current'); });
  const main = C.$('#main'); main.innerHTML = ''; main.scrollTop = 0; main.className = m.full ? 'full' : '';
  try { m.render(main, arg ? decodeURIComponent(arg) : null); } catch (e) { console.error(e); main.innerHTML = `<div class="card"><b>Error en el módulo ${id}</b><pre class="code">${C.esc(e.stack)}</pre></div>`; }
};
window.addEventListener('hashchange', C.render);



C.links = { fns: {}, register(type, fn) { (this.fns[type] ||= []).push(fn); },
  of(type, id) { return (this.fns[type] || []).flatMap(f => { try { return f(id) || []; } catch (e) { console.error(e); return []; } }); } };

C.ENT = {
  animal: {col: 'animales', ic: '🐄', label: x => `${x.nombre || 'Sin nombre'} · ${x.crotal || 'sin crotal'}`},
  zona: {col: 'zonas', ic: '▱', label: x => x.nombre}, paso: {col: 'pasos', ic: '⛩', label: x => x.nombre},
  neurona: {col: 'neuronas', ic: '◉', label: x => x.nombre}, lector: {col: 'lectores', ic: '📡', label: x => x.nombre}, punto: {col: 'puntos', ic: '◎', label: x => x.nombre},
  dron: {col: 'drones', ic: '✈', label: x => x.nombre}, robot: {col: 'robots', ic: '⛟', label: x => x.nombre}, dock: {col: 'docks', ic: '⌂', label: x => x.nombre},
  camara: {col: 'camaras', ic: '◫', label: x => x.nombre}, mision: {col: 'misiones', ic: '⤳', label: x => x.nombre},
  alerta: {col: 'alertas', ic: '⚠', label: x => x.txt}, tramite: {col: 'tramites', ic: '⎘', label: x => x.titulo},
  tratamiento: {col: 'tratamientos', ic: '✚', label: x => x.medicamento}, operario: {col: 'operarios', ic: '👷', label: x => x.nombre},
  maquina: {col: 'maquinaria', ic: '🚜', label: x => x.nombre}, contacto: {col: 'contactos', ic: '☏', label: x => x.nombre},
};
C.entity = (type, id) => { const E = C.ENT[type]; return E ? C.db.get(E.col, id) : null; };
C.select = (type, id, opts = {}) => { C.sel = {type, id}; C.bus.emit('select', {type, id, ...opts}); if (opts.inspect !== false && C.inspect) C.inspect(type, id); };


C.ICON = {
  sala: '<path d="M2.5 19.5h19"/><path d="M6.5 19.5a5.5 5.5 0 0 1 11 0"/><path d="M12 6.5V4M6.3 8.8 4.6 7.1M17.7 8.8l1.7-1.7M4 14H2.5M21.5 14H20"/>',
  cercas: '<path d="M5.5 20.5V6.5L7 4.5l1.5 2v14M15.5 20.5V6.5l1.5-2 1.5 2v14"/><path d="M2.5 10h3M8.5 10h7M18.5 10h3M2.5 15.5h3M8.5 15.5h7M18.5 15.5h3"/><path d="M12.6 7.5 11 11h2.2l-1.6 3.5"/>',
  salud: '<path d="M12 20s-7.5-4.6-9-9.6C2 6.9 4.3 4.5 7.3 4.5c2 0 3.6 1.2 4.7 2.8 1.1-1.6 2.7-2.8 4.7-2.8 3 0 5.3 2.4 4.3 5.9-1.5 5-9 9.6-9 9.6z"/><path d="M6.5 12h3l1.5-2.5 2 5 1.5-2.5h3"/>',
  gis: '<path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/>',
  gemelo: '<path d="M12 3.5 4 8l8 4.5L20 8z"/><path d="M4 8v8l8 4.5 8-4.5V8"/><path d="M12 12.5v8"/>',
  relieve: '<path d="M2.5 19.5 9 9l3.5 5 2.5-3.5 6.5 9z"/><path d="M7.2 12 9 13.2l1.6-1.6"/>',
  ref: '<path d="M12 11v9.5M8.5 20.5h7"/><circle cx="12" cy="9" r="2"/><path d="M7.8 5.2a6 6 0 0 0 0 7.6M16.2 5.2a6 6 0 0 1 0 7.6"/>',
  comms: '<circle cx="12" cy="12" r="1.8"/><path d="M12 14v6.5"/><path d="M8.6 15.4a4.8 4.8 0 0 1 0-6.8M15.4 8.6a4.8 4.8 0 0 1 0 6.8M5.7 18.3a8.9 8.9 0 0 1 0-12.6M18.3 5.7a8.9 8.9 0 0 1 0 12.6"/>',
  rutas: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h5.5a3.5 3.5 0 0 0 0-7h-3a3.5 3.5 0 0 1 0-7H16"/>',
  activos: '<path d="M12 3.5c3.6 0 6 2.5 6 5.5 0 3.6-2 6.6-3 11.5H9C8 15.6 6 12.6 6 9c0-3 2.4-5.5 6-5.5z"/><circle cx="12" cy="8.2" r="1.5"/><path d="M9.6 13h4.8M10.2 16.5h3.6"/>',
  vehiculos: '<circle cx="5.5" cy="6" r="2.5"/><circle cx="18.5" cy="6" r="2.5"/><circle cx="5.5" cy="18" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/><path d="M7.4 7.9 9.8 10.2M16.6 7.9l-2.4 2.3M7.4 16.1l2.4-2.3M16.6 16.1l-2.4-2.3"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.6"/>',
  dron: '<circle cx="5.5" cy="6" r="2.5"/><circle cx="18.5" cy="6" r="2.5"/><circle cx="5.5" cy="18" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/><path d="M7.4 7.9 9.8 10.2M16.6 7.9l-2.4 2.3M7.4 16.1l2.4-2.3M16.6 16.1l-2.4-2.3"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.6"/>',
  corzo: '<rect x="3.5" y="8.5" width="17" height="6.5" rx="2.5"/><circle cx="7" cy="18" r="2.3"/><circle cx="17" cy="18" r="2.3"/><path d="M12 8.5V5M10 5h4"/><path d="M7 11.8h3"/>',
  base: '<path d="M3 11.5 12 5l9 6.5"/><path d="M5 10v10.5h14V10"/><path d="M9 20.5V15h6v5.5"/><path d="M9 17.5h6"/>',
  explot: '<path d="M4 20.5 7 4.5h10l3 16z"/><path d="M5.5 12.5h13M12 4.5v16"/>',
  traza: '<circle cx="12" cy="9.5" r="6"/><path d="m9.4 9.6 1.8 1.8 3.4-3.6"/><path d="M8.3 14.4 7 21l5-2.6 5 2.6-1.3-6.6"/>',
  sanidad: '<path d="M12 3.5 5 6v5.5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z"/><path d="M12 9v5.5M9.2 11.8h5.6"/>',
  tramites: '<rect x="5" y="4.5" width="14" height="16" rx="2.5"/><path d="M9 4.5V3h6v1.5"/><path d="M8.5 10.5h7M8.5 14h7M8.5 17.5h4"/>',
  erp: '<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5"/><path d="M5 11.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5"/>',
  monitor: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  norma: '<path d="M5 4.5h10.5a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17.5a3 3 0 0 1 3-3h10.5"/><path d="M9 8.5h6"/>',
  integ: '<path d="M9 15 15 9"/><path d="M10.5 6.5 12 5a4.2 4.2 0 0 1 6 6l-1.5 1.5M13.5 17.5 12 19a4.2 4.2 0 0 1-6-6l1.5-1.5"/>',
  clima: '<path d="M8.2 8.6a4 4 0 0 1 7.5-1.4"/><path d="M11.8 3v1.4M5.4 5.4l1 1M3 10.2h1.4"/><path d="M7.5 20.5a3.5 3.5 0 0 1-.4-7 5 5 0 0 1 9.6-1 3.6 3.6 0 0 1 .3 8z"/>',
  alim: '<path d="M12 21V8"/><path d="M12 12c-2.5 0-4-1.6-4-4 2.5 0 4 1.6 4 4zM12 12c2.5 0 4-1.6 4-4-2.5 0-4 1.6-4 4zM12 16.5c-2.5 0-4-1.6-4-4 2.5 0 4 1.6 4 4zM12 16.5c2.5 0 4-1.6 4-4-2.5 0-4 1.6-4 4zM12 7.8c-1.3-1-1.3-3 0-4.6 1.3 1.6 1.3 3.6 0 4.6z"/>',
  agua: '<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/><path d="M9 14.5a3 3 0 0 0 3 3"/>',
  puerta: '<path d="M4 20.5v-16M20 20.5v-16"/><path d="M4 8h16M4 16h16M4 16 20 8"/>',
  prado: '<path d="M2.5 20h19"/><path d="M6 20c0-3-1-5-2.5-6.5M6 20c.4-3.2 1.8-5.6 4-7M14.5 20c0-3.4 1.4-6.4 4-8M17.5 20c.3-2 1-3.6 2.5-5M11 20c0-2-.6-3.6-1.6-4.6"/>',
  termo: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  parto: '<path d="M12 20.5v-8"/><path d="M12 12.5c0-3.5-2.5-6-6.5-6 0 3.5 2.5 6 6.5 6zM12 14.5c0-3 2.2-5.5 6.5-5.5 0 3-2.2 5.5-6.5 5.5z"/>',
  clip: '<path d="M7 4.5h6.5a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7z"/><path d="M10 9h3.5M10 12h3.5M10 15h2"/><path d="M16.5 9.5c1.4.4 2.5 1.4 3 2.8M16.5 6.5c2.6.6 4.3 2.4 4.8 4.8"/>',
  orbita: '<circle cx="12" cy="8" r="2.2"/><path d="M12 10.2v10.3M8.5 20.5h7"/><path d="M8.3 4.6a5.2 5.2 0 0 0 0 6.8M15.7 4.6a5.2 5.2 0 0 1 0 6.8M5.6 2.4a8.6 8.6 0 0 0 0 11.2M18.4 2.4a8.6 8.6 0 0 1 0 11.2"/>',
  sinsenal: '<path d="M5 12.5a10 10 0 0 1 14 0M8 15.5a5.5 5.5 0 0 1 8 0"/><path d="M12 19.2h.01"/><path d="M3.5 3.5l17 17"/>',
  alerta: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2h.01"/>',
  ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  doc: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  viento: '<path d="M3 8.5h11a2.5 2.5 0 1 0-2.5-2.5M3 12.5h15a2.5 2.5 0 1 1-2.5 2.5M3 16.5h8"/>',
  guia: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.2-2.4 3.7"/><path d="M12 17.2h.01"/>',
  pin: '<path d="M4 6h16M4 12h10M4 18h16"/><path d="m17 9.5 3 2.5-3 2.5"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
};
C.svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${C.ICON[k] || ''}</svg>`;
C.NAV = [

  ['Finca', [['sala', 'Hoy en la finca', 'sala'], ['cercas', 'Prados, localización y agua', 'cercas', 'nCe'], ['salud', 'Salud del rebaño', 'salud', 'nSa'], ['gis', 'Mapa de la finca', 'gis'], ['clima', 'Clima y bienestar', 'clima'], ['equipos', 'Equipos y cobertura', 'orbita', 'nEq'], ['monitor', 'Avisos', 'monitor', 'nAl']]],
  ['Rebaño', [['activos', 'Animales y equipos', 'activos'], ['alimentacion', 'Alimentación', 'alim'], ['trazabilidad', 'Pastoreo y certificados', 'traza'], ['tramites', 'Sanidad oficial e inspección', 'tramites', 'nTr']]],
  ['Robótica', [['vehiculos', 'Pastor aéreo y Corzo', 'vehiculos'], ['rutas', 'Rondas', 'rutas']]],
  ['Gestión', [['erp', 'Cuentas', 'erp'], ['explotaciones', 'Explotaciones', 'explot'], ['integraciones', 'Conexiones y datos', 'integ'], ['normativa', 'Normativa', 'norma']]],
];

C.guia = C.guia || {items: [], add(a) { (Array.isArray(a) ? a : [a]).forEach(x => this.items.push(x)); }};

C.navPref = (() => { let p = {}; try { p = JSON.parse(localStorage.getItem('cueva5.nav') || '{}'); } catch (e) {} p.cerrados ||= []; return p; })();
C.saveNav = () => { try { localStorage.setItem('cueva5.nav', JSON.stringify(C.navPref)); } catch (e) {} };
C.buildNav = () => { const n = C.$('#nav'), P = C.navPref; if (!n) return;
  n.innerHTML = C.NAV.map(([g, items]) => { const its = items.filter(([id]) => C.mods[id]); if (!its.length) return '';
   return `<details data-g="${C.esc(g)}" ${P.cerrados.includes(g) ? '' : 'open'}><summary class="grp"><span>${C.esc(g)}</span><span class="gb" hidden></span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true">${C.ICON.chev}</svg></summary>` +
    its.map(([id, t, ic, bd]) => `<a href="#${id}" data-m="${id}" title="${C.esc(t)}"><span class="ic">${C.svg(ic)}</span><span class="lb">${C.esc(t)}</span>${bd ? `<span class="bd" id="${bd}" hidden></span>` : ''}</a>`).join('') + '</details>'; }).join('') +
   `<div class="nf"><a href="javascript:void 0" id="navPin" title="Plegar o fijar el menú"><span class="ic">${C.svg('pin')}</span><span class="lb">${P.carril ? 'Fijar menú' : 'Plegar menú'}</span></a><div class="tag-line">Tecnología CUEVA para la ganadería</div></div>`;
  const apply = () => { n.classList.toggle('pin', !P.carril); C.$('#shell')?.classList.toggle('rail', !!P.carril); const l = C.$('#navPin .lb'); if (l) l.textContent = P.carril ? 'Fijar menú' : 'Plegar menú'; };
  apply(); C.$('#navPin').onclick = () => { P.carril = !P.carril; C.saveNav(); apply(); };
  C.$$('details', n).forEach(d => d.addEventListener('toggle', () => { const g = d.dataset.g; P.cerrados = P.cerrados.filter(x => x !== g); if (!d.open) P.cerrados.push(g); C.saveNav(); C.navBadges(); }));
  n.addEventListener('click', e => { if (e.target.closest('a[data-m]') && n.classList.contains('open')) n.classList.remove('open'); });
  C.navBadges(); };

C.navBadges = () => C.$$('#nav details').forEach(d => { const s = C.$$('.bd', d).reduce((a, b) => a + (b.hidden ? 0 : (+b.textContent || 0)), 0); const gb = C.$('.gb', d); if (gb) { gb.hidden = !s; gb.textContent = s; } });


C.palette = {
  open() { const p = C.$('#pal'); p.classList.add('on'); const i = C.$('input', p); i.value = ''; i.focus(); this.run(''); },
  close() { C.$('#pal').classList.remove('on'); },
  items(q) { const D = C.db.data, out = [], s = q.toLowerCase(); const add = (k, t, fn, sub = '') => out.push({k, t, fn, sub});
    C.NAV.forEach(([, it]) => it.forEach(([id, t]) => C.mods[id] && add('Ir a', t, () => C.go(id))));
    const TN = {animal: 'Animal', zona: 'Prado', paso: 'Paso', neurona: 'Nodo', lector: 'Lector', punto: 'Equipo', dron: 'Dron', robot: 'Robot', dock: 'Base', camara: 'Cámara', mision: 'Ronda', alerta: 'Aviso', tramite: 'Trámite', tratamiento: 'Tratamiento', operario: 'Persona', maquina: 'Máquina', contacto: 'Contacto'};
    Object.entries(C.ENT).forEach(([type, E]) => (D[E.col] || []).forEach(x => { const l = E.label(x); if (!l) return; add(TN[type] || type, `${E.ic} ${l}`, () => C.select(type, x.id), [x.crotal, x.eid_lf, x.epc_uhf, x.refcat, x.serie].filter(Boolean).join(' ')); }));
    add('Acción', 'Lanzar una ronda de vigilancia del Pastor aéreo', () => { const m = D.misiones.find(m => m.tipo === 'Vigilancia' && m.vehiculo.startsWith('uas')); if (m && C.sim.launch(D.drones[0].id, m.id)) C.toast('Ronda lanzada', 'ok'); }, 'dron volar');
    add('Acción', 'Enviar al Corzo de patrulla', () => { const m = D.misiones.find(m => m.vehiculo.startsWith('ugv')); if (m && C.sim.launch(m.vehiculo, m.id)) C.toast('Patrulla lanzada', 'ok'); }, 'robot');
    add('Acción', 'Simulación: un animal sale de su prado', () => C.scenario('huida'), 'prueba');
    add('Acción', 'Abrir la guía (¿qué necesitas?)', () => C.guia.open ? C.guia.open() : null, 'ayuda');
    add('Acción', 'Primeros pasos: recorrido guiado', () => C.guia.tour ? C.guia.tour('primeros') : null, 'ayuda tour');
    add('Acción', 'Ver el tráiler', () => window.open('trailer.html', '_blank', 'noopener'), 'video');
    add('Acción', 'Cambiar tema claro / oscuro', () => C.$('#bTheme').click(), 'oscuro claro');
    return (s ? out.filter(o => (o.t + ' ' + o.sub + ' ' + o.k).toLowerCase().includes(s)) : out.filter(o => o.k === 'Ir a' || o.k === 'Acción')).slice(0, 60); },
  run(q) { const rs = C.$('#pal .rs'); this.cur = this.items(q); this.idx = 0;
    rs.innerHTML = this.cur.map((o, i) => `<div class="r ${i ? '' : 'on'}" data-i="${i}"><span class="k">${C.esc(o.k)}</span><span>${C.esc(o.t)}</span><span class="muted small" style="margin-left:auto">${o.k === 'Acción' ? '' : C.esc(o.sub).slice(0, 40)}</span></div>`).join('') || '<div class="empty">Sin resultados</div>'; },
  init() { const p = C.$('#pal'), i = C.$('input', p);
    i.oninput = () => this.run(i.value);
    i.onkeydown = e => { const rs = C.$$('#pal .r'); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); this.idx = C.clamp(this.idx + (e.key === 'ArrowDown' ? 1 : -1), 0, rs.length - 1); rs.forEach((r, k) => r.classList.toggle('on', k === this.idx)); rs[this.idx]?.scrollIntoView({block: 'nearest'}); }
      if (e.key === 'Enter') { const o = this.cur[this.idx]; this.close(); o?.fn(); } if (e.key === 'Escape') this.close(); };
    C.$('.rs', p).onclick = e => { const r = e.target.closest('.r'); if (!r) return; const o = this.cur[+r.dataset.i]; this.close(); o?.fn(); };
    p.onclick = e => { if (e.target === p) this.close(); };
    addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.open(); } });
    C.$('#search').onclick = () => this.open(); C.$('#search').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.open(); } }; },
};
