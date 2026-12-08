/* Huellas de la escasez · Pantalla 01 · de la ZMVM a Neza
   - d3: proyección, municipios (SVG) y cámara (d3.zoom)
   - canvas: los 9,293 puntos (rápido al hacer zoom)
   - GSAP/ScrollTrigger: el scroll mueve la cámara y los textos
   - Al terminar la secuencia se activan los controles de zoom/navegación */
gsap.registerPlugin(ScrollTrigger);
const D = window.HUELLAS_P01;
// colores leídos de tokens.css (los mismos que las variables de Figma)
const css = getComputedStyle(document.documentElement);
const hex2rgb = h => { h = h.trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(','); };
const C_DATO = hex2rgb(css.getPropertyValue('--dato-principal'));
const C_MEDIA = hex2rgb(css.getPropertyValue('--texto-tinta-media'));
const C_FUERTE = css.getPropertyValue('--fondo-fuerte').trim();
const OPACIDAD_GOTA = 0.75;
const W = 708, H = 773, PAD = 24;
const NEZA = '15058';

/* ---------- Lienzo 1600×960 escalado ---------- */
const frame = document.querySelector('#p01 > [data-frame]');
// Escala el lienzo para llenar el alto de la ventana (o el ancho, si la ventana es más angosta que 5:3).
// El fondo de la página es el mismo #eceff3 que el lienzo, así que las franjas laterales no se notan.
const fit = () => {
  const h = window.visualViewport ? visualViewport.height : innerHeight;
  frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
};
fit(); addEventListener('resize', () => { fit(); ScrollTrigger.refresh(); });

/* ---------- Geometría ---------- */
function rewind(f) {   // d3 espera anillos en sentido horario; los GeoJSON de QGIS vienen al revés
  const fix = g => {
    if (!g) return;
    if (g.type === 'GeometryCollection') g.geometries.forEach(fix);
    else if (g.type === 'Polygon') { if (d3.geoArea(g) > 2 * Math.PI) g.coordinates.forEach(r => r.reverse()); }
    else if (g.type === 'MultiPolygon') g.coordinates.forEach(p => { if (d3.geoArea({ type: 'Polygon', coordinates: p }) > 2 * Math.PI) p.forEach(r => r.reverse()); });
  };
  fix(f.geometry); return f;
}
D.municipios.features.forEach(rewind);
const neza = D.municipios.features.find(f => f.properties.cve === NEZA);
const iNeza = D.cves.indexOf(NEZA);

// Mercator web (EPSG:3857) para que coincida con las teselas del mapa base.
// A la escala de la ZMVM la diferencia con la cónica de Lambert (EPSG:6372) es de ~1° de giro.
const proj = d3.geoMercator()
  .fitExtent([[PAD, PAD], [W - PAD, H - PAD]], D.municipios);
const path = d3.geoPath(proj);

const pts = D.puntos.map(([lon, lat, im, nombre, colonia]) => {
  const [x, y] = proj([lon, lat]);
  return { x, y, lon, lat, neza: im === iNeza, mun: D.mun[im], nombre, colonia, ord: Math.random() };
});
pts.sort((a, b) => a.ord - b.ord);                       // orden de aparición

