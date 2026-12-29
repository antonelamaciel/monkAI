(() => {
  'use strict';
  /* Cuando exista la propiedad de Google Analytics 4, pegar acá el ID (por ejemplo 'G-XXXXXXXXXX').
     Mientras esté vacío no se carga Analytics y no se instala ninguna cookie. */
  const GA_ID = '';
  const CLAVE = 'monkai_cookies';
  let aviso = null;

  const leer = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CLAVE));
      return v && typeof v.analitica === 'boolean' ? v : null;
    } catch (e) { return null; }
  };
  const guardar = analitica => {
    try { localStorage.setItem(CLAVE, JSON.stringify({ analitica, fecha: new Date().toISOString() })); } catch (e) {}
  };
  const borrarCookiesGA = () => {
    document.cookie.split(';').forEach(c => {
      const nombre = c.split('=')[0].trim();
      if (nombre === '_ga' || nombre.startsWith('_ga_')) {
        document.cookie = nombre + '=; Max-Age=0; path=/';
        document.cookie = nombre + '=; Max-Age=0; path=/; domain=' + location.hostname;
        document.cookie = nombre + '=; Max-Age=0; path=/; domain=.' + location.hostname;
      }
    });
  };
  const cargarGA = () => {
    if (!/^G-[A-Z0-9]+$/i.test(GA_ID) || window.__monkaiGA) return;
    window.__monkaiGA = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.append(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
  };
  const crearAviso = () => {
    if (aviso) return aviso;
    aviso = document.createElement('div');
    aviso.className = 'cookies';
    aviso.id = 'aviso-cookies';
    aviso.setAttribute('role', 'region');
    aviso.setAttribute('aria-label', 'Aviso de cookies');
    aviso.innerHTML =
      '<p>Usamos cookies de Google Analytics sólo si las aceptás, para saber qué páginas se visitan. ' +
      'Si rechazás, no se instala ninguna. Más detalles en la <a href="/cookies.html">Política de cookies</a>.</p>' +
      '<div class="cookies__botones">' +
      '<button type="button" data-cookies="rechazar">Rechazar</button>' +
      '<button type="button" data-cookies="aceptar">Aceptar</button>' +
      '</div>';
    document.body.append(aviso);
    aviso.addEventListener('click', e => {
      const b = e.target.closest('button[data-cookies]');
      if (!b) return;
      const decision = b.dataset.cookies === 'aceptar';
      guardar(decision);
      aviso.hidden = true;
      if (decision) cargarGA(); else { borrarCookiesGA(); }
    });
    return aviso;
  };

  const actual = leer();
  if (actual) {
    if (actual.analitica) cargarGA();
  } else {
    crearAviso().hidden = false;
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-cookies="preferencias"]')) {
      e.preventDefault();
      crearAviso().hidden = false;
    }
  });
})();
