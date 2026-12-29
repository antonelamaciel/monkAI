(() => {
  'use strict';
  const CLAVE = 'monkai_cookies';
  let aviso = null;

  const visto = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CLAVE));
      return !!(v && v.visto);
    } catch (e) { return false; }
  };
  const marcar = () => {
    try { localStorage.setItem(CLAVE, JSON.stringify({ visto: true, fecha: new Date().toISOString() })); } catch (e) {}
  };
  const crearAviso = () => {
    if (aviso) return aviso;
    aviso = document.createElement('div');
    aviso.className = 'cookies';
    aviso.id = 'aviso-cookies';
    aviso.setAttribute('role', 'region');
    aviso.setAttribute('aria-label', 'Advertencia de cookies');
    aviso.innerHTML =
      '<p>Al navegar por este sitio aceptás el uso de cookies. Usamos cookies de Google Analytics para saber qué páginas se visitan. ' +
      'Más información en la <a href="/cookies.html">Política de cookies</a>.</p>' +
      '<div class="cookies__botones">' +
      '<button type="button" data-cookies="entendido">Entendido</button>' +
      '</div>';
    document.body.append(aviso);
    aviso.addEventListener('click', e => {
      if (!e.target.closest('button[data-cookies="entendido"]')) return;
      marcar();
      aviso.hidden = true;
    });
    return aviso;
  };

  if (!visto()) crearAviso().hidden = false;
})();
