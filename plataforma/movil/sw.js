'use strict';
const CACHE = 'cueva-movil-v2';
const APP = ['./', 'index.html', 'telefono.html', 'css/movil.css', 'manifest.webmanifest',
 'js/util.js', 'js/datos.js', 'js/hoy.js', 'js/ficha.js', 'js/rebano.js', 'js/avisos.js', 'js/mapa.js', 'js/mas.js', 'js/app.js', 'js/ejemplo.js',
 'iconos/icono.svg', 'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/icono-maskable-512.png'];
const PLATAFORMA = ['data/gis_data.js', 'data/terreno_v2.js', 'js/core.js', 'js/schemas.js', 'js/seed.js', 'js/seed_gestion.js', 'js/ledger.js', 'js/sim.js',
 'data/dispositivos.js', 'js/clips.js', 'js/mod_salud.js', 'js/mod_cercas.js', 'vendor/qrcode/qrcode.js', 'js/mod_trazabilidad.js', 'js/arranque_datos.js', 'js/api.js',
 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'data/orto_ll.jpg'].map(p => '../' + p);

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all([...APP, ...PLATAFORMA].map(u => c.add(new Request(u, {cache: 'no-cache'})).catch(() => null))))
 .then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cueva-movil-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', e => { const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== location.origin) return;
 e.respondWith(redPrimero(r)); });

async function redPrimero(req) { const c = await caches.open(CACHE);
 const clave = req.mode === 'navigate' ? new URL(/telefono\.html/.test(new URL(req.url).pathname) ? 'telefono.html' : 'index.html', self.registration.scope).href : req;
 const red = fetch(req).then(res => { if (res && res.ok && res.type === 'basic') c.put(clave, res.clone()).catch(() => null); return res; }); red.catch(() => null);
 try { return await Promise.race([red, new Promise((_, ko) => setTimeout(() => ko(new Error('lento')), 3500))]); }
 catch (err) { const hit = await c.match(clave, {ignoreSearch: true}); if (hit) return hit;
  try { return await red; } catch (e) {   }
  return new Response('Sin conexión', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}}); } }