/* ---------- Mallas hexagonales (500 m = capa hex500_purif_densidad_zmvm; 250 y 125 m, misma orientación) ---------- */
const HX = window.HUELLAS_HEX.niveles;
const R_TIERRA = 6378137;
const cls = n => n === 1 ? 0 : n === 2 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : 4;   // 1 · 2 · 3–4 · 5–6 · 7+
const COLS_INT = [1, 2, 3, 4, 5].map((i, k) => css.getPropertyValue(`--intensidad-${i}`).trim() || ['#a9c4ea', '#f0b77a', '#e07a2a', '#c8442b', '#8e1b1b'][k]);
const C_HUNDIDA = css.getPropertyValue('--fondo-hundida').trim() || '#eceff3';
const mallas = {};
for (const m of ['500', '250', '125']) {
  mallas[m] = HX[m].hex.map(([lon, lat, n]) => {
    const [x, y] = proj([lon, lat]);
    const r = HX[m].s * proj.scale() / R_TIERRA / Math.cos(lat * Math.PI / 180);   // radio (centro→vértice) en px del mapa
    return { x, y, r, n, c: cls(n) };
  });
}
// Nivel de detalle según el zoom: 500 m → 250 m → 125 m → gotas (cada purificadora)
const NIVELES = ['500', '250', '125', 'gotas'];
const UMBRALES = [2.2, 3.8, 5.6];                         // k donde cambia de nivel (vista ZMVM = 1, Neza ≈ 8)
function pesosNivel(k) {
  const w = [0, 0, 0, 0];
  let i = 0; while (i < UMBRALES.length && k >= UMBRALES[i] * 1.15) i++;
  if (i < UMBRALES.length && k > UMBRALES[i] / 1.15) {     // en la franja de transición: mezcla dos niveles
    const t = (Math.log(k) - Math.log(UMBRALES[i] / 1.15)) / (2 * Math.log(1.15));
    const s = t * t * (3 - 2 * t); w[i] = 1 - s; w[i + 1] = s;
  } else w[i] = 1;
  return w;
}
const pesoGotas = () => (1 - S.hex) + S.hex * pesosNivel(T.k)[3];
const SEXTO = [0, 1, 2, 3, 4, 5].map(i => [(Math.cos((60 * i - 90) * Math.PI / 180)), Math.sin((60 * i - 90) * Math.PI / 180)]);
function hexPath(c, h, esc) {
  const r = h.r * esc;
  c.moveTo(h.x + r * SEXTO[0][0], h.y + r * SEXTO[0][1]);
  for (let i = 1; i < 6; i++) c.lineTo(h.x + r * SEXTO[i][0], h.y + r * SEXTO[i][1]);
  c.closePath();
}
function drawMalla(m, alfa, esc, k) {
  if (alfa < 0.01) return;
  ctx.globalAlpha = 0.9 * alfa;
  for (let c = 0; c < 5; c++) {
    ctx.beginPath();
    for (const h of mallas[m]) if (h.c === c) hexPath(ctx, h, esc * 1.015);   // +1.5 % evita rayitas entre celdas
    ctx.fillStyle = COLS_INT[c]; ctx.fill();
  }
  ctx.globalAlpha = 1;                                    // sin borde: los hexágonos se tocan
}
const legTit = document.getElementById('legTit'), legRow = document.getElementById('legRow');
let legNivel = '';
function leyenda(w) {
  const i = w.indexOf(Math.max(...w)), n = NIVELES[i];
  if (n === legNivel) return; legNivel = n;
  if (n === 'gotas') { legTit.textContent = 'Cada gota, una purificadora'; legRow.style.display = 'none'; }
  else { legTit.textContent = `Purificadoras por hexágono de ${n} m`; legRow.style.display = ''; }
}

/* ---------- Capas ---------- */
const base = d3.select('#base');
const teselas = base.append('g').attr('class', 'teselas'); // mapa base (no usa la cámara: se recalcula en cada zoom)
const cam = base.append('g');                            // todo lo que se mueve con la cámara
cam.selectAll('path').data(D.municipios.features).join('path')
  .attr('class', d => 'mun' + (d.properties.cve === NEZA ? ' neza' : '')).attr('d', path);
cam.select('.mun.neza').raise();
// capa superior (por encima de hexágonos y gotas): límites estatales + Neza con doble borde
const topSvg = d3.select('#top');
const camTop = topSvg.append('g');
topSvg.append('defs').append('clipPath').attr('id', 'fueraNeza').attr('clipPathUnits', 'userSpaceOnUse')
  .append('path').attr('clip-rule', 'evenodd').attr('d', `M-99999 -99999H99999V99999H-99999Z ${path(neza)}`);
const ESTADOS = window.HUELLAS_ESTADOS;
if (ESTADOS) { ESTADOS.features.forEach(rewind); camTop.selectAll('path.estado').data(ESTADOS.features).join('path').attr('class', 'estado').attr('d', path); }
camTop.append('path').attr('class', 'neza-halo').attr('d', path(neza)).attr('clip-path', 'url(#fueraNeza)');
camTop.append('path').attr('class', 'neza-borde').attr('d', path(neza));

