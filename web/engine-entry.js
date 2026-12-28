'use strict';
// Bundel kedua (docs/engine.js): mesin Excel, gambar, dan penghitung rumus.
// Dimuat setelah formulir tampil agar halaman cepat terbuka di HP.
const { build } = require('../src/engine.js');
const { makeImages, browserPng } = require('../src/images.js');
const { gambarPerubahan, gambarCCO } = require('../src/banding.js');
const { laporanDariRAB } = require('../src/laporan.js');
const { makeEvaluator, isErr } = require('../src/evaluate.js');
window.RABEngine = { build, makeImages, browserPng, makeEvaluator, isErr, gambarPerubahan, gambarCCO, laporanDariRAB };
window.dispatchEvent(new Event('rab-engine-ready'));
