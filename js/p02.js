/* Huellas de la escasez · Pantalla 02d · Bivariado-transicion ("13")
   Es una capa dentro de la sección fijada de la P01. Su entrada va en la timeline de la P01 (p01.js):
   - se abre con una máscara circular que nace en el Neza del mapa de la P01 (la 02d "sale" de Neza)
   - los hexágonos de la textura se dibujan en cascada del centro hacia afuera
   - el 13 aparece enorme (≈ 33 % del alto de la pantalla) y se encoge a su lugar de Figma
   - mientras se lee, la textura se desliza más lento que el texto (paralaje) */
(() => {
  const L = document.getElementById('p02d');
  if (!L) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);

  const num = L.querySelector('.cifra-13'), pie = L.querySelector('.pie-13'), tex = L.querySelector('.textura'),
        pista = L.querySelector('.pista'), bloque = L.querySelector('.bloque-13');
  // 13 en Archivo Black a 128 px: el dígito mide ~92 px de alto. 33 % de 960 = 317 px → escala ≈ 3.4
  const ESCALA_INICIAL = 3.4;

  /* Textura: un <path> por hexágono, ordenados por distancia al centro para la cascada */
  const NS = 'http://www.w3.org/2000/svg', C = [492, 650];
  const hex = (window.HUELLAS_TEXTURA_HEX || '').split('Z').map(s => s.trim()).filter(Boolean).map(s => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', s + ' Z');
    const n = s.match(/-?\d+(\.\d+)?/g).map(Number);
    let x = 0, y = 0; for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; }
    p._dist = Math.hypot(x / (n.length / 2) - C[0], y / (n.length / 2) - C[1]);
    tex.appendChild(p);
    return p;
  }).sort((a, b) => a._dist - b._dist);
  hex.forEach(p => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });

  /* Máscara: círculo centrado en el Neza de la P01 (se lee en cada cuadro: la cámara del mapa puede moverse) */
  const m = { p: 0 };
  const centroNeza = () => {
    const n = document.querySelector('#p01 .neza-borde'), lb = L.getBoundingClientRect();
    if (!n) return [lb.width / 2, lb.height / 2];
    const b = n.getBoundingClientRect();
    return [b.left + b.width / 2 - lb.left, b.top + b.height / 2 - lb.top];
  };
  const mascara = () => {
    if (m.p >= 1) { L.style.clipPath = 'none'; return; }
    const [x, y] = centroNeza(), w = L.clientWidth, h = L.clientHeight;
    const R = Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
    L.style.clipPath = `circle(${(m.p * R).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
  };

  gsap.set(L, { visibility: 'visible' });
  mascara();
  gsap.set(num, { scale: ESCALA_INICIAL, transformOrigin: '50% 50%', opacity: 0 });
  gsap.set(tex, { scale: 1.12, transformOrigin: '50% 50%' });
  gsap.set(pie, { opacity: 0, y: 16 });
  gsap.set(pista, { opacity: 0 });

  // p01Frame: el lienzo de la P01, que se atenúa y se aleja un poco debajo de la máscara
  function entrada({ p01Frame }) {
    return gsap.timeline()
      .to(m, { p: 1, duration: 1.6, ease: 'power2.in', onUpdate: mascara }, 0)               // la 02d se abre desde Neza
      .to(p01Frame, { opacity: 0.35, duration: 1.2, ease: 'power1.in' }, 0)
      .to(hex, { strokeDashoffset: 0, duration: 0.6, ease: 'power1.out', stagger: { amount: 1.6 } }, 0.25)  // cascada desde el centro
      .to(tex, { scale: 1, duration: 2.2, ease: 'power2.out' }, 0)                           // la textura se asienta más lento
      .to(num, { opacity: 1, duration: 0.4, ease: 'none' }, 0.5)
      .to(num, { scale: 1, duration: 1.1, ease: 'power3.inOut' }, 1.3)
      .to(pie, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, '-=0.35')
      .to(pista, { opacity: 1, duration: 0.3 }, '<')
      .to(bloque, { y: -36, duration: 1.2, ease: 'none' }, '+=0.1')                          // paralaje mientras se lee:
      .to(tex, { y: -12, duration: 1.2, ease: 'none' }, '<');                                // la textura (fondo) viaja menos que el texto
  }
  window.HUELLAS_P02 = { entrada };
})();
