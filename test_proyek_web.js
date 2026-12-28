'use strict';
// Uji ujung-ke-ujung Simpan proyek dan Buka proyek di halaman web (jsdom).
const fs = require('fs'),
  path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
require('./test_font.js');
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
  cap.teks = String(parts[0]);
};
w.URL.createObjectURL = () => 'blob:x';
w.URL.revokeObjectURL = () => {};
w.HTMLAnchorElement.prototype.click = function () {
  cap.nama = this.download;
};
w.confirm = () => true;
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
  const sel = D.getElementById('jenis');
  sel.value = 'paving';
  fire(sel, 'change');
  await sleep(500);
  const jh = D.querySelector('#formData [data-jminggu]');
  jh.value = '17';
  fire(jh, 'input');
  const p0 = D.querySelector('#formData [data-d="0"]');
  p0.value = 'Paving Jalan Dusun Tes';
  fire(p0, 'input');
  await sleep(500);
  D.getElementById('btnSimpanProyek').click();
  const snap = JSON.parse(cap.teks || '{}');
  cek(
    'simpan: berkas dibuat dengan nama dari pekerjaan',
    /^Proyek_RAB_Paving_Jalan_Dusun_Tes_\d{4}-\d{2}-\d{2}\.rabdesa\.json$/.test(cap.nama || ''),
    cap.nama,
  );
  cek(
    'simpan: memuat isian terakhir (durasi 17, jenis paving)',
    JSON.parse(snap.data.rab_data).jminggu === '17' && JSON.parse(snap.data.rab_data).kind === 'paving',
  );
  // kosongkan penyimpanan lalu buka berkas
  w.localStorage.clear();
  const inp = D.getElementById('fileProyek');
  Object.defineProperty(inp, 'files', { value: [new w.File([cap.teks], 'p.json', { type: 'application/json' })], configurable: true });
  fire(inp, 'change');
  await sleep(300);
  const d = JSON.parse(w.localStorage.getItem('rab_data') || '{}');
  cek('buka: isian pulih ke penyimpanan', d.jminggu === '17' && d.kind === 'paving' && d['0'] === 'Paving Jalan Dusun Tes');
  // berkas salah ditolak dan tidak menghapus apa pun
  w.localStorage.setItem('rab_data', '{"x":1}');
  Object.defineProperty(inp, 'files', { value: [new w.File(['{"app":"lain"}'], 'x.json')], configurable: true });
  fire(inp, 'change');
  await sleep(300);
  cek(
    'buka: berkas salah ditolak',
    w.localStorage.getItem('rab_data') === '{"x":1}' && /bukan berkas proyek/i.test(D.getElementById('infoProyek').textContent),
    D.getElementById('infoProyek').textContent,
  );
  // setelah halaman dimuat ulang dengan isi hasil buka proyek, formulir terisi kembali
  const snap2 = JSON.parse(cap.teks);
  const dom2 = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/', virtualConsole: vc });
  const w2 = dom2.window;
  for (const [k, v] of Object.entries(snap2.data)) w2.localStorage.setItem(k, v);
  w2.fetch = w.fetch;
  const o2 = w2.document.createElement.bind(w2.document);
  w2.document.createElement = t => (t === 'canvas' ? createCanvas(1, 1) : o2(t));
  w2.eval(fs.readFileSync(path.join(__dirname, 'docs/engine.js'), 'utf8'));
  w2.eval(fs.readFileSync(path.join(__dirname, 'docs/app.js'), 'utf8'));
  w2.document.dispatchEvent(new w2.Event('DOMContentLoaded'));
  for (let i = 0; i < 200 && !w2.__ready; i++) await sleep(50);
  await sleep(500);
  cek(
    'muat ulang: jenis, durasi, dan nama pekerjaan terisi dari proyek',
    w2.document.getElementById('jenis').value === 'paving' &&
      w2.document.querySelector('#formData [data-jminggu]').value === '17' &&
      w2.document.querySelector('#formData [data-d="0"]').value === 'Paving Jalan Dusun Tes',
    w2.document.getElementById('jenis').value + ' / ' + w2.document.querySelector('#formData [data-jminggu]').value,
  );
  process.exit(gagal ? 1 : 0);
})();