const canvas = document.getElementById('puntos'), ctx = canvas.getContext('2d');
const DPR = canvas.width / W;
const over = d3.select('#over');                         // esquineros y codos (no se mueven con la cámara)

/* ---------- Estado visual que anima GSAP ---------- */
const S = { reveal: 0, dim: 0, hex: 0 };       // hex: 0 = gotas, 1 = malla hexagonal                        // % de puntos visibles · atenuar fuera de Neza
let T = d3.zoomIdentity;                                 // transformación actual de la cámara

/* Gotas: cada punto cae como gota, toca el suelo y deja una onda.
   q = avance local de cada gota (0 → 1) según S.reveal y su turno (d.ord). */
const SPAN = 0.12;                                        // fracción de la secuencia que dura cada gota
const CAIDA = 46;                                         // px de caída (en pantalla)
function gota(c, x, y, r) {                               // lágrima: punta arriba, panza abajo
  c.moveTo(x, y - 2.4 * r);
  c.bezierCurveTo(x + 0.4 * r, y - 1.3 * r, x + r, y - 0.6 * r, x + r, y);
  c.arc(x, y, r, 0, Math.PI);
  c.bezierCurveTo(x - r, y - 0.6 * r, x - 0.4 * r, y - 1.3 * r, x, y - 2.4 * r);
}
function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(DPR * T.k, 0, 0, DPR * T.k, DPR * T.x, DPR * T.y);
  const k = T.k;
  const w = pesosNivel(k);
  if (S.hex > 0) {                                        // mallas hexagonales (la de 500 m crece al aparecer)
    drawMalla('500', S.hex * w[0], 0.25 + 0.75 * S.hex, k);
    drawMalla('250', S.hex * w[1], 1, k);
    drawMalla('125', S.hex * w[2], 1, k);
    leyenda(w);
  }
  const aG = (1 - S.hex) + S.hex * w[3];                  // opacidad de las gotas
  if (aG < 0.01) { drawActivo(k); return; }
  ctx.globalAlpha = aG;
  // tamaño de la gota en pantalla: chica de lejos, más grande de cerca
  const r = Math.min(2.6, 1.1 + 0.35 * Math.log2(k)) / k;
  const t = S.reveal * (1 + SPAN);
  const cayendo = [], ondas = [];
  // Cada gota se pinta por separado con 75 % de opacidad: donde se enciman, el color se acumula (más oscuro = más purificadoras)
  for (const pass of [false, true]) {                    // primero el resto, luego Neza encima
    ctx.fillStyle = (pass || S.dim === 0) ? `rgba(${C_DATO},${OPACIDAD_GOTA})` : `rgba(${C_MEDIA},${(0.55 - 0.3 * S.dim).toFixed(3)})`;
    for (const d of pts) {
      if (d.neza !== pass) continue;
      const q = Math.min(1, Math.max(0, (t - d.ord) / SPAN));
      if (q <= 0) continue;
      if (q < 0.65) { cayendo.push([d, q / 0.65]); continue; }      // en el aire
      ctx.beginPath(); gota(ctx, d.x, d.y, r); ctx.fill();          // ya en el suelo
      if (q < 1) ondas.push([d, (q - 0.65) / 0.35]);
    }
  }
  if (cayendo.length) {                                   // gotas: aceleran al caer (gravedad)
    const gr = Math.min(2.6, 1.1 + 0.35 * Math.log2(k)) / k;
    ctx.fillStyle = `rgba(${C_DATO},${OPACIDAD_GOTA})`;
    for (const [d, u] of cayendo) { ctx.beginPath(); gota(ctx, d.x, d.y - (1 - u * u) * CAIDA / k, gr); ctx.fill(); }
  }
  for (const [d, u] of ondas) {                           // onda al tocar el suelo
    ctx.beginPath(); ctx.arc(d.x, d.y, (2 + 9 * u) / k, 0, 2 * Math.PI);
    ctx.lineWidth = 1 / k; ctx.strokeStyle = `rgba(${C_DATO},${0.6 * (1 - u)})`; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  drawActivo(k);
}
function drawActivo(k) {
  if (activo) { ctx.beginPath(); ctx.arc(activo.x, activo.y, 4.5 / k, 0, 2 * Math.PI); ctx.lineWidth = 2.5 / k; ctx.strokeStyle = C_FUERTE; ctx.stroke(); }
}
/* ---------- Mapa base MapTiler (teselas raster con d3-tile) ---------- */
const CFG = window.HUELLAS_CONFIG || {};
const conBase = !!CFG.maptilerKey && typeof d3.tile === 'function';
if (conBase) document.getElementById('atribucion').hidden = false;
const tile = conBase ? d3.tile().size([W, H]).tileSize(512).clampX(false) : null;
const urlTesela = (x, y, z) => `https://api.maptiler.com/maps/${CFG.maptilerEstilo || 'dataviz-light'}/${z}/${x}/${y}${devicePixelRatio > 1 ? '@2x' : ''}.png?key=${CFG.maptilerKey}`;
function drawTeselas() {
  if (!conBase) return;
  const tiles = tile.scale(proj.scale() * 2 * Math.PI * T.k).translate(T.apply(proj.translate()))();
  const [tx, ty] = tiles.translate, ts = tiles.scale;
  teselas.selectAll('image').data(tiles, d => d.join('/')).join('image')
    .attr('xlink:href', d => urlTesela(...d3.tileWrap(d)))
    .attr('x', d => (d[0] + tx) * ts).attr('y', d => (d[1] + ty) * ts)
    .attr('width', ts + 0.5).attr('height', ts + 0.5);   // +0.5 evita rayitas entre teselas
}
function setCam(t) { T = t; cam.attr('transform', t); camTop.attr('transform', t); drawTeselas(); draw(); }

