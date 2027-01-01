'use strict';
// Pemilih titik awal/akhir di peta (Leaflet + OpenStreetMap). Dimuat belakangan (docs/peta.js + peta.css) saat peta dibuka.
const L = require('leaflet');
require('leaflet/dist/leaflet.css');
const { parseKoord, fmtK } = require('./peta-render.js');

const pin = (h, c) => L.divIcon({ className: 'pinw', html: '<div class="pin ' + c + '">' + h + '</div>', iconSize: [32, 32], iconAnchor: [16, 16] });

// host: elemen kosong; io: {get(i)->teks, set(i, teks)}; i = 10 (awal) atau 11 (akhir)
function mount(host, io) {
  host.innerHTML =
    '<div class="petabar" role="group" aria-label="Titik yang sedang ditandai">' +
    '<button type="button" data-m="10" class="on" aria-pressed="true">Tandai titik awal (A)</button>' +
    '<button type="button" data-m="11" aria-pressed="false">Tandai titik akhir (B)</button>' +
    '<button type="button" data-loc>Pakai lokasi saya</button></div>' +
    '<div class="peta" role="application" aria-label="Peta OpenStreetMap: ketuk untuk menandai titik"></div>' +
    '<p class="hint petastat" aria-live="polite">Ketuk peta untuk menandai titik. Anda juga bisa mengetik koordinat di atas.</p>';
  const map = L.map(host.querySelector('.peta'), { zoomControl: true }).setView([-7.155, 112.62], 11);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
  L.control.scale({ metric: true, imperial: false }).addTo(map);
  let mode = 10;
  const mk = { 10: null, 11: null };
  let line = null;
  const stat = host.querySelector('.petastat');
  const setMode = m => {
    mode = m;
    host.querySelectorAll('.petabar [data-m]').forEach(b => {
      const on = +b.dataset.m === m;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };
  host.querySelectorAll('.petabar [data-m]').forEach(b => b.addEventListener('click', () => setMode(+b.dataset.m)));
  function sync(fit) {
    const a = parseKoord(io.get(10)),
      b = parseKoord(io.get(11));
    [[10, a, 'A', 'a'], [11, b, 'B', 'b']].forEach(([i, p, h, c]) => {
      if (mk[i]) {
        map.removeLayer(mk[i]);
        mk[i] = null;
      }
      if (p) mk[i] = L.marker([p.lat, p.lng], { icon: pin(h, c), keyboard: false }).addTo(map);
    });
    if (line) {
      map.removeLayer(line);
      line = null;
    }
    if (a && b) line = L.polyline([[a.lat, a.lng], [b.lat, b.lng]], { color: '#e00000', weight: 4 }).addTo(map);
    if (fit) {
      const pts = [a, b].filter(Boolean).map(p => [p.lat, p.lng]);
      if (pts.length === 1) map.setView(pts[0], 17);
      else if (pts.length === 2) map.fitBounds(pts, { padding: [40, 40], maxZoom: 18 });
    }
    return { a, b };
  }
  function taruh(latlng) {
    io.set(mode, fmtK({ lat: latlng.lat, lng: latlng.lng }));
    const r = sync(false);
    stat.textContent = mode === 10 ? 'Titik awal A ditandai.' + (r.b ? '' : ' Sekarang ketuk titik akhir B.') : 'Titik akhir B ditandai.';
    if (mode === 10 && !r.b) setMode(11);
  }
  map.on('click', e => taruh(e.latlng));
  host.querySelector('[data-loc]').addEventListener('click', () => {
    if (!navigator.geolocation) {
      stat.textContent = 'Perangkat ini tidak mendukung lokasi.';
      return;
    }
    stat.textContent = 'Mencari lokasi Anda...';
    navigator.geolocation.getCurrentPosition(
      p => {
        const ll = L.latLng(p.coords.latitude, p.coords.longitude);
        map.setView(ll, 18);
        taruh(ll);
        stat.textContent += ' (ketelitian sekitar ' + Math.round(p.coords.accuracy) + ' m)';
      },
      () => (stat.textContent = 'Lokasi tidak bisa dibaca. Izinkan akses lokasi di peramban, atau ketuk peta.'),
      { enableHighAccuracy: true, timeout: 20000 },
    );
  });
  sync(true);
  setTimeout(() => map.invalidateSize(), 50);
  return { sync, invalidate: () => map.invalidateSize(), map };
}
window.RABPeta = { mount };
