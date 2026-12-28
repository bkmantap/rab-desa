'use strict';
// Buku kerja LAPORAN PELAKSANAAN: harian, mingguan, bulanan (format Lampiran 26 Juklak BK Desa) dan laporan akhir.
// Desa hanya mengisi sheet kuning ("Data Proyek", "Isi Hari", "Isi Harian"); semua laporan berupa rumus dari isian itu.
const ExcelJS = require('exceljs');
const U = require('./util.js');
const { FILL, CEN, WRAP, COLS, grid, widths, dvList, condFmt, RED } = U;
const { HARI_KERJA } = require('./durasi.js');

const RP = '#,##0',
  V = '#,##0.00;-#,##0.00;-',
  V0 = '#,##0.00',
  P2 = '0.00%;-0.00%;-',
  TGL = 'dd/mm/yyyy',
  TGLP = '[$-421]"TANGGAL : "dddd, dd mmmm yyyy',
  KOTA = '[$-421]"Gresik, "dd mmmm yyyy';
const DP = "'Data Proyek'!",
  IH = "'Isi Harian'!",
  HR = "'Isi Hari'!";
// angka dan tulisan di tengah tinggi baris bila perataan tidak disebutkan
const put = (w, a, v, o = {}) => U.put(w, a, v, Object.assign({ al: { vertical: 'middle' } }, o));
// alamat area cetak dibuat mutlak ($A$1:$K$26) supaya dibaca sama oleh semua aplikasi
const setPrint = (w, o) => U.setPrint(w, Object.assign({}, o, { printArea: o.printArea.replace(/([A-Z]+)(\d+)/g, '$1$$$2') }));
const KIRI = { horizontal: 'left', vertical: 'middle' },
  TGH = { horizontal: 'center', vertical: 'middle' };
const KELOMPOK = ['Pekerjaan', 'Tenaga', 'Bahan', 'Alat', 'Kendala'];
const CUACA = ['Cerah', 'Berawan', 'Gerimis', 'Hujan lebat'];
const JAM = ['07.00 - 10.00', '10.00 - 13.00', '13.00 - 16.00'];
const NB = 8; // baris tiap tabel di laporan harian
const NO = { border: false };
const BELUM = 'Belum ada isian';
// baris kuning kosong pada daftar pilihan; ikut dijumlah di Laporan Akhir
const EKSTRA = { Tenaga: 2, Bahan: 2, Alat: 6, Kendala: 6 };
const romawi = n => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n - 1] || String(n);

// d = {proyek, grup: [{nama, items: [{nm, sat, vol, harsat, ppn, mulai, selesai}]}], k3, total, minggu, mulai: Date,
//      tenaga: [nama], bahan: [{nm, sat, butuh}], alat: [nama], logo, contoh: {hari, harian, uang}}
function buildLaporan(d) {
  const wb = new ExcelJS.Workbook();
  wb.creator = wb.lastModifiedBy = 'DCKPKP Kab. Gresik';
  const X = { wb, d, N: d.minggu, sumber: d.cco ? 'RAB CCO' : 'RAB' };
  X.nHari = d.minggu * HARI_KERJA;
  X.kap = Math.max(400, X.nHari * 20); // baris isian harian
  let akhir = new Date(d.mulai.getTime() + (d.minggu * 7 - 1) * 864e5);
  if (akhir.getUTCDay() === 0) akhir = new Date(akhir.getTime() - 864e5); // sama dengan "Rencana selesai"
  X.nBulan = (akhir.getUTCFullYear() - d.mulai.getUTCFullYear()) * 12 + akhir.getUTCMonth() - d.mulai.getUTCMonth() + 1;
  petunjuk(X);
  dataProyek(X);
  isiHari(X);
  isiHarian(X);
  harian(X);
  berkala(X, 'mgg');
  berkala(X, 'bln');
  laporanAkhir(X);
  dokumentasi(X);
  wb.calcProperties = { fullCalcOnLoad: true };
  return X;
}

// Cetak dengan skala tetap: Excel mengabaikan batas halaman manual bila memakai "Fit to page".
// tinggi = tinggi halaman terpanjang (pt). kolom = jumlah kolom yang dicetak.
function skala(w, area, kolom, tinggi, tegak) {
  const margins = { left: 0.4, right: 0.4, top: 0.4, bottom: 0.5, header: 0.2, footer: 0.2 };
  let lebar = 0;
  for (let c = 1; c <= kolom; c++) lebar += ((w.getColumn(c).width || 9) * 7 + 5) * 0.75;
  const [L, T] = tegak ? [537, 776] : [784, 529]; // A4 dikurangi tepi (pt)
  setPrint(w, {
    orientation: tegak ? 'portrait' : 'landscape',
    fitToPage: false,
    fitToWidth: undefined,
    fitToHeight: undefined,
    scale: Math.max(20, Math.min(100, Math.floor(Math.min(L / lebar, T / tinggi) * 97))),
    printArea: area,
    horizontalCentered: true,
    margins,
  });
}
const tinggiBaris = (w, a, b) => {
  let t = 0;
  for (let r = a; r <= b; r++) t += w.getRow(r).height || 15;
  return t;
};

function judulSheet(w, a, b) {
  put(w, 'A1', a, { bold: true, size: 14, border: false });
  put(w, 'A2', b, { italic: true, color: '555555', border: false });
}
const gabung = (w, a, b, v, o) => {
  w.mergeCells(`${a}:${b}`);
  return put(w, a, v, o);
};
const kepala = (w, r, L, c0 = 1) => {
  L.forEach((t, i) => put(w, COLS(c0 + i) + r, t, { bold: true, color: 'FFFFFF', fill: FILL.hdr, al: CEN }));
};

function petunjuk(X) {
  const w = X.wb.addWorksheet('Petunjuk');
  w.views = [{ showGridLines: false }];
  judulSheet(
    w,
    'LAPORAN PELAKSANAAN KEGIATAN BK DESA',
    X.d.contoh ? 'CONTOH: nama desa, orang, tanggal, dan isian di berkas ini rekaan.' : '',
  );
  const L = [
    [
      '1',
      'Data Proyek',
      'Diisi sekali di awal: tanggal mulai, nama pejabat, dan penerimaan dana. Daftar pekerjaan, bobot, dan rencana diambil dari RAB.',
    ],
    ['2', 'Isi Hari', 'Satu baris untuk satu hari kerja: tanggal, cuaca, dan keterangan.'],
    [
      '3',
      'Isi Harian',
      'Satu baris untuk satu kegiatan hari itu. Pilih kelompok (Pekerjaan, Tenaga, Bahan, Alat, Kendala), pilih uraian, lalu isi jumlahnya.',
    ],
    ['4', 'Laporan Harian', 'Terisi sendiri, satu halaman per hari sesuai urutan baris di Isi Hari.'],
    ['5', 'Laporan Mingguan', 'Terisi sendiri, satu halaman per minggu (1 minggu = 6 hari kerja).'],
    ['6', 'Laporan Bulanan', 'Terisi sendiri, satu halaman per bulan kalender.'],
    ['7', 'Laporan Akhir', 'Terisi sendiri. Yang ditulis tangan hanya kesimpulan dan kolom penanganan kendala.'],
    ['8', 'Dokumentasi', 'Tempat menempel foto geotagging 0%, 25%, 50%, dan 100% (masing-masing 3 titik).'],
  ];
  kepala(w, 4, ['No', 'Sheet', 'Cara memakai']);
  L.forEach(([a, b, c], i) => {
    const r = 5 + i;
    put(w, 'A' + r, +a, { al: TGH });
    put(w, 'B' + r, b, { bold: true, al: KIRI, fill: i > 0 && i < 3 ? FILL.yel : i === 0 ? FILL.yel : undefined });
    put(w, 'C' + r, c, { al: WRAP });
    w.getRow(r).height = 32;
  });
  const r = 6 + L.length;
  [
    'Isi hanya sel berwarna KUNING. Sel lain berisi rumus.',
    'Format harian, mingguan, dan bulanan mengikuti Lampiran 26 Juklak BK Desa 2027.',
    'Format laporan akhir adalah usulan, karena Juklak menyebut laporan akhir tetapi tidak memberi contohnya.',
  ].forEach((t, i) => put(w, 'A' + (r + i), t, { border: false }));
  put(w, 'A' + (r + 4), 'Cetak Laporan Harian halaman 1 sampai:', { bold: true, border: false });
  put(w, 'C' + (r + 4), `=COUNT(${HR}B5:B${4 + X.nHari})`, { bold: true, border: false, al: KIRI });
  put(w, 'A' + (r + 5), 'Cek isian:', { bold: true, border: false });
  const mulai = DP + '$B$11',
    selesai = DP + '$B$13';
  put(
    w,
    'C' + (r + 5),
    `=IF((YEAR(${selesai})-YEAR(${mulai}))*12+MONTH(${selesai})-MONTH(${mulai})+1>${X.nBulan},"Tanggal mulai diubah sehingga halaman Laporan Bulanan kurang. Buat ulang berkas ini dari aplikasi RAB.",IF(COUNTIF(${IH}H5:H${4 + X.kap},"PERIKSA*")+COUNTIF(${HR}H5:H${4 + X.nHari},"PERIKSA*")=0,"OK","Ada "&(COUNTIF(${IH}H5:H${4 + X.kap},"PERIKSA*")+COUNTIF(${HR}H5:H${4 + X.nHari},"PERIKSA*"))&" baris yang perlu diperiksa (lihat kolom Cek)"))`,
    { bold: true, border: false, al: KIRI },
  );
  condFmt(w, 'C' + (r + 5), `C${r + 5}<>"OK"`, RED);
  widths(w, [6, 34, 100]);
  X.cek = 'Petunjuk!C' + (r + 5);
  setPrint(w, { printArea: `A1:C${r + 5}` });
}

