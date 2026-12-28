'use strict';
// pemakaian: node run_multi.js <keluaran.xlsx> <jenis[:k=v,k=v]> <jenis[:k=v]> ...
const fs = require('fs'),
  path = require('path');
const { build } = require('./src/engine.js');
const { createCanvas } = require('@napi-rs/canvas');
require('./test_font.js');
const { makeImages, nodePng } = require('./src/images.js');
const [, , outFile, ...defs] = process.argv;
const AH = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/ahsp_ck.json'), 'utf8'));
const AHm = Array.isArray(AH) ? Object.fromEntries(AH.map(x => [x.kode, x])) : AH;
const pages = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/pages_ck.json'), 'utf8'));
const logo = fs.readFileSync(path.join(__dirname, 'data/logo_gresik.jpeg'));
const parts = defs.map(d => {
  const [kind, kv] = d.split(':');
  const SP = require('./src/specs/' + kind + '.js');
  const spec = typeof SP === 'function' ? SP(AHm) : SP;
  const ov = {};
  for (const p of (kv || '').split(',').filter(Boolean)) {
    const [k, v] = p.split('=');
    const inp = spec.inputs.find(i => i.k === k);
    if (inp) {
      delete inp.f;
      inp.v = isNaN(+v) ? v : +v;
      ov[k] = inp.v;
    }
  }
  const images = process.env.NOIMG ? {} : makeImages(kind, spec, ov, createCanvas, nodePng);
  return { spec, images, label: '' };
});
const X = build(parts[0].spec, {
  AH: AHm,
  pages,
  logo,
  test: true,
  parts,
  jadwal: process.env.JADWAL ? { minggu: +process.env.JADWAL, kebutuhan: !!process.env.KEB } : null,
});
X.wb.xlsx.writeFile(outFile).then(() => console.log('tersimpan', outFile, X.wb.worksheets.map(s => s.name).join(' | ')));