/* ---------- Cámara: vistas ---------- */
function vista(feature, pad = 40) {
  const [[x0, y0], [x1, y1]] = path.bounds(feature);
  const k = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0));
  return d3.zoomIdentity.translate(W / 2 - k * (x0 + x1) / 2, H / 2 - k * (y0 + y1) / 2).scale(k);
}
const V_ZMVM = d3.zoomIdentity, V_NEZA = vista(neza, 36);

/* ---------- Navegación manual (d3.zoom) ---------- */
const zoom = d3.zoom().scaleExtent([1, 40]).translateExtent([[0, 0], [W, H]])
  .filter(ev => {                                         // la rueda sola sigue haciendo scroll de la página
    if (!navOn) return false;
    if (ev.type === 'wheel') return ev.ctrlKey || ev.metaKey;
    return !ev.button;
  })
  .on('zoom', ev => { setCam(ev.transform); if (ev.sourceEvent) esqOut(); });
base.call(zoom).on('dblclick.zoom', null);
let navOn = false;
function nav(on) {
  navOn = on;
  document.getElementById('zoomui').classList.toggle('on', on);
  document.getElementById('zoomhint').classList.toggle('on', on);
  base.classed('nav', on);
}
const ir = t => base.transition().duration(750).ease(d3.easeCubicInOut).call(zoom.transform, t);
document.getElementById('zoomui').addEventListener('click', e => {
  const z = e.target.closest('button')?.dataset.z; if (!z) return;
  if (z === 'in') base.transition().duration(300).call(zoom.scaleBy, 1.6);
  if (z === 'out') base.transition().duration(300).call(zoom.scaleBy, 1 / 1.6);
  if (z === 'neza') ir(V_NEZA);
  if (z === 'zmvm') ir(V_ZMVM);
  esqOut();
});

/* ---------- Esquineros (visor) y codo ---------- */
function esquineros({ x, y, w, h }, c = 16) {
  c = Math.min(c, w / 3, h / 3);
  return `M${x} ${y + c}V${y}H${x + c} M${x + w - c} ${y}H${x + w}V${y + c} M${x} ${y + h - c}V${y + h}H${x + c} M${x + w - c} ${y + h}H${x + w}V${y + h - c}`;
}
const nb = path.bounds(neza);
const visor = { x: nb[0][0] - 10, y: nb[0][1] - 10, w: nb[1][0] - nb[0][0] + 20, h: nb[1][1] - nb[0][1] + 20 };
const visorFin = { x: 14, y: 14, w: W - 28, h: H - 28 };   // al hacer zoom, el visor se abre al marco
const esq = over.append('path').attr('class', 'esq').attr('opacity', 0);
const drawEsq = () => esq.attr('d', esquineros(visor));
drawEsq();
const esqOut = () => gsap.to(esq.node(), { opacity: 0, duration: 0.3, overwrite: 'auto' });

