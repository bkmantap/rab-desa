'use strict';
// Uji ujung-ke-ujung halaman web (docs/) memakai jsdom.
//   node web_test.js <jenis> <keluaran.xlsx> [isi-harga]
// Mengisi formulir, (opsional) mengisi semua harga satuan lewat tabel harga,
// mencetak ringkasan, lalu menyimpan file Excel yang "diunduh".
const fs = require('fs'),
  path = require('path'),
  os = require('os');
const { JSDOM, VirtualConsole } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
require('./test_font.js');

const [, , jenis = 'cor', out = path.join(os.tmpdir(), 'web_out.xlsx'), isiHarga] = process.argv;
const html = fs.readFileSync(path.join(__dirname, 'docs/index.html'), 'utf8').replace(/<script src="app\.js[^>]*><\/script>/, '');
const vc = new VirtualConsole();
vc.sendTo(console);
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/', virtualConsole: vc });
const w = dom.window;
const captured = {};
w.fetch = async u => ({
  json: async () => JSON.parse(fs.readFileSync(path.join(__dirname, /standar/.test(u) ? 'docs/standar.json' : 'docs/data.json'), 'utf8')),
});
const orig = w.document.createElement.bind(w.document);
w.document.createElement = t => (t === 'canvas' ? createCanvas(1, 1) : orig(t));
w.Blob = function (parts) {
  captured.buf = Buffer.from(parts[parts.length - 1]);
};
w.URL.createObjectURL = () => 'blob:x';
w.URL.revokeObjectURL = () => {};
w.HTMLAnchorElement.prototype.click = function () {
  captured.name = this.download;
};
w.eval(fs.readFileSync(path.join(__dirname, 'docs/engine.js'), 'utf8'));
w.eval(fs.readFileSync(path.join(__dirname, 'docs/app.js'), 'utf8'));
w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const wait = async cond => {
  for (let i = 0; i < 400; i++) {
    if (cond()) return true;
    await sleep(50);
  }
  return false;
};
const D = w.document;
const fire = (e, t) => e.dispatchEvent(new w.Event(t, { bubbles: true }));

(async () => {
  if (!(await wait(() => w.__ready))) throw new Error('aplikasi tidak siap');
  const sel = D.getElementById('jenis');
  sel.value = jenis;
  fire(sel, 'change');
  await sleep(600);
  const setv = (k, v) => {
    const e = D.querySelector(`#formInput [data-k="${k}"]`);
    if (e) {
      e.value = v;
      fire(e, e.tagName === 'SELECT' ? 'change' : 'input');
    }
  };
  if (process.env.BAGIAN) {
    // contoh: BAGIAN=tpt,cor -> tambah bagian untuk tiap jenis; ukuran bagian pertama diubah, lalu pindah-pindah
    const btnAdd = () => [...D.querySelectorAll('#bagBar button')].find(b => /Tambah/.test(b.textContent));
    for (const k of process.env.BAGIAN.split(',')) {
      btnAdd().click();
      await sleep(300);
      sel.value = k;
      fire(sel, 'change');
      await sleep(300);
      setv('L', '25');
    }
    const tabs = [...D.querySelectorAll('#bagBar button')].filter(b => /^Tipe/.test(b.textContent));
    console.log('tab tipe:', tabs.map(b => b.textContent).join(', '), '| judul:', D.getElementById('judulUkuran').textContent);
    tabs[0].click();
    await sleep(300);
    setv('L', '20');
    console.log('pekerjaan:', D.querySelector('[data-d="0"]').value);
  }
  if (jenis === 'cor') {
    setv('L', '1.250');
    setv('jdl', '5');
    setv('wt', 'M6');
    setv('dj', 'Besi ulir');
  }
  {
    const sk = D.getElementById('dt_5'),
      sd = D.getElementById('dt_3');
    const ok = sk && sk.tagName === 'SELECT' && sk.options.length === 20;
    sk.value = 'Duduksampeyan';
    fire(sk, 'change');
    console.log(ok ? 'LULUS' : 'GAGAL', 'dropdown kecamatan', sk.options.length - 2, '| desa Duduksampeyan:', sd.options.length - 2);
    sd.value = 'Kemudi';
    fire(sd, 'change');
    console.log('nilai tersimpan:', D.querySelector('[data-d="5"]').value, '/', D.querySelector('[data-d="3"]').value);
  }
  if (process.env.LANGSIR) {
    const k = D.getElementById('lgJarak');
    k.value = process.env.LANGSIR;
    fire(k, 'input');
  }
  if (process.env.K3) {
    const k = D.querySelector('[data-k3]');
    k.value = process.env.K3;
    fire(k, 'input');
  }
  D.querySelectorAll('#formData [data-d]').forEach(e => {
    if (e.dataset.d === '3' || e.dataset.d === '5') return;
    const m = { 3: 'Kemudi', 5: 'Duduksampean', 7: 'Ahmad Fauzi', 8: 'Budi Santoso', 9: 'Slamet Riyadi', 2: '150.000.000' };
    if (m[e.dataset.d]) {
      e.value = m[e.dataset.d];
      fire(e, 'input');
    }
  });
  await sleep(600);
  if (isiHarga) {
    const SP = require('./src/specs/' + jenis + '.js');
    const AH = JSON.parse(fs.readFileSync(path.join(__dirname, 'docs/data.json'), 'utf8')).ahsp;
    const spec = typeof SP === 'function' ? SP(AH) : SP;
    D.querySelectorAll('#hargaBody tr').forEach(tr => {
      const lab = tr.querySelector('label');
      const inp = tr.querySelector('input[type=text]');
      if (!lab || !inp) return;
      const nm = lab.textContent.toLowerCase();
      const p = /pengukuran/.test(nm) ? 200000 : spec.testPrice(nm) || 1000;
      inp.value = p.toLocaleString('id-ID');
      fire(inp, 'input');
    });
    await sleep(800);
  }
  if (process.env.STD) {
    // uji Standar Harga Kabupaten: kecamatan -> wilayah, samakan semua, lalu ubah satu harga agar muncul warna
    const rowsOf = () => [...D.querySelectorAll('#hargaBody tr')].filter(tr => tr.querySelector('label'));
    const ringkas = () => rowsOf().filter(tr => tr.querySelector('.cstd').textContent !== '-').length;
    console.log(
      'wilayah bahan:',
      D.getElementById('wlB').options[0].textContent,
      '| upah:',
      D.getElementById('wlU').options[0].textContent,
    );
    console.log('baris punya standar:', ringkas(), 'dari', rowsOf().length);
    D.getElementById('btnSama').click();
    await sleep(800);
    const ada = rowsOf().filter(tr => tr.querySelector('.csm input') && tr.querySelector('.csm input').checked).length;
    console.log(
      'disamakan:',
      ada,
      '| baris berwarna:',
      D.querySelectorAll('#hargaBody tr.sd-merah,#hargaBody tr.sd-kuning,#hargaBody tr.sd-oranye').length,
    );
    const t = rowsOf().find(tr => tr.querySelector('.csm input') && tr.querySelector('.csm input').checked);
    for (const [f, nm] of [
      [1.3, 'merah'],
      [0.75, 'kuning'],
      [0.5, 'oranye'],
      [1, 'tanpa'],
    ]) {
      const inp = t.querySelector('input[type=text]');
      const std = parseFloat(t.querySelector('.cstd').textContent.replace(/\./g, '').replace(',', '.'));
      inp.value = String(Math.round(std * f * 100) / 100).replace('.', ',');
      fire(inp, 'input');
      console.log(
        ' ',
        nm,
        '->',
        ['sd-merah', 'sd-kuning', 'sd-oranye'].filter(c => t.classList.contains(c)).join('') || 'tidak berwarna',
        t.querySelector('.csel').textContent,
      );
    }
    if (process.env.STD === 'balik') {
      const inp = t.querySelector('input[type=text]');
      inp.value = '';
      fire(inp, 'input');
    }
  }
  console.log(
    'kelompok:',
    [...D.querySelectorAll('#formInput fieldset')]
      .map(
        f =>
          (f.hidden ? '(sembunyi) ' : '') +
          f.querySelector('legend').textContent.trim() +
          '[' +
          [...f.querySelectorAll('[data-fk]')].filter(x => !x.hidden).length +
          '/' +
          f.querySelectorAll('[data-fk]').length +
          ']',
      )
      .join(' | '),
  );
  if (process.env.TOGGLE) {
    // semua pilihan Ya/Tidak ke "Tidak": isian lanjutan harus tersembunyi, ringkasan tetap jalan
    D.querySelectorAll('#formInput select').forEach(e => {
      if ([...e.options].some(o => o.value === 'Tidak')) {
        e.value = 'Tidak';
        fire(e, 'change');
      }
    });
    await sleep(800);
    console.log(
      'setelah semua Tidak:',
      [...D.querySelectorAll('#formInput fieldset')]
        .map(f =>
          f.hidden
            ? '(sembunyi)'
            : f.querySelector('legend').textContent.trim() + '[' + [...f.querySelectorAll('[data-fk]')].filter(x => !x.hidden).length + ']',
        )
        .join(' | '),
    );
    console.log('status ringkasan:', D.getElementById('ringStatus').textContent || 'ok', '|', D.getElementById('barTotal').textContent);
  }
  const ring = D.getElementById('ringkasan');
  console.log('cek:', [...ring.querySelectorAll('.cek li')].map(li => li.textContent.trim()).join(' | '));
  console.log(
    'ringkasan:',
    [...ring.querySelectorAll('dt')].map((dt, i) => dt.textContent + ' = ' + ring.querySelectorAll('dd')[i].textContent).join(' | ') ||
      ring.querySelector('.warn')?.textContent,
  );
  const pr = [...ring.querySelectorAll('p')].map(p => p.textContent).join(' ');
  if (pr) console.log('catatan:', pr);
  console.log('bilah:', D.getElementById('barTotal').textContent, '|', D.getElementById('barHarga').textContent);
  D.getElementById('btnBuat').click();
  await wait(() => /Selesai|Gagal/.test(D.getElementById('status').textContent));
  console.log('status:', D.getElementById('status').textContent);
  if (captured.buf) {
    fs.writeFileSync(out, captured.buf);
    console.log('file', captured.name, captured.buf.length, 'byte');
  }
  const dd = ring.querySelectorAll('dd');
  if (dd.length) fs.writeFileSync(out + '.total', dd[dd.length - 1].textContent);
})().catch(e => {
  console.error('GAGAL', e);
  process.exit(1);
});
