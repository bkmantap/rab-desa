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
  const sama = D1.getElementById('btnSama');
  if (sama) sama.click();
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
  await sleep(600);
  const ringBefore = D2.getElementById('ringkasan').textContent;
  cek('tanpa perubahan: ringkasan menyatakan belum ada perubahan', /Belum ada perubahan/.test(ringBefore));
  const c = k => D2.querySelector('#formCco [data-k="' + k + '"]');
  cek('isian awal terbawa (panjang 151,45)', c('L') && c('L').value === '151,45', c('L') && c('L').value);
  c('L').value = '170,5';
  fire(w2, c('L'), 'input');
  c('Bj').value = '3';
  fire(w2, c('Bj'), 'input');
  await sleep(900);
  const ring = D2.getElementById('ringkasan').textContent;
  cek('ringkasan memuat total CCO dan pekerjaan yang berubah', /Total RAB CCO/.test(ring) && /Pekerjaan yang berubah/.test(ring));
  cek('kotak yang diubah diberi tanda', c('L').classList.contains('diubah') && c('Bj').classList.contains('diubah'));
  cek('tombol Buat aktif', !D2.getElementById('btnBuat').disabled);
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
  cek('workbook memuat sheet CCO dan RAB', !!ws && !!wb.getWorksheet('RAB'));
  let alasan = false;
  ws.eachRow(r => r.eachCell(cl => (alasan = alasan || cl.value === 'Menyesuaikan kondisi lapangan')));
  cek('alasan perubahan tercetak di sheet CCO', alasan);
  cek('author Claude', wb.creator === 'Claude');
  // berkas rusak ditolak
  const bad = new w2.File(['{"bukan":"proyek"}'], 'x.json');
  Object.defineProperty(inp, 'files', { value: [bad], configurable: true });
  fire(w2, inp, 'change');
  await sleep(300);
  cek('berkas bukan proyek ditolak', /bukan berkas proyek/i.test(D2.getElementById('infoMuat').textContent), D2.getElementById('infoMuat').textContent);
  console.log(gagal ? 'GAGAL ' + gagal : 'SEMUA LULUS');
  process.exit(gagal ? 1 : 0);
})();
