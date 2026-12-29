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
        const noche = $('.ocaso .rio'), puesta = $('.ocaso .sol');
        if (noche) alEntrar(noche, () => crearRio(noche, {
          papel: '#000000', tinta: '#ffe6bd', acento: '#fe7805', densidad: .62,
          sol: () => ({ x: puesta.offsetLeft + puesta.offsetWidth / 2, w: puesta.offsetWidth * .5 })
        }), '60% 0px');
      }).catch(() => {});
    }, 1900));
  }

  /* avisa una sola vez cuando algo entra en pantalla */
  const alEntrar = (e, fn, margen = '-28% 0px') => {
    const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: margen });
    o.observe(e);
  };

  /* ---------- Precios: fijos en dólares, a la vista en pesos con la cotización del día ---------- */
  const precios = async () => {
    const DIA = 864e5, numero = v => typeof v === 'number' && isFinite(v) && v > 0;
    const pedir = async (url, opciones) => {
      const corte = new AbortController(), t = setTimeout(() => corte.abort(), 3000);
      try {
        const r = await fetch(url, { ...opciones, signal: corte.signal });
        if (!r.ok) throw new Error(r.status);
        return await r.json();
      } finally { clearTimeout(t); }
    };
    const datos = await pedir('datos/precios.json', { cache: 'no-cache' });
    const servicios = (Array.isArray(datos.servicios) ? datos.servicios : [])
      .filter(s => s && numero(s.desde_usd))
      .map(s => [s, $$('[data-servicio]').find(e => e.dataset.servicio === s.id)])
      .filter(([, e]) => e);
    if (!servicios.length) return;

    const tipo = String(datos.dolar || 'oficial'), paso = numero(datos.redondeo) ? datos.redondeo : 1, base = datos.respaldo || {};
    const diaEnArgentina = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
    /* sirve si es un número, no se aleja del respaldo a más del doble o menos de la mitad, y no es vieja */
    const sirve = c => numero(c.venta) && (!numero(base.venta) || (c.venta < base.venta * 2 && c.venta > base.venta / 2)) && Math.abs(Date.now() - Date.parse(c.fecha)) < 10 * DIA;

    const pesos = (usd, venta) => '$\u00a0' + Math.max(paso, Math.round(usd * venta / paso) * paso).toLocaleString('es-AR', { maximumFractionDigits: 0 });
    const nota = $('.referencia');
    const mostrar = (venta, dia) => {
      const ancla = document.elementFromPoint(innerWidth / 2, innerHeight / 2), antes = ancla && ancla.getBoundingClientRect().top;
      servicios.forEach(([s, e]) => {
        let c = $('.etiqueta', e);
        if (!c) {
          c = document.createElement('div');
          c.className = 'etiqueta';
          c.innerHTML = '<p class="etiqueta__precio">Desde <b></b></p>';
          if (s.plazo) c.append(Object.assign(document.createElement('small'), { textContent: `Plazo: ${s.plazo}` }));
          if (numero(s.mensual_usd)) c.append(Object.assign(document.createElement('small'), { className: 'etiqueta__mensual' }));
          $('.servicio__texto .boton', e).before(c);
        }
        $('b', c).textContent = pesos(s.desde_usd, venta);
        const mes = $('.etiqueta__mensual', c);
        if (mes) mes.textContent = `Mantenimiento opcional: ${pesos(s.mensual_usd, venta)}\u00a0por\u00a0mes`;
      });
      const cual = { bolsa: 'MEP', contadoconliqui: 'contado con liquidación' }[tipo] || tipo;
      nota.textContent = `Valores de referencia al dólar ${cual} del ${dia.split('-').reverse().join('/')}. El precio final se confirma en el presupuesto.`;
      nota.hidden = false;
      /* Safari no sostiene la lectura cuando algo crece más arriba */
      if (ancla && !CSS.supports('overflow-anchor', 'auto')) scrollBy({ top: ancla.getBoundingClientRect().top - antes, behavior: 'instant' });
    };

    /* el respaldo ocupa el lugar desde el principio; la cotización del día lo reemplaza */
    if (numero(base.venta) && /^\d{4}-\d\d-\d\d$/.test(base.fecha)) mostrar(base.venta, base.fecha);

    const CLAVE = 'monkai-dolar';
    let c = null;
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE)), pasado = Date.now() - g.visto;
      if (g.tipo === tipo && pasado >= 0 && pasado < 18e5 && diaEnArgentina(g.visto) === diaEnArgentina(Date.now()) && sirve(g)) c = g;
    } catch (e) { /* sin memoria se pide de nuevo */ }
    if (!c) {
      const fuentes = [
        async () => { const r = await pedir(`https://dolarapi.com/v1/dolares/${encodeURIComponent(tipo)}`); return { venta: r.venta, fecha: r.fechaActualizacion }; },
        async () => { const r = await pedir('https://api.bluelytics.com.ar/v2/latest'); return { venta: r[tipo].value_sell, fecha: r.last_update }; }
      ];
      for (const f of fuentes) {
        try { const r = await f(); if (sirve(r)) { c = r; break; } } catch (e) { /* sigue la próxima */ }
      }
      if (c) try { localStorage.setItem(CLAVE, JSON.stringify({ ...c, tipo, visto: Date.now() })); } catch (e) { /* modo privado */ }
    }
    if (c) mostrar(c.venta, diaEnArgentina(Date.parse(c.fecha)));
  };
  precios().catch(() => {});

  /* ---------- La web que se estira de celular a computadora ---------- */
  const estira = $('.estira');
  if (estira) {
    const barra = $('.deslizador', estira), control = $('.estira__control', estira), mesa = $('.estira__mesa', estira);
    control.hidden = false;
    const chico = matchMedia('(max-width:900px)').matches;
    let sola = 0;
    const poner = px => {
      const libre = mesa.clientWidth;
      estira.style.setProperty('--px', Math.round(px));
      estira.style.setProperty('--escala', Math.min(chico ? 1 : 1.15, (libre - 14) / px).toFixed(4));
      barra.setAttribute('aria-valuetext', px < 420 ? 'Celular' : px < 600 ? 'Tableta' : 'Computadora');
    };
    const mover = (de, a, ms, luego) => {
      const t0 = performance.now(), yo = ++sola;
      const paso = t => {
        if (yo !== sola) return;
        const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        barra.value = de + (a - de) * e; poner(+barra.value);
        if (k < 1) requestAnimationFrame(paso); else if (luego) setTimeout(() => yo === sola && luego(), 700);
      };
      requestAnimationFrame(paso);
    };
    barra.addEventListener('input', () => { sola++; poner(+barra.value); });
    addEventListener('resize', () => poner(+barra.value));
    if (chico) barra.value = 270;
    poner(+barra.value);
    if (!quieto.matches) alEntrar(mesa, () => chico ? mover(270, 720, 1500, () => mover(720, 300, 1400)) : mover(720, 270, 1600, () => mover(270, 720, 1500)));
  }

  /* ---------- El mostrador: tocar un producto lo manda a la bolsa ---------- */
  const mostrador = $('.mostrador');
  if (mostrador) {
    const rubros = $('.rubros', mostrador), productos = $$('.producto', mostrador), dibujo = $('.bolsa__dibujo', mostrador), aviso = $('.bolsa p', mostrador), cargar = $('.cargar', mostrador);
    rubros.hidden = false;
    aviso.textContent = 'Tocá un producto y va a la bolsa.';
    const cuenta = document.createElement('b');
    cuenta.className = 'bolsa__cuenta';
    cuenta.textContent = '0';
    dibujo.append(cuenta);
    let n = 0, ver = 'todo';

    const reordenar = cambio => {
      const antes = new Map(productos.filter(p => !p.hidden).map(p => [p, p.getBoundingClientRect()]));
      cambio();
      if (quieto.matches) return;
      productos.filter(p => !p.hidden).forEach(p => {
        const a = antes.get(p), b = p.getBoundingClientRect();
        if (a) p.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
        else $('svg', p).animate([{ transform: 'translateY(-70px) rotate(-14deg)', opacity: 0 }, { transform: 'translateY(0) scale(1.08,.88)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 520, easing: 'ease-in' });
      });
    };
    const filtrar = () => productos.forEach(p => { p.hidden = 'reserva' in p.dataset || (ver !== 'todo' && p.dataset.rubro !== ver); });
    rubros.addEventListener('click', e => {
      const b = e.target.closest('[data-ver]');
      if (!b) return;
      ver = b.dataset.ver;
      $$('[data-ver]', rubros).forEach(x => x.setAttribute('aria-pressed', x === b));
      reordenar(filtrar);
    });
    cargar.addEventListener('click', () => {
      const p = productos.find(x => 'reserva' in x.dataset);
      if (!p) return;
      reordenar(() => { delete p.dataset.reserva; ver = 'todo'; $$('[data-ver]', rubros).forEach(x => x.setAttribute('aria-pressed', x.dataset.ver === 'todo')); filtrar(); });
      aviso.textContent = `Listo: «${$('span', p).textContent}» ya está en el catálogo.`;
      if (!productos.some(x => 'reserva' in x.dataset)) cargar.hidden = true;
    });
    const sumar = p => {
      n++; cuenta.textContent = n;
      aviso.textContent = `${$('span', p).textContent} en la bolsa. ${n > 1 ? `Van ${n}.` : ''}`;
      if (quieto.matches) return;
      cuenta.animate([{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,1.6,.4,1)' });
      $('img', dibujo).animate([{ transform: 'none' }, { transform: 'translateY(5px) scale(1.06,.92)' }, { transform: 'translateY(-5px) scale(.97,1.05)' }, { transform: 'none' }], { duration: 420 });
    };
    productos.forEach(p => p.addEventListener('click', () => {
      if (quieto.matches) return sumar(p);
      const s = $('svg', p), a = s.getBoundingClientRect(), b = dibujo.getBoundingClientRect(), c = s.cloneNode(true);
      c.setAttribute('class', 'vuela');
      Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
      document.body.append(c);
      const x = b.left + b.width * .42 - a.left - a.width / 2, y = b.top + b.height * .2 - a.top - a.height / 2;
      const v = c.animate([
        { transform: 'none' },
        { transform: `translate(${x * .45}px,${Math.min(0, y) - 90}px) rotate(${x < 0 ? -120 : 120}deg) scale(.9)`, offset: .45, easing: 'ease-in' },
        { transform: `translate(${x}px,${y}px) rotate(${x < 0 ? -300 : 300}deg) scale(.28)` }
      ], { duration: 720, easing: 'ease-out' });
      v.onfinish = () => { c.remove(); sumar(p); };
    }));
  }

  /* ---------- Del cuaderno al sistema ---------- */
  const ordena = $('.ordena');
  if (ordena) {
    const mando = $('.ordena__mando', ordena), llave = $('.llave', ordena), tablero = $('.tablero', ordena), quien = $$('.quien button', ordena);
    mando.hidden = false;
    let tocada = false;
    const orden = si => {
      tablero.classList.toggle('desorden', !si);
      ordena.classList.toggle('desorden', !si);
      llave.setAttribute('aria-checked', si);
      $('span', llave).textContent = si ? 'Ordenado en tu sistema' : 'Suelto en el cuaderno';
      if (!si) entra(0);
    };
    const entra = i => {
      tablero.classList.toggle('empleado', i === 1);
      quien.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    };
    llave.addEventListener('click', () => { tocada = true; orden(llave.getAttribute('aria-checked') !== 'true'); });
    quien.forEach((b, i) => b.addEventListener('click', () => entra(i)));
    if (!quieto.matches) {
      orden(false);
      alEntrar(tablero, () => setTimeout(() => { if (!tocada) orden(true); }, 1100), '-30% 0px');
    }
  }

  /* ---------- Quien llega de un salto encuentra los locales abiertos ---------- */
  const obras = $$('.obra');
  const abrir = () => {
    let y = -1;
    const mirar = () => {
      if (scrollY !== y) { y = scrollY; setTimeout(mirar, 130); return; }
      obras.forEach(o => {
        const r = o.getBoundingClientRect(), p = $('.obra__persiana', o);
        if (r.top > innerHeight || r.bottom < 0 || o.classList.contains('obra--abierta')) return;
        const antes = getComputedStyle(p).transform;
        o.classList.add('obra--abierta');
        if (!quieto.matches) p.animate([{ transform: antes }, { transform: getComputedStyle(p).transform }], { duration: 650, easing: 'cubic-bezier(.3,.1,.3,1)' });
      });
    };
    setTimeout(mirar, 130);
  };
  $$('a[href="#trabajos"]').forEach(a => a.addEventListener('click', abrir));
  if (location.hash === '#trabajos') addEventListener('load', abrir);

  /* ---------- Un solo bucle para todo lo que sigue al scroll ---------- */
  const tareas = [];
  let pedido = 0;
  const correr = () => { pedido = 0; let sigue = false; tareas.forEach(f => { if (f()) sigue = true; }); if (sigue) pedir(); };
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(correr); };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);

  /* ---------- Las canoas bajan el río a la par ---------- */
  const pasos = $('.pasos');
  if (pasos && !quieto.matches) {
    const canoas = document.createElement('li');
    canoas.className = 'canoas';
    canoas.setAttribute('aria-hidden', 'true');
    canoas.innerHTML = '<svg><use href="#canoa"/></svg><svg><use href="#canoa"/></svg>';
    pasos.append(canoas);
    pasos.classList.add('con-canoas');
    const curso = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    curso.setAttribute('d', 'M1250-70C1250 150 1150 260 980 335S530 400 415 560S400 850 640 870S1190 890 1190 1130S880 1290 745 1410S620 1560 620 1720');
    const largo = curso.getTotalLength(), N = 260, puntos = [];
    for (let i = 0; i <= N; i++) { const p = curso.getPointAtLength(largo * i / N); puntos.push([p.x, p.y]); }
    const celu = matchMedia('(max-width:1100px)'), lista = $$('.paso', pasos);
    let donde = null, quieta = false;
    const remar = () => {
      const caja = pasos.getBoundingClientRect(), mitad = innerHeight * .56;
      if (caja.bottom < -200 || caja.top > innerHeight + 200) return false;
      const meta = Math.max(0, Math.min(1, (mitad - caja.top) / caja.height));
      if (donde === null) donde = meta;
      donde += (meta - donde) * .11;
      quieta = Math.abs(meta - donde) < .0004;
      let x, y, g;
      if (celu.matches) {
        y = donde * caja.height;
        const f = 2 * Math.PI * y / 420;
        x = 60 + 13 * Math.sin(f);
        g = 90 - Math.atan(13 * 2 * Math.PI / 420 * Math.cos(f)) * 180 / Math.PI;
      } else {
        const e = caja.width / 1440, k = donde * N, i = Math.min(N - 1, Math.floor(k)), r = k - i, a = puntos[i], b = puntos[i + 1];
        x = (a[0] + (b[0] - a[0]) * r) * e; y = (a[1] + (b[1] - a[1]) * r) * e;
        const c = puntos[Math.max(0, i - 3)], d = puntos[Math.min(N, i + 4)];
        g = Math.atan2(d[1] - c[1], d[0] - c[0]) * 180 / Math.PI;
      }
      canoas.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${g.toFixed(1)}deg)`;
      lista.forEach(p => {
        const h = p.firstElementChild, yy = celu.matches ? p.offsetTop + h.offsetTop : (parseFloat(p.style.getPropertyValue('--iy')) / 100) * caja.height;
        p.classList.toggle('florecido', y > yy - 30);
      });
      return !quieta;
    };
    tareas.push(remar);
    pedir();
  }

  /* ---------- La portada tiene profundidad: responde al mouse ---------- */
  const portada = $('.portada');
  if (portada && !quieto.matches && matchMedia('(hover:hover) and (min-width:901px)').matches) {
    let mx = 0, my = 0, ax = 0, ay = 0;
    addEventListener('pointermove', e => {
      if (scrollY > innerHeight) return;
      mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; pedir();
    }, { passive: true });
    tareas.push(() => {
      if (Math.abs(mx - ax) + Math.abs(my - ay) < .002) return false;
      ax += (mx - ax) * .07; ay += (my - ay) * .07;
      portada.style.setProperty('--mx', ax.toFixed(4)); portada.style.setProperty('--my', ay.toFixed(4));
      return true;
    });
  }

  /* ---------- El carpincho se zambulle si lo tocan ---------- */
  const nadador = $('.nadador');
  if (nadador) nadador.addEventListener('pointerdown', () => {
    nadador.animate([
      { translate: '0 0', opacity: 1 }, { translate: '0 -12px', opacity: 1, offset: .08 }, { translate: '0 26px', opacity: 0, offset: .2 },
      { translate: '-130px 26px', opacity: 0, offset: .8 }, { translate: '-130px -6px', opacity: 1, offset: .9 }, { translate: '-130px 0', opacity: 1 }
    ], { duration: 3200, easing: 'ease-in-out', fill: 'forwards', composite: 'replace' });
  });

  /* ---------- El botón flotante se corre cuando ya hay uno grande a la vista ---------- */
  const flotante = $('.flotante'), grandes = $$('.portada .boton, .contacto .boton'), vistos = new Set();
  if (flotante && grandes.length) {
    const o = new IntersectionObserver(es => {
      es.forEach(e => vistos[e.isIntersecting ? 'add' : 'delete'](e.target));
      flotante.classList.toggle('flotante--lejos', vistos.size > 0);
    }, { rootMargin: '-60px 0px 0px' });
    grandes.forEach(b => o.observe(b));
  }

  /* ---------- Menú del celular ---------- */
  const menu = $('.menu');
  if (menu) {
    const boton = $('summary', menu);
    menu.addEventListener('toggle', () => boton.setAttribute('aria-label', menu.open ? 'Cerrar menú' : 'Abrir menú'));
    menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; boton.focus(); } });
    document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  }

  /* ---------- Bichitos de luz ---------- */
  const noche = $('.preguntas');
  if (noche && !quieto.matches) {
    const nube = document.createElement('div');
    nube.className = 'bichitos';
    nube.setAttribute('aria-hidden', 'true');
    const azar = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < (innerWidth < 900 ? 9 : 16); i++) {
      const b = document.createElement('i');
      b.style.cssText = `left:${azar(2, 96)}%;top:${azar(16, 62)}%;--dx:${azar(-90, 90)}px;--dy:${azar(-16, 16)}px;--t:${azar(6, 13)}s;--b:${azar(3.5, 8)}s;animation-delay:-${azar(0, 9)}s,-${azar(0, 8)}s`;
      nube.append(b);
    }
    noche.prepend(nube);
  }

  /* ---------- El cartel: el nombre del negocio recorre la página ---------- */
  const cartel = $('.cartel');
  if (cartel) {
    cartel.innerHTML = '<input id="negocio" type="text" maxlength="28" autocomplete="organization" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Tu negocio">';
    const pista = $('.pista');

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
      raiz.style.setProperty('--largo', nombre.length || 10);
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