const ax = visor.x + visor.w, ay = visor.y;               // codo "Nezahualcóyotl"
const codo = over.append('g').attr('opacity', 0);
codo.append('path').attr('class', 'codo').attr('d', `M${ax} ${ay}V${ay - 40}H${ax + 40}`);
codo.append('text').attr('class', 'codo-txt').attr('x', ax + 48).attr('y', ay - 36).text('Nezahualcóyotl');

/* ---------- Tooltip ---------- */
const tip = document.getElementById('tip');
const del = d3.Delaunay.from(pts, d => d.x, d => d.y);
let activo = null;
// Las purificadoras individuales sólo se consultan cuando el mapa muestra gotas (zoom cercano)
const fmtN = v => (v == null || isNaN(v)) ? '—' : v.toLocaleString('es-MX', { maximumFractionDigits: 1 });
const munPaths = cam.selectAll('path.mun');
let munActivo = null;
function setMun(f) {                                     // sombrea el municipio bajo el cursor
  if (f === munActivo) return;
  munActivo = f;
  munPaths.classed('on', d => d === f);
}
base.on('pointermove.tip', ev => {
  if (S.reveal < 1) return;
  const [mx, my] = d3.pointer(ev, base.node());
  const f = ev.target && ev.target.classList && ev.target.classList.contains('mun') ? ev.target.__data__ : null;
  setMun(f);
  // 1) ¿hay una gota cerca? → datos de la purificadora
  const [wx, wy] = T.invert([mx, my]);
  const d = pts[del.find(wx, wy)];
  const [sx, sy] = T.apply([d.x, d.y]);
  if (pesoGotas() > 0.5 && Math.hypot(sx - mx, sy - my) <= 9) {
    if (activo !== d) { activo = d; draw(); }
    tip.innerHTML = `<b>${d.nombre}</b>${d.colonia ? d.colonia + '<br>' : ''}<small>${d.mun}</small>` +
      (window.HUELLAS_MLY ? '<small class="tip-mly">Clic: así se ve la calle</small>' : '');
  } else if (f) {
    // 2) si no, datos del municipio o alcaldía
    if (activo) { activo = null; draw(); }
    const p = f.properties;
    tip.innerHTML = `<b>${p.mun}</b><span class="tip-num">${fmtN(p.n)}</span> purificadoras` +
      `<small>${fmtN(p.n / p.km2)} por km²</small>`;
  } else return hide();
  tip.style.left = (812 + mx + 14) + 'px'; tip.style.top = (93 + my - 10) + 'px'; tip.style.opacity = 1;
}).on('pointerleave.tip', hide)
  .on('click.mly', () => { if (activo && window.HUELLAS_MLY) HUELLAS_MLY.mostrar(activo); });   // piloto Mapillary
function hide() { tip.style.opacity = 0; setMun(null); if (activo) { activo = null; draw(); } }

/* ---------- Secuencia con scroll ---------- */
const fly = d3.interpolateZoom(                          // vuelo suave ZMVM → Neza (van Wijk)
  [W / 2, H / 2, W],
  [(W / 2 - V_NEZA.x) / V_NEZA.k, (H / 2 - V_NEZA.y) / V_NEZA.k, W / V_NEZA.k]);
const cam01 = { p: 0 };
const camFromP = () => {
  const [cx, cy, w] = fly(cam01.p), k = W / w;
  setCam(d3.zoomIdentity.translate(W / 2 - cx * k, H / 2 - cy * k).scale(k));
  base.property('__zoom', T);                            // sincroniza d3.zoom con la cámara del scroll
};

