'use strict';
// Uji tombol Buat Laporan Pelaksanaan di halaman RAB (jsdom).
const fs = require('fs'),
  path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
require('./test_font.js');
const ExcelJS = require('exceljs');
const html = fs.readFileSync(path.join(__dirname, 'docs/index.html'), 'utf8').replace(/<script src="app\.js[^>]*><\/script>/, '');
const vc = new VirtualConsole();
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/', virtualConsole: vc });
const w = dom.window;
const cap = {};
w.fetch = async u => ({
  json: async () => JSON.parse(fs.readFileSync(path.join(__dirname, /standar/.test(u) ? 'docs/standar.json' : 'docs/data.json'), 'utf8')),
});
const orig = w.document.createElement.bind(w.document);
w.document.createElement = t => (t === 'canvas' ? createCanvas(1, 1) : orig(t));
w.Blob = function (parts) {
  cap.isi = parts[0];
};
w.URL.createObjectURL = () => 'blob:x';
w.URL.revokeObjectURL = () => {};
w.HTMLAnchorElement.prototype.click = function () {
  cap.nama = this.download;
};
w.eval(fs.readFileSync(path.join(__dirname, 'docs/engine.js'), 'utf8'));
w.eval(fs.readFileSync(path.join(__dirname, 'docs/app.js'), 'utf8'));
w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const D = w.document;
const fire = (e, t) => e.dispatchEvent(new w.Event(t, { bubbles: true }));
let gagal = 0;
const cek = (n, ok, x) => {
  console.log((ok ? 'LULUS ' : 'GAGAL ') + n + (x ? ': ' + x : ''));
  if (!ok) gagal++;
};
(async () => {
  for (let i = 0; i < 200 && !w.__ready; i++) await sleep(50);
  const status = () => D.getElementById('statusLaporan').textContent;
  const klik = async () => {
    D.getElementById('btnLaporan').click();
    for (let i = 0; i < 400 && (await sleep(50), D.getElementById('btnLaporan').disabled); i++);
  };
  const isi = (sel, v, t = 'input') => {
    const e = D.querySelector(sel);
    e.value = v;
    fire(e, t);
  };
  await sleep(500);
  await klik();
  cek('tanpa tanggal mulai ditolak', /tanggal mulai/.test(status()) && !cap.nama, status());
  isi('#lapMulai', '2027-08-09', 'change');
  await klik();
  cek('harga kosong ditolak', /harga kosong/.test(status()) && !cap.nama, status());

  for (const kind of ['drainase', 'uditch', 'paving', 'cor', 'tpt', 'box', 'jembatan']) {
    cap.isi = null;
    isi('#jenis', kind, 'change');
    await sleep(500);
    isi('#formData [data-jminggu]', '6');
    isi('#formData [data-d="0"]', 'Pekerjaan Tes');
    isi('#formData [data-d="3"]', 'Tes');
    D.getElementById('btnSama').click();
    await sleep(800);
    // harga yang tidak ada di standar diisi angka tes
    D.querySelectorAll('#hargaBody input[type=text]').forEach(e => {
      if (e.value) return;
      e.value = '10.000';
      fire(e, 'input');
      fire(e, 'change');
    });
    await sleep(500);
    await klik();
    if (!cap.isi) {
      cek(kind + ': berkas dibuat', false, status());
      continue;
    }
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(cap.isi));
    const dp = wb.getWorksheet('Data Proyek');
    let n = 0;
    while (dp.getCell('A' + (20 + n)).value !== 'JUMLAH') n++;
    const v = k => dp.getCell(k).value;
    let lewat = 0; // seluruh pekerjaan harus berharga dan berada dalam 6 minggu
    for (let r = 20; r < 20 + n; r++) if (!(v('C' + r) > 0 && v('D' + r) > 0 && v('H' + r) >= 1 && v('I' + r) <= 6)) lewat++;
    const mgg = [];
    wb.getWorksheet('Laporan Mingguan').eachRow(r => r.getCell(1).value === 'TOTAL' && mgg.push(1));
    cek(
      kind + ': berkas laporan dari RAB',
      wb.worksheets.length === 9 &&
        n > 3 &&
        !lewat &&
        mgg.length === 6 &&
        v('B4') === 'Pekerjaan Tes' &&
        v('B8') === 'Tes' &&
        v('B5') > 0 &&
        !wb.getWorksheet('Isi Harian').getCell('A5').value,
      n + ' pekerjaan, ' + cap.nama + ', total ' + v('B5'),
    );
  }
  cek('tanggal mulai tersimpan bersama proyek', /2027-08-09/.test(w.localStorage.getItem('rab_laporan') || ''));
  process.exit(gagal ? 1 : 0);
})();