function dataProyek(X) {
  const { d, wb, N } = X,
    p = d.proyek;
  const w = wb.addWorksheet('Data Proyek');
  judulSheet(w, 'DATA PROYEK', `Sel KUNING diisi. Tabel pekerjaan berasal dari ${X.sumber}.`);
  const Y = { fill: FILL.yel, al: KIRI };
  const L = (X.B = {});
  [
    ['pekerjaan', 'Pekerjaan', p.pekerjaan],
    ['biaya', `Biaya (Rp, sesuai ${X.sumber})`, d.total, RP],
    ['dana', 'Sumber Dana', p.dana],
    ['lokasi', 'Lokasi', p.lokasi],
    ['desa', 'Desa', p.desa],
    ['kec', 'Kecamatan', p.kec],
    ['kab', 'Kabupaten', 'GRESIK'],
    ['mulai', 'Tanggal mulai', d.mulai, TGL],
    ['mgg', 'Durasi (minggu)', N, '0', 1],
    ['selesai', 'Rencana selesai', `=B11+B12*7-1-(WEEKDAY(B11+B12*7-1)=1)`, TGL, 1],
    ['tpk', 'Ketua Tim Pelaksana Kegiatan (TPK)', p.tpk],
    ['sek', 'Koordinator PTPKD (Sekretaris Desa)', p.sek],
    ['kades', 'Kepala Desa', p.kades],
  ].forEach(([k, lb, v, fm, kunci], i) => {
    const r = 4 + i;
    put(w, 'A' + r, lb, { bold: true, al: KIRI });
    w.mergeCells(`B${r}:D${r}`);
    put(w, 'B' + r, v, kunci ? { fmt: fm, al: KIRI } : Object.assign({ fmt: fm }, Y));
    L[k] = DP + '$B$' + r;
  });
  // keuangan
  const u = (d.contoh || {}).uang || {};
  gabung(w, 'E4', 'H4', 'REALISASI KEUANGAN (untuk Laporan Akhir)', { bold: true, color: 'FFFFFF', fill: FILL.hdr, al: CEN });
  const K = (X.K = {});
  [
    ['t1', 'Penerimaan Tahap I (Rp)', u.t1],
    ['t2', 'Penerimaan Tahap II (Rp)', u.t2],
    ['bahan', 'Pembayaran bahan (Rp, termasuk pajak)', u.bahan],
    ['upah', 'Pembayaran upah tenaga kerja (Rp)', u.upah],
    ['alat', 'Pembayaran sewa alat (Rp, termasuk pajak)', u.alat],
    ['lain', 'Pembayaran K3 dan lain-lain (Rp)', u.lain],
  ].forEach(([k, lb, v], i) => {
    const r = 5 + i;
    w.mergeCells(`E${r}:G${r}`);
    put(w, 'E' + r, lb, { al: KIRI });
    put(w, 'H' + r, v, { fill: FILL.yel, fmt: RP });
    K[k] = DP + '$H$' + r;
  });
  // tabel pekerjaan
  const r0 = 19;
  kepala(w, r0, [
    'Kode dan pekerjaan',
    'Sat.',
    'Volume RAB',
    'Harga satuan (Rp)',
    'Pajak per satuan (Rp)',
    'Total harga (Rp)',
    'Bobot (%)',
    'Rencana mulai (minggu ke-)',
    'Rencana selesai (minggu ke-)',
    'Volume realisasi',
    'Sisa volume',
  ]);
  w.getRow(r0).height = 44;
  let r = r0 + 1;
  const I = (X.I = []),
    nItem = d.grup.reduce((t, g) => t + g.items.length, 0);
  X.i0 = r;
  X.i1 = r + nItem - 1;
  X.rTot = X.i1 + 1;
  d.grup.forEach((g, gi) =>
    g.items.forEach((it, k) => {
      const kode = romawi(gi + 1) + '.' + (k + 1);
      put(w, 'A' + r, kode + ' ' + it.nm, { al: WRAP });
      put(w, 'B' + r, it.sat, { al: TGH });
      put(w, 'C' + r, it.vol, { fmt: '#,##0.000' });
      put(w, 'D' + r, it.harsat, { fmt: V0 });
      put(w, 'E' + r, it.ppn, { fmt: V0 });
      put(w, 'F' + r, `=C${r}*(D${r}+E${r})`, { fmt: RP });
      put(w, 'G' + r, `=IF($F$${X.rTot}=0,0,F${r}/$F$${X.rTot})`, { fmt: '0.00%' });
      put(w, 'H' + r, it.mulai, { fmt: '0', al: TGH, fill: FILL.yel });
      put(w, 'I' + r, it.selesai, { fmt: '0', al: TGH, fill: FILL.yel });
      put(w, 'J' + r, `=SUMIFS(${IH}$D$5:$D$${4 + X.kap},${IH}$B$5:$B$${4 + X.kap},"Pekerjaan",${IH}$C$5:$C$${4 + X.kap},A${r})`, {
        fmt: V0,
      });
      put(w, 'K' + r, `=C${r}-J${r}`, { fmt: V0 });
      I.push({ g: gi, kode, nm: it.nm, sat: it.sat, r });
      r++;
    }),
  );
  put(w, 'A' + r, 'JUMLAH', { bold: true });
  put(w, 'F' + r, `=SUM(F${X.i0}:F${X.i1})`, { bold: true, fmt: RP });
  put(w, 'G' + r, `=SUM(G${X.i0}:G${X.i1})`, { bold: true, fmt: '0.00%' });
  grid(w, r0, 1, r, 11, true);
  put(w, 'A' + (r + 1), `K3 (sesuai ${X.sumber})`, {});
  put(w, 'F' + (r + 1), d.k3, { fmt: RP });
  // daftar pilihan untuk Isi Harian
  const c0 = 13;
  put(w, 'M' + (r0 - 1), 'DAFTAR PILIHAN (boleh ditambah di sel kuning)', { bold: true, border: false });
  const D = {
    Pekerjaan: I.map(i => i.kode + ' ' + i.nm),
    Tenaga: d.tenaga,
    Bahan: d.bahan.map(b => b.nm),
    Alat: d.alat,
    Kendala: ['Hujan', 'Bahan terlambat', 'Alat rusak', 'Tenaga kerja kurang', 'Akses jalan terhalang', 'Lainnya'],
  };
  const kol = { Pekerjaan: 13, Tenaga: 14, Bahan: 15, Alat: 18, Kendala: 19 };
  kepala(w, r0, ['Pekerjaan', 'Tenaga', 'Bahan', 'Satuan bahan', 'Kebutuhan RAB', 'Alat', 'Kendala'], c0);
  X.D = {};
  for (const k of KELOMPOK) {
    const c = COLS(kol[k]),
      n = k === 'Pekerjaan' ? D[k].length : D[k].length + EKSTRA[k];
    for (let i = 0; i < n; i++) {
      const rr = r0 + 1 + i;
      put(w, c + rr, k === 'Pekerjaan' ? `=A${X.i0 + i}` : D[k][i], {
        al: KIRI,
        fill: k !== 'Pekerjaan' && i >= D[k].length ? FILL.yel : undefined,
      });
      if (k === 'Bahan') {
        put(w, 'P' + rr, (d.bahan[i] || {}).sat, { al: TGH, fill: i >= D[k].length ? FILL.yel : undefined });
        put(w, 'Q' + rr, (d.bahan[i] || {}).butuh, { fmt: V0, fill: i >= D[k].length ? FILL.yel : undefined });
      }
    }
    X.D[k] = { a: r0 + 1, b: r0 + n, c, isi: D[k].length };
    wb.definedNames.add(`'Data Proyek'!$${c}$${r0 + 1}:$${c}$${r0 + n}`, 'L_' + k);
  }
  widths(w, [44, 9, 13, 17, 15, 17, 10, 12, 12, 13, 13, 3, 40, 24, 34, 9, 13, 30, 24]);
  setPrint(w, { printArea: `A1:K${r + 1}` });
}