gsap.set('[data-step]', { opacity: 0, y: 12 });
/* ---------- Cifras tipo rodillo (máquina tragamonedas / tacómetro) ----------
   Cada dígito es una tira 0–9 que gira y se detiene en su valor; de izquierda a derecha
   cada columna da una vuelta más, así se detienen en cascada. */
function rodillo(el) {
  const txt = el.textContent.trim(); el.textContent = ''; el.classList.add('rodillo'); el.setAttribute('aria-label', txt);
  const tiras = [];
  let col = 0;
  for (const ch of txt) {
    if (!/\d/.test(ch)) { const s = document.createElement('span'); s.className = 'sep'; s.textContent = ch; el.appendChild(s); continue; }
    const vueltas = 1 + col++, d = +ch, total = vueltas * 10 + d + 1;   // dígitos en la tira
    const c = document.createElement('span'); c.className = 'col';
    const t = document.createElement('span'); t.className = 'tira';
    for (let i = 0; i < total; i++) { const s = document.createElement('span'); s.textContent = i % 10; t.appendChild(s); }
    c.appendChild(t); el.appendChild(c);
    tiras.push({ t, fin: -((total - 1) / total) * 100 });
  }
  return () => {                                          // devuelve la animación (para meterla en la timeline del scroll)
    const tl = gsap.timeline();
    tiras.forEach(({ t, fin }, i) => tl.fromTo(t, { yPercent: 0 }, { yPercent: fin, duration: 0.9 + 0.25 * i, ease: 'power3.out' }, 0));
    return tl;
  };
}
const giro = {};
document.querySelectorAll('[data-step] .t-cifra-xl').forEach(el => { const st = el.closest('[data-step]').dataset.step; if (st !== 'cifra0') giro[st] = rodillo(el); });

/* ---------- Contador tipo odómetro para 9,293: sube al ritmo exacto de las gotas que tocan el suelo ---------- */
function odometro(el, max) {
  const n = String(max).length; el.textContent = ''; el.classList.add('rodillo'); el.setAttribute('aria-label', max.toLocaleString('es-MX'));
  const cols = [];
  for (let p = n - 1; p >= 0; p--) {
    if (p === 2 && n > 3) { const s = document.createElement('span'); s.className = 'sep'; s.textContent = ','; el.appendChild(s); cols.push({ sep: s }); }
    const c = document.createElement('span'); c.className = 'col';
    const t = document.createElement('span'); t.className = 'tira';
    for (let i = 0; i <= 10; i++) { const s = document.createElement('span'); s.textContent = i % 10; t.appendChild(s); }   // 0…9,0 para dar la vuelta
    c.appendChild(t); el.appendChild(c); cols.push({ c, t, p });
  }
  return v => {
    for (const col of cols) {
      if (col.sep) { col.sep.style.display = v >= 1000 ? '' : 'none'; continue; }
      const u = 10 ** col.p, entero = Math.floor(v / u);
      let d = entero % 10;
      const resto = v - entero * u;                       // arrastre suave: la columna sube cuando la de la derecha pasa de 9 a 0
      if (col.p === 0) d = v % 10; else if (resto > u - 1) d += resto - (u - 1);
      col.c.style.display = (col.p > 0 && v < u) ? 'none' : '';   // sin ceros a la izquierda
      col.t.style.transform = `translateY(${-d / 11 * 100}%)`;
    }
  };
}
const elCont = document.querySelector('[data-step="cifra0"] .t-cifra-xl');
const contador = odometro(elCont, pts.length);
// cuántas gotas ya tocaron el suelo (misma regla que draw(): q ≥ 0.65)
const ords = pts.map(d => d.ord);                         // ya vienen ordenadas
function enSuelo() {
  const lim = S.reveal * (1 + SPAN) - 0.65 * SPAN;
  let lo = 0, hi = ords.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ords[m] <= lim) lo = m + 1; else hi = m; }
  return S.reveal >= 1 ? pts.length : lo;
}
contador(0);

drawTeselas(); draw();

