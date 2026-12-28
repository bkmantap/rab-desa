'use strict';
// Uji gambar perubahan CCO: ukuran yang berubah (dan hanya itu) ditandai, tidak ada tulisan rusak, dan sheet "Gambar CCO" dan "Gambar Perubahan" terisi.
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('fs'),
  path = require('path');
require('./test_font.js');
const ExcelJS = require('exceljs');
const { build } = require('./src/engine.js');
const { makeEvaluator } = require('./src/evaluate.js');
const C = require('./src/cco.js');
const G = require('./src/banding.js');
const baca = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const { ahsp: AH, pages } = baca('docs/data.json');
// kanvas besar harus dibuang tiap variasi, kalau tidak memori kanvas habis
require('v8').setFlagsFromString('--expose-gc');
const buang = require('vm').runInNewContext('gc');
let gagal = 0;
const lapor = (ok, t) => {
  console.log((ok ? 'LULUS ' : 'GAGAL ') + t);
  if (!ok) gagal++;
};
const bagian = (kind, ov, label) => {
  const S = require('./src/specs/' + kind + '.js');
  const sp = typeof S === 'function' ? S(AH) : Object.assign({}, S, { inputs: S.inputs.map(i => Object.assign({}, i)) });
  const vals = {};
  for (const i of sp.inputs) {
    if (ov[i.k] !== undefined) i.v = ov[i.k];
    if (!i.f || ov[i.k] !== undefined) vals[i.k] = i.v;
  }
  return { kind, spec: sp, vals, label: label || '', images: {} };
};
const banding = (a, b) => G.gambarPerubahan(createCanvas, a, b, C.bandingUkuran([a], [b]));
// 1. pencocokan tulisan
{
  const [a, b] = G.bedaTulisan(['0,15', '3,50', '0,15', 'Pasir t = 0,05'], ['0,15', '3,00', '0,15', 'Pasir t = 0,05']);
  lapor([...a].join() === '1' && [...b].join() === '1', 'hanya angka yang berubah ditandai');
  const [c, d] = G.bedaTulisan(['1,00', 'Pasir t = 0,05'], ['1,00', '0,20', 'Pasir t = 0,10']);
  lapor([...c].join() === '1' && [...d].sort().join() === '1,2', 'ukuran tambahan dan keterangan baru ditandai');
}
// 2. tanpa perubahan: tidak ada gambar
lapor(banding(bagian('paving', {}), bagian('paving', {})) === null, 'tanpa perubahan: tidak ada gambar');
// 4. perubahan lebar dan panjang paving terlihat pada pandangan yang tepat
{
  const a = bagian('paving', { L: 151.45, Bj: 3.5 }),
    h = banding(a, bagian('paving', { L: 170.5, Bj: 3.5 })),
    h2 = banding(a, bagian('paving', { L: 151.45, Bj: 3 }));
  lapor(h.tumpang === null && h.sama.includes('POTONGAN MELINTANG'), 'hanya panjang berubah: potongan melintang tidak ditandai berubah');
  lapor(
    h.pandang.some(p => p.judul === 'POTONGAN MEMANJANG'),
    'hanya panjang berubah: potongan memanjang ditandai',
  );
  lapor(
    !!h2.tumpang && h2.pandang.some(p => p.judul === 'POTONGAN MELINTANG'),
    'lebar berubah: potongan melintang ditumpangkan dan ditandai',
  );
}
(async () => {
  // 3. semua jenis pekerjaan: setiap ukuran angka dan setiap pilihan diubah satu per satu
  for (const k of ['drainase', 'uditch', 'paving', 'cor', 'tpt', 'box', 'jembatan']) {
    const awal = bagian(k, {});
    let n = 0,
      rusak = [];
    for (const i of bagian(k, {}).spec.inputs) {
      const list = i.opts || (typeof i.list === 'string' ? i.list.split(',') : null);
      const lain = list
        ? list.find(v => String(v) !== String(i.v))
        : typeof i.v === 'number' && !i.f
          ? +(i.v * 1.1).toFixed(4) || 0.1
          : undefined;
      if (lain === undefined) continue;
      n++;
      buang();
      await new Promise(r => setImmediate(r)); // memberi waktu memori kanvas dilepas
      try {
        const h = banding(awal, bagian(k, { [i.k]: typeof i.v === 'number' ? +lain : lain }));
        if (h) [...h.diagram, h.tumpang, ...h.pandang.flatMap(p => [p.semula, p.menjadi])].forEach(c => c && (c.width = c.height = 1));
        if (!h || !h.diagram.length || h.pandang.length + h.sama.length !== 4) rusak.push(i.k);
      } catch (e) {
        rusak.push(i.k + ' (' + e.message + ')');
      }
    }
    lapor(
      !rusak.length,
      'gambar perubahan ' + k + ': ' + n + ' isian diubah satu per satu' + (rusak.length ? ', rusak: ' + rusak.join(', ') : ''),
    );
  }
  // 5. Excel satu tipe dan dua tipe (salah satu tidak berubah)
  const toImg = c => ({ buffer: c.toBuffer('image/png'), width: c.width, height: c.height });
  for (const [nama, A, B, bag] of [
    ['satu tipe', [bagian('paving', { Bj: 3.5 })], [bagian('paving', { Bj: 3, L: 170.5 })], 1],
    [
      'dua tipe',
      [bagian('paving', {}, 'Jalan'), bagian('drainase', {}, 'Saluran')],
      [bagian('paving', {}, 'Jalan'), bagian('drainase', { td: 1 }, 'Saluran')],
      1,
    ],
  ]) {
    const mk = (P, cco) =>
      build(P[0].spec, { AH, pages, logo: null, test: true, images: {}, parts: P.length > 1 ? P : null, jadwal: null, cco });
    const Xa = mk(A, null);
    const awal = C.ambilAwal(Xa, makeEvaluator(Xa.wb));
    const gambar = G.gambarCCO(createCanvas, toImg, A, B, C.bandingUkuran);
    lapor(gambar.length === bag, nama + ': gambar hanya untuk tipe yang berubah (' + gambar.map(g => g.judul).join('; ') + ')');
    const X = mk(B, { awal, ukuran: C.bandingUkuran(A, B), gambar });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await X.wb.xlsx.writeBuffer());
    const w = wb.getWorksheet('Gambar Perubahan'),
      urut = wb.worksheets.map(s => s.name);
    const gc = B.length > 1 ? 'Gambar CCO 2' : 'Gambar CCO',
      ic = urut.indexOf('CCO');
    lapor(!!w && urut[ic + 1] === gc && urut[ic + 2] === 'Gambar Perubahan', nama + ': urutan sheet CCO, ' + gc + ', Gambar Perubahan');
    lapor(B.length > 1 ? urut.includes('Gambar 1') : !urut.includes('Gambar'), nama + ': gambar tipe yang tidak berubah tetap di sheet Gambar');
    let judul = false;
    wb.getWorksheet(gc).eachRow(r => r.eachCell(c => (judul = judul || c.value === 'POTONGAN MELINTANG A-A (CCO)')));
    lapor(judul, nama + ': kop gambar kerja bertanda CCO');
    const im = w ? w.getImages() : [];
    const harap = gambar.reduce((t, g) => t + g.hasil.diagram.length + (g.hasil.tumpang ? 1 : 0) + 2 * g.hasil.pandang.length, 0);
    lapor(im.length === harap && harap > 3, nama + ': semua gambar masuk (' + im.length + ')');
    // gambar tidak saling menimpa dan tidak keluar dari kolom A-L
    const kotak = im.map(i => [i.range.tl.nativeRow, i.range.br.nativeRow, i.range.br.nativeCol]).sort((x, y) => x[0] - y[0]);
    lapor(
      kotak.every((k, i) => k[2] <= 12 && (!i || k[0] >= kotak[i - 1][1])),
      nama + ': gambar tidak saling menimpa',
    );
    const X0 = mk(B, { awal, ukuran: C.bandingUkuran(A, B) });
    lapor(!X0.wb.getWorksheet('Gambar Perubahan'), nama + ': tanpa gambar, sheet tidak dibuat');
    if (process.env.SIMPAN) await X.wb.xlsx.writeFile(path.join(process.env.SIMPAN, 'cco_' + nama.replace(' ', '_') + '.xlsx'));
  }
  console.log(gagal ? 'GAGAL ' + gagal : 'SEMUA LULUS');
  process.exit(gagal ? 1 : 0);
})();