function isiHari(X) {
  const w = X.wb.addWorksheet('Isi Hari'),
    C = (X.d.contoh || {}).hari || [];
  judulSheet(w, 'ISI HARI: satu baris untuk satu hari kerja', 'Isi berurutan menurut tanggal. Hari libur tidak perlu ditulis.');
  kepala(w, 4, [
    'Laporan ke-',
    'Tanggal',
    'Cuaca ' + JAM[0],
    'Cuaca ' + JAM[1],
    'Cuaca ' + JAM[2],
    'Keterangan lain-lain',
    'Minggu ke-',
    'Cek',
  ]);
  w.getRow(4).height = 32;
  for (let i = 0; i < X.nHari; i++) {
    const r = 5 + i,
      h = C[i] || {};
    put(w, 'A' + r, i + 1, { al: TGH });
    put(w, 'B' + r, h.tgl, { fill: FILL.yel, fmt: TGL, al: TGH });
    ['C', 'D', 'E'].forEach((c, k) => {
      put(w, c + r, (h.cuaca || [])[k], { fill: FILL.yel, al: TGH });
      dvList(w, c + r, CUACA.join(','));
      w.getCell(c + r).dataValidation.allowBlank = true;
    });
    put(w, 'F' + r, h.ket, { fill: FILL.yel, al: WRAP });
    put(w, 'G' + r, `=IF(B${r}="","",INT((B${r}-${X.B.mulai})/7)+1)`, { al: TGH, fmt: '0' });
    const jml = k => `COUNTIFS(${IH}$A$5:$A$${4 + X.kap},B${r},${IH}$B$5:$B$${4 + X.kap},"${k}")`;
    put(
      w,
      'H' + r,
      `=IF(B${r}="","",IF(COUNTIF($B$5:$B$${4 + X.nHari},B${r})>1,"PERIKSA: tanggal ganda",IF(OR(G${r}<1,G${r}>${X.N}),"PERIKSA: di luar masa pelaksanaan",IF(${jml('Pekerjaan')}=0,"PERIKSA: pekerjaan belum diisi",IF(MAX(${KELOMPOK.slice(0, 4).map(jml).join(',')})>${NB},"PERIKSA: lebih dari ${NB} baris dalam satu tabel","OK")))))`,
      { al: KIRI },
    );
  }
  condFmt(w, `H5:H${4 + X.nHari}`, 'LEFT(H5,7)="PERIKSA"', RED);
  widths(w, [10, 14, 16, 16, 16, 50, 10, 42]);
  setPrint(w, { printArea: `A1:H${4 + X.nHari}` });
}

function isiHarian(X) {
  const w = X.wb.addWorksheet('Isi Harian'),
    C = (X.d.contoh || {}).harian || [];
  judulSheet(
    w,
    'ISI HARIAN: satu baris untuk satu pekerjaan, tenaga, bahan, alat, atau kendala',
    'Satuan terisi sendiri. Pekerjaan: volume yang dikerjakan HARI ITU. Tenaga: jumlah orang. Kendala: tulis jamnya di kolom Jumlah.',
  );
  kepala(w, 4, [
    'Tanggal',
    'Kelompok',
    'Uraian',
    'Jumlah (kendala: jam)',
    'Satuan',
    'Lokasi (bahan: lokasi awal)',
    'Kondisi alat / tujuan bahan / akibat kendala',
    'Cek',
    'Kunci',
    'Kendala ke-',
  ]);
  w.getRow(4).height = 44;
  const e = 4 + X.kap,
    P = X.D.Pekerjaan,
    B = X.D.Bahan;
  const rg = (o, c) => `${DP}$${c}$${o.a}:$${c}$${o.b}`;
  for (let i = 0; i < X.kap; i++) {
    const r = 5 + i,
      h = C[i] || [];
    const Y = { fill: FILL.yel, al: KIRI };
    put(w, 'A' + r, h[0], { fill: FILL.yel, fmt: TGL, al: TGH });
    put(w, 'B' + r, h[1], Y);
    put(w, 'C' + r, h[2], { fill: FILL.yel, al: WRAP });
    put(w, 'D' + r, h[3], { fill: FILL.yel, fmt: V0, al: { horizontal: 'right', vertical: 'middle' } });
    put(
      w,
      'E' + r,
      `=IF(C${r}="","",IF(B${r}="Pekerjaan",IFERROR(INDEX(${rg(P, 'B')},MATCH(C${r},${rg(P, 'A')},0)),""),IF(B${r}="Tenaga","orang",IF(B${r}="Bahan",IFERROR(INDEX(${rg(B, 'P')},MATCH(C${r},${rg(B, 'O')},0)),""),IF(B${r}="Alat","unit","")))))`,
      { al: TGH },
    );
    put(w, 'F' + r, h[4], Y);
    put(w, 'G' + r, h[5], Y);
    put(
      w,
      'H' + r,
      `=IF(AND(A${r}="",B${r}="",C${r}=""),"",IF(OR(A${r}="",B${r}="",C${r}="",D${r}=""),"PERIKSA: belum lengkap",IF(COUNTIF(${HR}$B$5:$B$${4 + X.nHari},A${r})=0,"PERIKSA: tanggal belum ada di Isi Hari",IF(AND(B${r}<>"Kendala",NOT(ISNUMBER(D${r}))),"PERIKSA: jumlah bukan angka",IF(B${r}="Pekerjaan",IF(ISNA(MATCH(C${r},${rg(P, 'A')},0)),"PERIKSA: pekerjaan tidak ada di daftar",IF(SUMIFS($D$5:D${r},$B$5:B${r},"Pekerjaan",$C$5:C${r},C${r})>INDEX(${rg(P, 'C')},MATCH(C${r},${rg(P, 'A')},0))+0.005,"PERIKSA: melebihi volume RAB","OK")),"OK")))))`,
      { al: KIRI },
    );
    put(w, 'I' + r, `=IF(OR(A${r}="",B${r}=""),"",A${r}&"|"&B${r}&"|"&COUNTIFS($A$5:A${r},A${r},$B$5:B${r},B${r}))`, {
      color: '999999',
      size: 8,
    });
    put(w, 'J' + r, `=IF(B${r}="Kendala",COUNTIF($B$5:B${r},"Kendala"),"")`, { color: '999999', size: 8 });
    dvList(w, 'B' + r, KELOMPOK.join(','));
    w.getCell('B' + r).dataValidation.allowBlank = true;
    w.getCell('C' + r).dataValidation = { type: 'list', allowBlank: true, showErrorMessage: false, formulae: [`INDIRECT("L_"&$B${r})`] };
  }
  condFmt(w, `H5:H${e}`, 'LEFT(H5,7)="PERIKSA"', RED);
  widths(w, [13, 13, 46, 14, 9, 26, 32, 40, 4, 4]);
  w.getColumn(9).hidden = w.getColumn(10).hidden = true;
  w.autoFilter = `A4:H${e}`;
  setPrint(w, { printArea: `A1:H${4 + Math.max(C.length, 40)}` });
}

