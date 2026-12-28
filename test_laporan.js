// Uji contoh laporan. Hitungan memerlukan LibreOffice (soffice); tanpa itu hanya susunan sheet yang diperiksa.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const ExcelJS = require('exceljs');

const SHEET = [
  'Petunjuk',
  'Data Proyek',
  'Isi Hari',
  'Isi Harian',
  'Laporan Harian',
  'Laporan Mingguan',
  'Laporan Bulanan',
  'Laporan Akhir',
  'Dokumentasi',
];
const buka = async f => {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(f);
  return wb;
};
const isi = c => (c.value && typeof c.value === 'object' && 'formula' in c.value ? c.value.result : c.value);

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'laporan-'));
  try {
    const src = path.join(dir, 'laporan.xlsx');
    execFileSync('node', [path.join(__dirname, 'contoh_laporan.js'), src]);
    const asli = await buka(src);
    assert.deepStrictEqual(
      asli.worksheets.map(w => w.name),
      SHEET,
    );
    if (spawnSync('soffice', ['--version']).status !== 0) return console.log('laporan: susunan OK (hitungan dilewati, soffice tidak ada)');

    const out = path.join(dir, 'hitung');
    execFileSync('soffice', ['--headless', '--convert-to', 'xlsx', '--outdir', out, src], { stdio: 'ignore' });
    const wb = await buka(path.join(out, 'laporan.xlsx'));
    wb.eachSheet(w => w.eachRow(r => r.eachCell(c => assert(!(isi(c) && isi(c).error), `galat di ${w.name}!${c.address}`))));

    let cek = null;
    wb.getWorksheet('Petunjuk').eachRow(
      r => r.getCell(1).value === 'Cek isian:' && (cek = r.values.map((v, i) => isi(r.getCell(i))).includes('OK')),
    );
    assert.strictEqual(cek, true, 'cek isian harus OK');

    // hitung ulang realisasi langsung dari isian harian
    const dp = asli.getWorksheet('Data Proyek');
    const item = [];
    for (let r = 20; dp.getCell('A' + r).value !== 'JUMLAH'; r++) {
      const v = k => dp.getCell(k + r).value;
      item.push({ nama: v('A'), vol: v('C'), harga: v('C') * (v('D') + v('E')) });
    }
    const total = item.reduce((t, i) => t + i.harga, 0);
    const mulai = isi(dp.getCell('B11')).getTime();
    const catat = [];
    asli.getWorksheet('Isi Harian').eachRow((r, n) => {
      if (n > 4 && r.getCell(2).value === 'Pekerjaan')
        catat.push({ tgl: r.getCell(1).value, nama: r.getCell(3).value, vol: r.getCell(4).value });
    });
    const real = saring =>
      item.reduce((t, i) => {
        const vol = catat.filter(c => c.nama === i.nama && saring(c.tgl)).reduce((s, c) => s + c.vol, 0);
        return t + ((vol / i.vol) * i.harga) / total;
      }, 0);
    const baca = nama => {
      const a = [];
      wb.getWorksheet(nama).eachRow(r => isi(r.getCell(1)) === 'TOTAL' && a.push(isi(r.getCell(14))));
      return a;
    };
    const harap = {
      'Laporan Mingguan': [1, 2, 3, 4].map(m => real(t => t.getTime() - mulai < m * 7 * 864e5)),
      'Laporan Bulanan': [real(t => t.getUTCMonth() <= 7), real(() => true)],
    };
    for (const nama in harap) {
      const ada = baca(nama);
      assert.strictEqual(ada.length, harap[nama].length, nama);
      ada.forEach((v, i) => assert(Math.abs(v - harap[nama][i]) < 1e-9, `${nama} ${i + 1}: ${v} / ${harap[nama][i]}`));
      assert(Math.abs(ada[ada.length - 1] - 1) < 1e-9, nama + ' harus berakhir 100%');
    }
    console.log('laporan OK:', catat.length, 'catatan pekerjaan, mingguan dan bulanan cocok, akhir 100%');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
