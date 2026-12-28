'use strict';
// Kegiatan dengan beberapa bagian (tipe). Harga Satuan, AHSP, Master Koefisien dipakai bersama (gabungan semua bagian);
// Backup Volume dan Gambar dibuat per bagian; RAB berisi blok gabungan dan blok per bagian.
const core = require('./core.js'),
  core2 = require('./core2.js'),
  out = require('./out.js'),
  gambar = require('./gambar.js'),
  jadwal = require('./jadwal.js'),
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
  parts.forEach(p => (p.spec0 = p.spec));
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
    p.bv = ws.bv;
    if (i === 0) {
      ws.gb.name = names.SH.gb;
      p.gb = ws.gb;
    } else p.gb = wb.addWorksheet(names.SH.gb);
  });
  const use = i => {
    const p = parts[i];
    names.setBagian(i, n);
    X.spec = p.spec;
    X.ws.bv = p.bv;
    X.ws.gb = p.gb;
    X.opts = Object.assign({}, base, { images: p.images });
    X.bagLabel = 'TIPE ' + (i + 1) + (p.label ? ' - ' + p.label : '');
    X.gbPeta = i === 0;
    if (p.st) Object.assign(X, p.st);
  };
  core.setupMDP(X);
  core.setupCover(X);
  core.setupMaster(X);
  const checks = [];
  // sheet Backup Volume: rekap gabungan volume di atas, lalu satu tabel lengkap per tipe
  const wbv = ws.bv;
  const fmtItems = p => (p.spec.format || []).filter(f => f.item).map(f => ({ label: f.label, unit: f.unit, key: f.key, lines: f.lines || [] }));
  const uni = [];
  parts.forEach(p =>
    fmtItems(p).forEach(f => uni.some(u => u.label === f.label && u.unit === f.unit) || uni.push({ label: f.label, unit: f.unit })),
  );
  core.titleBv(
    wbv,
    'BACKUP VOLUME',
    'Tabel I = rekap dan backup volume (format RAB) gabungan semua tipe. Tabel II = rincian per tipe (isi sel KUNING). Ukuran dalam meter.',
  );
  const rSum = core.hdrBlock(X, wbv, 'M');
  const rBody = rSum + 2 + uni.length;
  const nl = u => parts.filter(p => fmtItems(p).some(x => x.label === u.label && x.unit === u.unit)).length;
  const rFmt = rBody + 2; // judul tabel format RAB gabungan
  const fmtRows = 4 + uni.reduce((a, u) => a + 2 + nl(u), 0);
  let nextStart = rFmt + fmtRows + 3;
  parts.forEach((p, i) => {
    p.spec = Object.assign({}, p.spec, {
      bvTitle: 'II.' + (i + 1) + ' ' + p.spec.bvTitle + ' - TIPE ' + (i + 1) + (p.label ? ' (' + p.label + ')' : ''),
    });
    X.CELL = {};
    X.VF = {};
    X.VFL = {};
    X.bvStart = nextStart;
    use(i);
    core2.setupBackup(X);
    nextStart = X.bvLast + 5;
    p.st = { CELL: X.CELL, VF: X.VF, VFL: X.VFL, rep: X.rep, repL: X.repL, t0: X.t0, bvLast: X.bvLast, spec: p.spec };
    (X.META.checks || []).forEach(c => checks.push(Object.assign({}, c, { label: 'Tipe ' + (i + 1) + ': ' + c.label })));
  });
  X.bvStart = null;
  {
    const U2 = require('./util.js');
    const { put: put2, FILL: F2, head: head2, grid: grid2, COLS: C2 } = U2;
    for (let c = 1; c <= 13; c++) put2(wbv, C2(c) + rSum, null, { fill: F2.hdr });
    put2(wbv, 'A' + rSum, 'I. REKAP VOLUME GABUNGAN SEMUA TIPE', { bold: true, color: 'FFFFFF', fill: F2.hdr });
    const hd = ['No', 'Uraian', 'Satuan'].concat(
      parts.map((_, i) => 'Tipe ' + (i + 1)),
      ['Total'],
    );
    head2(wbv, rSum + 1, hd);
    uni.forEach((u, k) => {
      const r = rSum + 2 + k;
      put2(wbv, 'A' + r, k + 1);
      put2(wbv, 'B' + r, u.label);
      put2(wbv, 'C' + r, u.unit);
      const cells = [];
      parts.forEach((p, i) => {
        const f = fmtItems(p).find(x => x.label === u.label && x.unit === u.unit);
        const c = C2(4 + i);
        put2(wbv, c + r, f && p.st.VF[f.key] ? '=' + p.st.VF[f.key] : 0, { fmt: '#,##0.000' });
        cells.push(c + r);
      });
      put2(wbv, C2(4 + parts.length) + r, '=' + cells.join('+'), { bold: true, fmt: '#,##0.000' });
    });
    grid2(wbv, rSum + 1, 1, rSum + 1 + uni.length, 4 + parts.length, true);
    // tabel format RAB gabungan: tiap item, satu baris per tipe, lalu total
    const { font: ft } = U2;
    const a1 = wbv.getCell('A' + rFmt);
    a1.value = 'I.b BACKUP VOLUME (FORMAT RAB) GABUNGAN SEMUA TIPE';
    a1.font = ft({ bold: true, size: 12 });
    const h = (rng, text, r) => {
      const [a, b0] = rng.split(':');
      const b = b0 || a;
      for (let c = a.charCodeAt(0) - 64; c <= b.charCodeAt(0) - 64; c++)
        put2(wbv, C2(c) + r, null, { bold: true, color: 'FFFFFF', fill: F2.hdr });
      if (b !== a) wbv.mergeCells(`${a}${r}:${b}${r}`);
      const cc = wbv.getCell(a + r);
      cc.value = text;
      cc.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    };
    let rr = rFmt + 1;
    [
      ['A', 'NO'],
      ['B', 'URAIAN'],
      ['C:G', 'DIMENSI'],
      ['H:K', 'Lain'],
      ['L', 'VOLUME'],
      ['M', 'SAT'],
    ].forEach(([rg, t]) => h(rg, t, rr));
    rr++;
    ['', '', 'P', 'L', 'T', 'Jlh', 'Luas', 'Lain 1 (phi)', 'Lain 2', 'Lain 3', 'Lain 4', '', ''].forEach((t, i) =>
      put2(wbv, C2(1 + i) + rr, t || null, { bold: true, color: 'FFFFFF', fill: F2.hdr, al: { horizontal: 'center' } }),
    );
    for (const col of ['A', 'B', 'L', 'M']) wbv.mergeCells(`${col}${rr - 1}:${col}${rr}`);
    rr++;
    const g0 = rr;
    uni.forEach((u, k) => {
      put2(wbv, 'A' + rr, k + 1, { al: { horizontal: 'center' } });
      put2(wbv, 'B' + rr, u.label, { bold: true, al: { wrapText: true } });
      rr++;
      const first = rr;
      parts.forEach((p, i) => {
        const f = fmtItems(p).find(x => x.label === u.label && x.unit === u.unit);
        if (!f || !p.st.VF[f.key]) return;
        // salin tiap baris rincian tipe ini (dimensi P, L, T, Jlh, Luas, Lain) dengan merujuk ke tabel per tipe
        const ref = p.st.VF[f.key];
        const pre = ref.slice(0, ref.lastIndexOf('!') + 1);
        const tot = parseInt(/\$L\$(\d+)$/.exec(ref)[1], 10);
        const n0 = f.lines.length;
        const tp = 'Tipe ' + (i + 1) + (p.label ? ' - ' + p.label : '');
        if (!n0) {
          put2(wbv, 'B' + rr, tp, { al: { wrapText: true } });
          put2(wbv, 'L' + rr, '=' + ref, { fmt: '#,##0.000' });
          put2(wbv, 'M' + rr, u.unit);
          rr++;
          return;
        }
        f.lines.forEach((l, k) => {
          const src = tot - n0 + k;
          put2(wbv, 'B' + rr, tp + (l.sub ? ': ' + l.sub : ''), { al: { wrapText: true } });
          for (const col of 'CDEFGHIJK')
            put2(wbv, col + rr, l.dims && l.dims[col] ? `=${pre}${col}${src}` : null, { fmt: '#,##0.000' });
          put2(wbv, 'L' + rr, `=IF(COUNT(C${rr}:K${rr})=0,0,PRODUCT(C${rr}:G${rr},I${rr}:K${rr})*IF(H${rr}="",1,PI()/4*H${rr}^2))`, { fmt: '#,##0.000' });
          put2(wbv, 'M' + rr, u.unit);
          rr++;
        });
      });
      put2(wbv, 'K' + rr, 'total =', { bold: true, al: { horizontal: 'right' } });
      put2(wbv, 'L' + rr, `=SUM(L${first}:L${rr - 1})`, { bold: true, fmt: '#,##0.000' });
      put2(wbv, 'M' + rr, u.unit, { bold: true });
      rr++;
    });
    grid2(wbv, rFmt + 1, 1, rr - 1, 13, true);
  }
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
      ITEMS.push(it);
    });
  });
  X.ITEMS = ITEMS;
  X.NG = n;
  // item gabungan: volume dijumlahkan, koefisien dirata-ratakan menurut volume (kebutuhan = jumlah kebutuhan tiap tipe)
  const gm = new Map();
  ITEMS.forEach(it => {
    const key = it.nm + '|' + it.sat;
    if (!gm.has(key)) gm.set(key, []);
    gm.get(key).push(it);
  });
  const GI = [...gm.values()].map(list => {
    const vs = '(' + list.map(it => `(${it.vol})`).join('+') + ')';
    const comps = {};
    list.forEach(it => Object.keys(it.comps).forEach(k => comps[k] || (comps[k] = it.comps[k])));
    return {
      nm: list[0].nm,
      sat: list[0].sat,
      vol: vs,
      comps,
      coef: k => `=IF(${vs}=0,0,(${list.map(it => `(${it.vol})*(${it.comps[k] ? it.coef(k).slice(1) : '0'})`).join('+')})/${vs})`,
      link: '-',
      price: list[0].price,
      grp: -1,
    };
  });
  const per = [];
  parts.forEach((p, g) => {
    per.push({ heading: 'TIPE ' + (g + 1) + (p.label ? ' - ' + p.label : '') + ' (' + p.spec0.pekerjaan + ')', nm: 'Tipe ' + (g + 1) });
    ITEMS.filter(it => it.grp === g).forEach(it => per.push(it));
  });
  X.SECS = [
    { title: 'I. GABUNGAN SEMUA TIPE (' + n + ' tipe)', items: GI },
    { title: 'II. PER TIPE (' + n + ' tipe dalam satu tabel)', items: per },
  ];
  out.setupTerbilang(X);
  out.setupSwakelola(X);
  out.setupRAB(X);
  out.setupRekap(X);
  parts.forEach((p, i) => {
    use(i);
    gambar.setup(X);
  });
  jadwal.setupJadwal(X);
  require('./jadwal_kebutuhan.js').setupKebutuhan(X);
  require('./cco.js').setupCCO(X);
  require('./banding.js').namaiGambarCCO(X);
  require('./banding.js').setupGambarPerubahan(X);
  X.wb.calcProperties = { fullCalcOnLoad: true };
  return X;
}
module.exports = { build, unionSpec };