// ---------- identitas dan tanda tangan ----------
function identitas(X, w, r, kolIsi, akhir, tebal) {
  [
    ['Pekerjaan', 'pekerjaan'],
    ['Biaya', 'biaya', '"Rp. "#,##0'],
    ['Sumber Dana', 'dana'],
    ['Lokasi', 'lokasi'],
    ['Desa', 'desa'],
    ['Kecamatan', 'kec'],
    ['Kabupaten', 'kab'],
  ].forEach(([lb, k, fm], i) => {
    const rr = r + i;
    gabung(w, 'A' + rr, 'B' + rr, lb, Object.assign({ bold: tebal, size: 9, al: KIRI }, NO));
    w.mergeCells(`${kolIsi}${rr}:${akhir}${rr}`);
    // titik dua sebagai bagian dari format angka/teks supaya sejajar
    put(
      w,
      kolIsi + rr,
      '=' + X.B[k] + (fm ? '' : '&""'),
      Object.assign({ bold: tebal, size: 9, al: KIRI, fmt: fm ? '": "' + fm : '": "@' }, NO),
    );
  });
  return r + 7;
}
// L, T, R = [kolom awal, kolom akhir] blok kiri, tengah, kanan
function ttd(X, w, r, L, T, R, tgl) {
  const t = (k, rr, v, o = {}) => gabung(w, k[0] + rr, k[1] + rr, v, Object.assign({ size: 9, al: TGH }, NO, o));
  if (tgl) t(R, r, tgl.v, { fmt: tgl.fmt });
  t(L, r + 1, 'Diperiksa,');
  t(L, r + 2, 'Koordinator PTPKD');
  t(R, r + 1, 'Dibuat,');
  t(R, r + 2, 'Tim Pelaksana Kegiatan (TPK) Desa');
  t(T, r + 3, 'Disahkan,');
  t(T, r + 4, 'Penguasa Pengelolaan Keuangan Desa');
  const nama = (k, rr, ref, jab) => {
    t(k, rr, `=IF(${ref}="","....................................",${ref})`, { bold: true, underline: true });
    t(k, rr + 1, jab);
  };
  nama(L, r + 8, X.B.sek, `="Sekretaris Desa "&${X.B.desa}`);
  nama(R, r + 8, X.B.tpk, 'Ketua');
  nama(T, r + 10, X.B.kades, `="Kepala Desa "&${X.B.desa}`);
  return r + 12;
}

function harian(X) {
  const w = X.wb.addWorksheet('Laporan Harian');
  w.views = [{ showGridLines: false }];
  widths(w, [5, 32, 13, 14, 15, 2, 5, 15, 13, 12, 14, 14, 2, 6, 6]);
  const e = 4 + X.kap;
  const ambil = (c, m) => `INDEX(${IH}$${c}$5:$${c}$${e},${m})`;
  const S = 9,
    o = { size: S, al: WRAP },
    oc = { size: S, al: CEN };
  const jumlah = m =>
    `=IF(${m}="","",IF(ISNUMBER(${ambil('D', m)}),FIXED(${ambil('D', m)},IF(INT(${ambil('D', m)})=${ambil('D', m)},0,2))&" "&${ambil('E', m)},${ambil('D', m)}&""))`;
  const teks = (c, m) => `=IF(${m}="","",${ambil(c, m)}&"")`;
  let r = 1;
  for (let k = 0; k < X.nHari; k++) {
    const p0 = r,
      T = `${HR}$B$${5 + k}`;
    gabung(w, 'A' + r, 'L' + r, 'LAPORAN HARIAN', Object.assign({ bold: true, size: 12, al: TGH }, NO));
    r++;
    gabung(w, 'A' + r, 'L' + r, `=IF(${T}="","",${T})`, Object.assign({ bold: true, al: TGH, fmt: TGLP }, NO));
    const tg = '$A$' + r;
    r += 2;
    r = identitas(X, w, r, 'C', 'L') + 1;
    const kunci = (c, kel, i) => `=IF(${tg}="","",IFERROR(MATCH(${tg}&"|${kel}|${i}",${IH}$I$5:$I$${e},0),""))`;
    // A + B
    const sub = (a, b, t) => gabung(w, a + r, b + r, t, Object.assign({ size: S, bold: true, al: KIRI }, NO));
    const hd = (a, b, t) =>
      a === b ? put(w, a + r, t, { bold: true, size: 8, al: CEN }) : gabung(w, a + r, b + r, t, { bold: true, size: 8, al: CEN });
    sub('A', 'E', 'A. PEKERJAAN YANG DIKERJAKAN');
    sub('G', 'L', 'B. PEMAKAIAN PERALATAN');
    r++;
    [
      ['A', 'A', 'NO'],
      ['B', 'B', 'JENIS PEKERJAAN'],
      ['C', 'C', 'JUMLAH'],
      ['D', 'E', 'LOKASI'],
      ['G', 'G', 'NO'],
      ['H', 'I', 'JENIS PERALATAN'],
      ['J', 'J', 'JUMLAH'],
      ['K', 'K', 'LOKASI'],
      ['L', 'L', 'KONDISI'],
    ].forEach(a => hd(...a));
    let h0 = r;
    r++;
    for (let i = 1; i <= NB; i++, r++) {
      const m = '$N' + r,
        n = '$O' + r;
      put(w, 'N' + r, kunci('N', 'Pekerjaan', i), { size: 7, color: '999999', border: false });
      put(w, 'O' + r, kunci('O', 'Alat', i), { size: 7, color: '999999', border: false });
      put(w, 'A' + r, `=IF(${m}="","",${i})`, oc);
      put(w, 'B' + r, teks('C', m), o);
      put(w, 'C' + r, jumlah(m), oc);
      gabung(w, 'D' + r, 'E' + r, teks('F', m), oc);
      put(w, 'G' + r, `=IF(${n}="","",${i})`, oc);
      gabung(w, 'H' + r, 'I' + r, teks('C', n), o);
      put(w, 'J' + r, jumlah(n), oc);
      put(w, 'K' + r, teks('F', n), oc);
      put(w, 'L' + r, teks('G', n), oc);
      w.getRow(r).height = 26;
    }
    grid(w, h0, 1, r - 1, 5, true);
    grid(w, h0, 7, r - 1, 12, true);
    r++;
    // C + D
    sub('A', 'E', 'C. TIBA/MUTASI : BAHAN DAN PERALATAN');
    sub('G', 'L', 'D. PERSONEL PEKERJAAN');
    r++;
    [
      ['A', 'A', 'NO'],
      ['B', 'B', 'JENIS'],
      ['C', 'C', 'JUMLAH'],
      ['D', 'D', 'LOKASI AWAL'],
      ['E', 'E', 'LOKASI TUJUAN'],
      ['G', 'G', 'NO'],
      ['H', 'I', 'TENAGA KERJA'],
      ['J', 'J', 'JUMLAH'],
      ['K', 'L', 'LOKASI'],
    ].forEach(a => hd(...a));
    h0 = r;
    r++;
    for (let i = 1; i <= NB; i++, r++) {
      const m = '$N' + r,
        n = '$O' + r;
      put(w, 'N' + r, kunci('N', 'Bahan', i), { size: 7, color: '999999', border: false });
      put(w, 'O' + r, kunci('O', 'Tenaga', i), { size: 7, color: '999999', border: false });
      put(w, 'A' + r, `=IF(${m}="","",${i})`, oc);
      put(w, 'B' + r, teks('C', m), o);
      put(w, 'C' + r, jumlah(m), oc);
      put(w, 'D' + r, teks('F', m), oc);
      put(w, 'E' + r, teks('G', m), oc);
      put(w, 'G' + r, `=IF(${n}="","",${i})`, oc);
      gabung(w, 'H' + r, 'I' + r, teks('C', n), o);
      put(w, 'J' + r, jumlah(n), oc);
      gabung(w, 'K' + r, 'L' + r, teks('F', n), oc);
      w.getRow(r).height = 26;
    }
    grid(w, h0, 1, r - 1, 5, true);
    grid(w, h0, 7, r - 1, 12, true);
    r++;
    // E + F
    sub('A', 'E', 'E. KEJADIAN PENGHAMBAT PEKERJAAN');
    sub('G', 'L', 'F. CUACA');
    r++;
    [
      ['A', 'A', 'NO'],
      ['B', 'B', 'JENIS'],
      ['C', 'C', 'JAM'],
      ['D', 'D', 'LOKASI'],
      ['E', 'E', 'AKIBAT'],
      ['G', 'H', 'JAM KERJA'],
    ]
      .concat(CUACA.map((c, i) => ['IJKL'[i], 'IJKL'[i], c.toUpperCase()]))
      .forEach(a => hd(...a));
    h0 = r;
    r++;
    for (let i = 1; i <= 3; i++, r++) {
      const m = '$N' + r;
      put(w, 'N' + r, kunci('N', 'Kendala', i), { size: 7, color: '999999', border: false });
      put(w, 'A' + r, `=IF(${m}="","",${i})`, oc);
      put(w, 'B' + r, teks('C', m), o);
      put(w, 'C' + r, jumlah(m), oc);
      put(w, 'D' + r, teks('F', m), oc);
      put(w, 'E' + r, teks('G', m), oc);
      gabung(w, 'G' + r, 'H' + r, JAM[i - 1], oc);
      CUACA.forEach((c, j) =>
        put(w, 'IJKL'[j] + r, `=IF(${HR}$${'CDE'[i - 1]}$${5 + k}="${c}","v","")`, Object.assign({}, oc, { bold: true })),
      );
      w.getRow(r).height = 38;
    }
    grid(w, h0, 1, r - 1, 5, true);
    grid(w, h0, 7, r - 1, 12, true);
    r++;
    sub('A', 'L', 'G. KETERANGAN LAIN LAIN');
    r++;
    w.mergeCells(`A${r}:L${r}`);
    put(w, 'A' + r, `=IF(${HR}$F$${5 + k}="","",${HR}$F$${5 + k})`, o);
    w.getRow(r).height = 40;
    grid(w, r, 1, r, 12, true);
    r += 1;
    r = ttd(X, w, r, ['A', 'B'], ['C', 'I'], ['J', 'L']);
    X.barisHarian = r - p0 + 1;
    if (k < X.nHari - 1) w.getRow(r).addPageBreak();
    r++;
  }
  w.getColumn(14).hidden = w.getColumn(15).hidden = true;
  skala(w, `A1:L${r - 1}`, 12, tinggiBaris(w, 1, X.barisHarian), true);
}

