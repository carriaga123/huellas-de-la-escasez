/* Huellas de la escasez · Pantalla 03 · Comercio de barrio
   Capa dentro de la sección fijada de la P01 (encima de la 02f). Transición sencilla: cambia el texto
   (el de la 02f se va, entra el de la 03) y el mapa se funde con la malla de hexágonos de 500 m.
   Después, la cámara se acerca a Neza (como en la P01 y la 02f). Controles +, −, Neza y ZMVM desde que aparece el mapa;
   tooltip por hexágono. Datos: data/p03.js (de 05_web/data/04-Indice_Comercios.geojson). */
(() => {
  const L = document.getElementById('p03');
  const D = window.HUELLAS_P03_DATOS;
  if (!L || !D) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);

  /* Mapa: rampa de azules por purificadoras por cada 100 negocios de barrio (más oscuro = más purificadoras por negocio).
     Clase 0 (menos de 20 negocios) va solo con contorno; clase 1 (sin purificadoras), gris claro. */
  const NS = 'http://www.w3.org/2000/svg', svg = L.querySelector('.mapa03');
  const add = (attrs, parent) => { const e = document.createElementNS(NS, 'path'); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const cam = document.createElementNS(NS, 'g'); svg.appendChild(cam);
  const R = D.r * 1.01;                                         // 1 % más grande: los hexágonos vecinos se tocan sin rendijas al hacer zoom
  const vert = [...Array(6)].map((_, i) => [R * Math.cos(D.a0 + i * Math.PI / 3), R * Math.sin(D.a0 + i * Math.PI / 3)]);
  const hexD = (x, y) => 'M' + vert.map(([vx, vy]) => (x + vx).toFixed(3) + ',' + (y + vy).toFixed(3)).join('L') + 'Z';   // 3 decimales: sin errores de redondeo con zoom
  const N = D.centros.length / 2;
  const porClase = ['', '', '', '', '', '', ''];
  for (let j = 0; j < N; j++) porClase[+D.clase[j]] += hexD(D.centros[2 * j], D.centros[2 * j + 1]);
  porClase.forEach((d, c) => add({ class: 'hex03 c' + c, d }, cam));
  add({ class: 'mun03', d: D.municipios }, cam);
  if (D.estados) add({ class: 'est03', d: D.estados }, cam);
  add({ class: 'neza03-halo', d: D.neza }, cam);
  const nezaPath = add({ class: 'neza03', d: D.neza }, cam);
  const marca = add({ class: 'hex03-on', d: '' }, cam);          // hexágono bajo el cursor

  /* Cámara: acercamiento a Neza con el scroll (d3.interpolateZoom) y navegación manual con d3.zoom */
  const W = 708, H = 773, CAJA = [[40, 40], [668, 733]];
  const sel = d3.select(svg);
  let zoomI = null, T = d3.zoomIdentity;
  const z = { p: 0 };
  let desde = d3.zoomIdentity;                                  // vista de partida del acercamiento a Neza
  const initZoom = () => {
    const b = nezaPath.getBBox();
    const k = Math.min((CAJA[1][0] - CAJA[0][0]) / b.width, (CAJA[1][1] - CAJA[0][1]) / b.height);
    const cx = b.x + b.width / 2 - ((CAJA[0][0] + CAJA[1][0]) / 2 - W / 2) / k;
    const cy = b.y + b.height / 2 - ((CAJA[0][1] + CAJA[1][1]) / 2 - H / 2) / k;
    zoomI = d3.interpolateZoom([(W / 2 - desde.x) / desde.k, (H / 2 - desde.y) / desde.k, W / desde.k], [cx, cy, W / k]);   // desde la vista con la que llegó
  };
  const vistaZoom = p => { if (!zoomI) initZoom(); const [x, y, w] = zoomI(p), k = W / w; return d3.zoomIdentity.translate(W / 2 - x * k, H / 2 - y * k).scale(k); };
  function setCam(t) { T = t; cam.setAttribute('transform', t.toString()); sel.property('__zoom', t); }
  const camara = () => setCam(vistaZoom(z.p));

  const ui = L.querySelector('#zoomui03'), hint = L.querySelector('.zoomhint03');
  let navOn = false;
  const zoom = d3.zoom().scaleExtent([1, 40]).translateExtent([[0, 0], [W, H]])
    .filter(ev => {
      if (!navOn) return false;
      if (ev.type === 'wheel') return ev.ctrlKey || ev.metaKey;      // la rueda sola sigue haciendo scroll de la página
      return !ev.button;
    })
    .on('zoom', ev => setCam(ev.transform));
  sel.call(zoom).on('dblclick.zoom', null);
  const nav = on => { navOn = on; ui.classList.toggle('on', on); hint.classList.toggle('on', on); sel.classed('nav', on); if (!on) ocultaTip(); };
  const ir = t => sel.transition().duration(750).ease(d3.easeCubicInOut).call(zoom.transform, t);
  ui.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !navOn) return;
    if (b.dataset.z === 'in') sel.transition().duration(300).call(zoom.scaleBy, 1.6);
    if (b.dataset.z === 'out') sel.transition().duration(300).call(zoom.scaleBy, 1 / 1.6);
    if (b.dataset.z === 'neza') ir(vistaZoom(1));
    if (b.dataset.z === 'zmvm') ir(d3.zoomIdentity);
  });

  /* Tooltip por hexágono: el centro más cercano al cursor (Delaunay), si cae dentro del hexágono */
  const tip = L.querySelector('#tip03');
  const del = d3.Delaunay.from({ length: N }, (_, j) => D.centros[2 * j], (_, j) => D.centros[2 * j + 1]);
  const fmt = v => v.toLocaleString('es-MX', { maximumFractionDigits: 1 });
  sel.on('pointermove.tip', ev => {
    if (!navOn) return ocultaTip();
    const [mx, my] = d3.pointer(ev, svg);
    const [wx, wy] = T.invert([mx, my]);
    const j = del.find(wx, wy), x = D.centros[2 * j], y = D.centros[2 * j + 1];
    if (Math.hypot(wx - x, wy - y) > D.r) return ocultaTip();
    marca.setAttribute('d', hexD(x, y));
    const np = D.nPurif[j], nb = D.nBarrio[j], mun = D.munNombres[D.mun[j]];
    const tasa = nb >= 20 ? `${fmt(np / nb * 100)} por cada 100 negocios de barrio` : 'menos de 20 negocios de barrio: no se calcula la proporción';
    tip.innerHTML = `<b>${mun}</b><span class="tip-num">${fmt(np)}</span> ${np === 1 ? 'purificadora' : 'purificadoras'}` +
      `<small>${fmt(nb)} negocios de barrio · ${tasa}</small>`;
    tip.style.left = (812 + mx + 14) + 'px'; tip.style.top = (93 + my - 10) + 'px'; tip.style.opacity = 1;
  }).on('pointerleave.tip', () => ocultaTip());
  function ocultaTip() { tip.style.opacity = 0; marca.setAttribute('d', ''); }

  /* Leyenda interactiva (misma lógica que la 02f): un clic en un segmento de la barra deja solo esos hexágonos;
     otro clic en el mismo, todos. Un icono de clic parpadea al aparecer el mapa y se queda tenue hasta el primer clic. */
  const ley = L.querySelector('.ley03'), icono = L.querySelector('.ley03-clic');
  const capas = [...cam.querySelectorAll('path.hex03')];          // c0…c6
  let activa = null, yaClic = false, guia = null;
  const pintaFiltro = () => {
    capas.forEach((p, c) => gsap.to(p, { opacity: !activa || String(c) === activa ? 1 : 0.1, duration: 0.35, overwrite: 'auto' }));
    ley.querySelectorAll('.ley03-rampa [data-c]').forEach(b => {
      b.setAttribute('aria-pressed', String(activa === b.dataset.c));
      gsap.to(b, { opacity: !activa || b.dataset.c === activa ? 1 : 0.35, duration: 0.25, overwrite: 'auto' });
    });
  };
  const resetFiltro = () => { if (activa) { activa = null; pintaFiltro(); } };
  ley.querySelectorAll('.ley03-rampa [data-c]').forEach(b => b.addEventListener('click', () => {
    if (!navOn) return;
    activa = activa === b.dataset.c ? null : b.dataset.c;
    pintaFiltro();
    if (!yaClic) { yaClic = true; if (guia) guia.kill(); gsap.to(icono, { autoAlpha: 0, duration: 0.3 }); }
  }));
  const guiaClic = on => {
    if (guia) guia.kill();
    if (!on) { gsap.set(icono, { autoAlpha: 0 }); return; }
    if (!yaClic) guia = gsap.timeline()
      .fromTo(icono, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12, repeat: 5, yoyo: true, ease: 'none' })   // parpadea ~1 s
      .to(icono, { autoAlpha: 1, duration: 0.25 });
  };

  /* Salida a la 05: la cámara entra a un hexágono #1f5fbf (clase 5) de Neza hasta que ese hexágono llena la pantalla */
  const nb = nezaPath.getBBox(), ncx = nb.x + nb.width / 2, ncy = nb.y + nb.height / 2;
  let jHex = -1, mejor = Infinity;
  // clase 5 = #1f5fbf (4.5 a 6 por cada 100 negocios); el más cercano al centro de Neza
  for (let j = 0; j < N; j++) if (D.clase[j] === '5') { const dd = Math.hypot(D.centros[2 * j] - ncx, D.centros[2 * j + 1] - ncy); if (dd < mejor) { mejor = dd; jHex = j; } }
  const hx = D.centros[2 * jHex], hy = D.centros[2 * jHex + 1];
  // zoom tan profundo que el hexágono (centrado en el mapa) cubre toda la pantalla: su radio interior llega a la esquina más lejana
  const kCubre = () => {
    const M = svg.getScreenCTM(), s = L.parentElement.getBoundingClientRect();
    const cx = M.a * (W / 2) + M.e, cy = M.d * (H / 2) + M.f;
    const lejos = Math.max(...[[s.left, s.top], [s.right, s.top], [s.left, s.bottom], [s.right, s.bottom]].map(([x, y]) => Math.hypot(x - cx, y - cy))) / M.a;
    return lejos / (R * 0.866) * 1.06;
  };
  let desdeH = null;
  let zoomH = null;
  const zh = { p: 0 };
  const camHex = () => {
    if (!zoomH) { const v = desdeH || vistaZoom(1); zoomH = d3.interpolateZoom([(W / 2 - v.x) / v.k, (H / 2 - v.y) / v.k, W / v.k], [hx, hy, W / kCubre()]); }
    const [x, y, w] = zoomH(zh.p), k = W / w;
    setCam(d3.zoomIdentity.translate(W / 2 - x * k, H / 2 - y * k).scale(k));
  };
  // hexágono a pantalla completa (encima de todo, en la sección fijada)
  const sec = L.parentElement;
  const salto = document.createElementNS(NS, 'svg'); salto.setAttribute('class', 'salto-hex'); salto.id = 'saltoHex'; salto.setAttribute('aria-hidden', 'true');
  const saltoP = document.createElementNS(NS, 'path'); saltoP.setAttribute('d', 'M' + vert.map(([vx, vy]) => (vx / R).toFixed(4) + ',' + (vy / R).toFixed(4)).join('L') + 'Z');
  salto.appendChild(saltoP); sec.appendChild(salto);
  gsap.set(salto, { autoAlpha: 0 });
  const zs = { p: 0 };
  const creceHex = () => {
    const M = svg.getScreenCTM(), s = sec.getBoundingClientRect();
    const [mx, my] = T.apply([hx, hy]);
    const cx = M.a * mx + M.e - s.left, cy = M.d * my + M.f - s.top;
    const r0 = R * T.k * M.a, rMax = Math.hypot(s.width, s.height) / 0.866 * 1.05;
    const r = r0 * Math.pow(rMax / r0, zs.p);
    salto.setAttribute('viewBox', `0 0 ${s.width} ${s.height}`);
    saltoP.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${r.toFixed(2)})`);
  };

  const q = s => L.querySelectorAll(s);
  gsap.set(L, { autoAlpha: 0 });
  const COL03 = '.titulo03, .lead03, .cifra03, .pista03, .fuente03', COL02F = '#p02f .titulo02f, #p02f .lead02f, #p02f .cifra02f, #p02f .nota02f, #p02f .pista02f, #p02f .fuente02f';
  gsap.set(q(COL03), { y: 960 });                                // el texto de la 03 espera abajo, fuera de cuadro
  const mapbox = L.querySelector('.mapbox03');
  gsap.set(mapbox, { opacity: 0 });
  gsap.set(capas.slice(1), { opacity: 0 });                        // la rampa se arma con la leyenda (ver entrada)
  gsap.set([...L.querySelectorAll('.ley03-rampa [data-c], .ley03-etq span')], { opacity: 0 });

  function entrada() {
    // Prueba 1 dic: solo se desplaza la columna de texto (como un scroll normal); el mapa se queda en su lugar
    // y cambia de datos sin que se note: arranca con la misma vista que tenía la 02f.
    const sube = document.querySelectorAll(COL02F);
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      .set(L, { autoAlpha: 1 }, 0)
      .fromTo(sube, { y: 0 }, { y: -960, duration: 1.6, ease: 'none', immediateRender: false }, 0)   // el texto de la 02f sube…
      .fromTo(q(COL03), { y: 960 }, { y: 0, duration: 1.6, ease: 'none', immediateRender: false }, 0) // …y el de la 03 entra por abajo
      .fromTo('#p02f .ley02f', { opacity: 1 }, { opacity: 0, duration: 0.6, immediateRender: false }, 0.5)
      .fromTo(mapbox, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.inOut', immediateRender: false,
               onStart: () => { const t = window.HUELLAS_02F && HUELLAS_02F.camActual ? HUELLAS_02F.camActual() : d3.zoomIdentity; setCam(t); } }, 0.5)  // el mapa se colorea con los datos de la 03
      .addLabel('rampa03', 0.7);
    // los hexágonos aparecen clase por clase, al mismo tiempo que su segmento de la leyenda (de menos a más)
    const segs = [...L.querySelectorAll('.ley03-rampa [data-c]')], etqs = [...L.querySelectorAll('.ley03-etq span')];
    segs.forEach((s, i) => {
      const c = +s.dataset.c, t = `rampa03+=${i * 0.35}`;
      tl.fromTo(capas[c], { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power1.inOut', immediateRender: false }, t)
        .fromTo([s, etqs[i]].filter(Boolean), { opacity: 0 }, { opacity: 1, duration: 0.35, immediateRender: false }, t);
    });
    tl.to({}, { duration: 0.01, onComplete: () => { nav(true); guiaClic(true); }, onReverseComplete: () => { nav(false); guiaClic(false); resetFiltro(); } }, `rampa03+=${segs.length * 0.35 + 0.2}`)
      .to({}, { duration: 0.4 })
      .to(z, { p: 1, duration: 2.4, ease: 'power2.inOut', onUpdate: camara, onStart: () => { desde = T; zoomI = null; zoomH = null; } }, '+=0.5')        // acercamiento a Neza (desde la vista actual)
      .to({}, { duration: 0.8 })                                                               // pausa para leer
      // salida: se quita el filtro y los controles, se va el texto y la cámara entra a un hexágono #1f5fbf
      .to({}, { duration: 0.01, onComplete: () => { resetFiltro(); nav(false); guiaClic(false); }, onReverseComplete: () => nav(true) })
      .addLabel('salida03')
      .fromTo(q('.titulo03, .lead03, .cifra03, .pista03, .fuente03, .ley03'), { opacity: 1 }, { opacity: 0, duration: 0.5, ease: 'power1.in', immediateRender: false }, 'salida03')
      .fromTo(L.querySelector('.mapbox03'), { '--abre': '0px' }, { '--abre': '-2600px', duration: 1.2, ease: 'power2.in', immediateRender: false }, 'salida03')  // se borra el recuadro: el mapa ocupa toda la pantalla
      .to(zh, { p: 1, duration: 3.2, ease: 'power2.inOut', onUpdate: camHex, onStart: () => { desdeH = T; zoomH = null; } }, 'salida03')   // la cámara entra al hexágono hasta que llena la pantalla
      .addLabel('azul03');
    return tl;
  }
  window.HUELLAS_03 = { entrada };
})();
