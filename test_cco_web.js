'use strict';
// Uji ujung-ke-ujung halaman CCO (jsdom): susun RAB di halaman RAB, simpan proyek, buka di halaman CCO, ubah ukuran, buat Excel.
const fs = require('fs'),
  path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
require('./test_font.js');
const ExcelJS = require('exceljs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let gagal = 0;
const cek = (n, ok, x) => {
  console.log((ok ? 'LULUS ' : 'GAGAL ') + n + (x ? ': ' + x : ''));
  if (!ok) gagal++;
};
const baca = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
function buatDom(halaman, skrip, cap) {
  const html = baca('docs/' + halaman).replace(/<script src="[^"]*"[^>]*><\/script>/g, '');
  const w = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/', virtualConsole: new VirtualConsole() }).window;
  w.fetch = async u => ({ json: async () => JSON.parse(baca(/standar/.test(u) ? 'docs/standar.json' : 'docs/data.json')) });
  const orig = w.document.createElement.bind(w.document);
  w.document.createElement = t => (t === 'canvas' ? createCanvas(1, 1) : orig(t));
  w.Blob = function (parts) {
    cap.parts = parts;
  };
  w.URL.createObjectURL = () => 'blob:x';
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () {
    cap.nama = this.download;
  };
  w.confirm = () => true;
  w.eval(baca('docs/engine.js'));
  w.eval(baca('docs/' + skrip));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  return w;
}
const fire = (w, e, t) => e.dispatchEvent(new w.Event(t, { bubbles: true }));
(async () => {
  // 1. halaman RAB: paving 151,45 x 3,5, harga dari standar, simpan proyek
  const cap1 = {};
  const w1 = buatDom('index.html', 'app.js', cap1);
  const D1 = w1.document;
  for (let i = 0; i < 200 && !w1.__ready; i++) await sleep(50);
  const sel = D1.getElementById('jenis');
  sel.value = 'paving';
  fire(w1, sel, 'change');
  await sleep(400);
  const set = (k, v) => {
    const c = D1.querySelector('#formInput [data-k="' + k + '"]');
    c.value = v;
    fire(w1, c, c.tagName === 'SELECT' ? 'change' : 'input');
  };
  set('L', '151,45');
  set('Bj', '3,5');
  set('tebal', '6 cm');
  const dset = (i, v) => {
    const c = D1.querySelector('#formData [data-d="' + i + '"]');
    c.value = v;
    fire(w1, c, 'input');
  };
  dset(0, 'Pavingisasi Jalan Dusun');
  dset(2, '100.000.000');
  await sleep(300);
  // isi harga: setiap baris harga diberi nilai (Rp 10.000 + 1.000 x nomor baris)
  [...D1.querySelectorAll('#hargaBody tr')]
    .filter(tr => tr.querySelector('input[type=text]'))
    .forEach((tr, i) => {
      const x = tr.querySelector('input[type=text]');
      x.value = String(10000 + 1000 * i);
      fire(w1, x, 'input');
    });
  await sleep(300);
  D1.getElementById('btnSimpanProyek').click();
  const teks = String(cap1.parts[0]);
  cek('proyek disimpan', teks.includes('rab_data'));
  // 2. halaman CCO
  const cap2 = {};
  const w2 = buatDom('cco.html', 'cco.js', cap2);
  const D2 = w2.document;
  const inp = D2.getElementById('fileProyek');
  Object.defineProperty(inp, 'files', { value: [new w2.File([teks], 'p.json', { type: 'application/json' })], configurable: true });
  fire(w2, inp, 'change');
  for (let i = 0; i < 100 && D2.getElementById('isi').hidden; i++) await sleep(100);
  cek('form CCO tampil setelah berkas dibuka', !D2.getElementById('isi').hidden, D2.getElementById('infoMuat').textContent);
  await sleep(1100);
  const ringBefore = D2.getElementById('ringkasan').textContent;
  cek('tanpa perubahan: belum ada gambar', /belum ada gambar perubahan/.test(D2.getElementById('gambarCco').textContent));
  cek('tanpa perubahan: ringkasan menyatakan belum ada perubahan', /Belum ada perubahan/.test(ringBefore));
  const c = k => D2.querySelector('#formCco [data-k="' + k + '"]');
  cek('isian awal terbawa (panjang 151,45)', c('L') && c('L').value === '151,45', c('L') && c('L').value);
  c('L').value = '170,5';
  fire(w2, c('L'), 'input');
  c('Bj').value = '3';
  fire(w2, c('Bj'), 'input');
  await sleep(900);
  const ring = D2.getElementById('ringkasan').textContent;
  const gb = D2.getElementById('gambarCco');
  for (let i = 0; i < 60 && !gb.querySelector('.pasang'); i++) await sleep(100);
  const imgs = [...gb.querySelectorAll('img')];
  cek('gambar perubahan tampil (batang, tumpang, semula, menjadi)', imgs.length === 4 && imgs.every(x => /^data:image\/png/.test(x.src) && x.alt), imgs.length + ' gambar');
  gb.querySelector('button').click();
  cek('pandangan lain tampil setelah tombol ditekan', gb.querySelectorAll('.pasang').length >= 3, gb.querySelectorAll('.pasang').length + ' pasang');
  cek('ringkasan memuat total CCO dan pekerjaan yang berubah', /Total RAB CCO/.test(ring) && /Pekerjaan yang berubah/.test(ring));
  cek('kotak yang diubah diberi tanda', c('L').classList.contains('diubah') && c('Bj').classList.contains('diubah'));
  cek('tombol Buat aktif', !D2.getElementById('btnBuat').disabled);
  cek('bilah bawah menampilkan total CCO', /RAB CCO Rp [\d.]+/.test(D2.getElementById('barTotal').textContent) && /selisih/.test(D2.getElementById('barHarga').textContent), D2.getElementById('barTotal').textContent + ' | ' + D2.getElementById('barHarga').textContent);
  cek('teks status: selisih RAB awal dan RAB CCO', /Selisih RAB awal dan RAB CCO/.test(ring) && !/Cek pagu RAB CCO/.test(ring));
  const hin = [...D2.querySelectorAll('#tblHarga tbody tr')].find(tr => /paving/i.test(tr.dataset.cari)).querySelector('input');
  cek('daftar harga satuan tersedia', !!hin && D2.querySelectorAll('#tblHarga tbody tr').length > 5, D2.querySelectorAll('#tblHarga tbody tr').length + ' baris');
  const totalSebelum = D2.getElementById('barTotal').textContent;
  hin.value = '999.999';
  fire(w2, hin, 'input');
  await sleep(900);
  cek('harga diubah: penanda dan jumlah muncul', /1 harga diubah/.test(D2.getElementById('cntHarga').textContent), D2.getElementById('cntHarga').textContent);
  cek('harga diubah: total CCO berubah', D2.getElementById('barTotal').textContent !== totalSebelum, totalSebelum + ' -> ' + D2.getElementById('barTotal').textContent);
  D2.getElementById('cAlasan').value = 'Menyesuaikan kondisi lapangan';
  fire(w2, D2.getElementById('cAlasan'), 'input');
  await sleep(700);
  D2.getElementById('btnBuat').click();
  for (let i = 0; i < 200 && !cap2.nama; i++) await sleep(100);
  cek('berkas diunduh', /^CCO_paving\.xlsx$/.test(cap2.nama || ''), cap2.nama);
  const buf = Buffer.concat(cap2.parts.map(p => Buffer.from(p)));
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const ws = wb.getWorksheet('CCO');
  cek('workbook memuat sheet CCO, Gambar CCO, Gambar Perubahan, dan RAB', !!ws && !!wb.getWorksheet('RAB') && !!wb.getWorksheet('Gambar CCO') && !!wb.getWorksheet('Gambar Perubahan') && wb.getWorksheet('Gambar Perubahan').getImages().length > 4);
  let alasan = false;
  ws.eachRow(r => r.eachCell(cl => (alasan = alasan || cl.value === 'Menyesuaikan kondisi lapangan')));
  cek('alasan perubahan tercetak di sheet CCO', alasan);
  let judulHarga = false;
  ws.eachRow(r => r.eachCell(cl => (judulHarga = judulHarga || cl.value === 'PERUBAHAN HARGA SATUAN')));
  cek('tabel perubahan harga tercetak di sheet CCO', judulHarga);
  cek('author DCKPKP Kab. Gresik', wb.creator === 'DCKPKP Kab. Gresik' && wb.lastModifiedBy === 'DCKPKP Kab. Gresik');
  // laporan pelaksanaan dari RAB CCO
  const ambil = () => D2.getElementById('statusLaporan').textContent;
  cap2.nama = null;
  D2.getElementById('btnLaporan').click();
  await sleep(100);
  cek('laporan tanpa tanggal mulai ditolak', /tanggal mulai/.test(ambil()) && !cap2.nama, ambil());
  D2.getElementById('lapMulai').value = '2027-08-09';
  D2.getElementById('btnLaporan').click();
  for (let i = 0; i < 100 && !cap2.nama; i++) await sleep(100);
  cek('laporan CCO diunduh', cap2.nama === 'Laporan_Pelaksanaan_CCO_paving.xlsx', cap2.nama + ' ' + ambil());
  const lap = new ExcelJS.Workbook();
  await lap.xlsx.load(Buffer.concat(cap2.parts.map(p => Buffer.from(p))));
  const dp = lap.getWorksheet('Data Proyek');
  let pav = null;
  for (let r = 20; dp.getCell('A' + r).value !== 'JUMLAH'; r++) if (/paving block/i.test(dp.getCell('A' + r).value)) pav = dp.getCell('C' + r).value;
  cek('laporan memakai volume CCO (170,5 x 3 m)', Math.abs(pav - 511.5) < 1e-6, String(pav));
  const barTotal = +D2.getElementById('barTotal').textContent.replace(/[^\d]/g, '');
  cek('biaya laporan sama dengan total RAB CCO', dp.getCell('B5').value === barTotal && /RAB CCO/.test(dp.getCell('A5').value), dp.getCell('B5').value + ' / ' + barTotal);
  // berkas rusak ditolak
  const bad = new w2.File(['{"bukan":"proyek"}'], 'x.json');
  Object.defineProperty(inp, 'files', { value: [bad], configurable: true });
  fire(w2, inp, 'change');
  await sleep(300);
  cek('berkas bukan proyek ditolak', /bukan berkas proyek/i.test(D2.getElementById('infoMuat').textContent), D2.getElementById('infoMuat').textContent);
  console.log(gagal ? 'GAGAL ' + gagal : 'SEMUA LULUS');
  process.exit(gagal ? 1 : 0);
})();
