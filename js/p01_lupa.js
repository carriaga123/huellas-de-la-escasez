/* Huellas de la escasez · Prototipo Pantalla 01
   d3 dibuja (proyección + SVG), GSAP/ScrollTrigger anima con el scroll. */
gsap.registerPlugin(ScrollTrigger);
const D = window.HUELLAS_P01;
const MAP = { x: 812, y: 93, w: 708, h: 773 };   // posición del mapa en el lienzo 1600×960
const LUPA = { x: 812, y: 704, s: 196 };

/* ---------- Escala del lienzo 1600×960 al viewport ---------- */
const frame = document.querySelector('[data-frame]');
function fit() {
  const s = Math.min(innerWidth / 1600, innerHeight / 960);
  frame.style.setProperty('--s', s);
}
fit(); addEventListener('resize', () => { fit(); ScrollTrigger.refresh(); });

/* ---------- Geometría ---------- */
// d3 espera anillos en sentido horario; QGIS exporta antihorario (RFC 7946). Se invierten si hace falta.
function rewind(f) {
  const fix = g => {
    if (g.type === 'GeometryCollection') g.geometries.forEach(fix);
    else if (g.type === 'Polygon') { if (d3.geoArea(g) > 2 * Math.PI) g.coordinates.forEach(r => r.reverse()); }
    else if (g.type === 'MultiPolygon') g.coordinates.forEach(p => { const t = { type: 'Polygon', coordinates: p }; if (d3.geoArea(t) > 2 * Math.PI) p.forEach(r => r.reverse()); });
  };
  fix(f.geometry); return f;
}
D.municipios.features.forEach(rewind);
D.manzanas.features.forEach(rewind);
rewind(D.cuadro);
const neza = D.municipios.features.find(f => f.properties.CVEGEO === '15058');

// Proyección cónica conforme de Lambert (equivalente visual a EPSG:6372)
const proj = d3.geoConicConformal().parallels([17.5, 29.5]).rotate([102, 0])
  .fitExtent([[30, 30], [MAP.w - 30, MAP.h - 30]], neza);
const path = d3.geoPath(proj);

/* ---------- Mapa ---------- */
const svg = d3.select('#mapa');
svg.append('g').selectAll('path').data(D.municipios.features.filter(f => f !== neza))
  .join('path').attr('class', 'contexto').attr('d', path);
const nezaPath = svg.append('path').attr('class', 'neza').attr('d', path(neza));

const pts = D.puntos.map(([lon, lat, nombre, colonia, personal, alta]) => {
  const [x, y] = proj([lon, lat]); return { x, y, lon, lat, nombre, colonia, personal, alta };
});
pts.sort((a, b) => a.y - b.y);                       // caen de norte a sur
const aros = svg.append('g').selectAll('circle').data(pts).join('circle')
  .attr('class', 'aro').attr('cx', d => d.x).attr('cy', d => d.y).attr('r', 2.5);

/* ---------- Cuadro del km² más denso ---------- */
const sqB = path.bounds(D.cuadro);                     // [[x0,y0],[x1,y1]] en coords del mapa
const SQ = { x: MAP.x + sqB[0][0], y: MAP.y + sqB[0][1], w: sqB[1][0] - sqB[0][0], h: sqB[1][1] - sqB[0][1] };
const inSq = d => d3.geoContains(D.cuadro, [d.lon, d.lat]);
document.getElementById('nSq').textContent = D.cuadro.properties.n;
document.querySelector('#lupaLabel span').textContent = D.cuadro.properties.n;

/* ---------- Esquineros + codos (capa superior, coords del lienzo) ---------- */
const over = d3.select('#over');
const esq = over.append('path').attr('class', 'esq').attr('opacity', 0);
function esquineros(r, c = 14) {
  const { x, y, w, h } = r; c = Math.min(c, w / 3, h / 3);
  return `M${x} ${y + c}V${y}H${x + c} M${x + w - c} ${y}H${x + w}V${y + c} M${x} ${y + h - c}V${y + h}H${x + c} M${x + w - c} ${y + h}H${x + w}V${y + h - c}`;
}
// el visor empieza abarcando todo Neza y se cierra sobre el km²
const nb = path.bounds(neza);
const box = { x: MAP.x + nb[0][0] - 12, y: MAP.y + nb[0][1] - 12, w: nb[1][0] - nb[0][0] + 24, h: nb[1][1] - nb[0][1] + 24 };
const drawEsq = () => esq.attr('d', esquineros(box));
drawEsq();

// codo cuadro → lupa
const lupaEsq = over.append('path').attr('class', 'esq').attr('opacity', 0)
  .attr('d', esquineros({ x: LUPA.x - 8, y: LUPA.y - 8, w: LUPA.s + 16, h: LUPA.s + 16 }, 16));
const link = over.append('path').attr('class', 'codo')
  .attr('d', `M${SQ.x} ${SQ.y + SQ.h}V${LUPA.y - 8}H${LUPA.x + LUPA.s + 8}`);
const linkLen = link.node().getTotalLength();
link.attr('stroke-dasharray', linkLen).attr('stroke-dashoffset', linkLen);

