(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const raiz = document.documentElement;
  raiz.classList.add('js');

  /* ---------- El agua se mueve sólo si el equipo puede y no se pidió ahorrar ---------- */
  const liviano = quieto.matches || (navigator.connection && navigator.connection.saveData) || (navigator.deviceMemory && navigator.deviceMemory < 3);
  const guion = src => new Promise((si, no) => { const s = document.createElement('script'); s.src = src; s.onload = si; s.onerror = no; document.head.append(s); });
  const version = (document.querySelector('script[data-rio]') || { dataset: {} }).dataset.rio;
  if (!liviano) {
    addEventListener('load', () => setTimeout(() => {
      guion(version).then(() => {
        const rio = $('.portada .rio'), sol = $('.portada .sol');
        crearRio(rio, {
          papel: '#fffbf0', tinta: '#1a1410', acento: '#fe7805',
          sol: () => ({ x: sol.offsetLeft + sol.offsetWidth / 2, w: sol.offsetWidth * .62 })
        });
      }).catch(() => {});
    }, 1900));
  }

  /* ---------- El cartel: el nombre del negocio recorre la página ---------- */
  const escena = $('.escena');
  const cartel = $('.cartel');
  if (cartel) {
    cartel.innerHTML = '<input id="negocio" type="text" maxlength="28" autocomplete="organization" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Tu negocio">';
    const pista = document.createElement('label');
    pista.className = 'pista';
    pista.htmlFor = 'negocio';
    pista.innerHTML = '<span>Escribí acá el nombre de tu negocio</span><svg viewBox="0 0 60 80" aria-hidden="true"><path d="M6 10c26-6 44 10 40 56M30 52l16 16 12-18"/></svg>';
    escena.append(pista);

    const campo = $('input', cartel);
    const enlaces = $$('a[href*="wa.me/"]').map(a => [a, decodeURIComponent(a.href.split('text=')[1] || '')]);
    let nombre = '';

    const ajustar = () => {
      const n = (campo.value || campo.placeholder).length;
      campo.style.setProperty('--cuerpo', (n > 15 ? 4.3 * 15 / n : 4.3).toFixed(2) + 'cqw');
    };
    const aplicar = () => {
      nombre = campo.value.trim().replace(/\s+/g, ' ');
      raiz.classList.toggle('con-nombre', !!nombre);
      $$('[data-negocio]').forEach(e => { e.textContent = nombre || e.dataset.negocio; });
      enlaces.forEach(([a, texto]) => {
        const t = nombre ? texto.replace(/^Hola, /, `Hola, soy de ${nombre}. `).replace(/\. (vi|quiero)/, (m, v) => '. ' + v[0].toUpperCase() + v.slice(1)) : texto;
        a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(t);
      });
      $('span', pista).textContent = nombre ? 'Quedó lindo. Ahora bajá y miralo funcionar.' : 'Escribí acá el nombre de tu negocio';
      pista.classList.toggle('pista--lista', !!nombre);
      document.dispatchEvent(new CustomEvent('negocio', { detail: nombre }));
    };
    campo.addEventListener('input', () => { ajustar(); aplicar(); });
    campo.addEventListener('keydown', e => { if (e.key === 'Enter') campo.blur(); });

    /* mientras nadie escribe, el cartel va probando rubros */
    if (!quieto.matches) {
      const rubros = ['Tu negocio', 'Tu panadería', 'Tu consultorio', 'Tu kiosco', 'Tu estudio', 'Tu tienda de ropa', 'Tu taller'];
      let i = 0, t;
      const escribir = (txt, n = 0) => {
        campo.placeholder = txt.slice(0, n) + (n < txt.length ? '|' : '');
        ajustar();
        t = setTimeout(() => n < txt.length ? escribir(txt, n + 1) : borrar(txt, txt.length), n < txt.length ? 75 : 1900);
      };
      const borrar = (txt, n) => {
        campo.placeholder = txt.slice(0, n) + '|';
        t = setTimeout(() => n > 3 ? borrar(txt, n - 1) : escribir(rubros[i = (i + 1) % rubros.length], 3), 38);
      };
      t = setTimeout(() => borrar(rubros[0], rubros[0].length), 4200);
      campo.addEventListener('focus', () => { clearTimeout(t); campo.placeholder = ''; });
      campo.addEventListener('blur', () => { if (!campo.value) { campo.placeholder = 'Tu negocio'; ajustar(); } });
    }
  }
})();
