'use strict';
// Nama sheet dan normalisasi nama komponen. Tanpa ExcelJS agar bisa dipakai di halaman web sebelum mesin Excel dimuat.
const SH = {
  cov: 'Sampul',
  mdp: 'Master Data Pekerjaan',
  mka: 'Master Koefisien AHSP',
  hs: 'Harga Satuan',
  ah: 'AHSP',
  rab: 'RAB',
  sw: 'RAB Swakelola',
  bv: 'Backup Volume',
  gb: 'Gambar',
  rk: 'Rekap Kebutuhan',
  tb: 'Terbilang',
};
const SH0 = Object.assign({}, SH);
// nama sheet Backup Volume dan Gambar per bagian (i mulai 0); n = jumlah bagian
const setBagian = (i, n) => {
  SH.bv = n > 1 ? SH0.bv + ' ' + (i + 1) : SH0.bv;
  SH.gb = n > 1 ? SH0.gb + ' ' + (i + 1) : SH0.gb;
};
const q = n => "'" + n + "'";
const BJ0 = { 'pasir beton': 1400, kerikil: 1450, 'agregat kasar': 1450 };
const bjOf = name => {
  const n = name.replace(/\s+/g, ' ').trim().toLowerCase();
  for (const k of Object.keys(BJ0)) if (n.startsWith(k)) return BJ0[k];
  return null;
};

function norm(jenis, name, spec) {
  let n = name
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*\*\)\s*$/, '');
  const low = n.toLowerCase();
  if (jenis === 'tenaga') {
    if (low.includes('kepala tukang')) n = 'Kepala Tukang';
    else if (low.startsWith('tukang') && low.includes('besi')) n = 'Tukang besi/besi beton';
    else if (low === 'tukang') n = 'Tukang batu/tembok';
  } else {
    if (low.startsWith('molen')) n = 'Molen/Beton Mixer 0,35 m3 (+ feeder)';
    if (low === 'pasir uruk') n = 'Pasir urug';
    for (const [re, to] of spec.rename || [])
      if (re.test(n)) {
        n = to;
        break;
      }
  }
  return { key: jenis + '|' + n.toLowerCase(), disp: n, jenis };
}
const satFinal = c => (c.satuan === 'OJ' ? 'OH' : c.satuan === 'kg' && bjOf(c.uraian) ? 'm3' : c.satuan);

module.exports = { SH, SH0, setBagian, q, bjOf, norm, satFinal };
