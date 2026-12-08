/* Huellas de la escasez · Pantalla 00 · Portada (variante Lago)
   La portada es una capa encima de la P01 (dentro de la misma sección fijada).
   - Entrada: el título sube línea por línea y aparecen los municipios de la ZMVM (tenues) y Neza.
   - Salida (con el scroll, dentro de la timeline de la P01): la portada se disuelve y el
     contorno de Neza viaja hasta el Neza del mapa de la P01, que queda debajo. Por eso el
     contorno de la portada es el mismo de la P01 (lo pone p01.js con conectar()). */
gsap.registerPlugin(ScrollTrigger);

(() => {
  const P = document.getElementById('p00');
  if (!P) return;
  const frame = P.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));   // misma escala que el lienzo de la P01
  };
  fit(); addEventListener('resize', fit);

  const q = s => P.querySelector(s);
  const zmvm = q('#zmvmContorno'), neza = q('#nezaContorno'), nezaPos = q('#nezaPos'), mapa = q('#portadaMapa');
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CAJA = { x: 1083, y: 482, w: 143, h: 188 };   // dónde está Neza en Figma (frame de 1600×960)

  let pulso = null, irAP01 = null, deriva = null;
  const fondo = q('.portada-fondo');

  /* ---------- Onda en el degradado al pasar el cursor ----------
     1) "esferización": el fondo se abomba suavemente hacia el cursor (escala con origen en el cursor)
     2) onda expansiva: el filtro de desplazamiento sube y se calma, y el ruido se estira como un anillo que se abre */
  const ondaW = q('.fondo-onda'), desp = document.getElementById('onda00Desp'), ruido = document.getElementById('onda00Ruido');
  const portadaActiva = () => window.scrollY < 40 && !reducido;
  const onda = { s: 0, f: 0.006 };
  const pintaOnda = () => { desp.setAttribute('scale', onda.s.toFixed(1)); ruido.setAttribute('baseFrequency', `${onda.f.toFixed(4)} ${(onda.f * 2).toFixed(4)}`); };
  let bombeoObj = 1;
  const bombeo = v => { if (v === bombeoObj) return; bombeoObj = v; gsap.to(ondaW, { scale: v, duration: 0.9, ease: 'power3.out', overwrite: 'auto' }); };
  let ultimaOnda = 0;
  if (ondaW && desp && !reducido) {
    P.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || !portadaActiva()) return;
      const r = P.getBoundingClientRect();
      ondaW.style.transformOrigin = `${((e.clientX - r.left) / r.width * 100).toFixed(1)}% ${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`;
      bombeo(1.05);
      const ahora = performance.now();
      if (ahora - ultimaOnda > 700) {                      // una onda nueva como máximo cada 0.7 s
        ultimaOnda = ahora;
        gsap.fromTo(onda, { s: 38, f: 0.009 }, { s: 0, f: 0.004, duration: 1.8, ease: 'power2.out', onUpdate: pintaOnda, overwrite: true });
      }
    });
    P.addEventListener('pointerleave', () => { bombeo(1); });
  }

  [q('.scroll-cta'), q('.icono-scroll')].filter(Boolean).forEach(el => el.addEventListener('click', e => {
    e.preventDefault();
    const y = irAP01 ? irAP01() : innerHeight;
    scrollTo({ top: y, behavior: reducido ? 'auto' : 'smooth' });
  }));

  /* ---------- Entrada ---------- */
  function entrada() {
    if (reducido) return;
    gsap.set(zmvm, { opacity: 0 });
    gsap.set(neza, { fillOpacity: 0, opacity: 0 });
    gsap.set('#p00 .ln > span', { yPercent: 105 });
    gsap.set(['#p00 .eyebrow', '#p00 .subtitulo', '#p00 .etiqueta-lago', '#p00 .scroll-cta'], { opacity: 0, y: 12 });
    gsap.set('#p00 .scroll-cta .linea', { scaleX: 0 });
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, paused: true })
      .to('#p00 .eyebrow', { opacity: 1, y: 0, duration: .6 })
      .to('#p00 .ln > span', { yPercent: 0, duration: 1.1, stagger: .12 }, '-=.3')
      .to('#p00 .subtitulo', { opacity: 1, y: 0, duration: .7 }, '-=.6')
      .to(zmvm, { opacity: 1, duration: 2.2, ease: 'power2.inOut' }, .2)
      .to('#p00 .etiqueta-lago', { opacity: 1, y: 0, duration: .6 }, '-=.6')
      .to(neza, { opacity: 1, fillOpacity: .28, duration: .9, ease: 'power2.out' }, '-=.3')
      .to('#p00 .scroll-cta', { opacity: 1, y: 0, duration: .5 }, '-=.4')
      .to('#p00 .scroll-cta .linea', { scaleX: 1, duration: .6 }, '<');
    pulso = gsap.to(neza, { fillOpacity: .4, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
    // el degradado se mueve despacio, como agua quieta
    deriva = gsap.to(fondo, { scale: 1.08, xPercent: -2.5, yPercent: 1.5, duration: 9, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
    tl.eventCallback('onComplete', () => { if (window.scrollY < 10) { pulso.play(); deriva.play(); } });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => tl.play());
  }

  /* ---------- Conexión con la P01 ----------
     d: contorno de Neza en coordenadas del mapa de la P01 (viewBox 708×773)
     b: [[x0,y0],[x1,y1]] su caja; destino(): dónde y a qué escala está Neza en el lienzo de la P01
     (traslado o y escala m; se lee del mapa en cada cuadro porque depende de la cámara inicial)
     Devuelve la timeline de salida para meterla al inicio de la timeline de la P01. */
  function conectar({ d, b, otros, destino, inicio }) {
    irAP01 = inicio;
    neza.setAttribute('d', d);
    if (otros) zmvm.setAttribute('d', otros);              // mismos trazos que el mapa de la P01
    const bw = b[1][0] - b[0][0], bh = b[1][1] - b[0][1];
    const s0 = Math.min(CAJA.w / bw, CAJA.h / bh);
    const t0 = [CAJA.x + (CAJA.w - bw * s0) / 2 - b[0][0] * s0, CAJA.y + (CAJA.h - bh * s0) / 2 - b[0][1] * s0];
    nezaPos.setAttribute('transform', `translate(${t0[0]} ${t0[1]}) scale(${s0})`);

    // Neza en pantalla = traslado o + escala m. Al inicio (o,m) = (t0,s0); al final, el Neza de la P01: destino().
    // El grupo entero (ZMVM + Neza) se mueve con la misma transformación, así la ZMVM acompaña a Neza.
    const v = { p: 0 };
    const pinta = () => {
      const D = destino();
      const m = s0 * Math.pow(D.m / s0, v.p);                  // escala geométrica: el zoom se ve parejo
      const o = [t0[0] + (D.o[0] - t0[0]) * v.p, t0[1] + (D.o[1] - t0[1]) * v.p];
      const k = m / s0;
      mapa.setAttribute('transform', `translate(${o[0] - k * t0[0]} ${o[1] - k * t0[1]}) scale(${k})`);
    };
    pinta();
    entrada();

    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
      .add(() => { if (pulso) pulso.pause(); if (deriva) deriva.pause(); bombeo(1); gsap.to(onda, { s: 0, duration: 0.3, onUpdate: pintaOnda, overwrite: true }); }, 0)
      .to('#p00 .texto', { y: -80, opacity: 0, duration: .5, ease: 'power2.in' }, 0)
      .to('#p00 .icono-scroll', { autoAlpha: 0, duration: .3 }, 0)
      .to('#p00 .etiqueta-lago', { opacity: 0, duration: .3 }, 0)
      .to(v, { p: 1, duration: 1.3, onUpdate: pinta }, .15)
      .to(fondo, { opacity: 0, duration: 1 }, .3)                          // se disuelve y deja ver la P01
      .to(zmvm, { opacity: 0, duration: .6 }, .7)
      .to(neza, { stroke: getComputedStyle(document.documentElement).getPropertyValue('--fondo-fuerte').trim() || '#0b2f6b',
                  strokeWidth: 1.5, fillOpacity: 0, duration: .5 }, .9)
      .to(P, { autoAlpha: 0, duration: .25, ease: 'none' }, 1.45);         // al final sólo queda el Neza de la P01
    tl.eventCallback('onReverseComplete', () => { if (pulso) pulso.play(); if (deriva) deriva.play(); });
    return tl;
  }

  window.HUELLAS_PORTADA = { conectar };
})();