// codo-leyenda "cada aro, una purificadora", anclado en un punto real del norte
const ancla = pts[Math.floor(pts.length * 0.06)];
const ax = MAP.x + ancla.x, ay = MAP.y + ancla.y;
const leyenda = over.append('g').attr('opacity', 0);
leyenda.append('path').attr('class', 'codo').attr('d', `M${ax} ${ay}V${ay - 52}H${ax + 70}`);
leyenda.append('circle').attr('cx', ax).attr('cy', ay).attr('r', 3).attr('fill', 'var(--tinta)');
leyenda.append('text').attr('class', 'codo-txt').attr('x', ax + 80).attr('y', ay - 48).text('Cada aro, una purificadora');

/* ---------- Lupa ×4 con manzanas ---------- */
const lp = d3.geoConicConformal().parallels([17.5, 29.5]).rotate([102, 0])
  .fitExtent([[0, 0], [LUPA.s, LUPA.s]], D.cuadro);
const lpath = d3.geoPath(lp);
const lupa = d3.select('#lupa');
lupa.append('g').selectAll('path').data(D.manzanas.features).join('path').attr('class', 'manzana').attr('d', lpath);
const lupaPts = pts.filter(d => { const [x, y] = lp([d.lon, d.lat]); d.lx = x; d.ly = y; return x > -8 && x < LUPA.s + 8 && y > -8 && y < LUPA.s + 8; });
lupa.append('g').selectAll('circle').data(lupaPts).join('circle')
  .attr('class', 'aro').attr('cx', d => d.lx).attr('cy', d => d.ly).attr('r', 6).attr('stroke-width', 2.25);

/* ---------- Tooltip (Delaunay: busca el aro más cercano, rápido con 828 puntos) ---------- */
const tip = document.getElementById('tip');
const del = d3.Delaunay.from(pts, d => d.x, d => d.y);
let activo = null;
svg.on('pointermove', ev => {
  if (+svg.attr('data-ready') !== 1) return;
  const [mx, my] = d3.pointer(ev, svg.node());
  const d = pts[del.find(mx, my)];
  if (Math.hypot(d.x - mx, d.y - my) > 10) return hide();
  if (activo !== d) { aros.classed('on', p => p === d); activo = d; }
  tip.innerHTML = `<b>${d.nombre}</b>${d.colonia ? d.colonia + '<br>' : ''}<small>${d.personal} · alta ${d.alta}</small>`;
  tip.style.left = (MAP.x + d.x + 14) + 'px';
  tip.style.top = (MAP.y + d.y - 10) + 'px';
  tip.style.opacity = 1;
}).on('pointerleave', hide);
function hide() { tip.style.opacity = 0; aros.classed('on', false); activo = null; }

/* ---------- Animación con scroll ---------- */
const nLen = nezaPath.node().getTotalLength();
nezaPath.attr('stroke-dasharray', nLen).attr('stroke-dashoffset', nLen);
gsap.set(aros.nodes(), { scale: 0, transformOrigin: '50% 50%', y: -14, opacity: 0 });
gsap.set('[data-step]', { opacity: 0, y: 12 });
const contador = { v: 0 }, n828 = document.getElementById('n828');

const tl = gsap.timeline({
  defaults: { ease: 'power2.out' },
  scrollTrigger: { trigger: '#p01', start: 'top top', end: '+=3600', pin: true, scrub: 0.6,
    onUpdate: s => svg.attr('data-ready', s.progress > 0.35 ? 1 : 0) }
});
tl.to(nezaPath.node(), { attr: { 'stroke-dashoffset': 0 }, duration: 1.2, ease: 'none' })        // 1. se traza Neza
  .to('[data-step="cifra1"]', { opacity: 1, y: 0, duration: 0.4 }, '<0.6')
  .to(aros.nodes(), { scale: 1, y: 0, opacity: 1, duration: 0.5, stagger: { amount: 2.4 } }, '<')  // 2. caen los aros
  .to(contador, { v: 828, duration: 2.9, ease: 'none', onUpdate: () => n828.textContent = Math.round(contador.v).toLocaleString('es-MX') }, '<')
  .to(leyenda.node(), { opacity: 1, duration: 0.4 })
  .to('[data-step="cifra2"]', { opacity: 1, y: 0, duration: 0.5 }, '+=0.3')                       // 3. segunda cifra
  .to(esq.node(), { opacity: 1, duration: 0.3 }, '+=0.2')                                          // 4. visor sobre Neza…
  .to(box, { ...SQ, duration: 1.2, ease: 'power3.inOut', onUpdate: drawEsq })                      //    …y se cierra al km²
  .to(aros.filter(d => !inSq(d)).nodes(), { opacity: 0.25, duration: 0.6 }, '<0.4')
  .to(leyenda.node(), { opacity: 0, duration: 0.4 }, '<')
  .to(link.node(), { attr: { 'stroke-dashoffset': 0 }, duration: 0.5, ease: 'none' })               // 5. codo a la lupa
  .to(['#lupa', lupaEsq.node(), '#lupaLabel'], { opacity: 1, duration: 0.5 })
  .from('#lupa .aro', { scale: 0, transformOrigin: '50% 50%', stagger: 0.02, duration: 0.3 }, '<')
  .to({}, { duration: 0.6 });                                                                      // respiro al final

// Movimiento reducido: mostrar el estado final sin animar
if (matchMedia('(prefers-reduced-motion: reduce)').matches) { tl.scrollTrigger.kill(); tl.progress(1); svg.attr('data-ready', 1); }
