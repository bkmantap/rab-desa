'use strict';
const U = require('./util.js');
const { put, font, FILL, COLS, WRAP, CEN, grid, widths, setPrint, thin, med } = U;
const { SH, q } = require('./core.js');
const { KERJA, LEBAR } = require('./kerja.js');
const { tipeBerubah } = require('./banding.js');
// ---------- lembar gambar kerja A4 (hitam putih) dengan kop di kanan ----------
const BRS = 35, // baris per lembar
  TB = 15; // tinggi baris (pt) = 20 piksel
function setup(X) {
  const { spec, ws } = X;
  const w = ws.gb;
  const M = q(SH.mdp);
  const img = X.opts.images || {},
    K = img.kerja || {};
  w.views = [{ showGridLines: false }];
  for (let c = 1; c <= 12; c++) w.getColumn(c).width = 8.57; // 65 piksel
  for (let c = 13; c <= 16; c++) w.getColumn(c).width = 7.57; // 58 piksel
  const cco = tipeBerubah(X, X.parts ? X.parts.findIndex(p => p.gb === w) : 0) ? ' (CCO)' : '';
  const NL = X.gbPeta === false ? 4 : 5;
  // gambar dikunci pada sel (dua sudut), jadi tidak pernah menutupi kop walau lebar kolom berbeda di tiap aplikasi
  const gambar = (im, c1, r1, c2, r2) => {
    const id = X.wb.addImage(im.base64 ? { base64: im.base64, extension: 'png' } : { buffer: im.buffer, extension: 'png' });
    // geseran dihitung sendiri dalam EMU (1 piksel = 9525): pecahan kolom ExcelJS tidak tepat
    const jangkar = (c, r) => ({
      nativeCol: Math.floor(c),
      nativeColOff: Math.round((c % 1) * 65 * 9525),
      nativeRow: Math.floor(r),
      nativeRowOff: Math.round((r % 1) * 20 * 9525),
    });
    w.addImage(id, { tl: jangkar(c1, r1), br: jangkar(c2, r2), editAs: 'twoCell' });
  };
  const C1 = { horizontal: 'center', vertical: 'middle', wrapText: true, shrinkToFit: false };
  const kop = (r1, no, judul) => {
    for (let r = r1; r < r1 + BRS; r++) w.getRow(r).height = TB;
    let y = r1;
    const isi = (h, v, o = {}) => {
      w.mergeCells(`M${y}:P${y + h - 1}`);
      put(w, 'M' + y, v, Object.assign({ border: false, al: C1 }, o));
      // sel gabungan memakai satu gaya bersama: garis tepi diatur sekali untuk seluruh gabungan
      w.getCell('M' + y).border = { left: med, right: med, top: y === r1 ? med : undefined, bottom: o.garis ? thin : undefined };
      y += h;
    };
    const label = t => isi(1, t, { size: 7, al: { horizontal: 'left', vertical: 'middle', indent: 1 } });
    isi(3, null);
    isi(1, `="PEMERINTAH KABUPATEN "&UPPER(${M}!B10)`, { bold: true, size: 9 });
    isi(1, `="KECAMATAN "&UPPER(${M}!B9)`, { bold: true, size: 9 });
    isi(1, `="DESA "&UPPER(${M}!B7)`, { bold: true, size: 9, garis: 1 });
    label('PEKERJAAN');
    isi(2, `=UPPER(${M}!B4)`, { bold: true, size: 9, garis: 1 });
    label('LOKASI');
    isi(2, `=UPPER(${M}!B8)`, { size: 9, garis: 1 });
    label((X.bagLabel ? X.bagLabel + ' - ' : '') + spec.gbLabel);
    isi(1, `=FIXED(${X.rep('{' + spec.gbLenKey + '}')},2)&" m"`, { bold: true, size: 9, garis: 1 });
    label('JUDUL GAMBAR');
    isi(2, judul + cco, { bold: true, size: 10, garis: 1 });
    for (const [cell, t1, t2] of [
      ['B11', 'Dibuat oleh,', 'Tim Pelaksana Teknis Kegiatan'],
      ['B12', 'Diperiksa oleh,', 'Koordinator PTPKD'],
      ['B13', 'Mengetahui,', 'Kepala Desa'],
    ]) {
      isi(1, t1, { size: 8 });
      isi(1, t2, { bold: true, size: 8 });
      isi(2, null);
      isi(1, `=IF(${M}!${cell}="","(..............................)",${M}!${cell})`, { bold: true, underline: true, size: 8, garis: 1 });
    }
    // skala, satuan, lembar
    const akhir = r1 + BRS - 1;
    const kotak3 = [
      ['M', 'M', 'SKALA', 'NTS'],
      ['N', 'O', 'SATUAN', 'meter'],
      ['P', 'P', 'LEMBAR', `${no} / ${NL}`],
    ];
    kotak3.forEach(([a, b, t, v]) => {
      if (a !== b) w.mergeCells(`${a}${y}:${b}${y}`);
      const sisi = { left: a === 'M' ? med : thin, right: b === 'P' ? med : thin };
      put(w, a + y, t, { size: 7, border: false, al: C1 });
      w.getCell(a + y).border = sisi;
      w.mergeCells(`${a}${y + 1}:${b}${akhir}`);
      put(w, a + (y + 1), v, { bold: true, size: 9, border: false, al: C1 });
      w.getCell(a + (y + 1)).border = Object.assign({ bottom: med }, sisi);
    });
    for (let r = r1; r <= akhir; r++)
      for (let c = 1; c <= 12; c++)
        w.getCell(r, c).border = {
          left: c === 1 ? med : undefined,
          top: r === r1 ? med : undefined,
          bottom: r === akhir ? med : undefined,
        };
    if (X.opts.logo) {
      const id = X.wb.addImage(
        typeof X.opts.logo === 'string' ? { base64: X.opts.logo, extension: 'jpeg' } : { buffer: X.opts.logo, extension: 'jpeg' },
      );
      w.addImage(id, {
        tl: { nativeCol: 13, nativeColOff: 30 * 9525, nativeRow: r1 - 1, nativeRowOff: 4 * 9525 },
        ext: { width: 56, height: 53 },
      });
    }
  };
  [
    ['DENAH (TAMPAK ATAS)', K.denah],
    [KERJA[spec.kind].judulMemanjang || 'POTONGAN MEMANJANG B-B', K.memanjang],
    ['POTONGAN MELINTANG A-A', K.melintang],
    ['GAMBAR DETAIL', K.detail],
  ].forEach(([judul, im], i) => {
    const r1 = 1 + i * BRS;
    kop(r1, i + 1, judul);
    if (im) gambar(im, 0.08, r1 - 1 + 0.25, 11.92, r1 - 1 + BRS - 0.25);
  });
  if (NL === 5) {
    const r1 = 1 + 4 * BRS;
    kop(r1, 5, 'PETA LOKASI');
    w.mergeCells(`A${r1}:L${r1 + BRS - 1}`);
    put(
      w,
      'A' + r1,
      `="PETA LOKASI"&CHAR(10)&"Koordinat awal : "&${M}!B14&CHAR(10)&"Koordinat akhir : "&${M}!B15&CHAR(10)&"Isi koordinat di aplikasi web agar peta dibuat otomatis, atau tempel tangkapan layar peta di sini."`,
      { color: '555555', border: false, al: C1 },
    );
    w.getCell('A' + r1).border = { left: med, top: med, bottom: med };
    if (img.peta) {
      const s = Math.min((LEBAR - 20) / img.peta.width, (BRS * 20 - 20) / img.peta.height),
        lb = (img.peta.width * s) / 65, // dalam kolom
        tg = (img.peta.height * s) / 20; // dalam baris
      gambar(img.peta, (12 - lb) / 2, r1 - 1 + (BRS - tg) / 2, (12 + lb) / 2, r1 - 1 + (BRS + tg) / 2);
    }
  }
  setPrint(w, {
    paperSize: 9,
    printArea: `A1:P${NL * BRS}`,
    fitToHeight: NL,
    horizontalCentered: true,
    margins: { left: 0.4, right: 0.4, top: 0.35, bottom: 0.45, header: 0.2, footer: 0.2 },
  });
  for (let i = 1; i < NL; i++) w.getRow(i * BRS).addPageBreak();
}
module.exports = { setup };
