'use strict';
const core = require('./core.js'),
  core2 = require('./core2.js'),
  out = require('./out.js'),
  gambar = require('./gambar.js'),
  jadwal = require('./jadwal.js');
function build(spec, opts) {
  if (opts.parts && opts.parts.length > 1) return require('./multi.js').build(opts.parts, opts);
  const X = core.init(spec, opts);
  core.setupMDP(X);
  core.setupCover(X);
  core.setupMaster(X);
  core2.setupBackup(X);
  core2.setupHarga(X);
  out.setupAHSP(X);
  out.makeItems(X);
  if (spec.dynamic) spec.dynamic(X);
  X.ITEMS = spec.items(X);
  X.SECS = [{ items: X.ITEMS, title: null }];
  out.setupTerbilang(X);
  out.setupSwakelola(X);
  out.setupRAB(X);
  out.setupRekap(X);
  gambar.setup(X);
  jadwal.setupJadwal(X);
  require('./jadwal_kebutuhan.js').setupKebutuhan(X);
  require('./cco.js').setupCCO(X);
  require('./banding.js').namaiGambarCCO(X);
  require('./banding.js').setupGambarPerubahan(X);
  X.wb.calcProperties = { fullCalcOnLoad: true };
  return X;
}
module.exports = { build };
