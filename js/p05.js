/* Huellas de la escasez · Pantalla 05 · Lago: intro "¿Qué hay debajo?" (Figma 111:33) → Lago-B (112:73) → Lago-C (112:120)
   Llega desde el hexágono azul que llenó la pantalla en la 03: la capa empieza azul sólida, el azul pierde opacidad
   y deja ver el mapa (MapTiler + sombreado de relieve + el lago de Texcoco hacia 1519). Primero entra el texto; después, el mapa. */
(() => {
  const L = document.getElementById('p05');
  const D = window.HUELLAS_P05_DATOS;
  if (!L || !D) return;
  const frame = L.querySelector('[data-frame]'), frameTxt = L.querySelector('[data-frame-texto]');
  let frameBorde = null;
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.max(innerWidth / 1600, h / 960));     // mapa a sangre: siempre cubre la pantalla
    if (frameBorde) frameBorde.style.setProperty('--s', Math.max(innerWidth / 1600, h / 960));
    frameTxt.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));  // texto: mismo lienzo que las demás pantallas
  };
  fit(); addEventListener('resize', fit);

  /* Mapa base: estilo de MapTiler + sombreado (hillshade), alineados con la Mercator del lago (d3-tile) */
  const NS = 'http://www.w3.org/2000/svg', svg = L.querySelector('.mapa05');
  const X0 = -400, Y0 = -240, MW = 2400, MH = 1440;                 // el mapa se extiende más allá del lienzo de 1600×960
  svg.setAttribute('viewBox', `${X0} ${Y0} ${MW} ${MH}`);
  const g = (cls, parent = svg) => { const e = document.createElementNS(NS, 'g'); e.setAttribute('class', cls); parent.appendChild(e); return e; };
  const CFG = window.HUELLAS_CONFIG || {};
  const conBase = !!CFG.maptilerKey && typeof d3.tile === 'function';
  const r2 = devicePixelRatio > 1 ? '@2x' : '';
  // capas de teselas que se vuelven a pedir con cada paso del zoom (así las etiquetas y el relieve no se pixelean)
  const capas = conBase ? [
    { g: g('base05'), tile: d3.tile().extent([[X0, Y0], [X0 + MW, Y0 + MH]]).tileSize(512).clampX(false),
      url: (x, y, z) => `https://api.maptiler.com/maps/${CFG.maptilerEstilo || 'dataviz-light'}/${z}/${x}/${y}${r2}.png?key=${CFG.maptilerKey}` },
    { g: g('relieve05'), tile: d3.tile().extent([[X0, Y0], [X0 + MW, Y0 + MH]]).tileSize(256).clampX(false),
      url: (x, y, z) => `https://api.maptiler.com/tiles/hillshade/${z}/${x}/${y}.webp?key=${CFG.maptilerKey}` },
  ] : [];
  function teselas(k = 1, dx = 0, dy = 0) {
    for (const c of capas) {
      const tiles = c.tile.scale(D.escala * 2 * Math.PI * k).translate([D.traslado[0] * k + dx, D.traslado[1] * k + dy])();
      const [tx, ty] = tiles.translate, ts = tiles.scale;
      d3.select(c.g).selectAll('image').data(tiles, d => d.join('/')).join('image')
        .attr('href', d => { const [x, y, z] = d3.tileWrap(d); return c.url(x, y, z); })
        .attr('x', d => (d[0] + tx) * ts).attr('y', d => (d[1] + ty) * ts).attr('width', ts + 0.5).attr('height', ts + 0.5);
    }
  }
  teselas();
  if (conBase) L.querySelector('.atribucion05').hidden = false;
  const gv = g('vect05');                                           // lago y Neza: se mueven con la cámara
  const p = (cls, d) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('class', cls); e.setAttribute('d', d); gv.appendChild(e); return e; };
  const lagoP = p('lago05', D.lago);
  p('neza05-halo', D.neza);
  const nezaP05 = p('neza05', D.neza);

  /* Contorno del lago al 100 %: va en su propia capa, fuera del mapa que baja al 22 % en la Lago-C */
  frameBorde = document.createElement('div');
  frameBorde.className = 'frame'; frameBorde.setAttribute('aria-hidden', 'true');
  const svgB = document.createElementNS(NS, 'svg'); svgB.setAttribute('class', 'borde05'); svgB.setAttribute('viewBox', `${X0} ${Y0} ${MW} ${MH}`);
  const gB = document.createElementNS(NS, 'g'); svgB.appendChild(gB);
  const pb = document.createElementNS(NS, 'path'); pb.setAttribute('d', D.lago); gB.appendChild(pb);
  frameBorde.appendChild(svgB); frame.after(frameBorde); fit();

  /* Zoom de salida a la 06: la cámara se acerca hasta que este Neza coincide con el de la 06.
     No se escala la imagen: se recalcula la vista (vectores + teselas nuevas a cada nivel), así nada se pixelea. */
  let base = null;
  const zw = { p: 0 };
  const zoomA06 = () => {
    const t = document.querySelector('#p06 .neza06'); if (!t) return;
    const l = L.getBoundingClientRect();
    if (!base) { gv.removeAttribute('transform'); const r = nezaP05.getBoundingClientRect(); base = { x: r.left - l.left, y: r.top - l.top, w: r.width, h: r.height }; }
    const r6 = t.getBoundingClientRect();
    const k = Math.pow(r6.width / base.w, zw.p);                      // escala geométrica: el zoom se ve parejo
    const c0 = [base.x + base.w / 2, base.y + base.h / 2], c1 = [r6.left - l.left + r6.width / 2, r6.top - l.top + r6.height / 2];
    const c = [c0[0] + (c1[0] - c0[0]) * zw.p, c0[1] + (c1[1] - c0[1]) * zw.p];
    // de píxeles de la pantalla a unidades del mapa
    const M = svg.getScreenCTM();
    const dx = (c[0] - k * c0[0] + (k - 1) * (M.e - l.left)) / M.a, dy = (c[1] - k * c0[1] + (k - 1) * (M.f - l.top)) / M.d;
    const tr = `translate(${dx} ${dy}) scale(${k})`;
    gv.setAttribute('transform', tr); gB.setAttribute('transform', tr);
    teselas(k, dx, dy);
  };
  addEventListener('resize', () => { base = null; if (zw.p > 0) zoomA06(); });

  const velo = L.querySelector('.velo05'), titulo = L.querySelector('.titulo05'), atrib = L.querySelector('.atribucion05');
  const q = s => L.querySelectorAll(s);
  gsap.set(L, { autoAlpha: 0 });
  gsap.set(velo, { opacity: 1 });
  gsap.set(titulo, { opacity: 0, y: 16 });
  gsap.set(frameBorde, { opacity: 0 });
  const veloIzq = L.querySelector('.velo-izq05'); gsap.set(veloIzq, { opacity: 0 });
  gsap.set(q('.titulo05b, .lead05, .cifra05, .pista05, .fuente05'), { opacity: 0, y: 12 });

  function entrada() {
    return gsap.timeline({ defaults: { ease: 'power2.out' } })
      .fromTo(L, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power1.inOut', immediateRender: false }, 0)  // el azul del hexágono (#1f5fbf) se funde con el degradado
      .to(titulo, { opacity: 1, y: 0, duration: 0.9 }, 0.5)                       // primero, sobre el azul sólido: "¿Qué hay debajo?"
      .to(velo, { opacity: 0.82, duration: 1.4, ease: 'power1.inOut' }, '+=0.3')   // después el azul pierde opacidad y aparece el mapa
      .to({}, { duration: 0.8 })                                                   // pausa
      // 05 · Lago-B: se disuelven el azul y la pregunta; queda el mapa en relieve con el lago a todo color
      .to(velo, { opacity: 0, duration: 1.0, ease: 'power1.inOut' })
      .to(titulo, { opacity: 0, y: -12, duration: 0.6, ease: 'power1.in' }, '<')
      .to(atrib, { color: '#556070', duration: 1.0 }, '<')
      .to({}, { duration: 0.8 })                                                   // un momento para ver el lago
      // 05 · Lago-C: el mapa baja al 22 % y entran título, texto y numeralia, en ese orden
      .to(L.querySelectorAll('.base05, .relieve05'), { opacity: 0.22, duration: 1.0, ease: 'power1.inOut' })   // solo MapTiler y relieve bajan al 22 %; el lago y Neza se quedan a todo color
      .to(frameBorde, { opacity: 1, duration: 1.0, ease: 'power1.inOut' }, '<')        //    el contorno del lago queda al 100 %
      .to(veloIzq, { opacity: 1, duration: 1.0, ease: 'power1.inOut' }, '<')          //    velo del lado izquierdo (el mismo de la 06)
      .to(q('.titulo05b'), { opacity: 1, y: 0, duration: 0.5 }, '-=0.3')
      .to(q('.lead05'), { opacity: 1, y: 0, duration: 0.5 }, '+=0.15')
      .to(q('.cifra05'), { opacity: 1, y: 0, duration: 0.5 }, '+=0.15')
      .to(q('.pista05, .fuente05'), { opacity: 1, y: 0, duration: 0.4 }, '<0.2')
      .to({}, { duration: 0.8 })                                                   // pausa para leer
      // salida a la 06: el texto se queda (la 06 lo desplaza como scroll); la cámara se acerca a Neza (el mapa sigue al 22 %)
      .to(atrib, { opacity: 0, duration: 0.3 })
      .to(frameBorde, { opacity: 0, duration: 0.6 }, '<0.2')                      // el mapa de MapTiler se queda al 22 %
      .to(zw, { p: 1, duration: 3.2, ease: 'power2.inOut', onUpdate: zoomA06 }, '<')
      // mientras tanto el lago se seca: del azul pasa a tono de tierra y se desvanece
      .fromTo(lagoP, { fill: '#5b6fd0', fillOpacity: 0.85, strokeOpacity: 1 },
                     { fill: '#cdb68a', fillOpacity: 0.45, strokeOpacity: 0, duration: 2.2, ease: 'power1.inOut', immediateRender: false }, '<')   // secado más lento
      .fromTo(L.querySelector('.relieve05'), { opacity: 0.22 }, { opacity: 0.13, duration: 3.8, ease: 'power1.inOut', immediateRender: false }, '<')   // el relieve baja al mismo ritmo que se seca el lago
      .to(lagoP, { fillOpacity: 0, duration: 1.6, ease: 'power1.inOut' }, '>-0.2');
  }
  window.HUELLAS_05 = { entrada };
})();
