'use strict';
// Memeriksa semua gambar: tidak ada tulisan NaN/undefined/Infinity pada isian bawaan maupun tiap pilihan,
// ukuran dalam meter, dan tulisan gambar kerja tidak keluar dari lembar atau saling menimpa.
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('fs'),
  path = require('path');
require('./test_font.js');
const { makeImages } = require('./src/images.js');
const { lengkapi } = require('./src/turunan.js');
const AH = JSON.parse(fs.readFileSync(path.join(__dirname, 'docs/data.json'), 'utf8')).ahsp;
// kanvas besar harus dibuang tiap variasi, kalau tidak memori kanvas habis
require('v8').setFlagsFromString('--expose-gc');
const buang = require('vm').runInNewContext('gc');
let salah = 0,
  tulisan = [];
const cc = (w, h) => {
  const c = createCanvas(w, h),
    g = c.getContext('2d'),
    asli = g.fillText.bind(g);
  g.fillText = (t, x, y, ...r) => {
    const lb = g.measureText(t).width,
      kiri = g.textAlign === 'center' ? x - lb / 2 : g.textAlign === 'right' || g.textAlign === 'end' ? x - lb : x;
    const M = g.getTransform(),
      a = [M.a * kiri + M.c * y + M.e, M.b * kiri + M.d * y + M.f],
      b = [M.a * (kiri + lb) + M.c * y + M.e, M.b * (kiri + lb) + M.d * y + M.f];
    tulisan.push({ t: String(t), w, h, a, b });
    return asli(t, x, y, ...r);
  };
  return c;
};
const cek = (nama, spec, nilai, k) => {
  if (process.env.JEJAK) console.log('uji ' + nama);
  tulisan = [];
  buang();
  try {
    makeImages(k, spec, nilai, cc, () => ({}));
  } catch (e) {
    salah++;
    return console.log('GAGAL gambar ' + nama + ': ' + e.message);
  }
  for (const s of tulisan) {
    const luar = [s.a, s.b].some(([x, y]) => x < -1 || y < -1 || x > s.w + 1 || y > s.h + 1);
    const cm = /\d\s*cm\b/.test(s.t);
    if (/NaN|undefined|Infinity|null/.test(s.t) || luar || cm) {
      salah++;
      console.log('GAGAL gambar ' + nama + ': "' + s.t + '"' + (luar ? ' keluar lembar' : cm ? ' memakai cm' : ''));
    }
  }
};
for (const k of ['drainase', 'uditch', 'paving', 'cor', 'tpt', 'box', 'jembatan']) {
  const S = require('./src/specs/' + k + '.js');
  const spec = typeof S === 'function' ? S(AH) : S;
  let n = 1;
  cek(k + ' bawaan', spec, {}, k);
  for (const i of spec.inputs) {
    if (!i.list) continue;
    for (const v of i.opts || String(i.list).split(',')) {
      const x = typeof i.v === 'number' ? +v : v;
      cek(k + ' ' + i.k + '=' + v, spec, { [i.k]: x }, k);
      n++;
    }
  }
  console.log((salah ? 'CEK ' : 'LULUS ') + 'gambar ' + k + ': ' + n + ' variasi');
}
// Ukuran ekstrem dan gabungan pilihan untuk gambar kerja
const spek = k => {
  const S = require('./src/specs/' + k + '.js');
  return typeof S === 'function' ? S(AH) : S;
};
const dr = spek('drainase');
const EKSTREM = {
  drainase: [
    { L: 1.5, td: 0.3, lub: 0.2, tp: 0.2, gal: 0.4, ut: 0.3 },
    { L: 1200, td: 3, bdb: 1, pa: 1.2, pb: 1.4, lub: 3, gal: 3, ut: 2.5, tp: 0.6 },
    { L: 50, dasar: 'Tanah (tanpa cor)', pls: 'Tidak', pvc: 'Tidak', urg: 'Tidak' },
    { L: 50, dasar: 'Cor', pls: 'Tidak', pvc: 'Tidak', urg: 'Tidak' },
  ],
  uditch: [
    { uk: '30x30', tutup: 'Tidak', urg: 'Tidak' },
    { uk: '200x200', tw: 0.2, L: 1000, tutup: 'Tidak', mutu: '7.5 MPa' },
    { uk: '80x80', tipe: 'HD', tu: 0.5, ul: 0.5 },
  ],
  paving: [
    { Bj: 1.5, bahu: 'Tidak', sisi: 'Tidak ada', urg: 'Tidak', tebal: '6 cm' },
    { Bj: 6, kst: 'Cor setempat', kcs: '10x20', lur: 7.5, sisi: 'Satu sisi' },
    { Bj: 2, kst: '10x20x40', bh: 0.25, th: 0.1, tur: 0.3 },
  ],
  cor: [
    { Bj: 1.5, bahu: 'Tidak', urg: 'Tidak', dow: 'Tidak', wm: 'Tidak', tbl: 0.1 },
    { Bj: 6, tbl: 0.3, tur: 0.4, lur: 7, jdl: 5.4, dn: 25, tn: 3, dwn: 16 },
    { Bj: 3, tat: 'Tidak', dws: 'Tidak', dj: 'Besi ulir', dd: 25, dp: 0.6 },
  ],
  tpt: [
    { td: 0.5, tp: 0.2, bdb: 0.4, pa: 0.4, pb: 0.4, gal: 0.3, urg: 'Tidak', pls: 'Tidak', pvc: 'Tidak' },
    { td: 3, tp: 0.6, bdb: 1.2, pb: 2, bt: 'Berpondasi', tk: 0.4, gal: 1, jbr: 3, lur: 2, mat: 'Tanah timbunan' },
    { pa: 0.7, pb: 1.1, tur: 1, lur: 0.5 },
  ],
  box: [
    { uk: '40x40', tw: 0.1, L: 3, ls: 0.2, hw: 'Tidak', ww: 'Tidak' },
    { uk: '300x300', tw: 0.25, L: 6, sus: 'Berjajar searah jalan', nb: 2, rail: 'Ya', str: 'Ya' },
    { uk: '100x100', cov: 0.6, rail: 'Ya', str: 'Ya', sn: 3, L: 1 },
  ],
  jembatan: [
    { Lb: 6, Bj: 6, gel: 'Ya', dia: 'Ya', ng: 4, str: 'Ya', mat: 'Beton siklop', per: 'Monolit' },
    { Lb: 2, Bj: 2, tb: 1, gal: 1, la: 0.3, lb: 0.6, pa: 0.7, pb: 0.9, rail: 'Tidak', ww: 'Tidak', urg: 'Tidak', pvc: 'Tidak' },
    { Lb: 5, Bj: 4, gel: 'Ya', ng: 3, tb: 3, gal: 2, sn: 2, str: 'Ya', Lab: 5 },
  ],
};
for (const [k, daftar] of Object.entries(EKSTREM)) daftar.forEach((v, i) => cek(k + ' ekstrem ' + (i + 1), spek(k), v, k));
// Plester dasar tetap dihitung walau dinding tidak diplester
const dasar = {};
dr.inputs.forEach(i => (dasar[i.k] = i.v));
const V = v => lengkapi(dr, Object.assign({}, dasar, { L: 10, lub: 1 }, v)).plas;
const v1 = V({ dasar: 'Cor + plester + acian', pls: 'Tidak' }),
  v2 = V({ dasar: 'Cor', pls: 'Tidak' });