// Portada (p00.js): su contorno de Neza es este mismo; la salida de la portada va al inicio de esta timeline
const salidaPortada = window.HUELLAS_PORTADA ? HUELLAS_PORTADA.conectar({
  d: path(neza), b: path.bounds(neza),
  otros: D.municipios.features.filter(f => f !== neza).map(path).join(' '),   // el resto de la ZMVM, tenue
  destino: () => {                                                   // Neza de la P01 en el lienzo: esquina del mapa (812, 93, styles.css) + cámara
    const M = camTop.select('.neza-borde').node().getCTM();
    return { o: [812 + M.e, 93 + M.f], m: M.a };
  },
  inicio: () => { const st = tl.scrollTrigger; return st.start + (st.end - st.start) * (tl.labels.p01 / tl.duration()); },
}) : null;

const tl = gsap.timeline({
  defaults: { ease: 'power2.out' },
  scrollTrigger: {
    trigger: '#p01', start: 'top top', end: self => '+=' + Math.round(self.animation.duration() * 454), pin: true, scrub: 0.6,
    onLeave: () => nav(false),                                         // al final ya está la 02d encima
  },
});
if (salidaPortada) tl.add(salidaPortada);                                                   // 0. la portada se disuelve

// 0b. orden de entrada: con Neza ya en su lugar → la pregunta → el texto → lo demás (gotas y contadores)
const titulo01 = frame.querySelector('h2.t-display'),
      parrafos01 = frame.querySelectorAll('.lead01 p'),
      pie01 = frame.querySelectorAll('.t-eyebrow.abs, .t-coordenada.abs');   // "↓ Desliza" y la fuente
gsap.set(titulo01, { opacity: 0, y: 24 });
gsap.set(parrafos01, { opacity: 0, y: 16 });
gsap.set(pie01, { opacity: 0 });
tl.to(titulo01, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '+=0.15')
  .to(parrafos01, { opacity: 1, y: 0, duration: 0.6, stagger: 0.3, ease: 'power2.out' }, '+=0.35')
  .to(pie01, { opacity: 1, duration: 0.4 }, '<0.4');
tl.addLabel('p01', '+=0.3');                                                               // la CTA de la portada llega aquí
tl.to('[data-step="cifra0"]', { opacity: 1, y: 0, duration: 0.4 })                                // 1. toda la ZMVM
  .to(S, { reveal: 1, duration: 2.6, ease: 'none', onUpdate: () => { draw(); contador(enSuelo()); } }, '<')
  .to(S, { hex: 1, duration: 1.2, ease: 'power2.inOut', onUpdate: draw }, '+=0.2')                // 2. las gotas se vuelven malla de 500 m
  .to('#leyenda', { opacity: 1, duration: 0.4 }, '<0.4')
  .to(S, { dim: 1, duration: 0.8, onUpdate: draw }, '+=0.2')                                     // 2. resalta Neza
  .to(esq.node(), { opacity: 1, duration: 0.4 }, '<')
  .to(codo.node(), { opacity: 1, duration: 0.4 }, '<0.2')
  .to(codo.node(), { opacity: 0, duration: 0.3 }, '+=0.4')                                        // 3. vuelo a Neza
  .to(cam01, { p: 1, duration: 4.5, ease: 'power1.inOut', onUpdate: camFromP }, '<')   //    500 m → 250 m → 125 m → gotas
  .addLabel('neza', '<+=4.5')
  .to(visor, { ...visorFin, duration: 2.5, ease: 'power2.inOut', onUpdate: drawEsq }, '<')
  .to('[data-step="cifra0"]', { opacity: 0, y: -12, duration: 0.4 }, 'neza-=1.6')                    //    9,293 → 828
  .to('[data-step="cifra1"]', { opacity: 1, y: 0, duration: 0.4 }, '<0.3')
  .add(giro.cifra1(), '<')
  .to(esq.node(), { opacity: 0, duration: 0.4 }, 'neza+=0.6')
  .to({}, { duration: 0.6 }, 'neza+=1');

