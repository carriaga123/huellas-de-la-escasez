/* Huellas de la escasez · Pantalla 08 · Las huellas (Figma 206:44 y 08 · Casa-1…4 · línea)
   Entra después de la 06b con un barrido suave de derecha a izquierda. El texto de la izquierda se queda fijo;
   sólo cambian las cifras (rodillo tipo tragamonedas, como en la P01) y en la casa se va prendiendo,
   en blanco y azul dato, el elemento de cada cifra: tubería → cisterna → pipa → garrafón.
   La casa es un SVG armado desde Figma y los assets de Carlos: data/p08.js. */
(() => {
  const L = document.getElementById('p08');
  if (!L || !window.HUELLAS_P08_CASA) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);

  L.querySelector('.casa08-wrap').innerHTML = window.HUELLAS_P08_CASA;
  /* Tubería encendida (08 · Casa-1 · línea): la línea punteada blanca fluye de izquierda a derecha.
     Sólo la pieza prendida; la atenuada se queda quieta, así sólo se mueve mientras está la tubería en foco */
  L.querySelectorAll('.on08[data-k="tuberia"] path').forEach(p => { p.setAttribute('d', 'M1.5 6.7H551.5'); p.classList.add('flujo08'); });
  const q = s => L.querySelectorAll(s);
  /* Tinaco (nuevo paso entre cisterna y pipa): la versión prendida se arma aquí, con la misma geometría del tinaco
     de la azotea en data/p08.js (blanco + azul dato, dentro del grupo con brillo); la apagada es la de la casa */
  {
    const NS = 'http://www.w3.org/2000/svg', dest = L.querySelector('.dest08'), ilus0 = L.querySelector('.ilus08');
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'pz08 on08'); g.dataset.k = 'tinaco';
    g.innerHTML = '<g fill="#1f5fbf" stroke="#fff" stroke-width="1.5" stroke-linejoin="round">'
      + '<path d="M642.5 38.2C642.5 27.2 651.5 21.2 661.5 19.7L664.5 14.2H702.5L705.5 19.7C715.5 21.2 724.5 27.2 724.5 38.2V83.2C724.5 86.5 722.8 88.2 719.5 88.2H647.5C644.2 88.2 642.5 86.5 642.5 83.2Z"/>'
      + '<rect x="666.5" y="2.7" width="34" height="12.5" rx=".8"/><ellipse cx="683.5" cy="3.4" rx="17" ry="3.4"/></g>'
      + '<path d="M694.1 57.9C694.1 62.1 690.7 65.5 686.5 65.5C682.3 65.5 678.9 62.1 678.9 57.9C678.9 53.7 686.5 42 686.5 42C686.5 42 694.1 53.8 694.1 57.9Z" fill="#fff"/>'
      + '<path d="M726.5 68H773.5V548H729.6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    if (dest) dest.appendChild(g);
    const off = document.createElementNS(NS, 'g'); off.setAttribute('class', 'pz08 inact08'); off.dataset.k = 'tinaco';
    if (ilus0) ilus0.appendChild(off);
  }
  const ilus = L.querySelector('.ilus08');
  const pieza = (cls, k) => L.querySelector(`.${cls}[data-k="${k}"]`);

  /* Rodillo: cada dígito es una tira 0–9 que gira y se detiene en su valor (igual que en p01.js) */
  function rodillo(el) {
    const txt = el.textContent.trim(); el.textContent = ''; el.classList.add('rodillo'); el.setAttribute('aria-label', txt);
    const tiras = []; let col = 0;
    for (const ch of txt) {
      if (!/\d/.test(ch)) { const s = document.createElement('span'); s.className = 'sep'; s.textContent = ch === ' ' ? ' ' : ch; el.appendChild(s); continue; }
      const vueltas = 1 + col++, d = +ch, total = vueltas * 10 + d + 1;
      const c = document.createElement('span'); c.className = 'col';
      const t = document.createElement('span'); t.className = 'tira';
      for (let i = 0; i < total; i++) { const s = document.createElement('span'); s.textContent = i % 10; t.appendChild(s); }
      c.appendChild(t); el.appendChild(c);
      tiras.push({ t, fin: -((total - 1) / total) * 100 });
    }
    return () => {
      const tl = gsap.timeline();
      tiras.forEach(({ t, fin }, i) => tl.fromTo(t, { yPercent: 0 }, { yPercent: fin, duration: 0.9 + 0.2 * i, ease: 'power3.out' }, 0));
      return tl;
    };
  }

  const ELEM = ['tuberia', 'cisterna', 'tinaco', 'pipa', 'garrafon'];
  const PASOS = [...q('.paso08')].map((p, i) => ({
    k: ELEM[i],
    cifras: [...p.querySelectorAll('.cifra08')].map(el => ({ el, giro: rodillo(el) })),
    pies: p.querySelectorAll('.pie08'),
    on: pieza('on08', ELEM[i]), off: pieza('inact08', ELEM[i]),
  }));

  gsap.set(L, { autoAlpha: 0, '--w': 0 });
  gsap.set(q('.cifra08'), { opacity: 0, y: 12 });
  gsap.set(q('.pie08'), { opacity: 0, y: 12 });
  gsap.set(q('.on08'), { opacity: 0 });

  function entrada() {
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      .set(L, { autoAlpha: 1 }, 0)
      .fromTo(L, { '--w': 0 }, { '--w': 1, duration: 3, ease: 'power1.inOut', immediateRender: false }, 0)   // barrido lento de derecha a izquierda
      .to({}, { duration: 0.8 });                                                                          // 08 · Casa: la casa completa
    PASOS.forEach((p, i) => {
      const lb = 'paso08_' + (i + 1);
      tl.addLabel(lb);
      if (i === 0) tl.to(ilus, { opacity: 0.45, duration: 0.6, ease: 'power1.inOut' }, lb);              // la casa se atenúa para que destaque lo prendido (que además tiene un brillo suave, #glow08)
      else {
        const a = PASOS[i - 1];
        tl.to([...a.cifras.map(c => c.el), ...a.pies], { opacity: 0, y: -12, duration: 0.4, ease: 'power2.in' }, lb)
          .to(a.on, { opacity: 0, duration: 0.6, ease: 'power1.inOut' }, lb)
          .to(a.off, { opacity: 1, duration: 0.6, ease: 'power1.inOut' }, lb);
      }
      tl.to(p.on, { opacity: 1, duration: 0.6, ease: 'power1.inOut' }, lb)                                  // se prende el elemento
        .to(p.off, { opacity: 0, duration: 0.6, ease: 'power1.inOut' }, lb);
      p.cifras.forEach((c, j) => {
        const t0 = `${lb}+=${0.3 + j * 0.5}`;
        tl.to(c.el, { opacity: 1, y: 0, duration: 0.4 }, t0).add(c.giro(), t0);
      });
      tl.to(p.pies, { opacity: 1, y: 0, duration: 0.4, stagger: 0.5 }, `${lb}+=1.1`)
        .to({}, { duration: 1 });                                                                          // pausa para leer
    });
    return tl;
  }
  window.HUELLAS_08 = { entrada };
})();
