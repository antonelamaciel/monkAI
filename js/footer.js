(() => {
  'use strict';
  const mq = window.matchMedia('(min-width:901px)');
  const grupos = Array.from(document.querySelectorAll('footer.pie details.pie__grupo'));
  if (!grupos.length) return;
  const aplicar = () => {
    grupos.forEach(d => {
      const s = d.querySelector('summary');
      if (mq.matches) { d.open = true; if (s) s.tabIndex = -1; }
      else { d.open = false; if (s) s.tabIndex = 0; }
    });
  };
  grupos.forEach(d => d.addEventListener('toggle', () => { if (mq.matches && !d.open) d.open = true; }));
  aplicar();
  if (mq.addEventListener) mq.addEventListener('change', aplicar); else mq.addListener(aplicar);
})();
