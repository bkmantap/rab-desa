'use strict';
// Sheet Jadwal: time schedule per minggu, bobot dari RAB, dan Kurva S (grafik dari sel, ikut berubah bila angka diubah).
const U = require('./util.js');
const { put, FILL, RP, CEN, WRAP, COLS, head, title, grid, widths, setPrint, condFmt, RED } = U;
const { SH, q } = require('./names.js');
const { hdrBlock } = require('./core.js');

// ---------- usulan awal jadwal (murni, tanpa ExcelJS; dipakai juga oleh halaman web) ----------
// Tiap kelompok pekerjaan diberi jendela waktu sebagai pecahan dari seluruh durasi; jendela boleh tumpang tindih (paralel).
const FASE = [
  { id: 'persiapan', re: /pengukuran|pembersihan|bouwplank|mobilisasi|persiapan/i, a: 0, b: 0.12 },
  { id: 'bongkar', re: /bongkar/i, a: 0.8, b: 1 },
  { id: 'galian', re: /galian|pembuangan/i, a: 0.05, b: 0.32 },
  { id: 'urug', re: /urugan.*(sisi|belakang|samping)|timbunan|pemadatan/i, a: 0.55, b: 0.92 },
  { id: 'dasar', re: /urugan (pasir|sirtu)|pasir urug|lantai kerja|aanstamping|pondasi|stros|\bbor\b/i, a: 0.2, b: 0.45 },
  {
    id: 'akhir',
    re: /plester|acian|siaran|pengecatan|\bcat\b|railing|sandaran|tutup|pipa|waterstop|sealant|elastomer|perletakan|rambu|papan/i,
    a: 0.62,
    b: 1,
  },
  { id: 'struktur', re: /./, a: 0.3, b: 0.85 },
];
function faseDari(nm) {
  return FASE.find(f => f.re.test(nm)) || FASE[FASE.length - 1];
}
function usulan(namaList, minggu) {
  const W = Math.max(1, minggu);
  return namaList.map(nm => {
    const f = faseDari(nm);
    const mulai = Math.min(W, 1 + Math.floor(f.a * W));
    const selesai = Math.min(W, Math.max(mulai, Math.ceil(f.b * W)));
    return { mulai, selesai };
  });
}
const mingguDari = hari => Math.min(52, Math.max(1, Math.ceil((+hari || 60) / 7)));

