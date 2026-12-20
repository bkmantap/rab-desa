'use strict';
// Uji sheet Jadwal: bobot total 100%, jadwal sah, dan kurva kumulatif berakhir di 100% untuk semua jenis dan gabungan tipe.
const fs = require('fs'),
  path = require('path');
const { build } = require('./src/engine.js');
const { makeEvaluator } = require('./src/evaluate.js');
const AH0 = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/ahsp_ck.json'), 'utf8'));
const AH = Array.isArray(AH0) ? Object.fromEntries(AH0.map(x => [x.kode, x])) : AH0;
const pages = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/pages_ck.json'), 'utf8'));
const J = require('./src/jadwal.js');
let gagal = 0;
const spec = k => {
  const S = require('./src/specs/' + k + '.js');
  return typeof S === 'function' ? S(AH) : S;
};
const cek = (nama, parts, hari, kind) => {
  const X = build(parts[0].spec, {
    AH,
    pages,
    logo: null,
    test: true,
    images: {},
    parts: parts.length > 1 ? parts : null,
    jadwal: { hari, kebutuhan: true },
  });
  const ev = makeEvaluator(X.wb);
  const ws = X.wb.getWorksheet('Jadwal');
  const N = J.mingguDari(hari);
  const ck = X.META.jadwalCek.replace(/^'Jadwal'!/, '');
  const v = ev.get('Jadwal!' + ck);
  const ok = ws && /^OK/.test(String(v)) && ws.getRow(0 + 15).getCell(10 + N - 1).value === N;
  console.log((ok ? 'LULUS ' : 'GAGAL ') + 'jadwal ' + nama + ' (' + hari + ' hari = ' + N + ' minggu): ' + v);
  if (!ok) gagal++;
  // jadwal kebutuhan: total per minggu tiap komponen sama dengan Rekap Kebutuhan
  const cs = X.META.kebutuhanChecks || [];
  const bad = cs.filter(c => ev.get(c) !== 'OK');
  const ok2 = cs.length > 10 && bad.length === 0 && true;
  console.log((ok2 ? 'LULUS ' : 'GAGAL ') + 'kebutuhan ' + nama + ': ' + cs.length + ' komponen, beda ' + bad.length);
  if (!ok2) gagal++;
};
// sheet yang sudah ada tidak boleh berubah karena sheet jadwal/kebutuhan ditambahkan
const sama = (nama, mk) => {
  const base = mk(null);
  const plus = mk({ hari: 60, kebutuhan: true });
  const dump = ws => {
    const o = {};
    ws.eachRow({ includeEmpty: false }, (row, r) =>
      row.eachCell({ includeEmpty: false }, (c, n) => {
        const v = c.value;
        o[r + ':' + n] = JSON.stringify(v && typeof v === 'object' && 'formula' in v ? [v.formula] : v);
      }),
    );
    return o;
  };
  let beda = 0;
  base.wb.eachSheet(ws => {
    const a = dump(ws),
      b = dump(plus.wb.getWorksheet(ws.name));
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) beda++;
  });
  const urut =
    base.wb.worksheets.map(x => x.name).join('|') ===
    plus.wb.worksheets
      .map(x => x.name)
      .filter(n => !/^Jadwal/.test(n))
      .join('|');
  const ok = beda === 0 && urut;
  console.log((ok ? 'LULUS ' : 'GAGAL ') + 'sheet lama tidak berubah ' + nama + ': sel beda ' + beda + ', urutan ' + urut);
  if (!ok) gagal++;
};
for (const k of ['drainase', 'jembatan', 'box'])
  sama(k, jd => build(spec(k), { AH, pages, logo: null, test: true, images: {}, jadwal: jd }));

for (const k of ['drainase', 'uditch', 'paving', 'cor', 'tpt', 'box', 'jembatan']) cek(k, [{ spec: spec(k), images: {}, label: '' }], 60);
cek('drainase 1 minggu', [{ spec: spec('drainase'), images: {}, label: '' }], 5);
cek('drainase 52 minggu', [{ spec: spec('drainase'), images: {}, label: '' }], 999);
cek(
  'drainase+uditch',
  [
    { spec: spec('drainase'), images: {}, label: '' },
    { spec: spec('uditch'), images: {}, label: '' },
  ],
  90,
);
// jadwal rusak (selesai < mulai) harus ditandai PERIKSA
{
  const X = build(spec('drainase'), { AH, pages, logo: null, test: true, images: {}, jadwal: { hari: 60 } });
  X.wb.getWorksheet('Jadwal').getCell('G16').value = 5;
  X.wb.getWorksheet('Jadwal').getCell('H16').value = 3;
  const v = makeEvaluator(X.wb).get('Jadwal!' + X.META.jadwalCek.replace(/^'Jadwal'!/, ''));
  const ok = /^PERIKSA/.test(String(v));
  console.log((ok ? 'LULUS ' : 'GAGAL ') + 'jadwal rusak ditandai: ' + v);
  if (!ok) gagal++;
}
// usulan: selalu dalam batas 1..N dan selesai >= mulai
for (const n of [1, 2, 4, 9, 13, 52])
  for (const u of J.usulan(['Galian', 'Pasangan batu', 'Plesteran', 'Bongkar bekisting', 'Urugan sirtu sisi', 'Pengukuran'], n))
    if (u.mulai < 1 || u.selesai > n || u.selesai < u.mulai) {
      gagal++;
      console.log('GAGAL usulan n=' + n + ' ' + JSON.stringify(u));
    }
process.exit(gagal ? 1 : 0);
