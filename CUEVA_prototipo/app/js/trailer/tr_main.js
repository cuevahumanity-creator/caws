'use strict';
(() => {
 const $ = s => document.querySelector(s);

 window.__errs = []; const ce = console.error.bind(console); console.error = (...a) => { try { const s = a.map(x => String(x && x.message || x)).join(' '); const m = s.match(/ERROR: 0:\d+:[^\n]*/g); window.__errs.push((m ? m.slice(0, 3).join(' | ') + ' @' + (s.match(/SHADER_NAME (\w+)/) || [])[1] : s.slice(0, 240))); } catch (e) {} ce(...a); };
 const q = new URLSearchParams(location.search); let Q = q.get('q') === 'media' ? 'media' : 'alta';
 let R, playing = false, started = false, tPause = 0, scale = 1, fpsAcc = [], rec = null, recCv = null, recG = null, lastNow = 0, silentT0 = 0, silent = false;
 const glCv = $('#gl'), hudCv = $('#hud');
 const clockT = () => silent ? (playing ? (performance.now() / 1000 - silentT0) : tPause) : (playing ? TR.Audio.time() : tPause);

 async function boot() {
  R = new THREE.WebGLRenderer({canvas: glCv, antialias: false, powerPreference: 'high-performance', stencil: false});

  try { const gl = R.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'), gpu = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; TR.gpu = gpu; if (!q.get('q') && /Intel|UHD|Iris|Mesa|SwiftShader|llvmpipe|Microsoft Basic/i.test(gpu)) { Q = 'media'; scale = .72; } } catch (e) {}
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputEncoding = THREE.LinearEncoding; R.toneMapping = THREE.NoToneMapping; R.autoClear = true;
  TR.Post.init(R); TR.HUD.init(hudCv);
  const bar = $('#ldBar'), msg = $('#ldMsg');
  try { await TR.World.build(R, Q, (k, m) => { bar.style.width = (k * 100).toFixed(0) + '%'; msg.textContent = m; }); }
  catch (e) { console.error(e); msg.textContent = 'No se pudo preparar la escena: ' + e.message; return; }
  TR.Dir.init(); resize(); addEventListener('resize', resize);

  msg.textContent = 'Compilando sombreadores…'; await new Promise(r => setTimeout(r, 30));
  for (const s of TR.Dir.shots) { const o = TR.Dir.frame(s.t0 + .5); TR.Post.render(o.scene, o.cam, s.t0); }
  TR.Dir.forceReset(); TR.Dir.frame(0); TR.HUD.clear();
  $('#loading').classList.add('done'); $('#start').classList.add('on');
  $('#tri').textContent = `${TR.World.treeCount.toLocaleString('es-ES')} árboles clasificados de la ortofoto · ${TR.World.cows.length} animales · calidad ${Q}`;
  buildTimeline(); requestAnimationFrame(loop);
 }
 function resize() { const w = innerWidth, h = innerHeight, pr = Math.min(1.5, devicePixelRatio || 1) * scale; R.setPixelRatio(pr); R.setSize(w, h, false); glCv.style.width = w + 'px'; glCv.style.height = h + 'px';
  TR.Post.setSize(Math.round(w * pr), Math.round(h * pr)); const letter = Math.max(0, 1 - (w / h) / 2.39); TR.Post.params.letterFrac = letter; TR.HUD.resize(w, h, letter);
  TR.Dir.cam.aspect = w / h; TR.Dir.cam.updateProjectionMatrix(); if (TR.World.studioCam) { TR.World.studioCam.aspect = w / h; TR.World.studioCam.updateProjectionMatrix(); } }

 function loop(now) { requestAnimationFrame(loop); if (!TR.World.ready || leaving) return; const dtw = lastNow ? (now - lastNow) / 1000 : .016; lastNow = now;
  let t = clockT(); if (t >= TR.Dir.LENGTH) { t = TR.Dir.LENGTH - .001; if (playing) end(); }
  const o = TR.Dir.frame(Math.max(0, t)); TR.Post.render(o.scene, o.cam, t);
  if (rec && recG) { recG.drawImage(glCv, 0, 0, recCv.width, recCv.height); recG.drawImage(hudCv, 0, 0, recCv.width, recCv.height); }
  $('#tl i').style.width = (t / TR.Dir.LENGTH * 100) + '%'; $('#tc').textContent = fmt(t) + ' / ' + fmt(TR.Dir.LENGTH);

  if (playing) { fpsAcc.push(dtw); if (fpsAcc.length > 90) { const avg = fpsAcc.reduce((a, b) => a + b, 0) / fpsAcc.length; fpsAcc = [];
    if (avg > 1 / 38 && scale > .55) { scale = Math.max(.55, scale - .12); resize(); } else if (avg < 1 / 57 && scale < 1) { scale = Math.min(1, scale + .08); resize(); } } } }
 const fmt = t => { t = Math.max(0, t); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };


 function play(from = 0, withSound = true) { started = true; $('#start').classList.remove('on'); $('#cta').classList.remove('on'); TR.Dir.ctaShown = false; document.body.classList.add('playing');
  silent = !withSound; if (!silent) { try { TR.Audio.init(); TR.Audio.play(from); } catch (e) { console.warn(e); silent = true; } } if (silent) silentT0 = performance.now() / 1000 - from;
  playing = true; TR.Dir.forceReset(); }
 function pause() { if (!started) return; if (playing) { tPause = clockT(); playing = false; if (!silent) TR.Audio.pause(); document.body.classList.add('paused'); } else { if (!silent) { TR.Audio.resume(); } else silentT0 = performance.now() / 1000 - tPause; playing = true; document.body.classList.remove('paused'); } }
 function seek(t) { t = C.clamp(t, 0, TR.Dir.LENGTH - .05); if (!started) return; if (!silent) { TR.Audio.play(t); if (!playing) { tPause = t; TR.Audio.pause(); } } else { silentT0 = performance.now() / 1000 - t; tPause = t; } TR.Dir.forceReset(); }
 function end() { playing = false; tPause = TR.Dir.LENGTH - .001; TR.Audio.stop(); if (rec) stopRec(); showCTA(); document.body.classList.remove('playing'); }
 const showCTA = () => { $('#cta').classList.add('on'); setTimeout(() => { try { $('#cEnter').focus({preventScroll: true}); } catch (e) {} }, 300); };
 TR.Dir.onCTA = showCTA;


 let leaving = false;
 function enterPlatform(e) { const dest = (e && e.currentTarget && e.currentTarget.id === 'cApp') ? 'movil/index.html' : 'index.html#sala'; if (e) e.preventDefault(); if (leaving) return; leaving = true; if (rec) stopRec(); try { TR.Audio.stop(); } catch (er) {}
  $('#veil').classList.add('on'); setTimeout(() => { location.href = dest; }, 450); }
 TR.enterPlatform = enterPlatform;


 function startRec() { recCv = document.createElement('canvas'); const w = Math.min(1920, innerWidth * 1.5 | 0), h = Math.round(w * innerHeight / innerWidth); recCv.width = w - (w % 2); recCv.height = h - (h % 2); recG = recCv.getContext('2d');
  const vs = recCv.captureStream(60); TR.Audio.init(); const tracks = [...vs.getVideoTracks(), ...TR.Audio.recDest.stream.getAudioTracks()]; const ms = new MediaStream(tracks);
  const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)); const chunks = [];
  rec = new MediaRecorder(ms, {mimeType: mime, videoBitsPerSecond: 16e6}); rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = () => { const b = new Blob(chunks, {type: 'video/webm'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'CUEVA_trailer.webm'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); rec = null; recG = null; document.body.classList.remove('rec'); toast('Vídeo guardado en Descargas (CUEVA_trailer.webm)'); };
  rec.start(500); document.body.classList.add('rec'); play(0, true); toast('Grabando el tráiler completo en local… no cambies de pestaña.'); }
 function stopRec() { if (rec && rec.state !== 'inactive') rec.stop(); }
 function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 4200); }


 function buildTimeline() { const tl = $('#tl'); TR.Dir.chapters.forEach(c => { const m = document.createElement('b'); m.style.left = (c.t / TR.Dir.LENGTH * 100) + '%'; m.title = c.name; tl.appendChild(m); });
  tl.addEventListener('click', e => { const b = tl.getBoundingClientRect(); seek((e.clientX - b.left) / b.width * TR.Dir.LENGTH); }); }
 let idle = 0; addEventListener('mousemove', () => { document.body.classList.add('ui'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.remove('ui'), 2200); });


 $('#bPlay').onclick = () => { document.documentElement.requestFullscreen?.().catch(() => {}); play(0, true); };
 $('#bMute').onclick = () => play(0, false);
 $('#bRec').onclick = () => startRec();
 $('#cAgain').onclick = () => play(0, true);
 $('#cEnter').addEventListener('click', enterPlatform); $('#cApp').addEventListener('click', enterPlatform);
 document.querySelectorAll('a[href="index.html#sala"]').forEach(a => a.addEventListener('click', enterPlatform));
 $('#bPause').onclick = () => pause();
 $('#bFull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
 addEventListener('keydown', e => {
  if (leaving) return;
  if ($('#cta').classList.contains('on') && e.key === 'Enter' && !/^(BUTTON|A)$/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); enterPlatform(); return; }
  if (!started) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(0, true); } return; }
  if (e.key === ' ') { e.preventDefault(); pause(); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const t = clockT(), ch = TR.Dir.chapters; let i = ch.findIndex((c, k) => t >= c.t && (k === ch.length - 1 || t < ch[k + 1].t)); i = C.clamp(i + (e.key === 'ArrowRight' ? 1 : -1), 0, ch.length - 1); seek(ch[i].t + .01); }
  else if (e.key.toLowerCase() === 'm') { TR.Audio.mute(TR.Audio.on); toast(TR.Audio.on ? 'Sonido activado' : 'Sonido silenciado'); }
  else if (e.key.toLowerCase() === 'f') $('#bFull').click();
  else if (e.key === 'Escape' && rec) stopRec(); });

 window.__tr = {at(t) { if (!started) play(t, false); seek(t); if (playing) pause(); tPause = t; }, play, pause, seek, enterPlatform, get t() { return clockT(); }, get scale() { return scale; }};
 boot();
})();
