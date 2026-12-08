/* Huellas de la escasez · Piloto Mapillary: "Así se ve"
   Al hacer clic en una purificadora (cuando el mapa de la P01 ya muestra gotas), busca la foto de calle
   de Mapillary más cercana y la muestra en una tarjeta. Las fotos son CC BY-SA: se cita a Mapillary y al autor. */
(() => {
  const TOKEN = (window.HUELLAS_CONFIG || {}).mapillaryToken;
  const card = document.getElementById('mly');
  if (!TOKEN || !card) { window.HUELLAS_MLY = { mostrar() {} }; return; }
  const $ = s => card.querySelector(s);
  const cache = new Map();
  let pedido = 0;
  const metros = (a, b) => {                                   // distancia aproximada en m (lon, lat)
    const k = 111320, dx = (a[0] - b[0]) * k * Math.cos(a[1] * Math.PI / 180), dy = (a[1] - b[1]) * 110540;
    return Math.hypot(dx, dy);
  };
  async function buscar(lon, lat) {
    const key = lon.toFixed(5) + ',' + lat.toFixed(5);
    if (cache.has(key)) return cache.get(key);
    const d = 0.0012;                                          // ~130 m alrededor
    const url = `https://graph.mapillary.com/images?access_token=${encodeURIComponent(TOKEN)}` +
      `&fields=id,thumb_1024_url,captured_at,computed_geometry,is_pano,creator&limit=60` +
      `&bbox=${lon - d},${lat - d},${lon + d},${lat + d}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error('Mapillary ' + r.status);
    const j = await r.json();
    const fotos = (j.data || []).filter(f => f.computed_geometry && f.thumb_1024_url)
      .map(f => ({ ...f, dist: metros(f.computed_geometry.coordinates, [lon, lat]) }))
      .sort((a, b) => (a.is_pano - b.is_pano) || (a.dist - b.dist));   // primero fotos normales, luego panorámicas
    const res = fotos[0] || null;
    cache.set(key, res);
    return res;
  }
  function cerrar() { card.classList.remove('on'); }
  $('.mly-cerrar').addEventListener('click', cerrar);
  addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });

  async function mostrar(p) {
    const n = ++pedido;
    card.classList.add('on', 'cargando'); card.classList.remove('vacio');
    $('.mly-nombre').textContent = p.nombre || 'Purificadora';
    $('.mly-lugar').textContent = [p.colonia, p.mun].filter(Boolean).join(' · ');
    $('.mly-img').removeAttribute('src'); $('.mly-meta').textContent = 'Buscando fotos de calle…';
    try {
      const f = await buscar(p.lon, p.lat);
      if (n !== pedido) return;
      card.classList.remove('cargando');
      if (!f) { card.classList.add('vacio'); $('.mly-meta').textContent = 'No hay fotos de calle a menos de 130 m de este punto.'; return; }
      $('.mly-img').src = f.thumb_1024_url;
      const fecha = new Date(f.captured_at).toLocaleDateString('es-MX', { month: 'short', year: 'numeric' });
      const autor = f.creator && f.creator.username ? f.creator.username : 'colaborador';
      $('.mly-meta').innerHTML = `Foto a ${Math.round(f.dist)} m · ${fecha} · <a href="https://www.mapillary.com/app/?pKey=${f.id}" target="_blank" rel="noopener">© ${autor}, Mapillary (CC BY-SA)</a>`;
    } catch (e) {
      if (n !== pedido) return;
      card.classList.remove('cargando'); card.classList.add('vacio');
      $('.mly-meta').textContent = 'No se pudo consultar Mapillary.';
    }
  }
  window.HUELLAS_MLY = { mostrar, cerrar };
})();