if (Math.abs(v1 - 10) > 1e-6 || Math.abs(v2) > 1e-6) {
  salah++;
  console.log('GAGAL plester dasar: ' + v1 + ' / ' + v2);
} else console.log('LULUS plester dasar tanpa plester dinding');
// Galian drainase mencakup urugan sirtu, headwall dikurangi lubang box, sambungan jalan cor = segmen - 1
const nilai = (k, v) => {
  const sp = spek(k),
    d = {};
  sp.inputs.forEach(i => (d[i.k] = i.v));
  return lengkapi(sp, Object.assign(d, v));
};
for (const [nama, dapat, harap] of [
  ['galian drainase dengan urugan', nilai('drainase', {}).galv, 461.44],
  ['galian drainase tanpa urugan', nilai('drainase', { urg: 'Tidak' }).galv, 362.56],
  ['volume headwall box', nilai('box', {}).hwv, 0.84],
  ['headwall lebih kecil dari box', nilai('box', { hwl: 1, hwh: 1 }).hwv, 0],
  ['jumlah sambungan jalan cor', nilai('cor', {}).nsb, 24],
  ['jumlah dowel jalan cor', nilai('cor', {}).ndw, 24 * 11],
  ['dudukan wiremesh tetap per segmen', nilai('cor', {}).nch, 25 * 9],
  ['jalan cor satu segmen', nilai('cor', { L: 3 }).ndw, 0],
]) {
  const ok = Math.abs(dapat - harap) < 1e-6;
  if (!ok) salah++;
  console.log((ok ? 'LULUS ' : 'GAGAL ') + nama + ': ' + dapat);
}
process.exit(salah ? 1 : 0);
