// Building points from UCSD Campus Map Vector, Building Points Public (layer 26).
// https://admin-enterprise-gis.ucsd.edu/server/rest/services/BaseData/Campus_Map_Vector/MapServer/26
const roomScoutBuildings = {
  CSB: ['Cognitive Science Building', 32.88047849, -117.23959748, '3047 Exploration Drive'],
  CAT: ['Catalyst', 32.88071341, -117.24162136, '9685 Scholars Drive North'],
  LEDDN: ['Ledden Auditorium', 32.87850947, -117.24166652, 'Humanities and Social Sciences'],
  CENTR: ['Center Hall', 32.87800386, -117.23718214, '9448 Gilman Drive'],
  COA: ['Coalition', 32.8820958, -117.23993366, '3015 Voigt Drive'],
  DIB: ['Design and Innovation Building', 32.87938291, -117.23229289, '9510 Innovation Lane'],
  FAH: ['Franklin Antonio Hall', 32.88350079, -117.23482442, '3180 Voigt Drive'],
  HDSI: ['Halıcıoğlu Data Science Institute', 32.88055553, -117.23380963, '3234 Matthews Lane'],
  HSS: ['Humanities and Social Sciences', 32.87850947, -117.24166652, '2970 Scholars Lane'],
  MANDE: ['Mandeville Center', 32.87778757, -117.23996688, '9390 Mandeville Lane'],
  MOS: ['Mosaic', 32.87993535, -117.24187474, '9605 Scholars Drive North'],
  PCYNH: ['Pepper Canyon Hall', 32.87834905, -117.23373781, '9435 Russell Lane'],
  PODEM: ['Podemos', 32.87323102, -117.24172904, '9185 Scholars Drive South'],
  WLH: ['Warren Lecture Hall', 32.88057161, -117.23434527, '3224 Matthews Lane']
};

window.RoomMap = (() => {
  const viewport = document.querySelector('#campusViewport');
  const tiles = document.querySelector('#campusTiles');
  const marker = document.querySelector('#campusMarker');
  const empty = document.querySelector('#campusEmpty');
  const controls = document.querySelector('#campusControls');
  const notice = document.querySelector('#tileNotice');
  const tileSize = 256;
  let center = null, target = null, zoom = 17, drag = null, tileKey = '';
  const project = (lat, lng, z) => {
    const size = tileSize * 2 ** z;
    const sin = Math.sin(lat * Math.PI / 180);
    return [size * (lng + 180) / 360, size * (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI))];
  };
  function draw() {
    if (!center || !target || viewport.hidden) return;
    const width = viewport.clientWidth, height = viewport.clientHeight;
    if (!width || !height) return;
    const left = center[0] - width / 2, top = center[1] - height / 2;
    const x0 = Math.floor(left / tileSize), y0 = Math.floor(top / tileSize);
    const x1 = Math.floor((left + width) / tileSize), y1 = Math.floor((top + height) / tileSize);
    const key = [zoom, x0, y0, x1, y1].join('/');
    if (key !== tileKey) {
      tileKey = key;
      tiles.replaceChildren();
      notice.hidden = true;
      let pending = (y1 - y0 + 1) * (x1 - x0 + 1), loaded = 0;
      const settled = success => {
        if (key !== tileKey) return;
        if (success) loaded++;
        pending--;
        if (!pending) notice.hidden = loaded > 0;
      };
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const img = document.createElement('img');
        img.alt = '';
        img.draggable = false;
        img.dataset.x = x; img.dataset.y = y;
        img.addEventListener('load', () => settled(true), { once: true });
        img.addEventListener('error', () => settled(false), { once: true });
        img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${zoom}/${y}/${x}`;
        tiles.appendChild(img);
      }
    }
    for (const img of tiles.children) {
      img.style.left = `${Number(img.dataset.x) * tileSize - left}px`;
      img.style.top = `${Number(img.dataset.y) * tileSize - top}px`;
    }
    const p = project(target[1], target[2], zoom);
    marker.style.left = `${p[0] - left}px`;
    marker.style.top = `${p[1] - top}px`;
    document.querySelector('#campusZoomIn').disabled = zoom >= 19;
    document.querySelector('#campusZoomOut').disabled = zoom <= 14;
  }
  function recenter() {
    if (!target) return;
    center = project(target[1], target[2], zoom);
    draw();
  }
  function changeZoom(delta) {
    if (!target) return;
    const next = Math.max(14, Math.min(19, zoom + delta));
    if (next === zoom) return;
    center = center.map(value => value * 2 ** (next - zoom));
    zoom = next; draw();
  }
  function show(locations) {
    const location = locations.find(item => roomScoutBuildings[item.code]);
    target = location ? roomScoutBuildings[location.code] : null;
    notice.hidden = true;
    empty.hidden = Boolean(target);
    controls.hidden = !target;
    marker.hidden = !target;
    tiles.hidden = !target;
    viewport.classList.toggle('has-building', Boolean(target));
    if (!target) {
      viewport.setAttribute('aria-label', 'Campus map: no building selected.');
      empty.textContent = locations.length ? 'Map coordinates are unavailable for this building. Use the official map link below.' : 'Choose a lecture with an assigned campus building to see its location.';
      center = null; tileKey = ''; tiles.replaceChildren(); return;
    }
    zoom = 17;
    marker.querySelector('.marker-name').textContent = target[0];
    viewport.setAttribute('aria-label', `Campus map centered on ${target[0]}. Use arrow keys to pan and plus or minus to zoom.`);
    recenter();
    requestAnimationFrame(draw);
  }
  viewport.addEventListener('pointerdown', event => {
    if (!target || event.target.closest('button, a') || event.button !== 0) return;
    drag = { x: event.clientX, y: event.clientY, center: [...center] };
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag) return;
    center = [drag.center[0] - event.clientX + drag.x, drag.center[1] - event.clientY + drag.y];
    draw();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) viewport.addEventListener(name, () => { drag = null; });
  viewport.addEventListener('keydown', event => {
    if (!target || event.target !== viewport) return;
    const shifts = { ArrowLeft: [-70,0], ArrowRight: [70,0], ArrowUp: [0,-70], ArrowDown: [0,70] };
    if (shifts[event.key]) {
      event.preventDefault(); center = center.map((v,i) => v + shifts[event.key][i]); draw();
    } else if (['+','=','-'].includes(event.key)) {
      event.preventDefault(); changeZoom(event.key === '-' ? -1 : 1);
    }
  });
  document.querySelector('#campusZoomIn').addEventListener('click', () => changeZoom(1));
  document.querySelector('#campusZoomOut').addEventListener('click', () => changeZoom(-1));
  document.querySelector('#campusRecenter').addEventListener('click', recenter);
  new ResizeObserver(draw).observe(viewport);
  return { show };
})();
