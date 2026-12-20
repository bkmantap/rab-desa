'use strict';
// Sheet Jadwal Kebutuhan: tenaga kerja, material, dan alat per minggu. Tambahan saja: hanya membaca sheet RAB Swakelola
// dan sheet Jadwal; tidak mengubah sheet mana pun. Kebutuhan tiap pekerjaan dibagi rata pada minggu pelaksanaannya.
const U = require('./util.js');
const { put, FILL, CEN, COLS, head, title, grid, widths, setPrint, condFmt, RED } = U;
const { q } = require('./names.js');
const { hdrBlock } = require('./core.js');

const NOL = '#,##0.000;-#,##0.000;;';
const BIRU = { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFDDEBF7' } } };
const PUNCAK = { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF4B183' } } };

function setupKebutuhan(X) {
  const info = X.META.jadwalInfo;
  const opt = X.opts.jadwal;
  if (!opt || !opt.kebutuhan || !info) return;
  const items = X.META.items;
  const sec = X.SECS[0];
  const { KEYS } = X;
  const { f0, hr, N, C0 } = info;
  const J = q('Jadwal');
  const jd = X.wb.getWorksheet('Jadwal');
  const w = X.wb.addWorksheet('Jadwal Kebutuhan');
  w.orderNo = info.order + 0.25;
  title(
    w,
    'JADWAL KEBUTUHAN TENAGA KERJA, MATERIAL, DAN ALAT PER MINGGU',
    'Dihitung dari RAB Swakelola dan sheet Jadwal: kebutuhan tiap pekerjaan dibagi rata pada minggu pelaksanaannya. Ubah minggu mulai/selesai di sheet Jadwal, tabel ini ikut berubah.',
  );
  let r = hdrBlock(X, w, 'H');
  put(w, 'A' + r, 'Hari kerja per minggu', { bold: true, border: false });
  w.mergeCells(`A${r}:B${r}`);
  put(w, 'C' + r, 6, { fill: FILL.yel, fmt: '0', al: { horizontal: 'center' } });
  const hk = '$C$' + r;
  put(w, 'D' + r, 'hari (dipakai untuk perkiraan jumlah pekerja)', { border: false, italic: true });
  r += 2;
  const W0 = 6; // kolom minggu pertama = F
  const wc = k => COLS(W0 + k);
  const lastC = wc(N - 1);
  // porsi tiap pekerjaan per minggu (1/durasi pada minggu pelaksanaan), diletakkan di bagian bawah sheet
  const rows = items.map((it, i) => ({ it, i })).filter(x => x.it.src && x.it.src.nrefs && Object.keys(x.it.src.nrefs).length);
  // perkiraan baris: tiga tabel + porsi; hitung dulu posisi blok porsi
  const ksOf = jen =>
    Object.keys(sec.need)
      .filter(k => KEYS[k] && KEYS[k].jenis === jen)
      .sort(
        (a, b) =>
          String(KEYS[a].kode || 'Z').localeCompare(String(KEYS[b].kode || 'Z')) ||
          String(KEYS[a].disp).localeCompare(String(KEYS[b].disp)),
      );
  const TAB = [
    ['A. TENAGA KERJA', 'tenaga', 'OH'],
    ['B. MATERIAL', 'bahan', ''],
    ['C. ALAT', 'alat', ''],
  ];
  let est = r;
  for (const [, jen] of TAB) est += ksOf(jen).length + (jen === 'tenaga' ? 5 : 3) + 2;
  const P0 = est + 3; // baris pertama blok porsi
  const portion = {}; // indeks pekerjaan -> nomor baris porsi
  rows.forEach((x, n) => {
    portion[x.i] = P0 + n;
  });
  const frac = (i, k) => `${wc(k)}$${portion[i]}`;
  const ok = [];
  let tenagaTot = null;
  for (const [lab, jen] of TAB) {
    put(w, 'A' + r, lab, { bold: true, fill: FILL.sub });
    for (let c = 2; c < W0 + N; c++) put(w, COLS(c) + r, null, { fill: FILL.sub });
    r++;
    head(w, r, ['No', 'Uraian', 'Satuan', 'Total kebutuhan', 'Cek terhadap Rekap']);
    for (let k = 0; k < N; k++) put(w, wc(k) + r, k + 1, { bold: true, color: 'FFFFFF', fill: FILL.hdr, al: CEN, fmt: '"Mgg "0' });
    w.getRow(r).height = 32;
    r++;
    const a = r;
    ksOf(jen).forEach((key, n) => {
      put(w, 'A' + r, n + 1, { al: { horizontal: 'center' } });
      put(w, 'B' + r, KEYS[key].disp);
      put(w, 'C' + r, KEYS[key].sat);
      put(w, 'D' + r, `=SUM(${wc(0)}${r}:${lastC}${r})`, { fmt: '#,##0.000', bold: true });
      put(w, 'E' + r, `=IF(ABS(D${r}-(${sec.need[key].join('+')}))<0.01,"OK","BEDA")`, { al: CEN });
      ok.push('E' + r);
      for (let k = 0; k < N; k++) {
        const terms = rows.filter(x => x.it.src.nrefs[key]).map(x => `(${x.it.src.nrefs[key].join('+')})*${frac(x.i, k)}`);
        put(w, wc(k) + r, terms.length ? '=' + terms.join('+') : 0, { fmt: NOL, al: { horizontal: 'center' } });
      }
      r++;
    });
    const b = r - 1;
    if (b >= a) {
      put(w, 'B' + r, 'Jumlah', { bold: true });
      for (const c of 'ACE') put(w, c + r, null);
      if (jen === 'tenaga') {
        put(w, 'D' + r, `=SUM(D${a}:D${b})`, { bold: true, fmt: '#,##0.000' });
        for (let k = 0; k < N; k++)
          put(w, wc(k) + r, `=SUM(${wc(k)}${a}:${wc(k)}${b})`, { bold: true, fmt: NOL, al: { horizontal: 'center' } });
        tenagaTot = r;
        r++;
        put(w, 'B' + r, 'Perkiraan jumlah pekerja (orang)', { bold: true });
        put(w, 'C' + r, 'orang');
        for (const c of 'ADE') put(w, c + r, null);
        for (let k = 0; k < N; k++)
          put(w, wc(k) + r, `=ROUNDUP(${wc(k)}${tenagaTot}/${hk},0)`, { bold: true, fmt: '0;-0;;', al: { horizontal: 'center' } });
        condFmt(w, `${wc(0)}${r}:${lastC}${r}`, `AND(${wc(0)}${r}>0,${wc(0)}${r}=MAX($${wc(0)}$${r}:$${lastC}$${r}))`, PUNCAK);
        grid(w, r, 1, r, W0 + N - 1, true);
      }
      grid(w, a - 1, 1, jen === 'tenaga' ? r : b + 1, W0 + N - 1, true);
      condFmt(w, `${wc(0)}${a}:${lastC}${b}`, `${wc(0)}${a}>0`, BIRU);
    } else {
      put(w, 'B' + r, '(tidak ada komponen)', { italic: true, border: false });
    }
    r += 2;
  }
  // cek keseluruhan
  put(w, 'B' + r, 'Cek jadwal kebutuhan', { bold: true });
  put(w, 'C' + r, `=IF(COUNTIF(E1:E${P0},"BEDA")=0,"OK (total per minggu = Rekap Kebutuhan)","BEDA: periksa jadwal di sheet Jadwal")`, {
    bold: true,
    border: false,
  });
  condFmt(w, `C${r}`, `LEFT(C${r},2)<>"OK"`, RED);
  X.META.kebutuhanCek = q('Jadwal Kebutuhan') + '!C' + r;
  X.META.kebutuhanChecks = ok.map(c => 'Jadwal Kebutuhan!' + c);
  r += 2;
  // blok porsi
  while (r < P0 - 2) r++;
  const pt = w.getCell('A' + (P0 - 2));
  pt.value = 'PORSI KEBUTUHAN PEKERJAAN PER MINGGU (1 / durasi pekerjaan pada minggu pelaksanaannya; dari sheet Jadwal)';
  pt.font = U.font({ bold: true, size: 11 });
  head(w, P0 - 1, ['No', 'Pekerjaan', '', '', '']);
  for (let k = 0; k < N; k++) put(w, wc(k) + (P0 - 1), k + 1, { bold: true, color: 'FFFFFF', fill: FILL.hdr, al: CEN, fmt: '"Mgg "0' });
  rows.forEach((x, n) => {
    const rr = P0 + n,
      jr = f0 + x.i;
    put(w, 'A' + rr, n + 1, { al: { horizontal: 'center' } });
    put(w, 'B' + rr, x.it.nm);
    for (const c of 'CDE') put(w, c + rr, null);
    for (let k = 0; k < N; k++) {
      const jc = COLS(C0 + k);
      put(w, wc(k) + rr, `=IF(AND(${J}!$I${jr}>0,${J}!${jc}$${hr}>=${J}!$G${jr},${J}!${jc}$${hr}<=${J}!$H${jr}),1/${J}!$I${jr},0)`, {
        fmt: '0.00;-0.00;;',
        al: { horizontal: 'center' },
      });
    }
  });
  const pe = P0 + rows.length - 1;
  grid(w, P0 - 1, 1, pe, W0 + N - 1, true);
  widths(w, [5, 44, 8, 14, 12]);
  for (let k = 0; k < N; k++) w.getColumn(W0 + k).width = 9;
  w.views = [{ state: 'frozen', xSplit: 2, ySplit: 0 }];
  setPrint(w, { printArea: `A1:${lastC}${pe}`, fitToHeight: 0 });
  void jd;
}
module.exports = { setupKebutuhan };