// rencana kumulatif sampai minggu ke-k (k boleh pecahan)
const rencana = (X, k) => {
  const g = c => `${DP}$${c}$${X.i0}:$${c}$${X.i1}`,
    [b, a, z] = [g('G'), g('H'), g('I')];
  return `SUMPRODUCT(${b}*((${k}>=${z})+(${k}<${z})*(${k}>${a}-1)*(${k}-${a}+1)/(${z}-${a}+1)))`;
};

function berkala(X, jenis) {
  const mgg = jenis === 'mgg',
    NM = mgg ? 'MINGGU' : 'BULAN',
    nama = mgg ? 'Laporan Mingguan' : 'Laporan Bulanan',
    n = mgg ? X.N : X.nBulan;
  const w = X.wb.addWorksheet(nama);
  w.views = [{ showGridLines: false }];
  widths(w, [6, 40, 7, 11, 14, 13, 16, 9, 11, 11, 11, 10, 10, 10, 16]);
  const e = 4 + X.kap,
    rg = c => `${IH}$${c}$5:$${c}$${e}`,
    S = 9;
  const rek = []; // [baris awal, baris akhir, baris total, baris rencana] tiap halaman
  let r = 1;
  for (let k = 1; k <= n; k++) {
    gabung(
      w,
      'A' + r,
      'O' + r,
      'LAPORAN PEKERJAAN ' + (mgg ? 'MINGGUAN' : 'BULANAN'),
      Object.assign({ bold: true, size: 13, al: TGH }, NO),
    );
    r += 2;
    const ri = r;
    identitas(X, w, r, 'C', 'I', true);
    const inf = (rr, lb, v, fm) => {
      gabung(w, 'K' + rr, 'L' + rr, lb, Object.assign({ size: S, al: { horizontal: 'right', vertical: 'middle' } }, NO));
      gabung(w, 'M' + rr, 'O' + rr, v, Object.assign({ size: S, bold: true, al: KIRI, fmt: fm }, NO));
    };
    const M = X.B.mulai;
    inf(ri + 3, NM + ' KE :', k, '0');
    if (mgg) {
      inf(ri + 4, 'PERIODE MINGGU :', `=${M}+${7 * (k - 1)}`, '[$-421]dd mmmm yyyy');
      inf(ri + 5, 'S.D', `=${M}+${7 * k - 1}-(WEEKDAY(${M}+${7 * k - 1})=1)`, '[$-421]dd mmmm yyyy');
    } else {
      inf(ri + 4, 'PERIODE BULAN :', `=MAX(${M},DATE(YEAR(${M}),MONTH(${M})+${k - 1},1))`, '[$-421]dd mmmm yyyy');
      inf(ri + 5, 'S.D', `=MIN(${X.B.selesai},DATE(YEAR(${M}),MONTH(${M})+${k},0))`, '[$-421]dd mmmm yyyy');
    }
    const a = '$M$' + (ri + 4),
      // batas penjumlahan memakai akhir minggu/bulan penuh supaya kerja lembur hari Minggu tetap terhitung
      z = mgg ? `(${M}+${7 * k - 1})` : `DATE(YEAR(${M}),MONTH(${M})+${k},0)`;
    r = ri + 8;
    const h = r;
    const H = (x, y, t) => {
      if (x !== y) w.mergeCells(`${x}:${y}`);
      put(w, x, t, { bold: true, size: 8, al: CEN, fill: 'D9E2F3' });
    };
    H('A' + h, 'A' + (h + 1), 'NO');
    H('B' + h, 'B' + (h + 1), 'PEKERJAAN');
    H('C' + h, 'C' + (h + 1), 'SAT.');
    H('D' + h, 'H' + h, 'RAB SWAKELOLA');
    H('I' + h, 'K' + h, 'PROGRES VOLUME');
    H('L' + h, 'N' + h, 'BOBOT TERCAPAI');
    H('O' + h, 'O' + (h + 1), 'KETERANGAN');
    ['VOL', 'HARSAT', 'PPN', 'TOTAL HARGA', 'BOBOT %'].forEach((t, i) => H('DEFGH'[i] + (h + 1), 'DEFGH'[i] + (h + 1), t));
    for (const c of ['I', 'L']) {
      const c2 = String.fromCharCode(c.charCodeAt(0) + 1),
        c3 = String.fromCharCode(c.charCodeAt(0) + 2);
      H(c + (h + 1), c + (h + 1), 'Sd. ' + NM + ' LALU');
      H(c2 + (h + 1), c2 + (h + 1), NM + ' INI');
      H(c3 + (h + 1), c3 + (h + 1), 'Sd. ' + NM + ' INI');
    }
    ['A', 'B', 'C', 'D', 'E', 'F', 'G = Dx(E+F)', 'H', 'I', 'J', 'K = I+J', 'L', 'M', 'N = L+M', 'O'].forEach((t, i) =>
      put(w, COLS(i + 1) + (h + 2), t, { size: 7, bold: true, al: CEN }),
    );
    w.getRow(h + 1).height = 26;
    r = h + 3;
    const f0 = r;
    let g = -1;
    X.I.forEach(it => {
      if (it.g !== g) {
        g = it.g;
        put(w, 'A' + r, romawi(g + 1), { bold: true, size: S, al: TGH });
        put(w, 'B' + r, X.d.grup[g].nama, { bold: true, size: S, al: KIRI });
        r++;
      }
      const s = DP + '$',
        o = { size: S };
      put(w, 'A' + r, it.kode, { size: S, al: TGH });
      put(w, 'B' + r, it.nm, { size: S, al: WRAP });
      put(w, 'C' + r, it.sat, { size: S, al: TGH });
      put(w, 'D' + r, `=${s}C$${it.r}`, Object.assign({ fmt: V0 }, o));
      put(w, 'E' + r, `=${s}D$${it.r}`, Object.assign({ fmt: RP }, o));
      put(w, 'F' + r, `=${s}E$${it.r}`, Object.assign({ fmt: '#,##0;-#,##0;-' }, o));
      put(w, 'G' + r, `=D${r}*(E${r}+F${r})`, Object.assign({ fmt: RP }, o));
      put(w, 'H' + r, `=${s}G$${it.r}`, Object.assign({ fmt: '0.00%' }, o));
      const sum = syarat => `=SUMIFS(${rg('D')},${rg('B')},"Pekerjaan",${rg('C')},${s}A$${it.r},${syarat})`;
      put(w, 'I' + r, sum(`${rg('A')},"<"&${a}`), Object.assign({ fmt: V }, o));
      put(w, 'J' + r, sum(`${rg('A')},">="&${a},${rg('A')},"<="&${z}`), Object.assign({ fmt: V }, o));
      put(w, 'K' + r, `=I${r}+J${r}`, Object.assign({ fmt: V }, o));
      ['L', 'M'].forEach((c, i) => put(w, c + r, `=IF(D${r}=0,0,${'IJ'[i]}${r}/D${r}*H${r})`, Object.assign({ fmt: P2 }, o)));
      put(w, 'N' + r, `=L${r}+M${r}`, Object.assign({ fmt: P2 }, o));
      put(
        w,
        'O' + r,
        `=IF(K${r}=0,"",IF(K${r}>D${r}+0.005,"Melebihi RAB",IF(K${r}>D${r}-0.005,"Selesai",IF(J${r}=0,"Berjalan (tetap)","Berjalan"))))`,
        { size: 8, al: CEN },
      );
      w.getRow(r).height = it.nm.length > 42 ? 25 : 15;
      r++;
    });
    const tot = r;
    gabung(w, 'A' + r, 'F' + r, 'TOTAL', { bold: true, size: S, al: TGH });
    for (const c of 'GHLMN') put(w, c + r, `=SUM(${c}${f0}:${c}${r - 1})`, { bold: true, size: S, fmt: c === 'G' ? RP : '0.00%' });
    r++;
    gabung(w, 'A' + r, 'F' + r, 'JUMLAH TOTAL PEMBULATAN (termasuk K3 sesuai RAB)', { bold: true, size: S, al: TGH });
    put(w, 'G' + r, '=' + X.B.biaya, { bold: true, size: S, fmt: RP });
    grid(w, h, 1, r, 15, true);
    r += 2;
    // tambahan di luar Lampiran 26: perbandingan dengan jadwal
    const kk = mgg ? String(k) : `MIN(${X.N},(${z}-${M}+1)/7)`;
    gabung(w, 'B' + r, 'C' + r, 'Rencana s.d. ' + NM.toLowerCase() + ' ini', { size: S, al: KIRI });
    put(w, 'D' + r, '=' + rencana(X, kk), { size: S, bold: true, fmt: '0.00%' });
    gabung(w, 'E' + r, 'F' + r, 'Realisasi s.d. ' + NM.toLowerCase() + ' ini', { size: S, al: KIRI });
    put(w, 'G' + r, `=N${tot}`, { size: S, bold: true, fmt: '0.00%' });
    gabung(w, 'H' + r, 'I' + r, 'Selisih', { size: S, al: KIRI });
    put(w, 'J' + r, `=G${r}-D${r}`, { size: S, bold: true, fmt: '+0.00%;-0.00%;0.00%' });
    gabung(
      w,
      'K' + r,
      'O' + r,
      // periode yang belum diisi tidak dihitung terlambat
      `=IF(AND(G${r}<0.99995,MAX(${HR}$B$5:$B$${4 + X.nHari})<$M$${ri + 4}),"${BELUM}",IF(J${r}<-0.1,"Terlambat lebih dari 10%",IF(J${r}<-0.0005,"Lebih lambat dari jadwal",IF(J${r}>0.0005,"Lebih cepat dari jadwal","Sesuai jadwal"))))`,
      { size: S, bold: true, al: TGH },
    );
    condFmt(w, `J${r}:O${r}`, `AND($J$${r}<-0.0005,$K$${r}<>"${BELUM}")`, RED);
    rek.push({ tot, ren: r, ri });
    r += 2;
    r = ttd(X, w, r, ['A', 'B'], ['E', 'I'], ['L', 'O'], { v: `=$M$${ri + 5}`, fmt: KOTA });
    if (k < n) w.getRow(r).addPageBreak();
    r++;
  }
  X[jenis] = rek;
  skala(w, `A1:O${r - 1}`, 15, tinggiBaris(w, 1, r - 1) / n);
}

