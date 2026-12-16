'use strict';
// Kegiatan dengan beberapa bagian (tipe). Harga Satuan, AHSP, Master Koefisien dipakai bersama (gabungan semua bagian);
// Backup Volume dan Gambar dibuat per bagian; RAB berisi blok gabungan dan blok per bagian.
const core = require('./core.js'),
  core2 = require('./core2.js'),
  out = require('./out.js'),
  gambar = require('./gambar.js'),
  names = require('./names.js');

// spesifikasi gabungan: hanya untuk sheet bersama (Master Koefisien, Harga Satuan, AHSP)
function unionSpec(parts, withPart) {
  const specs = parts.map(p => p.spec);
  const U = Object.assign({}, specs[0]);
  U.codes = [...new Set(specs.flatMap(s => s.codes))];
  U.unitCode = Object.assign({}, ...specs.map(s => s.unitCode || {}));
  U.derived = Object.assign({}, ...specs.map(s => s.derived || {}));
  U.extraAH = Object.assign({}, ...specs.map(s => s.extraAH || {}));
  U.ppnDefault = [...new Set(specs.flatMap(s => s.ppnDefault || []))];
  U.rename = specs.flatMap(s => s.rename || []);
  const ek = new Map();
  specs.forEach((s, i) =>
    (s.extraKeys || []).forEach(e => {
      if (ek.has(e.key)) return;
      ek.set(e.key, typeof e.disp === 'function' ? Object.assign({}, e, { disp: X => withPart(i, () => e.disp(X)) }) : e);
    }),
  );
  U.extraKeys = [...ek.values()];
  const tb = new Map();
  specs.forEach(s => (s.tables || []).forEach(t => tb.has(t.id) || tb.set(t.id, t)));
  U.tables = [...tb.values()];
  U.testPrice = (n, k) => {
    for (const s of specs) {
      const v = s.testPrice ? s.testPrice(n, k) : null;
      if (v != null) return v;
    }
    return null;
  };
  U.pekerjaan = [...new Set(specs.map(s => s.pekerjaan))].join(' dan ');
  U.hsWideD = Math.max(...specs.map(s => s.hsWideD || 40));
  U.dynamic = null;
  return U;
}

function build(parts, opts) {
  const n = parts.length;
  let X;
  const withPart = (i, fn) => {
    const p = parts[i];
    const keep = { rep: X.rep, repL: X.repL, CELL: X.CELL, VF: X.VF, spec: X.spec, bv: names.SH.bv };
    names.setBagian(i, n);
    Object.assign(X, p.st);
    try {
      return fn();
    } finally {
      Object.assign(X, keep);
      names.SH.bv = keep.bv;
    }
  };
  const U = unionSpec(parts, withPart);
  X = core.init(U, opts);
  X.parts = parts;
  const base = Object.assign({}, opts);
  const { wb, ws } = X;
  // lembar Backup Volume dan Gambar per bagian
  parts.forEach((p, i) => {
    names.setBagian(i, n);
    if (i === 0) {
      ws.bv.name = names.SH.bv;
      ws.gb.name = names.SH.gb;
      p.bv = ws.bv;
      p.gb = ws.gb;
    } else {
      p.bv = wb.addWorksheet(names.SH.bv);
      p.gb = wb.addWorksheet(names.SH.gb);
    }
  });
  const use = i => {
    const p = parts[i];
    names.setBagian(i, n);
    X.spec = p.spec;
    X.ws.bv = p.bv;
    X.ws.gb = p.gb;
    X.opts = Object.assign({}, base, { images: p.images });
    X.bagLabel = 'TIPE ' + (i + 1);
    X.gbPeta = i === 0;
    if (p.st) Object.assign(X, p.st);
  };
  core.setupMDP(X);
  core.setupCover(X);
  core.setupMaster(X);
  const checks = [];
  parts.forEach((p, i) => {
    p.spec = Object.assign({}, p.spec, { bvTitle: p.spec.bvTitle + ' - TIPE ' + (i + 1) + (p.label ? ' (' + p.label + ')' : '') });
    X.CELL = {};
    X.VF = {};
    X.VFL = {};
    use(i);
    core2.setupBackup(X);
    p.st = { CELL: X.CELL, VF: X.VF, VFL: X.VFL, rep: X.rep, repL: X.repL, t0: X.t0, bvLast: X.bvLast, spec: p.spec };
    (X.META.checks || []).forEach(c => checks.push(Object.assign({}, c, { label: 'Tipe ' + (i + 1) + ': ' + c.label })));
  });
  X.META.checks = checks;
  X.spec = U;
  core2.setupHarga(X);
  out.setupAHSP(X);
  out.makeItems(X);
  const ITEMS = [];
  parts.forEach((p, i) => {
    use(i);
    if (p.spec.dynamic) p.spec.dynamic(X);
    p.st = Object.assign(p.st, { rep: X.rep });
    const its = p.spec.items(X);
    its.forEach(it => {
      it.grp = i;
      const c0 = it.coef;
      it.coef = k => withPart(i, () => c0(k));
      it.nm0 = it.nm;
      it.nm = '[Tipe ' + (i + 1) + '] ' + it.nm;
      ITEMS.push(it);
    });
  });
  X.ITEMS = ITEMS;
  X.NG = n;
  out.setupTerbilang(X);
  out.setupSwakelola(X);
  out.setupRAB(X);
  out.setupRekap(X);
  parts.forEach((p, i) => {
    use(i);
    gambar.setup(X);
  });
  X.wb.calcProperties = { fullCalcOnLoad: true };
  return X;
}
module.exports = { build, unionSpec };
