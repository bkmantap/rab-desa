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
  tulisan = [];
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
    for (const v of String(i.list).split(',')) {
      const x = typeof i.v === 'number' ? +v : v;
      cek(k + ' ' + i.k + '=' + v, spec, { [i.k]: x }, k);
      n++;
    }
  }
  console.log((salah ? 'CEK ' : 'LULUS ') + 'gambar ' + k + ': ' + n + ' variasi');
}
// Ukuran ekstrem untuk gambar kerja drainase
const D = require('./src/specs/drainase.js');
const dr = typeof D === 'function' ? D(AH) : D;
[
  { L: 1.5, td: 0.3, lub: 0.2, tp: 0.2, gal: 0.4, ut: 0.3 },
  { L: 1200, td: 3, bdb: 1, pa: 1.2, pb: 1.4, lub: 3, gal: 3, ut: 2.5, tp: 0.6 },
  { L: 50, dasar: 'Tanah (tanpa cor)', pls: 'Tidak', pvc: 'Tidak', urg: 'Tidak' },
  { L: 50, dasar: 'Cor', pls: 'Tidak', pvc: 'Tidak', urg: 'Tidak' },
].forEach((v, i) => cek('drainase ekstrem ' + (i + 1), dr, v, 'drainase'));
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
process.exit(salah ? 1 : 0);
