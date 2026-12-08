/* Huellas de la escasez · Pantalla 11 · Cierre: "Todo en el mismo lugar" (Figma 84:39)
   Llega desde la 10: allá la cámara se aleja a la ZMVM y el mapa queda en blanco (HUELLAS_10.salida()).
   Aquí se actualiza el texto y aparece el mapa en blanco con un panel de capas a la izquierda para prenderlas
   y apagarlas: purificadoras (un punto por negocio), lago hacia 1519, hundimientos, acuíferos y SCALL.
   El orden de dibujo no cambia. Arrastrar mueve el mapa, ⌘/Ctrl + rueda hace zoom; botones +, −, Neza y ZMVM.
   Todo va en la Mercator de la 06 (data/p06.js): la 05 y la malla de la P01 se reproyectan aquí,
   el kernel de SCALL viene ya reproyectado en data/p11.js. */
(() => {
  const L = document.getElementById('p11');
  const D6 = window.HUELLAS_P06_DATOS, D6B = window.HUELLAS_P06B_DATOS, D5 = window.HUELLAS_P05_DATOS,
        D11 = window.HUELLAS_P11_DATOS;
  if (!L || !D6 || !D6B || !D5 || !D11 || !window.HUELLAS_P01) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);

  const NS = 'http://www.w3.org/2000/svg', svg = L.querySelector('.mapa11'), W = 880, H = 800;
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const proj = d3.geoMercator().scale(D6.escala).translate(D6.traslado);

  const cam = el('g', { class: 'cam11' }, svg);
  const capa = id => el('g', { class: 'capa11', 'data-capa': id }, cam);
  // orden de dibujo fijo (de abajo hacia arriba)
  const gBiv = capa('bivariado');                                     // debajo de todo: es un mapa de relleno
  const gAcu = capa('acuiferos'), gLago = capa('lago'), gHund = capa('hundimientos'), gScall = capa('scall'), gPur = capa('purificadoras');
  const gBase = el('g', { class: 'base11' }, cam);

  /* Bivariado de la 02f (densidad × purificadoras por 10 mil hab., por AGEB). Sus trazos vienen en la proyección
     de la 02f: misma Mercator con otra escala y traslado (ajuste por el contorno de Neza, error < 1 unidad) */
  const D2 = window.HUELLAS_P02F_DATOS;
  const BIV = {}; let bivActiva = null;
  if (D2) {
    const COL2 = { 11: '#dfe3e8', 12: '#b7bfdb', 13: '#315db8', 21: '#e0c598', 22: '#cdb8bb', 23: '#71498d', 31: '#c99a43', 32: '#a76c2c', 33: '#9b2219' };
    const gB = el('g', { transform: 'matrix(5.04071,0,0,5.03856,-1725.560,-2063.149)' }, gBiv);
    if (D2.sinDato) el('path', { d: D2.sinDato, class: 'biv11-sin' }, gB);
    for (const c in D2.clases) BIV[c] = el('path', { d: D2.clases[c], fill: COL2[c], stroke: COL2[c], 'stroke-width': 0.15, 'data-c': c }, gB);
    /* Leyenda interactiva (como la 02f): un clic deja sólo esa clase; otro clic en la misma, todas */
    L.querySelectorAll('.ley11biv-caja [data-c]').forEach(b => {
      b.style.background = COL2[b.dataset.c];
      b.addEventListener('click', () => {
        bivActiva = bivActiva === b.dataset.c ? null : b.dataset.c;
        for (const k in BIV) gsap.to(BIV[k], { opacity: !bivActiva || k === bivActiva ? 1 : 0.06, duration: 0.35 });
        L.querySelectorAll('.ley11biv-caja [data-c]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.c === bivActiva)));
      });
    });
  }
  /* Acuíferos: misma rampa que la 06b, translúcidos y con borde punteado */
  const colorAcu = b => b >= 20 ? '#1f5fbf' : b > 0 ? '#a9c4ea' : b > -10 ? '#dfe3e8' : b > -100 ? '#bcc3cc' : b > -300 ? '#949ca8' : '#68707c';
  const fmt = b => (b > 0 ? '+' : b < 0 ? '−' : '') + Math.abs(Math.round(b));
  const ACU = D6B.acuiferos.map((a, i) => {
    const d = a.polys.map(p => p.map(r => 'M' + r.join('L') + 'Z').join('')).join('');
    const c = colorAcu(a.balance);
    el('path', { d, class: 'acu11', fill: c, stroke: c, 'data-i': i }, gAcu);
    return a;
  });
  /* Lago hacia 1519: de la Mercator de la 05 a la de la 06 (misma proyección, otra escala y traslado) */
  const r56 = D6.escala / D5.escala;
  el('path', { d: D5.lago, class: 'lago11', transform: `matrix(${r56},0,0,${r56},${D6.traslado[0] - r56 * D5.traslado[0]},${D6.traslado[1] - r56 * D5.traslado[1]})` }, gLago);
  /* Hundimientos: 10 · 20 · 30+ cm/año */
  [['10', '#a3abb6'], ['20', '#737c89'], ['30', '#454c57']].forEach(([u, c]) => el('path', { d: D6.zonas[u], class: 'hund11', fill: c }, gHund));
  // contorno del área que estudió INEGI: fuera de él no hay medición (no quiere decir que no haya hundimiento)
  if (D11.hund_cobertura) el('path', { d: D11.hund_cobertura, class: 'cob11' }, gHund);
  /* SCALL: kernel de densidad (QGIS) */
  D11.scall.forEach(k => el('path', { d: k.d, fill: k.c, 'fill-rule': 'evenodd', class: 'scall11' }, gScall));
  /* Purificadoras: un punto por negocio (DENUE 05/2026), como las gotas de la P01. Un solo trazo de segmentos
     de largo 0 con punta redonda y grosor que no escala: los puntos miden lo mismo con cualquier zoom. */
  const PUR = window.HUELLAS_P01.puntos.map(([lon, lat, , nombre, colonia]) => { const [x, y] = proj([lon, lat]); return { x, y, nombre, colonia }; });
  el('path', { d: PUR.map(p => `M${p.x.toFixed(1)},${p.y.toFixed(1)}h0`).join(''), class: 'pur11' }, gPur);
  const qt = d3.quadtree(PUR, p => p.x, p => p.y);
  /* Base: municipios, contorno de la ZMVM y Neza */
  el('path', { d: D6.municipios, class: 'mun11' }, gBase);
  el('path', { d: D6B.zmvm, class: 'zmvm11' }, gBase);
  el('path', { d: D6.neza, class: 'neza11-halo' }, gBase);
  /* Municipio para comparar con Neza: mismo borde que Neza (se dibuja debajo) */
  const gp = d3.geoPath(proj);
  const MUN = window.HUELLAS_P01.municipios.features.filter(f => f.properties.mun !== 'Nezahualcóyotl')
    .sort((a, b) => a.properties.mun.localeCompare(b.properties.mun, 'es'));
  const compHalo = el('path', { class: 'neza11-halo' }, gBase), compP = el('path', { class: 'neza11' }, gBase);
  const nezaP = el('path', { d: D6.neza, class: 'neza11' }, gBase);

  /* Etiquetas (en pantalla, no escalan con el zoom) */
  const gEtq = el('g', { class: 'etq11' }, svg);
  const etq = (txt, sub, cls) => { const t = el('text', { class: 'etq11-t ' + cls }, gEtq); el('tspan', { x: 0, dy: 0 }, t).textContent = txt; if (sub) el('tspan', { x: 0, dy: 14 }, t).textContent = sub; return t; };
  const etqAcu = ACU.map(a => ({ t: etq(a.nombre.toUpperCase(), `${fmt(a.balance)} millones de m³/año`, 'acu'), p: a.cen }));
  let etqLago = null, etqNeza = null, nb = null;
  const etqComp = { t: etq('', null, 'neza'), p: [0, 0] }; etqComp.t.style.display = 'none';
  const selComp = L.querySelector('.comp11 select');
  MUN.forEach((f, i) => { const o = document.createElement('option'); o.value = i; o.textContent = f.properties.mun; selComp.appendChild(o); });
  selComp.addEventListener('change', () => {
    const f = MUN[selComp.value];
    if (!f) { compHalo.removeAttribute('d'); compP.removeAttribute('d'); etqComp.t.style.display = 'none';
      if (etqNeza && nb) { etqNeza.p = [nb.x + nb.width + 6, nb.y + nb.height * 0.55]; etqNeza.t.style.textAnchor = ''; } render(); return; }
    const d = gp(f); compHalo.setAttribute('d', d); compP.setAttribute('d', d);
    const cb = compP.getBBox(), x0 = cb.x, x1 = cb.x + cb.width, ym = cb.y + cb.height / 2;
    etqComp.t.firstChild.textContent = f.properties.mun.toUpperCase();
    const nbb = nezaP.getBBox(), izq = x0 + cb.width / 2 < nbb.x + nbb.width / 2;   // cada etiqueta va del lado de afuera
    etqComp.p = izq ? [x0 - 6, ym] : [x1 + 6, ym];
    etqComp.t.style.textAnchor = izq ? 'end' : 'start'; etqComp.t.style.display = '';
    if (etqNeza) { etqNeza.p = izq ? [nbb.x + nbb.width + 6, nbb.y + nbb.height * 0.55] : [nbb.x - 6, nbb.y + nbb.height * 0.55]; etqNeza.t.style.textAnchor = izq ? 'start' : 'end'; }
    render();
  });
  const etqCob = D11.hund_cobertura_etq ? { t: etq('ZONA ESTUDIADA POR INEGI (2022)', null, 'cob'), p: D11.hund_cobertura_etq } : null;
  if (etqCob) etqCob.t.setAttribute('text-anchor', 'start');

  /* Cámara */
  let T = d3.zoomIdentity, base = d3.zoomIdentity, vNeza = d3.zoomIdentity;
  function encuadres() {
    const bz = svg.querySelector('.zmvm11').getBBox();
    const kz = Math.min(W / bz.width, H / bz.height) * 1.02;
    base = d3.zoomIdentity.translate(W / 2 - kz * (bz.x + bz.width / 2), H / 2 - kz * (bz.y + bz.height / 2)).scale(kz);
    nb = nezaP.getBBox();
    const kn = Math.min(W / nb.width, H / nb.height) * 0.55;
    vNeza = d3.zoomIdentity.translate(W / 2 - kn * (nb.x + nb.width / 2), H / 2 - kn * (nb.y + nb.height / 2)).scale(kn);
    const bl = svg.querySelector('.lago11').getBBox();             // en coordenadas de la 05
    etqLago = { t: etq('LAGO HACIA 1519', null, 'lago'), p: [r56 * (bl.x + bl.width * 0.42) + D6.traslado[0] - r56 * D5.traslado[0], r56 * (bl.y + bl.height * 0.18) + D6.traslado[1] - r56 * D5.traslado[1]] };
    etqNeza = { t: etq('NEZA', null, 'neza'), p: [nb.x + nb.width + 6, nb.y + nb.height * 0.55] };
    etqNeza.t.setAttribute('text-anchor', 'start');
  }
  const escala = L.querySelector('.escala11'), escalaBar = escala.querySelector('i'), escalaTxt = escala.querySelector('span');
  const M_POR_U = 6378137 * Math.cos(19.4 * Math.PI / 180) / D6.escala;   // metros por unidad del mapa
  function render() {
    cam.setAttribute('transform', T.toString());
    const pos = (o, dx = 0, dy = 0) => { const [x, y] = T.apply(o.p); o.t.setAttribute('transform', `translate(${(x + dx).toFixed(1)},${(y + dy).toFixed(1)})`); };
    etqAcu.forEach(o => pos(o)); if (etqLago) pos(etqLago); if (etqNeza) pos(etqNeza); if (etqComp.t.style.display !== 'none') pos(etqComp); if (etqCob) pos(etqCob, 6, 14);
    // escala gráfica: 1, 2, 5, 10, 20 km… la más cercana a ~70 px
    const mpx = M_POR_U / T.k, objetivo = 70 * mpx;
    const paso = [1, 2, 5, 10, 20, 50].map(k => k * 1000).reduce((a, b) => Math.abs(b - objetivo) < Math.abs(a - objetivo) ? b : a);
    escalaBar.style.width = (paso / mpx).toFixed(1) + 'px'; escalaTxt.textContent = `${paso / 1000} km`;
  }
  const zoom = d3.zoom().scaleExtent([0.1, 40])
    .filter(e => e.type === 'wheel' ? (e.ctrlKey || e.metaKey) : (!e.button && e.type !== 'dblclick'))
    .on('zoom', e => { T = e.transform; render(); });
  const sel = d3.select(svg).call(zoom);
  L.querySelectorAll('.zoomui11 button').forEach(b => b.addEventListener('click', () => {
    const z = b.dataset.z, t = sel.transition().duration(750);
    if (z === 'in') zoom.scaleBy(t, 1.6); else if (z === 'out') zoom.scaleBy(t, 1 / 1.6);
    else zoom.transform(t, z === 'neza' ? vNeza : base);
  }));

  /* Panel de capas: interruptores (el mapa empieza en blanco) */
  const estado = {};
  const pintaCapa = id => {
    const on = !!estado[id];
    svg.querySelector(`.capa11[data-capa="${id}"]`).classList.toggle('on', on);
    if (id === 'acuiferos') etqAcu.forEach(o => o.t.classList.toggle('on', on));
    if (id === 'lago' && etqLago) etqLago.t.classList.toggle('on', on);
    if (id === 'hundimientos' && etqCob) etqCob.t.classList.toggle('on', on);
    if (id === 'bivariado') { const ly = L.querySelector('.ley11biv'); if (ly) ly.classList.toggle('on', on); }
  };
  L.querySelectorAll('.capas11 [role="switch"]').forEach(b => {
    const id = b.dataset.capa; estado[id] = b.getAttribute('aria-checked') === 'true';
    b.addEventListener('click', () => { estado[id] = !estado[id]; b.setAttribute('aria-checked', estado[id]); pintaCapa(id); ocultaTip(); });
  });

  /* Tooltip: purificadora (nombre y colonia) o acuífero (balance) */
  const tip = L.querySelector('#tip11');
  svg.addEventListener('pointermove', ev => {
    const [mx, my] = d3.pointer(ev, svg), [ux, uy] = T.invert([mx, my]);
    let html = null;
    if (estado.purificadoras) {
      const p = qt.find(ux, uy, 6 / T.k);                          // a 6 px o menos del cursor
      if (p) html = `<b>${p.nombre}</b><small>${p.colonia || ''}</small>`;
    }
    if (!html && estado.acuiferos && ev.target.classList.contains('acu11')) {
      const a = ACU[+ev.target.dataset.i];
      html = `<b>${a.nombre}</b><span class="tip-num">${fmt(a.balance)} millones de m³/año</span><small>Recarga ${a.recarga} · concesionado ${a.extraccion} millones de m³/año</small>`;
    }
    if (!html) return ocultaTip();
    tip.innerHTML = html; tip.style.left = (640 + mx + 14) + 'px'; tip.style.top = (80 + my - 10) + 'px'; tip.style.opacity = 1;
  });
  svg.addEventListener('pointerleave', ocultaTip);
  function ocultaTip() { tip.style.opacity = 0; }

  const q = s => L.querySelectorAll(s);
  gsap.set(L, { autoAlpha: 0 });
  gsap.set(q('.titulo11, .lead11, .instruccion11, .capas11, .comp11, .fuente11'), { opacity: 0, y: 16 });
  gsap.set(q('.zoomui11, .escala11'), { opacity: 0 });
  let listo = false;
  function prepara() {                                              // getBBox necesita la capa en el documento con caja
    if (listo) return; listo = true;
    encuadres(); T = base; sel.call(zoom.transform, base);
    Object.keys(estado).forEach(pintaCapa);
  }

  prepara();

  function entrada() {
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      .set(L, { autoAlpha: 1 }, 0)
      .fromTo(L, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power1.inOut', immediateRender: false }, 0)   // aparece el mapa en blanco
      .to(q('.titulo11'), { opacity: 1, y: 0, duration: 0.6 }, 0.4)
      .to(q('.lead11'), { opacity: 1, y: 0, duration: 0.6 }, 0.7)
      .to(q('.instruccion11'), { opacity: 1, y: 0, duration: 0.5 }, 1.1)
      .to(q('.capas11'), { opacity: 1, y: 0, duration: 0.6 }, 1.4)
      .to(q('.comp11'), { opacity: 1, y: 0, duration: 0.5 }, 1.6)
      .to(q('.zoomui11, .escala11'), { opacity: 1, duration: 0.4 }, 1.6)
      .to(q('.fuente11'), { opacity: 1, y: 0, duration: 0.4 }, 1.8)
      .to({}, { duration: 1.5 });
    return tl;
  }
  window.HUELLAS_11 = { entrada };
})();