function laporanAkhir(X) {
  const { d } = X;
  const w = X.wb.addWorksheet('Laporan Akhir');
  w.views = [{ showGridLines: false }];
  widths(w, [6, 34, 9, 13, 13, 13, 13]);
  const MW = "'Laporan Mingguan'!",
    eH = 4 + X.nHari,
    e = 4 + X.kap,
    akhirM = X.mgg[X.mgg.length - 1];
  const c = Object.assign({ al: TGH }, NO);
  const potong = [];
  const br = r => {
    w.getRow(r).addPageBreak();
    potong.push(r);
  };
  // sampul
  gabung(w, 'A8', 'G8', 'LAPORAN AKHIR', Object.assign({ bold: true, size: 22 }, c));
  gabung(w, 'A9', 'G9', 'PELAKSANAAN KEGIATAN BANTUAN KEUANGAN KHUSUS KEPADA DESA', Object.assign({ bold: true, size: 12 }, c));
  if (d.logo) {
    const id = X.wb.addImage({ base64: d.logo, extension: 'jpeg' });
    w.addImage(id, { tl: { col: 2.55, row: 11 }, ext: { width: 130, height: 123 } });
  }
  gabung(w, 'A21', 'G23', '=UPPER(' + X.B.pekerjaan + ')', Object.assign({ bold: true, size: 16 }, NO, { al: CEN }));
  gabung(w, 'A24', 'G24', '=' + X.B.lokasi + '&""', Object.assign({ size: 12 }, c));
  gabung(w, 'A25', 'G25', '=' + X.B.dana + '&""', Object.assign({ size: 12 }, c));
  gabung(w, 'A34', 'G34', `="PEMERINTAH DESA "&UPPER(${X.B.desa})`, Object.assign({ bold: true, size: 14 }, c));
  gabung(w, 'A35', 'G35', `="KECAMATAN "&UPPER(${X.B.kec})&" KABUPATEN "&UPPER(${X.B.kab})`, Object.assign({ bold: true, size: 12 }, c));
  gabung(w, 'A36', 'G36', `="TAHUN "&YEAR(${X.B.mulai})`, Object.assign({ bold: true, size: 12 }, c));
  br(46);
  let r = 47;
  const bab = t => {
    gabung(w, 'A' + r, 'G' + r, t, { bold: true, size: 11, color: 'FFFFFF', fill: FILL.hdr, al: KIRI });
    r++;
  };
  const isi = (lb, v, fm, o) => {
    gabung(w, 'A' + r, 'B' + r, lb, { al: KIRI });
    gabung(w, 'C' + r, 'G' + r, v, Object.assign({ al: { horizontal: 'left', vertical: 'middle', wrapText: true }, fmt: fm }, o));
    r++;
  };
  const TP = '[$-421]dd mmmm yyyy';
  bab('1. DATA KEGIATAN');
  isi('Pekerjaan', '=' + X.B.pekerjaan + '&""');
  isi('Lokasi', `=${X.B.lokasi}&", Desa "&${X.B.desa}&", Kecamatan "&${X.B.kec}`);
  isi('Sumber dana', '=' + X.B.dana + '&""');
  isi('Biaya sesuai ' + X.sumber, '=' + X.B.biaya, '"Rp "#,##0');
  isi('Pelaksana', `="TPK Desa "&${X.B.desa}&", Ketua: "&${X.B.tpk}`);
  r++;
  bab('2. PELAKSANAAN');
  const tk = kel => `SUMIFS(${IH}$D$5:$D$${e},${IH}$B$5:$B$${e},"${kel}")`;
  isi('Tanggal mulai', '=' + X.B.mulai, TP);
  isi('Rencana selesai', '=' + X.B.selesai, TP);
  const rs = r;
  isi('Kegiatan terakhir tercatat', `=IF(COUNT(${HR}$B$5:$B$${eH})=0,"belum ada",MAX(${HR}$B$5:$B$${eH}))`, TP);
  const rh = r;
  isi('Jumlah hari kerja', `=COUNT(${HR}$B$5:$B$${eH})`, `0 "hari dari rencana ${X.nHari} hari kerja"`);
  isi(
    'Hari dengan hujan',
    `=SUMPRODUCT(--(((${HR}$C$5:$C$${eH}="Hujan lebat")+(${HR}$D$5:$D$${eH}="Hujan lebat")+(${HR}$E$5:$E$${eH}="Hujan lebat")+(${HR}$C$5:$C$${eH}="Gerimis")+(${HR}$D$5:$D$${eH}="Gerimis")+(${HR}$E$5:$E$${eH}="Gerimis"))>0))`,
    '0 "hari"',
  );
  isi('Tenaga kerja terserap', '=' + tk('Tenaga'), '#,##0 "orang-hari"');
  const rf = r;
  isi('Realisasi fisik', `=${MW}$N$${akhirM.tot}`, '0.00%', { bold: true });
  r++;
  bab('3. REALISASI FISIK');
  kepala(w, r, ['No', 'Pekerjaan', 'Sat.', 'Volume RAB', 'Volume realisasi', 'Selisih', 'Capaian']);
  w.getRow(r).height = 28;
  r++;
  X.I.forEach(it => {
    put(w, 'A' + r, it.kode, { size: 9, al: TGH });
    put(w, 'B' + r, it.nm, { size: 9, al: WRAP });
    put(w, 'C' + r, it.sat, { size: 9, al: TGH });
    put(w, 'D' + r, `=${DP}$C$${it.r}`, { size: 9, fmt: V0 });
    put(w, 'E' + r, `=${DP}$J$${it.r}`, { size: 9, fmt: V0 });
    put(w, 'F' + r, `=ROUND(E${r}-D${r},2)`, { size: 9, fmt: V });
    put(w, 'G' + r, `=IF(D${r}=0,0,E${r}/D${r})`, { size: 9, fmt: '0.0%' });
    if (it.nm.length > 36) w.getRow(r).height = 25;
    r++;
  });
  br(r);
  r++;
  bab('4. PERKEMBANGAN TIAP MINGGU');
  kepala(w, r, ['Mgg', 'Periode', '', 'Rencana', 'Realisasi', 'Selisih', 'Hari kerja']);
  w.mergeCells(`B${r}:C${r}`);
  r++;
  const g0 = r;
  X.mgg.forEach((m, i) => {
    put(w, 'A' + r, i + 1, { al: TGH });
    put(w, 'B' + r, `=${MW}$M$${m.ri + 4}`, { fmt: 'dd/mm/yyyy" s.d."', al: { horizontal: 'right', vertical: 'middle' } });
    put(w, 'C' + r, `=${MW}$M$${m.ri + 5}`, { fmt: 'dd/mm', al: KIRI });
    put(w, 'D' + r, `=${MW}$D$${m.ren}`, { fmt: '0.00%' });
    put(w, 'E' + r, `=IF(${MW}$K$${m.ren}="${BELUM}","",${MW}$G$${m.ren})`, { fmt: '0.00%' });
    put(w, 'F' + r, `=IF(E${r}="","",E${r}-D${r})`, { fmt: '+0.00%;-0.00%;0.00%' });
    put(w, 'G' + r, `=COUNTIF(${HR}$G$5:$G$${eH},${i + 1})`, { fmt: '0', al: TGH });
    r++;
  });
  for (const [k, w1] of [
    ['D', 'FF9BC2E6'],
    ['E', 'FFA9D08E'],
  ])
    w.addConditionalFormatting({
      ref: `${k}${g0}:${k}${r - 1}`,
      rules: [
        {
          type: 'dataBar',
          cfvo: [
            { type: 'num', value: 0 },
            { type: 'num', value: 1 },
          ],
          color: { argb: w1 },
        },
      ],
    });
  r++;
  bab('5. TENAGA KERJA, BAHAN, DAN ALAT');
  const tabel = (jdl, kel, L, sat, butuh) => {
    kepala(w, r, ['No', jdl, 'Sat.', butuh ? 'Kebutuhan RAB' : '', 'Jumlah', butuh ? 'Selisih' : '', '']);
    r++;
    const ada = v => `=IF($B${r}="","",${v})`;
    L.concat(Array(EKSTRA[kel]).fill('')).forEach((nm, i) => {
      const src = X.D[kel].a + i;
      put(w, 'A' + r, ada(i + 1), { size: 9, al: TGH });
      put(w, 'B' + r, `=${DP}$${X.D[kel].c}$${src}&""`, { size: 9, al: WRAP });
      put(w, 'C' + r, ada(sat ? `"${sat}"` : `${DP}$P$${src}&""`), { size: 9, al: TGH });
      put(w, 'E' + r, ada(`SUMIFS(${IH}$D$5:$D$${e},${IH}$B$5:$B$${e},"${kel}",${IH}$C$5:$C$${e},B${r})`), { size: 9, fmt: V });
      put(w, 'D' + r, butuh ? ada(`N(${DP}$Q$${src})`) : null, { size: 9, fmt: V });
      put(w, 'F' + r, butuh ? ada(`ROUND(E${r}-D${r},2)`) : null, { size: 9, fmt: V });
      put(w, 'G' + r, null);
      if (nm.length > 36) w.getRow(r).height = 25;
      r++;
    });
  };
  tabel('Tenaga kerja', 'Tenaga', d.tenaga, 'OH');
  tabel(
    'Bahan yang tiba di lokasi',
    'Bahan',
    d.bahan.map(b => b.nm),
    null,
    true,
  );
  tabel('Alat', 'Alat', d.alat, 'unit-hari');
  br(r);
  r++;
  bab('6. REALISASI KEUANGAN');
  const uang = (lb, v, b) => {
    gabung(w, 'A' + r, 'D' + r, lb, { al: KIRI, bold: b });
    gabung(w, 'E' + r, 'G' + r, v, { fmt: '#,##0;-#,##0;-', bold: b });
    r++;
    return r - 1;
  };
  uang('Penerimaan Tahap I (Rp)', '=' + X.K.t1);
  uang('Penerimaan Tahap II (Rp)', '=' + X.K.t2);
  const m1 = uang('Jumlah penerimaan (Rp)', `=E${r - 2}+E${r - 1}`, true);
  uang('Bahan (Rp)', '=' + X.K.bahan);
  uang('Upah tenaga kerja (Rp)', '=' + X.K.upah);
  uang('Sewa alat (Rp)', '=' + X.K.alat);
  uang('K3 dan lain-lain (Rp)', '=' + X.K.lain);
  const m2 = uang('Jumlah pengeluaran (Rp)', `=SUM(E${r - 4}:E${r - 1})`, true);
  uang('Sisa dana (Rp)', `=E${m1}-E${m2}`, true);
  put(w, 'A' + r, 'Rincian dan bukti pembayaran ada pada SPJ.', Object.assign({ italic: true, size: 9 }, NO));
  r += 2;
  bab('7. KENDALA DAN PENANGANAN');
  kepala(w, r, ['No', 'Kendala', 'Tanggal', '', 'Akibat', 'Penanganan', '']);
  w.mergeCells(`C${r}:D${r}`);
  w.mergeCells(`F${r}:G${r}`);
  r++;
  // kendala ke-i: baris ke-i di Isi Harian yang kelompoknya "Kendala"
  const T = (d.contoh || {}).tangani || [];
  for (let i = 1; i <= 8; i++, r++) {
    const m = `$I${r}`;
    put(w, 'I' + r, `=IFERROR(MATCH(${i},${IH}$J$5:$J$${e},0),"")`, { size: 7, color: '999999', border: false });
    const am = k => `=IF(${m}="","",INDEX(${IH}$${k}$5:$${k}$${e},${m})&"")`;
    put(w, 'A' + r, `=IF(${m}="","",${i})`, { size: 9, al: TGH });
    put(w, 'B' + r, am('C'), { size: 9, al: WRAP });
    gabung(w, 'C' + r, 'D' + r, `=IF(${m}="","",INDEX(${IH}$A$5:$A$${e},${m}))`, { size: 9, fmt: TP, al: TGH });
    put(w, 'E' + r, am('G'), { size: 9, al: WRAP });
    gabung(w, 'F' + r, 'G' + r, T[i - 1], { size: 9, fill: FILL.yel, al: WRAP });
    w.getRow(r).height = 38;
  }
  w.getColumn(9).hidden = true;
  r++;
  bab('8. KESIMPULAN');
  gabung(
    w,
    'A' + r,
    'G' + r,
    `="Pekerjaan "&${X.B.pekerjaan}&" di Desa "&${X.B.desa}&" telah dilaksanakan selama "&C${rh}&" hari kerja dengan realisasi fisik "&FIXED(C${rf}*100,2)&"%."&IF(C${rf}>=0.99995," Pekerjaan selesai "&IF(C${rs}<=${X.B.selesai},"sesuai jadwal.","melewati jadwal.")," Pekerjaan belum selesai.")`,
    { al: WRAP },
  );
  w.getRow(r).height = 48;
  r++;
  gabung(w, 'A' + r, 'G' + r, (d.contoh || {}).kesimpulan || '', { al: WRAP, fill: FILL.yel });
  w.getRow(r).height = 60;
  r += 2;
  r = ttd(X, w, r, ['A', 'B'], ['C', 'E'], ['E', 'G'], { v: `=C${rs}`, fmt: KOTA });
  skala(
    w,
    `A1:G${r - 1}`,
    7,
    Math.max(...potong.map((p, i) => tinggiBaris(w, (potong[i - 1] || 0) + 1, p)), tinggiBaris(w, potong[potong.length - 1] + 1, r - 1)),
    true,
  );
  X.akhir = { rf };
}

