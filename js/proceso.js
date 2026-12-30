(() => {
  'use strict';
  const mq = window.matchMedia('(min-width:901px)');
  const dets = Array.from(document.querySelectorAll('.proceso__det'));
  if (!dets.length) return;
  const aplicar = () => {
    dets.forEach(d => {
      const s = d.querySelector('summary');
      if (mq.matches) { d.open = true; if (s) s.tabIndex = -1; }
      else { d.open = false; if (s) s.tabIndex = 0; }
    });
  };
  dets.forEach(d => d.addEventListener('toggle', () => { if (mq.matches && !d.open) d.open = true; }));
  aplicar();
  if (mq.addEventListener) mq.addEventListener('change', aplicar); else mq.addListener(aplicar);
})();
