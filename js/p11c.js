/* Huellas de la escasez · Pantalla 11c · Cierre (Figma 251:831 · 11 · Cierre C)
   Después del mapa de capas: el azul fluido sube sobre el mapa; entran la frase final, la bajada, el botón
   "Volver al inicio" (scroll suave a la portada) y el pie con créditos y fuentes. */
(() => {
  const L = document.getElementById('p11c');
  if (!L) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);
  const q = s => L.querySelectorAll(s);

  L.querySelector('.volver11c').addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  gsap.set(L, { autoAlpha: 0 });
  gsap.set(q('.frase11c, .bajada11c, .volver11c'), { opacity: 0, y: 18 });
  gsap.set(q('.pie11c'), { opacity: 0 });

  function entrada() {
    return gsap.timeline({ defaults: { ease: 'power2.out' } })
      .set(L, { autoAlpha: 1 }, 0)
      .fromTo(L, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'power1.inOut', immediateRender: false }, 0)
      .to(q('.frase11c'), { opacity: 1, y: 0, duration: 0.8 }, 0.7)
      .to(q('.bajada11c'), { opacity: 1, y: 0, duration: 0.6 }, 1.4)
      .to(q('.volver11c'), { opacity: 1, y: 0, duration: 0.5 }, 2)
      .to(q('.pie11c'), { opacity: 1, duration: 0.6 }, 2.3)
      .to({}, { duration: 1 });
  }
  window.HUELLAS_11C = { entrada };
})();