function dokumentasi(X) {
  const w = X.wb.addWorksheet('Dokumentasi');
  w.views = [{ showGridLines: false }];
  widths(w, [31, 31, 31]);
  let r = 1;
  ['0%', '25%', '50%', '100%'].forEach((p, i) => {
    if (i % 2 === 0) {
      gabung(w, 'A' + r, 'C' + r, 'DOKUMENTASI PEKERJAAN', Object.assign({ bold: true, size: 13, al: TGH }, NO));
      gabung(w, 'A' + (r + 1), 'C' + (r + 1), '=' + X.B.pekerjaan + '&""', Object.assign({ al: TGH }, NO));
      r += 3;
    }
    gabung(w, 'A' + r, 'C' + r, 'KONDISI FISIK ' + p + ' (foto geotagging, 3 titik pada letak yang sama)', {
      bold: true,
      color: 'FFFFFF',
      fill: FILL.hdr,
      al: TGH,
    });
    r++;
    ['A', 'B', 'C'].forEach((c, k) => {
      put(w, c + r, 'Tempel foto titik ' + (k + 1), { color: '999999', al: CEN });
      put(w, c + (r + 1), 'Titik ' + (k + 1) + ', tanggal:', { size: 9, fill: FILL.yel, al: KIRI });
      put(w, c + (r + 2), 'Koordinat:', { size: 9, fill: FILL.yel, al: KIRI });
    });
    w.getRow(r).height = 250;
    r += 4;
    if (i === 1) w.getRow(r - 1).addPageBreak();
  });
  skala(w, `A1:C${r - 2}`, 3, tinggiBaris(w, 1, (r - 1) / 2), true);
}

