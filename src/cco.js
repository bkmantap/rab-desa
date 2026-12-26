'use strict';
// Sheet CCO (Contract Change Order): perbandingan RAB awal dan RAB setelah perubahan ukuran (perubahan spek, pagu tetap).
// Bagian "awal" berupa nilai tetap yang diambil dari RAB awal; bagian "CCO" berupa rumus ke sheet RAB pada berkas yang sama.
const U = require('./util.js');
const { SH, q } = require('./names.js');
const { makeEvaluator } = require('./evaluate.js');
const { put, font, FILL, RP2, V3, CEN, WRAP, widths, setPrint } = U;

const MDP = q(SH.mdp);
const refCol = (ref, c) => ref.replace(/^([A-Za-z' ]+!)\$?[A-Z]+/, '$1' + c);

// Mengambil data RAB awal dari hasil build (X) dan penghitung rumus (ev). Hasilnya dipakai sebagai opts.cco.awal.
function ambilAwal(X, ev) {
  const num = ref => {
    const v = ev.get(ref);
    return typeof v === 'number' && isFinite(v) ? v : 0;
  };
  const items = X.META.items.map(it => {
    const jumlah = num(it.jumlah);
    const pajak = num(refCol(it.jumlah, 'K')) + num(refCol(it.jumlah, 'L')) + num(refCol(it.jumlah, 'M'));
    return { nm: it.nm, sat: it.sat, vol: num(it.vol), pajak, jumlah };
  });
  return {
    items,
    k3: num(X.META.k3),
    jumlah: num(X.META.jumlah),
    biaya: num(X.META.biaya),
    total: num(X.META.total),
    pagu: num(MDP + '!B6'),
  };
}

// Selisih ukuran masukan antara dua kelompok bagian: [{spec, vals, label}] -> [{label, awal, cco}]
function bandingUkuran(a, b) {
  const out = [];
  a.forEach((pa, i) => {
    const pb = b[i];
    if (!pb) return;
    const pre = a.length > 1 ? 'Tipe ' + (i + 1) + ' - ' : '';
    for (const inp of pa.spec.inputs) {
      const va = pa.vals[inp.k],
        vb = pb.vals[inp.k];
      if (va === undefined && vb === undefined) continue;
      if (String(va) === String(vb)) continue;
      out.push({ label: pre + String(inp.label || inp.k).replace(/\s+/g, ' ').trim(), awal: va === undefined ? 'otomatis' : va, cco: vb === undefined ? 'otomatis' : vb });
    }
  });
  return out;
}

function setupCCO(X) {
  const opt = X.opts.cco;
  const items = X.META.items;
  if (!opt || !opt.awal || !items || !items.length) return;
  const aw = opt.awal;
  const ev = makeEvaluator(X.wb);
  const num = ref => {
    const v = ev.get(ref);
    return typeof v === 'number' && isFinite(v) ? v : 0;
  };
  // jodohkan baris awal dan baris CCO menurut uraian (dan urutan kemunculan bila uraian kembar)
  const kunci = list => {
    const cnt = {};
    return list.map(it => {
      cnt[it.nm] = (cnt[it.nm] || 0) + 1;
      return it.nm + '#' + cnt[it.nm];
    });
  };
  const kA = kunci(aw.items),
    kC = kunci(items);
  const mapA = new Map(kA.map((k, i) => [k, i]));
  const mapC = new Map(kC.map((k, i) => [k, i]));
  const rows = [];
  items.forEach((c, i) => {
    const ia = mapA.get(kC[i]);
    rows.push({ nm: c.nm, sat: c.sat, c, a: ia === undefined ? null : aw.items[ia] });
  });
  aw.items.forEach((a, i) => {
    if (!mapC.has(kA[i])) rows.push({ nm: a.nm, sat: a.sat, c: null, a });
  });
  const dipakai = rows.filter(r => {
    const ja = r.a ? r.a.jumlah : 0;
    const jc = r.c ? num(r.c.jumlah) : 0;
    const vc = r.c ? num(r.c.vol) : 0;
    return ja > 0 || jc > 0 || vc > 0 || (r.a && r.a.vol > 0);
  });

  const w = X.wb.addWorksheet('CCO');
  X.ws.cco = w;
  const rab = X.wb.getWorksheet(SH.rab);
  if (rab && rab.orderNo !== undefined) w.orderNo = rab.orderNo + 0.1;
  const BLUE = '1F4E78';
  const hd = (addr, t, o = {}) => put(w, addr, t, Object.assign({ bold: true, color: 'FFFFFF', fill: BLUE, al: CEN }, o));
  widths(w, [5, 44, 11, 7, 17, 15, 17, 11, 17, 11, 17, 5, 44, 11, 7, 17, 15, 17]);

  w.mergeCells('A1:R1');
  put(w, 'A1', 'CONTRACT CHANGE ORDER ( CCO )', { bold: true, size: 14, al: { horizontal: 'center' }, border: false });
  w.mergeCells('A2:R2');
  put(w, 'A2', 'Perubahan spesifikasi (ukuran) pekerjaan dengan pagu anggaran tetap. Kolom AWAL = nilai tetap dari RAB awal; kolom CCO = rumus ke sheet RAB pada berkas ini.', {
    italic: true,
    color: '555555',
    al: { horizontal: 'center' },
    border: false,
  });
  const info = [
    ['KEGIATAN', 5],
    ['PEKERJAAN', 4],
    ['DESA', 7],
    ['KECAMATAN', 9],
    ['LOKASI', 8],
  ];
  let r = 4;
  for (const [lb, mr] of info) {
    put(w, 'A' + r, lb, { bold: true, border: false });
    w.mergeCells(`A${r}:B${r}`);
    put(w, 'C' + r, ':', { border: false });
    w.mergeCells(`D${r}:L${r}`);
    put(w, 'D' + r, `=IF(${MDP}!B${mr}="","",${MDP}!B${mr})`, { bold: true, border: false });
    r++;
  }
  r++;
  // ukuran awal dan menjadi
  const dims = opt.ukuran || [];
  put(w, 'A' + r, 'PERUBAHAN UKURAN', { bold: true, border: false });
  r++;
  hd('B' + r, 'Ukuran');
  hd('C' + r, 'Semula');
  w.mergeCells(`C${r}:D${r}`);
  hd('E' + r, 'Menjadi (CCO)');
  r++;
  if (!dims.length) {
    put(w, 'B' + r, 'Tidak ada ukuran yang berbeda dari RAB awal.', { italic: true });
    r++;
  }
  for (const d of dims) {
    put(w, 'B' + r, d.label, { al: WRAP });
    w.mergeCells(`C${r}:D${r}`);
    put(w, 'C' + r, d.awal, { fill: FILL.gry, al: { horizontal: 'right' }, fmt: '#,##0.###' });
    put(w, 'E' + r, d.cco, { al: { horizontal: 'right' }, fmt: '#,##0.###' });
    r++;
  }
  r++;
  const hg = opt.harga || [];
  if (hg.length) {
    put(w, 'A' + r, 'PERUBAHAN HARGA SATUAN', { bold: true, border: false });
    r++;
    hd('B' + r, 'Bahan / upah / alat');
    hd('C' + r, 'Semula (Rp)');
    w.mergeCells(`C${r}:D${r}`);
    hd('E' + r, 'Menjadi (Rp)');
    r++;
    for (const d of hg) {
      put(w, 'B' + r, d.label, { al: WRAP });
      w.mergeCells(`C${r}:D${r}`);
      put(w, 'C' + r, d.awal, { fill: FILL.gry, fmt: RP2 });
      put(w, 'E' + r, d.cco, { fmt: RP2 });
      r++;
    }
    r++;
  }
  put(w, 'A' + r, 'Alasan perubahan', { bold: true, border: false });
  w.mergeCells(`A${r}:B${r}`);
  w.mergeCells(`C${r}:L${r}`);
  put(w, 'C' + r, opt.alasan || '', { fill: FILL.yel, al: WRAP });
  w.getRow(r).height = 34;
  r += 2;

  // kepala tabel
  const h1 = r;
  w.mergeCells(`A${h1}:G${h1}`);
  hd('A' + h1, 'RAB AWAL (PERUBAHAN PAGU)');
  w.mergeCells(`H${h1}:I${h1}`);
  hd('H' + h1, 'PEKERJAAN TAMBAH', { fill: '548235' });
  w.mergeCells(`J${h1}:K${h1}`);
  hd('J' + h1, 'PEKERJAAN KURANG', { fill: 'C55A11' });
  w.mergeCells(`L${h1}:R${h1}`);
  hd('L' + h1, 'RAB CCO (PERUBAHAN SPEK)');
  const h2 = h1 + 1;
  const L1 = ['NO.', 'URAIAN PEKERJAAN', 'VOLUME', 'SAT.', 'HARGA (Rp)', 'PAJAK (Rp)', 'JUMLAH HARGA (Rp)', 'VOLUME', 'JUMLAH HARGA (Rp)', 'VOLUME', 'JUMLAH HARGA (Rp)', 'NO.', 'URAIAN PEKERJAAN', 'VOLUME CCO', 'SAT.', 'HARGA (Rp)', 'PAJAK (Rp)', 'JUMLAH HARGA (Rp)'];
  L1.forEach((t, i) => {
    const col = U.COLS(i + 1);
    hd(col + h2, t, i >= 7 && i <= 8 ? { fill: '548235' } : i >= 9 && i <= 10 ? { fill: 'C55A11' } : {});
  });
  w.getRow(h2).height = 32;
  const nm = h2 + 1;
  L1.forEach((_, i) => put(w, U.COLS(i + 1) + nm, i + 1, { italic: true, size: 8, color: '555555', al: CEN }));
  r = nm + 1;
  const first = r;
  const selisih = rr => {
    // tambah bila CCO lebih besar; kurang bila lebih kecil (nilai kurang bertanda minus, seperti format CCO)
    put(w, 'H' + rr, `=IF(N${rr}-C${rr}>0.0000001,N${rr}-C${rr},"")`, { fmt: V3 });
    put(w, 'I' + rr, `=IF(R${rr}-G${rr}>0.005,R${rr}-G${rr},"")`, { fmt: RP2 });
    put(w, 'J' + rr, `=IF(N${rr}-C${rr}<-0.0000001,N${rr}-C${rr},"")`, { fmt: V3 });
    put(w, 'K' + rr, `=IF(R${rr}-G${rr}<-0.005,R${rr}-G${rr},"")`, { fmt: RP2 });
  };
  dipakai.forEach((it, i) => {
    const n = i + 1;
    const a = it.a || { vol: 0, pajak: 0, jumlah: 0 };
    put(w, 'A' + r, n, { al: CEN });
    put(w, 'B' + r, it.nm, { al: WRAP });
    put(w, 'C' + r, a.vol, { fmt: V3, fill: FILL.gry });
    put(w, 'D' + r, it.sat, { al: CEN });
    put(w, 'E' + r, a.jumlah - a.pajak, { fmt: RP2, fill: FILL.gry });
    put(w, 'F' + r, a.pajak, { fmt: RP2, fill: FILL.gry });
    put(w, 'G' + r, `=E${r}+F${r}`, { fmt: RP2 });
    put(w, 'L' + r, n, { al: CEN });
    put(w, 'M' + r, it.nm, { al: WRAP });
    if (it.c) {
      const c = it.c;
      const pj = `(${refCol(c.jumlah, 'K')}+${refCol(c.jumlah, 'L')}+${refCol(c.jumlah, 'M')})`;
      put(w, 'N' + r, '=' + c.vol, { fmt: V3 });
      put(w, 'O' + r, it.sat, { al: CEN });
      put(w, 'P' + r, `=${c.jumlah}-${pj}`, { fmt: RP2 });
      put(w, 'Q' + r, '=' + pj, { fmt: RP2 });
    } else {
      put(w, 'N' + r, 0, { fmt: V3 });
      put(w, 'O' + r, it.sat, { al: CEN });
      put(w, 'P' + r, 0, { fmt: RP2 });
      put(w, 'Q' + r, 0, { fmt: RP2 });
    }
    put(w, 'R' + r, `=P${r}+Q${r}`, { fmt: RP2 });
    selisih(r);
    r++;
  });
  // K3 (satu baris, seperti BOP pada format CCO)
  put(w, 'A' + r, dipakai.length + 1, { al: CEN });
  put(w, 'B' + r, 'K3 (sesuai RAB)', { al: WRAP });
  put(w, 'C' + r, 1, { fmt: V3, fill: FILL.gry });
  put(w, 'D' + r, 'ls', { al: CEN });
  put(w, 'E' + r, aw.k3, { fmt: RP2, fill: FILL.gry });
  put(w, 'F' + r, 0, { fmt: RP2, fill: FILL.gry });
  put(w, 'G' + r, `=E${r}+F${r}`, { fmt: RP2 });
  put(w, 'L' + r, dipakai.length + 1, { al: CEN });
  put(w, 'M' + r, 'K3 (sesuai RAB)', { al: WRAP });
  put(w, 'N' + r, 1, { fmt: V3 });
  put(w, 'O' + r, 'ls', { al: CEN });
  put(w, 'P' + r, '=' + X.META.k3, { fmt: RP2 });
  put(w, 'Q' + r, 0, { fmt: RP2 });
  put(w, 'R' + r, `=P${r}+Q${r}`, { fmt: RP2 });
  selisih(r);
  const last = r;
  r++;
  // jumlah dan pembulatan
  const sum = c => `=SUM(${c}${first}:${c}${last})`;
  const tot = (lb, rr, _f, o = {}) => {
    put(w, 'B' + rr, lb, Object.assign({ bold: true }, o));
    put(w, 'M' + rr, lb, Object.assign({ bold: true }, o));
  };
  const rJ = r;
  tot('JUMLAH BIAYA', rJ, 0);
  for (const c of 'GIK') put(w, c + rJ, sum(c), { bold: true, fmt: RP2 });
  put(w, 'R' + rJ, sum('R'), { bold: true, fmt: RP2 });
  r++;
  const rB = r;
  tot('DIBULATKAN (sesuai aturan pembulatan RAB)', rB, 0);
  put(w, 'G' + rB, aw.total, { bold: true, fmt: RP2, fill: FILL.gry });
  put(w, 'R' + rB, '=' + X.META.total, { bold: true, fmt: RP2 });
  r++;
  const rP = r;
  tot('PAGU ANGGARAN', rP, 0);
  put(w, 'G' + rP, `=${MDP}!B6`, { bold: true, fmt: RP2 });
  put(w, 'R' + rP, `=${MDP}!B6`, { bold: true, fmt: RP2 });
  r++;
  const rS = r;
  tot('SELISIH TERHADAP PAGU (lebih = melebihi pagu)', rS, 0);
  put(w, 'G' + rS, `=G${rB}-G${rP}`, { bold: true, fmt: RP2 });
  put(w, 'R' + rS, `=R${rB}-R${rP}`, { bold: true, fmt: RP2 });
  r++;
  const rC = r;
  tot('CEK PAGU', rC, 0);
  const cek = c =>
    `=IF(${c}${rP}=0,"Pagu belum diisi di Master Data",IF(${c}${rS}>${c}${rP}*0.0001,"MELEBIHI PAGU",IF(${c}${rS}<-${c}${rP}*0.01,"JAUH DI BAWAH PAGU","OK")))`;
  put(w, 'G' + rC, cek('G'), { bold: true, al: CEN });
  put(w, 'R' + rC, cek('R'), { bold: true, al: CEN });
  U.condFmt(w, `G${rC}`, `G${rC}<>"OK"`, U.RED);
  U.condFmt(w, `R${rC}`, `R${rC}<>"OK"`, U.RED);
  r++;
  U.grid(w, h1, 1, r - 1, 18, true);
  const nt = w.getCell('A' + (r + 1));
  nt.value =
    'Catatan: kolom abu-abu = nilai tetap dari RAB awal (tidak berubah bila RAB pada berkas ini diubah). Pekerjaan tambah/kurang = selisih CCO terhadap awal. CEK PAGU: OK bila total dibulatkan tidak melebihi pagu lebih dari 0,01% dan tidak kurang dari pagu lebih dari 1%.';
  nt.font = font({ size: 9, italic: true, color: '555555' });

  // tanda tangan
  r += 3;
  const sg = (c1, c2, jab, ref) => {
    w.mergeCells(`${c1}${r}:${c2}${r}`);
    put(w, c1 + r, jab[0], { al: { horizontal: 'center' }, border: false });
    w.mergeCells(`${c1}${r + 1}:${c2}${r + 1}`);
    put(w, c1 + (r + 1), jab[1], { al: { horizontal: 'center' }, border: false });
    w.mergeCells(`${c1}${r + 5}:${c2}${r + 5}`);
    put(w, c1 + (r + 5), `=IF(${MDP}!B${ref}="","( .............................. )",${MDP}!B${ref})`, {
      bold: true,
      underline: true,
      al: { horizontal: 'center' },
      border: false,
    });
  };
  sg('B', 'E', ['Diperiksa,', 'Koordinator PTPKD'], 12);
  sg('G', 'K', ['Mengetahui,', 'Kepala Desa'], 13);
  sg('N', 'R', ['Dibuat oleh,', 'Pelaksana Kegiatan'], 11);
  const pe = U.peringatan(w, r + 8, 'R');
  setPrint(w, { printArea: `A1:R${pe}`, fitToHeight: 0 });
  X.META.cco = { first, last, rJ, rB, rP, rS, rC, n: dipakai.length };
}

module.exports = { setupCCO, ambilAwal, bandingUkuran };
