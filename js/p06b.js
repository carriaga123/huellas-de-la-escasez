/* Huellas de la escasez · Pantalla 06b · Acuíferos (Figma 91:2)
   Llega desde la 06: mientras las zonas de hundimiento se desvanecen, los acuíferos aparecen en el mismo lugar
   (a medio camino los dos tienen la misma opacidad), ya con la ZMVM completa a la vista (la 06 termina alejándose).
   Color por balance (DOF 09/11/2023): grises para los que están en déficit, azules para los que tienen agua disponible.
   El número de la izquierda baja hasta −630 (480 + 150, los dos acuíferos bajo Neza). Datos: data/p06b.js. */
(() => {
  const L = document.getElementById('p06b');
  const D = window.HUELLAS_P06B_DATOS, D6 = window.HUELLAS_P06_DATOS;
  if (!L || !D || !D6) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);

  const NS = 'http://www.w3.org/2000/svg', svg = L.querySelector('.mapa06b');
  const el = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };

  /* Rampa: déficit en grises (más oscuro = más déficit), agua disponible en azules (más azul = más disponible) */
  const color = b => b >= 20 ? '#1f5fbf' : b > 0 ? '#a9c4ea' : b > -10 ? '#dfe3e8' : b > -100 ? '#bcc3cc' : b > -300 ? '#949ca8' : '#68707c';
  const fmt = b => (b > 0 ? '+' : b < 0 ? '−' : '') + Math.abs(Math.round(b));
  const A = D.acuiferos.map(a => ({ ...a, c: color(a.balance), d: a.polys.map(p => p.map(r => 'M' + r.join('L') + 'Z').join('')).join('') }));

  /* Mapa: misma proyección que la 06 y su encuadre final (la ZMVM completa) */
  const cam = el('g', { class: 'cam06b' });
  const caras = A.map((a, i) => el('path', { class: 'cara06b', d: a.d, fill: a.c, 'data-i': i }, cam));
  el('path', { class: 'mun06b', d: D6.municipios }, cam);              // municipios y contorno de la ZMVM, tenues, encima de los acuíferos
  if (D.zmvm) el('path', { class: 'zmvm06b', d: D.zmvm }, cam);
  el('path', { class: 'neza06b-halo', d: D6.neza }, cam);
  el('path', { class: 'neza06b', d: D6.neza }, cam);
  const gEtq = el('g', { class: 'etq06b' });
  const oscuro = c => ['#68707c', '#1f5fbf'].includes(c);            // en los rellenos oscuros la etiqueta va en blanco, como en Figma
  const etq = A.map(a => {
    const t = el('text', { class: 'etq06b-t' + (oscuro(a.c) ? ' sobre-oscuro' : '') }, gEtq);
    el('tspan', { x: 0, dy: 0 }, t).textContent = a.nombre;
    el('tspan', { x: 0, dy: 14, class: 'b' }, t).textContent = `${fmt(a.balance)} millones de m³/año`;
    return t;
  });
  const etqNeza = el('text', { class: 'etq06b-t neza sobre-oscuro' }, gEtq); etqNeza.textContent = 'NEZA';

  // empieza en el encuadre con el que termina la 06 (la ZMVM completa)
  const V0 = window.HUELLAS_06 && HUELLAS_06.vistaFin ? HUELLAS_06.vistaFin() : d3.zoomIdentity;
  const S = { k: V0.k, x: V0.x, y: V0.y };
  function render() {
    cam.setAttribute('transform', `translate(${S.x},${S.y}) scale(${S.k})`);
    A.forEach((a, i) => etq[i].setAttribute('transform', `translate(${(S.k * a.cen[0] + S.x).toFixed(1)},${(S.k * a.cen[1] + S.y).toFixed(1)})`));
    etqNeza.setAttribute('transform', `translate(${(S.k * 356 + S.x).toFixed(1)},${(S.k * 243 + S.y - 4).toFixed(1)})`);
  }

  /* Tooltip: balance, recarga y lo concesionado del acuífero bajo el cursor */
  const tip = L.querySelector('#tip06b');
  let tipOn = false;
  cam.addEventListener('pointermove', ev => {
    const i = ev.target.dataset ? ev.target.dataset.i : null;
    if (!tipOn || i == null) return ocultaTip();
    const a = A[+i], [mx, my] = d3.pointer(ev, svg);
    tip.innerHTML = `<b>${a.nombre}</b><span class="tip-num">${fmt(a.balance)} millones de m³/año</span>` +
      `<small>Recarga ${a.recarga} · concesionado ${a.extraccion} millones de m³/año</small>`;
    tip.style.left = (812 + mx + 14) + 'px'; tip.style.top = (137 + my - 10) + 'px'; tip.style.opacity = 1;
    caras.forEach((c, j) => c.classList.toggle('activa', j === +i));
  });
  cam.addEventListener('pointerleave', ocultaTip);
  function ocultaTip() { tip.style.opacity = 0; caras.forEach(c => c.classList.remove('activa')); }

  /* Número: 0 → −630 */
  const num = L.querySelector('.cifra06b'), cuenta = { v: 0 };
  const pinta = () => { const v = Math.round(cuenta.v); num.textContent = v < 0 ? '−' + Math.abs(v) : '0'; };

  const q = s => L.querySelectorAll(s);
  gsap.set(L, { autoAlpha: 0 });
  const COL = '.titulo06b, .lead06b, .cifra06b, .pista06b, .fuente06b';
  const COL06 = '#p06 .titulo06a, #p06 .lead06a, #p06 .cifra06a, #p06 .pie06a, #p06 .nota06a, #p06 .fuente06a';   // sale el texto de la 06a (Tubería)
  gsap.set(q(COL), { y: 960 });
  gsap.set(q('.pie06b'), { opacity: 0, y: 12 });
  const fondo = L.querySelector('.fondo06b'), ley = L.querySelector('.ley06b');
  gsap.set(fondo, { opacity: 0 });
  gsap.set(ley, { opacity: 0, y: 8 });
  gsap.set(gEtq, { opacity: 0 });
  gsap.set(caras, { opacity: 0 });
  render();

  const otros = A.map((a, i) => i).filter(i => !['0901', '1507'].includes(A[i].clave));   // todos menos CDMX y Texcoco
  function entrada() {
    const L6 = document.getElementById('p06');
    const de06 = s => L6 ? L6.querySelectorAll(s) : [];
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      .set(L, { autoAlpha: 1 }, 0)
      .fromTo(document.querySelectorAll(COL06), { y: 0 }, { y: -960, duration: 1.6, ease: 'none', immediateRender: false }, 0)   // el texto de la 06 sube…
      .fromTo(q(COL), { y: 960 }, { y: 0, duration: 1.6, ease: 'none', immediateRender: false }, 0)                            // …y el de la 06b entra
      .to(de06('.ley06, #zoomui06, .zoomhint06'), { opacity: 0, duration: 0.5 }, 0)
      // relevo: los hundimientos se van mientras los acuíferos llegan, al mismo ritmo (se cruzan a media opacidad)
      .to(de06('.zona06'), { opacity: 0, duration: 1.6, ease: 'none' }, 0.2)
      .fromTo(caras, { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'none', immediateRender: false }, 0.2)
      .addLabel('fondo', 1.6)
      .to(de06('.teselas06, .relieve06, .atribucion06'), { opacity: 0, duration: 0.8, ease: 'power1.inOut' }, 'fondo')
      .fromTo(fondo, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power1.inOut', immediateRender: false }, 'fondo')    // fondo liso, como en Figma
      .to(ley, { opacity: 1, y: 0, duration: 0.5 }, 'fondo+=0.6')
      .to(gEtq, { opacity: 1, duration: 0.5 }, 'fondo+=0.8')
      // foco en los dos acuíferos de Neza: los demás bajan al 30 % y entonces corre el contador
      .addLabel('foco', 'fondo+=1.6')
      .to(otros.flatMap(i => [caras[i], etq[i]]), { opacity: 0.3, duration: 0.6, ease: 'power1.inOut' }, 'foco')
      .to(cuenta, { v: -630, duration: 1.4, ease: 'power2.out', onUpdate: pinta }, 'foco+=0.3')
      .to(q('.pie06b'), { opacity: 1, y: 0, duration: 0.4 }, 'foco+=1.5')
      .to({}, { duration: 0.01, onComplete: () => { tipOn = true; }, onReverseComplete: () => { tipOn = false; ocultaTip(); } }, 'foco+=1.5')
      .to({}, { duration: 0.8 });                                                                // pausa para leer
    return tl;
  }
  window.HUELLAS_06B = { entrada };
})();
