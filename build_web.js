'use strict';
// Membuat folder docs/ (siap GitHub Pages): npm run build
// Hasil: index.html, style.css, data.json, app.js (formulir, kecil), engine.js (mesin Excel, dimuat belakangan)
const fs = require('fs');
const esbuild = require('esbuild');
const { build } = require('./src/engine.js');

const AHfull = JSON.parse(fs.readFileSync('data/ahsp_ck.json', 'utf8'));
const full = Array.isArray(AHfull) ? Object.fromEntries(AHfull.map(x => [x.kode, x])) : AHfull;
const pages = JSON.parse(fs.readFileSync('data/pages_ck.json', 'utf8'));

// catat analisa AHSP yang benar-benar dipakai ketujuh jenis pekerjaan, agar data.json kecil
const used = new Set();
const AHp = new Proxy(full, {
  get(t, k) {
    if (typeof k === 'string' && t[k]) used.add(k);
    return t[k];
  },
});
for (const k of ['drainase', 'uditch', 'paving', 'cor', 'tpt', 'box', 'jembatan']) {
  const SP = require('./src/specs/' + k + '.js');
  const spec = typeof SP === 'function' ? SP(AHp) : SP;
  build(spec, { AH: AHp, pages, logo: null, test: false, images: {} });
}
const ahsp = {};
for (const c of used) ahsp[c] = full[c];
const pg = {};
for (const c of used) {
  const b = c.split('-')[0];
  if (pages[b]) pg[b] = pages[b];
}

fs.mkdirSync('docs', { recursive: true });
fs.copyFileSync('data/standar_harga.json', 'docs/standar.json');
fs.writeFileSync(
  'docs/data.json',
  JSON.stringify({
    wilayah: JSON.parse(fs.readFileSync('data/wilayah_gresik.json', 'utf8')),
    ahsp,
    pages: pg,
    logo: fs.readFileSync('data/logo_gresik.jpeg').toString('base64'),
  }),
);

const common = {
  bundle: true,
  minify: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2019'],
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
};
esbuild.buildSync(Object.assign({ entryPoints: ['web/main.js'], outfile: 'docs/app.js' }, common));
esbuild.buildSync(
  Object.assign(
    { entryPoints: ['web/engine-entry.js'], outfile: 'docs/engine.js', alias: { exceljs: require.resolve('exceljs/dist/exceljs.min.js') } },
    common,
  ),
);

esbuild.buildSync(
  Object.assign({ entryPoints: ['web/peta-ui.js'], outfile: 'docs/peta.js', loader: { '.png': 'dataurl', '.svg': 'dataurl' } }, common),
);

esbuild.buildSync(Object.assign({ entryPoints: ['web/cco.js'], outfile: 'docs/cco.js' }, common));

// versi (hash isi) dipasang pada alamat file agar cache browser tidak menahan versi lama
const crypto = require('crypto');
const h = crypto.createHash('sha1');
for (const f of [
  'docs/app.js',
  'docs/engine.js',
  'docs/peta.js',
  'docs/cco.js',
  'docs/peta.css',
  'docs/data.json',
  'docs/standar.json',
  'web/style.css',
  'web/index.html',
  'web/cco.html',
  'web/jejak.js',
  'web/ikon.svg',
])
  h.update(fs.readFileSync(f));
const VER = h.digest('hex').slice(0, 8);
fs.writeFileSync('docs/index.html', fs.readFileSync('web/index.html', 'utf8').replace(/__VER__/g, VER));
fs.writeFileSync('docs/cco.html', fs.readFileSync('web/cco.html', 'utf8').replace(/__VER__/g, VER));
fs.copyFileSync('web/style.css', 'docs/style.css');
fs.copyFileSync('web/jejak.js', 'docs/jejak.js');
fs.copyFileSync('web/ikon.svg', 'docs/ikon.svg');
console.log('versi', VER);
const kb = f => (fs.statSync(f).size / 1e3).toFixed(0) + ' KB';
console.log(
  'docs siap:',
  Object.keys(ahsp).length,
  'analisa AHSP; app.js',
  kb('docs/app.js') + '; engine.js',
  kb('docs/engine.js') + '; data.json',
  kb('docs/data.json'),
);
