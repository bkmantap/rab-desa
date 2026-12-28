'use strict';
// Uji sheet CCO: selisih tambah/kurang = selisih total, nilai CCO sama dengan RAB, sheet lain tidak berubah.
const fs = require('fs'),
  path = require('path');
const { build } = require('./src/engine.js');
const { makeEvaluator } = require('./src/evaluate.js');
const C = require('./src/cco.js');
const AH0 = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/ahsp_ck.json'), 'utf8'));
const AH = Array.isArray(AH0) ? Object.fromEntries(AH0.map(x => [x.kode, x])) : AH0;
const pages = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/pages_ck.json'), 'utf8'));
let gagal = 0;
const lapor = (ok, t) => {
  console.log((ok ? 'LULUS ' : 'GAGAL ') + t);
  if (!ok) gagal++;
};
const spec = k => {
  const S = require('./src/specs/' + k + '.js');
  return typeof S === 'function' ? S(AH) : Object.assign({}, S, { inputs: S.inputs.map(i => Object.assign({}, i)) });
};
// satu bagian: jenis + isian ukuran (kunci -> nilai)
const bagian = (kind, ov, label) => {
  const sp = spec(kind);
  const vals = {};
  for (const i of sp.inputs) {
    if (ov && ov[i.k] !== undefined) i.v = ov[i.k];
    vals[i.k] = i.v;
  }
  return { spec: sp, vals, label: label || '', images: {} };
};
const bangun = (parts, cco) => {
  const X = build(parts[0].spec, { AH, pages, logo: null, test: true, images: {}, parts: parts.length > 1 ? parts : null, jadwal: null, cco });
  X.ws.mdp.getCell('B6').value = 100000000;
  return X;
};
const dump = (X, skip) => {
  const o = {};
  X.wb.eachSheet(ws => {
    if (ws.name === skip) return;
    ws.eachRow({ includeEmpty: false }, (row, r) =>
      row.eachCell({ includeEmpty: false }, (c, k) => {
        const v = c.value;
        o[ws.name.replace('Gambar CCO', 'Gambar') + '!' + r + ',' + k] = typeof v === 'string' ? JSON.stringify(v.replace(/ \(CCO\)$/, '')) : v && typeof v === 'object' && v.formula ? '=' + v.formula : JSON.stringify(v);
      }),
    );
  });
  return o;
};
const uji = (nama, awalP, ccoP) => {
  const Xa = bangun(awalP, null);
  const awal = C.ambilAwal(Xa, makeEvaluator(Xa.wb));
  const ukuran = C.bandingUkuran(awalP, ccoP);
  const Xc = bangun(ccoP, { awal, ukuran });
  const Xn = bangun(ccoP, null);
  const w = Xc.wb.getWorksheet('CCO');
  lapor(!!w, nama + ': sheet CCO dibuat (' + (w ? Xc.META.cco.n : 0) + ' pekerjaan, ' + ukuran.length + ' ukuran berubah)');
  if (!w) return;
  // sheet lain tidak berubah
  const a = dump(Xc, 'CCO'),
    b = dump(Xn, 'CCO');
  const kk = Object.keys(a).filter(k => a[k] !== b[k]).concat(Object.keys(b).filter(k => !(k in a)));
  lapor(kk.length === 0, nama + ': sheet lain tidak berubah (' + Object.keys(a).length + ' sel, beda ' + kk.length + ')');
  // Backup Volume: Data Input dan Rincian Perhitungan tersembunyi, Cek Spesifikasi dan format RAB terlihat
  {
    const bv = Xc.wb.getWorksheet('Backup Volume');
    const st = { di: [], rinc: [], cek: [], fmt: [] };
    bv.eachRow({ includeEmpty: false }, (row, r) => {
      const v = String(row.getCell(1).value || '');
      const key = v === 'Data Input' ? 'di' : v === 'Rincian Perhitungan Volume' ? 'rinc' : /^Cek Spesifikasi/.test(v) ? 'cek' : v === 'BACKUP VOLUME (FORMAT RAB)' ? 'fmt' : null;
      if (key) st[key].push(!!row.hidden);
    });
    lapor(st.di.length > 0 && st.di.every(x => x) && st.rinc.every(x => x) && st.cek.length > 0 && st.cek.every(x => !x) && st.fmt.every(x => !x), nama + ': Backup Volume menyembunyikan data input dan rincian');
  }
  const ev = makeEvaluator(Xc.wb);
  const M = Xc.META.cco;
  const g = c => ev.get('CCO!' + c);
  const nilai = (c, r) => (typeof g(c + r) === 'number' ? g(c + r) : 0);
  // total CCO di sheet CCO = JUMLAH BIAYA RAB
  const rabBiaya = ev.get(Xc.META.biaya);
  lapor(Math.abs(g('R' + M.rJ) - rabBiaya) < 0.01, nama + ': jumlah biaya CCO = RAB (' + Math.round(g('R' + M.rJ)) + ')');
  lapor(Math.abs(g('G' + M.rJ) - awal.biaya) < 0.01, nama + ': jumlah biaya awal = RAB awal (' + Math.round(awal.biaya) + ')');
  // tambah + kurang = selisih total
  const tk = nilai('I', M.rJ) + nilai('K', M.rJ);
  lapor(Math.abs(tk - (g('R' + M.rJ) - g('G' + M.rJ))) < 0.01, nama + ': tambah + kurang = selisih total (' + Math.round(tk) + ')');
  // tiap baris: R = harga CCO RAB
  let ok = true;
  for (let r = M.first; r <= M.last; r++) {
    const d = g('R' + r) - g('G' + r);
    const t = nilai('I', r) + nilai('K', r);
    if (Math.abs(d - t) > 0.01) ok = false;
    if (typeof g('R' + r) !== 'number' || typeof g('G' + r) !== 'number') ok = false;
  }
  lapor(ok, nama + ': setiap baris tambah/kurang = selisih jumlah');
  console.log('   cek pagu awal/cco: ' + g('G' + M.rC) + ' / ' + g('R' + M.rC) + ', selisih ' + Math.round(g('G' + M.rS)) + ' / ' + Math.round(g('R' + M.rS)));
  return { Xc, ev, M };
};
// 0. struktur XML: urutan elemen sheetPr sesuai skema (Excel menolak outlinePr setelah pageSetUpPr), outlineLevelRow terisi
async function ujiXml() {
  const JSZip = require('jszip');
  for (const [nama, P] of [
    ['satu tipe', [bagian('paving', {})]],
    ['dua tipe', [bagian('paving', {}), bagian('drainase', {})]],
  ]) {
    const X = bangun(P, null);
    const zip = await JSZip.loadAsync(await X.wb.xlsx.writeBuffer());
    let salah = 0,
      adaOutline = false;
    for (const f of Object.keys(zip.files).filter(f => /^xl\/worksheets\/sheet\d+\.xml$/.test(f))) {
      const x = await zip.file(f).async('string');
      const sp = /<sheetPr>(.*?)<\/sheetPr>/.exec(x);
      if (sp && /<pageSetUpPr[^>]*\/><outlinePr/.test(sp[1])) salah++;
      if (/outlineLevel="[1-7]"/.test(x) || /outlineLevelRow="[1-7]"/.test(x)) adaOutline = true;
    }
    lapor(salah === 0, nama + ': urutan elemen sheetPr sesuai skema (' + salah + ' salah)');
    lapor(!adaOutline, nama + ': tidak ada pengelompokan baris (tanpa tombol 1 2 + di tepi kiri)');
  }
}
// 1. paving seperti contoh: 151,45 x 3,5 menjadi 170,5 x 3, tebal 6 cm
uji(
  'paving',
  [bagian('paving', { L: 151.45, Bj: 3.5, tebal: '6 cm' })],
  [bagian('paving', { L: 170.5, Bj: 3, tebal: '6 cm' })],
);
// 2. tidak ada perubahan: semua tambah/kurang kosong
{
  const r = uji('tanpa perubahan', [bagian('paving', { L: 100 })], [bagian('paving', { L: 100 })]);
  if (r) lapor(Math.abs(r.ev.get('CCO!G' + r.M.rJ) - r.ev.get('CCO!R' + r.M.rJ)) < 0.01, 'tanpa perubahan: total awal = total CCO');
}
// 3. jenis lain
uji('drainase', [bagian('drainase', {})], [bagian('drainase', { L: 150 })]);
uji('tpt', [bagian('tpt', {})], [bagian('tpt', { L: 80 })]);
// 3b. semua jenis: ubah dua isian angka pertama (x1,2 dan x0,9)
for (const k of ['uditch', 'cor', 'box', 'jembatan']) {
  const sp = spec(k);
  const num = sp.inputs.filter(i => typeof i.v === 'number' && !i.f).slice(0, 2);
  const ov = {};
  num.forEach((i, n) => (ov[i.k] = +(i.v * (n ? 0.9 : 1.2)).toFixed(3)));
  uji(k, [bagian(k, {})], [bagian(k, ov)]);
}
// 3c. pekerjaan hanya ada di satu sisi: plesteran drainase Ya -> Tidak (baris hilang = kurang), Tidak -> Ya (baris baru = tambah)
for (const [dari, ke, arah] of [['Ya', 'Tidak', 'K'], ['Tidak', 'Ya', 'I']]) {
  const r = uji('item satu sisi ' + dari + '>' + ke, [bagian('drainase', { pls: dari })], [bagian('drainase', { pls: ke })]);
  if (r) {
    let n = 0;
    for (let row = r.M.first; row <= r.M.last; row++) if (typeof r.ev.get('CCO!' + arah + row) === 'number') n++;
    lapor(n > 0, 'item satu sisi ' + dari + '>' + ke + ': ada baris ' + (arah === 'K' ? 'kurang' : 'tambah') + ' (' + n + ')');
  }
}
// 4. dua tipe
uji(
  'dua tipe',
  [bagian('paving', { L: 100 }), bagian('drainase', {})],
  [bagian('paving', { L: 120 }), bagian('drainase', { L: 90 })],
);
ujiXml().then(() => {
  console.log(gagal ? 'GAGAL ' + gagal : 'SEMUA LULUS');
  process.exit(gagal ? 1 : 0);
});
