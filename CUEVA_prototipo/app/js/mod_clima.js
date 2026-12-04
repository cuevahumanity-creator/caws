'use strict';
(() => {
 const TABS = [['ahora', 'Ahora'], ['prev', 'Previsión 7 d'], ['riesgos', 'Riesgos y acciones'], ['pasto', 'Pasto y suelo'], ['sanidad', 'Sanidad ambiental'], ['vuelo', 'Vuelo'], ['hist', 'Histórico 12 meses'], ['metodo', 'Metodología']];
 const f0 = v => C.fmt(v, 0), f1 = v => C.fmt(v, 1), f2 = v => C.fmt(v, 2);
 const CARD = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
 const card = d => d == null || isNaN(d) ? '—' : CARD[Math.round(((d % 360) + 360) % 360 / 22.5) % 16];
 const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
 const mesTxt = m => MESES[+m.slice(5, 7) - 1] + ' ' + m.slice(2, 4);
 const SEVC = {ok: '--ok', w: '--warn', o: '#ff8a3d', b: '--bad', i: '--info'};
 const tag = (n, txt) => `<span class="tag ${C.clima.sevDe(n)}">${C.esc(txt ?? C.clima.NIV[n])}</span>`;
 const est = e => `<span class="tag ${e === 'V' ? 'ok' : e === 'P' ? 'w' : 'b'}" title="${e === 'V' ? 'verificado' : e === 'P' ? 'publicado, no cotejado línea a línea' : 'no verificado / estimación'}">${e}</span>`;
 const corto = z => z.nombre?.match(/\(([^)]+)\)/)?.[1] || z.nombre;
 let timer = null, tab = 'ahora', host = null, sub = {pasto: null, hz: 72};

 const css = () => { if (document.getElementById('clx-css')) return; const s = document.createElement('style'); s.id = 'clx-css'; s.textContent = `
 .tag.o{background:#3d2412;color:#ffb27a}:root[data-theme="light"] .tag.o{background:#ffe3cc;color:#7a3b00}
 .clx-ch{position:relative}.clx-ch canvas{width:100%;display:block;cursor:crosshair}
 .clx-tip{position:absolute;top:2px;pointer-events:none;background:var(--panel);border:1px solid var(--line2);border-radius:8px;padding:6px 9px;font-size:11.5px;white-space:nowrap;z-index:5;box-shadow:0 6px 18px #0007;line-height:1.5}
 .clx-tip b{color:var(--ink)}.clx-tip .k{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px}
 .clx-lg{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--mute);margin:-4px 0 6px}.clx-lg i{display:inline-block;width:10px;height:3px;border-radius:2px;margin-right:5px;vertical-align:3px}
 .clx-lg i.bd{height:10px;opacity:.35;vertical-align:-1px}
 .clx-sc{position:relative;height:10px;border-radius:5px;margin:8px 0 3px;background:linear-gradient(90deg,var(--ok) 0 55%,var(--warn) 55% 62.5%,#ff8a3d 62.5% 72.5%,var(--bad) 72.5% 85%,#a3172e 85%)}
 .clx-sc b{position:absolute;top:-4px;width:4px;height:18px;border-radius:2px;background:var(--ink);box-shadow:0 0 0 2px var(--panel);transform:translateX(-2px)}
 .clx-scl{display:flex;justify-content:space-between;font-size:10px;color:var(--dim)}
 .clx-st .v{font-size:21px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}.clx-st .l{font-size:10.5px;color:var(--mute);text-transform:uppercase;letter-spacing:.07em}.clx-st .s{font-size:11.5px;color:var(--mute)}
 .clx-st{padding:10px 12px}
 .clx-r{border:1px solid var(--line);border-left:4px solid var(--warn);border-radius:10px;padding:10px 12px;background:var(--panel);margin-bottom:8px}
 .clx-r.b{border-left-color:var(--bad)}.clx-r.o{border-left-color:#ff8a3d}.clx-r.ok{border-left-color:var(--ok)}
 .clx-r h4{margin:0 0 4px;font-size:14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.clx-r .m{font-size:12px;color:var(--mute)}.clx-r .a{margin-top:6px;font-size:12.5px}
 .clx-win{display:flex;height:8px;border-radius:4px;overflow:hidden;background:var(--line);margin-top:6px}.clx-win i{display:block;height:100%}
 .clx-strip{display:grid;grid-template-columns:72px repeat(24,minmax(0,1fr));gap:2px;font-size:10.5px;align-items:center}
 .clx-strip i{display:block;height:15px;border-radius:3px;background:var(--line)}.clx-strip .h{color:var(--dim);text-align:center}
 .clx-strip i.ok{background:var(--ok)}.clx-strip i.w{background:var(--warn)}.clx-strip i.b{background:var(--bad)}.clx-strip i.n{opacity:.55}
 .clx-eq{font:12px var(--mono);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px;white-space:pre-wrap;margin:6px 0}
 .clx-sm{font-size:11.5px;color:var(--mute)}
 `; document.head.appendChild(s); };

 const col = (k, cs) => k.startsWith('--') ? cs.getPropertyValue(k).trim() || '#888' : k;
 function plot(el, o) {
  el.innerHTML = `${o.series.length > 1 || o.bandsLegend ? `<div class="clx-lg">${o.series.map(s => `<span><i style="background:${s.color.startsWith('--') ? `var(${s.color})` : s.color}${s.bar ? ';height:10px;vertical-align:-1px' : ''}"></i>${C.esc(s.name)}</span>`).join('')}${o.bandsLegend || ''}</div>` : ''}<div class="clx-ch"><canvas style="height:${o.h || 170}px"></canvas><div class="clx-tip" hidden></div></div>`;
  const cv = el.querySelector('canvas'), tip = el.querySelector('.clx-tip'); const n = o.n || Math.max(...o.series.map(s => s.data.length)); if (!n) return;
  const Lm = 42, Rm = 8, Tm = 8, Bm = 20; let W = 0, H = 0;
  const vals = o.series.flatMap(s => s.data).filter(x => x != null && !isNaN(x)); const hv = (o.hlines || []).map(h => h.v);
  let mn = o.min ?? Math.min(...vals, ...(o.hlinesInRange ? hv : [])), mx = o.max ?? Math.max(...vals, ...(o.hlinesInRange ? hv : []));
  if (o.zero) mn = Math.min(0, mn); if (mx === mn) { mx += 1; mn -= o.zero ? 0 : 1; } const pd = (mx - mn) * 0.08; if (o.max == null) mx += pd; if (o.min == null && !o.zero) mn -= pd;
  const X = i => Lm + (W - Lm - Rm) * (i + 0.5) / n, Y = v => Tm + (H - Tm - Bm) * (1 - (v - mn) / ((mx - mn) || 1));
  const draw = hi => { const r = cv.getBoundingClientRect(); W = r.width || 600; H = r.height || 170; const dpr = devicePixelRatio || 1; cv.width = W * dpr; cv.height = H * dpr;
   const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); const cs = getComputedStyle(document.documentElement); const slot = (W - Lm - Rm) / n;
   (o.bands || []).forEach(b => { g.fillStyle = col(SEVC[b.sev] || b.sev, cs) + '2e'; g.fillRect(Lm + slot * b.i0, Tm, slot * (b.i1 - b.i0 + 1), H - Tm - Bm); });
   g.font = '10.5px system-ui'; g.lineWidth = 1; g.strokeStyle = col('--line', cs); g.fillStyle = col('--mute', cs); g.textAlign = 'right';
   for (let k = 0; k <= 3; k++) { const v = mn + (mx - mn) * k / 3; g.beginPath(); g.moveTo(Lm, Y(v) + .5); g.lineTo(W - Rm, Y(v) + .5); g.stroke(); g.fillText(C.fmt(v, o.dec || 0), Lm - 5, Y(v) + 3.5); }
   g.textAlign = 'center';
   for (let i = 0; i < n; i++) { const t = o.xlab?.(i); if (t) { g.fillStyle = col('--mute', cs); g.fillText(t, Math.min(W - 20, Math.max(Lm + 14, X(i))), H - 5); }
    if (o.sep?.(i)) { g.strokeStyle = col('--line2', cs); g.setLineDash([2, 3]); g.beginPath(); g.moveTo(Lm + slot * i + .5, Tm); g.lineTo(Lm + slot * i + .5, H - Bm); g.stroke(); g.setLineDash([]); } }
   (o.hlines || []).forEach(h => { if (h.v < mn || h.v > mx) return; g.strokeStyle = col(h.color || '--dim', cs); g.setLineDash([4, 3]); g.beginPath(); g.moveTo(Lm, Y(h.v) + .5); g.lineTo(W - Rm, Y(h.v) + .5); g.stroke(); g.setLineDash([]);
    if (h.txt) { g.fillStyle = col(h.color || '--dim', cs); g.textAlign = 'right'; g.fillText(h.txt, W - Rm - 2, Y(h.v) - 3); g.textAlign = 'center'; } });
   if (o.now != null && o.now >= 0) { g.strokeStyle = col('--acc', cs); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(o.now), Tm); g.lineTo(X(o.now), H - Bm); g.stroke(); g.fillStyle = col('--acc', cs); g.fillText('ahora', X(o.now), Tm + 8); }
   const bars = o.series.filter(s => s.bar), nb = bars.length; const base = Y(Math.max(mn, Math.min(mx, 0)));
   bars.forEach((s, k) => { const bw = Math.max(1, slot * 0.78 / nb - (nb > 1 ? 1 : 0)); g.fillStyle = col(s.color, cs);
    s.data.forEach((v, i) => { if (v == null || isNaN(v) || v === 0) return; const x = Lm + slot * i + slot * 0.11 + k * (bw + 1), y = Y(v); const c = s.colorOf ? col(s.colorOf(v, i), cs) : null; if (c) g.fillStyle = c; g.fillRect(x, Math.min(y, base), bw, Math.max(1, Math.abs(base - y))); if (c) g.fillStyle = col(s.color, cs); }); });
   o.series.filter(s => !s.bar).forEach(s => { g.strokeStyle = col(s.color, cs); g.lineWidth = s.w || 2; g.setLineDash(s.dash ? [5, 4] : []); g.beginPath(); let pen = false;
    s.data.forEach((v, i) => { if (v == null || isNaN(v)) { pen = false; return; } pen ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)); pen = true; }); g.stroke(); g.setLineDash([]);
    if (s.fill) { g.lineTo(X(n - 1), base); g.lineTo(X(0), base); g.closePath(); g.fillStyle = col(s.color, cs) + '22'; g.fill(); } });
   if (hi != null) { g.strokeStyle = col('--ink', cs) + '66'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(hi), Tm); g.lineTo(X(hi), H - Bm); g.stroke();
    o.series.filter(s => !s.bar).forEach(s => { const v = s.data[hi]; if (v == null || isNaN(v)) return; g.fillStyle = col(s.color, cs); g.strokeStyle = col('--panel', cs); g.lineWidth = 2; g.beginPath(); g.arc(X(hi), Y(v), 4, 0, 7); g.fill(); g.stroke(); }); } };
  draw();
  cv.onmousemove = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left; const i = Math.max(0, Math.min(n - 1, Math.floor((x - Lm) / ((W - Lm - Rm) / n)))); draw(i);
   const cs = getComputedStyle(document.documentElement);
   tip.innerHTML = `<b>${C.esc(o.tipT ? o.tipT(i) : o.xlab?.(i) || i)}</b>` + o.series.map(s => { const v = s.data[i]; return v == null || isNaN(v) ? '' : `<br><span class="k" style="background:${col(s.color, cs)}"></span>${C.esc(s.name)}: <b>${C.fmt(v, s.dec ?? o.dec ?? 1)}</b> ${s.unit ?? o.unit ?? ''}`; }).join('') + (o.tipX ? o.tipX(i) : '');
   tip.hidden = false; const tw = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(W - tw - 2, x + 14)) + 'px'; };
  cv.onmouseleave = () => { draw(); tip.hidden = true; };
 }

 const st = (l, v, s = '', cls = '') => `<div class="card clx-st ${cls}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
 const sc = (v, lo = 50, hi = 90) => `<div class="clx-sc"><b style="left:${Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100))}%"></b></div><div class="clx-scl"><span>${lo}</span><span>72</span><span>75</span><span>79</span><span>84</span><span>${hi}</span></div>`;
 const vacio = msg => `<div class="card"><div class="empty">${msg}</div></div>`;
 const hh = t => C.clima.hora(t);
 const winBar = (r, h0, h1) => { const a = Date.parse(h0), b = Date.parse(h1), span = b - a; if (!r.ventanas?.length || span <= 0) return '';
  return `<div class="clx-win" title="Ventanas dentro del horizonte">${(() => { let x = a, out = ''; r.ventanas.forEach(w => { const s = Math.max(a, Date.parse(w.desde)), e = Math.min(b, Date.parse(w.hasta)); if (e <= s) return; out += `<i style="width:${(s - x) / span * 100}%"></i><i style="width:${(e - s) / span * 100}%;background:${w.n >= 3 ? 'var(--bad)' : w.n >= 2 ? '#ff8a3d' : 'var(--warn)'}"></i>`; x = e; }); return out; })()}</div>`; };

 function vAhora(el) { const CL = C.clima, m = CL.now(); if (!m) { el.innerHTML = vacio('Sin datos de clima (data/clima.js).'); return; }
  const ix = CL.indices(m), sem = CL.semaforo(m), D = C.db.data; const E = ix.efectos; const rs = CL.riesgos(48).slice(0, 4);
  const clim = m.i < 0 ? `<span class="tag w">sin previsión para esta hora: climatología</span>` : `<span class="tag ${m.fuente.startsWith('prev') ? 'i' : 'm'}">${C.esc(m.fuente)}</span>`;
  el.innerHTML = `
  <div class="row" style="align-items:center;gap:8px;margin-bottom:10px"><b>Estación virtual · base 448 m</b>${clim}<span class="muted small">${C.dt(m.t)} · ERA5/Open-Meteo interpolado a la hora en curso</span></div>
  <div class="grid g6" style="margin-bottom:12px">
   ${st('Temperatura', f1(m.temp) + ' °C', `hoy ${f1(m.dia?.tmin)} / ${f1(m.dia?.tmax)} °C`)}
   ${st('Humedad', f0(m.hr) + ' %', `punto de rocío ${f1(m.td)} °C`)}
   ${st('Viento 10 m', f1(m.viento) + ' m/s', `racha ${f1(m.racha)} m/s · ${card(m.dir)} (${f0(m.dir)}°)`)}
   ${st('Lluvia', f1(m.lluvia) + ' mm/h', `hoy ${f1(m.dia?.p)} mm · 72 h ${f1(m.dia?.p3)} mm${m.pprob != null ? ` · prob. ${f0(m.pprob)} %` : ''}`)}
   ${st('Presión (nivel del mar)', f0(m.presion) + ' hPa', `en la base ${f0(m.presion_sup)} hPa`)}
   ${st('Radiación', f0(m.rad) + ' W/m²', `nubosidad ${f0(m.nubes)} %`)}
   ${st('Suelo 0–7 cm', f1(m.tsuelo) + ' °C', `humedad ${f2(m.hsuelo)} m³/m³`)}
   ${st('ET0 de hoy', f1(m.dia?.et0) + ' mm', 'FAO-56 Penman-Monteith')}
   ${st('Visibilidad', m.visib != null ? f1(m.visib) + ' km' : '—', m.visib != null && m.visib < 1 ? 'niebla' : '')}
   ${st('CAPE', m.cape != null ? f0(m.cape) + ' J/kg' : '—', m.cape >= 300 ? 'inestable: tormenta posible' : 'estable')}
   ${st('Sensación térmica', f1(ix.wct) + ' °C', 'wind chill JAG/TI (T ≤ 10 °C)')}
   ${st('Agua del rebaño (estimada)', f0(E.agua.total_L) + ' L/d', `vaca con cría ≈ ${f0(E.agua.vaca_cria_L)} L/d · sin cría ≈ ${f0(E.agua.vaca_sin_cria_L)} L/d`)}
  </div>
  <div class="grid g4" style="margin-bottom:12px">
   <div class="card"><h3>ITH / THI (NRC 1971) ${est('P')}</h3><div class="kpi"><div class="v">${f1(ix.ith)}</div><div class="l">${C.esc(ix.ith_clase.txt)}</div></div>${sc(ix.ith)}<div class="clx-sm" style="margin-top:6px">Yousef (más peso a la humedad): ${f1(ix.ith_yousef)}</div></div>
   <div class="card"><h3>ITH ajustado ${est('P')}</h3><div class="kpi"><div class="v">${f1(ix.ith_adj)}</div><div class="l">${C.esc(ix.ith_adj_clase.txt)}</div></div>${sc(ix.ith_adj)}<div class="clx-sm" style="margin-top:6px">Mader 2006: + radiación, − viento (${f1(ix.viento2m)} m/s a 2 m)</div></div>
   <div class="card"><h3>CCI (Mader 2010) ${est('V')}</h3><div class="kpi"><div class="v">${f1(ix.cci)} °C</div><div class="l">Calor: ${C.esc(ix.cci_calor.txt)} · frío adulto: ${C.esc(ix.cci_frio_adulto.txt)}</div></div><div class="clx-sm" style="margin-top:8px">Neonato${ix.mojado ? ' (mojado, −4 °C)' : ''}: ${C.esc(ix.cci_frio_neonato.txt)}. Integra T, HR, viento y radiación.</div></div>
   <div class="card"><h3>Terneros: LCT ${est('P')}</h3>${ix.terneros.map(t => `<div class="row" style="justify-content:space-between;gap:6px;margin:3px 0"><span>${t.edad}</span><span class="muted small">LCT ${t.lct} °C</span>${tag(t.nivel, t.deficit > 0 ? `−${f1(t.deficit)} °C` : 'confort')}</div>`).join('')}<div class="clx-sm">${ix.mojado ? 'Pelo mojado (+8 °C de LCT). ' : ''}Sensación ${f1(Math.min(ix.temp, ix.wct))} °C. ≈ +2 % de energía por °C de déficit.</div></div>
  </div>
  <div class="grid g2" style="margin-bottom:12px">
   <div class="card"><h3>Semáforo por grupo de manejo<span class="sp"></span><span class="muted small" style="text-transform:none;letter-spacing:0">cada animal en su sitio (nave, parcela a su cota u otros pastos a la cota base)</span></h3>
    ${sem.length ? `<div class="tw"><table class="t"><thead><tr><th>Grupo</th><th class="n">N.º</th><th>Dónde</th><th class="n">ITH máx</th><th>Calor</th><th>Frío</th><th>Notas</th></tr></thead><tbody>${sem.map(g => `<tr><td><b>${C.esc(g.t)}</b><div class="clx-sm">umbral ITH ${g.ithU} · ${C.esc(g.fuente)}</div></td><td class="n">${g.n}</td><td class="small">${[g.nave ? g.nave + ' nave' : '', g.fuera ? g.fuera + ' parcelas' : '', g.otros ? g.otros + ' otros pastos' : ''].filter(Boolean).join(' · ')}</td><td class="n">${f0(g.ith)}</td><td>${tag(g.calor)}</td><td>${tag(g.frio)}</td><td class="small">${C.esc(g.notas.join(' · ')) || '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Sin animales</div>'}</div>
   <div class="card"><h3>Nave y efectos en el rebaño</h3>
    <div class="row" style="gap:14px;align-items:flex-start"><div style="flex:1;min-width:180px"><div class="kpi"><div class="v">${f1(ix.nave.ith)}</div><div class="l">ITH de la nave estimado ${est('NV')} · ${f1(ix.nave.temp)} °C · ${f0(ix.nave.hr)} %</div></div>${sc(ix.nave.ith)}<div class="clx-sm" style="margin-top:4px">Sin sensor: exterior + carga solar de cubierta + calor y vapor de los animales. Con el sensor ambiental de la nave instalado, sustituir por la medida.</div></div>
    <div style="flex:1.3;min-width:220px"><dl class="kv">
     <dt>Agua ${est('NV')}</dt><dd>${f0(E.agua.vaca_cria_L)} L vaca con cría · ${f0(E.agua.vaca_sin_cria_L)} L sin cría · ${f0(E.agua.novilla_L)} L novilla · ${f0(E.agua.toro_L)} L toro · ${f0(E.agua.ternero_L)} L ternero (además de la leche materna) · <b>${f0(E.agua.total_L)} L/d rebaño</b> a ${f1(E.agua.T_dia)} °C de media <span class="clx-sm">· ${C.esc(E.agua.txt)}</span></dd>
     <dt>Pastoreo</dt><dd>${tag(E.pastoreo.nivel)} <span class="small">${C.esc(E.pastoreo.txt)}</span> <span class="clx-sm">· ITH medio del día ${f1(E.pastoreo.ith_med_dia)}, máx ${f1(E.pastoreo.ith_max_dia)}</span></dd>
     <dt>Fertilidad (monta)</dt><dd>${tag(E.fertilidad.nivel)} <span class="small">${C.esc(E.fertilidad.txt)}</span></dd>
     <dt>Terneros</dt><dd>${tag(E.terneros.nivel)} <span class="small">${C.esc(E.terneros.txt)}</span></dd>
     <dt>Neumonía de terneros</dt><dd>${tag(E.neumonia.nivel)} <span class="small">${C.esc(E.neumonia.txt)}</span></dd>
     <dt>Diarreas neonatales</dt><dd>${tag(E.diarrea.nivel)} <span class="small">${C.esc(E.diarrea.txt)}</span></dd>
     <dt>Estrés en el parto</dt><dd>${tag(ix.parto.nivel)} <span class="small">${C.esc(ix.parto.txt)}</span></dd>
    </dl></div></div></div>
  </div>
  <div class="grid g2">
   <div class="card"><h3>Por parcela (ajuste −0,65 °C/100 m)</h3><div class="tw"><table class="t"><thead><tr><th>Parcela</th><th class="n">Cota</th><th class="n">T °C</th><th class="n">HR %</th><th class="n">ITH</th><th class="n">CCI</th><th class="n">Sensación</th><th class="n">Animales</th></tr></thead><tbody>
    ${CL.zonas().map(z => { const mz = CL.now(z.id), iz = CL.indices(mz, {ligero: true}); const n = (D.animales || []).filter(a => a.zona === z.id && a.estado !== 'baja').length;
     return `<tr><td><a href="javascript:void 0" data-z="${z.id}">${C.esc(z.nombre)}</a></td><td class="n">${f0(z.cota)} m</td><td class="n">${f1(mz.temp)}</td><td class="n">${f0(mz.hr)}</td><td class="n">${tag(iz.ith_clase.n >= 3 ? 3 : iz.ith_clase.n, f0(iz.ith))}</td><td class="n">${f1(iz.cci)}</td><td class="n">${f1(Math.min(iz.temp, iz.wct))}</td><td class="n">${n}</td></tr>`; }).join('')}
    ${(() => { const no = (D.animales || []).filter(a => a.estado !== 'baja' && CL.donde(a) === 'otros').length; if (!no) return ''; const io = CL.indices(m, {ligero: true});
     return `<tr><td>Otros pastos (fuera del plano) <span class="clx-sm">· sin geometría: condiciones de la base</span></td><td class="n">—</td><td class="n">${f1(m.temp)}</td><td class="n">${f0(m.hr)}</td><td class="n">${tag(Math.min(3, io.ith_clase.n), f0(io.ith))}</td><td class="n">${f1(io.cci)}</td><td class="n">${f1(Math.min(io.temp, io.wct))}</td><td class="n">${no}</td></tr>`; })()}
   </tbody></table></div></div>
   <div class="card"><h3>Riesgos prioritarios (48 h)<span class="sp"></span><a class="btn s" href="#clima/riesgos">Ver todos</a></h3>${rs.length ? rs.map(r => `<div class="li"><div style="width:72px">${tag(r.nivel)}</div><div class="tx"><b>${C.esc(r.titulo)}</b><span>${hh(r.desde)} – ${hh(r.hasta)}${r.pico?.txt ? ' · ' + C.esc(r.pico.txt) : ''}</span></div></div>`).join('') : '<div class="empty">Sin riesgos meteorológicos en 48 h</div>'}</div>
  </div>`;
  el.querySelectorAll('[data-z]').forEach(a => a.onclick = () => C.select ? C.select('zona', a.dataset.z) : null);
 }

 function vPrev(el) { const CL = C.clima; const s = CL.datos(); if (!s) { el.innerHTML = vacio('Sin datos'); return; }
  const hoy = CL.hoy(); const S = CL.serie(hoy + 'T00:00'); if (!S.length) { el.innerHTML = vacio('La previsión no cubre la fecha actual: hay que actualizar los datos de clima.'); return; }
  const ms = S.map(x => Date.parse(x.t)), lp = ms.map(m => CL.locParts(m)); const nowI = ms.findIndex(m => m > Date.now()) - 1;
  const rs = CL.riesgos(Math.max(24, S.length)); const bandsOf = ids => { const out = []; rs.filter(r => ids.includes(r.id)).forEach(r => (r.ventanas || []).forEach(w => { const a = Date.parse(w.desde), b = Date.parse(w.hasta); let i0 = ms.findIndex(m => m >= a), i1 = ms.findIndex(m => m >= b) - 1; if (i0 < 0) return; if (i1 < 0) i1 = ms.length - 1; out.push({i0, i1, sev: w.n >= 3 ? 'b' : w.n >= 2 ? 'o' : 'w'}); })); return out; };
  const xlab = i => lp[i].h === 12 ? `${DIAS[lp[i].dow]} ${lp[i].d}` : null, sep = i => lp[i].h === 0 && i > 0, tipT = i => `${DIAS[lp[i].dow]} ${lp[i].d} · ${String(lp[i].h).padStart(2, '0')}:00${S[i].fuente.startsWith('hist') ? ' (ERA5)' : ''}`;
  const base = {n: S.length, xlab, sep, tipT, now: nowI}; const bl = '<span><i class="bd" style="background:var(--warn)"></i>franja de riesgo (moderado → muy alto)</span>';
  const D7 = CL.diario(hoy).slice(0, 8);
  el.innerHTML = `<div class="row" style="margin-bottom:10px;gap:8px;align-items:center"><span class="muted small">Previsión horaria Open-Meteo (ECMWF IFS, AROME, ICON…) desde hoy a las 00:00 · base 448 m · franjas = ventanas de riesgo calculadas</span></div>
  <div class="grid g2">
   <div class="card"><h3>Temperatura y rocío (°C)</h3><div id="c_t"></div></div>
   <div class="card"><h3>Humedad relativa (%)</h3><div id="c_h"></div></div>
   <div class="card"><h3>ITH (NRC 1971) e ITH de la nave estimado</h3><div id="c_i"></div></div>
   <div class="card"><h3>Lluvia (mm/h)</h3><div id="c_p"></div></div>
   <div class="card"><h3>Viento y racha a 10 m (m/s)</h3><div id="c_v"></div></div>
   <div class="card"><h3>CAPE (J/kg) — inestabilidad / tormenta</h3><div id="c_c"></div></div>
  </div>
  <div class="card" style="margin-top:12px"><h3>Resumen diario</h3><div class="tw"><table class="t"><thead><tr><th>Día</th><th class="n">T mín</th><th class="n">T máx</th><th class="n">HR</th><th class="n">Lluvia</th><th class="n">ITH máx</th><th class="n">h ITH ≥ 75</th><th class="n">Racha máx</th><th class="n">CAPE máx</th><th class="n">ET0</th><th>Fuente</th></tr></thead><tbody>
  ${D7.map(d => `<tr><td>${C.d(d.f + 'T12:00')}</td><td class="n">${f1(d.tmin)}</td><td class="n">${f1(d.tmax)}</td><td class="n">${f0(d.rh)} %</td><td class="n">${f1(d.p)} mm</td><td class="n">${tag(d.ithmax >= 79 ? 3 : d.ithmax >= 75 ? 2 : d.ithmax >= 72 ? 1 : 0, f0(d.ithmax))}</td><td class="n">${d.h75}</td><td class="n">${f1(d.wg)} m/s</td><td class="n">${isNaN(d.cape) ? '—' : f0(d.cape)}</td><td class="n">${f1(d.et0)} mm</td><td class="small muted">${d.src ? 'previsión' : 'ERA5'}${d.completo ? '' : ' (parcial)'}</td></tr>`).join('')}
  </tbody></table></div></div>`;
  const q = id => el.querySelector('#' + id);
  plot(q('c_t'), {...base, dec: 0, unit: '°C', series: [{name: 'Temperatura', color: '--acc', data: S.map(x => x.temp)}, {name: 'Punto de rocío', color: '--info', data: S.map(x => x.td)}, {name: 'Sensación (viento)', color: '--vio', dash: true, w: 1.5, data: S.map(x => x.wct)}], hlines: [{v: 0, color: '--info', txt: '0 °C'}], bands: bandsOf(['helada', 'frio_terneros']), bandsLegend: bl});
  plot(q('c_h'), {...base, dec: 0, unit: '%', min: 0, max: 100, series: [{name: 'HR', color: '--info', data: S.map(x => x.hr)}], bands: bandsOf(['niebla', 'neumonia'])});
  plot(q('c_i'), {...base, dec: 0, unit: '', max: Math.max(77, ...S.map(x => Math.max(x.ith, x.ith_nave) + 2)), series: [{name: 'ITH exterior', color: '--acc', data: S.map(x => x.ith)}, {name: 'ITH nave (estimado)', color: '#ff8a3d', dash: true, w: 1.5, data: S.map(x => x.ith_nave)}], hlines: [{v: 72, color: '--warn', txt: '72 sensibles'}, {v: 75, color: '#ff8a3d', txt: '75 alerta'}, {v: 79, color: '--bad', txt: '79 peligro'}, {v: 84, color: '--bad', txt: '84'}], bands: bandsOf(['calor']), bandsLegend: bl});
  plot(q('c_p'), {...base, dec: 1, unit: 'mm/h', zero: true, series: [{name: 'Lluvia', color: '--info', bar: true, data: S.map(x => x.lluvia)}], bands: bandsOf(['pisoteo', 'tormenta', 'deslizamiento', 'diarrea']), tipX: i => S[i].pprob != null ? `<br>probabilidad ${f0(S[i].pprob)} %` : ''});
  plot(q('c_v'), {...base, dec: 0, unit: 'm/s', zero: true, series: [{name: 'Viento medio', color: '--live', data: S.map(x => x.viento)}, {name: 'Racha', color: '--bad', w: 1.5, data: S.map(x => x.racha)}], hlines: [{v: 12, color: '--warn', txt: 'dron 12 m/s'}, {v: 15, color: '--bad', txt: 'racha 15 m/s'}], hlinesInRange: true, bands: bandsOf(['viento_dron'])});
  plot(q('c_c'), {...base, dec: 0, unit: 'J/kg', zero: true, series: [{name: 'CAPE', color: '--vio', fill: true, data: S.map(x => x.cape)}], hlines: [{v: 150, color: '--warn', txt: '150'}, {v: 300, color: '#ff8a3d', txt: '300'}, {v: 800, color: '--bad', txt: '800'}], bands: bandsOf(['tormenta'])});
 }

 function vRiesgos(el) { const CL = C.clima; const hz = sub.hz; const rs = CL.riesgos(hz); const h0 = CL.iso(Date.now()), h1 = CL.iso(Date.now() + hz * 3.6e6);
  const al = (C.db.data.alertas || []).filter(a => a.key?.startsWith('cli_') && a.estado === 'abierta');
  el.innerHTML = `<div class="tb"><div class="seg">${[24, 72, 168].map(h => `<button data-hz="${h}" class="${h === hz ? 'on' : ''}">${h === 168 ? '7 días' : h + ' h'}</button>`).join('')}</div><span class="muted small">Prioridad = nivel y cercanía. Las ventanas salen de la previsión horaria; los riesgos de suelo y sanidad, de agregados diarios.</span><span class="sp"></span><button class="btn s" id="bReg">Evaluar reglas ahora</button></div>
  <div class="split"><div>${rs.length ? rs.map(r => `<div class="clx-r ${r.sev}"><h4>${tag(r.nivel)} ${C.esc(r.titulo)} <span class="tag m">${C.esc(r.cat)}</span></h4>
   <div class="m">${hh(r.desde)} – ${hh(r.hasta)}${r.pico?.txt ? ` · pico ${C.esc(r.pico.txt)} (${hh(r.pico.t)})` : ''}${r.parcelas.length ? ' · parcelas: ' + r.parcelas.map(z => `${C.esc(corto(z))} (${f0(z.cota)} m)`).join(', ') : ''}</div>
   ${r.afecta ? `<div class="m">Afecta a: ${C.esc(r.afecta)}</div>` : ''}<div class="a"><b>Acción:</b> ${C.esc(r.accion)}</div><div class="m" style="margin-top:4px">Fuente: ${C.esc(r.fuente)}</div>${winBar(r, h0, h1)}</div>`).join('') : vacio('Sin riesgos en el horizonte elegido')}</div>
   <div><div class="card"><h3>Alertas de clima abiertas (cli_)</h3>${al.length ? al.map(a => `<div class="al ${a.sev}"><div class="t">${C.esc(a.txt)}</div><div class="m"><span>${C.ago(a.t)}</span><span>${a.key}</span></div></div>`).join('') : '<div class="empty">Ninguna</div>'}
    <div class="clx-sm" style="margin-top:8px">C.clima.reglas() abre una alerta por riesgo de nivel alto (≥ 2; sanidad ≥ 3) en las próximas 24 h, la marca como grave si es muy alto y empieza en ≤ 6 h, y la cierra sola cuando desaparece.</div></div>
   <div class="card" style="margin-top:12px"><h3>Leyenda</h3>${[0, 1, 2, 3].map(n => `<div style="margin:3px 0">${tag(n)} <span class="small muted">${['sin acción', 'vigilar y preparar', 'actuar en la ventana', 'actuar ya / prioridad'][n]}</span></div>`).join('')}</div></div></div>`;
  el.querySelectorAll('[data-hz]').forEach(b => b.onclick = () => { sub.hz = +b.dataset.hz; vRiesgos(el); });
  el.querySelector('#bReg').onclick = () => { const r = CL.reglas(true); C.toast(`Reglas de clima evaluadas · ${r?.abiertas?.length || 0} alertas activas`, 'ok'); vRiesgos(el); };
 }

 function vPasto(el) { const CL = C.clima; const Z = CL.zonas(); if (!Z.length) { el.innerHTML = vacio('Sin parcelas'); return; } if (!sub.pasto || !Z.some(z => z.id === sub.pasto)) sub.pasto = Z[0].id;
  const rows = Z.map(z => ({z, p: CL.pasto(z.id), s: CL.suelo(z.id)}));
  const dias = v => v == null ? '—' : v === Infinity ? 'crece ≥ consumo' : f0(v) + ' d';
  el.innerHTML = `<div class="card" style="margin-bottom:12px"><h3>Parcelas: crecimiento, agua del suelo y transitabilidad<span class="sp"></span><span class="muted small" style="text-transform:none;letter-spacing:0">${C.d(rows[0].p.fecha + 'T12:00')}</span></h3><div class="tw"><table class="t"><thead><tr>
   <th>Parcela</th><th class="n">Cota</th><th class="n">Pend.</th><th class="n">ha</th><th class="n">T media</th><th class="n">Crec. hoy</th><th class="n">Media 7 d</th><th class="n">Prev. 7 d</th><th class="n">f(T)</th><th class="n">f(agua)</th><th class="n">Agua útil</th><th class="n">θ 0–7 cm</th><th class="n">Lluvia 72 h</th><th>Pisoteo</th><th>Deslizam.</th><th class="n">Oruga / ruedas</th><th class="n">Biomasa</th><th class="n">Días de pasto</th></tr></thead><tbody>
   ${rows.map(({z, p, s}) => `<tr data-id="${z.id}" style="cursor:pointer${z.id === sub.pasto ? ';background:#f5b83d14' : ''}"><td><b>${C.esc(corto(z))}</b><div class="clx-sm">${C.esc(z.nombre.split(' (')[0])}</div></td><td class="n">${f0(z.cota)} m</td><td class="n">${f0(z.pend)} %</td><td class="n">${f2(z.ha)}</td><td class="n">${f1(p.T)} °C</td>
    <td class="n"><b>${f0(p.crec)}</b></td><td class="n">${f0(p.crec7)}</td><td class="n">${p.crec_prev7 == null ? '—' : f0(p.crec_prev7)}</td><td class="n">${f2(p.fT)}</td><td class="n">${f2(p.fW)}</td><td class="n">${f0(p.agua.au_pct)} % <span class="clx-sm">de ${f0(p.agua.TAW)} mm</span></td><td class="n">${f2(s.theta)}</td><td class="n">${f0(s.lluvia72)} mm</td>
    <td>${tag(s.pisoteo.nivel)}</td><td>${tag(s.deslizamiento.nivel)}</td><td class="n">${s.transitabilidad.oruga ?? '—'} / ${s.transitabilidad.ruedas ?? '—'} %</td><td class="n">${f0(p.biomasa_kg_ha)}</td><td class="n" title="${C.esc(p.lote)} · ${p.n_animales} animales${p.ugm ? ` (${f1(p.ugm)} UGM)` : ''} · ${f0(p.demanda_kg_d)} kg MS/d">${dias(p.dias_pastoreo)}</td></tr>`).join('')}
  </tbody></table></div><div class="clx-sm" style="margin-top:6px">Crecimiento en kg MS/ha·día. Biomasa en kg MS/ha (estimada a partir del indicador de pasto del gemelo; residuo objetivo 1.500 kg MS/ha ≈ 5 cm). Días de pasto = disponible ÷ (consumo − crecimiento), con los animales que hay en la parcela o, si está vacía, con el lote de casa que rota por los 5 prados (vacas con cría, sus terneros y el toro). Transitabilidad: % de la superficie apta (MDT05) corregida por la humedad del suelo.</div>
  ${(() => { const K = CL.carga(); if (!K.con_ugm || !K.ha) return ''; return `<div class="clx-sm" style="margin-top:6px"><b>Carga:</b> las 5 parcelas (${f1(K.ha)} ha) solo soportan el lote de casa: ${K.n_casa} animales ≈ ${f0(K.ugm_casa)} UGM → ${f1(K.ugm_ha_casa)} UGM/ha. El rebaño completo (${K.n_total} animales ≈ ${f0(K.ugm_total)} UGM, ${f1(K.ugm_ha_total)} UGM/ha si estuviera aquí) necesita los otros pastos, arrendados y comunales, que aún no están en el plano.</div>`; })()}</div>
  <div class="grid g2"><div class="card"><h3>Crecimiento diario: 60 d + previsión · ${C.esc(Z.find(z => z.id === sub.pasto).nombre)}</h3><div id="c_g"></div></div>
   <div class="card"><h3>Agua útil del suelo (% de la capacidad, FAO-56)</h3><div id="c_a"></div></div>
   <div class="card"><h3>Crecimiento medio mensual estimado (kg MS/ha·d)</h3><div id="c_m"></div></div>
   <div class="card"><h3>Lectura agronómica</h3><div id="txtP"></div></div></div>`;
  el.querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = () => { sub.pasto = tr.dataset.id; vPasto(el); });
  const P = rows.find(r => r.z.id === sub.pasto).p, S = rows.find(r => r.z.id === sub.pasto).s; const ser = P.serie; const hoy = ser.findIndex(x => x.f === P.fecha);
  const xl = i => { const f = ser[i].f; return +f.slice(8, 10) === 1 || i === hoy ? `${+f.slice(8, 10)} ${MESES[+f.slice(5, 7) - 1]}` : null; };
  plot(el.querySelector('#c_g'), {n: ser.length, xlab: xl, tipT: i => C.d(ser[i].f + 'T12:00') + (ser[i].src ? ' (previsión)' : ''), now: hoy, dec: 0, unit: 'kg MS/ha·d', zero: true,
   series: [{name: 'Crecimiento', color: '--ok', bar: true, data: ser.map(x => x.g), colorOf: (v, i) => ser[i].src ? '--live' : '--ok'}], tipX: i => `<br>lluvia ${f1(ser[i].p)} mm`});
  plot(el.querySelector('#c_a'), {n: ser.length, xlab: xl, tipT: i => C.d(ser[i].f + 'T12:00'), now: hoy, dec: 0, unit: '%', min: 0, max: 100, series: [{name: 'Agua útil', color: '--info', fill: true, data: ser.map(x => 100 * x.au)}], hlines: [{v: 45, color: '--warn', txt: 'umbral de estrés (≈ 1 − p)'}]});
  const mm = P.mensual.filter(o => !o.mes.startsWith('2025-09'));
  plot(el.querySelector('#c_m'), {n: mm.length, xlab: i => mesTxt(mm[i].mes), dec: 0, unit: 'kg MS/ha·d', zero: true, series: [{name: 'Crecimiento', color: '--ok', bar: true, data: mm.map(o => o.crec)}], tipX: i => `<br>total ${f0(mm[i].total)} kg MS/ha`});
  el.querySelector('#txtP').innerHTML = `<dl class="kv"><dt>Modelo</dt><dd>RUE 0,8 g MS/MJ PAR · f(T) base 4,5 °C, óptimo 15–21 °C · f(agua) = Ks de FAO-56 · f(estación) espigado de mayo y bache estival ${est('NV')}</dd>
   <dt>Producción anual</dt><dd><b>${C.fmt(P.anual_kg_ha / 1000, 1)} t MS/ha·año</b> estimadas en esta parcela (rango de praderas atlánticas cantábricas: 8–12 t; prado natural asturiano ≈ 5 t utilizadas, SERIDA)</dd>
   <dt>Suelo</dt><dd>Raíz efectiva ${C.fmt(P.agua.zr, 2)} m (menos en ladera) · agua útil total ${f0(P.agua.TAW)} mm · agotamiento ${f0(P.agua.Dr)} mm · θ ERA5-Land ${f2(S.theta)} m³/m³ (saturación ${f0(100 * S.saturacion)} %)</dd>
   <dt>Ganado</dt><dd>${C.esc(S.transitabilidad.ganado)}</dd>
   <dt>Cota</dt><dd>${f0(P.cota)} m: ${P.cota > 448 ? f1((P.cota - 448) * 0.65 / 100) + ' °C más fría' : f1((448 - P.cota) * 0.65 / 100) + ' °C más templada'} que la base → ${P.cota > 448 ? 'arranque primaveral más tardío' : 'arranque primaveral más temprano y más riesgo de sequía estival'}</dd></dl>`;
 }

 function vSanidad(el) { const CL = C.clima, Sd = CL.sanidad(); if (!Sd) { el.innerHTML = vacio('Sin datos'); return; } const F = Sd.fasciola;
  const t7 = (arr, k, thr, lbl) => `<div class="tw"><table class="t"><thead><tr><th>Día</th><th class="n">${lbl}</th><th>Nivel</th></tr></thead><tbody>${arr.map(d => { const n = d[k] >= thr[2] ? 3 : d[k] >= thr[1] ? 2 : d[k] >= thr[0] ? 1 : 0; return `<tr><td>${C.d(d.f + 'T12:00')}</td><td class="n">${d[k]}</td><td>${tag(n)}</td></tr>`; }).join('')}</tbody></table></div>`;
  el.innerHTML = `<div class="grid g2">
  <div class="card"><h3>Fasciola hepática · índice de Ollerenshaw ${est('V')}</h3>
   <div class="row" style="gap:18px"><div class="kpi"><div class="v">${f0(F.mt30)}</div><div class="l">Mt de los últimos 30 d (tope 100)</div><div class="d">${F.n_lluvia} días de lluvia > 1 mm · ${f0(F.R)} mm de lluvia · ${f0(F.P)} mm de ET0 · Tmed ${f1(F.Tm)} °C</div></div>
   <div class="kpi"><div class="v">${f0(F.estival)}</div><div class="l">Suma may–oct (12 meses)</div><div class="d">${C.esc(F.banda_estival)}</div></div><div class="kpi"><div class="v">${f0(F.anual)}</div><div class="l">Suma anual (meses con Tmed ≥ 10 °C)</div></div></div>
   <div id="c_f" style="margin-top:10px"></div>
   <div class="clx-sm">Mt = n·(R − P + 5), con R y P en pulgadas; Mt = 0 si la temperatura media mensual es < 10 °C (Galba truncatula y el desarrollo larvario se detienen). Bandas de la suma estival: ≤ 300 poca o ninguna enfermedad · ≤ 400 pérdidas ocasionales · ≤ 474 prevalente · > 474 epidemia.</div>
   <div class="a" style="margin-top:6px"><b>Acción:</b> vallar fuentes y regueros, drenar zonas encharcadas, coprología o ELISA en suero en otoño y tratamiento estratégico con receta veterinaria (respetar el tiempo de espera de carne).</div></div>
  <div class="card"><h3>Culicoides / lengua azul ${est('P')}</h3><div class="row" style="gap:18px"><div class="kpi"><div class="v">${Sd.culicoides.proximos.filter(d => d.h >= 3).length}/${Sd.culicoides.proximos.length}</div><div class="l">días favorables (hoy + 7)</div></div><div class="kpi"><div class="v">${Sd.culicoides.dias_libres_estimados}</div><div class="l">días «libres» estimados en el histórico</div><div class="d">${Sd.culicoides.libre_desde ? `${C.d(Sd.culicoides.libre_desde)} → ${C.d(Sd.culicoides.libre_hasta)}` : 'ninguno: el clima atlántico no da periodo libre claro'}</div></div></div>
   <div id="c_cu" style="margin-top:10px"></div>${t7(Sd.culicoides.proximos, 'h', [3, 5, 6], 'h crepusc. favorables')}
   <div class="clx-sm" style="margin-top:6px">Hora favorable: crepúsculo (5–10 h y 18–23 h), T ≥ 10 °C, viento a 2 m < 3 m/s y lluvia < 1 mm/h. El periodo estacionalmente libre oficial lo declara el MAPA con capturas (Reglamento (CE) 1266/2007, anexo V); aquí solo se estima.</div></div>
  <div class="card"><h3>Moscas y tábanos ${est('P')}</h3><div id="c_mo"></div>${t7(Sd.moscas.proximos, 'h', [4, 9, 99], 'h de actividad')}<div class="clx-sm" style="margin-top:6px">Haematobia/Musca: día, T ≥ 18 °C, viento < 4 m/s, sin lluvia. Tábanos: radiación > 300 W/m², T ≥ 22 °C, calma. Moscas y tábanos molestan y reducen el pastoreo; transmiten la queratoconjuntivitis («ojo blanco»), sobre todo en terneros.</div></div>
  <div class="card"><h3>Neumonía de terneros (frío húmedo y cambios bruscos) ${est('NV')}</h3><div id="c_ne"></div>
   <div class="tw"><table class="t"><thead><tr><th>Día</th><th class="n">h frío húmedo</th><th class="n">T mín / máx</th><th>Cambio brusco</th><th>Nivel</th></tr></thead><tbody>${Sd.neumonia.proximos.map(d => `<tr><td>${C.d(d.f + 'T12:00')}</td><td class="n">${d.h}</td><td class="n">${f1(d.tmin)} / ${f1(d.tmax)} °C</td><td>${d.salto ? 'sí' : '—'}</td><td>${tag(d.n)}</td></tr>`).join('')}</tbody></table></div>
   <div class="clx-sm" style="margin-top:6px">Hora de frío húmedo: T ≤ 10 °C con HR ≥ 90 % o lluvia. Cambio brusco: la T media varía ≥ 5 °C respecto al día anterior o la oscilación del día es ≥ 12 °C. Nivel 1: ≥ 12 h de frío húmedo o cambio brusco · 2: ≥ 12 h de frío húmedo con cambio brusco o sensación térmica ≤ 2 °C · 3: ≥ 16 h, sensación ≤ 0 °C y cambio brusco o rachas ≥ 15 m/s. Índice propio y orientativo; los cambios bruscos de temperatura se asocian a más enfermedad respiratoria (Snowder et al. 2006).</div>
   <div class="a" style="margin-top:6px"><b>Acción:</b> nave ventilada sin corrientes a la altura del ternero, cama seca, sin hacinar ni mezclar edades; refugio en el pasto; vigilar tos y fiebre; plan vacunal con el veterinario.</div></div>
  <div class="card"><h3>Diarreas neonatales (barro y lluvia en las parideras) ${est('NV')}</h3><div id="c_di"></div><div class="tw"><table class="t"><thead><tr><th>Día</th><th class="n">Lluvia 72 h</th><th>Nivel</th></tr></thead><tbody>${Sd.diarrea.proximos.map(d => `<tr><td>${C.d(d.f + 'T12:00')}</td><td class="n">${d.p3} mm</td><td>${tag(d.n)}</td></tr>`).join('')}</tbody></table></div>
   <div class="clx-sm" style="margin-top:6px">Nivel por lluvia acumulada en 72 h (20 / 40 / 60 mm, con T media ≥ 5 °C) o ≥ 80 mm en 7 días. El barro y la cama sucia en la zona de partos concentran los agentes de diarrea del recién nacido (Cho y Yoon 2014); umbrales propios y orientativos. Solo es relevante con partos o terneros de menos de un mes.</div>
   <div class="a" style="margin-top:6px"><b>Acción:</b> parideras secas con paja limpia, mover la zona de partos si se embarra, separar a las vacas por parir de las que ya tienen terneros mayores, calostro en las primeras horas, suero oral y aviso al veterinario ante diarrea.</div></div>
  </div>`;
  plot(el.querySelector('#c_f'), {n: F.meses.length, xlab: i => mesTxt(F.meses[i].mes), dec: 0, min: 0, max: 100, series: [{name: 'Mt mensual', color: '--vio', bar: true, data: F.meses.map(o => o.Mt)}], hlines: [{v: 50, color: '--warn', txt: '50'}], tipX: i => `<br>${F.meses[i].ndl} días de lluvia · ${f0(F.meses[i].p)} mm · ET0 ${f0(F.meses[i].et0)} mm · ${f1(F.meses[i].tmed)} °C`, h: 140});
  const mb = (id, arr, name, color) => plot(el.querySelector(id), {n: arr.length, xlab: i => mesTxt(arr[i].mes), dec: 0, zero: true, unit: 'días', series: [{name, color, bar: true, data: arr.map(o => o.dias)}], h: 120});
  mb('#c_cu', Sd.culicoides.meses, 'Días favorables a Culicoides', '--vio'); mb('#c_mo', Sd.moscas.meses, 'Días con actividad de moscas', '--acc'); mb('#c_ne', Sd.neumonia.meses, 'Días de riesgo de neumonía (nivel ≥ 2)', '--info'); mb('#c_di', Sd.diarrea.meses, 'Días de barro en las parideras (nivel ≥ 2)', '--bad');
 }

 function vVuelo(el) { const CL = C.clima, V = CL.ventanasVuelo(168); if (!V || !V.horas.length) { el.innerHTML = vacio('Sin previsión para calcular ventanas de vuelo'); return; }
  const a = V.ahora, L = V.limites; const nx = V.ventanas.find(w => Date.parse(w.hasta) > Date.now() && w.horas >= 2);
  const byDay = []; V.horas.forEach(h => { const p = CL.locParts(Date.parse(h.t)); const k = `${DIAS[p.dow]} ${p.d}`; let d = byDay.find(x => x.k === k); if (!d) { d = {k, h: Array(24).fill(null)}; byDay.push(d); } d.h[p.h] = h; });
  const cell = (h, cap) => { if (!h) return '<i></i>'; const ok = cap ? h.capsula_ok : h.ok; const c = !ok ? 'b' : (!cap && h.avisos.length) ? 'w' : 'ok';
   return `<i class="${c}${h.noche ? ' n' : ''}" title="${C.esc(hh(h.t))} · ${ok ? 'apto' : 'NO apto'}${!cap ? ` · ${f1(h.v40)} m/s, racha ${f1(h.g40)} m/s a 40 m` : ''}${(cap ? [] : h.motivos.concat(h.avisos)).length ? ' · ' + C.esc(h.motivos.concat(h.avisos).join(', ')) : ''}"></i>`; };
  const strip = cap => `<div class="clx-strip"><span></span>${Array.from({length: 24}, (_, i) => `<span class="h">${i % 3 ? '' : i}</span>`).join('')}${byDay.map(d => `<span class="small">${d.k}</span>${d.h.map(h => cell(h, cap)).join('')}`).join('')}</div>`;
  el.innerHTML = `<div class="grid g4" style="margin-bottom:12px">
   ${st('Dron ahora', a.ok ? '<span style="color:var(--ok)">Apto</span>' : '<span style="color:var(--bad)">No apto</span>', a.ok ? (a.avisos.join(', ') || 'sin restricciones') : a.motivos.join(', '))}
   ${st('Box ahora', a.capsula_ok ? '<span style="color:var(--ok)">Puede abrir</span>' : '<span style="color:var(--bad)">Cerrada</span>', `racha a 10 m ${f1(a.g40 / 1.1)} m/s (límite ${L.capsula_racha})`)}
   ${st('Horas aptas (7 d)', f0(V.pct_apto) + ' %', `${V.ventanas.length} ventanas dron + box`)}
   ${st('Próxima ventana ≥ 2 h', nx ? hh(nx.desde) : '—', nx ? `${nx.horas} h · viento máx ${f1(nx.vmax)} m/s · racha ${f1(nx.gmax)} m/s` : 'ninguna en 7 d')}
  </div>
  <div class="card" style="margin-bottom:12px"><h3>Pastor aéreo · horas aptas (verde), con aviso (ámbar), no aptas (rojo); noche atenuada</h3>${strip(false)}
   <div class="clx-sm" style="margin-top:8px">Límites: viento sostenido ${L.viento} m/s y racha ${L.racha} m/s a ${L.alt} m AGL (viento de 10 m extrapolado con perfil 1/7: ×${f2(Math.pow(L.alt / 10, 1 / 7))}; racha ×1,10), lluvia > ${L.lluvia_bloq} mm/h, visibilidad < ${L.visib} km, tormenta (CAPE ≥ 300 J/kg con precipitación) y engelamiento (T ≤ 3 °C, HR ≥ 95 % y precipitación).</div></div>
  <div class="card" style="margin-bottom:12px"><h3>Box del Pastor aéreo · apertura del techo</h3>${strip(true)}<div class="clx-sm" style="margin-top:8px">Cerrada con racha a 10 m > ${L.capsula_racha} m/s, lluvia > ${L.lluvia_bloq} mm/h, nieve, riesgo de hielo en las guías (T ≤ 0,5 °C y HR ≥ 90 %) o tormenta.</div></div>
  <div class="card"><h3>Ventanas operativas (dron y box)</h3><div class="tw" style="max-height:340px"><table class="t"><thead><tr><th>Desde</th><th>Hasta</th><th class="n">Horas</th><th class="n">Viento máx 40 m</th><th class="n">Racha máx 40 m</th><th class="n">Nocturnas</th><th>Avisos</th></tr></thead><tbody>
  ${V.ventanas.map(w => `<tr><td>${hh(w.desde)}</td><td>${hh(w.hasta)}</td><td class="n">${w.horas}</td><td class="n">${f1(w.vmax)} m/s</td><td class="n">${f1(w.gmax)} m/s</td><td class="n">${w.noche}</td><td class="small">${C.esc(w.avisos.join(', ')) || '—'}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">Sin ventanas</td></tr>'}</tbody></table></div></div>`;
 }

 function vHist(el) { const CL = C.clima, R = CL.resumenAnual(); if (!R) { el.innerHTML = vacio('Sin histórico'); return; } const M = R.meses;
  el.innerHTML = `<div class="muted small" style="margin-bottom:10px">Doce meses completos del reanálisis ERA5/ERA5-Land (${mesTxt(R.desde)} – ${mesTxt(R.hasta)}) en la base (448 m). Cálculos con los mismos modelos que la previsión.</div>
  <div class="grid g6" style="margin-bottom:12px">
   ${st('Días ITH máx ≥ 75 (alerta)', R.dias_ith75, `≥ 72: ${R.dias_ith72} · ≥ 79: ${R.dias_ith79} · ≥ 84: ${R.dias_ith84}`)}
   ${st('Horas ITH ≥ 75', f0(R.horas_ith75), `≥ 72: ${f0(R.horas_ith72)} h · días con ITH medio ≥ 72: ${R.dias_ithmed72}`)}
   ${st('Pastoreo diurno reducido', R.dias_pastoreo_reducido + ' días', `≥ 3 h de ITH ≥ 75 entre 10 y 19 h (NV) · neumonía (nivel ≥ 2): ${R.dias_neumonia} d · barro: ${R.dias_barro} d`)}
   ${st('Heladas (Tmín ≤ 0 °C)', R.heladas, `Tmín absoluta ${f1(R.tmin)} °C · Tmáx ${f1(R.tmax)} °C`)}
   ${st('Lluvia', f0(R.lluvia) + ' mm', `${R.dias_lluvia} días > 1 mm · ET0 ${f0(R.et0)} mm · balance ${f0(R.lluvia - R.et0)} mm`)}
   ${st('Pasto estimado', C.fmt(R.pasto_kg_ha / 1000, 1) + ' t MS/ha', `media de las 5 parcelas · Ollerenshaw may–oct ${f0(R.ollerenshaw_estival)} (${C.esc(R.ollerenshaw_banda)})`)}
  </div>
  <div class="grid g2">
   <div class="card"><h3>Días de estrés térmico por mes (ITH máx diario)</h3><div id="h_s"></div></div>
   <div class="card"><h3>Heladas por mes (días con Tmín ≤ 0 °C)</h3><div id="h_h"></div></div>
   <div class="card"><h3>Lluvia mensual (mm)</h3><div id="h_p"></div></div>
   <div class="card"><h3>Balance hídrico mensual: lluvia − ET0 (mm)</h3><div id="h_b"></div></div>
   <div class="card"><h3>Crecimiento de pasto mensual estimado (kg MS/ha·d)</h3><div id="h_g"></div></div>
   <div class="card"><h3>Índice de Ollerenshaw mensual (Mt)</h3><div id="h_o"></div></div>
  </div>
  <div class="card" style="margin-top:12px"><h3>Tabla mensual</h3><div class="tw"><table class="t"><thead><tr><th>Mes</th><th class="n">T media</th><th class="n">T máx</th><th class="n">T mín</th><th class="n">Lluvia</th><th class="n">Días > 1 mm</th><th class="n">ET0</th><th class="n">Balance</th><th class="n">ITH ≥ 72</th><th class="n">ITH ≥ 75</th><th class="n">ITH ≥ 79</th><th class="n">Heladas</th><th class="n">Pastoreo reducido (d)</th><th class="n">Neumonía (d)</th><th class="n">Mt</th><th class="n">Pasto</th></tr></thead><tbody>
  ${M.map(o => `<tr><td>${mesTxt(o.mes)}</td><td class="n">${f1(o.tmed)}</td><td class="n">${f1(o.tmax)}</td><td class="n">${f1(o.tmin)}</td><td class="n">${f0(o.p)}</td><td class="n">${o.ndl}</td><td class="n">${f0(o.et0)}</td><td class="n">${f0(o.balance)}</td><td class="n">${o.d72}</td><td class="n">${o.d75}</td><td class="n">${o.d79}</td><td class="n">${o.heladas}</td><td class="n">${o.past_red}</td><td class="n">${o.neu}</td><td class="n">${f0(o.Mt)}</td><td class="n">${f0(o.pasto)}</td></tr>`).join('')}
  </tbody></table></div></div>`;
  const b = {n: M.length, xlab: i => mesTxt(M[i].mes), h: 160};
  plot(el.querySelector('#h_s'), {...b, dec: 0, unit: 'días', zero: true, series: [{name: 'ITH ≥ 72', color: '--warn', bar: true, data: M.map(o => o.d72)}, {name: 'ITH ≥ 75', color: '#ff8a3d', bar: true, data: M.map(o => o.d75)}, {name: 'ITH ≥ 79', color: '--bad', bar: true, data: M.map(o => o.d79)}]});
  plot(el.querySelector('#h_h'), {...b, dec: 0, unit: 'días', zero: true, series: [{name: 'Heladas', color: '--info', bar: true, data: M.map(o => o.heladas)}], tipX: i => `<br>Tmín ${f1(M[i].tmin)} °C`});
  plot(el.querySelector('#h_p'), {...b, dec: 0, unit: 'mm', zero: true, series: [{name: 'Lluvia', color: '--info', bar: true, data: M.map(o => o.p)}, {name: 'ET0', color: '--acc', data: M.map(o => o.et0)}]});
  plot(el.querySelector('#h_b'), {...b, dec: 0, unit: 'mm', zero: true, series: [{name: 'Lluvia − ET0', color: '--info', bar: true, data: M.map(o => o.balance), colorOf: v => v < 0 ? '#ff8a3d' : '--info'}], hlines: [{v: 0, color: '--mute'}]});
  plot(el.querySelector('#h_g'), {...b, dec: 0, unit: 'kg MS/ha·d', zero: true, series: [{name: 'Crecimiento', color: '--ok', bar: true, data: M.map(o => o.pasto)}]});
  plot(el.querySelector('#h_o'), {...b, dec: 0, min: 0, max: 100, series: [{name: 'Mt', color: '--vio', bar: true, data: M.map(o => o.Mt)}], hlines: [{v: 50, color: '--warn', txt: '50'}]});
 }

 function vMetodo(el) { const CL = C.clima;
  const ec = (t, e, x, s) => `<div class="card"><h3>${t} ${est(s)}</h3><div class="clx-eq">${C.esc(e)}</div><div class="small muted">${x}</div></div>`;
  el.innerHTML = `<div class="row" style="margin-bottom:10px;gap:10px;align-items:center"><span class="muted">Resumen de fórmulas y umbrales.</span><span class="small">${est('V')} verificado · ${est('P')} publicado, no cotejado línea a línea · ${est('NV')} estimación o calibración propia</span></div>
  <div class="grid g3">
   ${ec('ITH / THI', 'ITH = (1,8·T + 32) − (0,55 − 0,0055·HR)·(1,8·T − 26)', 'NRC 1971. Clases para vacuno de carne (LCI 1970): normal < 75 · alerta 75–78 · peligro 79–83 · emergencia ≥ 84. Franja 72–74 de vigilancia para los más sensibles (vacas con cría, toros, capa oscura −2, terneros sin sombra): criterio propio (NV). Alternativa húmeda: Yousef 1985 = T + 0,36·Td + 41,2.', 'P')}
   ${ec('ITH ajustado', 'ITHaj = 4,51 + ITH − 1,992·V₂ + 0,0068·RAD', 'Mader, Davis y Brown-Brandl 2006. V₂ = viento a 2 m (m/s, FAO-56: ×0,748 del de 10 m), RAD global (W/m²).', 'P')}
   ${ec('CCI', 'CCI = T + fHR + fV + fRAD\nfHR = e^(0,00182·HR + 1,8·10⁻⁵·T·HR)·(0,000054·T² + 0,00192·T − 0,0246)·(HR − 30)\nfV = −6,56 / e^((1/(2,26·V + 0,23))^0,45) − 0,00566·V² + 3,33\nfRAD = 0,0076·RAD − 0,00002·RAD·T + 0,00005·T²·√RAD + 0,1·T − 2', 'Mader, Johnson y Gaughan 2010. Calor: 25/30/35/40/45 °C. Frío adulto: 0/−10/−20/−30/−40. Neonato: 5/0/−5/−10/−15.', 'V')}
   ${ec('Sensación por viento', 'WCT = 13,12 + 0,6215·T − 11,37·V^0,16 + 0,3965·T·V^0,16', 'JAG/TI 2001 (V en km/h a 10 m; válida con T ≤ 10 °C y V ≥ 4,8 km/h).', 'V')}
   ${ec('Terneros: LCT', 'LCT = 15 °C (< 21 d) · 10 °C (21–60 d) · 5 °C (2–6 m)\n+8 °C con el pelo mojado\ndéficit = LCT − min(T, WCT)', 'Valores orientativos (Carstens 1994; NRC 2000); pelo mojado: Ames 1980. ≈ +2 % de energía de mantenimiento por °C de déficit (orden de magnitud). Niveles: 0–5 / 5–10 / > 10 °C.', 'P')}
   ${ec('Agua de bebida (estimación)', 'Agua (L/d) = PV · (0,055 + 0,0022·max(0, Tmed − 5)) · k\nk = 1,7 vaca con cría · 1,0 sin cría · 1,05 novilla · 0,75 toro\nternero: 0,08·PV·(1 + 0,03·max(0, T − 20)) además de la leche materna', 'Estimación propia ajustada al orden de magnitud de las tablas de consumo de agua de vacuno de carne (NRC 2000, a partir de Winchester y Morris 1956). Sube con el calor y con el amamantamiento. Peso por defecto 550 kg vaca, 380 novilla, 800 toro si la ficha no lo trae.', 'NV')}
   ${ec('Pastoreo y fertilidad con calor', 'Pastoreo diurno reducido: ≥ 3 h con ITH ≥ 75 entre 10 y 19 h\nFertilidad: ITH máx ≥ 72 → vigilar · ≥ 79 → alto (un nivel menos fuera de la monta)', 'Con calor el vacuno pasta al amanecer, al anochecer y de noche (criterio NV). Vacas: la gestación baja con ITH ≈ 72 y > 23 °C en la cubrición (Amundson 2006). Toro: el semen puede resentirse ≈ 6–8 semanas tras el episodio (Hansen 2009).', 'P')}
   ${ec('Neumonía y diarreas de terneros', 'h frío húmedo: T ≤ 10 °C y (HR ≥ 90 % o lluvia)\ncambio brusco: |ΔTmed| ≥ 5 °C o Tmáx − Tmín ≥ 12 °C\nneumonía: 1 = ≥ 12 h o cambio · 2 = ≥ 12 h con cambio o WCT ≤ 2 °C · 3 = ≥ 16 h, WCT ≤ 0 °C y cambio o racha ≥ 15 m/s\ndiarreas: lluvia 72 h ≥ 20 / 40 / 60 mm (T media ≥ 5 °C) o 7 d ≥ 80 mm', 'Índices propios y orientativos (umbrales sin validar). Contexto: Snowder 2006 (cambios de temperatura y enfermedad respiratoria), Cho y Yoon 2014 (diarreas del recién nacido).', 'NV')}
   ${ec('Ajuste por cota', 'T(z) = T(448) − 0,0065·(z − 448)\nTd constante → HR(z) = 100·e(Td)/e(T(z))', 'Gradiente de la atmósfera tipo ICAO. Limitación: en noches de calma hay inversión y el fondo del valle puede estar más frío.', 'V')}
   ${ec('Pasto', 'G = RUE·0,48·Rs·fInt·f(T)·Ks·f(estación)·10   [kg MS/ha·d]\nRUE = 0,8 g/MJ · fInt = 0,75 · f(T): 4,5 → 15–21 → 33 °C', 'Monteith 1977 (RUE) calibrado para ≈ 10 t MS/ha·año a 450 m con forma atlántica (SERIDA). Ks del balance hídrico FAO-56 diario.', 'NV')}
   ${ec('Balance hídrico (FAO-56)', 'Dr,i = Dr,i−1 − (P − RO) + Kc·ET0·Ks\nTAW = 1000·(θcc − θpmp)·Zr  ·  RAW = p·TAW\nKs = (TAW − Dr)/((1 − p)·TAW) si Dr > RAW', 'θcc 0,32, θpmp 0,14; Zr 0,6 m reducida con la pendiente; Kc 0,95; escorrentía (P − 8 mm)·(0,1 + 0,6·pendiente).', 'P')}
   ${ec('Fasciola (Ollerenshaw)', 'Mt = n·(R − P + 5)   (R, P en pulgadas; n = días > 1 mm)\nMt = 0 si Tmed < 10 °C; tope 100', 'Ollerenshaw y Rowlands 1959; forma de Fox et al. 2011. Suma may–oct: 300 / 400 / 474.', 'V')}
   ${ec('Pisoteo y deslizamiento', 'pisoteo: θ ≥ θcc − 0,01 o P72h ≥ 15 → 1 · θ ≥ θcc + 0,03 o P72h ≥ 30 → 2 · θ ≥ θsat − 0,02 o P72h ≥ 60 → 3\n(+1 con pendiente ≥ 30 %, −1 con < 20 %)\ndeslizamiento: P72h ≥ 60/80 mm y pendiente ≥ 30 %', 'θ de ERA5-Land 0–7 cm; θcc/θsat de HTESSEL textura media (0,347/0,439). Umbrales propios.', 'NV')}
   ${ec('Dron y box', 'V40 = V10·(40/10)^(1/7) ≤ 12 m/s · racha40 = 1,1·racha10 ≤ 15 m/s\nlluvia ≤ 2,5 mm/h · visibilidad ≥ 1 km · sin tormenta ni engelamiento', 'Límites de operación del Pastor aéreo y su box.', 'P')}
  </div>
  <div class="card" style="margin-top:12px"><h3>Fuentes</h3><div class="tw"><table class="t"><thead><tr><th>Id</th><th>Estado</th><th>Referencia</th></tr></thead><tbody>${CL.FUENTES.map(f => `<tr><td class="mono">${f.id}</td><td>${est(f.e)}</td><td>${C.esc(f.c)}${f.u ? ` <a href="${C.esc(f.u)}" target="_blank" rel="noopener">enlace</a>` : ''}</td></tr>`).join('')}</tbody></table></div>
   <div class="clx-sm" style="margin-top:8px">Datos: ${C.esc(window.CUEVA_CLIMA?.meta?.fuente_hist || '')} · ${C.esc(window.CUEVA_CLIMA?.meta?.fuente_prev || '')} · descargado ${C.esc(window.CUEVA_CLIMA?.meta?.descargado || '—')}. Cálculo inicial de agregados: ${CL.datos()?.ms_build ?? '—'} ms.</div></div>`;
 }

 const VIEWS = {ahora: vAhora, prev: vPrev, riesgos: vRiesgos, pasto: vPasto, sanidad: vSanidad, vuelo: vVuelo, hist: vHist, metodo: vMetodo};
 const show = (el, t) => { tab = VIEWS[t] ? t : 'ahora'; el.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === tab)); const b = el.querySelector('#clxBody');
  try { VIEWS[tab](b); } catch (e) { console.error(e); b.innerHTML = `<div class="card"><b>Error en la pestaña ${tab}</b><pre class="code">${C.esc(e.stack)}</pre></div>`; } };

 C.register('clima', {
  render(el, arg) { css(); host = el; if (!C.clima || !window.CUEVA_CLIMA) { el.innerHTML = '<div class="card"><b>Falta data/clima.js o js/clima_core.js</b></div>'; return; }
   const m = C.clima.now(); const ra = C.clima.resumenAnual();
   el.innerHTML = `<h1 class="pg">Clima y bienestar animal</h1><div class="pgsub">Control meteorológico del ganado · Villafufre (Valles Pasiegos) · base 448 m, parcelas 197–585 m · ${C.esc(m?.fuente || '')} · ${ra ? `año real: ${ra.dias_ith75} días con ITH ≥ 75, ${ra.heladas} heladas, ${f0(ra.lluvia)} mm` : ''}</div>
    <div class="tabs">${TABS.map(([k, t]) => `<a data-t="${k}" href="#clima/${k}">${t}</a>`).join('')}</div><div id="clxBody"></div>`;
   el.querySelectorAll('.tabs a').forEach(a => a.onclick = e => { e.preventDefault(); history.replaceState(null, '', '#clima/' + a.dataset.t); show(el, a.dataset.t); });
   show(el, arg && VIEWS[arg] ? arg : tab);
   clearInterval(timer); timer = setInterval(() => { if (!document.body.contains(el)) return; if (tab === 'ahora' && !el.querySelector('.clx-tip:not([hidden])')) show(el, 'ahora'); }, 60000);
  },
  destroy() { clearInterval(timer); timer = null; host = null; },
 });
})();
