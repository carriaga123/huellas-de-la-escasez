/* Huellas de la escasez · Pantalla 10 · ¿Y si se captara la lluvia? (Figma 85:30)
   Como la P01: aparecen el texto y el mapa de la ZMVM, la cámara se acerca a la CDMX y, año por año
   (2019, 2020, 2021, 2022, 2024), llueven los sistemas de captación (una gota por sistema, Datos Abiertos CDMX).
   Cada gota toca el suelo, deja una onda y se funde en una mancha que se va oscureciendo donde se acumulan;
   al final las manchas pasan al kernel de densidad de QGIS. A la izquierda, un odómetro sube al ritmo de
   las gotas que tocan el suelo y después llega a la cifra oficial (73,021). Antes del 0, la cámara se acerca
   al oriente de la CDMX y a Neza. Datos: data/p10.js. */
(() => {
  const L = document.getElementById('p10');
  const D = window.HUELLAS_P10_DATOS;
  if (!L || !D) return;
  const frame = L.querySelector('[data-frame]');
  const fit = () => {
    const h = window.visualViewport ? visualViewport.height : innerHeight;
    frame.style.setProperty('--s', Math.min(innerWidth / 1600, h / 960));
  };
  fit(); addEventListener('resize', fit);

  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const css = getComputedStyle(document.documentElement);
  const hex2rgb = h => { h = h.trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(','); };
  const C_DATO = hex2rgb(css.getPropertyValue('--dato-principal') || '#1f5fbf');
  const C_MANCHA = '69,92,180';                                        // #455cb4, de la rampa del kernel

  /* ---------- Mapa: tres capas con el mismo encuadre (caja x 720, y 0, 880 × 960; el borde izquierdo se desvanece) ---------- */
  const W = 880, H = 960;
  const svgK = L.querySelector('.kernel10'), svgL = L.querySelector('.limites10');
  D.kernel.forEach(k => el('path', { d: k.d, fill: k.c, 'fill-rule': 'evenodd' }, svgK));
  el('path', { d: D.municipios, class: 'mun10' }, svgL);
  el('path', { d: D.zmvm, class: 'zmvm10' }, svgL);
  el('path', { d: D.neza, class: 'neza10-halo' }, svgL);
  el('path', { d: D.neza, class: 'neza10' }, svgL);
  const etqNeza = el('text', { class: 'etq10', x: 562.5, y: 446.1, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svgL);   // centroide de Neza
  etqNeza.textContent = 'NEZA';

  /* Vistas [centro x, centro y, ancho] en unidades del SVG de QGIS (alto = ancho × H/W) */
  const [vx, vy, vw, vh] = D.vb;
  const V_ZMVM = [vx + vw / 2, vy + vh / 2, Math.max(vw, vh * W / H)];
  const V_CDMX = [492, 506, 330];                                      // CDMX completa y Neza
  const V_ORIENTE = [556, 452, 190];                                   // oriente de la CDMX y Neza
  const cam = { v: V_ZMVM.slice() };
  const viewBox = () => { const [cx, cy, w] = cam.v, h = w * H / W; return [cx - w / 2, cy - h / 2, w, h]; };

  /* ---------- Puntos: base64 → Uint16 (x·100, y·90) relativos al origen del viewBox ---------- */
  const AÑOS = Object.keys(D.puntos).sort();
  const P = AÑOS.map(a => {
    const bin = atob(D.puntos[a]), n = bin.length / 4, xy = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      xy[i * 2] = vx + (bin.charCodeAt(o) | bin.charCodeAt(o + 1) << 8) / D.esc[0];
      xy[i * 2 + 1] = vy + (bin.charCodeAt(o + 2) | bin.charCodeAt(o + 3) << 8) / D.esc[1];
    }
    return { n, xy };
  });
  const TOTAL = P.reduce((s, p) => s + p.n, 0);

  /* Lluvia: S.t avanza de 0 a 5 (un tramo por año). En cada tramo las gotas del año salen en orden aleatorio
     durante VENT; cada una tarda DUR en caer (toca el suelo a 0.65·DUR) y FUND en fundirse en la mancha. */
  const S = { t: 0, k: 0, kb: 0 };                                     // k: se apagan las gotas; kb: se apagan las manchas propias (debajo ya está el kernel)
  const VENT = 0.75, DUR = 0.35, TOCA = 0.65 * DUR, FUND = 0.5, CAIDA = 46;
  const inicio = (a, i, n) => a + VENT * i / n;
  const enSueloAño = (a, t) => { const { n } = P[a]; const v = Math.floor((t - a - TOCA) / VENT * n) + 1; return Math.max(0, Math.min(n, v)); };
  const enSuelo = t => P.reduce((s, p, a) => s + enSueloAño(a, t), 0);

  /* Manchas propias: lienzo acumulado (sólo la zona de la CDMX) donde cada gota que toca el suelo deja un halo suave */
  const ZX = 355, ZY = 325, ZW = 280, ZH = 370, RES = 6, RM = 3.4;     // zona en unidades SVG, px por unidad, radio del halo
  const acc = document.createElement('canvas'); acc.width = ZW * RES; acc.height = ZH * RES;
  const actx = acc.getContext('2d');
  const halo = document.createElement('canvas'), HR = Math.ceil(RM * RES);
  halo.width = halo.height = HR * 2;
  { const h = halo.getContext('2d'), g = h.createRadialGradient(HR, HR, 0, HR, HR, HR);
    g.addColorStop(0, `rgba(${C_MANCHA},.03)`); g.addColorStop(0.5, `rgba(${C_MANCHA},.018)`); g.addColorStop(1, `rgba(${C_MANCHA},0)`);
    h.fillStyle = g; h.fillRect(0, 0, HR * 2, HR * 2); }
  const pintados = AÑOS.map(() => 0);
  function acumula(t) {
    const meta = AÑOS.map((_, a) => enSueloAño(a, t));
    if (meta.some((m, a) => m < pintados[a])) { actx.clearRect(0, 0, acc.width, acc.height); pintados.fill(0); }   // retroceso: se rehace
    meta.forEach((m, a) => {
      const { xy } = P[a];
      for (let i = pintados[a]; i < m; i++) actx.drawImage(halo, (xy[i * 2] - ZX) * RES - HR, (xy[i * 2 + 1] - ZY) * RES - HR);
      pintados[a] = m;
    });
  }

  const cv = L.querySelector('.puntos10'), ctx = cv.getContext('2d'), DPR = 2;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  function gota(c, x, y, r) {                                          // la misma lágrima de la P01
    c.moveTo(x, y - 2.4 * r);
    c.bezierCurveTo(x + 0.4 * r, y - 1.3 * r, x + r, y - 0.6 * r, x + r, y);
    c.arc(x, y, r, 0, Math.PI);
    c.bezierCurveTo(x - r, y - 0.6 * r, x - 0.4 * r, y - 1.3 * r, x, y - 2.4 * r);
  }
  function draw() {
    const [x0, y0, w] = viewBox(), sc = W / w;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(DPR * sc, 0, 0, DPR * sc, -DPR * sc * x0, -DPR * sc * y0);
    acumula(S.t);
    ctx.globalAlpha = 1 - S.kb;
    if (S.kb < 1) ctx.drawImage(acc, ZX, ZY, ZW, ZH);                  // manchas propias
    if (S.k >= 1) { ctx.globalAlpha = 1; return; }
    const r = 1.6 / sc, caida = CAIDA / sc;
    const aire = [], ondas = [];
    P.forEach(({ n, xy }, a) => {
      if (S.t <= a) return;
      const lo = Math.max(0, enSueloAño(a, S.t - FUND)), hi = Math.min(n, Math.ceil((S.t - a) / VENT * n));
      for (let i = lo; i < hi; i++) {
        const q = (S.t - inicio(a, i, n)) / DUR;                       // 0 → 1 cae; > 1 se funde
        if (q <= 0) continue;
        if (q < 0.65) { aire.push(i * 2, a, q / 0.65); continue; }
        const f = Math.min(1, (S.t - inicio(a, i, n) - TOCA) / FUND);  // 0 → 1: de gota a mancha
        ctx.globalAlpha = 0.75 * (1 - f) * (1 - S.k);
        ctx.fillStyle = `rgb(${C_DATO})`;
        ctx.beginPath(); gota(ctx, xy[i * 2], xy[i * 2 + 1], r); ctx.fill();
        if (q < 1) ondas.push(i * 2, a, (q - 0.65) / 0.35);
      }
    });
    ctx.globalAlpha = 0.75 * (1 - S.k); ctx.fillStyle = `rgb(${C_DATO})`;
    ctx.beginPath();
    for (let j = 0; j < aire.length; j += 3) { const xy = P[aire[j + 1]].xy, i = aire[j], u = aire[j + 2]; gota(ctx, xy[i], xy[i + 1] - (1 - u * u) * caida, r); }
    ctx.fill();
    ctx.lineWidth = 1 / sc;
    for (let j = 0; j < ondas.length; j += 3) {                        // onda al tocar el suelo
      const xy = P[ondas[j + 1]].xy, i = ondas[j], u = ondas[j + 2];
      ctx.globalAlpha = 0.6 * (1 - u) * (1 - S.k); ctx.strokeStyle = `rgb(${C_DATO})`;
      ctx.beginPath(); ctx.arc(xy[i], xy[i + 1], (2 + 9 * u) / sc, 0, 6.2832); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function render() {
    const vbs = viewBox().join(' ');
    svgK.setAttribute('viewBox', vbs); svgL.setAttribute('viewBox', vbs);
    etqNeza.setAttribute('font-size', (12 * cam.v[2] / W).toFixed(3));   // 12 px en pantalla con cualquier zoom
    draw();
  }

  /* ---------- Odómetro (como el 9,293 de la P01): sube al ritmo de las gotas que tocan el suelo ---------- */
  function odometro(e, max) {
    const n = String(max).length; e.textContent = ''; e.classList.add('rodillo'); e.setAttribute('aria-label', max.toLocaleString('es-MX'));
    const cols = [];
    for (let p = n - 1; p >= 0; p--) {
      if (p === 2 && n > 3) { const s = document.createElement('span'); s.className = 'sep'; s.textContent = ','; e.appendChild(s); cols.push({ sep: s }); }
      const c = document.createElement('span'); c.className = 'col';
      const t = document.createElement('span'); t.className = 'tira';
      for (let i = 0; i <= 10; i++) { const s = document.createElement('span'); s.textContent = i % 10; t.appendChild(s); }
      c.appendChild(t); e.appendChild(c); cols.push({ c, t, p });
    }
    return v => {
      v = Math.round(v);
      for (const col of cols) {
        if (col.sep) { col.sep.style.display = v >= 1000 ? '' : 'none'; continue; }
        const u = 10 ** col.p, entero = Math.floor(v / u);
        let d = entero % 10;
        const resto = v - entero * u;
        if (col.p === 0) d = v % 10; else if (resto > u - 1) d += resto - (u - 1);
        col.c.style.display = (col.p > 0 && v < u) ? 'none' : '';
        col.t.style.transform = `translateY(${-d / 11 * 100}%)`;
      }
    };
  }
  const OFICIAL = 73021;
  const cont = odometro(L.querySelector('.cifra10.cuenta'), OFICIAL);
  const N = { v: 0 }, pintaCont = () => cont(N.v);
  cont(0);
  /* Rodillo (tragamonedas) para el 0 de Neza */
  function rodillo(e) {
    const txt = e.textContent.trim(); e.textContent = ''; e.classList.add('rodillo'); e.setAttribute('aria-label', txt);
    const tiras = []; let col = 0;
    for (const ch of txt) {
      if (!/\d/.test(ch)) { const s = document.createElement('span'); s.className = 'sep'; s.textContent = ch; e.appendChild(s); continue; }
      const total = (1 + col++) * 10 + (+ch) + 1;
      const c = document.createElement('span'); c.className = 'col';
      const t = document.createElement('span'); t.className = 'tira';
      for (let i = 0; i < total; i++) { const s = document.createElement('span'); s.textContent = i % 10; t.appendChild(s); }
      c.appendChild(t); e.appendChild(c); tiras.push({ t, fin: -((total - 1) / total) * 100 });
    }
    return () => { const tl = gsap.timeline(); tiras.forEach(({ t, fin }, i) => tl.fromTo(t, { yPercent: 0 }, { yPercent: fin, duration: 0.9 + 0.2 * i, ease: 'power3.out' }, 0)); return tl; };
  }
  const giroCero = rodillo(L.querySelector('.cifra10.cero'));

  /* Año que va lloviendo */
  const anio = L.querySelector('.anio10');
  const pintaAnio = () => {
    const i = Math.min(AÑOS.length - 1, Math.floor(S.t)), txt = AÑOS[i] === '2024' ? '2024 · 2023 sin datos abiertos' : AÑOS[i];
    if (anio.textContent !== txt) anio.textContent = txt;
  };

  const q = s => L.querySelectorAll(s);
  gsap.set(L, { autoAlpha: 0 });
  gsap.set(q('.titulo10, .lead10'), { opacity: 0, y: 16 });
  gsap.set(q('.cifra10, .pie10, .nota10, .anio10'), { opacity: 0, y: 12 });
  gsap.set(q('.fuente10'), { opacity: 0 });
  gsap.set(svgL, { opacity: 0 }); gsap.set(svgK, { opacity: 0, filter: 'blur(10px)' }); gsap.set(etqNeza, { opacity: 0 });
  render();

  const zoom = (a, b) => { const iz = d3.interpolateZoom(a, b); const o = { p: 0 }; return { o, upd: () => { cam.v = iz(o.p); render(); } }; };

  function entrada() {
    const z1 = zoom(V_ZMVM, V_CDMX), z2 = zoom(V_CDMX, V_ORIENTE);
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      .set(L, { autoAlpha: 1 }, 0)
      .fromTo(L, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'power1.inOut', immediateRender: false }, 0)
      .to(q('.titulo10'), { opacity: 1, y: 0, duration: 0.6 }, 0.6)
      .to(q('.lead10'), { opacity: 1, y: 0, duration: 0.6 }, 0.9)
      .to(svgL, { opacity: 1, duration: 0.8, ease: 'power1.inOut' }, 1)
      .to(q('.fuente10'), { opacity: 1, duration: 0.4 }, 1.4)
      // la cámara se acerca a la CDMX
      .fromTo(z1.o, { p: 0 }, { p: 1, duration: 1.8, ease: 'power1.inOut', onUpdate: z1.upd, immediateRender: false }, 1.8)
      // llueve, año por año; el odómetro sube con las gotas que tocan el suelo
      .addLabel('lluvia', 3.6)
      .to(q('.anio10, .cifra10.cuenta, .pie10.oficial'), { opacity: 1, y: 0, duration: 0.4 }, 'lluvia')
      .to(S, { t: AÑOS.length, duration: 9, ease: 'none', onUpdate: () => { draw(); pintaAnio(); N.v = enSuelo(S.t); pintaCont(); } }, 'lluvia')
      // relevo suave hacia el kernel de QGIS: el kernel entra desenfocado por debajo mientras las gotas se apagan;
      // las manchas propias se van al final, cuando el kernel ya está completo (sin saltos)
      .addLabel('manchas', '>-0.8')
      .fromTo(svgK, { opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0px)', duration: 3, ease: 'sine.inOut', immediateRender: false }, 'manchas')
      .to(S, { k: 1, duration: 1.4, ease: 'sine.inOut', onUpdate: draw }, 'manchas+=0.8')
      .to(S, { kb: 1, duration: 2, ease: 'sine.inOut', onUpdate: draw }, 'manchas+=1.6')
      .to(q('.anio10'), { opacity: 0, duration: 0.4 }, 'manchas+=0.8')
      // el odómetro llega a la cifra oficial (incluye 2023 y los sistemas sin ubicación)
      .addLabel('oficial', 'manchas+=2.4')
      .fromTo(N, { v: TOTAL }, { v: OFICIAL, duration: 1.4, ease: 'power2.out', onUpdate: pintaCont, immediateRender: false }, 'oficial')
      // zoom al oriente de la CDMX y Neza, y entonces el 0
      .addLabel('oriente', 'oficial+=1.8')
      .fromTo(z2.o, { p: 0 }, { p: 1, duration: 1.8, ease: 'power1.inOut', onUpdate: z2.upd, immediateRender: false }, 'oriente')
      .to(etqNeza, { opacity: 1, duration: 0.5 }, 'oriente+=1.2')
      .addLabel('cero', 'oriente+=1.9')
      .to(q('.cifra10.cero'), { opacity: 1, y: 0, duration: 0.4 }, 'cero')
      .add(giroCero(), 'cero')
      .to(q('.pie10.neza'), { opacity: 1, y: 0, duration: 0.4 }, 'cero+=0.6')
      .to(q('.nota10'), { opacity: 1, y: 0, duration: 0.5 }, 'cero+=1.4')
      .to({}, { duration: 1.2 });                                    // pausa para leer
    return tl;
  }

  /* ---------- 10b · Un día de déficit: retícula de 365 días (Figma 251:98 · 10 · Y si-A) ----------
     El mapa se desvanece; 364 días grises (el déficit de un año de los dos acuíferos bajo Neza) se prenden
     uno por uno; tras una pausa aparece el azul: todo lo captado por los SCALL en cinco años = un día. */
  const R = { x: 82, y: 471, cw: 25.1, ch: 26.86, gap: 2 };
  const ret = document.createElement('div');
  ret.className = 'ret10'; ret.setAttribute('role', 'img');
  ret.setAttribute('aria-label', 'Retícula de 365 días: 364 en gris son el déficit de un año; uno en azul es todo lo captado en cinco años');
  frame.appendChild(ret);
  const celdas = [];
  for (let i = 0; i < 364; i++) { const c = document.createElement('i'); c.style.gridColumn = Math.floor(i / 7) + 1; c.style.gridRow = i % 7 + 1; ret.appendChild(c); celdas.push(c); }
  const azul = document.createElement('i'); azul.className = 'azul'; azul.style.gridColumn = 53; azul.style.gridRow = 7; ret.appendChild(azul);
  const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'], INI = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const etqRet = document.createElement('div'); etqRet.className = 'etq-ret10'; etqRet.setAttribute('aria-hidden', 'true');
  etqRet.innerHTML = '<p class="t-eyebrow tinta">Déficit de un año · 365 días</p>' +
    MESES.map((m, i) => `<span class="t-coordenada media" style="left:${(Math.floor(INI[i] / 7) * (R.cw + R.gap) + 3).toFixed(1)}px">${m}</span>`).join('');
  frame.appendChild(etqRet);
  const llamada = document.createElement('div'); llamada.className = 'llamada10'; llamada.setAttribute('aria-hidden', 'true');
  llamada.innerHTML = '<i></i><p class="t-eyebrow dato">Lo captado en 5 años</p>';
  frame.appendChild(llamada);
  const lineaLl = llamada.querySelector('i'), textoLl = llamada.querySelector('p');

  let encendidas = 0;
  const E = { n: 0 };
  const pintaRet = () => {
    const n = Math.round(E.n); if (n === encendidas) return;
    const [a, b, on] = n > encendidas ? [encendidas, n, true] : [n, encendidas, false];
    for (let i = a; i < b; i++) celdas[i].classList.toggle('on', on);
    encendidas = n;
  };
  const giro365 = rodillo(L.querySelector('.cifra10b'));
  gsap.set(q('.lead10b, .cifra10b, .pie10b, .nota10b'), { opacity: 0, y: 12 });
  gsap.set([ret, etqRet], { opacity: 0 }); gsap.set(textoLl, { opacity: 0 }); gsap.set(lineaLl, { scaleY: 0 }); gsap.set(azul, { scale: 0 });

  /* Tooltip: gris = un día de déficit; azul = lo captado en cinco años */
  const tip = L.querySelector('#tip10');
  const ocultaTip10 = () => { tip.style.opacity = 0; };
  ret.addEventListener('mousemove', e => {
    const c = e.target;
    const esAzul = c === azul;
    if (c.tagName !== 'I' || (!esAzul && !c.classList.contains('on')) || (esAzul && gsap.getProperty(azul, 'scale') < 0.9)) return ocultaTip10();
    tip.innerHTML = esAzul
      ? '<span class="tip-num">≈ 1,700 millones de litros</span><small>Captados por los SCALL de la CDMX, 2019–2024</small>'
      : '<span class="tip-num">≈ 1,700 millones de litros</span><small>de déficit, cada día · acuíferos bajo Neza</small>';
    const fr = frame.getBoundingClientRect(), s = fr.width / 1600;
    let x = (e.clientX - fr.left) / s + 14; const y = (e.clientY - fr.top) / s - 78;
    if (x > 1600 - 290) x -= 300;
    tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.style.opacity = 1;
  });
  ret.addEventListener('mouseleave', ocultaTip10);

  function reticula() {
    return gsap.timeline({ defaults: { ease: 'power2.out' } })
      .to(q('.lead10, .anio10, .cifra10.cuenta, .cifra10.cero, .pie10, .nota10'), { opacity: 0, y: -10, duration: 0.5, stagger: 0.02 }, 0)
      .to([svgL, svgK, cv], { opacity: 0, duration: 0.8, ease: 'power1.inOut' }, 0)
      .to(q('.lead10b'), { opacity: 1, y: 0, duration: 0.6 }, 0.5)
      .to([ret, etqRet], { opacity: 1, duration: 0.5 }, 0.8)
      // los 364 días de déficit se prenden uno por uno, rápido
      .fromTo(E, { n: 0 }, { n: 364, duration: 3.6, ease: 'none', onUpdate: pintaRet, immediateRender: false }, 1.1)
      // pausa, y el día azul
      .addLabel('azul', '>+0.8')
      .fromTo(azul, { scale: 0 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', immediateRender: false }, 'azul')
      .fromTo(lineaLl, { scaleY: 0 }, { scaleY: 1, duration: 0.4, immediateRender: false }, 'azul+=0.3')
      .to(textoLl, { opacity: 1, duration: 0.4 }, 'azul+=0.5')
      .to(q('.cifra10b'), { opacity: 1, y: 0, duration: 0.4 }, 'azul+=0.6')
      .add(giro365(), 'azul+=0.6')
      .to(q('.pie10b'), { opacity: 1, y: 0, duration: 0.4 }, 'azul+=1.2')
      .to(q('.nota10b'), { opacity: 1, y: 0, duration: 0.5 }, 'azul+=1.8')
      .to({}, { duration: 1.4 });                                    // pausa para leer
  }

  /* Salida hacia la 11a: la retícula se va y el día azul crece hasta cubrir la pantalla; su azul se funde
     con el azul fluido de la 11a (que entra encima) */
  function salida() {
    return gsap.timeline({ defaults: { ease: 'power2.inOut' } })
      .to(q('.titulo10, .lead10b, .cifra10b, .pie10b, .nota10b, .fuente10'), { opacity: 0, y: -12, duration: 0.6, stagger: 0.03 }, 0)
      .to([etqRet, llamada], { opacity: 0, duration: 0.4 }, 0)
      .to(celdas, { opacity: 0, duration: 0.4, stagger: { each: 0.0012, from: 'end' } }, 0)
      .to(azul, { scale: 200, backgroundColor: '#0a4fd8', duration: 1.4, ease: 'power3.in' }, 0.5);
  }
  window.HUELLAS_10 = { entrada, reticula, salida };
})();
