/* Huellas de la escasez · Pantalla 02f · Bivariado
   Capa dentro de la sección fijada de la P01 (encima de la 02d). Su entrada va en la timeline de la P01 (p01.js):
   1. aparecen el título, los contornos de la ZMVM y de las AGEB (sin color) y la leyenda vacía (recuadros y ejes)
   2. el resto del texto
   3. el texto de la leyenda
   4. los recuadros se colorean uno por uno, de la esquina inferior izquierda (11) a la superior derecha (33),
      y en el mapa se pintan las AGEB de cada clase al mismo tiempo
   5. la cámara se acerca a Neza, como en el mapa de la P01 */
(() => {
  const L = document.getElementById('p02f');
  const D = window.HUELLAS_P02F_DATOS;
  if (!L || !D) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);

  // Paleta C (rojo en la diagonal). Clase = densidad (1-3) + purificadoras por 10 mil hab. (1-3)
  const COLOR = { 11: '#dfe3e8', 12: '#b7bfdb', 13: '#315db8', 21: '#e0c598', 22: '#cdb8bb', 23: '#71498d', 31: '#c99a43', 32: '#a76c2c', 33: '#9b2219' };
  const ORDEN = ['11', '21', '12', '31', '22', '13', '32', '23', '33'];   // diagonales, de abajo-izquierda a arriba-derecha

  /* Mapa */
  const NS = 'http://www.w3.org/2000/svg';
  const svg = L.querySelector('.mapa02f');
  const add = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const cam = add('g', { class: 'cam02f' });                 // todo lo que se mueve con el acercamiento
  const gAgeb = add('g', { class: 'ageb' }, cam);
  add('path', { class: 'ageb-sin', d: D.sinDato }, gAgeb);
  const clase = {};
  for (const c of ORDEN) if (D.clases[c]) clase[c] = add('path', { class: 'ageb-c', d: D.clases[c], 'data-c': c }, gAgeb);
  add('path', { class: 'mun02f', d: D.municipios }, cam);
  add('path', { class: 'neza02f-halo', d: D.neza }, cam);
  const nezaPath = add('path', { class: 'neza02f', d: D.neza }, cam);

  /* Acercamiento a Neza: d3.interpolateZoom (mismo movimiento suave que la cámara de la P01).
     Neza se encuadra arriba de la leyenda: caja destino 36..672 × 36..600 del viewBox 708×773 */
  const W = 708, H = 773, CAJA = [[36, 36], [672, 600]];
  let zoomI = null;
  const z = { p: 0 };
  const initZoom = () => {
      const b = nezaPath.getBBox();
      const k = Math.min((CAJA[1][0] - CAJA[0][0]) / b.width, (CAJA[1][1] - CAJA[0][1]) / b.height);
      const cx = b.x + b.width / 2 - ((CAJA[0][0] + CAJA[1][0]) / 2 - W / 2) / k;   // centro de la vista para que Neza caiga en la caja
      const cy = b.y + b.height / 2 - ((CAJA[0][1] + CAJA[1][1]) / 2 - H / 2) / k;
      zoomI = d3.interpolateZoom([W / 2, H / 2, W], [cx, cy, W / k]);
  };
  const camara = () => {
    if (!zoomI) initZoom();
    const [x, y, w] = zoomI(z.p), k = W / w;
    setCam(d3.zoomIdentity.translate(W / 2 - x * k, H / 2 - y * k).scale(k));
  };
  function setCam(t) {
    cam.setAttribute('transform', t.toString());
    d3.select(svg).property('__zoom', t);                  // d3.zoom arranca desde donde dejó el scroll
  }

  /* Navegación manual, como en la P01: arrastrar, ⌘/Ctrl + rueda, botones +, −, Neza y ZMVM */
  const sel = d3.select(svg), ui = L.querySelector('#zoomui02f'), hint = L.querySelector('.zoomhint02f');
  let navOn = false;
  const zoom = d3.zoom().scaleExtent([1, 40]).translateExtent([[0, 0], [W, H]])
    .filter(ev => {
      if (!navOn) return false;
      if (ev.type === 'wheel') return ev.ctrlKey || ev.metaKey;   // la rueda sola sigue haciendo scroll de la página
      return !ev.button;
    })
    .on('zoom', ev => { if (ev.sourceEvent || navOn) setCam(ev.transform); });
  sel.call(zoom).on('dblclick.zoom', null);
  const nav = on => { navOn = on; ui.classList.toggle('on', on); hint.classList.toggle('on', on); sel.classed('nav', on); };
  const vistaNeza = () => { if (!zoomI) initZoom(); const [x, y, w] = zoomI(1), k = W / w; return d3.zoomIdentity.translate(W / 2 - x * k, H / 2 - y * k).scale(k); };
  const ir = t => sel.transition().duration(750).ease(d3.easeCubicInOut).call(zoom.transform, t);
  ui.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !navOn) return;
    if (b.dataset.z === 'in') sel.transition().duration(300).call(zoom.scaleBy, 1.6);
    if (b.dataset.z === 'out') sel.transition().duration(300).call(zoom.scaleBy, 1 / 1.6);
    if (b.dataset.z === 'neza') ir(vistaNeza());
    if (b.dataset.z === 'zmvm') ir(d3.zoomIdentity);
  });

  /* Tooltip: clase de la AGEB bajo el cursor */
  const tip = L.querySelector('#tip02f');
  const DENS = { 1: ['Densidad baja', 'menos de 8,600 hab./km²'], 2: ['Densidad media', '8,600 a 17,700 hab./km²'], 3: ['Densidad alta', 'más de 17,700 hab./km²'] };
  const PURI = { 1: 'sin purificadoras', 2: 'menos de 5.3 purificadoras por 10 mil hab. (al menos una)', 3: '5.3 o más purificadoras por 10 mil hab.' };
  sel.on('pointermove.tip', ev => {
    const c = ev.target && ev.target.dataset ? ev.target.dataset.c : null;
    if (!listo || !c || (activa && c !== activa)) return ocultaTip();   // el tooltip, cuando el mapa ya tiene color
    const [mx, my] = d3.pointer(ev, svg);
    tip.innerHTML = `<b>${DENS[c[0]][0]} · ${PURI[c[1]]}</b><small>${DENS[c[0]][1]}</small>`;
    tip.style.left = (812 + mx + 14) + 'px'; tip.style.top = (93 + my - 10) + 'px'; tip.style.opacity = 1;
  }).on('pointerleave.tip', () => ocultaTip());
  function ocultaTip() { tip.style.opacity = 0; }

  /* Leyenda */
  const celda = c => L.querySelector(`.ley02f [data-c="${c}"]`);
  const q = s => L.querySelectorAll(s);

  /* Leyenda interactiva: un clic en un recuadro deja solo esa clase en el mapa; otro clic en el mismo, todas.
     Usa la opacidad del trazo completo (la timeline del scroll anima fill-opacity, así no chocan). */
  const ley = L.querySelector('.ley02f'), icono = L.querySelector('.ley02f-clic');
  let activa = null, listo = false, yaClic = false, guia = null;
  const pintaFiltro = () => {
    for (const k of ORDEN) {
      const on = !activa || k === activa;
      if (clase[k]) gsap.to(clase[k], { opacity: on ? 1 : 0.1, duration: 0.35, overwrite: 'auto' });
      const b = celda(k); b.setAttribute('aria-pressed', String(activa === k));
      gsap.to(b, { opacity: on ? 1 : 0.35, duration: 0.25, overwrite: 'auto' });
    }
  };
  ley.querySelectorAll('.ley02f-caja [data-c]').forEach(b => b.addEventListener('click', () => {
    if (!listo) return;
    activa = activa === b.dataset.c ? null : b.dataset.c;
    if (activa) {                                           // clic antes de que el scroll coloree esa clase: se colorea ya
      const k = activa;
      if (clase[k] && +gsap.getProperty(clase[k], 'fillOpacity') < 1) gsap.to(clase[k], { fillOpacity: 1, stroke: '#ffffff', duration: 0.35 });
      gsap.to(celda(k), { backgroundColor: COLOR[k], borderColor: COLOR[k] === '#dfe3e8' ? '#d5dbe3' : COLOR[k], duration: 0.3 });
    }
    pintaFiltro();
    if (!yaClic) { yaClic = true; if (guia) guia.kill(); gsap.to(icono, { autoAlpha: 0, duration: 0.3 }); }
  }));
  const habilita = () => {
    listo = true; ley.classList.add('interactivo');
    if (!yaClic) guia = gsap.timeline()
      .fromTo(icono, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12, repeat: 5, yoyo: true, ease: 'none' })  // parpadea ~1 s
      .to(icono, { autoAlpha: 1, duration: 0.25 });                                                           // y se queda tenue
  };
  const deshabilita = () => {
    listo = false; ley.classList.remove('interactivo');
    if (guia) guia.kill(); gsap.set(icono, { autoAlpha: 0 });
    if (activa) { activa = null; pintaFiltro(); }
  };

  // estado inicial
  gsap.set(L, { autoAlpha: 0 });
  gsap.set(q('.titulo02f, .lead02f, .nota02f, .fuente02f, .pista02f, .ley02f-nota'), { opacity: 0, y: 14 });
  gsap.set(q('.ley02f, .ley02f-caja, .ley02f-eje'), { opacity: 0 });
  gsap.set(svg, { opacity: 0 });
  for (const c of ORDEN) {
    if (clase[c]) gsap.set(clase[c], { fill: COLOR[c], fillOpacity: 0 });
    gsap.set(celda(c), { backgroundColor: 'rgba(255,255,255,0)' });
  }

  /* Resplandor de la transición 02d → 02f: capa encima de ambas, en la sección fijada */
  const brillo = document.createElement('div');
  brillo.className = 'resplandor02f'; brillo.setAttribute('aria-hidden', 'true');
  L.parentElement.appendChild(brillo);
  gsap.set(brillo, { autoAlpha: 0 });
  // el núcleo sólido ocupa el 55 % del radio: para cubrir hasta la esquina opuesta, radio = diagonal / 0.55
  const radioBrillo = () => Math.hypot(L.clientWidth, L.clientHeight) / 0.55;

  function entrada({ giro83 } = {}) {
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      // 0. resplandor: nace en la esquina inferior derecha de la 02d, cubre la pantalla y al disiparse ya está la 02f
      .fromTo(brillo, { '--r': '0px', autoAlpha: 1 }, { '--r': () => radioBrillo() + 'px', duration: 1.4, ease: 'power2.in' }, 0)
      .set(L, { autoAlpha: 1 })
      .addLabel('f')
      .to(brillo, { autoAlpha: 0, duration: 0.7, ease: 'power1.out' }, 'f')
      .to(q('.titulo02f'), { opacity: 1, y: 0, duration: 0.6 }, 'f+=0.3')                     // 1. título + contornos + leyenda vacía
      .to(svg, { opacity: 1, duration: 0.8 }, 'f+=0.4')
      .to(q('.ley02f, .ley02f-caja, .ley02f-eje'), { opacity: 1, duration: 0.8 }, 'f+=0.4')      //    la leyenda entra junto con el mapa
      .to({}, { duration: 0.01, onComplete: () => { nav(true); habilita(); }, onReverseComplete: () => { nav(false); ocultaTip(); deshabilita(); } }, 'f+=0.4')  // controles del mapa y leyenda clicable desde que aparecen
      .to(q('.lead02f'), { opacity: 1, y: 0, duration: 0.6 }, '+=0.4')                        // 2. el resto del texto
      .to(q('.cifra02f'), { opacity: 1, y: 0, duration: 0.5 }, '+=0.3')                      //    el 8.3 gira como en la P01
      .addLabel('ocho3', '<')
      .to(q('.nota02f, .pista02f, .fuente02f'), { opacity: 1, y: 0, duration: 0.5, stagger: 0.12 }, '+=0.2')
      .to(q('.ley02f-nota'), { opacity: 1, y: 0, duration: 0.5 }, '+=0.4');                   // 3. texto de la leyenda
    if (giro83) tl.add(giro83(), 'ocho3');
    // 4. recuadros y AGEB, clase por clase
    ORDEN.forEach((c, i) => {
      const t = i === 0 ? '+=0.4' : '-=0.25';
      tl.to(celda(c), { backgroundColor: COLOR[c], borderColor: COLOR[c] === '#dfe3e8' ? '#d5dbe3' : COLOR[c], duration: 0.45, ease: 'power1.out' }, t);
      if (clase[c]) tl.to(clase[c], { fillOpacity: 1, stroke: '#ffffff', duration: 0.45, ease: 'power1.out' }, '<');
    });
    // (prueba 1 dic: sin acercamiento a Neza con el scroll; el botón Neza sigue funcionando)
    tl.to({}, { duration: 0.8 });                                                              // pausa para leer
    return tl;
  }
  window.HUELLAS_02F = { entrada, camActual: () => d3.zoomTransform(svg) };   // la 03 arranca con la misma vista
})();
