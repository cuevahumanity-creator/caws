(() => {
  const texturas = window.CUEVA_ORTOFOTOS;
  const terreno = window.CUEVA_T2;
  const recurso = url => texturas[url.split('/').pop()] || url;
  if (!terreno || !texturas) return;
  terreno.orto_utm = recurso(terreno.orto_utm);
  for (const hoja of terreno.hires || []) hoja.url = recurso(hoja.url);
  window.THREE.DefaultLoadingManager.setURLModifier(recurso);
})();