const BIRU = { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FF2E75B6' } } };
const HIJAU = { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FF9BC2E6' } } };

function setupJadwal(X) {
  const opt = X.opts.jadwal;
  const items = X.META.items;
  if (!opt || !items || !items.length) return;
  const hari = Math.max(7, Math.round(+opt.hari || 60));
  const N = mingguDari(hari);
  const w = X.wb.addWorksheet('Jadwal');
  X.ws.jd = w;
  const rab = X.wb.getWorksheet(SH.rab);
  if (rab && rab.orderNo !== undefined) w.orderNo = rab.orderNo + 0.5;
  title(
    w,
    'JADWAL PELAKSANAAN (TIME SCHEDULE) DAN KURVA S',
    'Bobot otomatis dari RAB. Isi sel KUNING (minggu mulai dan selesai); pekerjaan boleh berjalan bersamaan. Bobot dibagi rata pada minggu pelaksanaan pekerjaan itu.',
  );
  let r = hdrBlock(X, w, 'I');
  put(w, 'A' + r, 'Durasi pelaksanaan', { bold: true, border: false });
  w.mergeCells(`A${r}:B${r}`);
  put(w, 'C' + r, hari, { fmt: '0 "hari kalender"', border: false, al: { horizontal: 'left' } });
  w.mergeCells(`C${r}:E${r}`);
  r++;
  put(w, 'A' + r, 'Jumlah minggu', { bold: true, border: false });
  w.mergeCells(`A${r}:B${r}`);
  put(w, 'C' + r, N, { fmt: '0 "minggu"', border: false, al: { horizontal: 'left' } });
  w.mergeCells(`C${r}:E${r}`);
  r++;
  const nt = w.getCell('A' + r);
  nt.value = 'Kolom minggu dibuat sesuai durasi saat file dibuat. Mulai dan selesai harus di antara minggu 1 dan ' + N + '.';
  nt.font = U.font({ size: 9, italic: true, color: '555555' });
  r += 2;
  // judul kolom
  const C0 = 10; // kolom minggu pertama = J
  const hd = [
    'No',
    'Uraian pekerjaan',
    'Volume',
    'Sat.',
    'Nilai (Rp)',
    'Bobot (%)',
    'Mulai (minggu ke-)',
    'Selesai (minggu ke-)',
    'Durasi (minggu)',
  ];
  head(w, r, hd);
  for (let k = 1; k <= N; k++) put(w, COLS(C0 + k - 1) + r, k, { bold: true, color: 'FFFFFF', fill: FILL.hdr, al: CEN, fmt: '0' });
  w.getRow(r).height = 44;
  const hr = r;
  const lastC = COLS(C0 + N - 1);
  r++;
  const f0 = r;
  const plan = usulan(
    items.map(i => i.nm),
    N,
  );
  const tot = f0 + items.length;
  items.forEach((it, i) => {
    const rr = f0 + i;
    put(w, 'A' + rr, i + 1, { al: { horizontal: 'center' } });
    put(w, 'B' + rr, it.nm, { al: WRAP });
    put(w, 'C' + rr, '=' + it.vol, { fmt: '#,##0.000' });
    put(w, 'D' + rr, it.sat);
    put(w, 'E' + rr, '=' + it.jumlah, { fmt: RP });
    put(w, 'F' + rr, `=IF($E$${tot}=0,0,E${rr}/$E$${tot})`, { fmt: '0.00%' });
    put(w, 'G' + rr, plan[i].mulai, { fill: FILL.yel, fmt: '0', al: { horizontal: 'center' } });
    put(w, 'H' + rr, plan[i].selesai, { fill: FILL.yel, fmt: '0', al: { horizontal: 'center' } });
    put(w, 'I' + rr, `=IF(AND(G${rr}>=1,H${rr}>=G${rr}),H${rr}-G${rr}+1,0)`, { fmt: '0', al: { horizontal: 'center' } });
    for (let k = 0; k < N; k++) {
      const c = COLS(C0 + k);
      put(w, c + rr, `=IF(AND($I${rr}>0,${c}$${hr}>=$G${rr},${c}$${hr}<=$H${rr}),$F${rr}/$I${rr},0)`, {
        fmt: '0.00%;-0.00%;;',
        al: { horizontal: 'center' },
      });
    }
    for (const c of ['G', 'H']) {
      w.getCell(c + rr).dataValidation = {
        type: 'whole',
        operator: 'between',
        formulae: [1, N],
        allowBlank: false,
        showErrorMessage: true,
        errorTitle: 'Minggu tidak valid',
        error: 'Isi bilangan bulat antara 1 dan ' + N + '.',
      };
    }
  });
  // total, rencana per minggu, kumulatif
  put(w, 'B' + tot, 'JUMLAH', { bold: true });
  put(w, 'E' + tot, `=SUM(E${f0}:E${tot - 1})`, { bold: true, fmt: RP });
  put(w, 'F' + tot, `=SUM(F${f0}:F${tot - 1})`, { bold: true, fmt: '0.00%' });
  for (const c of 'ACDGHI') put(w, c + tot, null);
  const pw = tot + 1,
    cum = tot + 2,
    nil = tot + 3;
  put(w, 'B' + pw, 'Rencana per minggu (%)', { bold: true });
  put(w, 'B' + cum, 'Rencana kumulatif (%)', { bold: true });
  put(w, 'B' + nil, 'Rencana nilai per minggu (Rp ribu)', { bold: true });
  for (const rr of [pw, cum, nil]) for (const c of 'ACDEFGHI') put(w, c + rr, null);
  for (let k = 0; k < N; k++) {
    const c = COLS(C0 + k),
      p = COLS(C0 + k - 1);
    put(w, c + tot, null);
    put(w, c + pw, `=SUM(${c}${f0}:${c}${tot - 1})`, { bold: true, fmt: '0.00%', al: { horizontal: 'center' } });
    put(w, c + cum, k === 0 ? `=${c}${pw}` : `=${p}${cum}+${c}${pw}`, { bold: true, fmt: '0.00%', al: { horizontal: 'center' } });
    put(w, c + nil, `=${c}${pw}*$E$${tot}`, { fmt: '#,##0,;-#,##0,;-', al: { horizontal: 'center' } });
  }
  // cek
  const ck = nil + 2;
  put(w, 'B' + ck, 'Cek jadwal', { bold: true });
  put(
    w,
    'C' + ck,
    `=IF(OR(MIN(G${f0}:G${tot - 1})<1,MAX(H${f0}:H${tot - 1})>${N},MIN(I${f0}:I${tot - 1})<1),"PERIKSA: ada minggu mulai/selesai di luar 1-${N} atau selesai < mulai",IF(ABS(${lastC}${cum}-1)<0.000001,"OK (bobot 100%)","BEDA: bobot kumulatif tidak 100%"))`,
    { bold: true, border: false },
  );
  X.META.jadwalCek = q('Jadwal') + '!C' + ck;
  X.META.jadwalInfo = { f0, hr, N, C0, n: items.length, order: w.orderNo };
  // warna bar
  condFmt(w, `${COLS(C0)}${f0}:${lastC}${tot - 1}`, `${COLS(C0)}${f0}>0`, BIRU);
  condFmt(w, `C${ck}`, `LEFT(C${ck},2)<>"OK"`, RED);
  // Kurva S dari sel: tiap baris = satu tingkat kumulatif, sel berwarna bila kumulatif minggu itu >= tingkat
  let g = ck + 2;
  const gt = w.getCell('A' + g);
  gt.value = 'KURVA S (kumulatif rencana; grafik dari sel, ikut berubah bila jadwal diubah)';
  gt.font = U.font({ bold: true, size: 12 });
  g++;
  const g0 = g;
  for (let lv = 20; lv >= 1; lv--) {
    put(w, 'I' + g, lv * 0.05, { fmt: lv % 2 === 0 ? '0%' : ';;;', al: { horizontal: 'right' }, bold: lv % 4 === 0, size: 8 });
    for (let k = 0; k < N; k++) put(w, COLS(C0 + k) + g, null);
    w.getRow(g).height = 11;
    g++;
  }
  for (let k = 0; k < N; k++) put(w, COLS(C0 + k) + g, k + 1, { bold: true, al: { horizontal: 'center' }, fmt: '0' });
  put(w, 'I' + g, 'Minggu', { bold: true, al: { horizontal: 'right' } });
  condFmt(w, `${COLS(C0)}${g0}:${lastC}${g - 1}`, `${COLS(C0)}$${cum}>=$I${g0}-0.0000001`, HIJAU);
  grid(w, g0, C0, g - 1, C0 + N - 1, true);
  grid(w, hr, 1, nil, C0 + N - 1, true);
  widths(w, [5, 46, 11, 7, 16, 9, 10, 10, 9]);
  for (let k = 0; k < N; k++) w.getColumn(C0 + k).width = 8;
  w.views = [{ state: 'frozen', xSplit: 2, ySplit: hr }];
  setPrint(w, { printArea: `A1:${lastC}${g}`, fitToHeight: 1 });
}
module.exports = { setupJadwal, usulan, mingguDari, faseDari };