tl.addLabel('finP01');
tl.to({}, { duration: 1.2 });                                                                  // ventana para explorar el mapa
tl.addLabel('p02');
if (window.HUELLAS_P02) tl.add(HUELLAS_P02.entrada({ p01Frame: frame }));                       // 5. la 02d se abre desde Neza
tl.addLabel('p02f');
if (window.HUELLAS_02F) tl.add(HUELLAS_02F.entrada({ giro83: giro.cifra2 }));   // el 8.3 (rodillo) ahora vive en la 02f                                         // 6. 02f · Bivariado
tl.addLabel('p03');
if (window.HUELLAS_03) tl.add(HUELLAS_03.entrada());                                            // 7. 03 · Comercio de barrio (cambio de texto)
tl.addLabel('p05');
if (window.HUELLAS_05) tl.add(HUELLAS_05.entrada());                                            // 8. 05 · Lago (intro): del hexágono azul al mapa
tl.addLabel('p06', '-=2.4');                                                                  // la 06 arranca mientras el lago se seca (últimos 2.4 s de la 05)
if (window.HUELLAS_06) { const tl06 = HUELLAS_06.entrada(); tl.add(tl06, 'p06'); if ('a06' in tl06.labels) tl.addLabel('p06a', tl.labels.p06 + tl06.labels.a06); }   // 9. 06 · Suelo y 06a · Tubería (mismo mapa)                                            // 9. 06 · Suelo: zonas de hundimiento
tl.addLabel('p06b');
if (window.HUELLAS_06B) tl.add(HUELLAS_06B.entrada(), 'p06b');                                         // 10. 06b · Acuíferos: los hundimientos se desvanecen y aparecen los acuíferos
tl.addLabel('p08');
if (window.HUELLAS_08) tl.add(HUELLAS_08.entrada(), 'p08');                                                // 11. 08 · Las huellas: la casa en línea entra barriendo de derecha a izquierda
tl.addLabel('p10');
if (window.HUELLAS_10) tl.add(HUELLAS_10.entrada(), 'p10');                                                // 12. 10 · ¿Y si se captara la lluvia?: brotan los SCALL año por año y se funden en manchas de densidad
tl.addLabel('p10b');
if (window.HUELLAS_10 && HUELLAS_10.reticula) tl.add(HUELLAS_10.reticula(), 'p10b');                    //     10b · Un día de déficit: retícula de 365 días
if (window.HUELLAS_10 && HUELLAS_10.salida) tl.add(HUELLAS_10.salida());                                  //     la 10 se aleja a la ZMVM y el mapa queda en blanco
tl.addLabel('p11a', '-=0.2');
if (window.HUELLAS_11A) { tl.add(HUELLAS_11A.entrada(), 'p11a'); tl.add(HUELLAS_11A.salida()); }   //     11a · ¿Por qué tantas purificadoras?: el día azul cubre la pantalla y entra la cadena de causas
tl.addLabel('p11', '-=0.3');
if (window.HUELLAS_11) tl.add(HUELLAS_11.entrada(), 'p11');                                                // 13. 11 · Cierre: todo en el mismo lugar (capas que se prenden y apagan)
tl.addLabel('p11c');
if (window.HUELLAS_11C) tl.add(HUELLAS_11C.entrada(), 'p11c');                                         // 14. 11c · Cierre: frase final y "Volver al inicio"

window.HUELLAS_TL = tl;                                            // para el índice de pantallas (js/indice.js)

// Si el usuario llega al final sin salir del pin, activa la navegación igual
tl.eventCallback('onUpdate', () => {                                // controles del mapa: sólo entre el final de la P01 y la 02d
  const t = tl.time(), on = t >= tl.labels.finP01 - 0.05 && t < tl.labels.p02;
  if (on !== navOn) nav(on);
});

if (matchMedia('(prefers-reduced-motion: reduce)').matches) { tl.scrollTrigger.kill(); tl.progress(1); nav(true); }

/* ---------- Comparar con Figma: tecla R = encima al 50 %, Shift+R = diferencia (lo que coincide se ve negro) ---------- */
const ref = document.getElementById('ref');
ref.addEventListener('error', () => ref.remove());
addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'r' || e.metaKey || e.ctrlKey || !document.body.contains(ref)) return;
  if (ref.hidden) { ref.hidden = false; ref.style.mixBlendMode = e.shiftKey ? 'difference' : 'normal'; ref.style.opacity = e.shiftKey ? 1 : .5; }
  else ref.hidden = true;
});
