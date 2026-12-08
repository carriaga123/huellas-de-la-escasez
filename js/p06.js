/* Huellas de la escasez · Pantalla 06 · Suelo (Figma 84:32)
   Llega desde la 05: la cámara de la 05 se acerca hasta que su Neza coincide con el de este mapa y la capa se funde.
   Luego entran el título y el texto, y las zonas de hundimiento se dibujan de menor a mayor (≥2 → ≥35 cm/año)
   mientras el número de la izquierda sube hasta 39 cm/año. Datos: data/p06.js (de 05_web/data/06_Hundimientos_v2.tif). */
(() => {
  const L = document.getElementById('p06');
  const D = window.HUELLAS_P06_DATOS;
  if (!L || !D) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);

  /* Mapa: teselas de MapTiler + zonas de hundimiento acumuladas + municipios + Neza (recuadro 706×510, como en Figma) */
  const NS = 'http://www.w3.org/2000/svg', svg = L.querySelector('.mapa06'), W = 706, H = 510;
  const el = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const CFG = window.HUELLAS_CONFIG || {};
  const conBase = !!CFG.maptilerKey && typeof d3.tile === 'function';
  const gTes = el('g', { class: 'teselas06' }), gRel = el('g', { class: 'relieve06' });   // MapTiler + sombreado de relieve, atenuados
  const cam = el('g', { class: 'cam06' });                         // todo lo que se mueve con la cámara
  const r2 = devicePixelRatio > 1 ? '@2x' : '';
  const tile = conBase ? d3.tile().extent([[-1212, -377], [1188, 1063]]).tileSize(512).clampX(false) : null;   // toda el área a sangre
  let T = d3.zoomIdentity;                                         // identidad = encuadre de Figma (Neza)
  const tileR = conBase ? d3.tile().extent([[-1212, -377], [1188, 1063]]).tileSize(256).clampX(false) : null;
  const capa = (cont, tl, url) => {
    const tiles = tl.scale(D.escala * 2 * Math.PI * T.k).translate(T.apply(D.traslado))();
    const [tx, ty] = tiles.translate, ts = tiles.scale;
    d3.select(cont).selectAll('image').data(tiles, d => d.join('/')).join('image')
      .attr('href', d => { const [x, y, z] = d3.tileWrap(d); return url(x, y, z); })
      .attr('x', d => (d[0] + tx) * ts).attr('y', d => (d[1] + ty) * ts).attr('width', ts + 0.5).attr('height', ts + 0.5);
  };
  function teselas() {
    if (!conBase) return;
    capa(gTes, tile, (x, y, z) => `https://api.maptiler.com/maps/${CFG.maptilerEstilo || 'dataviz-light'}/${z}/${x}/${y}${r2}.png?key=${CFG.maptilerKey}`);
    capa(gRel, tileR, (x, y, z) => `https://api.maptiler.com/tiles/hillshade/${z}/${x}/${y}.webp?key=${CFG.maptilerKey}`);
  }
  if (conBase) L.querySelector('.atribucion06').hidden = false;
  const UMBRALES = ['2', '10', '20', '30', '35'];
  const zona = UMBRALES.map(t => el('path', { class: 'zona06 z' + t, d: D.zonas[t], 'data-z': t }, cam));
  const munP = el('path', { class: 'mun06', d: D.municipios }, cam);
  el('path', { class: 'neza06-halo', d: D.neza }, cam);
  el('path', { class: 'neza06', d: D.neza }, cam);

  /* Cámara y controles (como en los otros mapas): +, −, Neza, ZMVM, arrastrar y ⌘/Ctrl + rueda */
  const sel = d3.select(svg);
  function setCam(t) { T = t; cam.setAttribute('transform', t.toString()); teselas(); }
  const vistaZMVM = () => {
    // la ZMVM completa en la zona a la derecha del texto (x 812–1560, y 60–900 del lienzo = x 0–748, y −77–763 aquí)
    const b = munP.getBBox(), k = Math.min(748 / b.width, 840 / b.height);
    return d3.zoomIdentity.translate(374 - k * (b.x + b.width / 2), 343 - k * (b.y + b.height / 2)).scale(k);
  };
  // vista final de la 06 (y de inicio de la 06b): la ZMVM completa en el área del mapa de Figma (x 640–1460, y 80–880 del lienzo)
  const VC = [205, 343], VW = 820;
  const vistaFin = () => {
    const b = munP.getBBox(), k = Math.min(VW / b.width, 800 / b.height);
    return d3.zoomIdentity.translate(VC[0] - k * (b.x + b.width / 2), VC[1] - k * (b.y + b.height / 2)).scale(k);
  };
  // de una cámara a otra con d3.interpolateZoom (zoom suave, sin derivas)
  const aVista = t => [(VC[0] - t.x) / t.k, (VC[1] - t.y) / t.k, VW / t.k];
  const deVista = ([cx, cy, w]) => { const k = VW / w; return d3.zoomIdentity.translate(VC[0] - k * cx, VC[1] - k * cy).scale(k); };
  let navOn = false;
  const zoom = d3.zoom().scaleExtent([0.2, 12])
    .filter(ev => {
      if (!navOn) return false;
      if (ev.type === 'wheel') return ev.ctrlKey || ev.metaKey;      // la rueda sola sigue haciendo scroll de la página
      return !ev.button;
    })
    .on('zoom', ev => setCam(ev.transform));
  sel.call(zoom).on('dblclick.zoom', null);
  const ui = L.querySelector('#zoomui06'), hint = L.querySelector('.zoomhint06');
  const nav = on => { navOn = on; ui.classList.toggle('on', on); hint.classList.toggle('on', on); sel.classed('nav', on); if (!on) ocultaTip(); };
  const ir = t => sel.transition().duration(750).ease(d3.easeCubicInOut).call(zoom.transform, t);
  ui.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !navOn) return;
    if (b.dataset.z === 'in') sel.transition().duration(300).call(zoom.scaleBy, 1.6);
    if (b.dataset.z === 'out') sel.transition().duration(300).call(zoom.scaleBy, 1 / 1.6);
    if (b.dataset.z === 'neza') ir(d3.zoomIdentity);
    if (b.dataset.z === 'zmvm') ir(vistaZMVM());
  });
  setCam(d3.zoomIdentity);

  /* 06a · Tubería: pozos municipales de ODAPAS (ubicación aproximada), con etiquetas a los lados sin encimarse */
  const PZ = (window.HUELLAS_P06A_DATOS || { pozos: [] }).pozos;
  const gPozos = el('g', { class: 'pozos06' }, cam);
  const etqPozos = [], puntos = [];
  const lado = p => p.x < 400 ? -1 : 1;                              // los del poniente se etiquetan a la izquierda; los del oriente, a la derecha
  [-1, 1].forEach(sg => {
    const grupo = PZ.map((p, i) => ({ p, i })).filter(o => lado(o.p) === sg).sort((a, b) => a.p.y - b.p.y);
    const xEtq = sg < 0 ? Math.min(...grupo.map(o => o.p.x)) - 18 : Math.max(...grupo.map(o => o.p.x)) + 18;
    let yPrev = -Infinity;
    grupo.forEach(({ p, i }) => {
      const y = Math.max(p.y, yPrev + 15); yPrev = y;
      const g = el('g', { class: 'etq-pozo', 'data-p': i }, gPozos);
      el('path', { class: 'guia-pozo', d: `M${p.x},${p.y}L${xEtq - sg * 4},${y}` }, g);
      const t = el('text', { x: xEtq, y: y + 4, 'text-anchor': sg < 0 ? 'end' : 'start' }, g);
      t.textContent = p.nombre.replace(/\s*\(Tanque Rey Neza\)/, '');
      etqPozos.push(g);
    });
  });
  PZ.forEach((p, i) => puntos.push(el('circle', { class: 'pozo06', cx: p.x, cy: p.y, r: 4.5, 'data-p': i }, gPozos)));
  // fondo blanco detrás de cada etiqueta (se mide cuando ya hay fuentes)
  const fondoEtq = () => etqPozos.forEach(g => { const t = g.querySelector('text'), b = t.getBBox(); let r = g.querySelector('rect'); if (!r) { r = el('rect', { class: 'caja-pozo' }, g); g.insertBefore(r, t); } r.setAttribute('x', b.x - 3); r.setAttribute('y', b.y - 1); r.setAttribute('width', b.width + 6); r.setAttribute('height', b.height + 2); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fondoEtq);

  /* Tooltip: rango de hundimiento de la zona bajo el cursor (la de encima es la más alta) */
  const tip = L.querySelector('#tip06');
  const RANGO = { 2: '2 a 10 cm al año', 10: '10 a 20 cm al año', 20: '20 a 30 cm al año', 30: '30 a 35 cm al año', 35: '35 cm al año o más' };
  sel.on('pointermove.tip', ev => {
    const pz = ev.target && ev.target.dataset ? ev.target.dataset.p : null;
    if (navOn && pz != null && +getComputedStyle(ev.target).opacity > 0.5) {               // un pozo
      const p = PZ[+pz], [mx, my] = d3.pointer(ev, svg);
      tip.innerHTML = `<b>${p.nombre}</b>${p.ubicacion}${p.caudal ? `<span class="tip-num">${p.caudal} litros por segundo</span>` : ''}<small>Ubicación aproximada</small>`;
      tip.style.left = (812 + mx + 14) + 'px'; tip.style.top = (137 + my - 10) + 'px'; tip.style.opacity = 1;
      return;
    }
    const z = ev.target && ev.target.dataset ? ev.target.dataset.z : null;
    if (!navOn || !z || +getComputedStyle(ev.target).opacity < 0.5) return ocultaTip();
    const [mx, my] = d3.pointer(ev, svg);
    tip.innerHTML = `<b>El suelo baja</b><span class="tip-num">${RANGO[z]}</span>`;
    tip.style.left = (812 + mx + 14) + 'px'; tip.style.top = (137 + my - 10) + 'px'; tip.style.opacity = 1;
  }).on('pointerleave.tip', () => ocultaTip());
  function ocultaTip() { tip.style.opacity = 0; }

  /* Número: 0 → 39 cm/año, al ritmo de las zonas */
  const num = L.querySelector('.cifra06 .n'), cuenta = { v: 0 };
  const pinta = () => { num.textContent = Math.round(cuenta.v); };

  const q = s => L.querySelectorAll(s);
  gsap.set(L, { autoAlpha: 0 });
  // como en la 02f → 03: la columna de texto entra por abajo como un scroll; el mapa (igual al de la 05) se queda quieto
  const COL06 = '.titulo06, .lead06, .cifra06, .pista06, .fuente06', COL05 = '#p05 .titulo05b, #p05 .lead05, #p05 .cifra05, #p05 .pista05, #p05 .fuente05';
  gsap.set(q(COL06), { y: 960 });
  const COL06A = '.titulo06a, .lead06a, .cifra06a, .pie06a, .nota06a, .fuente06a';
  gsap.set(q(COL06A), { y: 960 });
  gsap.set(q('.pie06a, .nota06a'), { opacity: 0 });
  gsap.set(puntos, { opacity: 0, attr: { r: 0 } }); gsap.set(etqPozos, { opacity: 0 });
  const num06a = L.querySelector('.cifra06a .n'), cuenta06a = { v: 0 };
  const pinta06a = () => { num06a.textContent = Math.round(cuenta06a.v); };
  gsap.set(q('.pie06'), { opacity: 0, y: 12 });
  const mapbox = L.querySelector('.mapbox06'), velo = L.querySelector('.velo06');
  const fondo06 = document.createElement('div'); fondo06.className = 'fondo06'; fondo06.setAttribute('aria-hidden', 'true');
  mapbox.parentNode.insertBefore(fondo06, mapbox); gsap.set(fondo06, { opacity: 0 });                  // fondo liso para el alejamiento final
  gsap.set([mapbox, velo], { opacity: 0 });
  gsap.set(gRel, { opacity: 0.6 });                                // el relieve ya viene atenuado desde la 05
  gsap.set(zona, { opacity: 0 });
  const ley = L.querySelector('.ley06'), items = [...L.querySelectorAll('.ley06 li')];
  gsap.set(ley, { opacity: 0 }); gsap.set(items, { opacity: 0, x: -8, height: 0, paddingTop: 0 });   // la caja crece renglón por renglón

  function entrada() {
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      .set(L, { autoAlpha: 1 }, 0)                                                              // capa transparente: se ve la 05 debajo
      .fromTo(document.querySelectorAll(COL05), { y: 0 }, { y: -960, duration: 1.6, ease: 'none', immediateRender: false }, 0)   // el texto de la 05 sube (mientras el lago se seca)…
      .fromTo(q(COL06), { y: 960 }, { y: 0, duration: 1.6, ease: 'none', immediateRender: false }, 0)    // …y el de la 06 entra por abajo
      .fromTo(mapbox, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.inOut', immediateRender: false }, 2.4)   // mismo mapa: el cambio no se nota
      .fromTo(velo, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.inOut', immediateRender: false }, 2.4)
      .to(document.querySelectorAll('#p05 .neza05, #p05 .neza05-halo'), { opacity: 0, duration: 0.6, ease: 'power1.inOut' }, 2.4)   // el contorno de Neza de la 05 se va: si el lector mueve el mapa de la 06 ya no queda una silueta suelta debajo

      .to({}, { duration: 0.01, onComplete: () => nav(true), onReverseComplete: () => nav(false) }, 2.8)   // controles desde que aparece el mapa
      .addLabel('zonas', 3.0)
      .to(ley, { opacity: 1, duration: 0.4 }, 'zonas');                                    //    la caja de la leyenda
    const metas = [2, 10, 20, 30, 35];
    zona.forEach((z, i) => {
      tl.to(z, { opacity: 1, duration: 0.6, ease: 'power1.inOut' }, `zonas+=${i * 0.55}`)
        .to(items[i], { opacity: 1, x: 0, height: 20, paddingTop: 4, duration: 0.4 }, `zonas+=${i * 0.55}`)              //    y su renglón, al mismo tiempo que la zona
        .to(cuenta, { v: metas[i], duration: 0.55, ease: 'none', onUpdate: pinta }, `zonas+=${i * 0.55}`);
    });
    tl.to(cuenta, { v: 39, duration: 0.5, ease: 'power1.out', onUpdate: pinta }, `zonas+=${metas.length * 0.55}`)  // máximo registrado en Neza
      .to(q('.pie06'), { opacity: 1, y: 0, duration: 0.4 }, '+=0.1')
      .to(q('.pista06, .fuente06'), { opacity: 1, y: 0, duration: 0.4 }, '<0.15')
      .to({}, { duration: 0.8 });                                                                // pausa para leer
    // 06a · Tubería: el mapa se queda; el texto de la 06 sube y entra el de la 06a (como 02f → 03), aparecen los pozos y el contador llega a 52 % (grietas en techos o paredes)
    tl.addLabel('a06')
      .fromTo(q(COL06 + ', .pie06'), { y: 0 }, { y: -960, duration: 1.6, ease: 'none', immediateRender: false }, 'a06')
      .fromTo(q(COL06A), { y: 960 }, { y: 0, duration: 1.6, ease: 'none', immediateRender: false }, 'a06')
      .to(ley, { opacity: 0, duration: 0.5 }, 'a06+=0.4')                                         // la leyenda de hundimiento estorba aquí
      .to(puntos, { opacity: 1, attr: { r: 4.5 }, duration: 0.35, stagger: 0.08, ease: 'back.out(2)' }, 'a06+=0.8')
      .to(etqPozos, { opacity: 1, duration: 0.4, stagger: 0.05 }, 'a06+=1.4')
      .to(cuenta06a, { v: 52, duration: 1.2, ease: 'power2.out', onUpdate: pinta06a }, 'a06+=1.6')
      .to(q('.pie06a'), { opacity: 1, duration: 0.4 }, 'a06+=2.8')
      .to(q('.nota06a'), { opacity: 1, duration: 0.4 }, 'a06+=3.0')
      .to({}, { duration: 0.8 });                                                                // pausa para leer
    // al final, la cámara se aleja hasta la ZMVM completa: la 06b empieza en ese encuadre
    const zi = d3.interpolateZoom(aVista(d3.zoomIdentity), aVista(vistaFin())), pz = { t: 0 };
    tl.to(gPozos, { opacity: 0, duration: 0.4 })                                                  // los pozos se van antes de alejarse
      .to({}, { duration: 0.01, onStart: () => nav(false), onReverseComplete: () => nav(true) })
      .fromTo(fondo06, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'none', immediateRender: false })   // la 05 (con su Neza en grande) seguía debajo: se tapa antes de alejarse
      .fromTo(pz, { t: 0 }, { t: 1, duration: 1.6, ease: 'power2.inOut', immediateRender: false, onUpdate: () => setCam(deVista(zi(pz.t))) }, '<0.2');
    return tl;
  }
  window.HUELLAS_06 = { entrada, cam: () => T, vistaFin };                     // la 06b arranca con esta cámara
})();