// Buku kerja laporan siap diisi. data = isian "Data kegiatan" (urutan DATA di web/main.js); mulai = "yyyy-mm-dd".
function laporanDariRAB(X, ev, { data, mulai, minggu, namaGrup, logo, cco }) {
  const d = dataDariRAB(X, ev, minggu, namaGrup);
  const t = i => String(data[i] || '').trim();
  d.mulai = new Date(mulai + 'T00:00:00Z');
  d.logo = logo;
  d.cco = !!cco; // volume dan harga dari RAB hasil CCO
  d.proyek = { pekerjaan: t(0), dana: t(1), desa: t(3), lokasi: t(4), kec: t(5), tpk: t(7), sek: t(8), kades: t(9) };
  d.tenaga = d.perlu.tenaga.map(x => x.nm);
  d.alat = d.perlu.alat.map(x => x.nm);
  d.bahan = d.perlu.bahan.map(({ nm, sat, butuh }) => ({ nm, sat, butuh: +butuh.toFixed(2) }));
  return buildLaporan(d);
}

// Mengambil daftar pekerjaan, harga, rencana, dan kebutuhan dari hasil build RAB (X) dan penghitung rumusnya (ev).
function dataDariRAB(X, ev, minggu, namaGrup) {
  const { usulan } = require('./jadwal.js');
  const num = ref => {
    const v = ev.get(ref);
    return typeof v === 'number' && isFinite(v) ? v : 0;
  };
  const items = X.META.items
    .map(it => {
      const b = /!([A-Z]+)(\d+)$/.exec(it.jumlah)[2],
        vol = num(it.vol);
      const [e, f, g, h] = ['E', 'F', 'G', 'H'].map(c => num('RAB!' + c + b));
      return { nm: it.nm, sat: it.sat, vol, harsat: e, ppn: f + g + h };
    })
    .filter(it => it.vol > 0);
  usulan(
    items.map(i => i.nm),
    minggu,
  ).forEach((u, i) => Object.assign(items[i], u));
  const perlu = jenis =>
    Object.keys(X.need)
      .filter(k => X.KEYS[k].jenis === jenis)
      .map(k => ({
        nm: String(ev.get("'Harga Satuan'!D" + X.hrow[k]) || X.KEYS[k].disp),
        sat: X.KEYS[k].sat,
        butuh: X.need[k].reduce((a, ref) => a + num(ref), 0),
        kunci: k,
      }))
      .filter(x => x.butuh > 0);
  return {
    minggu,
    grup: [
      { nama: 'PEKERJAAN PERSIAPAN', items: items.slice(0, 1) },
      { nama: namaGrup, items: items.slice(1) },
    ].filter(g => g.items.length),
    k3: num(X.META.k3),
    total: num(X.META.total),
    perlu: { tenaga: perlu('tenaga'), bahan: perlu('bahan'), alat: perlu('alat') },
  };
}

module.exports = { buildLaporan, dataDariRAB, laporanDariRAB, KELOMPOK, CUACA };
