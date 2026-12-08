/* Huellas de la escasez · Índice de pantallas
   Rayitas discretas a la derecha que marcan en qué pantalla vas; clic para saltar a esa pantalla.
   Lee las etiquetas de la timeline única de p01.js (window.HUELLAS_TL). */
(() => {
  const tl = window.HUELLAS_TL;
  if (!tl || !tl.scrollTrigger) return;
  const PANTALLAS = [
    { label: null, nombre: 'Portada' },
    { label: 'p01', nombre: 'Purificadoras' },
    { label: 'p02', nombre: '13 por km²' },
    { label: 'p02f', nombre: 'Densidad y purificadoras' },
    { label: 'p03', nombre: 'Comercio de barrio' },
    { label: 'p05', nombre: 'El lago' },
    { label: 'p06', nombre: 'El suelo' },
    { label: 'p06a', nombre: 'Tubería' },
    { label: 'p06b', nombre: 'Los acuíferos' },
    { label: 'p08', nombre: 'Las huellas' },
    { label: 'p10', nombre: '¿Y si se captara la lluvia?' },
    { label: 'p10b', nombre: 'Un día de déficit' },
    { label: 'p11a', nombre: '¿Por qué tantas purificadoras?' },
    { label: 'p11', nombre: 'Todo en el mismo lugar' },
    { label: 'p11c', nombre: 'Cierre' },
  ].filter(p => p.label === null || p.label in tl.labels);
  const nav = document.createElement('nav');
  nav.className = 'indice'; nav.setAttribute('aria-label', 'Pantallas');
  const botones = PANTALLAS.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', p.nombre);
    b.innerHTML = `<span>${String(i).padStart(2, '0')} · ${p.nombre}</span>`;
    b.addEventListener('click', () => {
      const st = tl.scrollTrigger, t = p.label ? tl.labels[p.label] + 0.05 : 0;
      scrollTo({ top: st.start + (st.end - st.start) * (t / tl.duration()) + (p.label ? 0 : -st.start), behavior: 'smooth' });
    });
    nav.appendChild(b);
    return b;
  });
  document.body.appendChild(nav);
  let actual = -1;
  const pinta = () => {
    const t = tl.time();
    let i = 0;
    PANTALLAS.forEach((p, k) => { if (p.label && t >= tl.labels[p.label] - 0.01) i = k; });
    if (i !== actual) { actual = i; botones.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); }
  };
  tl.eventCallback('onUpdate', (() => { const prev = tl.eventCallback('onUpdate'); return function () { if (prev) prev.apply(this, arguments); pinta(); }; })());
  pinta();
  requestAnimationFrame(() => nav.classList.add('on'));
})();
