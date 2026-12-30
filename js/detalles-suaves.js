(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width:901px)');
  const suave = 'cubic-bezier(.25,.8,.25,1)';

  function cerrar(d, caja) {
    d._cerrando = true;
    const h = caja.getBoundingClientRect().height;
    const a = caja.animate(
      [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
      { duration: 230, easing: suave }
    );
    d._anim = a;
    a.onfinish = () => { d.open = false; d._cerrando = false; d._anim = null; };
  }

  function abrir(d, caja) {
    const grupo = d.classList.contains('proceso__det') ? d.closest('.proceso__lista') : d.closest('.faq');
    if (grupo) {
      grupo.querySelectorAll('details').forEach(otro => {
        if (otro === d || !otro.open) return;
        if (otro.classList.contains('proceso__det') && desktop.matches) return;
        const cajaOtro = otro.querySelector('.desplegable__contenido');
        if (otro._cerrando) return;
        if (otro._anim) { otro._anim.cancel(); otro._anim = null; }
        if (!cajaOtro || reduce.matches) { otro.open = false; return; }
        cerrar(otro, cajaOtro);
      });
    }
    d._cerrando = false;
    d.open = true;
    const h = caja.scrollHeight;
    const a = caja.animate(
      [{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }],
      { duration: 280, easing: suave }
    );
    d._anim = a;
    a.onfinish = () => { d._anim = null; };
  }

  document.querySelectorAll('.faq details, .proceso__det').forEach(d => {
    const s = d.querySelector('summary');
    const caja = d.querySelector('.desplegable__contenido');
    if (!s || !caja) return;
    s.addEventListener('click', e => {
      if (reduce.matches) return;
      if (d.classList.contains('proceso__det') && desktop.matches) return;
      e.preventDefault();
      if (d._anim) { d._anim.cancel(); d._anim = null; }
      const abrirAhora = !d.open || d._cerrando;
      if (abrirAhora) abrir(d, caja); else cerrar(d, caja);
    });
  });
})();
