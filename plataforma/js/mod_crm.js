'use strict';
C.register('crm', { render(el) { if (C.avisoNeutro) C.avisoNeutro(el, 'Contactos'); else el.innerHTML = '<div class="empty">Esta sección no está disponible en esta versión de la plataforma.</div>'; } });
