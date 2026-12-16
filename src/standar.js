'use strict';
// Standar Harga Kabupaten (Perbup Gresik 28/2026, HSPK 2027): pencocokan komponen, harga standar, dan status selisih.
const WIL = ['tengah', 'selatan', 'utara', 'bawean'];

const norm = s => String(s).toLowerCase().replace(/\s+/g, ' ').trim();
const huruf = s =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z]/g, '');
const wilayahDari = (peta, kec) => {
  const k = huruf(kec || '');
  if (!k) return null;
  for (const w of WIL) if ((peta[w] || []).some(x => huruf(x) === k)) return WIL.indexOf(w);
  return null;
};
const _rx = {};
const rx = s => _rx[s] || (_rx[s] = new RegExp(s, 'i'));
// item standar untuk satu komponen aplikasi (jenis: bahan/tenaga/alat; disp: nama tampilan)
function cocok(STD, jenis, disp) {
  const d = norm(disp).replace(/m²/g, 'm2');
  for (const it of STD.items) if (it.j === jenis && rx(it.re).test(d)) return it;
  return null;
}
// harga standar dalam satuan aplikasi; iB = indeks wilayah bahan, iU = indeks wilayah upah
function hargaStandar(STD, it, sat, iB, iU) {
  if (!it) return null;
  if (it.j === 'alat') return String(sat).toLowerCase() === 'jam' ? it.jam : it.jam * STD.jam_per_hari;
  const i = it.j === 'tenaga' ? iU : iB;
  if (i == null || i < 0) return null;
  return it.h[i];
}
// selisih = (harga - standar) / standar. merah: lebih mahal; oranye: lebih murah > 40%; kuning: lebih murah > 20%.
function status(harga, std) {
  if (typeof harga !== 'number' || !isFinite(harga) || harga < 0) return null;
  if (typeof std !== 'number' || !(std > 0)) return null;
  const pct = (harga - std) / std;
  let w = '';
  if (pct > 1e-9) w = 'merah';
  else if (pct < -0.4) w = 'oranye';
  else if (pct < -0.2) w = 'kuning';
  return { pct, warna: w };
}
module.exports = { WIL, norm, wilayahDari, cocok, hargaStandar, status };
