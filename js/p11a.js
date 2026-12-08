/* Huellas de la escasez · Pantalla 11a · ¿Por qué tantas purificadoras? (Figma 251:97 · 11-Cierre A)
   Viene de la 10: el día azul de la retícula crece hasta cubrir la pantalla y se funde con el azul fluido.
   Entran el título y el lead; a la derecha, en orden: Fuente → Red → Agua en casa → Hogar → Negocio de periferia
   → Precio, cada una precedida por su flecha; luego la flecha hacia abajo y el recuadro de Purificadoras
   (828 · 8.3 · $20 a $30). */
(() => {
  const L = document.getElementById('p11a');
  if (!L) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);
  const q = s => L.querySelectorAll(s);

  /* Flechas: se dibujan con stroke-dashoffset */
  const flechas = [...q('.flechas11a .fl')];
  flechas.forEach(f => { const n = f.getTotalLength(); f.style.strokeDasharray = n; f.style.strokeDashoffset = n; f.dataset.n = n; });
  const puntas = [...q('.flechas11a .punta')];

  /* Cifras del recuadro de purificadoras */
  const c828 = L.querySelector('.n828'), c83 = L.querySelector('.n83');
  const K = { a: 0, b: 0 };
  const pinta = () => { c828.textContent = Math.round(K.a); c83.textContent = K.b.toFixed(1); };

  gsap.set(L, { autoAlpha: 0 });
  gsap.set(q('.titulo11a, .lead11a'), { opacity: 0, y: 16 });
  gsap.set(q('.causa11a, .purif11a'), { opacity: 0, y: 14 });
  gsap.set(q('.purif11a .dato11a'), { opacity: 0, y: 8 });
  gsap.set(q('.fuente11a'), { opacity: 0 });
  gsap.set(puntas, { opacity: 0 });

  const caja = (sel, t, tl) => tl.to(q(sel), { opacity: 1, y: 0, duration: 0.5 }, t);
  const flecha = (i, t, tl) => tl
    .to(flechas[i], { strokeDashoffset: 0, duration: 0.35, ease: 'power1.inOut' }, t)
    .to(puntas[i], { opacity: 1, duration: 0.15 }, t + 0.25);

  function entrada() {
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      .set(L, { autoAlpha: 1 }, 0)
      .fromTo(L, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'power1.inOut', immediateRender: false }, 0)   // el azul sólido se funde con el azul fluido
      .to(q('.titulo11a'), { opacity: 1, y: 0, duration: 0.6 }, 0.8)
      .to(q('.lead11a'), { opacity: 1, y: 0, duration: 0.6 }, 1.1)
      .to(q('.fuente11a'), { opacity: 1, duration: 0.4 }, 1.4);
    // la cadena, en orden
    let t = 1.8;
    const pasos = ['.c-fuente', '.c-red', '.c-agua', '.c-hogar', '.c-negocio', '.c-precio'];
    pasos.forEach((sel, i) => {
      if (i > 0) { flecha(i - 1, t, tl); t += 0.35; }
      caja(sel, t, tl); t += 0.7;
    });
    flecha(5, t, tl); t += 0.45;                                       // flecha hacia abajo
    caja('.purif11a', t, tl); t += 0.4;
    tl.to(q('.purif11a .dato11a'), { opacity: 1, y: 0, duration: 0.4, stagger: 0.25 }, t)
      .fromTo(K, { a: 0, b: 0 }, { a: 828, b: 8.3, duration: 1.2, ease: 'power2.out', onUpdate: pinta, immediateRender: false }, t)
      .to({}, { duration: 1.6 });                                      // pausa para leer
    return tl;
  }
  /* Salida: el contenido se va; la 11 · Cierre entra encima con su propio fondo */
  function salida() {
    return gsap.timeline()
      .to(q('.titulo11a, .lead11a, .causa11a, .flechas11a, .purif11a, .fuente11a'), { opacity: 0, y: -10, duration: 0.5, stagger: 0.02, ease: 'power2.in' }, 0);
  }
  pinta();
  window.HUELLAS_11A = { entrada, salida };
})();
