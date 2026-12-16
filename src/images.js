'use strict';
// Membuat gambar untuk sheet Gambar dan Backup Volume. cc = fungsi pembuat canvas (Node atau browser).
const R = require('./drawings3.js');
const { Scene } = require('./draw.js');
function nodePng(S, cc) {
  const k = S.crop(cc);
  return { buffer: k.c.toBuffer('image/png'), width: k.W, height: k.H };
}
function browserPng(S, cc) {
  const k = S.crop(cc);
  return { base64: k.c.toDataURL('image/png').split(',')[1], width: k.W, height: k.H };
}
// opt: {hl: huruf notasi yang disorot, notasiOnly: hanya gambar bernotasi}
function makeImages(kind, spec, values, cc, toImg, opt = {}) {
  const d = {},
    N = {};
  spec.inputs.forEach(i => {
    d[i.k] = values && values[i.k] !== undefined && values[i.k] !== '' ? values[i.k] : i.v;
    N[i.k] = i.n;
  });
  const set = R[kind];
  const ver = (v, lb) => (set[v] ? toImg(set[v](cc, d, N, lb), cc) : null);
  const out = opt.notasiOnly
    ? {}
    : {
        tampak: ver('denah', false),
        memanjang: ver('memanjang', false),
        melintang: ver('melintang', false),
        detail: ver('detail', false),
      };
  Scene.hl = opt.hl || null;
  out.notasi = [];
  out.notasiInfo = [];
  [
    ['melintang', 'Potongan melintang'],
    ['memanjang', 'Potongan memanjang'],
    ['denah', 'Tampak atas'],
  ].forEach(([v, judul]) => {
    Scene.sink = new Set();
    const im = ver(v, true);
    const tok = new Set();
    Scene.sink.forEach(t => t.split(/[\s,=()]+/).forEach(w => w && tok.add(w)));
    Scene.sink = null;
    if (im) {
      out.notasi.push(im);
      out.notasiInfo.push({ judul, kode: [...tok] });
    }
  });
  if (opt.notasiOnly && set.detail) {
    const im = ver('detail', false);
    if (im) {
      out.notasi.push(im);
      out.notasiInfo.push({ judul: 'Detail', kode: [] });
    }
  }
  Scene.hl = null;
  return out;
}
module.exports = { makeImages, nodePng, browserPng };
